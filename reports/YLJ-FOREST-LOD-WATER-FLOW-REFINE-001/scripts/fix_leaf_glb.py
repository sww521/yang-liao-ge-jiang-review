#!/usr/bin/env python3
"""根治叶灰白: 灰度叶喷贴图按亮度映射为绿色色板烘入贴图本身;
alpha BLEND->MASK(0.45) 防排序/白边; doubleSided。顶点色保留但不再依赖。"""
import struct, json, io, os, sys
from PIL import Image

SRC = os.path.expanduser("~/workspace/yang-forest-lod-water-flow-001/stage/YLJ-FOREST-LOD-WATER-FLOW-PROTOTYPE-001/lod")
DST = os.path.expanduser("~/workspace/yang-forest-refine-001/work/lod-fixed")
os.makedirs(DST, exist_ok=True)

# 亮度 0..1 -> RGB 色板 (暗部深绿 -> 中部春绿 -> 亮部黄绿透光)
PALETTES = {
    "oak":    [(0.0,(38,84,34)), (0.45,(74,138,52)), (0.75,(122,184,74)), (1.0,(178,220,110))],
    "spruce": [(0.0,(24,62,40)), (0.45,(42,104,62)), (0.75,(74,148,88)), (1.0,(128,190,122))],
}

def ramp(pal, t):
    for i in range(len(pal)-1):
        t0,c0 = pal[i]; t1,c1 = pal[i+1]
        if t0 <= t <= t1:
            f = 0 if t1==t0 else (t-t0)/(t1-t0)
            return tuple(round(c0[k]+(c1[k]-c0[k])*f) for k in range(3))
    return pal[-1][1]

def colorize(img, species):
    img = img.convert("RGBA")
    pal = PALETTES[species]
    out = Image.new("RGBA", img.size)
    src = list(img.getdata()); dst = []
    for r,g,b,a in src:
        lum = (0.299*r+0.587*g+0.114*b)/255.0
        cr,cg,cb = ramp(pal, lum)
        dst.append((cr,cg,cb,a))
    out.putdata(dst)
    return out

def load_glb(path):
    d = open(path,'rb').read()
    ln = struct.unpack('<I', d[12:16])[0]
    g = json.loads(d[20:20+ln])
    off = 20+ln
    bln = struct.unpack('<I', d[off:off+4])[0]
    return g, bytearray(d[off+8:off+8+bln])

def save_glb(path, g, bin_):
    js = json.dumps(g, separators=(',',':')).encode()
    js += b' ' * ((4 - len(js)%4) % 4)
    bin_ = bytes(bin_); bin_ += b'\0' * ((4 - len(bin_)%4) % 4)
    total = 12 + 8 + len(js) + 8 + len(bin_)
    with open(path,'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, total))
        f.write(struct.pack('<II', len(js), 0x4E4F534A)); f.write(js)
        f.write(struct.pack('<II', len(bin_), 0x004E4942)); f.write(bin_)

for species in ("oak","spruce"):
    for lod in range(4):
        name = f"{species}-lod{lod}.glb"
        g, bin_ = load_glb(os.path.join(SRC,name))
        if lod < 3:
            # 叶材质 = alphaMode BLEND 的那个; 其 baseColorTexture 指向灰度图
            for m in g['materials']:
                if m.get('alphaMode') == 'BLEND':
                    ti = m['pbrMetallicRoughness']['baseColorTexture']['index']
                    im = g['images'][g['textures'][ti]['source']]
                    bv = g['bufferViews'][im['bufferView']]
                    start = bv.get('byteOffset',0)
                    img = Image.open(io.BytesIO(bytes(bin_[start:start+bv['byteLength']])))
                    fixed = colorize(img, species)
                    buf = io.BytesIO(); fixed.save(buf,'PNG'); data = buf.getvalue()
                    # 追加到 bin 末尾并更新 bufferView (旧数据留作空洞, 不影响解析)
                    while len(bin_) % 4: bin_.append(0)
                    bv['byteOffset'] = len(bin_); bv['byteLength'] = len(data)
                    bin_.extend(data)
                    g['buffers'][0]['byteLength'] = len(bin_)
                    m['alphaMode'] = 'MASK'; m['alphaCutoff'] = 0.45
                    m['doubleSided'] = True
                    im['name'] = im.get('name','leaf') + '-colorized'
            save_glb(os.path.join(DST,name), g, bin_)
        else:
            # LOD3 烘焙图已是绿色, 原样复制
            import shutil; shutil.copy(os.path.join(SRC,name), os.path.join(DST,name))
        print(name, os.path.getsize(os.path.join(DST,name)))
print("LEAF FIX DONE")
