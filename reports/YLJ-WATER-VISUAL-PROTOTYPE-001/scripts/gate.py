import os,sys,hashlib,json,zipfile
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
fails=[]
def check(cond,msg):
    print(("PASS " if cond else "FAIL ")+msg)
    if not cond: fails.append(msg)
reports=["TASK-RESULT-FINAL.md","WATER-VISUAL-TECH-DECISION.md","CAUSTICS-PROTOTYPE-REPORT.md","SHORELINE-WETNESS-REPORT.md","SHEEP-WATER-ENTRY-FX-REPORT.md","WATERFALL-SAMPLE-REPORT.md","SEA-SHORE-SAMPLE-REPORT.md","COCOS-EFFECT-COMPATIBILITY.md","PERFORMANCE-COMPARISON.md","VISUAL-SELF-CRITIQUE.md","SKILL-LEARNING-APPLICATION-LEDGER.md","TEST-MATRIX.md","SHA256SUMS.txt"]
for r in reports: check(os.path.getsize(os.path.join(ROOT,r))>200 if os.path.exists(os.path.join(ROOT,r)) else False,f"report {r}")
renders=[f for f in os.listdir(os.path.join(ROOT,"renders")) if f.endswith(".jpg")] if os.path.isdir(os.path.join(ROOT,"renders")) else []
check(len(renders)>=20,f"renders>={20} actual={len(renders)}")
for v in ["A-waterfall.mp4","B-sea-shore.mp4","C-sheep-entry.mp4"]:
    p=os.path.join(ROOT,"videos",v); check(os.path.exists(p) and os.path.getsize(p)>50000,f"video {v}")
sheep=os.path.join(ROOT,"creator-project","water-visual-prototype","assets","resources","sheep-v10.glb")
h=hashlib.sha256(open(sheep,'rb').read()).hexdigest() if os.path.exists(sheep) else ""
check(h=="9c5ee0ca4b0ad48058c9789e18d02a21e6661cd9e2c218404a4c7e8558147e13","sheep V10 frozen hash unchanged")
ts=open(os.path.join(ROOT,"creator-project","water-visual-prototype","assets","scripts","WaterPrototype.ts"),encoding="utf-8").read()
for k in ["ripples.length < 12","splashes.length < 48","trails.length < 8","DIGIT_4","DIGIT_8"]:
    check(k in ts,f"script contains {k}")
eff=open(os.path.join(ROOT,"creator-project","water-visual-prototype","assets","resources","caustics-effect.effect"),encoding="utf-8").read()
check("compute" not in eff.lower() and "webgpu" not in eff.lower(),"effect no compute/webgpu")
check("general-vs:vert" in eff,"effect uses builtin general-vs")
zp=os.path.join(ROOT,"creator-project","water-visual-prototype.zip")
check(os.path.exists(zp) and zipfile.is_zipfile(zp),"creator zip valid")
if os.path.exists(zp):
    names=zipfile.ZipFile(zp).namelist()
    check(any(n.endswith("WaterPrototype.scene") for n in names),"zip contains scene")
    check(any(n.endswith("water-scene.glb") for n in names),"zip contains scene glb")
print("FAILS",len(fails))
sys.exit(1 if fails else 0)
