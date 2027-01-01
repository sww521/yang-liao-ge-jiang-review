#!/usr/bin/env python3
"""Comparison boards (promo/A/B, A/B) + GLB wireframe projection. Labels code-typeset SC."""
import json, os, struct
from PIL import Image, ImageDraw, ImageFont
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
FONT = "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc"
def font(sz):
    return ImageFont.truetype(FONT, sz, index=2)  # index2 = SC
def board(items, out, w=640):
    imgs = []
    for path, label in items:
        im = Image.open(path).convert("RGB")
        im = im.resize((w, int(w*im.height/im.width)))
        imgs.append((im, label))
    H = max(i.height for i, _ in imgs) + 54
    cv = Image.new("RGB", (w*len(imgs), H), (245, 247, 250))
    d = ImageDraw.Draw(cv)
    for k, (im, label) in enumerate(imgs):
        cv.paste(im, (k*w, 54))
        d.text((k*w+16, 12), label, fill=(30, 40, 55), font=font(30))
    cv.save(os.path.join(ROOT, "renders", out), quality=92)
    print(out, cv.size)
promo = os.path.join(ROOT, "evidence/promo/frames/frame-08.jpg")
board([(promo, "宣传片参考"), (os.path.join(ROOT, "renders/sample-a-main.png"), "A候选 柔和"),
       (os.path.join(ROOT, "renders/sample-b-main.png"), "B候选 浓郁")], "compare-promo-a-b.jpg")
board([(os.path.join(ROOT, "renders/sample-a-main.png"), "A候选 主镜头"),
       (os.path.join(ROOT, "renders/sample-b-main.png"), "B候选 主镜头")], "compare-a-b-main.jpg")
board([(os.path.join(ROOT, "renders/sample-a-falls_bridge.png"), "A候选 瀑布桥近景"),
       (os.path.join(ROOT, "renders/sample-b-falls_bridge.png"), "B候选 瀑布桥近景")], "compare-a-b-falls.jpg")
# wireframe projection from GLB A (top view, sampled edges)
d = open(os.path.join(ROOT, "assets/visual-sample-a.glb"), "rb").read()
ln = struct.unpack("<I", d[12:16])[0]; g = json.loads(d[20:20+ln])
off = 20+ln+8
def acc_data(i):
    a = g["accessors"][i]; bv = g["bufferViews"][a["bufferView"]]
    start = off + bv.get("byteOffset", 0) + a.get("byteOffset", 0)
    comp = {5126: ("f", 4), 5125: ("I", 4), 5123: ("H", 2)}[a["componentType"]]
    ncomp = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[a["type"]]
    vals = struct.unpack("<%d%s" % (a["count"]*ncomp, comp[0]),
                         d[start:start+a["count"]*ncomp*comp[1]])
    return [vals[k*ncomp:(k+1)*ncomp] for k in range(a["count"])]
W, H = 1280, 800
cv = Image.new("RGB", (W, H), (250, 250, 252)); dr = ImageDraw.Draw(cv)
colors = [(90,160,90),(60,140,70),(140,100,70),(150,150,160),(170,200,240),(80,170,200),
          (170,120,80),(180,150,110),(90,190,230),(240,240,240),(200,220,240),(120,180,240)]
for mi, mesh in enumerate(g["meshes"]):
    for p in mesh["primitives"]:
        pos = acc_data(p["attributes"]["POSITION"]); idx = [v[0] for v in acc_data(p["indices"])]
        col = colors[mi % len(colors)]
        for t in range(0, len(idx)-2, 3):
            pts = []
            for vi in idx[t:t+3]:
                x, y, z = pos[vi]  # glTF Y-up: x right, z toward viewer
                pts.append((W/2 + x*26, H/2 + z*26 - y*4))
            if max(abs(pts[0][0]-pts[1][0]), abs(pts[1][0]-pts[2][0])) < 220:
                dr.line([pts[0], pts[1], pts[2], pts[0]], fill=col, width=1)
dr.text((16, 12), "A候选 GLB 线框投影（俯视，12材质组）", fill=(30, 40, 55), font=font(28))
cv.save(os.path.join(ROOT, "renders/wireframe-a-top.jpg"), quality=92)
print("wireframe-a-top.jpg", cv.size)
