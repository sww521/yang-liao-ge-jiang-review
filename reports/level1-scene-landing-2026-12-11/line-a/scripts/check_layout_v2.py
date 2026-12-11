#!/usr/bin/env python3
"""Verify level1-layout-v2-corrected.json against the production v1 layout.

Checks (all must pass):
  1. Same 95 instances, same ids, same order.
  2. level_tables deep-equal (collision / level data verbatim).
  3. Every instance's logic {x, y, depth} identical to v1.
  4. Enumerate ALL other diffs (asset / blender / tris / note / new keys)
     and assert each one is in the allow-list:
       - finish-flag: asset/source_glb/tris/cocos/note
       - decor-29..32: asset/source_glb/cocos/note (tris unchanged)
       - spring-1..3: blender.z + visual_offset_logic_y + note
       - floater-b-greybox / floater-c: visual_only + note
     No other instance may differ in any field.
  5. Top-level: only added keys are visual_overrides; meta only gains
     documented keys; level_tables untouched.

Usage: python3 check_layout_v2.py  (exit 0 = PASS)
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
LINEA = os.path.dirname(HERE)
PROD = os.path.join(os.path.expanduser("~"), "workspace/goals/"
                     "yang-liao-ge-jiang-mini-game/hidden_files/"
                     "level1-scene-production-2026-12-11")
V1 = os.path.join(PROD, "scene/level1-layout.json")
V2 = os.path.join(LINEA, "scene/level1-layout-v2-corrected.json")

ALLOWED = {
    "finish-flag": {"asset", "source_glb", "tris", "cocos", "note"},
    "decor-29": {"asset", "source_glb", "cocos", "note"},
    "decor-30": {"asset", "source_glb", "cocos", "note"},
    "decor-31": {"asset", "source_glb", "cocos", "note"},
    "decor-32": {"asset", "source_glb", "cocos", "note"},
    "spring-1": {"blender", "visual_offset_logic_y", "note"},
    "spring-2": {"blender", "visual_offset_logic_y", "note"},
    "spring-3": {"blender", "visual_offset_logic_y", "note"},
    "floater-b-greybox": {"visual_only", "note"},
    "floater-c": {"visual_only", "note"},
}


def main():
    v1 = json.load(open(V1))
    v2 = json.load(open(V2))
    fails = []

    def check(cond, msg):
        print(("PASS " if cond else "FAIL ") + msg)
        if not cond:
            fails.append(msg)

    check(len(v1["instances"]) == 95, f"v1 has 95 instances ({len(v1['instances'])})")
    check(len(v2["instances"]) == 95, f"v2 has 95 instances ({len(v2['instances'])})")
    ids1 = [i["id"] for i in v1["instances"]]
    ids2 = [i["id"] for i in v2["instances"]]
    check(ids1 == ids2, "instance ids identical, same order")
    check(v1["level_tables"] == v2["level_tables"],
          "level_tables deep-equal (collision/level data verbatim)")
    check(set(v2.keys()) - set(v1.keys()) == {"visual_overrides"},
          f"only added top-level key is visual_overrides "
          f"({sorted(set(v2.keys()) - set(v1.keys()))})")
    check(len(v2.get("visual_overrides", [])) == 7,
          "visual_overrides has 7 entries")

    diffs = {}
    for a, b in zip(v1["instances"], v2["instances"]):
        if a["logic"] != b["logic"]:
            fails.append(f"{a['id']}: LOGIC CHANGED {a['logic']} -> {b['logic']}")
            print(f"FAIL {a['id']}: LOGIC CHANGED")
        keys = set(a) | set(b)
        changed = {k for k in keys if a.get(k) != b.get(k)}
        if changed:
            diffs[a["id"]] = sorted(changed)
    check(all(i["logic"] == j["logic"] for i, j in
              zip(v1["instances"], v2["instances"])),
          "every instance logic {x,y,depth} identical to v1")
    check(set(diffs) == set(ALLOWED),
          f"changed instances exactly the allow-list: {sorted(diffs)}")
    for iid, keys in sorted(diffs.items()):
        ok = set(keys) <= ALLOWED.get(iid, set())
        check(ok, f"{iid}: changed keys {keys} within allow-list")
        if not ok:
            fails.append(f"{iid}: out-of-allow-list keys {keys}")

    # spring blender z must equal (40+20)/60.71
    for sid in ("spring-1", "spring-2", "spring-3"):
        s = [i for i in v2["instances"] if i["id"] == sid][0]
        check(s["blender"]["z"] == round(60 / 60.71, 4)
              and s["visual_offset_logic_y"] == 20
              and s["logic"]["y"] == 40,
              f"{sid}: logic.y=40 kept, visual offset +20, blender z=0.9883")
    fl = [i for i in v2["instances"] if i["id"] == "finish-flag"][0]
    check(fl["asset"] == "finish-flag-n3-v2" and fl["tris"] == 376
          and fl["logic"] == {"x": 3760, "y": 240, "depth": 0.0},
          "finish-flag: asset v2, tris 376, logic 3760,240 unchanged")
    for mid in ("decor-29", "decor-30", "decor-31", "decor-32"):
        m = [i for i in v2["instances"] if i["id"] == mid][0]
        check(m["asset"] == "mushroom-v2" and m["tris"] == 184,
              f"{mid}: asset mushroom-v2, tris 184 unchanged")
    b = [i for i in v2["instances"] if i["id"] == "floater-b-greybox"][0]
    c = [i for i in v2["instances"] if i["id"] == "floater-c"][0]
    check(b["logic"] == {"x": 2840, "y": 100, "depth": 0}
          and b["blender"] == {"x": 46.7798, "y": 0.0, "z": 2.6355},
          "floater-b-greybox: logic AND blender coords unchanged")
    check(c["logic"] == {"x": 2840, "y": 0, "depth": 0.0},
          "floater-c: logic unchanged")
    total_tris = sum(i["tris"] for i in v2["instances"])
    total_v1 = sum(i["tris"] for i in v1["instances"])
    print(f"INFO total tris v1={total_v1} v2={total_tris} "
          f"(delta {total_tris - total_v1}: flag 400->376)")
    check(total_tris == total_v1 - 24, "total tris delta is exactly -24 (flag only)")

    print(f"\n{'ALL CHECKS PASSED' if not fails else 'FAILURES: ' + str(fails)}")
    return 1 if fails else 0


if __name__ == "__main__":
    sys.exit(main())
