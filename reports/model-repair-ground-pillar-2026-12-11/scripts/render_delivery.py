import bpy, os, math, sys
from mathutils import Vector
ROOT=os.path.expanduser('~/workspace/goals/yang-liao-ge-jiang-mini-game/hidden_files/model-repair-ground-pillar-2026-12-11')
OUT=os.path.join(ROOT,'renders'); os.makedirs(OUT,exist_ok=True)
ORIG_GROUND=os.path.expanduser('~/workspace/films/yang-liao-ge-jiang/level1-art/ground/v4/ground-v4.glb')
CAND_GROUND=os.path.join(ROOT,'assets/ground-v4-candidate-v2.glb')
ORIG_PILLAR=os.path.expanduser('~/workspace/goals/yang-liao-ge-jiang-mini-game/hidden_files/level1-scene-production-2026-12-11/assets/01-pillar/stone-pillar-n1.glb')
CAND_PILLAR=os.path.join(ROOT,'assets/stone-pillar-n1-candidate-v2.glb')

def import_offset(path,offset):
    before=set(bpy.context.scene.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    new=[o for o in bpy.context.scene.objects if o not in before]
    for o in new:
        if o.parent is None: o.location+=Vector(offset)
    return new

def setup(res=(1280,720)):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene; scene.render.engine='CYCLES'; scene.cycles.samples=28; scene.cycles.device='CPU'; scene.cycles.use_denoising=True
    scene.render.resolution_x,scene.render.resolution_y=res; scene.render.resolution_percentage=100
    scene.view_settings.view_transform='Standard'; scene.view_settings.look='None'; scene.view_settings.exposure=0.15
    world=bpy.data.worlds.new('World'); scene.world=world; world.use_nodes=True
    bg=world.node_tree.nodes['Background']; bg.inputs[0].default_value=(0.58,0.76,0.88,1); bg.inputs[1].default_value=0.72
    bpy.ops.object.light_add(type='SUN',location=(-6,-7,10)); sun=bpy.context.object; sun.data.energy=3.4; sun.data.angle=0.35
    sun.rotation_euler=(math.radians(50),math.radians(-16),math.radians(-34))
    bpy.ops.object.light_add(type='AREA',location=(7,-5,7)); fill=bpy.context.object; fill.data.energy=180; fill.data.shape='DISK'; fill.data.size=8
    fill.rotation_euler=(math.radians(58),0,math.radians(28))
    # soft ground plane
    bpy.ops.mesh.primitive_plane_add(size=80,location=(0,0,-0.002)); plane=bpy.context.object
    mat=bpy.data.materials.new('Backdrop'); mat.use_nodes=True; bsdf=mat.node_tree.nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value=(0.62,0.72,0.66,1); bsdf.inputs['Roughness'].default_value=1
    plane.data.materials.append(mat)
    return scene

def camera(scene,target,distance,az_deg=18,el_deg=42):
    bpy.ops.object.camera_add(); cam=bpy.context.object; scene.camera=cam
    cam.data.angle_y=math.radians(50); cam.data.clip_end=200
    az=math.radians(az_deg); el=math.radians(el_deg)
    direction=Vector((math.sin(az)*math.cos(el),-math.cos(az)*math.cos(el),math.sin(el)))
    cam.location=Vector(target)+direction*distance
    cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler()
    return cam

def render(scene,name):
    scene.render.filepath=os.path.join(OUT,name); bpy.ops.render.render(write_still=True); print('RENDERED',name)

only=sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else 'all'
# Ground row original / candidate, identical camera and light.
for label,path in [('ground-original-game-row.png',ORIG_GROUND),('ground-candidate-game-row.png',CAND_GROUND)]:
    if only=='candidate' and 'original' in label: continue
    scene=setup()
    for i,x in enumerate([-6.5887,0,6.5887]): import_offset(path,(x,0,0))
    camera(scene,(0,0,0.95),23.5,18,42); render(scene,label)
# Pillar pair in one frame, original left candidate right.
if only != 'candidate':
    scene=setup(); import_offset(ORIG_PILLAR,(-0.88,0,0)); import_offset(CAND_PILLAR,(0.88,0,0))
    camera(scene,(0,0,1.0),7.2,18,42); render(scene,'pillar-before-after-game.png')
# Candidate beauty in context.
scene=setup()
for x in [-6.5887,0,6.5887]: import_offset(CAND_GROUND,(x,0,0))
import_offset(CAND_PILLAR,(2.35,0.25,1.7865))
camera(scene,(0,0,1.25),20.5,18,42); render(scene,'candidate-context-game.png')
