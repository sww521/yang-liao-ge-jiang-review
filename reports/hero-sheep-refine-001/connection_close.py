import bpy, math, json, os, hashlib, sys
import numpy as np
from mathutils import Vector
# YLJ-HERO-SHEEP-REFINE-001-BELL-CONNECTION-CLOSE-001
# Baseline HEAD 226e8824. Replace ONLY ChestPatch (smooth white pad) with a
# feathered fur-tuft cluster + recessed warm filler that closes the fur-shell
# chest opening. Bell/ring/strap/body/fur/bones untouched (hash-asserted).
# Usage: blender -b --python connection_close.py -- <iterate|final|runtime> <pct>
ARGS=sys.argv[sys.argv.index('--')+1:]
MODE=ARGS[0]; PCT=int(ARGS[1]); S=PCT/100.0
PREV='/home/hatch/workspace/yang-bell-refine-001/out'
OUT='/home/hatch/workspace/yang-bell-connection-close-001/out'
os.makedirs(OUT,exist_ok=True)
CENTER_Y=-0.705+(0.70-S)*0.40
if MODE=='runtime':
    bpy.ops.wm.open_mainfile(filepath=f'{PREV}/sheep-runtime-bell{PCT}.blend')
else:
    bpy.ops.wm.open_mainfile(filepath=f'{PREV}/sheep-refine-bell{PCT}.blend')
for im in bpy.data.images:
    try: im.reload()
    except Exception: pass

def obj_hash(name):
    m=bpy.data.objects[name].data
    co=np.empty(len(m.vertices)*3); m.vertices.foreach_get('co',co)
    return hashlib.sha256(co.tobytes()).hexdigest(),len(m.vertices)
frozen={n:obj_hash(n) for n in ('geometry_0','FurV20','Bell','BellCrown','BellRing','BellStrap','BellClapper')}
print('FROZEN-BEFORE',{k:v[0][:12] for k,v in frozen.items()})

old=bpy.data.objects.get('ChestPatch')
if old: bpy.data.objects.remove(old,do_unlink=True)

# material: vertex-colour fur (same family as before, exports to GLB)
mat=bpy.data.materials.get('ChestFur')
if mat is None:
    mat=bpy.data.materials.new('ChestFur'); mat.use_nodes=True
    nt=mat.node_tree; bsdf=nt.nodes['Principled BSDF']
    vc=nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name='Color'
    nt.links.new(vc.outputs['Color'],bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value=0.97
    if 'Sheen Weight' in bsdf.inputs: bsdf.inputs['Sheen Weight'].default_value=0.7

def finish(name,verts,faces,colors):
    mesh=bpy.data.meshes.new(name+'Mesh'); mesh.from_pydata(verts,[],faces); mesh.update()
    ca=mesh.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
    arr=np.ones((len(verts),4),dtype=np.float32); arr[:,:3]=np.array(colors,dtype=np.float32)
    ca.data.foreach_set('color',arr.ravel()); mesh.materials.append(mat)
    for p in mesh.polygons: p.use_smooth=True
    o=bpy.data.objects.new(name,mesh); bpy.context.scene.collection.objects.link(o)
    return o

rng=np.random.default_rng(20261229+PCT)
verts=[]; faces=[]; colors=[]
CREAM=np.array([0.68,0.57,0.42]); WARM=np.array([0.60,0.47,0.32]); PALE=np.array([0.78,0.69,0.54])

# --- recessed filler: closes see-through gaps, warm shadow-cream, NOT white ---
bpy.ops.mesh.primitive_uv_sphere_add(radius=1,segments=36,ring_count=24,location=(0,0,0))
o=bpy.context.active_object
fv=[tuple(v.co) for v in o.data.vertices]; ff=[tuple(p.vertices) for p in o.data.polygons]
bpy.data.objects.remove(o,do_unlink=True)
base=len(verts)
for x,y,z in fv:
    lump=1.0+0.05*math.sin(8*x+5*z)*math.cos(7*z-4*y)
    verts.append((x*0.34*lump, y*0.12*lump-0.44, z*0.30*lump-0.46))
    shade=0.72+0.20*(0.5+0.5*y)  # front lighter, recessed edges darker
    colors.append(tuple(np.clip(WARM*shade+0.10,0,1)))
for f in ff: faces.append(tuple(base+i for i in f))

# --- fur tufts: displaced icospheres feathered over the shell opening ---
# tuft template
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1,location=(0,0,0))
o=bpy.context.active_object
tv=[np.array(v.co) for v in o.data.vertices]; tf=[tuple(p.vertices) for p in o.data.polygons]
bpy.data.objects.remove(o,do_unlink=True)

def add_tuft(center,radius,elong,seed,tint):
    r=np.random.default_rng(seed)
    # random rotation
    ax=r.normal(size=3); ax/=np.linalg.norm(ax); ang=r.uniform(0,2*math.pi)
    K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]])
    R=np.eye(3)+math.sin(ang)*K+(1-math.cos(ang))*(K@K)
    base=len(verts)
    for v in tv:
        d=1.0+0.07*math.sin(5*v[0]+seed)+0.05*math.sin(7*v[1]-seed*0.7)+0.05*math.sin(6*v[2]+seed*1.3)
        p=v*d; p=np.array([p[0]*radius,p[1]*radius*0.82,p[2]*radius*elong])
        p=R@p+np.array(center)
        verts.append(tuple(p))
        # darker at tuft root/bottom, pale tip: kills flat-pad read
        shade=0.80+0.34*max(0.0,float(v[2]))+0.10*r.uniform(-1,1)
        colors.append(tuple(np.clip(tint*shade,0,1)))
    for f in tf: faces.append(tuple(base+i for i in f))

# mound surface: ellipsoid centre/radii; tufts on front hemisphere + feather ring
C=np.array([0.0,-0.47,-0.46]); RAD=np.array([0.32,0.135,0.28])
tuft_count=0
# deterministic fibonacci-ish scatter over front-facing patch of ellipsoid
N=260
for i in range(N):
    # sample direction biased to front (-y) and around
    u=rng.uniform(-1,1); th=rng.uniform(0,2*math.pi)
    # direction in xz disc + front offset
    rr=math.sqrt(rng.uniform(0,1))
    dx=rr*math.cos(th); dz=rr*math.sin(th)
    # feather: beyond rr 0.78 tufts shrink and sink back into shell
    feather=max(0.0,(rr-0.72)/0.28)
    surf_y=C[1]-RAD[1]*math.sqrt(max(0.0,1-rr*rr))*0.92+feather*0.10
    cx=C[0]+dx*RAD[0]*1.06; cz=C[2]+dz*RAD[2]*1.06
    # keep bell body clear: push tufts behind bell silhouette near centre
    bell_r=0.36*S*0.94/2
    dist_c=math.hypot(cx,cz-(-0.47))
    if dist_c<bell_r+0.015:
        surf_y=max(surf_y,CENTER_Y+0.055)  # behind bell back, still fills gap
    radius=rng.uniform(0.030,0.050)*(1.0-0.40*feather)
    tint=CREAM*rng.uniform(0.88,1.10)+PALE*rng.uniform(0,0.12)
    add_tuft((cx,surf_y,cz),radius,rng.uniform(1.05,1.35),1000+i,tint)
    tuft_count+=1
# extra small feather tufts overlapping shell edge ring (kill jagged silhouette)
for i in range(72):
    th=2*math.pi*i/72+rng.uniform(-0.05,0.05)
    rx=RAD[0]*rng.uniform(1.02,1.22); rz=RAD[2]*rng.uniform(1.02,1.22)
    cx=math.cos(th)*rx; cz=C[2]+math.sin(th)*rz
    cy=C[1]-rng.uniform(0.0,0.07)
    add_tuft((cx,cy,cz),rng.uniform(0.022,0.036),rng.uniform(1.0,1.3),3000+i,
             CREAM*rng.uniform(0.85,1.05))
    tuft_count+=1

# upper feather row along chin-side shell edge
for i in range(40):
    cx=rng.uniform(-0.30,0.30); cz=-0.20-rng.uniform(0,0.08)*(1-abs(cx)/0.35)
    add_tuft((cx,-0.54-rng.uniform(0,0.05),cz),rng.uniform(0.024,0.040),rng.uniform(1.0,1.25),5000+i,CREAM*rng.uniform(0.85,1.05))
    tuft_count+=1
chest=finish('ChestPatch',verts,faces,colors)
print('TUFTS',tuft_count,'verts',len(verts),'faces',len(faces))

for n,(h,v) in frozen.items():
    h2,v2=obj_hash(n); assert h==h2 and v==v2,f'FROZEN CHANGED {n}'
print('FROZEN-OK all bell/body/fur hashes unchanged')

stats={'pct':PCT,'tufts':tuft_count,'chest_verts':len(verts),
       'frozen':{k:v[0] for k,v in frozen.items()},'objects':{}}
for name in ['geometry_0','FurV20','Bell','BellCrown','BellRing','BellStrap','BellClapper','ChestPatch']:
    oo=bpy.data.objects[name]; m=oo.data; m.calc_loop_triangles()
    stats['objects'][name]={'verts':len(m.vertices),'tris':len(m.loop_triangles)}
stats['total_tris']=sum(v['tris'] for v in stats['objects'].values())
print('STATS',json.dumps(stats))

if MODE=='runtime':
    arm=bpy.data.objects['SheepRig']
    oo=bpy.data.objects['ChestPatch']
    dec=oo.modifiers.new('Decimate','DECIMATE'); dec.ratio=0.32
    bpy.context.view_layer.objects.active=oo
    bpy.ops.object.modifier_apply(modifier=dec.name)
    oo.data.calc_loop_triangles(); print('RUNTIME-DECIMATED chest tris',len(oo.data.loop_triangles))
    for bn in [b.name for b in arm.data.bones]: oo.vertex_groups.new(name=bn)
    oo.vertex_groups['chest'].add(list(range(len(oo.data.vertices))),1.0,'REPLACE')
    mod=oo.modifiers.new('Armature','ARMATURE'); mod.object=arm; oo.parent=arm
    bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/sheep-runtime-bell{PCT}.blend')
    bpy.ops.export_scene.gltf(filepath=f'{OUT}/sheep-runtime-bell{PCT}.glb',
        export_format='GLB',export_animations=True,export_apply=False,export_image_format='JPEG')
    stats['runtime_glb_bytes']=os.path.getsize(f'{OUT}/sheep-runtime-bell{PCT}.glb')
    stats['bones']=len(arm.data.bones)
    for name in stats['objects']:
        m=bpy.data.objects[name].data; m.calc_loop_triangles()
        stats['objects'][name]={'verts':len(m.vertices),'tris':len(m.loop_triangles)}
    stats['total_tris']=sum(v['tris'] for v in stats['objects'].values())
    json.dump(stats,open(f'{OUT}/stats-bell{PCT}-runtime.json','w'),indent=2)
    print('RUNTIME-DONE',PCT,stats['runtime_glb_bytes'],'tris',stats['total_tris'])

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
def render(name,loc,target,res=720,samples=64):
    cam.location=loc
    cam.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    scene.cycles.samples=samples; scene.render.resolution_x=res; scene.render.resolution_y=res
    scene.render.filepath=f'{OUT}/{name}.png'; bpy.ops.render.render(write_still=True)
    print('rendered',name)
bell_target=(0,CENTER_Y,-0.375-0.31*S*0.96*0.45)
if MODE=='iterate':
    render(f'iter{PCT}-front',(0,-4,0.15),(0,0,0),560,32)
    render(f'iter{PCT}-connection',(0.85,-1.65,-0.05),(0,CENTER_Y,-0.355),560,32)
    render(f'iter{PCT}-bottom',(0.55,-1.55,-1.35),bell_target,560,32)
    render(f'iter{PCT}-side',(3.2,CENTER_Y,-0.47),bell_target,560,32)
elif MODE=='final':
    bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/sheep-refine-bell{PCT}.blend')
    bpy.ops.export_scene.gltf(filepath=f'{OUT}/sheep-source-bell{PCT}.glb',
        export_format='GLB',export_image_format='JPEG')
    stats['source_glb_bytes']=os.path.getsize(f'{OUT}/sheep-source-bell{PCT}.glb')
    stats['blend_bytes']=os.path.getsize(f'{OUT}/sheep-refine-bell{PCT}.blend')
    json.dump(stats,open(f'{OUT}/stats-bell{PCT}.json','w'),indent=2)
    render(f'bell{PCT}-front',(0,-4,0.15),(0,0,0))
    render(f'bell{PCT}-oblique',(2.6,-2.88,1.68),(0,0,0))
    render(f'bell{PCT}-oblique-left',(-2.6,-2.88,1.68),(0,0,0))
    render(f'bell{PCT}-side',(3.2,CENTER_Y,-0.47),bell_target)
    render(f'bell{PCT}-bottom',(0.55,-1.55,-1.35),bell_target)
    render(f'bell{PCT}-connection',(0.85,-1.65,-0.05),(0,CENTER_Y,-0.355))
    render(f'bell{PCT}-bellfront',(0,-2.1,-0.28),bell_target)
print('DONE',MODE,PCT)
