#!/usr/bin/env python3
"""Independent ZIP shard recovery checker (YLJ-SCENE-REBUILD-A8-E3-CLOSE-005).

Receives shard files as positional arguments, in the order they should be
merged, and actually performs, in order:
  1. shard count check
  2. shard order check (file names must be <prefix>00 .. <prefix>NN-1
     in argument order)
  3. merge into the output file
  4. ZIP integrity check (zipfile testzip reads every member)
  5. SHA256 check of the merged file

Exit codes (real process exit codes, never manufactured by a test harness):
  0  all checks passed
  2  shard count mismatch
  3  shard order mismatch
  4  merge / IO failure (including a missing shard file)
  5  ZIP integrity failure
  6  SHA256 mismatch
"""
import argparse
import hashlib
import json
import os
import sys
import zipfile

__version__ = "1.0.0"


def fail(code, stage, message, detail=None):
    print(f"FAIL stage={stage} {message}")
    print(json.dumps({"ok": False, "stage": stage, "exit_code": code,
                      "message": message, "detail": detail},
                     ensure_ascii=False))
    return code


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("parts", nargs="+", help="shard files in merge order")
    ap.add_argument("--expected-count", type=int, required=True)
    ap.add_argument("--expected-sha256", required=True)
    ap.add_argument("--prefix", default="e3-close-003.zip.part-",
                    help="expected shard file-name prefix before the index")
    ap.add_argument("--output", required=True, help="merged ZIP output path")
    ap.add_argument("--version", action="version",
                    version=f"zip_recovery_check {__version__}")
    args = ap.parse_args(argv)

    # 1. count check
    if len(args.parts) != args.expected_count:
        return fail(2, "count",
                    f"expected {args.expected_count} shards, got {len(args.parts)}",
                    {"parts": [os.path.basename(p) for p in args.parts]})
    print(f"PASS count shards={len(args.parts)}")

    # 2. order check: names must be prefix00, prefix01, ... in argument order
    expected_names = [f"{args.prefix}{i:02d}" for i in range(args.expected_count)]
    actual_names = [os.path.basename(p) for p in args.parts]
    if actual_names != expected_names:
        return fail(3, "order",
                    f"expected order {expected_names}, got {actual_names}",
                    {"expected": expected_names, "actual": actual_names})
    print(f"PASS order first={actual_names[0]} last={actual_names[-1]}")

    # 3. merge (streaming, shard by shard, in argument order)
    digest = hashlib.sha256()
    total = 0
    try:
        with open(args.output, "wb") as out:
            for part in args.parts:
                with open(part, "rb") as fh:
                    while True:
                        chunk = fh.read(1024 * 1024)
                        if not chunk:
                            break
                        out.write(chunk)
                        digest.update(chunk)
                        total += len(chunk)
    except OSError as exc:
        return fail(4, "merge", f"merge failed: {exc.__class__.__name__}: {exc}",
                    {"parts": actual_names})
    merged_sha = digest.hexdigest()
    print(f"PASS merge bytes={total} output={args.output}")

    # 4. ZIP integrity: open the merged file and read every member (CRC check)
    try:
        with zipfile.ZipFile(args.output) as zf:
            names = zf.namelist()
            bad = zf.testzip()
    except zipfile.BadZipFile:
        return fail(5, "zip_integrity", "merged file is not a readable ZIP",
                    {"merged_sha256": merged_sha, "bytes": total})
    if bad is not None:
        return fail(5, "zip_integrity", f"CRC failure in member {bad}",
                    {"merged_sha256": merged_sha, "bytes": total})
    if not names:
        return fail(5, "zip_integrity", "ZIP contains no members",
                    {"merged_sha256": merged_sha, "bytes": total})
    print(f"PASS zip_integrity members={len(names)} testzip=None")

    # 5. SHA256 check
    if merged_sha != args.expected_sha256:
        return fail(6, "sha256",
                    f"merged sha256 {merged_sha} != expected {args.expected_sha256}",
                    {"merged_sha256": merged_sha, "bytes": total,
                     "members": len(names)})
    print(f"PASS sha256 {merged_sha}")
    print(json.dumps({"ok": True, "stage": "complete", "exit_code": 0,
                      "merged_sha256": merged_sha, "bytes": total,
                      "members": len(names), "parts": actual_names},
                     ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
