#!/usr/bin/env python3
"""YLJ-SCENE-REBUILD-A8-001 isolated candidate scene builder (Blender 4.2 headless).
Candidate only: topology/coords/camera/water causality PROPOSED/OPEN, not frozen.
Reproducible: fixed seed, route_data.json is the single route source.
"""
import bpy, math, random, json, os, sys
from mathutils import Vector

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SEED = 20261231
rng = random.Random(SEED)
DATA = json.load(open(os.path.join(ROOT, "src/route_data.json")))
ROUTE = [tuple(p) for p in DATA["route"]]
ZONES = {z["id"]: tuple(z["pos"]) for z in DATA["zones"]}

# ---------- math helpers ----------
def clamp(v, a, b): return max(a, min(b, v))
def sstep(a, b, v):
    t = clamp((v - a) / (b - a), 0.0, 1.0); return t * t * (3 - 2 * t)
def mix(a, b, t): return a + (b - a) * t
def _hash(ix, iy):
    n = (ix * 374761393 + iy * 668265263) & 0xffffffff
    n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff
    return ((n ^ (n >> 16)) & 0xffff) / 65535.0
def vnoise(x, y):
    ix, iy = math.floor(x), math.floor(y); fx, fy = x - ix, y - iy
    sx, sy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
    return mix(mix(_hash(ix, iy), _hash(ix + 1, iy), sx),
               mix(_hash(ix, iy + 1), _hash(ix + 1, iy + 1), sx), sy)
def fbm(x, y, octs=4):
    v, amp, f = 0.0, 0.55, 1.0
    for _ in range(octs):
        v += amp * vnoise(x * f, y * f); f *= 2.03; amp *= 0.5
    return v  # ~0..1.05

def seg_dist(px, py, a, b):
    ax, ay, az = a; bx, by, bz = b
    dx, dy = bx - ax, by - ay; L2 = dx * dx + dy * dy
    t = 0.0 if L2 == 0 else clamp(((px - ax) * dx + (py - ay) * dy) / L2, 0, 1)
    cx, cy = ax + dx * t, ay + dy * t
    return math.hypot(px - cx, py - cy), mix(az, bz, t), t

def route_info(x, y):
    """distance to route, route elevation, segment index (bridge seg = 4)."""
    best = (1e9, 0.0, -1)
    for i in range(len(ROUTE) - 1):
        d, z, _ = seg_dist(x, y, ROUTE[i], ROUTE[i + 1])
        if d < best[0]: best = (d, z, i)
    return best

def island_norm(x, y):
    """Irregular elongated island outline: 0 center .. 1 coast."""
    # bent spine: island axis curves, east end swings south, west end north
    bx = x - 6.0 * math.sin(y / 30.0)
    by = y + 4.5 * math.sin(x / 34.0)
    ang = math.atan2(by / 33.0, bx / 52.0)
    wob = 1.0 + 0.17 * math.sin(ang * 3 + 1.2) + 0.11 * math.sin(ang * 5 - 0.6) \
          + 0.07 * math.sin(ang * 8 + 2.0) + 0.05 * math.sin(ang * 13 - 1.0)
    wob += 0.20 * math.exp(-((ang - 2.4) ** 2) / 0.30)   # NW headland cape
    wob -= 0.24 * math.exp(-((ang + 0.7) ** 2) / 0.18)   # SE deep bay
    wob -= 0.16 * math.exp(-((ang + 1.9) ** 2) / 0.25)   # S bay
    wob += 0.14 * math.exp(-((ang - 0.15) ** 2) / 0.20)  # E point
    wob -= 0.13 * math.exp(-((ang - 1.35) ** 2) / 0.16)  # N inlet
    return math.hypot(bx / (52.0 * wob), by / (33.0 * wob))

def gauss(x, y, cx, cy, sx, sy, amp):
    return amp * math.exp(-(((x - cx) / sx) ** 2 + ((y - cy) / sy) ** 2))

def ground_h(x, y):
    n = island_norm(x, y)
    # interior landform: central ridge, hills, valley
    h = 2.2
    h += gauss(x, y, -6, 24, 26, 13, 5.2)     # north highland (sluice upstream)
    h += gauss(x, y, 38, 6, 15, 13, 6.4)      # plaza hill east
    h += gauss(x, y, -34, 14, 15, 12, 3.4)    # NW headland
    h += gauss(x, y, 2, -8, 24, 12, 2.6)      # central-south ridge
    h += gauss(x, y, -44, -18, 13, 11, 1.2)   # start knoll
    h += (fbm(x * 0.045 + 7, y * 0.045 + 3) - 0.52) * 3.4
    h += (fbm(x * 0.16, y * 0.16) - 0.52) * 0.85
    # water carves
    h -= gauss(x, y, 0, 3, 10.5, 7.5, 5.6)    # pond basin below falls
    h -= gauss(x, y, 18, 8, 10, 7, 3.4)       # goose wetland basin
    h -= gauss(x, y, -2, 27, 11, 6.5, 3.2)    # upstream lake basin
    # gorge under bridge: channel along x=-19 running N-S, stream to pond
    gd = abs(x + 19 - 2.2 * math.sin(y * 0.11))
    h -= 6.8 * math.exp(-(gd / 3.4) ** 2) * sstep(-14, -2, y) * (1 - sstep(20, 30, y))
    # stream pond -> wetland -> SE outlet
    for a, b in [((4, 1, 0), (13, 6, 0)), ((22, 5, 0), (34, -8, 0)), ((34, -8, 0), (46, -18, 0))]:
        d, _, _ = seg_dist(x, y, a, b)
        h -= 2.6 * math.exp(-(d / 2.6) ** 2)
    # coast falloff with cliff steepening
    coast = sstep(0.86, 1.06, n)
    h = mix(h, -4.5, coast ** 1.35)
    h -= sstep(1.02, 1.35, n) * 3.0
    # route corridor flattening (not across bridge gorge segment 4)
    d, rz, seg = route_info(x, y)
    if seg != 4:
        w = 1 - sstep(3.2, 9.0, d)
        h = mix(h, rz, w * 0.97)
    else:
        # bridge landings: flatten toward endpoint elevation so deck meets ground
        for (ex, ey, ez) in [ROUTE[4], ROUTE[5]]:
            ed = math.hypot(x - ex, y - ey)
            h = mix(h, ez, (1 - sstep(2.5, 7.0, ed)) * 0.97)
    # plaza terrace + start clearing
    for (cx, cy, cz, r) in [(36, 7, 10.0, 8.5), (-42, -20, 2.0, 7.0), (-34, -6, 3.6, 6.0)]:
        dd = math.hypot(x - cx, y - cy)
        h = mix(h, cz, (1 - sstep(r * 0.55, r, dd)) * 0.62)
    return h

# ---------- bpy helpers ----------
def clean():
    bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete()
    for coll in (bpy.data.meshes, bpy.data.curves, bpy.data.cameras, bpy.data.lights):
        pass

MATS = {}
def mat(name, color, rough=0.85, metallic=0.0, alpha=1.0, tex=None, vcol=False, emission=None):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metallic
    if alpha < 1.0:
        bsdf.inputs["Alpha"].default_value = alpha
        m.surface_render_method = 'BLENDED' if hasattr(m, 'surface_render_method') else m.blend_method
        try: m.blend_method = 'BLEND'
        except Exception: pass
    if tex:
        t = m.node_tree.nodes.new('ShaderNodeTexImage')
        t.image = bpy.data.images.load(tex)
        m.node_tree.links.new(t.outputs['Color'], bsdf.inputs['Base Color'])
        if alpha < 1.0:
            m.node_tree.links.new(t.outputs['Alpha'], bsdf.inputs['Alpha'])
    elif vcol:
        vc = m.node_tree.nodes.new('ShaderNodeVertexColor')
        m.node_tree.links.new(vc.outputs['Color'], bsdf.inputs['Base Color'])
    else:
        bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    if emission:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = 0.55
    MATS[name] = m; return m

def srgb(c): return tuple(v ** 2.2 for v in c)

def setup_mats():
    T = os.path.join(ROOT, "src/textures")
    mat("terrain_vcol", (1, 1, 1), 0.95, vcol=True)
    mat("veg_vcol", (1, 1, 1), 0.9, vcol=True)
    mat("wood", srgb((0.62, 0.42, 0.24)), 0.85, tex=os.path.join(T, "wood.png"))
    mat("crate", srgb((1, 1, 1)), 0.85, tex=os.path.join(T, "crate.png"))
    mat("wood_dark", srgb((0.42, 0.28, 0.16)), 0.9)
    mat("stone", srgb((0.62, 0.60, 0.56)), 0.95)
    mat("stone_light", srgb((0.78, 0.75, 0.68)), 0.95)
    mat("metal", srgb((0.36, 0.37, 0.40)), 0.45, metallic=0.75)
    mat("bronze", srgb((0.55, 0.42, 0.22)), 0.38, metallic=0.85)
    mat("red", srgb((0.85, 0.16, 0.12)), 0.55)
    mat("rope", srgb((0.72, 0.58, 0.38)), 0.95)
    mat("water", srgb((0.13, 0.55, 0.72)), 0.18, alpha=0.84)
    mat("water_deep", srgb((0.07, 0.42, 0.62)), 0.15, alpha=0.88)
    fm = mat("falls", (1, 1, 1), 0.25, alpha=0.92, tex=os.path.join(T, "waterfall.png"))
    nt = fm.node_tree; bsdf = nt.nodes["Principled BSDF"]
    tex_node = next(n for n in nt.nodes if n.type == 'TEX_IMAGE')
    transp = nt.nodes.new('ShaderNodeBsdfTransparent')
    mixsh = nt.nodes.new('ShaderNodeMixShader')
    out = nt.nodes["Material Output"]
    nt.links.new(tex_node.outputs['Alpha'], mixsh.inputs[0])
    nt.links.new(transp.outputs[0], mixsh.inputs[1])
    nt.links.new(bsdf.outputs[0], mixsh.inputs[2])
    nt.links.new(mixsh.outputs[0], out.inputs[0])
    mat("foam", srgb((0.96, 0.99, 1.0)), 0.6, alpha=0.92)
    mat("cloud", srgb((0.98, 0.99, 1.0)), 1.0)
    mat("sea", srgb((0.10, 0.48, 0.68)), 0.22, alpha=0.96)
    mat("far_land", srgb((0.35, 0.62, 0.42)), 0.95)
    mat("far_rock", srgb((0.55, 0.62, 0.70)), 0.95)
    mat("snow", srgb((0.95, 0.97, 1.0)), 0.8)
    mat("lantern", srgb((0.92, 0.30, 0.16)), 0.6, emission=srgb((0.9, 0.35, 0.12)))
    mat("banner_blue", srgb((0.16, 0.34, 0.72)), 0.8)
    mat("nest", srgb((0.55, 0.42, 0.26)), 1.0)
    mat("egg", srgb((0.97, 0.94, 0.86)), 0.6)
    mat("marker", srgb((1.0, 0.75, 0.25)), 0.5, emission=srgb((1.0, 0.7, 0.2)))

COLL = {}
def coll(name):
    if name not in COLL:
        c = bpy.data.collections.new(name)
        bpy.context.scene.collection.children.link(c); COLL[name] = c
    return COLL[name]

def link(ob, cname):
    for c in list(ob.users_collection): c.objects.unlink(ob)
    coll(cname).objects.link(ob); return ob

def box(name, loc, dims, material, rot=(0, 0, 0), cname="props", bevel=0.03):
    bpy.ops.mesh.primitive_cube_add(location=loc, rotation=rot)
    ob = bpy.context.object; ob.name = name; ob.dimensions = dims
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel > 0:
        mod = ob.modifiers.new("bev", 'BEVEL'); mod.width = bevel; mod.segments = 2
        bpy.context.view_layer.objects.active = ob
        bpy.ops.object.modifier_apply(modifier=mod.name)
    ob.data.materials.append(material); return link(ob, cname)

def cyl(name, loc, radius, depth, material, rot=(0, 0, 0), cname="props", verts=14):
    bpy.ops.mesh.primitive_cylinder_add(location=loc, rotation=rot, radius=radius, depth=depth, vertices=verts)
    ob = bpy.context.object; ob.name = name; ob.data.materials.append(material)
    return link(ob, cname)

def cone(name, loc, r1, r2, depth, material, rot=(0, 0, 0), cname="props", verts=16):
    bpy.ops.mesh.primitive_cone_add(location=loc, rotation=rot, radius1=r1, radius2=r2, depth=depth, vertices=verts)
    ob = bpy.context.object; ob.name = name; ob.data.materials.append(material)
    return link(ob, cname)

def sphere(name, loc, scale, material, cname="props", seg=18, rings=12):
    bpy.ops.mesh.primitive_uv_sphere_add(location=loc, segments=seg, ring_count=rings)
    ob = bpy.context.object; ob.name = name; ob.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    for p in ob.data.polygons: p.use_smooth = True
    ob.data.materials.append(material); return link(ob, cname)

def tube(name, points, radius, material, cname="props"):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'
    cu.bevel_depth = radius; cu.bevel_resolution = 3
    sp = cu.splines.new('POLY'); sp.points.add(len(points) - 1)
    for i, p in enumerate(points): sp.points[i].co = (*p, 1.0)
    ob = bpy.data.objects.new(name, cu); coll(cname).objects.link(ob)
    ob.data.materials.append(material)
    bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    bpy.ops.object.convert(target='MESH'); ob = bpy.context.object
    return ob

def mesh_obj(name, verts, faces, material, cname, colors=None, uvs=None, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    if colors:
        layer = me.color_attributes.new(name="Col", type='FLOAT_COLOR', domain='POINT')
        for i, c in enumerate(colors): layer.data[i].color = (*c, 1.0)
    if uvs:
        layer = me.uv_layers.new(name="UVMap")
        for loop in me.loops: layer.data[loop.index].uv = uvs[loop.vertex_index]
    ob = bpy.data.objects.new(name, me); coll(cname).objects.link(ob)
    me.materials.append(material)
    if smooth:
        for p in me.polygons: p.use_smooth = True
    return ob

# ---------- terrain ----------
def terrain_color(x, y, h, slope):
    n1 = fbm(x * 0.09 + 20, y * 0.09)
    grass = (0.22 + 0.14 * n1, 0.60 + 0.16 * n1, 0.18 + 0.07 * n1)
    dry = (0.55, 0.66, 0.30)
    c = tuple(mix(grass[i], dry[i], sstep(6.5, 11, h) * 0.55) for i in range(3))
    rock = (0.52, 0.48, 0.44)
    c = tuple(mix(c[i], rock[i], sstep(0.55, 1.15, slope)) for i in range(3))
    sand = (0.82, 0.74, 0.55)
    c = tuple(mix(c[i], sand[i], sstep(1.6, 0.4, h) * 0.8) for i in range(3))
    wet = (0.30, 0.38, 0.26)
    c = tuple(mix(c[i], wet[i], sstep(3.4, 2.4, h) * sstep(0.5, 0.2, slope) * 0.5) for i in range(3))
    d, rz, seg = route_info(x, y)
    if seg != 4:
        path = (0.80, 0.65, 0.42)
        w = (1 - sstep(0.95, 1.65, d)) * sstep(0.9, 0.45, slope)
        c = tuple(mix(c[i], path[i], w * 0.9) for i in range(3))
    pd = math.hypot(x - 36, y - 7)
    stone = (0.64, 0.61, 0.54)
    c = tuple(mix(c[i], stone[i], (1 - sstep(3.6, 5.6, pd)) * 0.8) for i in range(3))
    return srgb(c)

def build_terrain(step=0.85):
    xs = [ -58 + i * step for i in range(int(116 / step) + 1)]
    ys = [ -40 + i * step for i in range(int(80 / step) + 1)]
    verts, colors, index = [], [], {}
    for j, y in enumerate(ys):
        for i, x in enumerate(xs):
            h = ground_h(x, y)
            slope = math.hypot(ground_h(x + step, y) - h, ground_h(x, y + step) - h) / step
            index[(i, j)] = len(verts); verts.append((x, y, h))
            colors.append(terrain_color(x, y, h, slope))
    faces = []
    for j in range(len(ys) - 1):
        for i in range(len(xs) - 1):
            a, b = index[(i, j)], index[(i + 1, j)]
            c, d = index[(i + 1, j + 1)], index[(i, j + 1)]
            faces.append((a, b, c, d))
    ob = mesh_obj("terrain_island", verts, faces, MATS["terrain_vcol"], "terrain", colors=colors)
    # sea
    bpy.ops.mesh.primitive_plane_add(size=520, location=(0, 0, -0.55))
    sea = bpy.context.object; sea.name = "sea"; sea.data.materials.append(MATS["sea"])
    link(sea, "terrain")
    return ob

def disc_irregular(name, cx, cy, z, rx, ry, material, cname="water", wob=0.16, seg=42):
    verts = [(cx, cy, z)]; faces = []
    for i in range(seg):
        a = 2 * math.pi * i / seg
        r = 1 + wob * math.sin(a * 3 + cx) + 0.08 * math.sin(a * 5 + cy)
        verts.append((cx + math.cos(a) * rx * r, cy + math.sin(a) * ry * r, z))
    for i in range(seg):
        faces.append((0, 1 + i, 1 + (i + 1) % seg))
    uvs = [(0.5, 0.5)] + [(0.5 + 0.5 * math.cos(2 * math.pi * i / seg),
                           0.5 + 0.5 * math.sin(2 * math.pi * i / seg)) for i in range(seg)]
    return mesh_obj(name, verts, faces, material, cname, uvs=uvs, smooth=False)

def ribbon(name, points, width, material, cname="water"):
    verts, faces, uvs = [], [], []
    for i, (x, y, z) in enumerate(points):
        if i == 0: dx, dy = points[1][0] - x, points[1][1] - y
        elif i == len(points) - 1: dx, dy = x - points[-2][0], y - points[-2][1]
        else: dx, dy = points[i + 1][0] - points[i - 1][0], points[i + 1][1] - points[i - 1][1]
        L = math.hypot(dx, dy) or 1; nx, ny = -dy / L, dx / L
        verts += [(x + nx * width / 2, y + ny * width / 2, z), (x - nx * width / 2, y - ny * width / 2, z)]
        uvs += [(0, i * 0.7), (1, i * 0.7)]
        if i: 
            a = 2 * (i - 1); faces.append((a, a + 1, a + 3, a + 2))
    return mesh_obj(name, verts, faces, material, cname, uvs=uvs, smooth=False)

def build_water():
    disc_irregular("upstream_lake", -2, 27, 8.55, 10.5, 5.8, MATS["water_deep"])
    disc_irregular("pond", 0, 3.5, 2.30, 8.2, 5.4, MATS["water"])
    disc_irregular("wetland_water", 16.5, 8, 4.02, 6.6, 4.8, MATS["water"], wob=0.26)
    ribbon("stream_pond_wetland", [(5, 2, 2.5), (9, 4, 3.0), (13, 6, 3.7)], 2.6, MATS["water"])
    ribbon("stream_outlet", [(24, 5, 3.6), (30, -2, 2.6), (38, -10, 1.2), (47, -18, -0.2)], 3.0, MATS["water"])
    ribbon("gorge_stream", [(-19, 18, 1.2), (-18, 10, 0.4), (-17, 2, 0.2), (-12, -3, 0.8), (-6, 0, 1.8)], 2.8, MATS["water"])
    # waterfall: curved sheet from sluice lip to pond, two layers
    for layer, (w, off) in enumerate([(9.0, 0.0), (6.8, 0.5)]):
        verts, faces, uvs = [], [], []
        rows = 14
        for i in range(rows + 1):
            t = i / rows
            y = mix(20.4, 9.6, t) - off
            z = max(ground_h(-2, y) + 0.38, mix(8.75, 2.45, t ** 1.35))
            verts += [(-2 - w / 2, y, z), (-2, y - 0.35, z), (-2 + w / 2, y, z)]
            uvs += [(0, t * 2), (0.5, t * 2), (1, t * 2)]
            if i:
                a = 3 * (i - 1)
                faces += [(a, a + 1, a + 4, a + 3), (a + 1, a + 2, a + 5, a + 4)]
        mesh_obj(f"waterfall_{layer}", verts, faces, MATS["falls"], "water", uvs=uvs, smooth=True)
    disc_irregular("falls_foam", -2, 9.5, 2.48, 5.2, 2.6, MATS["foam"], wob=0.3)
    for i in range(16):
        x = -2 + rng.uniform(-4.5, 4.5); y = rng.uniform(7.5, 11)
        sphere(f"foam_{i}", (x, y, 2.55), (rng.uniform(0.35, 0.8), rng.uniform(0.3, 0.6), 0.16),
               MATS["foam"], "water", seg=10, rings=6)
    # lily pads
    for i in range(22):
        cx, cy, cz = rng.choice([(0, 3, 2.42), (18, 8, 4.22)])
        x, y = cx + rng.uniform(-6, 6), cy + rng.uniform(-3.5, 3.5)
        disc_irregular(f"lily_{i}", x, y, cz, rng.uniform(0.35, 0.7), rng.uniform(0.3, 0.55),
                       mat("lily", srgb((0.25, 0.58, 0.32)), 0.8), "water", seg=12)

# ---------- vegetation (merged vertex-colour geometry) ----------
class Builder:
    def __init__(self): self.v, self.f, self.c = [], [], []
    def add(self, verts, faces, color):
        base = len(self.v); self.v += verts
        self.f += [tuple(base + i for i in f) for f in faces]
        self.c += [color] * len(verts)
    def box(self, cx, cy, cz, dx, dy, dz, color, yaw=0.0):
        pts = []
        for sx, sy, sz in [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]:
            x, y = sx * dx / 2, sy * dy / 2
            pts.append((cx + x * math.cos(yaw) - y * math.sin(yaw),
                        cy + x * math.sin(yaw) + y * math.cos(yaw), cz + sz * dz / 2))
        self.add(pts, [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)], color)
    def blob(self, cx, cy, cz, rx, ry, rz, color, seg=9, rings=6, jitter=0.30):
        verts, faces = [], []
        for j in range(rings + 1):
            phi = math.pi * j / rings
            for i in range(seg):
                th = 2 * math.pi * i / seg
                k = 1 + jitter * (vnoise(cx + i * 1.7, cy + j * 2.3) - 0.5) * 2
                verts.append((cx + rx * k * math.sin(phi) * math.cos(th),
                              cy + ry * k * math.sin(phi) * math.sin(th),
                              cz + rz * math.cos(phi)))
        for j in range(rings):
            for i in range(seg):
                a = j * seg + i; b = j * seg + (i + 1) % seg
                faces.append((a, b, b + seg, a + seg))
        self.add(verts, faces, color)
    def cone_blade(self, cx, cy, cz, h, w, color, yaw):
        dx, dy = math.cos(yaw) * w, math.sin(yaw) * w
        lean = 0.22 * h
        verts = [(cx - dx, cy - dy, cz), (cx + dx, cy + dy, cz),
                 (cx + math.cos(yaw + 1.57) * lean, cy + math.sin(yaw + 1.57) * lean, cz + h)]
        self.add(verts, [(0, 1, 2)], color)
    def build(self, name, material, cname):
        return mesh_obj(name, self.v, self.f, material, cname, colors=self.c)

GREENS = [srgb(c) for c in [(0.24,0.55,0.22),(0.32,0.64,0.26),(0.40,0.70,0.30),(0.20,0.48,0.24),(0.48,0.72,0.34)]]
TRUNK = srgb((0.45, 0.32, 0.20))

def scatter_ok(x, y, route_clear=3.1):
    h = ground_h(x, y)
    if h < 0.9 or island_norm(x, y) > 0.94: return None
    d, _, seg = route_info(x, y)
    if d < route_clear: return None
    if math.hypot(x - 36, y - 7) < 7.5: return None
    if math.hypot(x, y - 3) < 12 or math.hypot(x - 18, y - 8) < 10.5: return None
    if math.hypot(x + 2, y - 27) < 10: return None
    slope = abs(ground_h(x + 1, y) - h) + abs(ground_h(x, y + 1) - h)
    if slope > 1.5: return None
    return h

def build_vegetation():
    trees, bushes, grass, rocks = Builder(), Builder(), Builder(), Builder()
    placed = 0; tries = 0
    while placed < 54 and tries < 4000:
        tries += 1
        x, y = rng.uniform(-52, 52), rng.uniform(-34, 34)
        h = scatter_ok(x, y, 4.2)
        if h is None: continue
        if -14 < x < 14 and -4 < y < 20: continue  # pond/falls view corridor
        if x > 24 and -2 < y < 18: continue       # plaza view corridor
        if 8 < x < 28 and 4 < y < 20 and rng.random() < 0.75: continue
        s = rng.uniform(0.62, 1.08)
        trees.box(x, y, h + 1.15 * s, 0.42 * s, 0.42 * s, 2.3 * s, TRUNK, rng.uniform(0, 3))
        n = rng.randint(4, 6)
        for k in range(n):
            a = rng.uniform(0, 6.28); r = rng.uniform(0, 1.15) * s
            trees.blob(x + math.cos(a) * r, y + math.sin(a) * r,
                       h + (2.9 + rng.uniform(0, 1.1)) * s,
                       rng.uniform(1.1, 1.7) * s, rng.uniform(1.1, 1.7) * s,
                       rng.uniform(0.95, 1.35) * s, rng.choice(GREENS))
        placed += 1
    for _ in range(150):
        x, y = rng.uniform(-52, 52), rng.uniform(-34, 34)
        h = scatter_ok(x, y, 2.9)
        if h is None: continue
        s = rng.uniform(0.45, 1.0)
        bushes.blob(x, y, h + 0.42 * s, s, s * 0.9, s * 0.62, rng.choice(GREENS))
    for _ in range(4200):
        x, y = rng.uniform(-54, 54), rng.uniform(-36, 36)
        h = ground_h(x, y)
        if h < 0.7 or island_norm(x, y) > 0.97: continue
        d, _, seg = route_info(x, y)
        if d < 2.0 and seg != 4: continue
        if math.hypot(x, y - 3) < 9 or math.hypot(x - 18, y - 8) < 8: continue
        for k in range(3):
            grass.cone_blade(x + rng.uniform(-0.2, 0.2), y + rng.uniform(-0.2, 0.2), h - 0.03,
                             rng.uniform(0.35, 0.72), 0.07, rng.choice(GREENS), rng.uniform(0, 6.28))
    # flower dots (no signal red)
    flower_cols = [srgb(c) for c in [(0.98,0.85,0.35),(0.96,0.70,0.82),(0.97,0.97,0.95),(0.72,0.62,0.95)]]
    for _ in range(420):
        x, y = rng.uniform(-52, 52), rng.uniform(-34, 34)
        h = scatter_ok(x, y, 2.3)
        if h is None: continue
        grass.blob(x, y, h + 0.22, 0.13, 0.13, 0.10, rng.choice(flower_cols), seg=7, rings=4, jitter=0.05)
    # reeds at pond / wetland / upstream shore
    reed = srgb((0.30, 0.60, 0.34)); tip = srgb((0.52, 0.36, 0.20))
    for cx, cy, cz, rx, ry in [(0, 3, 2.35, 10, 7.2), (18, 8, 4.15, 9.5, 6.4), (-2, 27, 8.55, 11, 6.2)]:
        for _ in range(130):
            a = rng.uniform(0, 6.28); r = rng.uniform(0.92, 1.12)
            x, y = cx + math.cos(a) * rx * r, cy + math.sin(a) * ry * r
            d, _, _ = route_info(x, y)
            if d < 2.4: continue
            h = ground_h(x, y)
            for k in range(3):
                grass.cone_blade(x + rng.uniform(-0.25, 0.25), y + rng.uniform(-0.25, 0.25),
                                 min(h, cz) - 0.1, rng.uniform(1.0, 1.7), 0.055, reed, rng.uniform(0, 6.28))
            if rng.random() < 0.4:
                grass.blob(x, y, cz + rng.uniform(1.0, 1.5), 0.09, 0.09, 0.26, tip, seg=6, rings=4, jitter=0.02)
    # rocks incl. coast/cliff base
    rock_cols = [srgb(c) for c in [(0.56,0.53,0.49),(0.48,0.47,0.45),(0.62,0.58,0.50)]]
    for _ in range(190):
        x, y = rng.uniform(-56, 56), rng.uniform(-38, 38)
        n = island_norm(x, y)
        if n > 1.08: continue
        h = ground_h(x, y)
        if h < -2.2: continue
        d, _, _ = route_info(x, y)
        if d < 2.6 and h > 0.5: continue
        s = rng.uniform(0.4, 1.7) * (1.6 if n > 0.9 else 1.0)
        rocks.blob(x, y, h + s * 0.28, s, s * rng.uniform(0.7, 1.0), s * 0.72,
                   rng.choice(rock_cols), seg=8, rings=5, jitter=0.3)
    trees.build("trees_merged", MATS["veg_vcol"], "vegetation")
    bushes.build("bushes_merged", MATS["veg_vcol"], "vegetation")
    grass.build("grass_flowers_reeds_merged", MATS["veg_vcol"], "vegetation")
    rocks.build("rocks_merged", MATS["veg_vcol"], "vegetation")
    return placed

# ---------- props (procedural) ----------
def crate(x, y, z, s=1.0, yaw=0.0):
    return box(f"crate_{x:.0f}_{y:.0f}_{z:.1f}", (x, y, z + 0.5 * s), (s, s, s),
               MATS["crate"], rot=(0, 0, yaw), bevel=0.04 * s)

def build_props():
    # start: signpost, fence, stump, lanterns
    sx, sy, sz = ZONES["start"]
    cyl("sign_post", (sx + 2.6, sy + 1.8, sz + 0.9), 0.09, 1.8, MATS["wood_dark"])
    box("sign_board_a", (sx + 2.6, sy + 1.8, sz + 1.55), (1.5, 0.08, 0.34), MATS["wood"], rot=(0, 0, 0.5))
    box("sign_board_b", (sx + 2.6, sy + 1.8, sz + 1.15), (1.2, 0.08, 0.3), MATS["wood"], rot=(0, 0, -0.4))
    for i in range(7):
        x = sx - 4 + i * 1.35; y = sy - 3.4 + 0.3 * math.sin(i)
        cyl(f"fence_{i}", (x, y, ground_h(x, y) + 0.45), 0.09, 0.95, MATS["wood_dark"], verts=10)
    cyl("stump", (sx - 3.4, sy + 3.0, ground_h(sx - 3.4, sy + 3) + 0.35), 0.55, 0.7, MATS["wood"], verts=16)
    # crates zone: obstacle array leaving a top-hit channel
    cx, cy, cz = ZONES["crates"]
    crate(cx - 1.8, cy + 1.6, cz, 1.15, 0.2); crate(cx - 0.5, cy + 1.9, cz, 1.15, -0.15)
    crate(cx - 1.15, cy + 1.75, cz + 1.15, 1.05, 0.45)
    crate(cx + 2.2, cy - 1.4, cz, 1.0, 0.7); crate(cx + 3.3, cy - 0.6, cz, 0.9, 0.1)
    crate(cx + 0.8, cy + 3.4, cz, 0.95, -0.5)
    for i, (x, y) in enumerate([(cx - 3.4, cy - 1.8), (cx + 4.2, cy + 1.8)]):
        cyl(f"barrel_{i}", (x, y, ground_h(x, y) + 0.55), 0.48, 1.1, MATS["wood"], verts=16)
        for dz in (0.25, 0.85):
            bpy.ops.mesh.primitive_torus_add(location=(x, y, ground_h(x, y) + dz),
                                             major_radius=0.49, minor_radius=0.035)
            t = bpy.context.object; t.name = f"barrel_hoop_{i}_{dz}"
            t.data.materials.append(MATS["metal"]); link(t, "props")
    # spring before bridge
    px, py = -27.5, 3.6; pz = ground_h(px, py)
    cyl("spring_base", (px, py, pz + 0.14), 0.95, 0.28, MATS["metal"], verts=24)
    pts = []
    for i in range(90):
        t = i / 89; a = t * math.pi * 7
        pts.append((px + math.cos(a) * 0.58, py + math.sin(a) * 0.58, pz + 0.28 + t * 0.75))
    tube("spring_coil", pts, 0.11, MATS["red"])
    cyl("spring_pad", (px, py, pz + 1.18), 0.92, 0.3, MATS["red"], verts=24)
    # rope bridge across gorge (-25,6)->(-13,12)
    a, b = Vector(ROUTE[4]), Vector(ROUTE[5])  # single source: route_data.json
    direction = (b - a); length = direction.length; yaw = math.atan2(direction.y, direction.x)
    side = Vector((-math.sin(yaw), math.cos(yaw), 0))
    n = DATA['bridge']['planks']
    for i in range(n):
        t = i / (n - 1); p = a.lerp(b, t); p.z -= math.sin(t * math.pi) * DATA['bridge']['sag']
        box(f"bridge_plank_{i}", tuple(p), (length / n * 0.92, 2.5, 0.18),
            MATS["wood"], rot=(0, 0, yaw), bevel=0.03)
    for sgn in (-1, 1):
        for dz, r in [(1.05, 0.07), (0.55, 0.05)]:
            pts = []
            for i in range(17):
                t = i / 16; p = a.lerp(b, t) + side * (1.22 * sgn)
                p.z += dz - math.sin(t * math.pi) * (DATA['bridge']['sag'] + 0.2)
                pts.append(tuple(p))
            tube(f"bridge_rope_{sgn}_{dz}", pts, r, MATS["rope"])
        for t in (0.0, 0.5, 1.0):
            p = a.lerp(b, t) + side * (1.22 * sgn)
            cyl(f"bridge_post_{sgn}_{t}", (p.x, p.y, p.z + 0.35), 0.13, 1.7, MATS["wood_dark"], verts=10)
    # goose nest + eggs (goose model from Hy3D placed separately)
    gx, gy = 21.5, 10.5; gz = ground_h(gx, gy)
    bpy.ops.mesh.primitive_torus_add(location=(gx, gy, gz + 0.26), major_radius=1.05, minor_radius=0.50)
    nest = bpy.context.object; nest.name = "goose_nest"; nest.scale.z = 0.62
    nest.data.materials.append(MATS["nest"]); link(nest, "props")
    for i, (dx, dy) in enumerate([(-0.35, 0.1), (0.3, -0.25), (0.05, 0.4)]):
        sphere(f"egg_{i}", (gx + dx, gy + dy, gz + 0.34), (0.30, 0.24, 0.36), MATS["egg"], seg=12, rings=8)
    # plaza: stone steps, lanterns, banners, rescue marker ring (lamb asset missing - see report)
    qx, qy, qz = ZONES["plaza"]
    for i in range(4):
        box(f"plaza_step_{i}", (qx - 6.2 + i * 0.85, qy - 2.5, qz - 0.55 + i * 0.28),
            (0.9, 4.6, 0.55), MATS["stone"], bevel=0.04)
    for i, (dx, dy) in enumerate([(-5.5, 4.6), (5.5, 4.6), (-5.5, -4.8), (5.5, -4.8)]):
        x, y = qx + dx, qy + dy; h = ground_h(x, y)
        cyl(f"plaza_lamp_post_{i}", (x, y, h + 1.1), 0.09, 2.2, MATS["wood_dark"], verts=10)
        sphere(f"plaza_lantern_{i}", (x, y, h + 2.35), (0.34, 0.34, 0.42), MATS["lantern"], seg=12, rings=8)
    bpy.ops.mesh.primitive_torus_add(location=(qx - 3.4, qy + 0.6, qz + 0.12),
                                     major_radius=1.15, minor_radius=0.09)
    ring = bpy.context.object; ring.name = "rescue_marker_ring_LAMB_ASSET_MISSING"
    ring.data.materials.append(MATS["marker"]); link(ring, "props")
    # return path lanterns + signposts
    for i, (x, y) in enumerate([(28, -13), (8, -23), (-20, -24)]):
        h = ground_h(x, y)
        cyl(f"return_lamp_{i}", (x + 2.2, y + 1.6, h + 1.0), 0.09, 2.0, MATS["wood_dark"], verts=10)
        sphere(f"return_lantern_{i}", (x + 2.2, y + 1.6, h + 2.15), (0.32, 0.32, 0.4),
               MATS["lantern"], seg=12, rings=8)

def build_far():
    # distant islands + mountains + clouds (visual only, excluded from optimized GLB option)
    far = Builder()
    for i, (x, y, s) in enumerate([(-140, 85, 30), (130, 100, 36), (160, -55, 28), (-155, -65, 32), (20, 155, 42), (-85, 140, 26)]):
        far.blob(x, y, -2, s * 1.05, s * 0.75, 6, srgb((0.42,0.64,0.52)), seg=11, rings=6, jitter=0.35)
        far.blob(x, y, 10, s * 0.62, s * 0.5, 12, srgb((0.55,0.66,0.72)), seg=10, rings=7, jitter=0.4)
        far.blob(x, y, 19, s * 0.30, s * 0.26, 6, srgb((0.94,0.97,1.0)), seg=9, rings=5, jitter=0.3)
    far.build("far_islands_merged", MATS["veg_vcol"], "far")
    for i in range(14):
        a = rng.uniform(0, 6.28); rr = rng.uniform(105, 165)
        x, y = math.cos(a) * rr, math.sin(a) * rr * 0.8
        z = rng.uniform(48, 68); s = rng.uniform(3.5, 6.5)
        for k in range(4):
            sphere(f"cloud_{i}_{k}", (x + rng.uniform(-s, s) * 0.7, y + rng.uniform(-2, 2), z + rng.uniform(-1, 1)),
                   (s * rng.uniform(0.7, 1.1), s * 0.55, s * 0.34), MATS["cloud"], "far", seg=14, rings=8)

def import_hy3d(name, path, loc, target_h, yaw=0.0):
    if not os.path.exists(path):
        print(f"HY3D_MISSING {name} {path}"); return None
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    new = [o for o in bpy.data.objects if o not in before]
    roots = [o for o in new if o.parent is None]
    # world bbox
    mn = Vector((1e9,) * 3); mx = Vector((-1e9,) * 3)
    for o in new:
        if o.type == 'MESH':
            for c in o.bound_box:
                w = o.matrix_world @ Vector(c)
                mn = Vector(map(min, mn, w)); mx = Vector(map(max, mx, w))
    h = max(mx.z - mn.z, 0.001); scale = target_h / h
    empty = bpy.data.objects.new(name, None); coll("hy3d").objects.link(empty)
    empty.location = loc; empty.rotation_euler.z = yaw; empty.scale = (scale,) * 3
    for r in roots:
        r.parent = empty
        r.matrix_parent_inverse = empty.matrix_world.inverted()
    # shift so bbox bottom-center sits at loc: adjust children via empty offset in local space
    cx, cy = (mn.x + mx.x) / 2, (mn.y + mx.y) / 2
    for r in roots:
        r.location = r.location - Vector((cx, cy, mn.z))
    print(f"HY3D_OK {name} h={h:.2f} scale={scale:.3f} objects={len(new)}")
    return empty

def import_sheep():
    path = os.environ.get("YLJ_SHEEP_GLB", os.path.join(ROOT, "creator/assets/sheep/sheep-candidate4-final.glb"))
    if not os.path.exists(path):
        print("SHEEP_MISSING"); return None
    sx, sy, sz = ZONES["start"]
    ob = import_hy3d("hero_sheep_scale_ref_NOT_IN_SCENE_GLB", path, (sx, sy, sz), 1.15, yaw=0.9)
    return ob

def setup_world_light():
    world = bpy.data.worlds.new("World"); bpy.context.scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (*srgb((0.45, 0.72, 0.95)), 1.0)
    bg.inputs[1].default_value = 0.85
    bpy.ops.object.light_add(type='SUN', location=(40, -30, 70))
    sun = bpy.context.object; sun.name = "sun"
    sun.data.energy = 4.8; sun.data.angle = 0.035
    sun.rotation_euler = (math.radians(52), math.radians(12), math.radians(38))
    link(sun, "lights")

def camera(name, loc, target, lens=42):
    bpy.ops.object.camera_add(location=loc)
    cam = bpy.context.object; cam.name = name; cam.data.lens = lens
    cam.data.clip_end = 600
    d = Vector(target) - Vector(loc)
    cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    link(cam, "cameras"); return cam

VIEWS = [
    ("01_overview_top", (0, -6, 128), (0, 0, 0), 40),
    ("02_overview_tilt", (-72, -78, 58), (2, 2, 3), 42),
    ("03_game_panorama", (-52, -42, 26), (-6, 4, 5), 46),
    ("04_start_to_crates", (-47, -27, 8), (-33, -5, 4), 46),
    ("05_crates_to_bridge", (-38, -13, 10), (-19, 9, 6), 46),
    ("06_bridge_to_sluice", (-28, 0, 13), (-2, 17, 8), 46),
    ("07_sluice_to_goose", (-9, 6, 17), (18, 10, 5), 46),
    ("08_goose_to_plaza", (8, 2, 14), (36, 7, 10), 46),
    ("09_plaza_to_return", (43, 15, 19), (18, -18, 4), 46),
    ("10_return_to_start", (2, -36, 15), (-40, -20, 3), 46),
    ("11_waterfall_close", (-13, -6, 10), (-2, 13, 6), 50),
    ("12_plaza_close", (24, -6, 17), (36, 7, 11), 50),
    ("13_bridge_close", (-30, -4, 12), (-19, 9, 6), 50),
    ("14_goose_wetland_close", (6, -4, 11), (19, 10, 5), 50),
]

def render_views(outdir, samples=6, res=(1152, 648), only=None):
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = samples; scene.cycles.use_denoising = True
    scene.cycles.device = 'CPU'
    scene.render.resolution_x, scene.render.resolution_y = res
    scene.view_settings.view_transform = 'AgX'
    try: scene.view_settings.look = 'Punchy'
    except Exception: pass
    os.makedirs(outdir, exist_ok=True)
    for name, loc, tgt, lens in [v for v in VIEWS if only is None or v[0] in only]:
        cam = camera("cam_" + name, loc, tgt, lens)
        scene.camera = cam
        scene.render.filepath = os.path.join(outdir, name + ".png")
        bpy.ops.render.render(write_still=True)
        print("RENDERED", name, flush=True)

def stats():
    tris = 0; meshes = 0
    for o in bpy.data.objects:
        if o.type == 'MESH':
            meshes += 1
            tris += sum(len(p.vertices) - 2 for p in o.data.polygons)
    return {"objects": len(bpy.data.objects), "meshes": meshes, "triangles": tris,
            "materials": len(bpy.data.materials)}

def export_glb(path, exclude_colls=("cameras", "lights")):
    bpy.ops.object.select_all(action='DESELECT')
    for o in bpy.data.objects:
        if o.type in ('CAMERA', 'LIGHT'): continue
        if any(c.name in exclude_colls for c in o.users_collection): continue
        if o.name.startswith("hero_sheep"): continue
        if o.parent and o.parent.name.startswith("hero_sheep"): continue
        o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True,
                              export_yup=True, export_apply=True, export_animations=False)
    print("EXPORTED", path, os.path.getsize(path))

def main():
    clean(); setup_mats()
    build_terrain(); build_water()
    n_trees = build_vegetation(); build_props(); build_far()
    import_hy3d("hy3d_bell_pavilion", os.path.join(ROOT, "props/bell.glb"), (38.5, 9.5, 10.0), 8.6, yaw=-0.5)
    import_hy3d("hy3d_sluice_gate", os.path.join(ROOT, "props/sluice.glb"), (-2, 21.5, 8.3), 6.4, yaw=math.pi)
    import_hy3d("hy3d_goose_a", os.path.join(ROOT, "props/goose.glb"), (15.5, 12.5, 5.0), 1.55, yaw=-0.8)
    import_hy3d("hy3d_goose_b", os.path.join(ROOT, "props/goose.glb"), (20.5, 14.5, 5.1), 1.35, yaw=0.7)
    import_hy3d("hy3d_goose_c", os.path.join(ROOT, "props/goose.glb"), (13.5, 9.0, 4.6), 1.2, yaw=2.4)
    import_sheep(); setup_world_light()
    print("STATS", json.dumps(stats()), "trees", n_trees)
    mode = sys.argv[sys.argv.index("--") + 1] if "--" in sys.argv else "build"
    if mode in ("build", "all"):
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, "scene-a8.blend"))
    if mode in ("render", "all"):
        render_views(os.path.join(ROOT, "images"))
    if mode in ("export", "all"):
        export_glb(os.path.join(ROOT, "scene-a8-high.glb"))
    if mode == "quick":
        render_views(os.path.join(ROOT, "images-quick"), samples=8, res=(960, 540))
    if mode == "quick4":
        render_views(os.path.join(ROOT, "images-quick"), samples=8, res=(960, 540),
                     only={"02_overview_tilt","03_game_panorama","07_sluice_to_goose","12_plaza_close"})

if __name__ == "__main__":
    main()
