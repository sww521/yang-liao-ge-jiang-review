import os,sys,hashlib,json
ROOT=os.path.expanduser("~/workspace/yang-forest-lod-water-flow-001/stage/YLJ-FOREST-LOD-WATER-FLOW-PROTOTYPE-001")
required=["TASK-RESULT-FINAL.md","SKILL-LEARNING-APPLICATION-LEDGER.md","TEST-MATRIX.md","VISUAL-SELF-CRITIQUE.md",
"PERFORMANCE-COMPARISON.md","DECISION-AND-RECOMMENDATION.md","FOREST-LOD-IMPLEMENTATION.md","FOREST-LOD-COMPARISON.md",
"FOREST-LOD-ASSET-METRICS.csv","WATERFALL-STRIPES-IMPLEMENTATION.md","WATERFALL-STRIPES-COMPARISON.md",
"FLOW-MAP-IMPLEMENTATION.md","FLOW-MAP-COMPARISON.md",
"images/sheet-forest-lod.png","images/sheet-waterfall-stripes.png","images/sheet-creek-modes.png","images/sheet-lod-switch.png",
"images/combined-wide.png","lod/oak-lod0.glb","lod/oak-lod3.glb","lod/spruce-lod0.glb","lod/spruce-lod3.glb",
"textures/creek-flowmap.png","textures/creek-flowmap.json","scripts/flowmap-creek.effect","scripts/waterfall-stripe.effect",
"scripts/ForestLodWaterFlow.ts","logs/flowmap-test.log","logs/lod-logic-test.log",
"creator-project/forest-lod-water-flow/package.json","creator-project/forest-lod-water-flow/assets/scenes/ForestLodWaterFlow.scene",
"creator-project/forest-lod-water-flow/assets/resources/scene-base.glb"]
fails=[]
for r in required:
    p=os.path.join(ROOT,r); ok=os.path.exists(p) and os.path.getsize(p)>0
    print(("PASS" if ok else "FAIL"),r,os.path.getsize(p) if os.path.exists(p) else "-")
    if not ok: fails.append(r)
# LOD targets from csv
import csv
rows=list(csv.DictReader(open(os.path.join(ROOT,"FOREST-LOD-ASSET-METRICS.csv"))))
for r in rows:
    if r["lod"]=="1" and float(r["tris_vs_lod0_pct"])<30: fails.append(f"{r['species']} lod1 target")
    if r["lod"]=="2" and float(r["tris_vs_lod0_pct"])<70: fails.append(f"{r['species']} lod2 target")
print("LOD targets checked")
# no placeholder claims
for r in required:
    if r.endswith(".md"):
        t=open(os.path.join(ROOT,r),encoding="utf-8").read()
        if "E3 通过" in t or "真机通过" in t: fails.append(r+" false E3 claim")
print("FAILS",fails); sys.exit(1 if fails else 0)
