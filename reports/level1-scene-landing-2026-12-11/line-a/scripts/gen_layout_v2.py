#!/usr/bin/env python3
"""LINE A: build level1-layout-v2-corrected.json from the production v1
layout (read-only). Visual-only changes ONLY:

  1. finish-flag instance: asset finish-flag-n3 -> finish-flag-n3-v2
     (new triangular flag GLB, same logic coords).
  2. mushroom x4 instances: asset mushroom -> mushroom-v2
     (orange-brown cap, same logic coords, same tris).
  3. spring x3 instances: visual_offset_logic_y +20 (PRESENTATION ONLY).
     logic.y stays 40; blender z becomes (40+20)/60.71 = 0.9883 so the
     metal base disc sits on the ground top (60) instead of being buried.
     Collision / trigger data untouched.
  4. floater B/C: visual_only material-override annotations (no coordinate
     change of any kind).
  5. top-level `visual_overrides`: presentation instructions that need no
     new geometry (B/C layering, G1 seam watch, sky decision pending,
     sheep-readability pending).

level_tables (the collision / level data) is copied VERBATIM.
Instance count stays 95; every instance's logic {x, y, depth} is identical
to v1. Run check_layout_v2.py after this to prove it.

Usage: python3 gen_layout_v2.py
"""
import copy
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
LINEA = os.path.dirname(HERE)
PROD = os.path.join(os.path.expanduser("~"), "workspace/goals/"
                     "yang-liao-ge-jiang-mini-game/hidden_files/"
                     "level1-scene-production-2026-12-11")
V1 = os.path.join(PROD, "scene/level1-layout.json")
OUT = os.path.join(LINEA, "scene/level1-layout-v2-corrected.json")
SCALE = 60.71
FLAG_V2 = os.path.join(LINEA, "assets/03-flag/finish-flag-n3-v2.glb")
MUSH_V2 = os.path.join(LINEA, "assets/04-decor/mushroom-v2.glb")


def main():
    with open(V1) as f:
        v1 = json.load(f)
    with open(os.path.join(LINEA, "assets/03-flag/finish-flag-n3-v2-stats.json")) as f:
        flag_stats = json.load(f)
    with open(os.path.join(LINEA, "assets/04-decor/mushroom-v2-stats.json")) as f:
        mush_stats = json.load(f)
    assert flag_stats["triangles"] == 376, flag_stats["triangles"]
    assert mush_stats["triangles"] == 184, mush_stats["triangles"]

    v2 = copy.deepcopy(v1)
    v2["meta"] = dict(v1["meta"])
    v2["meta"]["title"] = ("Level 1 full 3D scene — layout data, LINE A "
                           "corrected v2 (visual-only)")
    v2["meta"]["date"] = "2026-12-11"
    v2["meta"]["derived_from"] = {
        "file": "hidden_files/level1-scene-production-2026-12-11/scene/"
                "level1-layout.json",
        "sha256": "903bfec7ed678fd0f4c4b693ddbba211b302513f99596d3d40ca635c05391581",
        "instances": 95,
    }
    v2["meta"]["line_a"] = ("LINE A 2026-12-11: corrected layout. All 95 "
                            "instances keep their v1 logic coordinates; "
                            "level_tables copied verbatim. Only asset swaps "
                            "(flag v2, mushroom v2), spring visual offsets "
                            "and visual_only annotations change.")
    v2["meta"]["corrections"] = [
        "flag: finish-flag-n3 -> finish-flag-n3-v2 (pure-red TRIANGLE, "
        "confirmed shape; pole/ball/red/origin unchanged; logic 3760,240 "
        "unchanged; tris 400 -> 376). ASSET CHANGE, visual-only.",
        "mushroom x4: mushroom -> mushroom-v2 (cap red 215,60,50 -> "
        "orange-brown 180,120,60; geometry/stem/dots unchanged; logic "
        "unchanged; tris 184 unchanged). ASSET CHANGE, visual-only.",
        "spring x3: visual_offset_logic_y +20 (presentation only). logic.y "
        "stays 40; blender z 0.6589 -> 0.9883 so the base disc sits on the "
        "ground top (60). Trigger/collision data UNCHANGED.",
        "floater B/C: visual_only material-override annotations only "
        "(B underside darker band, C top edge highlight). NO coordinate "
        "change. The 20-unit geometric overlap itself is NOT fixed by any "
        "visual-only means; logic fixes are proposals only, unapproved.",
        "G1 seam / sky 3D-vs-2D / sheep readability / far-mountain crop / "
        "lower empty sky: NO layout change this round; see diff report "
        "for the per-item treatment and the pending-decision proposals.",
    ]
    # level_tables MUST stay verbatim (collision / level data)
    assert v2["level_tables"] == v1["level_tables"]

    by_id = {inst["id"]: inst for inst in v2["instances"]}

    # 1. flag asset swap
    fl = by_id["finish-flag"]
    fl["asset"] = "finish-flag-n3-v2"
    fl["source_glb"] = FLAG_V2
    fl["tris"] = flag_stats["triangles"]
    fl["cocos"] = ("proposed level1/finish-flag-n3-v2 Prefab; flag "
                   "(3760,240)")
    fl["note"] = ("LINE A v2: pure-red TRIANGULAR pennant (hoist 40, fly "
                  "60, apex mid-height); pole 120 / ball / red 228,30,30 / "
                  "origin unchanged from v1 rectangle. Visual-only asset "
                  "change; logic 3760,240 unchanged.")

    # 2. mushroom asset swap x4
    for mid in ("decor-29", "decor-30", "decor-31", "decor-32"):
        m = by_id[mid]
        assert m["asset"] == "mushroom", mid
        m["asset"] = "mushroom-v2"
        m["source_glb"] = MUSH_V2
        m["tris"] = mush_stats["triangles"]
        m["cocos"] = ("proposed level1/mushroom-v2 Prefab, instanced; no "
                      "collision, must not block sheep/crate/floater/"
                      "parabola")
        m["note"] = ("LINE A v2: cap recoloured orange-brown 180,120,60 "
                     "(was red 215,60,50) per user rule 'red only for "
                     "springs and the finish flag'; geometry, cream stem "
                     "and white dots unchanged. Visual-only asset change; "
                     "logic unchanged.")

    # 3. spring visual offset (+20 presentation only)
    for sid in ("spring-1", "spring-2", "spring-3"):
        s = by_id[sid]
        assert s["logic"]["y"] == 40, sid
        s["visual_offset_logic_y"] = 20
        s["blender"]["z"] = round((40 + 20) / SCALE, 4)  # 0.9883
        s["note"] = ("LINE A v2 VISUAL-ONLY: model presentation raised "
                     "20 logic so the metal base disc sits on the ground "
                     "top (60) instead of being buried 40..60; coil shows "
                     "80..116 (was 60..96). logic.y stays 40 — trigger / "
                     "collision data UNCHANGED (see diff report §2).")

    # 4. floater B/C visual_only annotations (no coordinate change)
    b = by_id["floater-b-greybox"]
    b["visual_only"] = {
        "treatment": "B underside: darker material band on the bottom 20 "
                     "logic (material override on the greybox / future B "
                     "model, Cocos-side). Makes the B slab read as a "
                     "separate slab sitting above C instead of a white box "
                     "on C's top.",
        "limitation": "Does NOT fix the occlusion: a sheep standing on C "
                      "top (120..194) is still inside B's volume "
                      "(100..220) while x overlaps. Only a logic change "
                      "can fix that; all logic proposals are UNAPPROVED, "
                      "see diff report §1.",
    }
    b["note"] = ("B sits directly above C (same x, 100 logic higher); "
                 "LINE A v2 visual-only: darker underside band "
                 "(material override, no coordinate change). 20-unit "
                 "overlap UNCHANGED.")
    c = by_id["floater-c"]
    c["visual_only"] = {
        "treatment": "C top edge: lighter rim highlight on the top grass "
                     "edge (material override on floater-a-v4's grass "
                     "material for this instance only, Cocos-side), so "
                     "C's top reads as a landing surface under B.",
        "limitation": "Highlight only; does not change C's collision top "
                      "(120) or B's position.",
    }
    c["note"] = ("LINE A v2 visual-only: top-edge highlight (material "
                 "override, no coordinate change). C top 120 / B bottom "
                 "100 overlap UNCHANGED.")

    # 5. top-level visual_overrides (presentation instructions, no geometry)
    v2["visual_overrides"] = [
        {"id": "vo-bc-layering",
         "scope": ["floater-b-greybox", "floater-c"],
         "kind": "visual-only (material override, Cocos-side)",
         "instruction": "B underside darker band (bottom 20 logic); C top "
                        "edge lighter rim. No coordinate, scale or "
                        "collision change."},
        {"id": "vo-spring-base",
         "scope": ["spring-1", "spring-2", "spring-3"],
         "kind": "visual-only (presentation offset, see visual_offset_logic_y)",
         "instruction": "Render the spring-n2 model 20 logic above its "
                        "logic y (40) so the base disc sits on ground top "
                        "(60). Logic y stays 40 everywhere (trigger, "
                        "level_tables, first-level.ts)."},
        {"id": "vo-g1-seam-watch",
         "scope": ["terrain-g1-0", "terrain-g1-1", "terrain-g1-2",
                   "terrain-g1-3"],
         "kind": "visual-only (watch item, NO change this round)",
         "instruction": "No layout change. Windows目视定接缝是否明显; if "
                        "visible, proposal P-G1 (single 1600-wide ground "
                        "block, new asset) needs approval — NOT built, NOT "
                        "applied."},
        {"id": "vo-sky-pending",
         "scope": "background L0/L1 (mountain-*/cloud-*)",
         "kind": "visual-only (decision pending, NO change this round)",
         "instruction": "3D mountains+clouds stay as built (v1 layout "
                        "unchanged). Unified-scheme recommendation "
                        "(keep 3D, 2D as fallback) is in the diff report "
                        "§5 and is UNDECIDED — pending ChatGPT裁决."},
        {"id": "vo-sheep-readability-pending",
         "scope": ["sheep-v21"],
         "kind": "visual-only (decision pending, NO change this round)",
         "instruction": "No camera change, no sheep scale change. Three "
                        "options (zoom in / accept 'recognisable' / HUD "
                        "assist) are in the diff report §6, UNDECIDED."},
        {"id": "vo-mountain-crop-accept",
         "scope": ["mountain-near-*", "mountain-mid-*", "mountain-far-*"],
         "kind": "visual-only (accept, NO change this round)",
         "instruction": "Frame-top cropping of distant peaks accepted "
                        "for now (reads as a distant range); backup "
                        "proposal (scale 0.4/0.45/0.5 -> 0.32/0.36/0.4) is "
                        "UNAPPROVED, see diff report §6."},
        {"id": "vo-lower-sky-accept",
         "scope": "camera framing",
         "kind": "visual-only (accept, NO change this round)",
         "instruction": "Lower ~45% empty sky accepted for now (real "
                        "camera + 240-deep ground slab). Foreground-band "
                        "proposal is UNAPPROVED, see diff report §6."},
    ]

    with open(OUT, "w") as f:
        json.dump(v2, f, indent=1, ensure_ascii=False)
        f.write("\n")
    print("WROTE:", OUT, os.path.getsize(OUT), "bytes,",
          len(v2["instances"]), "instances")


if __name__ == "__main__":
    main()
