import bpy, math, json, os, hashlib, sys
import numpy as np
from mathutils import Vector
# BELL-CAVITY-ABSOLUTE-CLOSE-001 baseline 2b95e105
# ONLY reshape internal filler component (ChestPatch verts 0..1081).
# Continuous chest volume (1082..4755), throat bridge (4756..6437) and
# 48 tufts (6438..8453) stay bit-identical; asserted by hash below.
# Filler keeps same topology, keep-component vertex colours unchanged, filler fur mottling, same ChestFur material.
ARGS = sys.argv[sys.argv.index('--')+1:]
MODE = ARGS[0]; PCT = int(ARGS[1]); S = PCT/100.0
SRC = '/home/hatch/workspace/yang-bell-ultimate-close/out'
OUT = '/home/hatch/workspace/yang-bell-cavity-close/out'
os.makedirs(OUT, exist_ok=True)
CENTER_Y = -0.705 + (0.70-S)*0.40

def obj_hash(name):
    m = bpy.data.objects[name].data
    co = np.empty(len(m.vertices)*3); m.vertices.foreach_get('co', co)
    return hashlib.sha256(co.tobytes()).hexdigest(), len(m.vertices)

def range_hash(mesh, a, b):
    co = np.empty((b-a)*3)
    for i, v in enumerate(mesh.vertices[a:b]):
        co[i*3:i*3+3] = v.co
    return hashlib.sha256(co.tobytes()).hexdigest()

def fbm(x, y, z):
    return (0.55*math.sin(6.1*x+3.7*z+1.3)*math.cos(5.3*z-2.9*y)
            + 0.30*math.sin(11.7*z+6.3*x)*math.cos(9.1*x+4.7*y+2.0)
            + 0.15*math.sin(21.0*x-13.0*z+5.0*y))

if MODE == 'runtime':
    # Start from ultimate runtime blend (rig/animations/other objects untouched),
    # swap in the cavity-fixed ChestPatch mesh from the refine output, then
    # decimate + chest-weight exactly like the previous round.
    bpy.ops.wm.open_mainfile(filepath=f'{SRC}/sheep-runtime-bell{PCT}.blend')
    frozen = {n: obj_hash(n) for n in ('geometry_0','FurV20','Bell','BellCrown','BellRing','BellStrap','BellClapper')}
    # capture rig + animation evidence before touching anything
    arm = bpy.data.objects['SheepRig']
    rig_before = [(b.name, b.parent.name if b.parent else '', tuple(b.head_local), tuple(b.tail_local)) for b in arm.data.bones]
    act_before = {}
    for a in bpy.data.actions:
        act_before[a.name] = [(fc.data_path, fc.array_index, len(fc.keyframe_points),
                               tuple(round(k.co[0],4) for k in fc.keyframe_points),
                               tuple(round(k.co[1],6) for k in fc.keyframe_points)) for fc in a.fcurves]
    with bpy.data.libraries.load(f'{OUT}/sheep-refine-bell{PCT}.blend') as (data_from, data_to):
        data_to.objects = ['ChestPatch']
    new_patch = data_to.objects[0]
    old = bpy.data.objects.get('ChestPatch')
    if old: bpy.data.objects.remove(old, do_unlink=True)
    new_patch.name = 'ChestPatch'; new_patch.data.name = 'ChestPatch'
    bpy.context.scene.collection.objects.link(new_patch)
    oo = new_patch
    dec = oo.modifiers.new('Decimate','DECIMATE'); dec.ratio = 0.45
    bpy.context.view_layer.objects.active = oo
    bpy.ops.object.modifier_apply(modifier=dec.name)
    for bn in [b.name for b in arm.data.bones]:
        oo.vertex_groups.new(name=bn)
    oo.vertex_groups['chest'].add(list(range(len(oo.data.vertices))), 1.0, 'REPLACE')
    mod = oo.modifiers.new('Armature','ARMATURE'); mod.object = arm; oo.parent = arm
    for n,(h,v) in frozen.items():
        h2,v2 = obj_hash(n); assert h==h2 and v==v2, f'FROZEN CHANGED {n}'
    rig_after = [(b.name, b.parent.name if b.parent else '', tuple(b.head_local), tuple(b.tail_local)) for b in arm.data.bones]
    assert rig_before == rig_after, 'RIG CHANGED'
    act_after = {}
    for a in bpy.data.actions:
        act_after[a.name] = [(fc.data_path, fc.array_index, len(fc.keyframe_points),
                              tuple(round(k.co[0],4) for k in fc.keyframe_points),
                              tuple(round(k.co[1],6) for k in fc.keyframe_points)) for fc in a.fcurves]
    assert act_before == act_after, 'ACTIONS CHANGED'
    print('FROZEN-OK RIG-OK ACTIONS-OK')
    stats = {'pct': PCT, 'bones': len(arm.data.bones),
             'actions': {k: len(v) for k,v in act_before.items()},
             'frozen': {k: v[0] for k,v in frozen.items()}, 'objects': {}}
    bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/sheep-runtime-bell{PCT}.blend')
    bpy.ops.export_scene.gltf(filepath=f'{OUT}/sheep-runtime-bell{PCT}.glb', export_format='GLB',
                              export_animations=True, export_apply=False, export_image_format='JPEG')
    stats['runtime_glb_bytes'] = os.path.getsize(f'{OUT}/sheep-runtime-bell{PCT}.glb')
    for name in ['geometry_0','FurV20','Bell','BellCrown','BellRing','BellStrap','BellClapper','ChestPatch']:
        m = bpy.data.objects[name].data; m.calc_loop_triangles()
        stats['objects'][name] = {'verts': len(m.vertices), 'tris': len(m.loop_triangles)}
    stats['total_tris'] = sum(v['tris'] for v in stats['objects'].values())
    json.dump(stats, open(f'{OUT}/stats-bell{PCT}-runtime.json','w'), indent=2)
    print('RUNTIME-DONE', PCT, stats['runtime_glb_bytes'], 'tris', stats['total_tris'])
    sys.exit(0)

bpy.ops.wm.open_mainfile(filepath=f'{SRC}/sheep-refine-bell{PCT}.blend')
for im in bpy.data.images:
    try: im.reload()
    except Exception: pass
frozen = {n: obj_hash(n) for n in ('geometry_0','FurV20','Bell','BellCrown','BellRing','BellStrap','BellClapper')}
patch = bpy.data.objects['ChestPatch']; mesh = patch.data
assert len(mesh.vertices) == 8454, len(mesh.vertices)
keep_before = {
    'continuous': range_hash(mesh, 1082, 4756),
    'throat': range_hash(mesh, 4756, 6438),
    'tufts48': range_hash(mesh, 6438, 8454),
    'filler_before': range_hash(mesh, 0, 1082),
}
# keep-component vertex colours must stay identical; filler colours get
# fur mottling below (connection-geometry surface detail only)
ca = mesh.color_attributes['Color']
def keep_colour_hash():
    # colour attribute domain is POINT (one entry per vertex)
    vals = [tuple(d.color) for d in ca.data[1082:]]
    return hashlib.sha256(np.array(vals, dtype=np.float32).tobytes()).hexdigest()
col_before = keep_colour_hash()

# --- reshape filler only: recover unit-sphere direction from old scaling ---
# old: x*0.37, y*0.16-0.43, z*0.37-0.40
for v in mesh.vertices[:1082]:
    ux = v.co.x/0.37; uy = (v.co.y+0.43)/0.16; uz = (v.co.z+0.40)/0.37
    # superellipsoid: keep width high toward top/bottom so the plug reaches
    # the FurV20 shell edge (x up to +-0.50 at z -0.4..-0.2) instead of
    # tapering away like the old ellipsoid (x +-0.37).
    # v2: recessed plug. Front stays at y>=-0.51 (behind chest front -0.64
    # and behind shell edge plane), so it fills the lateral gap without
    # reading as a smooth pale belly/patch from the front (v1 failure).
    px = math.copysign(abs(ux)**0.68, ux) * 0.515
    pz = math.copysign(abs(uz)**0.74, uz) * 0.34 - 0.32
    py = uy*0.11 - 0.40
    # fur-like displacement so plug faces break light instead of flat shadow
    n = fbm(ux*1.6, uy*1.2, uz*1.6)
    px += math.copysign(1, ux) * (0.05*n + 0.02*fbm(ux*4,uy*3,uz*4)) * abs(ux) if ux else 0.0
    pz += 0.025 * n * uz
    py += 0.030 * n * uy
    # chin tongue: front-top centre reaches forward/up behind beard+strap
    # (front cap -0.665 stays behind ring back -0.677) to block the
    # see-through hole under the chin seen in bottom/connection views.
    # collar rim: whole upper-front edge rises/forward behind shell teeth
    # (clay diagnostic: rays pass over plug top-front into dark interior)
    if uz > 0 and uy < 0:
        py -= 0.12 * uz * (-uy)
    if uz > 0.15 and abs(ux) < 0.65 and uy < 0:
        t = ((uz-0.15)/0.85) * (1-abs(ux)/0.65) * (-uy)
        py -= 0.36 * t
        pz += 0.16 * t
    py = max(py, -0.665)
    v.co = (px, py, pz)
mesh.update()

keep_after = {
    'continuous': range_hash(mesh, 1082, 4756),
    'throat': range_hash(mesh, 4756, 6438),
    'tufts48': range_hash(mesh, 6438, 8454),
    'filler_after': range_hash(mesh, 0, 1082),
}
for k in ('continuous','throat','tufts48'):
    assert keep_before[k] == keep_after[k], f'KEPT COMPONENT CHANGED {k}'
assert keep_before['filler_before'] != keep_after['filler_after'], 'FILLER UNCHANGED'
for i, v in enumerate(mesh.vertices[:1082]):
    c = v.co
    k = 0.82 + 0.36*(0.5+0.5*fbm(c.x*5, c.y*5, c.z*5))
    ca.data[i].color = (min(1,0.62*k), min(1,0.52*k), min(1,0.40*k), 1.0)
col_after = keep_colour_hash()
assert col_before == col_after, 'KEEP VERTEX COLOURS CHANGED'
for n,(h,v) in frozen.items():
    h2,v2 = obj_hash(n); assert h==h2 and v==v2, f'FROZEN CHANGED {n}'
print('FROZEN-OK KEEP-OK FILLER-CHANGED')
filler_pts = np.array([tuple(v.co) for v in mesh.vertices[:1082]])
print('FILLER-BBOX min', np.round(filler_pts.min(0),3), 'max', np.round(filler_pts.max(0),3))


stats = {'pct': PCT, 'tufts': 48, 'frozen': {k: v[0] for k,v in frozen.items()},
         'chest_components': {**keep_before, **keep_after, 'keep_vertex_colours': col_before},
         'filler_bbox': {'min': filler_pts.min(0).tolist(), 'max': filler_pts.max(0).tolist()},
         'objects': {}}
for name in ['geometry_0','FurV20','Bell','BellCrown','BellRing','BellStrap','BellClapper','ChestPatch']:
    m = bpy.data.objects[name].data; m.calc_loop_triangles()
    stats['objects'][name] = {'verts': len(m.vertices), 'tris': len(m.loop_triangles),
                              'uv_layers': [l.name for l in m.uv_layers],
                              'materials': [mt.name if mt else None for mt in m.materials]}
stats['total_tris'] = sum(v['tris'] for v in stats['objects'].values())
print('STATS', json.dumps(stats))

scene = bpy.context.scene
world = bpy.data.worlds.new('W'); scene.world = world; world.use_nodes = True
world.node_tree.nodes['Background'].inputs[0].default_value = (0.80,0.90,0.97,1)
for oo in list(bpy.data.objects):
    if oo.type in ('LIGHT','CAMERA'): bpy.data.objects.remove(oo, do_unlink=True)
sd = bpy.data.lights.new('sun','SUN'); sd.energy = 3.0
sun = bpy.data.objects.new('sun', sd); scene.collection.objects.link(sun)
sun.rotation_euler = (math.radians(50),0,math.radians(30))
cd = bpy.data.cameras.new('cam'); cam = bpy.data.objects.new('cam', cd)
scene.collection.objects.link(cam); scene.camera = cam
scene.render.engine = 'CYCLES'; scene.cycles.device = 'CPU'
def render(name, loc, target, res=720, samples=64):
    cam.location = loc
    cam.rotation_euler = (Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    scene.cycles.samples = samples; scene.render.resolution_x = res; scene.render.resolution_y = res
    scene.render.filepath = f'{OUT}/{name}.png'; bpy.ops.render.render(write_still=True)
    print('rendered', name)
bell_target = (0, CENTER_Y, -0.375-0.31*S*0.96*0.45)
if MODE == 'iterate':
    render(f'iter{PCT}-front', (0,-4,0.15), (0,0,0), 560, 32)
    render(f'iter{PCT}-connection', (0.85,-1.65,-0.05), (0,CENTER_Y,-0.355), 560, 32)
    render(f'iter{PCT}-bottom', (0.55,-1.55,-1.35), bell_target, 560, 32)
    render(f'iter{PCT}-side', (3.2,CENTER_Y,-0.47), bell_target, 560, 32)
    render(f'iter{PCT}-side-left', (-3.2,CENTER_Y,-0.47), bell_target, 560, 32)
elif MODE == 'final':
    bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/sheep-refine-bell{PCT}.blend')
    bpy.ops.export_scene.gltf(filepath=f'{OUT}/sheep-source-bell{PCT}.glb', export_format='GLB', export_image_format='JPEG')
    stats['source_glb_bytes'] = os.path.getsize(f'{OUT}/sheep-source-bell{PCT}.glb')
    stats['blend_bytes'] = os.path.getsize(f'{OUT}/sheep-refine-bell{PCT}.blend')
    json.dump(stats, open(f'{OUT}/stats-bell{PCT}.json','w'), indent=2)
    render(f'bell{PCT}-front', (0,-4,0.15), (0,0,0))
    render(f'bell{PCT}-oblique', (2.6,-2.88,1.68), (0,0,0))
    render(f'bell{PCT}-oblique-left', (-2.6,-2.88,1.68), (0,0,0))
    render(f'bell{PCT}-side', (3.2,CENTER_Y,-0.47), bell_target)
    render(f'bell{PCT}-bottom', (0.55,-1.55,-1.35), bell_target)
    render(f'bell{PCT}-side-left', (-3.2,CENTER_Y,-0.47), bell_target)
    render(f'bell{PCT}-connection', (0.85,-1.65,-0.05), (0,CENTER_Y,-0.355))
print('DONE', MODE, PCT)
