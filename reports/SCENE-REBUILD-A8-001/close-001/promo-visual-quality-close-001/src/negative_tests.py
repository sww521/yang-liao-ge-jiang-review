#!/usr/bin/env python3
"""CLOSE-004 ten real fault-injection tests against gate_check.py on a temp copy.

CLOSE-004 fixes vs CLOSE-003:
- Test 5 no longer fakes failure via environment variable. It sabotages the
  gate inside an isolated copy so a negative test genuinely goes undetected,
  runs the negative suite as a real subprocess (must exit nonzero), then runs
  the real gate with --run-negative-suite, which reads the suite's actual
  exit code and must fail. After restore, the gate must pass again.
- Test 9 no longer truncates the ZIP. It replaces ONE scene GLB copy inside
  a structurally valid, readable ZIP with the before (old) GLB; the gate must
  fail specifically on that entry's hash mismatch.
- Gate hash-checks EVERY scene-promo-opt.glb copy in the Creator ZIP.

Each mutation must make the gate exit nonzero; originals restored and
hash-verified. Usage: negative_tests.py [--root PKG] [--out DIR]
Exit 1 if any test is not detected or not restored.
"""
import hashlib, io, json, os, shutil, subprocess, sys, tempfile, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if '--root' in sys.argv:
    ROOT = os.path.abspath(sys.argv[sys.argv.index('--root') + 1])
OUT = os.path.join(ROOT, "evidence/negative-tests")
if '--out' in sys.argv:
    OUT = os.path.abspath(sys.argv[sys.argv.index('--out') + 1])
DEPTH = int(sys.argv[sys.argv.index('--depth') + 1]) if '--depth' in sys.argv else int(os.environ.get('YLJ_NEG_DEPTH', '0'))


def sha(p):
    return hashlib.sha256(open(p, 'rb').read()).hexdigest()


def sha_bytes(b):
    return hashlib.sha256(b).hexdigest()


tmp = tempfile.mkdtemp(prefix="close004-neg-")
work = os.path.join(tmp, "pkg")
print("copying package to", work, flush=True)
shutil.copytree(ROOT, work)


def gate(root=None, extra=None):
    cmd = [sys.executable, os.path.join(root or work, "src/gate_check.py"),
           "--root", root or work] + (extra or [])
    # Inner gate copies skip slow outer-only audits (transform/atlas/
    # provenance) via depth marker; outer gate executes them in full.
    env = dict(os.environ, YLJ_NEG_DEPTH=str(DEPTH + 1))
    r = subprocess.run(cmd, capture_output=True, text=True, env=env)
    return r.returncode, " ".join(cmd), r.stdout + r.stderr


results = []
recovery = []


def write_log(num, name, purpose, injection, command, expected, actual_rc,
              detected, restored, out, extra=""):
    os.makedirs(OUT, exist_ok=True)
    log = os.path.join(OUT, f"test{num:02d}-{name}.log")
    fail_lines = [ln for ln in out.splitlines() if ln.startswith("FAIL")]
    with open(log, 'w', encoding='utf-8') as f:
        f.write(f"TEST {num} {name}\nPURPOSE {purpose}\nINJECTION {injection}\n")
        f.write(f"COMMAND {command}\nEXPECTED {expected}\nACTUAL_EXIT {actual_rc}\n")
        f.write(f"DETECTED {'yes' if detected else 'NO'}\n")
        f.write(f"DETECTION_REASON {fail_lines}\n")
        f.write(f"RESTORED_HASH_OK {restored}\n{extra}--- gate output ---\n{out}\n")
    return log


def run_test(num, name, purpose, injection, mutate, restore_files):
    backups = {}
    for rel in restore_files:
        p = os.path.join(work, rel)
        if os.path.isfile(p):
            backups[rel] = (open(p, 'rb').read(), sha(p))
    mutate()
    rc, cmd, out = gate()
    detected = (rc != 0)
    for rel, (data, h) in backups.items():
        p = os.path.join(work, rel)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        open(p, 'wb').write(data)
    restored = all(sha(os.path.join(work, rel)) == h
                   for rel, (d, h) in backups.items())
    for rel, (d, h) in backups.items():
        recovery.append(f"test{num:02d} {rel} sha256={h} restored={restored}")
    write_log(num, name, purpose, injection, cmd, "gate exit != 0", rc,
              detected, restored, out)
    print(f"TEST{num} {name} gate_rc={rc} "
          f"{'DETECTED' if detected else 'NOT_DETECTED'} restored={restored}",
          flush=True)
    results.append((num, name, rc, detected, restored))
    return detected and restored


FIN = "assets/final/scene-promo-opt.glb"
ZIP = "evidence/creator/A8-CREATOR-E3-TEST-PACKAGE.zip"

run_test(1, "delete-final-glb", "missing final GLB must fail gate",
         "os.remove final GLB in temp copy",
         lambda: os.remove(os.path.join(work, FIN)), [FIN])


def flip():
    p = os.path.join(work, FIN); d = bytearray(open(p, 'rb').read())
    d[len(d) // 2] ^= 0xFF; open(p, 'wb').write(d)


run_test(2, "flip-one-byte-final-glb", "corrupted final GLB must fail gate",
         "flip one byte at midpoint of final GLB", flip, [FIN])
run_test(3, "delete-audit-log", "missing audit evidence must fail gate",
         "os.remove evidence/normals/audit-after.log",
         lambda: os.remove(os.path.join(work, "evidence/normals/audit-after.log")),
         ["evidence/normals/audit-after.log"])


def break_audit():
    open(os.path.join(work, "src/audit_normals.py"), 'w').write(
        "import sys; print('AUDIT_FAIL injected'); sys.exit(3)\n")


run_test(4, "audit-script-fails", "failing audit script must fail gate",
         "replace audit_normals.py with exit-3 stub", break_audit,
         ["src/audit_normals.py"])


def test5():
    """Real suite failure: sabotage gate in copy, suite must exit nonzero,
    real gate --run-negative-suite must fail on the actual exit code."""
    num, name = 5, "negative-suite-fails"
    if DEPTH >= 1:
        # Inner sabotaged suite: gate stub cannot detect anything; record
        # honestly as NOT_DETECTED so this suite exits nonzero for a real
        # reason. No further spawning (finite recursion).
        rc, cmd, out = gate()
        detected = (rc != 0)
        write_log(num, name,
                  "inner sabotaged suite: gate stub cannot detect faults",
                  "gate_check.py replaced by always-pass stub (by outer test 5)",
                  cmd, "gate exit != 0", rc, detected, True, out,
                  extra="NOTE inner suite depth>=1; no further spawning.\n")
        print(f"TEST{num} {name} gate_rc={rc} "
              f"{'DETECTED' if detected else 'NOT_DETECTED'} restored=True",
              flush=True)
        results.append((num, name, rc, detected, True))
        return detected
    gate_rel = "src/gate_check.py"
    gate_p = os.path.join(work, gate_rel)
    orig = open(gate_p, 'rb').read(); orig_sha = sha(gate_p)
    open(gate_p, 'w').write(
        "import sys; print('GATE_RESULT ALL PASS (sabotaged stub)'); sys.exit(0)\n")
    suite_out = os.path.join(tmp, "suite-out")
    suite_cmd = [sys.executable, os.path.join(work, "src/negative_tests.py"),
                 "--root", work, "--out", suite_out, "--depth", str(DEPTH + 1)]
    env = dict(os.environ, YLJ_NEG_DEPTH=str(DEPTH + 1))
    sr = subprocess.run(suite_cmd, capture_output=True, text=True, env=env)
    suite_rc = sr.returncode
    real_gate = os.path.join(ROOT, "src/gate_check.py")
    gr = subprocess.run([sys.executable, real_gate, "--root", work,
                         "--run-negative-suite"],
                        capture_output=True, text=True, env=env)
    gate_rc = gr.returncode
    detected = (suite_rc != 0 and gate_rc != 0)
    open(gate_p, 'wb').write(orig)
    restored = (sha(gate_p) == orig_sha)
    rc2, cmd2, out2 = gate()
    recovery.append(f"test05 {gate_rel} sha256={orig_sha} restored={restored}")
    extra = (f"SUITE_COMMAND {' '.join(suite_cmd)}\nSUITE_ACTUAL_EXIT {suite_rc}\n"
             "SUITE_LOG_TAIL\n" + "\n".join((sr.stdout + sr.stderr).splitlines()[-25:]) +
             f"\nRECOVERY_GATE_EXIT {rc2} (expected 0)\n")
    ok = detected and restored and rc2 == 0
    write_log(num, name,
              "negative suite genuinely failing must make total gate fail",
              "sabotage gate in isolated copy (always-pass stub); run suite "
              "subprocess; run real gate --run-negative-suite reading actual rc",
              " ".join([sys.executable, real_gate, "--root", work,
                        "--run-negative-suite"]),
              "suite exit != 0 AND gate exit != 0; after restore gate exit == 0",
              gate_rc, ok, restored, gr.stdout + gr.stderr, extra=extra)
    print(f"TEST{num} {name} suite_rc={suite_rc} gate_rc={gate_rc} "
          f"recovery_gate_rc={rc2} {'DETECTED' if ok else 'NOT_DETECTED'} "
          f"restored={restored}", flush=True)
    results.append((num, name, gate_rc, ok, restored))
    return ok


test5()

run_test(6, "delete-creator-zip", "missing Creator ZIP must fail gate",
         "os.remove Creator ZIP",
         lambda: os.remove(os.path.join(work, ZIP)), [ZIP])


def bad_manifest():
    p = os.path.join(work, "FINAL-ASSET-MANIFEST.json")
    m = json.load(open(p, encoding='utf-8')); m["final_sha256"] = "0" * 64
    json.dump(m, open(p, 'w', encoding='utf-8'), ensure_ascii=False)


run_test(7, "manifest-hash-tampered", "tampered manifest hash must fail gate",
         "set manifest final_sha256 to zeros", bad_manifest,
         ["FINAL-ASSET-MANIFEST.json"])


def bad_report():
    p = os.path.join(work, "CLOSE004-TASK-RESULT-FINAL.md")
    t = open(p, encoding='utf-8').read()
    fin_bytes = str(os.path.getsize(os.path.join(work, FIN)))
    open(p, 'w', encoding='utf-8').write(t.replace(fin_bytes, "999999999"))


run_test(8, "report-bytes-tampered", "report/GLB byte mismatch must fail gate",
         "replace final byte count in CLOSE004 report with 999999999",
         bad_report, ["CLOSE004-TASK-RESULT-FINAL.md"])


def test9():
    """Real old-GLB reference: valid readable ZIP, one GLB copy replaced."""
    num, name = 9, "creator-zip-old-glb-reference"
    zp = os.path.join(work, ZIP)
    orig = open(zp, 'rb').read(); orig_sha = sha(zp)
    old_glb = open(os.path.join(work, "assets/before/scene-a8-opt.glb"), 'rb').read()
    zin = zipfile.ZipFile(io.BytesIO(orig))
    names = zin.namelist()
    glbs = [n for n in names if n.endswith("scene-promo-opt.glb")]
    target = glbs[-1]  # LAST copy: proves gate checks all entries, not [0]
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, 'w', zipfile.ZIP_DEFLATED) as zout:
        for n in names:
            zout.writestr(n, old_glb if n == target else zin.read(n))
    open(zp, 'wb').write(buf.getvalue())
    zcheck = zipfile.ZipFile(zp)
    readable = zcheck.testzip() is None
    injected_sha = sha_bytes(zcheck.read(target))
    rc, cmd, out = gate()
    detected = (rc != 0 and readable
                and f"creator_zip_glb_is_final:{target}" in out)
    open(zp, 'wb').write(orig)
    restored = (sha(zp) == orig_sha)
    recovery.append(f"test09 {ZIP} sha256={orig_sha} restored={restored}")
    extra = (f"ZIP_READABLE_AFTER_INJECTION {readable} testzip=None\n"
             f"REPLACED_ENTRY {target}\n"
             f"INJECTED_OLD_GLB_SHA256 {injected_sha}\n"
             f"ALL_GLB_ENTRIES {glbs}\n")
    write_log(num, name,
              "old GLB content in one ZIP copy must fail gate by hash",
              f"replace {target} inside valid ZIP with before GLB bytes",
              cmd, "gate exit != 0 due to that entry hash mismatch; ZIP readable",
              rc, detected, restored, out, extra=extra)
    print(f"TEST{num} {name} gate_rc={rc} zip_readable={readable} "
          f"{'DETECTED' if detected else 'NOT_DETECTED'} restored={restored}",
          flush=True)
    results.append((num, name, rc, detected, restored))
    return detected and restored


test9()

run_test(10, "delete-skill-ledger", "missing skill ledger must fail gate",
         "os.remove 技能使用账本-A8.md",
         lambda: os.remove(os.path.join(work, "技能使用账本-A8.md")),
         ["技能使用账本-A8.md"])

ok = all(d and r for _, _, _, d, r in results) and len(results) == 10
os.makedirs(OUT, exist_ok=True)
with open(os.path.join(OUT, "NEGATIVE-TEST-REPORT.md"), 'w', encoding='utf-8') as f:
    f.write("# CLOSE-004 负面测试报告（真实故障注入，gate_check.py 必须非零退出）\n\n")
    f.write("第5项：隔离副本内破坏gate使负测真失败，套件子进程非零退出，"
            "总门禁 --run-negative-suite 读取实际退出码并失败（无环境变量伪造）。\n")
    f.write("第9项：结构完整可读ZIP内把一份scene GLB替换为修复前旧GLB，"
            "门禁因该条目哈希不一致失败（非截断ZIP）。\n\n")
    f.write("|#|测试|gate退出码|检出|恢复哈希|\n|---|---|---|---|---|\n")
    for num, name, rc, d, r in results:
        f.write(f"|{num}|{name}|{rc}|{'DETECTED' if d else 'NOT_DETECTED'}|"
                f"{'OK' if r else 'FAIL'}|\n")
    f.write(f"\nRESULT {'ALL PASS' if ok else 'FAIL'} "
            f"({sum(1 for x in results if x[3])}/10 DETECTED)\n")
    f.write("原始日志：test01..test10-*.log（同目录）；恢复哈希 recovery-hashes.txt。\n")
with open(os.path.join(OUT, "recovery-hashes.txt"), 'w', encoding='utf-8') as f:
    f.write("\n".join(recovery) + "\n")
with open(os.path.join(OUT, "negative-suite-final.log"), 'w', encoding='utf-8') as f:
    for num, name, rc, d, r in results:
        f.write(f"TEST{num} {name} gate_rc={rc} "
                f"{'DETECTED' if d else 'NOT_DETECTED'} restored={r}\n")
    f.write(f"NEGATIVE_RESULT {'ALL PASS' if ok else 'FAIL'}\n")
print("NEGATIVE_RESULT", "ALL PASS" if ok else "FAIL")
shutil.rmtree(tmp, ignore_errors=True)
sys.exit(0 if ok else 1)
