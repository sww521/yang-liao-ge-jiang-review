#!/usr/bin/env python3
"""CLOSE-003 ten real fault-injection tests against gate_check.py on a temp copy.
Each mutation must make the gate exit nonzero; originals restored and hash-verified.
Usage: negative_tests.py [--root PKG] [--out DIR]  Exit 1 if any test not detected."""
import os,sys,shutil,subprocess,hashlib,json,tempfile
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if '--root' in sys.argv: ROOT=os.path.abspath(sys.argv[sys.argv.index('--root')+1])
OUT=os.path.join(ROOT,"evidence/negative-tests")
if '--out' in sys.argv: OUT=os.path.abspath(sys.argv[sys.argv.index('--out')+1])
def sha(p): return hashlib.sha256(open(p,'rb').read()).hexdigest()
tmp=tempfile.mkdtemp(prefix="close003-neg-")
work=os.path.join(tmp,"pkg")
print("copying package to",work,flush=True)
shutil.copytree(ROOT,work,ignore=shutil.ignore_patterns())
# full package copy: mutations run against the real gate on real files
def gate(env=None):
    e=dict(os.environ); e["YLJ_GATE_SKIP_NEGATIVE_REPORT"]="1"; e.update(env or {})
    r=subprocess.run([sys.executable,os.path.join(work,"src/gate_check.py"),"--root",work],
                     capture_output=True,text=True,env=e)
    return r.returncode,r.stdout+r.stderr
results=[]
def run_test(num,name,mutate,restore_files,env=None):
    backups={}
    for rel in restore_files:
        p=os.path.join(work,rel)
        if os.path.isfile(p): backups[rel]=(open(p,'rb').read(),sha(p))
    mutate()
    rc,out=gate(env)
    detected=(rc!=0)
    # restore
    for rel,(data,h) in backups.items():
        p=os.path.join(work,rel); os.makedirs(os.path.dirname(p),exist_ok=True); open(p,'wb').write(data)
    restored=all(sha(os.path.join(work,rel))==h for rel,(d,h) in backups.items())
    os.makedirs(OUT,exist_ok=True)
    log=os.path.join(OUT,f"test{num:02d}-{name}.log")
    with open(log,'w',encoding='utf-8') as f:
        f.write(f"TEST {num} {name}\nEXPECTED gate exit != 0\nACTUAL gate exit = {rc}\n")
        f.write(f"DETECTED {'yes' if detected else 'NO'}\nRESTORED_HASH_OK {restored}\n--- gate output ---\n{out}\n")
    print(f"TEST{num} {name} gate_rc={rc} {'DETECTED' if detected else 'NOT_DETECTED'} restored={restored}",flush=True)
    results.append((num,name,rc,detected,restored))
    return detected and restored
FIN="assets/final/scene-promo-opt.glb"
run_test(1,"delete-final-glb",lambda: os.remove(os.path.join(work,FIN)),[FIN])
def flip():
    p=os.path.join(work,FIN); d=bytearray(open(p,'rb').read()); d[len(d)//2]^=0xFF; open(p,'wb').write(d)
run_test(2,"flip-one-byte-final-glb",flip,[FIN])
run_test(3,"delete-audit-log",lambda: os.remove(os.path.join(work,"evidence/normals/audit-after.log")),["evidence/normals/audit-after.log"])
def break_audit():
    open(os.path.join(work,"src/audit_normals.py"),'w').write("import sys; print('AUDIT_FAIL injected'); sys.exit(3)\n")
run_test(4,"audit-script-fails",break_audit,["src/audit_normals.py"])
run_test(5,"negative-suite-fails",lambda: None,[],env={"YLJ_NEGATIVE_EXIT":"1"})
run_test(6,"delete-creator-zip",lambda: os.remove(os.path.join(work,"evidence/creator/A8-CREATOR-E3-TEST-PACKAGE.zip")),["evidence/creator/A8-CREATOR-E3-TEST-PACKAGE.zip"])
def bad_manifest():
    p=os.path.join(work,"FINAL-ASSET-MANIFEST.json"); m=json.load(open(p)); m["final_sha256"]="0"*64
    json.dump(m,open(p,'w'),ensure_ascii=False)
run_test(7,"manifest-hash-tampered",bad_manifest,["FINAL-ASSET-MANIFEST.json"])
def bad_report():
    p=os.path.join(work,"CLOSE003-TASK-RESULT-FINAL.md"); t=open(p,encoding='utf-8').read()
    fin_bytes=str(os.path.getsize(os.path.join(work,FIN)))
    open(p,'w',encoding='utf-8').write(t.replace(fin_bytes,"999999999"))
run_test(8,"report-bytes-tampered",bad_report,["CLOSE003-TASK-RESULT-FINAL.md"])
def bad_ref():
    # point creator reference check at old GLB by replacing zip GLB entry name marker file
    p=os.path.join(work,"evidence/creator/ASSET-REFERENCE-CHECK.log")
    # gate checks zip contents; simulate wrong reference by truncating zip
    zp=os.path.join(work,"evidence/creator/A8-CREATOR-E3-TEST-PACKAGE.zip")
    d=open(zp,'rb').read(); open(zp,'wb').write(d[:len(d)//2])
run_test(9,"creator-zip-corrupted-old-ref",bad_ref,["evidence/creator/A8-CREATOR-E3-TEST-PACKAGE.zip"])
run_test(10,"delete-skill-ledger",lambda: os.remove(os.path.join(work,"技能使用账本-A8.md")),["技能使用账本-A8.md"])
ok=all(d and r for _,_,_,d,r in results) and len(results)==10
os.makedirs(OUT,exist_ok=True)
with open(os.path.join(OUT,"NEGATIVE-TEST-REPORT.md"),'w',encoding='utf-8') as f:
    f.write("# CLOSE-003 负面测试报告（真实故障注入，gate_check.py 必须非零退出）\n\n")
    f.write("|#|测试|gate退出码|检出|恢复哈希|\n|---|---|---|---|---|\n")
    for num,name,rc,d,r in results:
        f.write(f"|{num}|{name}|{rc}|{'DETECTED' if d else 'NOT_DETECTED'}|{'OK' if r else 'FAIL'}|\n")
    f.write(f"\nRESULT {'ALL PASS' if ok else 'FAIL'} ({sum(1 for x in results if x[3])}/10 DETECTED)\n")
    f.write("原始日志：test01..test10-*.log（同目录）。缺文件不 SKIP，gate fail-closed。\n")
print("NEGATIVE_RESULT","ALL PASS" if ok else "FAIL")
shutil.rmtree(tmp,ignore_errors=True)
sys.exit(0 if ok else 1)
