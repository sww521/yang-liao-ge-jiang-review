#!/usr/bin/env python3
"""Final gate: recompute GLB hash, re-run audit_glb.py fresh, parse report image refs.
Usage: final_gate.py [--evidence-root DIR] [--out-json FILE]
Evidence root defaults to ../evidence-reconcile-e3-001 (read-only original).
Exit nonzero on any failed check; prints machine JSON + human log lines.
"""
import os,sys,json,hashlib,subprocess,re,glob
BASE=os.path.dirname(os.path.abspath(__file__))
ROOT=os.path.join(os.path.dirname(BASE),"evidence-reconcile-e3-001")
OUT=os.path.join(BASE,"logs","final-gate.json")
args=sys.argv[1:]
while args:
 a=args.pop(0)
 if a=="--evidence-root": ROOT=args.pop(0)
 elif a=="--out-json": OUT=args.pop(0)
 else: print("FAIL unknown arg",a); sys.exit(2)
ROOT=os.path.abspath(ROOT)
EXP_SHA="9f1c38728481a142c911f256b931640208fb9bad28618300244d1821816d6eb8"
EXP_SIZE=5152652
EXP_BLEND_SHA="3d0a69564da006ce456636d83e06b2c98c070b29c5c0dbf3d8bd77e89d4fc102"
REPORTS=["FINAL-REPORT.md","RENDER-SOURCE-REPORT.md","STRUCTURE-AUDIT-REPORT.md","DISPUTE-RECONCILIATION-REPORT.md","ASSET-LINEAGE-RECHECK.md","WEIGHT-ANIMATION-AUDIT.md","CREATOR-E3-STATUS.md","NEGATIVE-TEST-REPORT.md"]
def sha(p): return hashlib.sha256(open(p,'rb').read()).hexdigest()
checks={}; failures=[]
def check(name,ok,detail=""):
 checks[name]={"ok":bool(ok),"detail":detail}
 print(("PASS " if ok else "FAIL ")+name+(" "+detail if detail else ""),flush=True)
 if not ok: failures.append(name+": "+detail)
 return ok
glb=os.path.join(ROOT,"creator-project","assets","sheep-candidate4-final.glb")
blend=os.path.join(ROOT,"creator-project","source-sheep.blend")
glb_sha=None
if check("glb_exists",os.path.isfile(glb),glb):
 check("glb_size",os.path.getsize(glb)==EXP_SIZE,f"{os.path.getsize(glb)} vs {EXP_SIZE}")
 glb_sha=sha(glb); check("glb_sha256_recomputed",glb_sha==EXP_SHA,glb_sha)
if check("blend_exists",os.path.isfile(blend),blend):
 check("blend_sha256_recomputed",sha(blend)==EXP_BLEND_SHA,sha(blend))
# fresh audit (never read old JSON as current result)
audit_json=os.path.join(BASE,"logs","glb-audit-fresh.json")
cmd=[sys.executable,os.path.join(BASE,"audit_glb.py"),glb,EXP_SHA,audit_json]
print("AUDIT_CMD"," ".join(cmd),flush=True)
r=subprocess.run(cmd,capture_output=True,text=True)
print(r.stdout,end=""); print(r.stderr,end="",file=sys.stderr)
check("audit_rerun_exit0",r.returncode==0,f"exit={r.returncode}")
audit=None
if r.returncode==0 and os.path.isfile(audit_json):
 audit=json.load(open(audit_json))
 check("audit_sha_matches_current_glb",audit.get("sha256")==glb_sha,f"audit={audit.get('sha256')} glb={glb_sha}")
 check("mesh_count_3",audit.get("mesh_count")==3,str(audit.get("mesh_count")))
 check("bones_16",audit.get("bone_count")==16,str(audit.get("bone_count")))
 check("channels_48",audit.get("animation_channels")==48,str(audit.get("animation_channels")))
 check("weights_clean",audit.get("weight_issue_count")==0,str(audit.get("weight_issue_count")))
 check("joints_clean",audit.get("joint_issue_count")==0,str(audit.get("joint_issue_count")))
 check("timestamps_strict",audit.get("timestamp_issue_count")==0,str(audit.get("timestamp_issue_count")))
 check("anim_outputs_clean",audit.get("output_issue_count")==0,str(audit.get("output_issue_count")))
# manifest images
man_path=os.path.join(ROOT,"MANIFEST.json"); man_images={}
if check("manifest_exists",os.path.isfile(man_path),man_path):
 man=json.load(open(man_path))
 for im in man.get("images",[]): man_images[im["file"]]=im["sha256"]
 for f,s in sorted(man_images.items()):
  p=os.path.join(ROOT,"evidence-images",f)
  if not check(f"manifest_image_exists:{f}",os.path.isfile(p),p): continue
  check(f"manifest_image_sha:{f}",sha(p)==s,f)
# report image references: parse .jpg tokens; expand slash shorthand and globs
def expand_ref(tok):
 # tok may be evidence-images/x.jpg, x.jpg, neck-left/right.jpg, hoof-*-bottom.jpg, body-front/back/left/right.jpg
 base=os.path.basename(tok)
 if "*" in base:
  hits=sorted(os.path.basename(p) for p in glob.glob(os.path.join(ROOT,"evidence-images",base)))
  return hits if hits else [base]
 if "/" in tok and not tok.startswith("evidence-images/"):
  parts=tok.split("/"); stem=parts[0]; out=[stem+".jpg"]
  prefix=stem.rsplit("-",1)[0] if "-" in stem else stem
  for seg in parts[1:]:
   seg=seg[:-4] if seg.endswith(".jpg") else seg
   out.append(f"{prefix}-{seg}.jpg")
  return out
 return [base]
ref_detail=[]
for rep in REPORTS:
 rp=os.path.join(ROOT,rep)
 if not check(f"report_exists:{rep}",os.path.isfile(rp),rp): continue
 text=open(rp,encoding="utf-8",errors="replace").read()
 toks=re.findall(r'[A-Za-z0-9_.\-/*]+\.jpg',text)
 for tok in sorted(set(toks)):
  for f in expand_ref(tok):
   p=os.path.normpath(os.path.join(ROOT,"evidence-images",f))
   inside=os.path.commonpath([p,ROOT])==ROOT
   ok_exists=os.path.isfile(p); ok_man=f in man_images
   ok_sha=ok_exists and ok_man and sha(p)==man_images[f]
   ref_detail.append({"report":rep,"token":tok,"file":f,"exists":ok_exists,"in_manifest":ok_man,"sha_match":bool(ok_sha),"inside_evidence_root":inside})
   check(f"report_ref:{rep}:{tok}->{f}",ok_exists and ok_man and ok_sha and inside,
         f"exists={ok_exists} manifest={ok_man} sha_match={bool(ok_sha)} inside={inside}")
result={"evidence_root":ROOT,"glb":glb,"glb_size":os.path.getsize(glb) if os.path.isfile(glb) else None,
 "glb_sha256":glb_sha,"audit_cmd":cmd,"audit_exit":r.returncode,
 "audit_summary":{k:audit.get(k) for k in ("mesh_count","bone_count","animation_channels","weight_issue_count","joint_issue_count","timestamp_issue_count","output_issue_count")} if audit else None,
 "manifest_image_count":len(man_images),"report_ref_count":len(ref_detail),"report_refs":ref_detail,
 "checks":checks,"failures":failures,"result":"PASS" if not failures else "FAIL"}
os.makedirs(os.path.dirname(os.path.abspath(OUT)),exist_ok=True)
json.dump(result,open(OUT,'w'),ensure_ascii=False,indent=1)
print("GATE_JSON",OUT)
print(result["result"],"gate failures=",len(failures))
sys.exit(0 if not failures else 2)
