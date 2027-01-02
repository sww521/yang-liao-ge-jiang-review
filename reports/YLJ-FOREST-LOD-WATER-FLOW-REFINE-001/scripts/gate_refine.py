#!/usr/bin/env python3
"""REFINE 门禁: 报告/E3截图/日志/视频/工程资源/分片哈希/SHA256SUMS/GLB叶色/测试退出码"""
import os, sys, hashlib, struct, json, io, statistics, subprocess
ROOT = os.path.expanduser("~/workspace/yang-forest-refine-001/stage/YLJ-FOREST-LOD-WATER-FLOW-REFINE-001")
fails = []
def check(cond, msg):
    print(("PASS " if cond else "FAIL ") + msg)
    if not cond: fails.append(msg)

reports = ["TASK-RESULT-FINAL.md","VISUAL-DIRECTION.md","TREE-LEAF-MATERIAL-EXPORT-ROOT-CAUSE.md",
 "FOREST-LOD-REFINE-REPORT.md","WATERFALL-REFINE-REPORT.md","CREEK-FLOWMAP-REFINE-REPORT.md",
 "DRAWCALL-OPTIMIZATION-REPORT.md","CREATOR-E3-RETEST-REPORT.md","EVIDENCE-RESTORE-AND-HASH-REPORT.md",
 "GATE-VERIFICATION-REPORT.md","SKILL-LEARNING-APPLICATION-LEDGER.md","TEST-MATRIX.md","KNOWN-ISSUES.md","README.md"]
for r in reports:
    p = os.path.join(ROOT, r)
    check(os.path.isfile(p) and os.path.getsize(p) > 200, f"report {r}")
for i in range(1, 8):
    import glob
    check(bool(glob.glob(os.path.join(ROOT, f"evidence/creator-e3/0{i}-*.jpg"))), f"E3 screenshot 0{i}")
check(os.path.isfile(os.path.join(ROOT, "evidence/creator-e3/forest-lod-water-flow-log.txt")), "E3 log")
import glob
vids = glob.glob(os.path.join(ROOT, "evidence/videos/*.mp4"))
check(len(vids) >= 2 and all(os.path.getsize(v) > 10000 for v in vids), f"videos {len(vids)}")
proj = os.path.join(ROOT, "project/forest-lod-water-flow/assets/resources")
for f in ["scene-base.glb","oak-lod0.glb","oak-lod1.glb","oak-lod2.glb","oak-lod3.glb",
          "spruce-lod0.glb","spruce-lod1.glb","spruce-lod2.glb","spruce-lod3.glb",
          "creek-flowmap.png","flowmap-creek-effect.effect","waterfall-stripe-effect.effect"]:
    check(os.path.isfile(os.path.join(proj, f)) and os.path.getsize(os.path.join(proj, f)) > 100, f"project resource {f}")
check(os.path.isfile(os.path.join(ROOT, "project/forest-lod-water-flow/assets/scenes/ForestLodWaterFlow.scene")), "scene")
check(os.path.isfile(os.path.join(ROOT, "project/forest-lod-water-flow/assets/scripts/ForestLodWaterFlow.ts")), "script")
readme = open(os.path.join(ROOT, "project/forest-lod-water-flow/README-操作说明.md"), encoding="utf-8").read()
check("取消 sRGB（线性数据），否则" not in readme, "README no wrong sRGB instruction")
# GLB 叶色: 叶贴图平均 G>R 且 G>B (绿色), alpha MASK
from PIL import Image
for name in ["oak-lod0","oak-lod1","oak-lod2","spruce-lod0","spruce-lod1","spruce-lod2"]:
    d = open(os.path.join(proj, name + ".glb"), 'rb').read()
    ln = struct.unpack('<I', d[12:16])[0]; g = json.loads(d[20:20+ln])
    off = 20+ln; bln = struct.unpack('<I', d[off:off+4])[0]; bin_ = d[off+8:off+8+bln]
    leaf = [m for m in g['materials'] if m.get('alphaMode') == 'MASK']
    ok = bool(leaf)
    if ok:
        ti = leaf[0]['pbrMetallicRoughness']['baseColorTexture']['index']
        im = g['images'][g['textures'][ti]['source']]; bv = g['bufferViews'][im['bufferView']]
        img = Image.open(io.BytesIO(bin_[bv.get('byteOffset',0):bv.get('byteOffset',0)+bv['byteLength']])).convert('RGBA')
        px = [p for p in img.resize((64,64)).getdata() if p[3] > 128]
        avg = [statistics.mean(p[c] for p in px) for c in range(3)]
        ok = avg[1] > avg[0] + 20 and avg[1] > avg[2] + 20
        print(f"  {name} leaf avg RGB {[round(a) for a in avg]}")
    check(ok, f"GLB leaf green+MASK {name}")
# SHA256SUMS 全量对账
sums = os.path.join(ROOT, "SHA256SUMS.txt")
if os.path.isfile(sums):
    bad = 0; n = 0
    for line in open(sums):
        line = line.strip()
        if not line: continue
        h, rel = line.split("  ", 1); n += 1
        p = os.path.join(ROOT, rel)
        if not os.path.isfile(p) or hashlib.sha256(open(p,'rb').read()).hexdigest() != h: bad += 1
    check(bad == 0 and n > 30, f"SHA256SUMS {n} entries bad={bad}")
else:
    check(False, "SHA256SUMS exists")
# 全包分片
parts = sorted(glob.glob(os.path.join(ROOT, "package/flwf-refine-part-*")))
if parts:
    data = b"".join(open(p,'rb').read() for p in parts)
    meta = json.load(open(os.path.join(ROOT, "package/PACKAGE.json")))
    check(len(data) == meta["zip_bytes"] and hashlib.sha256(data).hexdigest() == meta["zip_sha256"],
          f"package parts {len(parts)} reassemble hash")
else:
    check(False, "package parts exist")
# 逻辑测试真实退出码
for cmd, label in [(["python3", os.path.expanduser("~/workspace/yang-forest-refine-001/work/test_flowmap.py")], "flowmap test"),
                   (["node", os.path.expanduser("~/workspace/yang-forest-refine-001/work/lod_logic_test.mjs")], "lod logic test")]:
    r = subprocess.run(cmd, capture_output=True, text=True)
    check(r.returncode == 0, f"{label} exit={r.returncode}")
print("GATE", "FAIL" if fails else "PASS", len(fails), "failures")
sys.exit(1 if fails else 0)

# --- added 2027-01-02 after user retest: Creator attribute whitelist + stripe scroll direction
import struct as _s, json as _j, glob as _g
_ok = True
for _p in _g.glob("stage/YLJ-FOREST-LOD-WATER-FLOW-REFINE-001/project/forest-lod-water-flow/assets/resources/*.glb"):
    _d = open(_p,'rb').read(); _ln = _s.unpack('<I',_d[12:16])[0]
    _jj = _j.loads(_d[20:20+_ln])
    for _m in _jj.get('meshes',[]):
        for _pr in _m['primitives']:
            for _k in _pr['attributes']:
                if _k not in ('POSITION','NORMAL','TEXCOORD_0','COLOR_0','JOINTS_0','WEIGHTS_0'):
                    print("FAIL unsupported attribute", _p, _k); _ok = False
print("PASS glb attribute whitelist" if _ok else "FAIL glb attribute whitelist")
_eff = open("work/creator/waterfall-stripe.effect").read()
print("PASS stripe scroll downward sign" if "v_uv.y * params.w - params.x" in _eff else "FAIL stripe scroll sign")
