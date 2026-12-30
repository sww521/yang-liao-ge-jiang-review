import bpy, math, mathutils, os, sys
argv = sys.argv[sys.argv.index('--')+1:]
GLB, OUTDIR, PREFIX = argv[0], argv[1], argv[2]
RES = int(argv[3]) if len(argv)>3 else 640
SAMPLES = int(argv[4]) if len(argv)>4 else 32
os.makedirs(OUTDIR, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=GLB)
sc = bpy.context.scene
sc.render.engine='CYCLES'; sc.cycles.samples=SAMPLES; sc.cycles.device='CPU'
sc.cycles.use_denoising=True
w=bpy.data.worlds.new("W"); sc.world=w; w.use_nodes=True
w.node_tree.nodes["Background"].inputs[0].default_value=(0.80,0.90,0.97,1)
sun=bpy.data.objects.new("sun",bpy.data.lights.new("sun",'SUN')); sc.collection.objects.link(sun)
sun.data.energy=3.0; sun.rotation_euler=(math.radians(50),0,math.radians(30))
cam=bpy.data.objects.new("cam",bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera=cam
# find armature for pose resets / animation frames
rig=None
for o in bpy.data.objects:
    if o.type=='ARMATURE': rig=o
print('OBJECTS',[(o.name,o.type) for o in bpy.data.objects])
print('ACTIONS',[a.name for a in bpy.data.actions])
def render(name,loc,target=(0,0,0.03),wide=False):
    sc.render.resolution_x=1280 if wide else RES; sc.render.resolution_y=720 if wide else RES
    cam.location=loc; d=mathutils.Vector(target)-mathutils.Vector(loc)
    cam.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
    sc.render.filepath=os.path.join(OUTDIR,f"{PREFIX}-{name}.jpg")
    sc.render.image_settings.file_format='JPEG'; sc.render.image_settings.quality=90
    bpy.ops.render.render(write_still=True); print('RENDER',name,flush=True)
def reset_pose():
    if rig:
        for pb in rig.pose.bones:
            pb.rotation_euler=(0,0,0); pb.location=(0,0,0)
    sc.frame_set(1)
reset_pose()
VIEWS={
 'front':((0,-4,0.15),(0,0,0.03)),
 'left':((-4,0,0.15),(0,0,0.03)),
 'right':((4,0,0.15),(0,0,0.03)),
 'back':((0,4,0.15),(0,0,0.03)),
 'oblique':((2.6,-2.88,1.68),(0,0,0.03)),
 'oblique-left':((-2.6,-2.88,1.68),(0,0,0.03)),
 'headtop':((0.9,-1.6,3.2),(0,-0.1,0.45)),
 'headtop-front':((0,-1.9,2.4),(0,-0.15,0.5)),
 'headtop-left':((-1.9,-0.9,2.2),(0,-0.05,0.5)),
 'headtop-right':((1.9,-0.9,2.2),(0,-0.05,0.5)),
 'forehead':((0,-2.0,1.15),(0,-0.35,0.45)),
 'cheek-transition':((1.5,-1.7,0.9),(0.15,-0.3,0.35)),
 'eyes':((0,-1.85,0.35),(0,-0.55,0.18)),
 'horn':((1.7,-1.5,1.0),(0.35,-0.1,0.55)),
 'ear':((2.0,-1.2,0.45),(0.45,-0.05,0.15)),
 'bell-front':((0.35,-1.7,-0.25),(-0.03,-0.6,-0.38)),
 'bell-bottom':((0.5,-1.5,-1.15),(-0.03,-0.6,-0.4)),
 'bell-side':((1.6,-0.7,-0.3),(-0.03,-0.55,-0.38)),
 'chest':((0.7,-1.9,-0.05),(0,-0.55,-0.25)),
}
only = argv[5].split(',') if len(argv)>5 and argv[5] else None
for name,(loc,tgt) in VIEWS.items():
    if only and name not in only: continue
    render(name,loc,tgt)
if not only or 'gameview' in only:
    render('gameview',(3.4,-4.6,2.2),(0,0,-0.1),wide=True)
# animation frames from imported action
if rig and bpy.data.actions:
    if not only or 'trot' in only:
        sc.frame_set(6); render('trot',(2.6,-2.88,1.68))
        sc.frame_set(12); render('trot2',(2.6,-2.88,1.68))
    reset_pose()
    if not only or 'head-turn' in only:
        if 'head' in rig.pose.bones:
            rig.pose.bones['head'].rotation_euler=(0,0,0.6)
        if 'neck' in rig.pose.bones:
            rig.pose.bones['neck'].rotation_euler=(0,0,0.25)
        render('head-turn',(0,-4,0.15))
    reset_pose()
    if not only or 'body-turn' in only:
        for bn,ang in [('spine',0.35),('chest',0.3)]:
            if bn in rig.pose.bones: rig.pose.bones[bn].rotation_euler=(0,0,ang)
        render('body-turn',(2.6,-2.88,1.68))
print('ALLRENDERDONE')
