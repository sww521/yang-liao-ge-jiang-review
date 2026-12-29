import bpy, math, sys, os
from mathutils import Vector
# Evidence renders. Usage: -- <blend> <prefix> <set>
# set: full65 | tier | v20 | dynamic | clay
ARGS=sys.argv[sys.argv.index('--')+1:]
BLEND, PREFIX, SET = ARGS[0], ARGS[1], ARGS[2]
OUT='/home/hatch/workspace/yang-hero-refine-002/out'
PCT=int(PREFIX.split('bell')[1][:2]) if 'bell' in PREFIX else 65
S=PCT/100.0; CENTER_Y=-0.705+(0.70-S)*0.40
bpy.ops.wm.open_mainfile(filepath=BLEND)
for im in bpy.data.images:
    try: im.reload()
    except Exception: pass
scene=bpy.context.scene
world=bpy.data.worlds.new('W'); scene.world=world; world.use_nodes=True
world.node_tree.nodes['Background'].inputs[0].default_value=(0.80,0.90,0.97,1)
for oo in list(bpy.data.objects):
    if oo.type in ('LIGHT','CAMERA'): bpy.data.objects.remove(oo,do_unlink=True)
sd=bpy.data.lights.new('sun','SUN'); sd.energy=3.0
sun=bpy.data.objects.new('sun',sd); scene.collection.objects.link(sun)
sun.rotation_euler=(math.radians(50),0,math.radians(30))
cd=bpy.data.cameras.new('cam'); cam=bpy.data.objects.new('cam',cd)
scene.collection.objects.link(cam); scene.camera=cam
scene.render.engine='CYCLES'; scene.cycles.device='CPU'
def render(name,loc,target=(0,0,0),res=(720,720),samples=64):
    if os.path.exists(f'{OUT}/{PREFIX}-{name}.png'): print('skip existing',PREFIX,name,flush=True); return
    scene.cycles.samples=samples; scene.render.resolution_x,scene.render.resolution_y=res
    cam.location=loc; cam.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    scene.render.filepath=f'{OUT}/{PREFIX}-{name}.png'; bpy.ops.render.render(write_still=True)
    print('rendered',PREFIX,name,flush=True)
bell_t=(0,CENTER_Y,-0.375-0.31*S*0.96*0.45)
if SET in ('full65','v20'):
    render('front',(0,-4,0.15)); render('oblique',(2.6,-2.88,1.68)); render('oblique-left',(-2.6,-2.88,1.68))
    render('side',(3.2,CENTER_Y,-0.47),bell_t); render('side-left',(-3.2,CENTER_Y,-0.47),bell_t)
    render('back',(0,4,0.5)); render('gameview',(2.2,-3.4,2.6),(0,0,-0.05),(1280,720))
    render('headtop',(0.9,-1.7,1.55),(0,-0.25,0.45))
    render('forehead-cheek',(0.75,-1.85,0.75),(0,-0.45,0.28))
    render('backhead',(0.8,1.9,1.2),(0,0.15,0.4))
    render('neck',(1.7,-1.7,0.55),(0,-0.35,0.05))
    render('chest',(0.85,-1.65,-0.05),(0,CENTER_Y,-0.355))
    render('back-detail',(1.5,1.6,1.35),(0,0.25,0.15))
    render('belly',(1.15,-1.5,-1.35),(0,-0.05,-0.5))
    render('legroot-front',(1.5,-1.7,-0.95),(0.2,-0.3,-0.55))
    render('legroot-back',(1.6,1.55,-0.9),(0.2,0.3,-0.55))
    render('hooves',(0,-2.1,-1.15),(0,-0.1,-0.72))
    render('bell-front',(0,-2.2,-0.42),bell_t)
    render('bell-oblique',(1.15,-1.75,-0.1),bell_t); render('bell-oblique-left',(-1.15,-1.75,-0.1),bell_t)
    render('bell-bottom',(0.55,-1.55,-1.35),bell_t)
    render('connection',(0.85,-1.65,-0.05),(0,CENTER_Y,-0.355))
elif SET=='compare':
    for nm,loc,tg in [('front',(0,-4,0.15),(0,0,0)),('oblique',(2.6,-2.88,1.68),(0,0,0)),
      ('side',(3.2,CENTER_Y,-0.47),bell_t),('back',(0,4,0.5),(0,0,0)),
      ('headtop',(0.9,-1.7,1.55),(0,-0.25,0.45)),('chest',(0.85,-1.65,-0.05),(0,CENTER_Y,-0.355)),
      ('belly',(1.15,-1.5,-1.35),(0,-0.05,-0.5)),('legroot-front',(1.5,-1.7,-0.95),(0.2,-0.3,-0.55))]:
        render(nm,loc,tg)
elif SET=='tier':
    render('front',(0,-4,0.15)); render('oblique',(2.6,-2.88,1.68))
    render('side',(3.2,CENTER_Y,-0.47),bell_t)
    render('bottom',(0.55,-1.55,-1.35),bell_t)
    render('connection',(0.85,-1.65,-0.05),(0,CENTER_Y,-0.355))
elif SET=='clay':
    clay=bpy.data.materials.new('Clay'); clay.use_nodes=True
    clay.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(0.72,0.72,0.74,1)
    clay.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=0.9
    for o in bpy.data.objects:
        if o.type=='MESH':
            o.data.materials.clear(); o.data.materials.append(clay)
    render('clay-connection',(0.85,-1.65,-0.05),(0,CENTER_Y,-0.355))
    render('clay-bottom',(0.55,-1.55,-1.35),bell_t)
elif SET=='dynamic':
    arm=bpy.data.objects['SheepRig']
    for fr in (1,7,13,19):
        scene.frame_set(fr); render(f'trot-f{fr}',(2.6,-2.88,1.68))
    scene.frame_set(1)
    # temporary pose only (not saved): head turn + body turn
    for bn,rot in (('head',(0,0,0.55)),('neck',(0,0,0.25))):
        pb=arm.pose.bones[bn]; pb.rotation_mode='XYZ'; pb.rotation_euler=rot
    bpy.context.view_layer.update(); render('head-turn',(0,-3.6,0.5),(0,-0.2,0.1))
    for bn in ('head','neck'): arm.pose.bones[bn].rotation_euler=(0,0,0)
    pb=arm.pose.bones['root']; pb.rotation_mode='XYZ'; pb.rotation_euler=(0,0,0.7)
    bpy.context.view_layer.update(); render('body-turn',(2.6,-2.88,1.68))
print('EVIDENCE-DONE',PREFIX,SET)
