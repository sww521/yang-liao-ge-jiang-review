#!/usr/bin/env python3
"""YLJ-A8-VISUAL-SYSTEM-REBUILD-001 Phase1 visual sample builder (Blender 4.2 headless).
Original procedural diorama: sky/clouds/sea/island/vegetation/falls/bridge/crates/rocks.
Variant A promo-soft, B richer. Same seed geometry, same camera/light.
Usage: blender -b --python build_sample.py -- A|B
"""
import bpy, math, random, os, sys, json
from mathutils import Vector

VARIANT = sys.argv[sys.argv.index("--")+1] if "--" in sys.argv else "A"
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
TEX = os.path.join(ROOT, "textures")
rng = random.Random(20270101)
SAT = {"A":0.94,"B":1.10,"C":1.04}[VARIANT]
EXTRA = {"A":1.0,"B":1.35,"C":1.2}[VARIANT]
DETAIL = 1.6 if VARIANT=="C" else 1.0  # C: smaller, denser leaf puffs

def _lin(v):
    v = max(0.0, min(1.0, v))
    return v/12.92 if v <= 0.04045 else ((v+0.055)/1.055)**2.4
def C(r, g, b):
    # inputs are sRGB design colours; vertex colours must be linear in Blender/glTF
    m = (r+g+b)/3
    return tuple(_lin(m+(v-m)*SAT) for v in (r, g, b))

# ---------- materials ----------
def mat_vcol(name, rough=0.9, metallic=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metallic
    vc = m.node_tree.nodes.new("ShaderNodeVertexColor")
    m.node_tree.links.new(vc.outputs["Color"], bsdf.inputs["Base Color"])
    return m

def mat_tex(name, texfile, rough=0.85, emissive=0.0, alpha=False, vcol_mix=False):
    m = bpy.data.materials.new(name); m.use_nodes = True
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = rough
    img = bpy.data.images.load(os.path.join(TEX, texfile))
    tex = m.node_tree.nodes.new("ShaderNodeTexImage"); tex.image = img
    if vcol_mix:
        vc = m.node_tree.nodes.new("ShaderNodeVertexColor")
        mix = m.node_tree.nodes.new("ShaderNodeMixRGB"); mix.blend_type = "MULTIPLY"; mix.inputs[0].default_value = 1.0
        m.node_tree.links.new(tex.outputs["Color"], mix.inputs[1])
        m.node_tree.links.new(vc.outputs["Color"], mix.inputs[2])
        m.node_tree.links.new(mix.outputs["Color"], bsdf.inputs["Base Color"])
    else:
        m.node_tree.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    if emissive > 0:
        m.node_tree.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
        bsdf.inputs["Emission Strength"].default_value = emissive
    if alpha:
        m.node_tree.links.new(tex.outputs["Alpha"], bsdf.inputs["Alpha"])
        m.surface_render_method = "BLENDED" if hasattr(m, "surface_render_method") else m.surface_render_method
        try: m.blend_method = "BLEND"
        except Exception: pass
        m.use_transparency_overlap = False
    return m

bpy.ops.wm.read_factory_settings(use_empty=True)
MATS = {
    "terrain": mat_vcol("terrain_vcol", 0.95),
    "veg": mat_vcol("veg_vcol", 0.9),
    "trunk": mat_vcol("trunk_vcol", 0.95),
    "rock": mat_vcol("rock_vcol", 0.95),
    "cloud": mat_vcol("cloud_vcol", 1.0),
    "sea": mat_tex("sea_tex_vcol", "sea_sparkle.png", 0.55, emissive=0.0, vcol_mix=True),
    "wood": mat_tex("wood_tex", "wood_planks.png", 0.85),
    "rope": mat_vcol("rope_vcol", 0.95),
    "falls": mat_tex("falls_tex", "falls_streaks.png", 0.25, emissive=0.38, alpha=True),
    "foam": mat_vcol("foam_vcol", 0.6),
    "mist": mat_tex("mist_tex", "mist_sprite.png", 1.0, emissive=0.35, alpha=True),
    "leafcard": mat_tex("leaf_card_tex", "leaf_card.png", 0.9, emissive=0.55, alpha=True),
    "sky": mat_tex("sky_tex", "sky_gradient.png", 1.0, emissive=0.92),
}
MATS["sky"].node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0, 0, 0, 1)
MATS["falls"].use_backface_culling = False
MATS["mist"].use_backface_culling = False
MATS["leafcard"].use_backface_culling = False

# ---------- mesh builder (merged, vertex colors, outward winding) ----------
class B:
    def __init__(self): self.v = []; self.f = []; self.c = []; self.uv = []
    def add_v(self, p, col, uv=(0, 0)):
        self.v.append(p); self.c.append(col); self.uv.append(uv); return len(self.v)-1
    def quad(self, p1, p2, p3, p4, cols, uvs=None):
        uvs = uvs or [(0, 0), (1, 0), (1, 1), (0, 1)]
        i = [self.add_v(p, cols[k], uvs[k]) for k, p in enumerate([p1, p2, p3, p4])]
        self.f.append((i[0], i[1], i[2])); self.f.append((i[0], i[2], i[3]))
    def tri(self, p1, p2, p3, cols, uvs=None):
        uvs = uvs or [(0, 0), (1, 0), (0.5, 1)]
        i = [self.add_v(p, cols[k], uvs[k]) for k, p in enumerate([p1, p2, p3])]
        self.f.append(tuple(i))
    def box(self, cx, cy, cz, sx, sy, sz, col, col_top=None, yaw=0.0, uv_scale=1.0):
        ct = col_top or col
        cs, sn = math.cos(yaw), math.sin(yaw)
        def P(dx, dy, dz):
            return (cx+dx*cs-dy*sn, cy+dx*sn+dy*cs, cz+dz)
        x, y, z = sx/2, sy/2, sz/2
        u = uv_scale
        self.quad(P(-x,-y,z), P(x,-y,z), P(x,y,z), P(-x,y,z), [ct]*4, [(0,0),(u,0),(u,u),(0,u)])  # top
        self.quad(P(-x,-y,-z), P(-x,y,-z), P(x,y,-z), P(x,-y,-z), [col]*4)
        self.quad(P(-x,-y,-z), P(x,-y,-z), P(x,-y,z), P(-x,-y,z), [col]*4, [(0,0),(u,0),(u,u*sz/sx if sx else u),(0,u*sz/sx if sx else u)])
        self.quad(P(x,y,-z), P(-x,y,-z), P(-x,y,z), P(x,y,z), [col]*4)
        self.quad(P(x,-y,-z), P(x,y,-z), P(x,y,z), P(x,-y,z), [col]*4)
        self.quad(P(-x,y,-z), P(-x,-y,-z), P(-x,-y,z), P(-x,y,z), [col]*4)
    def sphere(self, cx, cy, cz, rx, ry, rz, col_top, col_bot, seg=8, rings=5, jitter=0.0, flat=False):
        rows = []
        for ri in range(rings+1):
            phi = math.pi * ri / rings
            row = []
            for si in range(seg):
                th = 2*math.pi*si/seg
                j = 1 + (rng.uniform(-jitter, jitter) if jitter else 0)
                p = (cx+rx*math.sin(phi)*math.cos(th)*j, cy+ry*math.sin(phi)*math.sin(th)*j, cz+rz*math.cos(phi)*j)
                t = ri/rings
                col = tuple(col_top[k]+(col_bot[k]-col_top[k])*t for k in range(3))
                row.append(self.add_v(p, col, (si/seg, 1-t)))
            rows.append(row)
        for ri in range(rings):
            for si in range(seg):
                a, b = rows[ri][si], rows[ri][(si+1) % seg]
                c2, d = rows[ri+1][(si+1) % seg], rows[ri+1][si]
                if ri == 0: self.f.append((a, d, c2))
                elif ri == rings-1: self.f.append((a, d, b))
                else: self.f.append((a, d, c2)); self.f.append((a, c2, b))
    def cylinder(self, p1, p2, r1, r2, col, seg=7, col2=None):
        col2 = col2 or col
        axis = Vector(p2)-Vector(p1); axis.normalize()
        ref = Vector((0, 0, 1)) if abs(axis.z) < 0.9 else Vector((1, 0, 0))
        u = axis.cross(ref).normalized(); w = axis.cross(u).normalized()
        ring1, ring2 = [], []
        for si in range(seg):
            th = 2*math.pi*si/seg; off = u*math.cos(th)+w*math.sin(th)
            ring1.append(self.add_v(tuple(Vector(p1)+off*r1), col, (si/seg, 0)))
            ring2.append(self.add_v(tuple(Vector(p2)+off*r2), col2, (si/seg, 1)))
        for si in range(seg):
            a, b = ring1[si], ring1[(si+1) % seg]; c2, d = ring2[(si+1) % seg], ring2[si]
            self.f.append((a, b, c2)); self.f.append((a, c2, d))
        # caps
        c1 = self.add_v(p1, col); c2i = self.add_v(p2, col2)
        for si in range(seg):
            self.f.append((c1, ring1[(si+1) % seg], ring1[si]))
            self.f.append((c2i, ring2[si], ring2[(si+1) % seg]))
    def disc(self, cx, cy, cz, r, col, seg=14, col_edge=None, squash=1.0):
        ce = col_edge or col
        c0 = self.add_v((cx, cy, cz), col, (0.5, 0.5))
        ring = []
        for si in range(seg):
            th = 2*math.pi*si/seg
            ring.append(self.add_v((cx+r*math.cos(th), cy+r*squash*math.sin(th), cz), ce,
                                   (0.5+0.5*math.cos(th), 0.5+0.5*math.sin(th))))
        for si in range(seg):
            self.f.append((c0, ring[si], ring[(si+1) % seg]))
    def finish(self, name, mat, smooth=True):
        me = bpy.data.meshes.new(name)
        me.from_pydata(self.v, [], self.f); me.update()
        uv = me.uv_layers.new(name="UVMap")
        for loop in me.loops:
            uv.data[loop.index].uv = self.uv[loop.vertex_index]
        ca = me.color_attributes.new(name="Col", type="FLOAT_COLOR", domain="POINT")
        for i, col in enumerate(self.c):
            ca.data[i].color = (col[0], col[1], col[2], 1.0)  # already linear via C(); raw (1,1,1) unaffected
        if smooth:
            for p in me.polygons: p.use_smooth = True
        ob = bpy.data.objects.new(name, me)
        bpy.context.collection.objects.link(ob)
        ob.data.materials.append(mat)
        return ob

builders = {k: B() for k in MATS}

# ---------- terrain height field ----------
def smoothstep(a, b, x):
    t = max(0.0, min(1.0, (x-a)/(b-a))); return t*t*(3-2*t)
def vnoise(x, y):
    return 0.5+0.25*math.sin(x*1.9+y*1.3)+0.25*math.sin(x*0.6-y*2.2+1.7)
def height(x, y):
    h = 1.7*math.exp(-((x/11.5)**2+(y/8.5)**2)) + 0.9
    h += 2.3*smoothstep(-2.5, -6.5, x) * smoothstep(-7, -1, y)      # left falls plateau
    h += 1.3*smoothstep(3.5, 7.5, x)                                  # right tree plateau
    gorge = math.exp(-((x-0.6)/1.7)**2) * smoothstep(-6.5, -3.5, y) * (1-smoothstep(6.5, 9.5, y))
    h -= 3.1*gorge                                                    # gorge under bridge
    pool = math.exp(-(((x+7.2)/2.6)**2+((y+4.4)/2.2)**2))
    h -= 2.0*pool                                                     # falls pool
    chan = math.exp(-((x+7.2)/1.5)**2) * smoothstep(1.5, -1.0, y) * (1-smoothstep(-5.5, -7.5, y))
    h -= 2.6*chan                                                     # falls cliff channel
    h += 0.35*math.sin(x*0.55)*math.cos(y*0.5) + 0.18*math.sin(x*1.7+y*1.3)
    ang=math.atan2(y/11.5,x/15.0); rim = smoothstep(1.0+0.10*math.sin(ang*3+1.2)+0.06*math.sin(ang*7), 1.42, math.sqrt((x/15.0)**2+(y/11.5)**2))
    h = h*(1-rim) + (-2.2)*rim
    return h

GRASS = [C(0.16, 0.46, 0.16), C(0.22, 0.55, 0.19), C(0.30, 0.62, 0.22), C(0.40, 0.68, 0.26)]
tb = builders["terrain"]
NX, NY = 96, 72
grid = {}
for iy in range(NY+1):
    for ix in range(NX+1):
        x = -15 + 30*ix/NX; y = -11 + 22*iy/NY
        h = height(x, y)
        slope = abs(height(x+0.4, y)-h) + abs(height(x, y+0.4)-h)
        n = 0.5+0.5*math.sin(x*2.1+y*1.7)*math.sin(x*0.7-y*2.3)
        if h < -0.4:
            col = C(0.55, 0.47, 0.36) if h > -1.2 else C(0.42, 0.38, 0.33)  # shore sand->wet rock
        elif slope > 0.55:
            strata = 0.5+0.5*math.sin(h*4.5)
            col = tuple(C(0.50, 0.52, 0.38)[k]*(0.85+0.3*strata) for k in range(3))
            if n > 0.45: col = tuple(col[k]+(C(0.32,0.56,0.28)[k]-col[k])*0.65 for k in range(3))  # moss on cliff
        else:
            gn=vnoise(x*0.8,y*0.8)*0.6+vnoise(x*2.6,y*2.6)*0.4; base=tuple(GRASS[0][k]+(GRASS[3][k]-GRASS[0][k])*gn for k in range(3))
            patch = 0.5+0.5*math.sin(x*0.45-1.3)*math.sin(y*0.55+0.7)
            if patch > 0.62:
                yg = C(0.55, 0.78, 0.34); k = min(1.0, (patch-0.62)*2.2)*0.55
                base = tuple(base[i]+(yg[i]-base[i])*k for i in range(3))
            path_d = abs(y - (1.5 + 0.8*math.sin(x*0.35)))  # path band to bridge
            if path_d < 0.62 and -9 < x < 10 and h > 0.4:
                t = smoothstep(1.05, 0.25, path_d+0.35*(vnoise(x*3,y*3)-0.5))
                sand = C(0.78, 0.68, 0.50)
                col = tuple(base[k]+(sand[k]-base[k])*t for k in range(3))
            else:
                col = base
            if h < 0.35: col = tuple(col[k]*0.82 for k in range(3))  # damp near water
        grid[(ix, iy)] = tb.add_v((x, y, h), col, (ix/NX*8, iy/NY*8))
for iy in range(NY):
    for ix in range(NX):
        a, b, c2, d = grid[(ix, iy)], grid[(ix+1, iy)], grid[(ix+1, iy+1)], grid[(ix, iy+1)]
        tb.f.append((a, b, c2)); tb.f.append((a, c2, d))

# ---------- sea ----------
sb = builders["sea"]
SEG, RINGS = 48, 10
sea_rows = []
for ri in range(RINGS+1):
    r = 8 + (95-8)*(ri/RINGS)**1.6
    row = []
    for si in range(SEG):
        th = 2*math.pi*si/SEG
        x, y = r*math.cos(th)*1.15, r*math.sin(th)
        t = min(1.0, ri/RINGS*1.7)
        shallow, deep = C(0.42, 0.85, 0.82), C(0.18, 0.55, 0.80)
        col = tuple(shallow[k]+(deep[k]-shallow[k])*t for k in range(3))
        row.append(sb.add_v((x, y, -0.55+0.05*math.sin(th*7+ri)), col, (x*0.08, y*0.08)))
    sea_rows.append(row)
for ri in range(RINGS):
    for si in range(SEG):
        a, b = sea_rows[ri][si], sea_rows[ri][(si+1) % SEG]
        c2, d = sea_rows[ri+1][(si+1) % SEG], sea_rows[ri+1][si]
        sb.f.append((a, b, c2)); sb.f.append((a, c2, d))
# foam ring around island + pool + stream
fb = builders["foam"]
fb.disc(-7.2, -4.4, 0.02, 2.5, C(0.35, 0.80, 0.82), seg=20, col_edge=C(0.55, 0.88, 0.88), squash=0.85)  # pool surface (foam builder, opaque)
for i in range(int(60*EXTRA)):
    a = rng.uniform(0, 6.28); rr = rng.uniform(0.4, 2.1)
    fb.disc(-7.2+rr*math.cos(a), -4.4+rr*0.85*math.sin(a), 0.07, rng.uniform(0.18, 0.5), C(0.98, 1.0, 1.0), seg=7)
# gorge stream
for i in range(16):
    y = -4.5 + i*0.75
    fb.disc(0.6+0.3*math.sin(i), y, height(0.6, y)+0.35, 0.85, C(0.40, 0.82, 0.85), seg=9, squash=0.7)

# ---------- sky dome + clouds + far islands ----------
kb = builders["sky"]
kb.sphere(0, 0, 0, 130, 130, 130, (1, 1, 1), (1, 1, 1), seg=24, rings=12)
kb.f = [(a, c, b) for (a, b, c) in kb.f]  # invert: seen from inside
cb = builders["cloud"]
def cloud(cx, cy, cz, s):
    for _ in range(rng.randint(6, 10)):
        cb.sphere(cx+rng.uniform(-2.2, 2.2)*s, cy+rng.uniform(-0.9, 0.9)*s, cz+rng.uniform(-0.35, 0.55)*s,
                  rng.uniform(1.2, 2.4)*s, rng.uniform(0.9, 1.5)*s, rng.uniform(0.55, 0.9)*s,
                  C(1.0, 1.0, 1.0), C(0.84, 0.90, 0.98), seg=9, rings=5)
for (x, y, z, s) in [(-38, 34, 22, 1.6), (18, 44, 27, 2.0), (46, 18, 19, 1.3), (-52, 6, 17, 1.2),
                     (6, 58, 31, 2.4), (-24, 50, 25, 1.5), (58, 42, 24, 1.7), (-62, 30, 20, 1.4)]:
    cloud(x, y, z, s)
for (x, y, z, s_) in [(-27, 40, 17, 1.5), (2, 46, 20, 1.8), (29, 38, 16, 1.35), (-8, 52, 24, 2.0), (-20,26,13,1.2),(14,30,14,1.4),(34,24,11,1.0),(-38,20,12,1.1)]:
    cloud(x, y, z, s_)
for si in range(38):  # cloud sea below island rim (promo signature)
    th = 2*math.pi*si/38 + rng.uniform(-0.06, 0.06)
    cloud(18*math.cos(th), 14*math.sin(th), rng.uniform(-2.0, -1.0), rng.uniform(1.0, 1.5))
rb = builders["rock"]
for (x, y, s) in [(-44, 38, 7), (38, 46, 9), (62, 8, 6), (-64, 14, 8)]:
    rb.sphere(x, y, -1, s, s*0.8, s*0.55, C(0.45, 0.62, 0.48), C(0.52, 0.55, 0.58), seg=10, rings=5, jitter=0.12)
    builders["veg"].sphere(x, y, s*0.32, s*0.62, s*0.5, s*0.34, C(0.42, 0.66, 0.42), C(0.34, 0.55, 0.40), seg=9, rings=5, jitter=0.15)

# ---------- vegetation ----------
vb, trb = builders["veg"], builders["trunk"]
LEAF_TOP = [C(0.28, 0.64, 0.24), C(0.36, 0.70, 0.26), C(0.24, 0.58, 0.22), C(0.44, 0.72, 0.30)]
LEAF_BOT = [C(0.13, 0.38, 0.18), C(0.17, 0.42, 0.20)]
def tree(x, y, s=1.0, lean=0.0, kind=0):
    h = height(x, y)
    trunk_h = [2.6,2.1,3.1][kind%3]*s
    top = (x+lean*s, y, h+trunk_h)
    trb.cylinder((x, y, h-0.25), (x+lean*0.4*s, y, h+trunk_h*0.55), 0.30*s, 0.19*s, C(0.42,0.30,0.20), seg=7, col2=C(0.50,0.37,0.25))
    trb.cylinder((x+lean*0.4*s, y, h+trunk_h*0.55), top, 0.18*s, 0.09*s, C(0.48,0.35,0.24), seg=7)
    ends=[]
    nb=[6,5,7][kind%3]
    for i in range(nb):
        a=i*6.28/nb+rng.uniform(-0.4,0.4); reach=[1.7,1.25,1.05][kind%3]*s*rng.uniform(0.75,1.15)
        lift=[0.55,0.95,1.5][kind%3]*s*rng.uniform(0.6,1.2)
        end=(top[0]+reach*math.cos(a), top[1]+reach*math.sin(a)*0.85, top[2]+lift)
        trb.cylinder((x+lean*0.6*s,y,h+trunk_h*0.72), end, 0.085*s,0.035*s,C(0.48,0.35,0.24),seg=5)
        ends.append(end)
    ends.append((top[0],top[1],top[2]+[0.9,1.2,1.9][kind%3]*s))
    n=int(60*EXTRA*DETAIL)
    for i in range(n):
        ex,ey,ez=rng.choice(ends)
        a,e=rng.uniform(0,6.28),rng.uniform(-0.8,1.0)
        rr=rng.uniform(0,0.95)*s*(1-0.3*abs(e))
        cx,cy=ex+rr*math.cos(a),ey+rr*math.sin(a)*0.85
        cz=ez+e*0.55*s
        r=rng.uniform(0.16,0.32)*s/DETAIL**0.5
        shade=max(0.0,min(1.0,0.5+e*0.5))
        topc=tuple(LEAF_BOT[0][k]+(rng.choice(LEAF_TOP)[k]-LEAF_BOT[0][k])*shade for k in range(3))
        vb.sphere(cx,cy,cz,r,r*0.88,r*0.78,topc,rng.choice(LEAF_BOT),seg=6,rings=4,jitter=0.28)
    lcb=builders["leafcard"]
    for i in range(int(55*EXTRA*DETAIL)):
        ex,ey,ez=rng.choice(ends)
        a,e=rng.uniform(0,6.28),rng.uniform(-0.7,1.0)
        rr=rng.uniform(0.3,1.05)*s
        cx,cy,cz=ex+rr*math.cos(a),ey+rr*math.sin(a)*0.85,ez+e*0.6*s
        w=rng.uniform(0.7,1.15)*s
        for yaw in (rng.uniform(0,3.14), rng.uniform(0,3.14)+1.57):
            dx,dy=math.cos(yaw)*w/2,math.sin(yaw)*w/2
            lcb.quad((cx-dx,cy-dy,cz-w/2),(cx+dx,cy+dy,cz-w/2),(cx+dx,cy+dy,cz+w/2),(cx-dx,cy-dy,cz+w/2),[(1,1,1)]*4)
    vb.disc(x,y,h+0.06,0.95*s,C(0.16,0.38,0.18),seg=10)
for (x, y, s, lean) in [(8.6, 4.6, 1.25, 0.3), (11.0, 0.6, 1.0, -0.2), (6.8, 7.4, 0.9, 0.15),
                        (-9.8, 5.8, 1.1, 0.25), (-11.4, 1.8, 0.85, -0.3), (12.2, -0.8, 0.8, 0.2),
                        (-4.4, 8.2, 0.8, 0.1), (3.8, 8.6, 0.75, -0.15)]:
    tree(x, y, s, lean, kind=abs(hash((x,y)))%3)
for (x,y,s,k) in [(5.2,5.6,0.62,0),(-6.4,6.8,0.58,1),(10.4,6.4,0.66,2),(-12.2,-2.8,0.6,1),(4.6,-6.8,0.55,2),(-3.2,-7.6,0.6,0)]:
    tree(x,y,s,0.1,kind=k)
def bush(x, y, s=1.0):
    h = height(x, y)
    for _ in range(int(16*EXTRA*DETAIL)):
        r = rng.uniform(0.18, 0.40)*s
        vb.sphere(x+rng.uniform(-0.6, 0.6)*s, y+rng.uniform(-0.45, 0.45)*s, h+rng.uniform(0.25, 0.7)*s,
                  r, r*0.9, r*0.8, rng.choice(LEAF_TOP), rng.choice(LEAF_BOT), seg=7, rings=4, jitter=0.3)
for _ in range(26):
    x, y = rng.uniform(-12, 12), rng.uniform(-8.5, 8.5)
    if height(x, y) > 0.5 and abs(y-1.5) > 1.6 and abs(x-0.6) > 2.2:
        bush(x, y, rng.uniform(0.7, 1.3))
# grass tufts: crossed tapered blades, base dark tip bright, normal via smooth shading
def tuft(x, y, s=1.0):
    h = height(x, y)
    for k in range(6):
        a = rng.uniform(0, 6.28); lean = rng.uniform(0.10, 0.28)*s; hh = rng.uniform(0.34, 0.58)*s
        dx, dy = math.cos(a), math.sin(a); px, py = -dy*0.075*s, dx*0.075*s
        base_c, tip_c = C(0.20, 0.50, 0.20), rng.choice([C(0.38, 0.72, 0.26), C(0.48, 0.78, 0.30), C(0.32, 0.66, 0.24)])
        vb.tri((x-px, y-py, h), (x+px, y+py, h), (x+dx*lean, y+dy*lean, h+hh), [base_c, base_c, tip_c])
        vb.tri((x+px, y+py, h), (x-px, y-py, h), (x+dx*lean, y+dy*lean, h+hh), [base_c, base_c, tip_c])
placed = 0; tries = 0
while placed < int(850*EXTRA) and tries < 6000:
    tries += 1
    x, y = rng.uniform(-13, 13), rng.uniform(-9.5, 9.5)
    h = height(x, y)
    if h < 0.35 or abs(y-(1.5+0.8*math.sin(x*0.35))) < 0.75: continue
    tuft(x, y, rng.uniform(0.8, 1.5) if y < -4 else rng.uniform(0.65, 1.1)); placed += 1
for _ in range(int(160*EXTRA)):
    x,y=rng.uniform(-12,12),rng.uniform(-9,9); h=height(x,y)
    if h<0.4: continue
    for k in range(7):
        a=k*6.28/7+rng.uniform(-0.2,0.2); L=rng.uniform(0.4,0.7)
        vb.tri((x,y,h+0.03),(x+0.09*math.cos(a+1.57),y+0.09*math.sin(a+1.57),h+0.03),
               (x+L*math.cos(a),y+L*math.sin(a),h+0.16),[C(0.14,0.40,0.18),C(0.14,0.40,0.18),C(0.34,0.66,0.28)])
# flower beds along path edges + foreground
FLOWER = [C(0.96, 0.55, 0.68), C(0.98, 0.85, 0.40), C(0.72, 0.58, 0.95), C(0.98, 0.97, 0.92), C(0.95, 0.45, 0.40)]
for _ in range(int(240*EXTRA)):
    if rng.random() < 0.55:
        x = rng.uniform(-9, 10); y = 1.5+0.8*math.sin(x*0.35)+rng.choice([-1, 1])*rng.uniform(1.0, 1.7)
    else:
        x, y = rng.uniform(-11, 11), rng.uniform(-8.8, -4.5)
    h = height(x, y)
    if h < 0.4: continue
    fh = rng.uniform(0.3, 0.5)
    trb.cylinder((x, y, h), (x, y, h+fh), 0.018, 0.014, C(0.28, 0.55, 0.26), seg=4)
    col = rng.choice(FLOWER)
    for k in range(5):
        a = k*6.28/5
        vb.disc(x+0.07*math.cos(a), y+0.07*math.sin(a), h+fh, 0.065, col, seg=6)
    vb.disc(x, y, h+fh+0.02, 0.045, C(0.98, 0.80, 0.30), seg=6)

# ---------- rocks ----------
for _ in range(34):
    x, y = rng.uniform(-13, 13), rng.uniform(-9.5, 9.5)
    h = height(x, y)
    if h < -0.6 or abs(y-1.5) < 1.4: continue
    s = rng.uniform(0.28, 0.8)
    rb.sphere(x, y, h+s*0.32, s, s*rng.uniform(0.7, 1.0), s*0.72,
              C(0.58, 0.62, 0.48) if rng.random() < 0.5 else C(0.62, 0.60, 0.56),
              C(0.45, 0.43, 0.40), seg=8, rings=5, jitter=0.16)
for (x, y, s) in [(-8.9, -1.2, 1.5), (-4.3, -1.0, 1.25), (3.2, -0.6, 1.1), (-1.8, 4.6, 1.3), (2.9, 4.9, 1.2)]:
    rb.sphere(x, y, height(x, y)+s*0.3, s, s*0.85, s*0.75, C(0.56, 0.62, 0.46), C(0.44, 0.42, 0.39), seg=9, rings=5, jitter=0.3)

# ---------- waterfall (3 layers + foam + mist) ----------
wfb = builders["falls"]
def falls_sheet(x0, y_top, y_bot, z_top, z_bot, width, v_repeat, phase=0.0):
    ROWS, COLS = 14, 8
    rows = []
    for ri in range(ROWS+1):
        t = ri/ROWS
        y = y_top+(y_bot-y_top)*t
        z = z_top+(z_bot-z_top)*(t**1.35)  # lip curve then plunge
        row = []
        for ci in range(COLS+1):
            u = ci/COLS
            x = x0+(u-0.5)*width*(1+0.25*t)
            row.append(wfb.add_v((x, y+0.12*math.sin(u*9+phase), z), (1, 1, 1), (u, t*v_repeat)))
        rows.append(row)
    for ri in range(ROWS):
        for ci in range(COLS):
            a, b, c2, d = rows[ri][ci], rows[ri][ci+1], rows[ri+1][ci+1], rows[ri+1][ci]
            wfb.f.append((a, d, c2)); wfb.f.append((a, c2, b))
falls_sheet(-7.2, -1.2, -4.0, 4.35, 0.15, 2.5, 2.2)          # main flow
falls_sheet(-7.2, -1.35, -4.25, 4.3, 0.1, 2.0, 3.0, 2.1)     # highlight layer
falls_sheet(-7.2, -1.05, -3.75, 4.4, 0.25, 2.9, 1.6, 4.2)    # back sheet
# upper stream feeding falls
for i in range(7):
    fb.disc(-7.2+0.25*math.sin(i*1.3), -0.2+i*0.85, height(-7.2, -0.2+i*0.85)+0.12, 0.95, C(0.38, 0.80, 0.84), seg=10, squash=0.75)
mb = builders["mist"]
for (x, y, z, s) in [(-7.2, -4.2, 0.9, 2.6), (-8.2, -3.9, 0.6, 1.7), (-6.2, -3.9, 0.65, 1.8), (-7.2, -3.5, 1.6, 1.9)]:
    mb.quad((x-s/2, y, z-s/2), (x+s/2, y, z-s/2), (x+s/2, y, z+s/2), (x-s/2, y, z+s/2), [(1, 1, 1)]*4)
for i in range(int(42*EXTRA)):  # spray droplets rising from plunge pool
    x = -7.2+rng.uniform(-1.3, 1.3); y = -4.1+rng.uniform(-0.5, 0.7); z = rng.uniform(0.25, 1.7); s = rng.uniform(0.35, 0.85)
    mb.quad((x-s/2, y, z-s/2), (x+s/2, y, z-s/2), (x+s/2, y, z+s/2), (x-s/2, y, z+s/2), [(1, 1, 1)]*4)

# ---------- rope bridge (planks on beams, ropes anchored to posts) ----------
wb, rop = builders["wood"], builders["rope"]
BX0, BX1, BY = -3.4, 4.6, 1.5
def bridge_z(x):
    t = (x-BX0)/(BX1-BX0)
    return 3.55 - 0.85*math.sin(math.pi*t) + 0.55*t
NP = 17
for i in range(NP):
    t = i/(NP-1); x = BX0+(BX1-BX0)*t; z = bridge_z(x)
    slope = math.atan2(bridge_z(x+0.2)-bridge_z(x-0.2), 0.4)
    wb.box(x, BY, z, 0.42, 2.3, 0.13, (1, 1, 1), yaw=0.0, uv_scale=0.5)
for side in (-1.02, 1.02):  # longitudinal beams under planks (real support)
    for i in range(NP-1):
        x1 = BX0+(BX1-BX0)*i/(NP-1); x2 = BX0+(BX1-BX0)*(i+1)/(NP-1)
        rop.cylinder((x1, BY+side, bridge_z(x1)-0.16), (x2, BY+side, bridge_z(x2)-0.16), 0.09, 0.09, C(0.45, 0.32, 0.20), seg=6)
posts = []
for (px, py) in [(BX0-0.35, BY-1.25), (BX0-0.35, BY+1.25), (BX1+0.35, BY-1.25), (BX1+0.35, BY+1.25)]:
    gh = height(px, py); topz = bridge_z(max(BX0, min(BX1, px)))+1.05
    wb.box(px, py, (gh+topz)/2-0.2, 0.34, 0.34, topz-gh+0.6, (1, 1, 1), uv_scale=0.4)
    wb.box(px, py, topz+0.08, 0.5, 0.5, 0.16, (1, 1, 1), uv_scale=0.4)  # cap
    posts.append((px, py, topz))
for side in (-1.25, 1.25):
    for lift, r in [(1.0, 0.045), (0.55, 0.035)]:
        prev = None
        for i in range(25):
            t = i/24; x = (BX0-0.35)+(BX1-BX0+0.7)*t
            z = bridge_z(max(BX0, min(BX1, x)))+lift-0.28*math.sin(math.pi*t)
            p = (x, BY+side, z)
            if prev: rop.cylinder(prev, p, r, r, C(0.62, 0.48, 0.32), seg=5)
            prev = p
    for i in range(1, 8):  # vertical hangers rope->beam
        t = i/8; x = BX0+(BX1-BX0)*t
        rop.cylinder((x, BY+side, bridge_z(x)+0.72-0.28*math.sin(math.pi*t)),
                     (x, BY+side*0.82, bridge_z(x)-0.05), 0.025, 0.025, C(0.62, 0.48, 0.32), seg=4)
for (px, py, topz) in posts:  # rope wrap knots at post outer face (no pass-through)
    rop.sphere(px, py, topz-0.12, 0.24, 0.24, 0.18, C(0.66, 0.52, 0.36), C(0.55, 0.42, 0.28), seg=8, rings=4)

# ---------- crates + barrels ----------
def crate(x, y, s, yaw):
    h = height(x, y)
    wb.box(x, y, h+s/2-0.04, s, s, s, (1, 1, 1), yaw=yaw, uv_scale=1.0)
    cs, sn = math.cos(yaw), math.sin(yaw)
    for dx, dy in [(-1, -1), (1, -1), (1, 1), (-1, 1)]:
        bx, by = x+(dx*s/2)*cs-(dy*s/2)*sn, y+(dx*s/2)*sn+(dy*s/2)*cs
        wb.box(bx, by, h+s/2-0.04, 0.14*s+0.05, 0.14*s+0.05, s*1.02, (0.82, 0.78, 0.72), yaw=yaw, uv_scale=0.3)
    vb.disc(x, y, h+s+0.02, s*0.42, C(0.38, 0.64, 0.30), seg=9)  # moss top
crate(7.6, -3.4, 1.25, 0.35); crate(8.9, -2.6, 0.95, -0.2); crate(7.9, -3.3, 0.8, 0.9)
# stack third crate on first: lift by drawing at height offset via extra box
wb.box(7.55, -3.45, height(7.6, -3.4)+1.25+0.38, 0.78, 0.78, 0.78, (1, 1, 1), yaw=0.15, uv_scale=0.8)
crate(-9.6, -5.6, 1.05, -0.4); crate(-8.5, -6.3, 0.8, 0.25)
for (x, y) in [(9.8, -3.9), (-10.7, -4.9)]:
    h = height(x, y)
    wb.cylinder((x, y, h), (x, y, h+1.05), 0.42, 0.42, (1, 1, 1), seg=12)
    rop.cylinder((x, y, h+0.25), (x, y, h+0.38), 0.45, 0.45, C(0.35, 0.30, 0.28), seg=12)
    rop.cylinder((x, y, h+0.72), (x, y, h+0.85), 0.45, 0.45, C(0.35, 0.30, 0.28), seg=12)
# signpost + lanterns along path
for (x, y) in [(-5.2, 3.4), (5.9, 3.6)]:
    h = height(x, y)
    wb.box(x, y, h+0.85, 0.16, 0.16, 1.9, (1, 1, 1), uv_scale=0.3)
    wb.box(x+0.32, y, h+1.55, 0.85, 0.07, 0.3, (1, 1, 1), yaw=0.3, uv_scale=0.5)
    builders["foam"].sphere(x, y, h+1.95, 0.17, 0.17, 0.2, C(1.0, 0.82, 0.45), C(0.95, 0.62, 0.30), seg=8, rings=5)

# ---------- finish objects ----------
smooth_map = {"terrain": True, "veg": True, "trunk": True, "rock": True, "cloud": True,
              "sea": True, "leafcard": False, "wood": False, "rope": True, "falls": True, "foam": True, "mist": False, "sky": True}
stats = {}
for name, b in builders.items():
    ob = b.finish(f"sample_{name}", MATS[name], smooth=smooth_map[name])
    stats[name] = {"verts": len(b.v), "tris": len(b.f)}
    if name in ("sky", "cloud", "sea", "mist", "falls", "foam", "leafcard"):
        ob.visible_shadow = False
print("STATS", json.dumps(stats))
print("TOTAL_TRIS", sum(s["tris"] for s in stats.values()))

# ---------- light / world / camera ----------
sun_data = bpy.data.lights.new("Sun", "SUN")
sun_data.energy = {"A":4.3,"B":4.6,"C":4.8}[VARIANT]; sun_data.color = (1.0, 0.82, 0.60); sun_data.angle = 0.28
sun = bpy.data.objects.new("Sun", sun_data); bpy.context.collection.objects.link(sun)
sun.rotation_euler = (math.radians(52), math.radians(8), math.radians(-38))
fill_data = bpy.data.lights.new("CoolFill", "SUN")
fill_data.energy = 0.85; fill_data.color = (0.62, 0.78, 1.0); fill_data.angle = 0.6
fill = bpy.data.objects.new("CoolFill", fill_data); bpy.context.collection.objects.link(fill)
fill.rotation_euler = (math.radians(65), math.radians(-10), math.radians(140))
world = bpy.data.worlds.new("World"); bpy.context.scene.world = world; world.use_nodes = True
bg = world.node_tree.nodes["Background"]
bg.inputs[0].default_value = (0.55, 0.72, 0.98, 1); bg.inputs[1].default_value = 0.38
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = 6
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = 0.04
scene.cycles.max_bounces = 4
scene.cycles.transparent_max_bounces = 4; scene.cycles.use_denoising = True
scene.cycles.device = "CPU"
scene.render.resolution_x = 1280; scene.render.resolution_y = 720
scene.view_settings.view_transform = "Standard"
pass  # Standard look: vivid promo-like, documented vs AgX washout
scene.view_settings.exposure = {"A":-0.38,"B":-0.45,"C":-0.42}[VARIANT]
cam_data = bpy.data.cameras.new("Cam"); cam_data.lens = 38; cam_data.clip_end = 400
cam = bpy.data.objects.new("Cam", cam_data); bpy.context.collection.objects.link(cam)
scene.camera = cam
def set_cam(pos, tgt):
    cam.location = pos
    d = Vector(tgt)-Vector(pos)
    cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()

os.makedirs(os.path.join(ROOT, "renders"), exist_ok=True)
os.makedirs(os.path.join(ROOT, "blender"), exist_ok=True)
os.makedirs(os.path.join(ROOT, "assets"), exist_ok=True)
VIEWS = {
    "main": ((16.5, -24.5, 7.2), (-2.4, 0.2, 2.7)),
    "falls_bridge": ((-0.5, -13.5, 6.5), (-4.2, -0.5, 2.6)),
    "veg_crates": ((13.5, -10.5, 5.2), (7.8, -2.2, 2.2)),
    "overview": ((0, -30, 26), (0, 1, 1.5)),
    "bridge_close": ((6.5, -6.5, 5.0), (0.6, 1.5, 3.2)),
    "ground_rock": ((-2.5, -9.5, 3.4), (-6.5, -3.5, 1.2)),
}
import os as _os
_only = _os.environ.get("VIEWS_ONLY","")
for vname, (pos, tgt) in VIEWS.items():
    if _only and vname not in _only.split(","): continue
    set_cam(pos, tgt)
    scene.render.filepath = os.path.join(ROOT, "renders", f"slice-{VARIANT.lower()}-{vname}.png")
    bpy.ops.render.render(write_still=True)
    print("RENDERED", vname)
set_cam(*VIEWS["main"])
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, "blender", f"vertical-slice-{VARIANT.lower()}.blend"))
# export GLB (no camera/light)
for ob in bpy.data.objects:
    ob.select_set(ob.type == "MESH")
bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT, "assets", f"vertical-slice-{VARIANT.lower()}.glb"),
                          export_format="GLB", use_selection=True, export_yup=True,
                          export_apply=True, export_vertex_color="ACTIVE")
print("DONE", VARIANT)
