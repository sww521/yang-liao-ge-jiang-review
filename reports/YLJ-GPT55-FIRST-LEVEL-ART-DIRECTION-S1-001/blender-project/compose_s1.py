import bpy, os, math, json, random
BASE = os.path.expanduser("~/workspace/yang-ai-composition-001/work")
OUT = os.path.expanduser("~/workspace/yang-s1-001/work")
OLD = os.path.expanduser("~/workspace/yang-ai-pipeline-001/work")
random.seed(11)
stats = {}

def clean():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def import_glb(path):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    return [o for o in bpy.data.objects if o not in before]

def tris(objs):
    t = 0
    for o in objs:
        if o.type == 'MESH':
            o.data.calc_loop_triangles(); t += len(o.data.loop_triangles)
    return t

def bbox(objs):
    import mathutils
    mn = [1e9]*3; mx = [-1e9]*3
    for o in objs:
        if o.type != 'MESH': continue
        for c in o.bound_box:
            v = o.matrix_world @ mathutils.Vector(c)
            for i in range(3):
                mn[i] = min(mn[i], v[i]); mx[i] = max(mx[i], v[i])
    return mn, mx

# optimize variants (tree1/rock1/bush1 reuse previous opt)
targets = {}
for name, target in targets.items():
    clean()
    objs = import_glb(f"{BASE}/assets/{name}.glb")
    t0 = tris(objs)
    for o in objs:
        if o.type == 'MESH':
            bpy.context.view_layer.objects.active = o
            ratio = min(1.0, target / max(t0, 1))
            if ratio < 1:
                m = o.modifiers.new("dec", "DECIMATE"); m.ratio = ratio
                bpy.ops.object.modifier_apply(modifier=m.name)
    t1 = tris(objs)
    mn, mx = bbox(objs); h = mx[2] - mn[2] or 1
    for o in objs:
        if o.parent is None:
            o.location.x -= (mn[0]+mx[0])/2; o.location.y -= (mn[1]+mx[1])/2; o.location.z -= mn[2]
            o.scale = [s/h for s in o.scale]
    bpy.ops.export_scene.gltf(filepath=f"{BASE}/assets/{name}_opt.glb", export_format='GLB')
    stats[name] = {"tris_raw": t0, "tris_opt": t1,
                   "glb_raw_bytes": os.path.getsize(f"{BASE}/assets/{name}.glb"),
                   "glb_opt_bytes": os.path.getsize(f"{BASE}/assets/{name}_opt.glb")}
    print("ASSET", name, stats[name], flush=True)

# ---- terrain height function + path curve ----
def path_x(y):
    return 3.2 * math.sin(y * 0.11) + 1.2 * math.sin(y * 0.23)

def height(x, y):
    h = 1.1*math.sin(x*0.09+1.3)*math.cos(y*0.07) + 0.7*math.sin(y*0.13) + 0.45*math.cos(x*0.16)
    h += max(0.0, (abs(x)-16)) * 0.10          # rise at sides
    h += max(0.0, (y-14)) * 0.10               # rise to far hills
    d = abs(x - path_x(y))
    blend = min(1.0, d / 5.0)                   # flatten near path
    return h * (0.25 + 0.75*blend)

clean()
scene = bpy.context.scene
# terrain plane 96x76
bpy.ops.mesh.primitive_grid_add(x_subdivisions=110, y_subdivisions=88, size=1, location=(0, 2, 0))
terr = bpy.context.object; terr.name = "Terrain"; terr.scale = (52, 44, 1)
bpy.ops.object.transform_apply(scale=True)
for v in terr.data.vertices:
    v.co.z = height(v.co.x, v.co.y)
# vertex colors: grass layers + dirt patches
if not terr.data.vertex_colors:
    terr.data.vertex_colors.new(name="Col")
vc = terr.data.vertex_colors.active
for poly in terr.data.polygons:
    for li in poly.loop_indices:
        v = terr.data.vertices[terr.data.loops[li].vertex_index].co
        n = 0.5 + 0.5*math.sin(v.x*0.55 + math.sin(v.y*0.4)*2.0) * math.cos(v.y*0.5)
        n2 = 0.5 + 0.5*math.sin(v.x*0.13 - v.y*0.17)
        r = 0.22 + 0.13*n + 0.04*n2
        g = 0.52 + 0.18*n
        b = 0.18 + 0.07*n2
        if n2 > 0.985:  # bare dirt patch
            r, g, b = 0.55, 0.52, 0.32
        d = abs(v.x - path_x(v.y))
        if d < 2.6:    # path shoulder blend
            f = max(0.0, 1.0 - d/2.6)
            r = r*(1-f) + 0.78*f; g = g*(1-f) + 0.64*f; b = b*(1-f) + 0.42*f
        vc.data[li].color = (r, g, b, 1)
tmat = bpy.data.materials.new("GrassLayers"); tmat.use_nodes = True
tb = tmat.node_tree.nodes["Principled BSDF"]; tb.inputs["Roughness"].default_value = 1
vcol = tmat.node_tree.nodes.new("ShaderNodeVertexColor")
tmat.node_tree.links.new(vcol.outputs["Color"], tb.inputs["Base Color"])
terr.data.materials.append(tmat)
bpy.context.view_layer.objects.active = terr
bpy.ops.object.shade_smooth()

# road ribbon along curve
verts, faces, cols = [], [], []
N = 60
for i in range(N+1):
    y = -26 + 58 * i / N
    cx = path_x(y)
    dx = (path_x(y+0.5) - path_x(y-0.5))
    norm = math.hypot(1, dx)
    px, py = 1/norm, -dx/norm
    w = 1.25 + 0.28*math.sin(i*0.35)
    for s, fade in [(-1.35, 0.0), (-1.0, 1.0), (0.0, 1.0), (1.0, 1.0), (1.35, 0.0)]:
        x = cx + px*w*s; yy = y + py*w*s
        verts.append((x, yy, height(x, yy) + 0.045))
        cols.append(fade)
    if i < N:
        b0 = i*5
        for k in range(4):
            faces.append((b0+k, b0+k+1, b0+k+6, b0+k+5))
rmesh = bpy.data.meshes.new("RoadMesh")
rmesh.from_pydata(verts, [], faces); rmesh.update()
road = bpy.data.objects.new("Road", rmesh)
scene.collection.objects.link(road)
rmesh.vertex_colors.new(name="Col")
rvc = rmesh.vertex_colors.active
for poly in rmesh.polygons:
    for li in poly.loop_indices:
        f = cols[rmesh.loops[li].vertex_index]
        rvc.data[li].color = (0.84, 0.70, 0.47, f)
rmat = bpy.data.materials.new("DirtRoad"); rmat.use_nodes = True
rmat.blend_method = 'BLEND'
rb = rmat.node_tree.nodes["Principled BSDF"]; rb.inputs["Roughness"].default_value = 1
rvcn = rmat.node_tree.nodes.new("ShaderNodeVertexColor")
rmat.node_tree.links.new(rvcn.outputs["Color"], rb.inputs["Base Color"])
rmat.node_tree.links.new(rvcn.outputs["Alpha"], rb.inputs["Alpha"])
road.data.materials.append(rmat)

def place(path, x, y, scale, rot):
    objs = import_glb(path)
    z = height(x, y)
    for o in objs:
        if o.parent is None:
            o.location = (x, y, z - 0.06)
            o.scale = [s*scale for s in o.scale]
            o.rotation_euler[2] = rot
    return objs

T1 = f"{OLD}/assets/tree_opt.glb"; R1 = f"{OLD}/assets/rock_opt.glb"; B1 = f"{OLD}/assets/bush_opt.glb"
# groves: left sparse forest, right cluster, far row; keep path clear
layout = [
    (T1, -9, -6, 6.2), (f"{BASE}/assets/tree2_opt.glb", -13, 0, 7.5),
    (f"{BASE}/assets/tree3_opt.glb", -7.5, 3, 4.6), (T1, -12, 9, 6.8),
    (f"{BASE}/assets/tree2_opt.glb", 10, -8, 8.0), (T1, 12.5, 1, 6.0),
    (f"{BASE}/assets/tree3_opt.glb", 8, 6, 4.8), (f"{BASE}/assets/tree2_opt.glb", 14, 11, 7.2),
    (T1, -6, 16, 7.0), (f"{BASE}/assets/tree2_opt.glb", 5, 18, 8.2),
    (f"{BASE}/assets/tree3_opt.glb", -16, 15, 5.2), (T1, 17, 18, 6.4),
]
for i, (p, x, y, s) in enumerate(layout):
    place(p, x, y, s, i * 1.37)
rocks = [(R1, -5.5, -9, 3.2), (f"{BASE}/assets/rock2_opt.glb", 6, -4, 2.2),
         (f"{BASE}/assets/rock3_opt.glb", -8, 7, 2.6), (f"{BASE}/assets/rock2_opt.glb", 9.5, 9, 1.8),
         (R1, 15, -3, 2.8), (f"{BASE}/assets/rock3_opt.glb", -15, -2, 3.0)]
for i, (p, x, y, s) in enumerate(rocks):
    place(p, x, y, s, i * 2.1)
bushes = [(B1, -4.5, -3, 2.0), (f"{BASE}/assets/bush2_opt.glb", 5, 1, 1.9),
          (f"{BASE}/assets/bush3_opt.glb", -6.5, 11, 1.8), (B1, 7.5, 13, 2.2),
          (f"{BASE}/assets/bush2_opt.glb", -11, -11, 2.1), (f"{BASE}/assets/bush3_opt.glb", 11, -12, 1.7),
          (B1, 3.8, -13, 1.8), (f"{BASE}/assets/bush2_opt.glb", -3.5, 19, 2.0)]
for i, (p, x, y, s) in enumerate(bushes):
    place(p, x, y, s, i * 1.73)

# grass tufts + flowers (small instanced cones/spheres, technical detail layer)
gmat = bpy.data.materials.new("Tuft"); gmat.use_nodes = True
gmat.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.20, 0.52, 0.20, 1)
fcols = [(1, 0.55, 0.65, 1), (1, 0.85, 0.35, 1), (1, 1, 1, 1), (0.75, 0.6, 1, 1)]
fmats = []
for c in fcols:
    m = bpy.data.materials.new("Flower"); m.use_nodes = True
    m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = c
    fmats.append(m)
# GPT55 fix: grouped tufts, 3 height tiers, tilt+color variation, dense near road/rocks
tuft_mats=[]
for c in [(0.20,0.52,0.20,1),(0.16,0.45,0.22,1),(0.32,0.60,0.22,1)]:
    m=bpy.data.materials.new("TuftV"); m.use_nodes=True
    m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value=c
    tuft_mats.append(m)
def tuft(x,y,h):
    z=height(x,y)
    bpy.ops.mesh.primitive_cone_add(vertices=7, radius1=0.13, radius2=0.035, depth=h,
                                    location=(x,y,z+h/2-0.03))
    o=bpy.context.object; o.data.materials.append(random.choice(tuft_mats))
    o.rotation_euler=(random.uniform(-0.22,0.22),random.uniform(-0.22,0.22),random.uniform(0,3))
    o.scale.x=o.scale.y=random.uniform(0.8,1.3)
groups=0
while groups<130:
    if groups<70:  # near road edge
        y=random.uniform(-20,26); x=path_x(y)+random.choice([-1,1])*random.uniform(2.0,3.6)
    elif groups<100:  # near rocks/bushes
        bx,by=random.choice([(-5.5,-9),(6,-4),(-8,7),(9.5,9),(-4.5,-3),(5,1)])
        x=bx+random.uniform(-1.6,1.6); y=by+random.uniform(-1.6,1.6)
    else:
        x=random.uniform(-20,20); y=random.uniform(-18,24)
    if abs(x-path_x(y))<1.9: continue
    for k in range(random.randint(3,8)):
        tuft(x+random.uniform(-0.55,0.55), y+random.uniform(-0.55,0.55),
             random.choice([0.22,0.34,0.48])*random.uniform(0.8,1.25))
    if groups%2==0:
        z=height(x,y)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.12, location=(x+0.3,y+0.2,z+0.4))
        bpy.context.object.data.materials.append(random.choice(fmats))
    groups+=1
# root fusion discs under trees/rocks/bushes
fmat=bpy.data.materials.new("RootFusion"); fmat.use_nodes=True
fb=fmat.node_tree.nodes["Principled BSDF"]
fb.inputs["Base Color"].default_value=(0.24,0.50,0.20,1); fb.inputs["Roughness"].default_value=1
for (x,y,r) in [(-9,-6,2.2),(-13,0,2.4),(-7.5,3,1.8),(10,-8,2.6),(12.5,1,2.2),(8,6,1.9),
                (-5.5,-9,1.7),(6,-4,1.3),(-8,7,1.5),(9.5,9,1.2),(-4.5,-3,1.2),(5,1,1.2)]:
    bpy.ops.mesh.primitive_circle_add(vertices=20, radius=r, fill_type='NGON',
                                      location=(x,y,height(x,y)+0.03))
    bpy.context.object.data.materials.append(fmat)
# foreground framing flowers
for (x,y) in [(-7,-19),(7.5,-18),(-9,-16),(9,-15)]:
    z=height(x,y)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.42, location=(x,y,z+0.8))
    bpy.context.object.data.materials.append(random.choice(fmats))
    tuft(x+0.5,y,0.7); tuft(x-0.5,y+0.3,0.6)


# S1 props: crate, spring (AI generated) + frozen sheep V10 read-only
def place_prop(path,x,y,scale,rot,target=12000):
    objs=import_glb(path)
    t0=tris(objs)
    for o in objs:
        if o.type=='MESH' and t0>target:
            bpy.context.view_layer.objects.active=o
            m=o.modifiers.new("dec","DECIMATE"); m.ratio=target/t0
            bpy.ops.object.modifier_apply(modifier=m.name)
    mn,mx=bbox(objs); h=mx[2]-mn[2] or 1
    for o in objs:
        if o.parent is None:
            o.location=(x-(mn[0]+mx[0])/2*scale/h, y-(mn[1]+mx[1])/2*scale/h, height(x,y)-mn[2]*scale/h)
            o.scale=[s*scale/h for s in o.scale]; o.rotation_euler[2]=rot
    print("PROP",path,tris(objs),flush=True)
place_prop(os.path.expanduser("~/workspace/yang-s1-001/work/assets/crate.glb"),-3.4,-10,1.5,0.4)
place_prop(os.path.expanduser("~/workspace/yang-s1-001/work/assets/crate.glb"),-2.2,-11.5,1.2,1.1)
place_prop(os.path.expanduser("~/workspace/yang-s1-001/work/assets/spring.glb"),4.2,-9,1.3,-0.3)
# sheep V10 frozen, read-only import, no modification of model/material
sheep=import_glb(os.path.expanduser("~/workspace/yang-v10-action-final-001/frozen-v10/sheep_hunyuan_v10_game.glb"))
mn,mx=bbox(sheep); h=mx[2]-mn[2] or 1; target_h=1.6
sx,sy=0.6,-12.5
for o in sheep:
    if o.parent is None:
        o.location=(sx-(mn[0]+mx[0])/2*target_h/h, sy-(mn[1]+mx[1])/2*target_h/h, height(sx,sy)-mn[2]*target_h/h)
        o.scale=[s*target_h/h for s in o.scale]; o.rotation_euler[2]=2.6
print("SHEEP tris",tris(sheep),"h",h,flush=True)

# far mountains layered + clouds
for (x, y, s, col) in [(4, 40, 19, (0.37, 0.68, 0.64, 1)), (-18, 48, 13, (0.45, 0.65, 0.72, 1)), (26, 46, 12, (0.48, 0.67, 0.74, 1)), (-34, 52, 17, (0.42, 0.58, 0.72, 1)), (-8, 60, 21, (0.50, 0.65, 0.78, 1)),
                       (20, 55, 18, (0.45, 0.61, 0.75, 1)), (44, 48, 14, (0.55, 0.68, 0.80, 1)),
                       (-52, 42, 13, (0.55, 0.68, 0.80, 1))]:
    m = bpy.data.materials.new("Mountain"); m.use_nodes = True
    m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = col
    bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=s, radius2=s*0.12, depth=s*0.95,
                                    location=(x, y, s*0.30))
    bpy.context.object.data.materials.append(m)
cmat = bpy.data.materials.new("Cloud"); cmat.use_nodes = True
cb = cmat.node_tree.nodes["Principled BSDF"]
cb.inputs["Base Color"].default_value = (1, 1, 1, 1); cb.inputs["Roughness"].default_value = 1
for (x, y, z, s) in [(-4, 34, 6, 4.5), (12, 36, 7, 5), (4, 38, 13, 5.5), (-20, 38, 19, 5), (8, 44, 22, 6.5), (28, 34, 17, 4), (-38, 30, 16, 3.6)]:
    for dx, ds in [(0, 1), (s*0.75, 0.72), (-s*0.75, 0.78), (s*0.3, 0.6)]:
        bpy.ops.mesh.primitive_uv_sphere_add(radius=s*ds, location=(x+dx, y, z))
        o = bpy.context.object; o.scale.z = 0.42; o.data.materials.append(cmat)

world = bpy.data.worlds.new("Sky"); scene.world = world; world.use_nodes = True
bg = world.node_tree.nodes["Background"]
bg.inputs["Color"].default_value = (0.52, 0.76, 0.95, 1); bg.inputs["Strength"].default_value = 0.95
bpy.ops.object.light_add(type='SUN', location=(14, -10, 22))
sun = bpy.context.object; sun.data.energy = 3.0; sun.data.color = (1, 0.95, 0.86)
sun.rotation_euler = (math.radians(50), 0, math.radians(32))
bpy.ops.object.camera_add(location=(0, -30, 19))
cam = bpy.context.object; cam.rotation_euler = (math.radians(57), 0, 0); cam.data.lens = 40
scene.camera = cam
scene.render.engine = 'CYCLES'; scene.cycles.samples = 16; scene.cycles.device = 'CPU'
scene.render.resolution_x = 1280; scene.render.resolution_y = 720
scene.view_settings.view_transform = 'Standard'
os.makedirs(f"{OUT}/renders", exist_ok=True)
shots = [("s1_main", (0, -27, 11), (67, 0, 0)),
         ("s1_side", (-20, -16, 9), (64, 0, -36)),
         ("props_close", (3.5, -17, 3.6), (70, 0, 10)),
         ("grass_close", (-6, -14, 3.4), (68, 0, -12)),
         ("far", (0, -36, 16), (64, 0, 0))]
for name, loc, rot in shots:
    cam.location = loc
    cam.rotation_euler = tuple(math.radians(a) for a in rot)
    scene.render.filepath = f"{OUT}/renders/{name}.png"
    bpy.ops.render.render(write_still=True)
    print("SHOT", name, flush=True)
bpy.ops.wm.save_as_mainfile(filepath=f"{OUT}/composition_scene_v2.blend")
for o in list(bpy.data.objects):
    if o.type in ('CAMERA', 'LIGHT'):
        bpy.data.objects.remove(o, do_unlink=True)
bpy.ops.export_scene.gltf(filepath=f"{OUT}/composition-scene-v2.glb", export_format='GLB')
stats["scene"] = {"objects": len(bpy.data.objects), "tris_total": tris(list(bpy.data.objects)),
                  "glb_bytes": os.path.getsize(f"{OUT}/composition-scene-v2.glb")}
json.dump(stats, open(f"{OUT}/stats_v2.json", "w"), indent=1)
print("SCENE", stats["scene"], flush=True)
