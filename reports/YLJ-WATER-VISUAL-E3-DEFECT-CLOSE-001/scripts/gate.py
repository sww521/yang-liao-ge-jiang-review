import os,sys,hashlib,zipfile
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
fails=[]
def check(c,m):
    print(("PASS " if c else "FAIL ")+m)
    if not c: fails.append(m)
reports=["TASK-RESULT-FINAL.md","CREATOR-E3-RETEST-REPORT.md","CLOUD-MATERIAL-EXPORT-ROOT-CAUSE.md","CAUSTICS-BOUNDS-FIX-REPORT.md","WATERFALL-CREATOR-REFINE-REPORT.md","SHEEP-ENTRY-VISUAL-REFINE-REPORT.md","PERFORMANCE-COMPARISON.md","REPORT-STATE-SYNC.md","PROJECT-RESTORE-AND-HASH-REPORT.md","GATE-VERIFICATION-REPORT.md","SKILL-LEARNING-APPLICATION-LEDGER.md","TEST-MATRIX.md","KNOWN-ISSUES.md","README.md","SHA256SUMS.txt"]
for r in reports: check(os.path.exists(os.path.join(ROOT,r)) and os.path.getsize(os.path.join(ROOT,r))>200,f"report {r}")
e3=os.path.join(ROOT,"evidence","creator-e3")
check(len([f for f in os.listdir(e3) if f.endswith(".jpg")])>=5,"E3 screenshots>=5")
check(os.path.exists(os.path.join(e3,"water-prototype-log.txt")),"E3 log")
for v in ["A-waterfall.mp4","B-sea-shore.mp4","C-sheep-entry.mp4"]:
    p=os.path.join(ROOT,"videos",v); check(os.path.exists(p) and os.path.getsize(p)>50000,f"video {v}")
zp=os.path.join(ROOT,"creator-project","water-visual-prototype.zip")
check(os.path.exists(zp) and zipfile.is_zipfile(zp),"creator zip valid")
if os.path.exists(zp):
    names=zipfile.ZipFile(zp).namelist()
    for suf in ["WaterPrototype.scene","water-scene.glb","sheep-v10.glb","caustics-effect.effect","WaterPrototype.ts","caustics.png"]:
        check(any(n.endswith(suf) for n in names),f"zip contains {suf}")
    sheep=[n for n in names if n.endswith("sheep-v10.glb")][0]
    h=hashlib.sha256(zipfile.ZipFile(zp).read(sheep)).hexdigest()
    check(h=="9c5ee0ca4b0ad48058c9789e18d02a21e6661cd9e2c218404a4c7e8558147e13","frozen sheep hash in zip")
ts=open(os.path.join(ROOT,"creator-project","water-visual-prototype","assets","scripts","WaterPrototype.ts"),encoding="utf-8").read()
for k in ["applyFxVisibility","ripples.length < 12","splashes.length < 48","trails.length < 8"]:
    check(k in ts,f"script {k}")
eff=open(os.path.join(ROOT,"creator-project","water-visual-prototype","assets","resources","caustics-effect.effect"),encoding="utf-8").read()
check("smoothstep(1.0, 0.72" in eff,"effect edge fade")
print("FAILS",len(fails)); sys.exit(1 if fails else 0)
