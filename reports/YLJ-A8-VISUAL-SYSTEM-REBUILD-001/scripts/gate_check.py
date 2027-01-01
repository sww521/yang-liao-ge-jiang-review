#!/usr/bin/env python3
"""Machine gate AC1-AC10 static checks. Exit 1 on any failure."""
import os, subprocess, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
fails = []
def chk(cond, msg):
    print(("PASS " if cond else "FAIL ") + msg)
    if not cond: fails.append(msg)
def exists(p): return os.path.isfile(os.path.join(ROOT, p)) and os.path.getsize(os.path.join(ROOT, p)) > 0
chk(len(os.listdir(os.path.join(ROOT, "evidence/promo/frames"))) >= 20, "AC1 promo frames>=20")
chk(exists("evidence/promo/contact-sheet.jpg") and exists("evidence/promo/ffprobe.txt"), "AC1 contact sheet+ffprobe")
for v in ("a", "b"):
    for view in ("main", "falls_bridge", "veg_crates", "overview"):
        chk(exists(f"renders/sample-{v}-{view}.png"), f"AC2 render {v}-{view}")
chk(exists("renders/compare-promo-a-b.jpg") and exists("renders/wireframe-a-top.jpg"), "AC2/3 boards+wireframe")
for v in ("a", "b"):
    r = subprocess.run([sys.executable, os.path.join(ROOT, "scripts/audit_glb.py"),
                        os.path.join(ROOT, f"assets/visual-sample-{v}.glb")],
                       capture_output=True, text=True)
    chk(r.returncode == 0, f"AC4/6 GLB audit {v} exit0")
    chk(exists(f"blender/visual-sample-{v}.blend"), f"blend source {v}")
chk(exists("creator-project/visual-sample-creator.zip"), "AC7 creator zip")
chk(exists("creator-project/visual-sample-creator/assets/resources/visual-sample-a.glb"), "AC7 creator A glb")
chk(exists("evidence/gemini/gemini-reply-003.txt"), "AC8 gemini final reply")
for p in ("reports/PREFLIGHT-AND-STANDARDS.md", "reports/SKILL-AND-LEARNING-LEDGER.md",
          "reports/PERFORMANCE.md", "TASK-RESULT-FINAL.md", "SHA256SUMS.txt"):
    chk(exists(p), f"doc {p}")
print("GATE", "FAIL" if fails else "ALL PASS", len(fails))
sys.exit(1 if fails else 0)
