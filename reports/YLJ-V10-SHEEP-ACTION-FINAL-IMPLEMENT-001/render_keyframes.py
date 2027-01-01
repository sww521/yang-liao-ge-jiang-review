import bpy, math, os, sys
from mathutils import Vector
OUT='/home/hatch/workspace/yang-v10-action-final-001/evidence/frames'
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath='/home/hatch/workspace/yang-v10-action-final-001/project/sheep-v4-test/assets/resources/sheep-v4-animated.glb')
sheep=[o for o in bpy.context.scene.objects if o.type=='MESH'][0]
# pivot empty at axis height 0.53 (Blender Z up), sheep offset -0.53
pivot=bpy.data.objects.new('SheepPivot', None)
bpy.context.collection.objects.link(pivot)
pivot.location=(0,0,0.53)
sheep.parent=pivot
sheep.location=(0,0,-0.53)
# ground
bpy.ops.mesh.primitive_plane_add(size=20,location=(0,0,0))
g=bpy.context.object
m=bpy.data.materials.new('grass');m.use_nodes=True
m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(0.45,0.72,0.38,1)
g.data.materials.append(m)
# camera same angle as Creator-ish front 3/4
bpy.ops.object.camera_add(location=(0.75,-4.8,1.35))
cam=bpy.context.object
target=Vector((0,0,0.62))
cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler()
bpy.context.scene.camera=cam
bpy.ops.object.light_add(type='SUN',location=(2,-2,4))
sun=bpy.context.object; sun.data.energy=3.2; sun.data.color=(1,0.91,0.81)
sun.rotation_euler=(math.radians(50),0,math.radians(30))
world=bpy.data.worlds.new('W'); bpy.context.scene.world=world; world.use_nodes=True
world.node_tree.nodes['Background'].inputs[0].default_value=(0.75,0.88,0.96,1)
world.node_tree.nodes['Background'].inputs[1].default_value=0.7
sc=bpy.context.scene
sc.render.engine='CYCLES'; sc.cycles.samples=12; sc.cycles.use_denoising=False; sc.cycles.device='CPU'
sc.render.resolution_x=960; sc.render.resolution_y=720

def pose(scale, pivot_z, pitch_deg):
    # Blender: scale x=X, y=Z(cocos), z=Y(cocos); pitch about cocos X -> about Blender Y (sign visual)
    sheep.scale=(scale[0],scale[2],scale[1])
    pivot.location=(0,0,pivot_z)
    pivot.rotation_euler=(0,math.radians(pitch_deg),math.radians(-12))

frames=[
 ('01-normal',        (1,1,1),                 0.53, 0),
 ('02-squash-min',    (1.12,0.72,1.12),        0.53, 0),
 ('03-stretch-max',   (0.96225,1.08,0.96225),  0.53+math.sin(0.18*math.pi)*1.05, -360*0.18),
 ('04-recovered',     (1,1,1),                 0.53, 0),
 ('05-fly-mid',       (1,1,1),                 0.53+1.05, -180),
 ('06-fly-end',       (1,1,1),                 0.53, -360),
 ('07-after-repeat',  (1,1,1),                 0.53, 0),
]
for name,scale,pz,pitch in frames:
    pose(scale,pz,pitch)
    sc.render.filepath=os.path.join(OUT,name+'.png')
    bpy.ops.render.render(write_still=True)
    print('FRAME',name,scale,pz,pitch)

# continuous sequence: squash loop 1.6s + fly 1.15s at 24fps, same formulas as code
seq=os.path.join(OUT,'seq'); os.makedirs(seq,exist_ok=True)
idx=0
sc.cycles.samples=6; sc.render.resolution_x=640; sc.render.resolution_y=480
for i in range(20):  # squash 1.6s @12fps
    t=i/12; ph=(t%1.6)/1.6
    c0=ph/0.6 if ph<0.6 else 1-(ph-0.6)/0.4
    c=c0*c0*(3-2*c0)
    pose((1+0.12*c,1-0.28*c,1+0.12*c),0.53,0)
    sc.render.filepath=os.path.join(seq,f'f{idx:03d}.png'); idx+=1
    bpy.ops.render.render(write_still=True)
for i in range(14):  # fly 1.15s @12fps
    ph=min(1,(i/12)/1.15)
    st=1+0.08*(math.sin(ph/0.18*math.pi/2) if ph<0.18 else math.cos((ph-0.18)/0.82*math.pi/2))
    sxz=1/math.sqrt(st)
    pose((sxz,st,sxz),0.53+math.sin(ph*math.pi)*1.05,-360*ph)
    sc.render.filepath=os.path.join(seq,f'f{idx:03d}.png'); idx+=1
    bpy.ops.render.render(write_still=True)
print('SEQ FRAMES',idx)
