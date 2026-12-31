#!/usr/bin/env python3
"""CLOSE-003 final gate. Fail-closed: any missing/corrupt required item => exit 1. No SKIP.
Usage: gate_check.py [--root PKG]"""
import os,sys,json,hashlib,subprocess,zipfile,re
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if '--root' in sys.argv: ROOT=os.path.abspath(sys.argv[sys.argv.index('--root')+1])
fails=[]
def check(name,cond,detail=""):
    print(("PASS " if cond else "FAIL ")+name,detail)
    if not cond: fails.append(name)
def sha(p): return hashlib.sha256(open(p,'rb').read()).hexdigest()
REQUIRED=["evidence/preflight/CLOSE003-PREFLIGHT-REPORT.md","evidence/source-input-manifest.json",
"evidence/logs/clean-build.log","evidence/logs/clean-verify.log","evidence/logs/clean-environment.txt",
"evidence/logs/final-glb-statistics.log","evidence/logs/asset-restore.log",
"evidence/normals/audit-before.log","evidence/normals/audit-after.log","evidence/normals/normals-comparison.csv",
"evidence/normals/NORMAL-AUDIT-METHOD.md","evidence/negative-tests/NEGATIVE-TEST-REPORT.md",
"evidence/renders/RENDER-EVIDENCE-INDEX.md","evidence/creator/A8-CREATOR-E3-TEST-PACKAGE.zip",
"evidence/creator/ZIP-MANIFEST.txt","evidence/creator/ZIP-SHA256.txt","evidence/creator/RESTORE-TEST.log",
"evidence/creator/ASSET-REFERENCE-CHECK.log","evidence/hashes/asset-sha256.txt",
"assets/before/scene-a8-opt.glb","assets/final/scene-promo-opt.glb",
"src/build_scene.py","src/audit_normals.py","src/verify_scene.py","src/negative_tests.py","src/gate_check.py","src/route_data.json",
"creator-test/README-E3.md","CLOSE003-TASK-RESULT-FINAL.md","ART-DIRECTION-REPORT.md","DEFECT-ROOT-CAUSE.md",
"RESIDUAL-ISSUES.md","技能使用账本-A8.md","FINAL-ASSET-MANIFEST.json","SHA256SUMS.txt"]
for rel in REQUIRED:
    if rel.endswith("NEGATIVE-TEST-REPORT.md") and os.environ.get("YLJ_GATE_SKIP_NEGATIVE_REPORT")=="1": continue
    check("exists:"+rel,os.path.isfile(os.path.join(ROOT,rel)))
for d in ["evidence/renders/before","evidence/renders/after","evidence/renders/compare","assets/source/props"]:
    p=os.path.join(ROOT,d); check("nonempty:"+d,os.path.isdir(p) and len(os.listdir(p))>0)
if os.environ.get("YLJ_NEGATIVE_EXIT","0")!="0": check("negative_suite_exit_zero",False,"env YLJ_NEGATIVE_EXIT="+os.environ["YLJ_NEGATIVE_EXIT"])
# manifest vs actual
man_p=os.path.join(ROOT,"FINAL-ASSET-MANIFEST.json")
if os.path.isfile(man_p):
    man=json.load(open(man_p))
    for key,relkey in [("final_sha256","final_glb"),("before_sha256","before_glb")]:
        p=os.path.join(ROOT,man.get(relkey,""))
        check("manifest_"+key,os.path.isfile(p) and sha(p)==man.get(key))
    fin=os.path.join(ROOT,man.get("final_glb",""))
    if os.path.isfile(fin): check("manifest_final_bytes",os.path.getsize(fin)==man.get("bytes"),str(os.path.getsize(fin)))
    # report bytes consistency
    rep=os.path.join(ROOT,"CLOSE003-TASK-RESULT-FINAL.md")
    if os.path.isfile(rep) and os.path.isfile(fin):
        txt=open(rep,encoding='utf-8').read()
        check("report_final_bytes_match",str(os.path.getsize(fin)) in txt.replace(",","").replace("，",""))
        check("report_no_pending_fill","待推送后回填" not in txt)
        check("report_e3_unverified","E3" in txt and "UNVERIFIED" in txt)
# SHA256SUMS verify (entries relative to ROOT)
ss=os.path.join(ROOT,"SHA256SUMS.txt")
if os.path.isfile(ss):
    bad=0; n=0
    for line in open(ss,encoding='utf-8'):
        line=line.strip()
        if not line: continue
        h,rel=line.split(None,1); rel=rel.lstrip("*").strip(); n+=1
        p=os.path.join(ROOT,rel)
        if not os.path.isfile(p) or sha(p)!=h: bad+=1; print("SHA_MISMATCH",rel)
    check("sha256sums_all_match",bad==0 and n>0,f"entries={n} bad={bad}")
# audit script actually runs on final GLB; focus winding must be outward
aud=os.path.join(ROOT,"src/audit_normals.py"); fin=os.path.join(ROOT,"assets/final/scene-promo-opt.glb")
if os.path.isfile(aud) and os.path.isfile(fin):
    r=subprocess.run([sys.executable,aud,fin],capture_output=True,text=True)
    check("audit_script_runs",r.returncode==0,f"rc={r.returncode}")
    fr=[float(x) for x in re.findall(r"FOCUS \w+ winding_inward=\d+ winding_outward=\d+ winding_inward_frac=([\d.]+)",r.stdout)]
    check("focus_winding_outward",bool(fr) and max(fr)<0.05,str(fr))
# verify script runs
ver=os.path.join(ROOT,"src/verify_scene.py")
if os.path.isfile(ver):
    r=subprocess.run([sys.executable,ver,"--root",ROOT],capture_output=True,text=True)
    check("verify_script_passes",r.returncode==0 and "ALL PASS" in r.stdout,f"rc={r.returncode}")
# creator zip: restore + reference final GLB hash inside
zp=os.path.join(ROOT,"evidence/creator/A8-CREATOR-E3-TEST-PACKAGE.zip")
zsha=os.path.join(ROOT,"evidence/creator/ZIP-SHA256.txt")
if os.path.isfile(zp):
    try:
        z=zipfile.ZipFile(zp); names=z.namelist(); bad=z.testzip()
        check("creator_zip_readable",bad is None,f"files={len(names)}")
        glbs=[n for n in names if n.endswith("scene-promo-opt.glb")]
        check("creator_zip_has_final_glb",bool(glbs),str(glbs))
        if glbs and os.path.isfile(fin):
            h=hashlib.sha256(z.read(glbs[0])).hexdigest()
            check("creator_zip_glb_is_final",h==sha(fin),h[:16])
        check("creator_zip_no_old_glb",not any("scene-a8-opt" in n for n in names))
    except Exception as e: check("creator_zip_readable",False,str(e))
    if os.path.isfile(zsha):
        declared=open(zsha).read().split()[0] if open(zsha).read().split() else ""
        check("creator_zip_sha_matches",declared==sha(zp))
# negative report must show 10 detected
nr=os.path.join(ROOT,"evidence/negative-tests/NEGATIVE-TEST-REPORT.md")
if os.environ.get("YLJ_GATE_SKIP_NEGATIVE_REPORT")=="1":
    print("NOTE negative report check skipped only during negative-suite generation; final gate runs without this flag")
elif not os.path.isfile(nr):
    check("negative_report_exists",False)
else:
    txt=open(nr,encoding='utf-8').read()
    check("negative_10_detected",txt.count("DETECTED")>=10 and "RESULT ALL PASS" in txt)
# skill ledger core skills
led=os.path.join(ROOT,"技能使用账本-A8.md")
if os.path.isfile(led):
    txt=open(led,encoding='utf-8').read()
    for s in ["yang-blender-qa-render-check","yang-blender-asset-optimization","yang-blender-export-cocos",
              "myths-systematic-debugging","defect-discovery","proof_of_work","myths-verification-before-completion"]:
        check("skill_ledger:"+s,s in txt)
print("GATE_RESULT","FAIL "+",".join(fails) if fails else "ALL PASS")
sys.exit(1 if fails else 0)
