#!/usr/bin/env python3
"""Real negative tests: temp copies, real subprocess, real exit codes.

Version 2.0.0 (YLJ-SCENE-REBUILD-A8-E3-CLOSE-005). The v1 zip_test()
merged shards inside the harness and manufactured exit_code=1/0 itself;
that is removed. ZIP cases L/M and the positive ZIP recovery now start
the independent src/zip_recovery_check.py with subprocess.run on a
temporary shard copy and record its real returncode.

Usage: python3 negative_tests.py --root <extracted e3-close-004 bundle>
       --parts-dir <directory with the seven e3-close-003 shards>
"""
import argparse
import hashlib
import json
import os
import shlex
import shutil
import struct
import subprocess
import sys
import tempfile

__version__ = "2.0.0"
HERE = os.path.dirname(os.path.abspath(__file__))
PACKAGE_ROOT = os.path.dirname(HERE)
HIGH_SHA = "58540b00a08eece25bce2cdd33c09227275449c6ae9acaf374d81aea34c6d4c7"
ZIP_SHA = "478138e18596a200b0a32d3e4cfc0256dc81671173d9bdbda3e4feebed3620b9"
ZIP_PREFIX = "e3-close-003.zip.part-"

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--root", default=PACKAGE_ROOT,
                    help="bundle root containing src/assets/props/creator")
parser.add_argument("--parts-dir", default=None,
                    help="directory holding the seven original ZIP shards")
parser.add_argument("--evidence-dir",
                    default=os.path.join(PACKAGE_ROOT, "evidence"))
parser.add_argument("--temp-root", default=None,
                    help="parent dir for temp copies (disk-backed when "
                         "/tmp is a small tmpfs)")
parser.add_argument("--version", action="version",
                    version=f"negative_tests {__version__}")
args = parser.parse_args()
ROOT = os.path.abspath(args.root)
if args.temp_root:
    os.makedirs(args.temp_root, exist_ok=True)


def find_parts_dir():
    candidates = []
    if args.parts_dir:
        candidates.append(args.parts_dir)
    candidates += [
        os.path.join(ROOT, "zip-parts-ref"),
        os.path.join(PACKAGE_ROOT, "..", "e3-close-003"),
        os.path.expanduser(
            "~/workspace/yang-scene-a8-e3-close-004/zip-parts-ref"),
    ]
    for cand in candidates:
        cand = os.path.normpath(cand)
        if os.path.isfile(os.path.join(cand, f"{ZIP_PREFIX}00")):
            return cand
    raise SystemExit(f"FAIL cannot find shard directory, tried {candidates}")


def make_copy():
    tmp = tempfile.mkdtemp(prefix="negtest-", dir=args.temp_root)
    for d in ["src", "assets", "props", "creator"]:
        shutil.copytree(os.path.join(ROOT, d), os.path.join(tmp, d),
                        ignore=shutil.ignore_patterns("*.blend", "__pycache__"))
    if os.path.exists(os.path.join(ROOT, "MANIFEST.json")):
        shutil.copy2(os.path.join(ROOT, "MANIFEST.json"),
                     os.path.join(tmp, "MANIFEST.json"))
    return tmp


def mutate_glb(path, fn):
    data = open(path, "rb").read()
    clen, _ = struct.unpack("<II", data[12:20])
    gltf = json.loads(data[20:20 + clen])
    rest = data[20 + clen:]
    fn(gltf)
    js = json.dumps(gltf).encode()
    js += b" " * ((4 - len(js) % 4) % 4)
    out = (b"glTF" + struct.pack("<II", 2, 12 + 8 + len(js) + len(rest))
           + struct.pack("<I", len(js)) + b"JSON" + js + rest)
    open(path, "wb").write(out)


results = []


def test(name, fault, setup, argv):
    tmp = make_copy()
    try:
        setup(tmp)
        cmd = [sys.executable] + argv
        proc = subprocess.run(cmd, cwd=tmp, capture_output=True, text=True)
        result = {"id": name, "fault": fault, "temp_copy": tmp,
                  "command": shlex.join(cmd), "command_argv": cmd,
                  "returncode": proc.returncode,
                  "exit_code": proc.returncode,
                  "stdout": proc.stdout.strip()[-500:],
                  "stderr": proc.stderr.strip()[-500:],
                  "detected": proc.returncode != 0,
                  "restored": "temp copy discarded, original untouched"}
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    result["temp_copy_deleted"] = not os.path.exists(tmp)
    results.append(result)
    print(name, "returncode", result["returncode"],
          "detected", result["detected"])


def rm(path):
    return lambda tmp: os.remove(os.path.join(tmp, path))


test("A_glb_missing", "remove high GLB", rm("assets/scene-a8-high.glb"),
     ["src/audit_bridge.py"])


def corrupt(tmp):
    path = os.path.join(tmp, "assets/scene-a8-high.glb")
    data = bytearray(open(path, "rb").read())
    data[-10] ^= 0xFF
    open(path, "wb").write(data)


test("B_glb_hash_wrong", "flip GLB byte", corrupt,
     ["src/gates.py", "hash", "assets/scene-a8-high.glb", HIGH_SHA])
test("C_route_data_missing", "remove route_data", rm("src/route_data.json"),
     ["src/audit_bridge.py"])
test("D_texture_missing", "remove wood texture", rm("src/textures/wood.png"),
     ["src/gates.py", "deps"])
test("E_props_missing", "remove bell prop", rm("props/bell.glb"),
     ["src/gates.py", "deps"])
test("F_creator_scene_missing", "remove creator scene",
     rm("creator/assets/scene/scene-a8-opt.glb"), ["src/gates.py", "creator"])
test("G_creator_sheep_missing", "remove sheep",
     rm("creator/assets/sheep/sheep-candidate4-final.glb"),
     ["src/gates.py", "creator"])


def plank_count(tmp):
    path = os.path.join(tmp, "src/route_data.json")
    data = json.load(open(path))
    data["bridge"]["planks"] = 15
    json.dump(data, open(path, "w"))


test("H_plank_count_mismatch", "route planks=15", plank_count,
     ["src/audit_bridge.py"])
test("I_delete_plank", "delete plank node in GLB",
     lambda tmp: mutate_glb(
         os.path.join(tmp, "assets/scene-a8-high.glb"),
         lambda g: g.__setitem__(
             "nodes", [n for n in g["nodes"]
                       if n.get("name") != "bridge_plank_7"])),
     ["src/audit_bridge.py"])


def move_plank(tmp):
    def fn(g):
        for n in g["nodes"]:
            if n.get("name") == "bridge_plank_7":
                t = n.get("translation", [0, 0, 0])
                n["translation"] = [t[0] + 0.45, t[1], t[2] - 0.22]
    mutate_glb(os.path.join(tmp, "assets/scene-a8-high.glb"), fn)


test("J_net_gap_expand", "move plank along axis", move_plank,
     ["src/audit_bridge.py"])


def raise_plank(tmp):
    def fn(g):
        for n in g["nodes"]:
            if n.get("name") == "bridge_plank_7":
                t = n.get("translation", [0, 0, 0])
                n["translation"] = [t[0], t[1] + 0.6, t[2]]
    mutate_glb(os.path.join(tmp, "assets/scene-a8-high.glb"), fn)


test("K_plank_height", "raise plank 0.6m", raise_plank,
     ["src/audit_bridge.py"])

# L/M/P ZIP cases: independent checker subprocess on temp shard copies.
parts_dir = find_parts_dir()
checker = os.path.join(HERE, "zip_recovery_check.py")


def sha256_file(path):
    digest = hashlib.sha256()
    with open(path, "rb") as fh:
        for chunk in iter(lambda: fh.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


originals = [os.path.join(parts_dir, f"{ZIP_PREFIX}{i:02d}") for i in range(7)]
shard_hashes_before = {os.path.basename(p): sha256_file(p) for p in originals}


def zip_test(name, fault, order, expect_detected):
    tmp = tempfile.mkdtemp(prefix="negzip-", dir=args.temp_root)
    try:
        copied = {}
        for i in range(7):
            dst = os.path.join(tmp, f"{ZIP_PREFIX}{i:02d}")
            shutil.copy2(os.path.join(parts_dir, f"{ZIP_PREFIX}{i:02d}"), dst)
            copied[i] = dst
        cmd = [sys.executable, checker,
               "--expected-count", "7",
               "--expected-sha256", ZIP_SHA,
               "--prefix", ZIP_PREFIX,
               "--output", os.path.join(tmp, "merged.zip")]
        cmd += [copied[i] for i in order]
        proc = subprocess.run(cmd, capture_output=True, text=True)
        detected = proc.returncode != 0
        result = {"id": name, "fault": fault, "temp_copy": tmp,
                  "command": shlex.join(cmd), "command_argv": cmd,
                  "returncode": proc.returncode,
                  "exit_code": proc.returncode,
                  "stdout": proc.stdout, "stderr": proc.stderr,
                  "detected": detected,
                  "expected_detected": expect_detected,
                  "restored": "temp copy discarded, original shards untouched"}
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    result["temp_copy_deleted"] = not os.path.exists(tmp)
    results.append(result)
    print(name, "returncode", result["returncode"], "detected", detected)


zip_test("L_zip_part_missing",
         "temporary copy fed to checker without part-06",
         [0, 1, 2, 3, 4, 5], True)
zip_test("M_zip_order_wrong",
         "first two shards swapped in checker argument order",
         [1, 0, 2, 3, 4, 5, 6], True)
zip_test("P_zip_positive_recovery",
         "none: seven shards, correct order",
         [0, 1, 2, 3, 4, 5, 6], False)


def manifest_missing(tmp):
    json.dump({"files": [{"path": "assets/scene-a8-high.glb"}]},
              open(os.path.join(tmp, "MANIFEST.json"), "w"))
    os.remove(os.path.join(tmp, "assets/scene-a8-high.glb"))


test("N_manifest_ref_missing", "delete manifest-referenced file",
     manifest_missing, ["src/gates.py", "manifest"])

shard_hashes_after = {os.path.basename(p): sha256_file(p) for p in originals}
originals_unchanged = shard_hashes_before == shard_hashes_after

negatives = [r for r in results if r["id"] != "P_zip_positive_recovery"]
positive = [r for r in results if r["id"] == "P_zip_positive_recovery"]
ok = (len(negatives) == 14
      and all(r["detected"] and r["temp_copy_deleted"] for r in negatives)
      and len(positive) == 1 and positive[0]["returncode"] == 0
      and positive[0]["temp_copy_deleted"]
      and originals_unchanged)

os.makedirs(args.evidence_dir, exist_ok=True)
evidence = {"task": "YLJ-SCENE-REBUILD-A8-E3-CLOSE-005",
            "harness": f"negative_tests {__version__}",
            "root": ROOT, "parts_dir": parts_dir,
            "original_shards_unchanged": originals_unchanged,
            "results": results, "overall": "PASS" if ok else "FAIL"}
with open(os.path.join(args.evidence_dir, "negative-tests-full.json"), "w") as fh:
    json.dump(evidence, fh, indent=1, ensure_ascii=False)
    fh.write("\n")
with open(os.path.join(args.evidence_dir, "negative-tests-full.log"), "w") as fh:
    for r in results:
        fh.write(json.dumps(r, ensure_ascii=False) + "\n")
    fh.write(f"original_shards_unchanged={originals_unchanged}\n")
print("original_shards_unchanged", originals_unchanged)
print("NEGATIVE TESTS", len(negatives), "negative +",
      len(positive), "positive", "PASS" if ok else "FAIL")
sys.exit(0 if ok else 1)
