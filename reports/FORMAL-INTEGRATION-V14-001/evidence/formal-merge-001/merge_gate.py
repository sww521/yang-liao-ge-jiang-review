import pathlib,json,sys,re
root=pathlib.Path(sys.argv[1]); fails=[]
def chk(name,cond):
    print(("PASS " if cond else "FAIL ")+name)
    if not cond: fails.append(name)
gj=json.loads((root/"build-templates/wechatgame/game.json").read_text())
chk("workers空字段不存在","workers" not in gj)
chk("横屏模板",gj.get("deviceOrientation") in ("landscape","landscapeRight"))
assets=[p.relative_to(root).as_posix() for p in (root/"assets").rglob("*") if p.is_file()]
chk("diagnostics不在assets",not any(x in a for a in assets for x in ["DiagnosticEntry","RobotCheck","LogExport"]))
chk("diagnostics物理隔离",(root/"diagnostics").exists())
scenes=[a for a in assets if a.endswith(".scene")]
chk("唯一启动场景Integration",scenes==["assets/Integration.scene"])
meta_ok=all((root/(a+".meta")).exists() for a in assets if not a.endswith(".meta"))
chk("assets Meta配对",meta_ok)
prod=(root/"assets/scripts/production/ProductionConfig.ts").read_text()
chk("topHit关闭 topHitEnabled:false","topHitEnabled: false" in prod)
for k,v in [("qiInitial","30"),("qiCap","100"),("burstCost","60"),("braceDrainPerSec","10")]:
    chk(f"{k}={v}",bool(re.search(k+r"\s*[:=]\s*"+v+r"\b",prod)))
for m in ["ProductionConfig","BulletPhysicsPort","MotionSystem","ProductionInputAdapter","KeyboardGate","BuildGate","AnimationClipGate","ContactLifecycle","LandingJudge","TopHitPolicy","ProductionAssembly"]:
    chk("模块 "+m,any(m in a for a in assets))
chk("ResetGate在ProductionInputAdapter","ResetGate" in (root/"assets/scripts/d1/ProductionInputAdapter.ts").read_text())
print("RESULT","FAIL" if fails else "PASS",len(fails))
sys.exit(1 if fails else 0)
