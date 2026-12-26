#!/usr/bin/env python3
"""Proof-of-work verification for agent-completed coding tasks.

An agent saying "done" is a claim, not evidence. This script checks the
claim against the working tree:

* detects and runs the project's test command (or one you pass),
* summarises the git diff (files, insertions, deletions, untracked),
* scans added lines for secrets, debug leftovers, and new TODO/FIXME,
* verifies that files the agent claimed to create actually exist,
* emits a Markdown or JSON report and a meaningful exit code.

Exit codes: 0 = verified, 1 = failed checks, 2 = inconclusive
(no test command found and nothing else could be checked).

Usage:
    python3 verify.py [path] [--test-command "..."] [--claim FILE ...]
                      [--no-run] [--json] [--timeout SECONDS]
                      [--staged | --since REF] [--config FILE]

Diff modes (what the secret/debug/TODO scan and git summary cover):
    default     staged and unstaged changes plus untracked files
                (working tree); outside a git repository the scan
                cannot run and the verdict is inconclusive, never
                verified
    --staged    only staged changes (git diff --cached); use before commit
    --since REF committed changes on this branch since REF, i.e.
                `git diff REF...HEAD` (merge-base semantics, like a PR
                diff against origin/main); uncommitted changes excluded

Config: if `<path>/.nobluff.toml` exists (or `--config` names a file),
it supplies defaults that command-line flags override:

    test_command = "python3 -m unittest discover -s tests"
    claim_files = ["README.md"]
    exclude = ["fixtures/**", "*.snap"]  # paths skipped by the scan

Unknown keys and wrong types are errors, not silently ignored: a
typo'd key must not turn into a check that never ran.
"""

from __future__ import annotations

import argparse
import ast
import fnmatch
import json
import re
import shlex
import subprocess
import sys
from pathlib import Path

try:
    import tomllib
except ModuleNotFoundError:  # Python 3.10: flat-format fallback below
    tomllib = None

CONFIG_NAME = ".nobluff.toml"
CONFIG_KEYS = {"test_command", "claim_files", "exclude"}

SECRET_PATTERNS = [
    (re.compile(r"AKIA[0-9A-Z]{16}"), "AWS access key id"),
    (re.compile(r"gh[pousr]_[A-Za-z0-9_]{30,}"), "GitHub token"),
    (re.compile(r"sk-[A-Za-z0-9]{32,}"), "API secret key"),
    (re.compile(r"-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----"), "private key"),
    (re.compile(r"(?i)(password|passwd|secret|api[_-]?key)\s*[:=]\s*['\"][^'\"]{8,}['\"]"),
     "hard-coded credential"),
]

DEBUG_PATTERNS = [
    (re.compile(r"\bconsole\.(log|debug)\s*\("), "console.log left in code"),
    (re.compile(r"\bdebugger\s*;"), "debugger statement"),
    (re.compile(r"\bimport\s+pdb\b|\bpdb\.set_trace\s*\("), "pdb breakpoint"),
    (re.compile(r"\bbreakpoint\s*\(\s*\)"), "breakpoint() call"),
    (re.compile(r"\bprint\s*\("), "print() call (check it is intentional)"),
]

TODO_PATTERN = re.compile(r"\b(TODO|FIXME|XXX|HACK)\b")


def run(cmd: list[str], cwd: Path, timeout: int = 60) -> subprocess.CompletedProcess:
    return subprocess.run(
        cmd, cwd=cwd, capture_output=True, text=True, timeout=timeout, check=False
    )


def git(root: Path, *args: str) -> str:
    try:
        # quotepath=false keeps non-ASCII paths readable (and matchable
        # to files on disk) instead of C-style octal escapes.
        result = run(["git", "-c", "core.quotepath=false", *args],
                     root, timeout=30)
    except (FileNotFoundError, subprocess.TimeoutExpired):
        return ""
    return result.stdout if result.returncode == 0 else ""


def _json_scripts(path: Path) -> dict:
    """The `scripts` mapping of a JSON manifest, or {} if unusable.

    A malformed manifest (scripts as a string, test as a number, ...)
    means "no detectable command", never a crash: detection failing
    must stay distinguishable from tests failing.
    """
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (ValueError, OSError):
        return {}
    scripts = data.get("scripts", {}) if isinstance(data, dict) else {}
    return scripts if isinstance(scripts, dict) else {}


def detect_test_command(root: Path) -> list[str] | None:
    """Best-effort detection, in the order a human would try."""
    package_json = root / "package.json"
    if package_json.exists():
        test_script = _json_scripts(package_json).get("test")
        if isinstance(test_script, str) and test_script \
                and "no test specified" not in test_script:
            return ["npm", "test", "--silent"]
    if (root / "Cargo.toml").exists():
        return ["cargo", "test", "--quiet"]
    if (root / "go.mod").exists():
        return ["go", "test", "./..."]
    if (root / "pyproject.toml").exists() or (root / "pytest.ini").exists() \
            or (root / "tests").is_dir():
        # Prefer unittest: it needs no third-party install to be truthful.
        if (root / "tests").is_dir():
            return [sys.executable, "-m", "unittest", "discover", "-s", "tests"]
        return [sys.executable, "-m", "pytest", "-q"]
    # Java / Kotlin: Maven, then Gradle (wrapper preferred when present,
    # since it pins the version the project actually builds with).
    if (root / "pom.xml").exists():
        return ["mvn", "-q", "test"]
    if (root / "build.gradle").exists() or (root / "build.gradle.kts").exists():
        gradle = "./gradlew" if (root / "gradlew").is_file() else "gradle"
        return [gradle, "test"]
    # Ruby: RSpec when the project shows it, else the Rakefile test task.
    # A bare Gemfile proves nothing about how tests run, so no guess.
    if (root / "Gemfile").exists():
        if (root / ".rspec").exists() or (root / "spec").is_dir():
            return ["bundle", "exec", "rspec"]
        if (root / "Rakefile").exists():
            return ["bundle", "exec", "rake", "test"]
    # PHP: PHPUnit config wins; a composer `test` script is the fallback.
    if (root / "phpunit.xml").exists() or (root / "phpunit.xml.dist").exists():
        phpunit = "vendor/bin/phpunit" \
            if (root / "vendor/bin/phpunit").exists() else "phpunit"
        return [phpunit]
    composer_json = root / "composer.json"
    if composer_json.exists():
        test_script = _json_scripts(composer_json).get("test")
        if isinstance(test_script, str) and test_script:
            return ["composer", "test"]
    makefile = root / "Makefile"
    if makefile.is_file():
        try:
            make_text = makefile.read_text(encoding="utf-8", errors="ignore")
        except OSError:
            make_text = ""
        if re.search(r"^test\s*:", make_text, re.M):
            return ["make", "test"]
    return None


class DiffError(Exception):
    """Raised when a requested diff mode cannot be computed."""


class ConfigError(Exception):
    """Raised when .nobluff.toml exists but cannot be trusted."""


def _parse_simple_toml(text: str) -> dict:
    """Parse the documented flat config format without tomllib (3.10).

    Only `key = "string"` and `key = ["a", "b"]` (possibly spanning
    lines) are supported; anything else is a ConfigError rather than
    a guess.
    """
    data: dict = {}
    pending = ""
    for raw in text.splitlines():
        line = raw.strip()
        if pending:
            pending += " " + line
            if "]" not in line:
                continue
            line, pending = pending, ""
        elif not line or line.startswith("#"):
            continue
        elif "=" in line and line.split("=", 1)[1].strip().startswith("[") \
                and "]" not in line:
            pending = line
            continue
        key, sep, value = line.partition("=")
        if not sep or not re.fullmatch(r"[A-Za-z0-9_-]+", key.strip()):
            raise ConfigError(
                f"unsupported config line (flat key = value only): {raw!r}")
        try:
            parsed = ast.literal_eval(value.strip())
        except (ValueError, SyntaxError):
            raise ConfigError(
                f"unsupported config value for {key.strip()!r}: "
                f"{value.strip()!r}") from None
        data[key.strip()] = parsed
    if pending:
        raise ConfigError(f"unterminated list in config: {pending!r}")
    return data


def load_config(root: Path, config_path: str | Path | None = None) -> dict:
    """Load .nobluff.toml defaults; absent file means empty defaults.

    Returns {"path": str | None, "test_command": list[str] | None,
    "claim_files": list[str], "exclude": list[str]}. Raises
    ConfigError on unreadable/invalid config, unknown keys, or
    wrong types — never silently ignores a config the user wrote.
    """
    path = Path(config_path) if config_path else root / CONFIG_NAME
    if config_path and not path.is_file():
        raise ConfigError(f"config file not found: {path}")
    if not path.is_file():
        return {"path": None, "test_command": None,
                "claim_files": [], "exclude": []}
    try:
        if tomllib is not None:
            with path.open("rb") as handle:
                data = tomllib.load(handle)
        else:
            data = _parse_simple_toml(path.read_text(encoding="utf-8"))
    except ConfigError:
        raise
    except Exception as error:  # TOMLDecodeError, OSError, UnicodeDecodeError
        raise ConfigError(f"cannot parse {path}: {error}") from None
    unknown = sorted(set(data) - CONFIG_KEYS)
    if unknown:
        raise ConfigError(
            f"unknown key(s) in {path}: {', '.join(unknown)} "
            f"(known: {', '.join(sorted(CONFIG_KEYS))})")
    test_command = data.get("test_command")
    if test_command is not None:
        if not isinstance(test_command, str) or not test_command.strip():
            raise ConfigError("test_command must be a non-empty string")
        try:
            test_command = shlex.split(test_command)
        except ValueError as error:
            raise ConfigError(f"test_command does not parse: {error}") from None
    lists: dict[str, list[str]] = {}
    for key in ("claim_files", "exclude"):
        value = data.get(key, [])
        if not isinstance(value, list) or not all(
                isinstance(item, str) and item.strip() for item in value):
            raise ConfigError(f"{key} must be a list of non-empty strings")
        lists[key] = value
    return {"path": str(path), "test_command": test_command,
            "claim_files": lists["claim_files"], "exclude": lists["exclude"]}


def _is_excluded(path: str, patterns: list[str]) -> bool:
    for pattern in patterns:
        if fnmatch.fnmatch(path, pattern):
            return True
        prefix = pattern.rstrip("/")
        if "*" not in prefix and "?" not in prefix and (
                path == prefix or path.startswith(prefix + "/")):
            return True
    return False


def _is_git_repo(root: Path) -> bool:
    try:
        result = run(["git", "rev-parse", "--git-dir"], root, timeout=30)
    except (FileNotFoundError, subprocess.TimeoutExpired):
        return False
    return result.returncode == 0


def _require_git_repo(root: Path) -> None:
    if not _is_git_repo(root):
        raise DiffError(f"not a git repository: {root}")


def _git_names(root: Path, *args: str) -> list[str]:
    """Filenames from a git command, NUL-separated so spaces and
    non-ASCII names survive verbatim."""
    return [name for name in git(root, *args, "-z").split("\0") if name]


def _added_lines(diff_text: str) -> list[tuple[str, str]]:
    added: list[tuple[str, str]] = []
    current_file = ""
    in_hunk = False
    for line in diff_text.splitlines():
        if line.startswith("diff --git "):
            current_file, in_hunk = "", False
        elif line.startswith("@@"):
            in_hunk = True
        elif not in_hunk and line.startswith("+++ b/"):
            # git appends a tab after paths containing spaces.
            current_file = line[6:].rstrip("\t")
        elif in_hunk and line.startswith("+"):
            # Inside a hunk every '+' line is content, even "+++...".
            added.append((current_file, line[1:]))
    return added


def diff_summary(root: Path, staged: bool = False,
                 since: str | None = None) -> dict:
    """Summarise the selected diff.

    Default: staged + unstaged changes + untracked files. ``staged``:
    index only (``git diff --cached``). ``since``: committed branch
    changes, ``git diff <ref>...HEAD``. Raises DiffError for a non-repo
    (staged / since modes) or an unresolvable ref. In default mode a
    non-repo is reported via ``scan_incomplete`` instead, so the
    verdict degrades to inconclusive rather than verified.
    """
    if staged or since:
        _require_git_repo(root)
    if since:
        probe = run(["git", "rev-parse", "--verify", "--quiet",
                     f"{since}^{{commit}}"], root, timeout=30)
        if probe.returncode != 0:
            raise DiffError(f"invalid git ref for --since: {since!r}")
        range_spec = f"{since}...HEAD"
        return {
            "mode": f"since {since}",
            "changed_files": _git_names(
                root, "diff", "--name-only", range_spec),
            "untracked_files": [],
            "shortstat": git(root, "diff", "--shortstat", range_spec).strip(),
            "added_lines": _added_lines(
                git(root, "diff", "--unified=0", range_spec)),
            "scan_incomplete": [],
        }
    if staged:
        return {
            "mode": "staged",
            "changed_files": _git_names(
                root, "diff", "--cached", "--name-only"),
            "untracked_files": [],
            "shortstat": git(root, "diff", "--cached", "--shortstat").strip(),
            "added_lines": _added_lines(
                git(root, "diff", "--cached", "--unified=0")),
            "scan_incomplete": [],
        }
    if not _is_git_repo(root):
        return {
            "mode": "worktree",
            "changed_files": [],
            "untracked_files": [],
            "shortstat": "",
            "added_lines": [],
            "scan_incomplete": [
                f"not a git repository: {root}; "
                "secret/debug/TODO scan did not run"],
        }
    # -uall lists untracked files individually instead of collapsing
    # a new directory to "newdir/"; -z keeps non-ASCII and spaced
    # names verbatim instead of quoted octal escapes.
    status = git(root, "status", "--porcelain", "-uall", "-z")
    changed, untracked = [], []
    fields = status.split("\0")
    index = 0
    while index < len(fields):
        entry = fields[index]
        index += 1
        if len(entry) < 4:
            continue
        code, path = entry[:2], entry[3:]
        if "R" in code or "C" in code:
            index += 1  # next NUL field is the original path
        (untracked if code == "??" else changed).append(path)
    # Default mode covers the index too: a staged secret must not
    # become invisible just because it was `git add`ed.
    added_lines = _added_lines(git(root, "diff", "--unified=0"))
    added_lines += _added_lines(
        git(root, "diff", "--cached", "--unified=0"))
    scan_incomplete: list[str] = []
    # Untracked files are invisible to git diff; scan them whole so a
    # brand-new file cannot smuggle in a secret or a debug print.
    # No size cap: a cap is a silent blind spot, so stream line by
    # line and report anything unreadable as incomplete coverage.
    for path in untracked:
        target = root / path
        if not target.is_file():
            scan_incomplete.append(
                f"untracked path is not a readable file: {path}")
            continue
        try:
            with target.open(encoding="utf-8", errors="ignore") as handle:
                for line in handle:
                    added_lines.append((path, line.rstrip("\n")))
        except OSError as error:
            scan_incomplete.append(
                f"could not read untracked file {path}: {error}")
    return {
        "mode": "worktree",
        "changed_files": changed,
        "untracked_files": untracked,
        "shortstat": git(root, "diff", "--shortstat").strip(),
        "added_lines": added_lines,
        "scan_incomplete": scan_incomplete,
    }


def scan_added_lines(added_lines: list[tuple[str, str]],
                     exclude_patterns: list[str] | None = None) -> dict:
    secrets, debug, todos = [], [], []
    for path, line in added_lines:
        if exclude_patterns and _is_excluded(path, exclude_patterns):
            continue
        for pattern, label in SECRET_PATTERNS:
            if pattern.search(line):
                secrets.append({"file": path, "finding": label})
        for pattern, label in DEBUG_PATTERNS:
            if pattern.search(line):
                # print() in a CLI entry point or test is usually fine.
                if "print()" in label and any(
                        part in path for part in ("cli", "test", "__main__", "example")):
                    continue
                debug.append({"file": path, "finding": label, "line": line.strip()[:120]})
        if TODO_PATTERN.search(line):
            todos.append({"file": path, "line": line.strip()[:120]})
    # De-duplicate identical findings (same file + label).
    def dedupe(items: list[dict]) -> list[dict]:
        seen, out = set(), []
        for item in items:
            key = (item["file"], item.get("finding", ""), item.get("line", ""))
            if key not in seen:
                seen.add(key)
                out.append(item)
        return out

    return {"secrets": dedupe(secrets), "debug_leftovers": dedupe(debug),
            "new_todos": dedupe(todos)}


def verify(root: Path, test_command: list[str] | None, claims: list[str],
           run_tests: bool = True, timeout: int = 600,
           staged: bool = False, since: str | None = None,
           config_path: str | Path | None = None) -> dict:
    config = load_config(root, config_path)
    # Config supplies defaults; explicit arguments win. Claims merge
    # (config first, de-duplicated) so --claim adds to, not replaces.
    claims = list(dict.fromkeys([*config["claim_files"], *claims]))
    checks: list[dict] = []

    for claim in claims:
        exists = (root / claim).exists()
        checks.append({
            "name": f"claimed file exists: {claim}",
            "status": "pass" if exists else "fail",
            "detail": "" if exists else "agent claimed this file but it is not on disk",
        })

    diff = diff_summary(root, staged=staged, since=since)
    scan = scan_added_lines(diff["added_lines"], config["exclude"])
    if scan["secrets"]:
        checks.append({"name": "no secrets in added lines", "status": "fail",
                       "detail": "; ".join(f"{s['file']}: {s['finding']}"
                                           for s in scan["secrets"])})
    elif diff["scan_incomplete"]:
        # "No secrets found" means nothing if part of the tree was
        # never scanned; say so instead of passing.
        checks.append({"name": "no secrets in added lines",
                       "status": "inconclusive",
                       "detail": "scan incomplete: "
                                 + "; ".join(diff["scan_incomplete"])})
    else:
        checks.append({"name": "no secrets in added lines", "status": "pass", "detail": ""})
    if scan["debug_leftovers"]:
        checks.append({"name": "no debug leftovers", "status": "warn",
                       "detail": "; ".join(f"{d['file']}: {d['finding']}"
                                           for d in scan["debug_leftovers"][:8])})
    if scan["new_todos"]:
        checks.append({"name": "no new TODO/FIXME", "status": "warn",
                       "detail": f"{len(scan['new_todos'])} added"})

    test_result = None
    if run_tests:
        command = test_command or config["test_command"] \
            or detect_test_command(root)
        if command is None:
            checks.append({"name": "test suite", "status": "inconclusive",
                           "detail": "no test command detected; pass --test-command"})
        else:
            try:
                proc = run(command, root, timeout=timeout)
                output = (proc.stdout + proc.stderr).strip().splitlines()
                test_result = {
                    "command": " ".join(command),
                    "exit_code": proc.returncode,
                    "output_tail": output[-15:],
                }
                checks.append({
                    "name": f"test suite: {' '.join(command)}",
                    "status": "pass" if proc.returncode == 0 else "fail",
                    "detail": f"exit code {proc.returncode}",
                })
            except subprocess.TimeoutExpired:
                checks.append({"name": "test suite", "status": "fail",
                               "detail": f"timed out after {timeout}s"})
            except FileNotFoundError as error:
                checks.append({"name": "test suite", "status": "inconclusive",
                               "detail": f"command not available: {error.filename}"})

    statuses = {check["status"] for check in checks}
    if "fail" in statuses:
        verdict, exit_code = "FAILED", 1
    elif statuses <= {"inconclusive"} or (
            "inconclusive" in statuses and "pass" not in statuses):
        verdict, exit_code = "INCONCLUSIVE", 2
    elif "inconclusive" in statuses:
        verdict, exit_code = "PARTIALLY VERIFIED", 2
    else:
        verdict, exit_code = "VERIFIED", 0

    return {
        "verdict": verdict,
        "exit_code": exit_code,
        "root": str(root),
        "checks": checks,
        "diff": {
            "mode": diff["mode"],
            "changed_files": diff["changed_files"],
            "untracked_files": diff["untracked_files"],
            "shortstat": diff["shortstat"],
            "scan_incomplete": diff["scan_incomplete"],
        },
        "scan": scan,
        "tests": test_result,
        "config": {"path": config["path"], "exclude": config["exclude"]},
    }


def render_markdown(report: dict) -> str:
    icon = {"pass": "✅", "fail": "❌", "warn": "⚠️", "inconclusive": "❔"}
    lines = [f"## Proof of work: {report['verdict']}", ""]
    for check in report["checks"]:
        detail = f" — {check['detail']}" if check["detail"] else ""
        lines.append(f"- {icon[check['status']]} {check['name']}{detail}")
    diff = report["diff"]
    lines += ["", f"Diff mode: {diff.get('mode', 'worktree')}"]
    config = report.get("config") or {}
    if config.get("path"):
        lines.append(f"Config: {config['path']}"
                     + (f" (scan excludes: {', '.join(config['exclude'])})"
                        if config.get("exclude") else ""))
    lines += ["",
              f"Changed: {len(diff['changed_files'])} file(s), "
                  f"untracked: {len(diff['untracked_files'])} file(s)"
                  + (f" ({diff['shortstat']})" if diff["shortstat"] else "")]
    if report["tests"]:
        lines += ["", f"Test command: `{report['tests']['command']}` "
                      f"(exit {report['tests']['exit_code']})", "", "```",
                  *report["tests"]["output_tail"], "```"]
    lines += ["", "_Generated by proof_of_work/scripts/verify.py. "
                  "A claim without this evidence is not done._"]
    return "\n".join(lines)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("path", nargs="?", default=".", help="project root")
    parser.add_argument("--test-command", help="override detected test command")
    parser.add_argument("--claim", action="append", default=[],
                        help="file the agent claimed to create (repeatable)")
    parser.add_argument("--no-run", action="store_true", help="skip running tests")
    parser.add_argument("--json", action="store_true", help="emit JSON")
    parser.add_argument("--timeout", type=int, default=600)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--staged", action="store_true",
                      help="scan only staged changes (git diff --cached)")
    mode.add_argument("--since", metavar="REF",
                      help="scan committed changes since REF (git diff REF...HEAD)")
    parser.add_argument("--config", metavar="FILE",
                        help="config file (default: <path>/.nobluff.toml if present)")
    args = parser.parse_args(argv)

    root = Path(args.path).resolve()
    if not root.is_dir():
        print(f"not a directory: {root}", file=sys.stderr)
        return 2
    try:
        command = shlex.split(args.test_command) if args.test_command else None
    except ValueError as error:
        print(f"error: --test-command does not parse: {error}", file=sys.stderr)
        return 2
    try:
        report = verify(root, command, args.claim,
                        run_tests=not args.no_run, timeout=args.timeout,
                        staged=args.staged, since=args.since,
                        config_path=args.config)
    except (DiffError, ConfigError) as error:
        print(f"error: {error}", file=sys.stderr)
        return 2
    print(json.dumps(report, indent=2, ensure_ascii=False) if args.json
          else render_markdown(report))
    return report["exit_code"]


if __name__ == "__main__":
    sys.exit(main())
