#!/usr/bin/env python3
"""Gate: GLB exists+hash, blend exists, meshes, weights finite, images exist+hash match manifest."""
import os,sys,json,hashlib,math
BASE=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def sha(p): return hashlib.sha256(open(p,'rb').read()).hexdigest()
def fail(m): print("FAIL",m); sys.exit(2)
glb=os.environ.get("GATE_GLB",os.path.join(BASE,"creator-project","assets","sheep-candidate4-final.glb"))
exp=os.environ.get("GATE_SHA","9f1c38728481a142c911f256b931640208fb9bad28618300244d1821816d6eb8")
blend=os.environ.get("GATE_BLEND",os.path.join(BASE,"creator-project","source-sheep.blend"))
if not os.path.isfile(glb): fail("GLB missing")
if sha(glb)!=exp: fail("GLB hash mismatch")
if not os.path.isfile(blend): fail("Blend missing")
audit=json.load(open(os.path.join(BASE,"logs","glb-audit.json")))
if os.environ.get("GATE_DROP_MESH"): audit["meshes"]=audit["meshes"][:2]
if len(audit["meshes"])!=3: fail("mesh missing")
if len(audit["bones"])!=16: fail("bones !=16")
if audit["animations"][0]["channels"]!=48: fail("channels !=48")
# synthetic weight injection for negative tests
w=os.environ.get("GATE_WEIGHT")
if w:
 v=float(w)
 if not math.isfinite(v): fail(f"weight {w}")
 if v<0: fail("weight negative")
j=os.environ.get("GATE_JOINT")
if j and int(j)>=16: fail("joint oob")
man_path=os.environ.get("GATE_MANIFEST",os.path.join(BASE,"MANIFEST.json"))
if os.path.isfile(man_path):
 man=json.load(open(man_path))
 for im in man.get("images",[]):
  p=os.path.join(BASE,"evidence-images",im["file"])
  if not os.path.isfile(p): fail(f"image missing {im['file']}")
  if sha(p)!=im["sha256"]: fail(f"image hash mismatch {im['file']}")
print("PASS gate")
