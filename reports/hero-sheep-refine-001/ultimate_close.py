import bpy, math, json, os, hashlib, sys
import numpy as np
from mathutils import Vector
# BELL-CONNECTION-FINAL-CLOSE baseline 671e17b7
# Replace ChestPatch only: CONTINUOUS displaced chest-fur volume (not ico balls)
# + internal filler covering cavity + few half-sunk soft tufts as surface detail.
ARGS=sys.argv[sys.argv.index('--')+1:]
MODE=ARGS[0]; PCT=int(ARGS[1]); S=PCT/100.0
PREV='/home/hatch/workspace/yang-bell-final-close/out'
OUT='/home/hatch/workspace/yang-bell-ultimate-close/out'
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
old=bpy.data.objects.get('ChestPatch')
if old: bpy.data.objects.remove(old,do_unlink=True)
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
rng=np.random.default_rng(777+PCT)
verts=[]; faces=[]; colors=[]
CREAM=np.array([0.66,0.55,0.40]); WARM=np.array([0.60,0.47,0.32]); PALE=np.array([0.80,0.71,0.56])
def fbm(x,y,z):
    return (0.55*math.sin(6.1*x+3.7*z+1.3)*math.cos(5.3*z-2.9*y)
           +0.30*math.sin(11.7*z+6.3*x)*math.cos(9.1*x+4.7*y+2.0)
           +0.15*math.sin(21.0*x-13.0*z+5.0*y))
# --- internal filler: covers cavity incl. upper chin-side area, warm dark ---
bpy.ops.mesh.primitive_uv_sphere_add(radius=1,segments=40,ring_count=28,location=(0,0,0))
o=bpy.context.active_object
fv=[tuple(v.co) for v in o.data.vertices]; ff=[tuple(p.vertices) for p in o.data.polygons]
bpy.data.objects.remove(o,do_unlink=True)
base=len(verts)
for x,y,z in fv:
    verts.append((x*0.37, y*0.16-0.43, z*0.37-0.40))
    colors.append(tuple(np.clip(WARM*(0.78+0.18*(0.5+0.5*y))+0.08,0,1)))
for f in ff: faces.append(tuple(base+i for i in f))
# --- continuous chest fur volume: high-seg ellipsoid, fbm displacement ---
bpy.ops.mesh.primitive_uv_sphere_add(radius=1,segments=72,ring_count=52,location=(0,0,0))
o=bpy.context.active_object
sv=[tuple(v.co) for v in o.data.vertices]; sf=[tuple(p.vertices) for p in o.data.polygons]
bpy.data.objects.remove(o,do_unlink=True)
C=np.array([0.0,-0.48,-0.42]); RAD=np.array([0.34,0.15,0.34])
base=len(verts)
for x,y,z in sv:
    # irregular silhouette: angular radius modulation (feathered, not cut ellipse)
    ang=math.atan2(z,x)
    rim=1.0+0.09*math.sin(5*ang+1.7)+0.06*math.sin(9*ang-0.6)+0.035*math.sin(15*ang+3.1)+0.02*math.sin(23*ang)
    n=fbm(x,y,z)
    disp=1.0+0.16*n+0.05*math.sin(17*x+11*z)*math.cos(13*z-7*y)
    px=x*RAD[0]*rim*disp; pz=z*RAD[2]*rim*disp
    py=y*RAD[1]*disp
    # rim tucks back into shell; front stays proud
    rr=math.hypot(x,z)
    py+=0.10*max(0.0,rr-0.55)**2*2.2 if y<0 else 0.0
    verts.append((px+C[0],py+C[1],pz+C[2]))
    # crevice shading from displacement: valleys darker warm, crests pale
    shade=0.68+0.50*n+0.10*math.sin(9*x-6*z)+0.08*(0.5+0.5*(-y))
    tint=CREAM*shade+PALE*max(0.0,n)*0.18
    colors.append(tuple(np.clip(tint,0,1)))
for f in sf: faces.append(tuple(base+i for i in f))
# throat bridge volume: fills chin-chest triangle, same displaced fur
bpy.ops.mesh.primitive_uv_sphere_add(radius=1,segments=48,ring_count=36,location=(0,0,0))
o=bpy.context.active_object
bv2=[tuple(v.co) for v in o.data.vertices]; bf2=[tuple(p.vertices) for p in o.data.polygons]
bpy.data.objects.remove(o,do_unlink=True)
base=len(verts)
for x,y,z in bv2:
    n=fbm(x*1.3,y,z*1.3); disp=1.0+0.14*n
    verts.append((x*0.20*disp, y*0.13*disp-0.52, z*0.20*disp-0.24))
    colors.append(tuple(np.clip(CREAM*(0.72+0.45*n),0,1)))
for f in bf2: faces.append(tuple(base+i for i in f))
# --- few soft tufts, half-sunk into surface = detail, not independent balls ---
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1,location=(0,0,0))
o=bpy.context.active_object
tv=[np.array(v.co) for v in o.data.vertices]; tf=[tuple(p.vertices) for p in o.data.polygons]
bpy.data.objects.remove(o,do_unlink=True)
tufts=0
for i in range(48):
    rr=math.sqrt(rng.uniform(0,1))*0.92; th=rng.uniform(0,2*math.pi)
    dx=rr*math.cos(th); dz=rr*math.sin(th)
    cx=dx*RAD[0]*1.02; cz=C[2]+dz*RAD[2]*1.02
    cy=C[1]-RAD[1]*math.sqrt(max(0.0,1-rr*rr))*0.98
    bell_r=0.36*S*0.94/2
    if math.hypot(cx,cz+0.47)<bell_r+0.01: cy=max(cy,CENTER_Y+0.05)
    radius=rng.uniform(0.028,0.046)
    # sink 55% into surface
    cy+=radius*0.85
    seed=9000+i; r=np.random.default_rng(seed)
    ax=r.normal(size=3); ax/=np.linalg.norm(ax); a=r.uniform(0,2*math.pi)
    K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]])
    R=np.eye(3)+math.sin(a)*K+(1-math.cos(a))*(K@K)
    b0=len(verts); tint=CREAM*rng.uniform(0.92,1.08)
    for v in tv:
        d=1.0+0.05*math.sin(5*v[0]+seed)+0.04*math.sin(7*v[1]-seed)
        p=np.array([v[0]*radius*1.25*d,v[1]*radius*0.45*d,v[2]*radius*1.35*d])
        p=R@p+np.array([cx,cy,cz]); verts.append(tuple(p))
        colors.append(tuple(np.clip(tint*(0.86+0.26*max(0.0,float(v[2]))),0,1)))
    for f in tf: faces.append(tuple(b0+i for i in f))
    tufts+=1
chest=finish('ChestPatch',verts,faces,colors)
print('TUFTS',tufts,'verts',len(verts))
for n,(h,v) in frozen.items():
    h2,v2=obj_hash(n); assert h==h2 and v==v2,f'FROZEN CHANGED {n}'
print('FROZEN-OK')
stats={'pct':PCT,'tufts':tufts,'frozen':{k:v[0] for k,v in frozen.items()},'objects':{}}
for name in ['geometry_0','FurV20','Bell','BellCrown','BellRing','BellStrap','BellClapper','ChestPatch']:
    m=bpy.data.objects[name].data; m.calc_loop_triangles()
    stats['objects'][name]={'verts':len(m.vertices),'tris':len(m.loop_triangles)}
stats['total_tris']=sum(v['tris'] for v in stats['objects'].values())
print('STATS',json.dumps(stats))
if MODE=='runtime':
    arm=bpy.data.objects['SheepRig']; oo=bpy.data.objects['ChestPatch']
    dec=oo.modifiers.new('Decimate','DECIMATE'); dec.ratio=0.45
    bpy.context.view_layer.objects.active=oo; bpy.ops.object.modifier_apply(modifier=dec.name)
    for bn in [b.name for b in arm.data.bones]: oo.vertex_groups.new(name=bn)
    oo.vertex_groups['chest'].add(list(range(len(oo.data.vertices))),1.0,'REPLACE')
    mod=oo.modifiers.new('Armature','ARMATURE'); mod.object=arm; oo.parent=arm
    bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/sheep-runtime-bell{PCT}.blend')
    bpy.ops.export_scene.gltf(filepath=f'{OUT}/sheep-runtime-bell{PCT}.glb',export_format='GLB',export_animations=True,export_apply=False,export_image_format='JPEG')
    stats['runtime_glb_bytes']=os.path.getsize(f'{OUT}/sheep-runtime-bell{PCT}.glb'); stats['bones']=len(arm.data.bones)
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
    cam.location=loc; cam.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    scene.cycles.samples=samples; scene.render.resolution_x=res; scene.render.resolution_y=res
    scene.render.filepath=f'{OUT}/{name}.png'; bpy.ops.render.render(write_still=True); print('rendered',name)
bell_target=(0,CENTER_Y,-0.375-0.31*S*0.96*0.45)
if MODE=='iterate':
    render(f'iter{PCT}-front',(0,-4,0.15),(0,0,0),560,32)
    render(f'iter{PCT}-connection',(0.85,-1.65,-0.05),(0,CENTER_Y,-0.355),560,32)
    render(f'iter{PCT}-bottom',(0.55,-1.55,-1.35),bell_target,560,32)
elif MODE=='final':
    bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/sheep-refine-bell{PCT}.blend')
    bpy.ops.export_scene.gltf(filepath=f'{OUT}/sheep-source-bell{PCT}.glb',export_format='GLB',export_image_format='JPEG')
    stats['source_glb_bytes']=os.path.getsize(f'{OUT}/sheep-source-bell{PCT}.glb')
    stats['blend_bytes']=os.path.getsize(f'{OUT}/sheep-refine-bell{PCT}.blend')
    json.dump(stats,open(f'{OUT}/stats-bell{PCT}.json','w'),indent=2)
    render(f'bell{PCT}-front',(0,-4,0.15),(0,0,0))
    render(f'bell{PCT}-oblique',(2.6,-2.88,1.68),(0,0,0))
    render(f'bell{PCT}-oblique-left',(-2.6,-2.88,1.68),(0,0,0))
    render(f'bell{PCT}-side',(3.2,CENTER_Y,-0.47),bell_target)
    render(f'bell{PCT}-bottom',(0.55,-1.55,-1.35),bell_target)
    render(f'bell{PCT}-side-left',(-3.2,CENTER_Y,-0.47),bell_target)
    render(f'bell{PCT}-connection',(0.85,-1.65,-0.05),(0,CENTER_Y,-0.355))
print('DONE',MODE,PCT)
