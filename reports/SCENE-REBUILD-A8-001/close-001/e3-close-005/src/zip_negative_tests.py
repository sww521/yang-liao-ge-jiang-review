#!/usr/bin/env python3
"""ZIP shard negative/positive tests via real subprocesses.

YLJ-SCENE-REBUILD-A8-E3-CLOSE-005, problem A. Every verdict below comes
from the real returncode of src/zip_recovery_check.py started with
subprocess.run on a temporary copy of the shards. This harness never
manufactures an exit code. Original shards are hashed before and after
and must be unchanged; every temporary copy is deleted and the deletion
is verified.
"""
import argparse
import hashlib
import json
import os
import shlex
import shutil
import subprocess
import sys
import tempfile

__version__ = "1.0.0"
EXPECTED_SHA = "478138e18596a200b0a32d3e4cfc0256dc81671173d9bdbda3e4feebed3620b9"
PREFIX = "e3-close-003.zip.part-"
COUNT = 7
HERE = os.path.dirname(os.path.abspath(__file__))
PACKAGE_ROOT = os.path.dirname(HERE)


def sha256_file(path):
    digest = hashlib.sha256()
    with open(path, "rb") as fh:
        for chunk in iter(lambda: fh.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def find_parts_dir(explicit):
    candidates = []
    if explicit:
        candidates.append(explicit)
    candidates += [
        os.path.join(PACKAGE_ROOT, "zip-parts-ref"),
        os.path.join(PACKAGE_ROOT, "..", "e3-close-003"),
        os.path.expanduser("~/workspace/yang-scene-a8-e3-close-004/zip-parts-ref"),
    ]
    for cand in candidates:
        cand = os.path.normpath(cand)
        if os.path.isfile(os.path.join(cand, f"{PREFIX}00")):
            return cand
    raise SystemExit(f"FAIL cannot find shard directory, tried {candidates}")


def run_case(case_id, fault, parts_dir, checker, prepare, temp_root=None):
    """prepare(tmpdir) -> ordered list of shard paths inside tmpdir."""
    if temp_root:
        os.makedirs(temp_root, exist_ok=True)
    tmp = tempfile.mkdtemp(prefix=f"zipneg-{case_id}-", dir=temp_root)
    try:
        ordered = prepare(tmp)
        output = os.path.join(tmp, "merged.zip")
        cmd = [sys.executable, checker,
               "--expected-count", str(COUNT),
               "--expected-sha256", EXPECTED_SHA,
               "--prefix", PREFIX,
               "--output", output] + ordered
        proc = subprocess.run(cmd, capture_output=True, text=True)
        result = {
            "id": case_id,
            "fault": fault,
            "temp_copy": tmp,
            "command": shlex.join(cmd),
            "command_argv": cmd,
            "stdout": proc.stdout,
            "stderr": proc.stderr,
            "returncode": proc.returncode,
            "exit_code": proc.returncode,
        }
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    result["temp_copy_deleted"] = not os.path.exists(tmp)
    return result


def copy_shards(parts_dir, tmp, indices, swap_contents=None):
    paths = {}
    for i in range(COUNT):
        src = os.path.join(parts_dir, f"{PREFIX}{i:02d}")
        dst = os.path.join(tmp, f"{PREFIX}{i:02d}")
        shutil.copy2(src, dst)
        paths[i] = dst
    if swap_contents:
        a, b = swap_contents
        with open(paths[a], "rb") as fh:
            data_a = fh.read()
        with open(paths[b], "rb") as fh:
            data_b = fh.read()
        with open(paths[a], "wb") as fh:
            fh.write(data_b)
        with open(paths[b], "wb") as fh:
            fh.write(data_a)
    return [paths[i] for i in indices]


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--parts-dir", default=None,
                    help="directory holding the original seven shards")
    ap.add_argument("--checker", default=os.path.join(HERE, "zip_recovery_check.py"))
    ap.add_argument("--temp-root", default=None,
                    help="parent directory for temporary shard copies "
                         "(default: system temp; use a disk-backed dir "
                         "when /tmp is a small tmpfs)")
    ap.add_argument("--evidence-dir",
                    default=os.path.join(PACKAGE_ROOT, "evidence"))
    ap.add_argument("--version", action="version",
                    version=f"zip_negative_tests {__version__}")
    args = ap.parse_args(argv)

    parts_dir = find_parts_dir(args.parts_dir)
    originals = [os.path.join(parts_dir, f"{PREFIX}{i:02d}") for i in range(COUNT)]
    before = {os.path.basename(p): sha256_file(p) for p in originals}

    cases = [
        ("positive_recovery",
         "none: seven original shards, correct order",
         lambda tmp: copy_shards(parts_dir, tmp, list(range(COUNT))),
         0),
        ("missing_part",
         "temporary copy omits shard part-06 (six shards fed to checker)",
         lambda tmp: copy_shards(parts_dir, tmp, list(range(COUNT - 1))),
         None),
        ("wrong_order",
         "first two shards swapped in the order fed to checker "
         "(part-01 before part-00)",
         lambda tmp: copy_shards(parts_dir, tmp, [1, 0, 2, 3, 4, 5, 6]),
         None),
        ("content_swapped_supplementary",
         "supplementary: contents of part-00 and part-01 swapped, "
         "file names and argument order unchanged",
         lambda tmp: copy_shards(parts_dir, tmp, list(range(COUNT)),
                                 swap_contents=(0, 1)),
         None),
    ]

    results = []
    for case_id, fault, prepare, expected in cases:
        result = run_case(case_id, fault, parts_dir, args.checker, prepare,
                          temp_root=args.temp_root)
        if expected == 0:
            result["expected"] = "returncode == 0"
            result["verdict"] = "PASS" if result["returncode"] == 0 else "FAIL"
        else:
            result["expected"] = "returncode != 0"
            result["verdict"] = "PASS" if result["returncode"] != 0 else "FAIL"
        if not result["temp_copy_deleted"]:
            result["verdict"] = "FAIL"
        results.append(result)
        print(case_id, "returncode", result["returncode"], result["verdict"])

    after = {os.path.basename(p): sha256_file(p) for p in originals}
    originals_unchanged = before == after
    ok = originals_unchanged and all(r["verdict"] == "PASS" for r in results)

    evidence = {
        "task": "YLJ-SCENE-REBUILD-A8-E3-CLOSE-005",
        "harness": f"zip_negative_tests {__version__}",
        "checker": "zip_recovery_check 1.0.0",
        "method": "subprocess.run of the independent checker on temporary "
                  "shard copies; verdicts from real returncode only",
        "parts_dir": parts_dir,
        "expected_count": COUNT,
        "expected_merged_sha256": EXPECTED_SHA,
        "original_shard_sha256_before": before,
        "original_shard_sha256_after": after,
        "original_shards_unchanged": originals_unchanged,
        "results": results,
        "overall": "PASS" if ok else "FAIL",
    }
    os.makedirs(args.evidence_dir, exist_ok=True)
    json_path = os.path.join(args.evidence_dir, "zip-negative-tests.json")
    log_path = os.path.join(args.evidence_dir, "zip-negative-tests.log")
    with open(json_path, "w") as fh:
        json.dump(evidence, fh, indent=1, ensure_ascii=False)
        fh.write("\n")
    with open(log_path, "w") as fh:
        for r in results:
            fh.write(f"=== {r['id']} fault={r['fault']}\n")
            fh.write(f"temp_copy={r['temp_copy']} deleted={r['temp_copy_deleted']}\n")
            fh.write(f"command={r['command']}\n")
            fh.write(f"stdout:\n{r['stdout']}")
            fh.write(f"stderr:\n{r['stderr']}")
            fh.write(f"returncode={r['returncode']} expected={r['expected']} "
                     f"verdict={r['verdict']}\n\n")
        fh.write(f"original_shards_unchanged={originals_unchanged}\n")
        fh.write(f"OVERALL {'PASS' if ok else 'FAIL'}\n")
    print("original_shards_unchanged", originals_unchanged)
    print("ZIP NEGATIVE TESTS", "PASS" if ok else "FAIL")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
