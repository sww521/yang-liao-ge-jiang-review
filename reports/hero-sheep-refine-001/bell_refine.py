import bpy, math, json, os, hashlib, sys
import numpy as np
from mathutils import Vector, Matrix

# YLJ-HERO-SHEEP-REFINE-001 copper bell refinement.
# Baseline: sheep-refine-v20.blend (HEAD 79da1b32). Only Bell/BellRing/
# BellClapper/ChestPatch are replaced; geometry_0 and FurV20 untouched.
# Usage: blender -b --python bell_refine.py -- <mode> <pct>
#   mode: iterate | final | runtime
#   pct: 70 | 65 | 60  (nominal档位 vs v19 100% base w0.36 h0.31)
ARGS = sys.argv[sys.argv.index('--')+1:]
MODE = ARGS[0]; PCT = int(ARGS[1]); S = PCT/100.0
SRC = '/home/hatch/workspace/kaggle-game/triposg/out'
OUT = '/home/hatch/workspace/yang-bell-refine-001/out'
os.makedirs(OUT, exist_ok=True)

BASE_W, BASE_H, BASE_D = 0.36, 0.31, 0.3312
# coordinated shape factors (not uniform scale): narrower + shallower + slightly shorter
W = BASE_W * S * 0.94
H = BASE_H * S * 0.96
D = BASE_D * S * 0.90
R = W/2.0
TOP_Z = -0.375                      # bell crown tucked under chin fur
CENTER_Y = -0.705 + (0.70-S)*0.40   # smaller bell sits closer to chest
TILT = math.radians(-7.0)           # mouth tips slightly forward

if MODE == 'runtime':
    bpy.ops.wm.open_mainfile(filepath=f'{SRC}/sheep-runtime-v20.blend')
else:
    bpy.ops.wm.open_mainfile(filepath=f'{SRC}/sheep-refine-v20.blend')
for im in bpy.data.images:
    try: im.reload()
    except Exception: pass

def obj_hash(name):
    o = bpy.data.objects[name]; m = o.data
    co = np.empty(len(m.vertices)*3); m.vertices.foreach_get('co', co)
    return hashlib.sha256(co.tobytes()).hexdigest(), len(m.vertices)
body_hash0, body_v = obj_hash('geometry_0')
fur_hash0, fur_v = obj_hash('FurV20')

for name in ('Bell', 'BellRing', 'BellClapper', 'ChestPatch'):
    o = bpy.data.objects.get(name)
    if o: bpy.data.objects.remove(o, do_unlink=True)

# ---------- materials ----------
def principled(name, base, metallic, roughness, sheen=0.0):
    mat = bpy.data.materials.new(name); mat.use_nodes = True
    b = mat.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*base, 1)
    b.inputs['Metallic'].default_value = metallic
    b.inputs['Roughness'].default_value = roughness
    if sheen and 'Sheen Weight' in b.inputs:
        b.inputs['Sheen Weight'].default_value = sheen
    return mat

# warm copper: lower metallic than v20 gold (0.75->0.62) so edges do not go black
copper = principled('BellCopper', (0.50, 0.16, 0.045), 0.85, 0.30)
copper_dark = principled('BellCopperDark', (0.32, 0.10, 0.03), 0.80, 0.38)
leather = principled('BellStrapLeather', (0.12, 0.05, 0.02), 0.0, 0.72)

# chest fur material driven by vertex colours (exports to GLB)
chest_mat = bpy.data.materials.new('ChestFur'); chest_mat.use_nodes = True
nt = chest_mat.node_tree; bsdf = nt.nodes['Principled BSDF']
vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Color'
nt.links.new(vc.outputs['Color'], bsdf.inputs['Base Color'])
bsdf.inputs['Roughness'].default_value = 0.96
if 'Sheen Weight' in bsdf.inputs: bsdf.inputs['Sheen Weight'].default_value = 0.8

def finish_mesh(name, verts, faces, mat, smooth=True, colors=None):
    mesh = bpy.data.meshes.new(name+'Mesh')
    mesh.from_pydata(verts, [], faces); mesh.update()
    if colors is not None:
        ca = mesh.color_attributes.new(name='Color', type='FLOAT_COLOR', domain='POINT')
        arr = np.ones((len(verts), 4), dtype=np.float32)
        arr[:, :3] = np.array(colors, dtype=np.float32)
        ca.data.foreach_set('color', arr.ravel())
    if mat: mesh.materials.append(mat)
    if smooth:
        for p in mesh.polygons: p.use_smooth = True
    o = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(o)
    return o

def xform(verts, loc, rot_x=0.0):
    c, s = math.cos(rot_x), math.sin(rot_x)
    out = []
    for x, y, z in verts:
        out.append((x+loc[0], y*c-z*s+loc[1], y*s+z*c+loc[2]))
    return out

# ---------- bell body: rounded dome lathe, rolled lip, inner wall ----------
# (radius/R, z/H from crown) gentle dome, decorative groove, small lip flare
prof = [(0.03,0.000),(0.34,-0.020),(0.58,-0.075),(0.76,-0.160),(0.88,-0.270),
        (0.955,-0.390),(0.995,-0.500),(1.000,-0.590),(0.975,-0.680),
        (0.945,-0.745),  # groove
        (0.960,-0.800),(0.945,-0.880),(0.905,-0.950),
        (0.860,-1.000),                                                # rolled lip outer
        (0.760,-0.990),(0.700,-0.925),(0.665,-0.840),(0.650,-0.750)]  # inner wall
SEG = 64
bv, bf = [], []
depth_ratio = (D/2.0)/R
for r, z in prof:
    for k in range(SEG):
        a = 2*math.pi*k/SEG
        bv.append((r*R*math.cos(a), r*R*depth_ratio*math.sin(a), z*H))
for i in range(len(prof)-1):
    for k in range(SEG):
        k2 = (k+1) % SEG
        bf.append((i*SEG+k, (i+1)*SEG+k, (i+1)*SEG+k2, i*SEG+k2))
bell_center = (0.0, CENTER_Y, TOP_Z)
bv = xform(bv, bell_center, TILT)
bell = finish_mesh('Bell', bv, bf, copper)

# crown knob where ring attaches
def sphere(name, loc, scale, mat, seg=20, rings=14, rot_x=0.0, colors=None):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=seg, ring_count=rings, location=(0,0,0))
    o = bpy.context.active_object; o.name = name
    verts = [tuple(v.co) for v in o.data.vertices]
    faces = [tuple(p.vertices) for p in o.data.polygons]
    bpy.data.objects.remove(o, do_unlink=True)
    verts = [(x*scale[0], y*scale[1], z*scale[2]) for x, y, z in verts]
    verts = xform(verts, loc, rot_x)
    return finish_mesh(name, verts, faces, mat, colors=colors), verts

knob_r = 0.020*(S/0.65)
sphere('BellCrown', (0, CENTER_Y+0.004, TOP_Z+0.006), (knob_r, knob_r*0.9, knob_r*0.8), copper_dark)

# ---------- hanging ring: vertical loop (front-readable), smaller ----------
ring_major = 0.034*(S/0.65); ring_minor = 0.0085*(S/0.65)
bpy.ops.mesh.primitive_torus_add(major_radius=ring_major, minor_radius=ring_minor,
                                 major_segments=32, minor_segments=12, location=(0,0,0))
o = bpy.context.active_object
rv = [tuple(v.co) for v in o.data.vertices]
rf = [tuple(p.vertices) for p in o.data.polygons]
bpy.data.objects.remove(o, do_unlink=True)
# torus default lies in XY; rotate to XZ plane (vertical, facing camera)
rv = [(x, z, y) for x, y, z in rv]
ring_loc = (0, CENTER_Y-0.005, TOP_Z+0.010+ring_major*0.90)
rv = xform(rv, ring_loc, TILT)
finish_mesh('BellRing', rv, rf, copper_dark)

# ---------- short leather strap stub from ring up into chin fur ----------
strap_w = 0.068*(S/0.65); strap_t = 0.014; strap_l = 0.13
sv = [(-strap_w/2,-strap_t/2,-strap_l/2),(strap_w/2,-strap_t/2,-strap_l/2),
      (strap_w/2,strap_t/2,-strap_l/2),(-strap_w/2,strap_t/2,-strap_l/2),
      (-strap_w/2,-strap_t/2,strap_l/2),(strap_w/2,-strap_t/2,strap_l/2),
      (strap_w/2,strap_t/2,strap_l/2),(-strap_w/2,strap_t/2,strap_l/2)]
sf = [(0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)]
strap_loc = (0, CENTER_Y+0.005, TOP_Z+0.090)
sv = xform(sv, strap_loc, math.radians(20.0))
finish_mesh('BellStrap', sv, sf, leather, smooth=False)

# ---------- clapper peeking below mouth ----------
clap_r = 0.021*(S/0.65)
mouth_z = TOP_Z - H*math.cos(TILT)
sphere('BellClapper', (0, CENTER_Y-0.012, mouth_z+0.004),
       (clap_r, clap_r, clap_r*1.15), copper_dark)

# ---------- chest fur mound (replaces v20 white disc patch) ----------
# smaller, tucked back, warm cream with vertex-colour fur variation
rng = np.random.default_rng(11)
bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=40, ring_count=28, location=(0,0,0))
o = bpy.context.active_object
pv = [tuple(v.co) for v in o.data.vertices]
pf = [tuple(p.vertices) for p in o.data.polygons]
bpy.data.objects.remove(o, do_unlink=True)
patch_scale = (0.280, 0.150, 0.250); patch_loc = (0, -0.530, -0.460)
pverts, pcolors = [], []
for x, y, z in pv:
    # gentle lumpy displacement so edge reads as fur, not a smooth disc
    lump = 1.0 + 0.065*math.sin(9*x+4*z) * math.cos(8*z-3*y) + 0.045*math.sin(15*y+7*x) + 0.03*math.sin(23*x-11*z)
    pverts.append((x*patch_scale[0]*lump+patch_loc[0],
                   y*patch_scale[1]*lump+patch_loc[1],
                   z*patch_scale[2]*lump+patch_loc[2]))
    shade = 0.86 + 0.16*(0.5+0.5*math.sin(11*x+6*z)) + 0.06*math.sin(27*y+13*x) - 0.10*max(0.0, -z)*0.5
    base = np.array([0.72, 0.60, 0.44]) * shade
    pcolors.append(tuple(np.clip(base, 0, 1)))
finish_mesh('ChestPatch', pverts, pf, chest_mat, colors=pcolors)

# ---------- verify frozen body/fur ----------
body_hash1, _ = obj_hash('geometry_0'); fur_hash1, _ = obj_hash('FurV20')
assert body_hash0 == body_hash1 and fur_hash0 == fur_hash1, 'FROZEN BODY/FUR CHANGED'
print('FROZEN-OK body', body_hash0[:16], 'fur', fur_hash0[:16])

new_names = ['Bell','BellCrown','BellRing','BellStrap','BellClapper','ChestPatch']
stats = {'pct': PCT, 'nominal_scale': S, 'bell_W': round(W,4), 'bell_H': round(H,4),
         'bell_D': round(D,4), 'center_y': round(CENTER_Y,4), 'top_z': TOP_Z,
         'mouth_z': round(mouth_z,4), 'tilt_deg': -7.0,
         'ring_major': round(ring_major,4), 'ring_minor': round(ring_minor,4),
         'strap_w': round(strap_w,4), 'clapper_r': round(clap_r,4),
         'patch_scale': patch_scale, 'patch_loc': patch_loc,
         'body_hash': body_hash0, 'fur_hash': fur_hash0, 'objects': {}}
for name in ['geometry_0','FurV20']+new_names:
    oo = bpy.data.objects[name]; m = oo.data; m.calc_loop_triangles()
    co = np.empty(len(m.vertices)*3); m.vertices.foreach_get('co', co); co = co.reshape(-1,3)
    stats['objects'][name] = {'verts': len(m.vertices), 'tris': len(m.loop_triangles),
        'dims': [round(float(x),4) for x in (co.max(0)-co.min(0))]}
stats['total_tris'] = sum(v['tris'] for v in stats['objects'].values())
print('BELLSTATS', json.dumps(stats))

# ---------- runtime rigging: bell follows chest/neck, not front legs ----------
if MODE == 'runtime':
    arm = bpy.data.objects['SheepRig']
    weights = {'Bell': [('chest',0.65),('neck',0.35)],
               'BellCrown': [('chest',0.65),('neck',0.35)],
               'BellRing': [('chest',0.5),('neck',0.5)],
               'BellStrap': [('neck',1.0)],
               'BellClapper': [('chest',0.65),('neck',0.35)],
               'ChestPatch': [('chest',1.0)]}
    bone_names = [b.name for b in arm.data.bones]
    for name in new_names:
        oo = bpy.data.objects[name]
        for bn in bone_names: oo.vertex_groups.new(name=bn)
        for bn, w in weights[name]:
            oo.vertex_groups[bn].add(list(range(len(oo.data.vertices))), w, 'REPLACE')
        mod = oo.modifiers.new('Armature', 'ARMATURE'); mod.object = arm
        oo.parent = arm
    bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/sheep-runtime-bell{PCT}.blend')
    bpy.ops.export_scene.gltf(filepath=f'{OUT}/sheep-runtime-bell{PCT}.glb',
        export_format='GLB', export_animations=True, export_apply=False,
        export_image_format='JPEG')
    stats['runtime_glb_bytes'] = os.path.getsize(f'{OUT}/sheep-runtime-bell{PCT}.glb')
    stats['bones'] = len(arm.data.bones)
    json.dump(stats, open(f'{OUT}/stats-bell{PCT}-runtime.json','w'), indent=2)
    print('RUNTIME-DONE', PCT, stats['runtime_glb_bytes'], 'total_tris', stats['total_tris'])

# ---------- render setup (identical for all candidates = v20 conditions) ----------
scene = bpy.context.scene
world = bpy.data.worlds.new('W'); scene.world = world; world.use_nodes = True
world.node_tree.nodes['Background'].inputs[0].default_value = (0.80, 0.90, 0.97, 1)
scene.render.film_transparent = False
# remove any pre-existing lights/cameras from source file for identical setup
for oo in list(bpy.data.objects):
    if oo.type in ('LIGHT','CAMERA'): bpy.data.objects.remove(oo, do_unlink=True)
sd = bpy.data.lights.new('sun','SUN'); sd.energy = 3.0
sun = bpy.data.objects.new('sun', sd); scene.collection.objects.link(sun)
sun.rotation_euler = (math.radians(50), 0, math.radians(30))
cd = bpy.data.cameras.new('cam'); cam = bpy.data.objects.new('cam', cd)
scene.collection.objects.link(cam); scene.camera = cam
scene.render.engine = 'CYCLES'; scene.cycles.device = 'CPU'
# keep colour management identical across candidates

def render(name, cam_loc, target, res=720, samples=64):
    cam.location = cam_loc
    cam.rotation_euler = (Vector(target)-Vector(cam_loc)).to_track_quat('-Z','Y').to_euler()
    scene.cycles.samples = samples
    scene.render.resolution_x = res; scene.render.resolution_y = res
    scene.render.filepath = f'{OUT}/{name}.png'
    bpy.ops.render.render(write_still=True)
    print('rendered', name)

bell_target = (0, CENTER_Y, TOP_Z-H*0.45)
if MODE == 'iterate':
    render(f'iter{PCT}-front', (0,-4,0.15), (0,0,0), res=560, samples=32)
    render(f'iter{PCT}-bellfront', (0,-2.1,-0.28), bell_target, res=560, samples=32)
    render(f'iter{PCT}-bellside', (1.9,-0.55,-0.30), bell_target, res=560, samples=32)
elif MODE == 'final':
    bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/sheep-refine-bell{PCT}.blend')
    bpy.ops.export_scene.gltf(filepath=f'{OUT}/sheep-source-bell{PCT}.glb',
        export_format='GLB', export_image_format='JPEG')
    stats['source_glb_bytes'] = os.path.getsize(f'{OUT}/sheep-source-bell{PCT}.glb')
    stats['blend_bytes'] = os.path.getsize(f'{OUT}/sheep-refine-bell{PCT}.blend')
    json.dump(stats, open(f'{OUT}/stats-bell{PCT}.json','w'), indent=2)
    render(f'bell{PCT}-front', (0,-4,0.15), (0,0,0))
    render(f'bell{PCT}-oblique', (2.6,-2.88,1.68), (0,0,0))
    render(f'bell{PCT}-bellfront', (0,-2.1,-0.28), bell_target)
    render(f'bell{PCT}-bellside', (1.8,-1.0,-0.32), bell_target)
    render(f'bell{PCT}-bellbottom', (0.55,-1.55,-1.35), bell_target)
    render(f'bell{PCT}-connection', (0.85,-1.65,-0.05), (0,CENTER_Y,TOP_Z+0.02))
print('DONE', MODE, PCT)
