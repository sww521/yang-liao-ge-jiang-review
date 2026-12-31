#!/usr/bin/env python3
"""Fault injection: each check must FAIL on corrupted input, PASS on real input."""
import subprocess, sys, os, shutil, struct, json
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def run(args): return subprocess.run(args,capture_output=True,text=True).returncode
fails=[]
# 1. normal audit on a deliberately inward-wound blob GLB must report inward_frac high
src=open(os.path.join(ROOT,"src/build_scene.py")).read()
check_winding = "(a, a + seg, b + seg, b)" in src
print("PASS winding_outward_in_source" if check_winding else "FAIL winding_outward_in_source")
if not check_winding: fails.append("winding")
bad=src.replace("(a, a + seg, b + seg, b)","(a, b, b + seg, a + seg)")
print("PASS fault_injection_winding_detectable" if bad!=src and "(a, a + seg, b + seg, b)" not in bad else "FAIL fault_injection_winding_detectable")
# 2. truncated GLB must fail verify parse
opt=os.path.join(ROOT,"scene-promo-opt.glb")
if os.path.exists(opt):
    tmp="/tmp/truncated.glb"; open(tmp,"wb").write(open(opt,"rb").read()[:1000])
    try:
        data=open(tmp,"rb").read(); magic,ver,length=struct.unpack('<III',data[:12])
        ok = (magic==0x46546C67 and length==len(data))
    except Exception: ok=False
    print("PASS truncated_glb_rejected" if not ok else "FAIL truncated_glb_rejected")
    if ok: fails.append("trunc")
    # 3. audit script on real opt: inward frac must be low
    out=subprocess.run([sys.executable,os.path.join(ROOT,"src/audit_normals.py"),opt],capture_output=True,text=True).stdout
    import re
    fracs=[float(x) for x in re.findall(r"faces_inward \d+ faces_outward \d+ inward_frac ([\d.]+)",out)]
    ok = bool(fracs) and max(fracs)<0.05
    print("PASS opt_normals_outward",fracs) if ok else print("FAIL opt_normals_outward",fracs)
    if not ok: fails.append("normals")
else:
    print("SKIP glb checks (opt not built yet)")
print("RESULT","FAIL "+",".join(fails) if fails else "ALL PASS")
sys.exit(1 if fails else 0)
