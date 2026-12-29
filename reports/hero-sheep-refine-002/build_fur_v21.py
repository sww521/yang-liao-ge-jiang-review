import bpy, math, numpy as np, hashlib, json, sys, os
from mathutils import Vector, kdtree
# YLJ-HERO-SHEEP-REFINE-002 FurV21 three-layer fur.
# L1 smoothed inflated base volume / L2 large soft curls + anisotropic medium /
# L3 gentle baked fibre texture. Frozen: geometry_0, ChestPatch, bell x5,
# SheepRig bones, 39 animation curves. Only FurV20 -> FurV21.
ARGS = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
MODE = ARGS[0] if ARGS else 'variant'      # variant | final
VAR = ARGS[1] if len(ARGS) > 1 else 'A'    # A large-soft | B medium | C refined
PCT = int(ARGS[2]) if len(ARGS) > 2 else 65
BASE = '/home/hatch/workspace/yang-bell-cavity-close/out'
OUT = '/home/hatch/workspace/yang-hero-refine-002/out'
os.makedirs(OUT, exist_ok=True)

PARAMS = {
 # freq large curl, amp, med freq, med amp, crease width, crease depth, expand, warp
 'A': dict(freq=3.0, amp=0.056, medf=7.0, meda=0.0135, cw=0.115, cd=0.0030, expand=0.026, warp=0.10),
 'B': dict(freq=3.9, amp=0.049, medf=8.6, meda=0.0115, cw=0.100, cd=0.0035, expand=0.022, warp=0.12),
 'C': dict(freq=3.4, amp=0.075, medf=7.4, meda=0.018, cw=0.105, cd=0.004, expand=0.013, warp=0.11),
 'D': dict(freq=3.4, amp=0.075, medf=7.4, meda=0.018, cw=0.105, cd=0.004, expand=0.013, warp=0.11),
 'E': dict(freq=3.4, amp=0.075, medf=7.4, meda=0.018, cw=0.105, cd=0.004, expand=0.013, warp=0.11),
}
P_ = PARAMS[VAR]

def hash3(ix, iy, iz):
    h = (ix.astype(np.uint32)*np.uint32(374761393) + iy.astype(np.uint32)*np.uint32(668265263)
         + iz.astype(np.uint32)*np.uint32(1274126177))
    h = (h ^ (h >> np.uint32(13))) * np.uint32(1103515245)
    h = h ^ (h >> np.uint32(16))
    return h.astype(np.float64) / 4294967295.0
def vnoise(p):
    i = np.floor(p).astype(np.int64); f = p - i; u = f*f*(3-2*f); c = {}
    for dx in (0,1):
        for dy in (0,1):
            for dz in (0,1): c[(dx,dy,dz)] = hash3(i[:,0]+dx, i[:,1]+dy, i[:,2]+dz)
    x00=c[(0,0,0)]*(1-u[:,0])+c[(1,0,0)]*u[:,0]; x10=c[(0,1,0)]*(1-u[:,0])+c[(1,1,0)]*u[:,0]
    x01=c[(0,0,1)]*(1-u[:,0])+c[(1,0,1)]*u[:,0]; x11=c[(0,1,1)]*(1-u[:,0])+c[(1,1,1)]*u[:,0]
    return (x00*(1-u[:,1])+x10*u[:,1])*(1-u[:,2]) + (x01*(1-u[:,1])+x11*u[:,1])*u[:,2]
def fbm(p, freq, octaves=4, seed_off=0.0):
    total=np.zeros(len(p)); amp=0.5; norm=0.0; f=freq
    for o in range(octaves):
        total += amp*vnoise(p*f+seed_off+o*17.31); norm+=amp; amp*=0.5; f*=2.03
    return total/norm
def ss(a,b,x):
    t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def box_mask(P, x0,x1,y0,y1,z0,z1, soft=0.14):
    return (ss(x0-soft,x0+soft,P[:,0])*(1-ss(x1-soft,x1+soft,P[:,0]))*
            ss(y0-soft,y0+soft,P[:,1])*(1-ss(y1-soft,y1+soft,P[:,1]))*
            ss(z0-soft,z0+soft,P[:,2])*(1-ss(z1-soft,z1+soft,P[:,2])))

def build_fur():
    obj = bpy.data.objects['geometry_0']; mesh = obj.data; n=len(mesh.vertices)
    co=np.empty(n*3); mesh.vertices.foreach_get('co',co); co=co.reshape(-1,3)
    M=np.array(obj.matrix_world); pts=(M[:3,:3]@co.T).T+M[:3,3]
    nor=np.empty(n*3); mesh.vertices.foreach_get('normal',nor); nor=nor.reshape(-1,3)
    nor/=np.maximum(np.linalg.norm(nor,axis=1,keepdims=True),1e-9)
    attr=mesh.color_attributes[0]; loops=len(mesh.loops)
    vi=np.empty(loops,dtype=np.int64); mesh.loops.foreach_get('vertex_index',vi)
    cols=np.empty(loops*4,dtype=np.float32); attr.data.foreach_get('color',cols); cols=cols.reshape(-1,4)
    vcol=np.zeros((n,3)); cnt=np.zeros(n); np.add.at(vcol,vi,cols[:,:3]); np.add.at(cnt,vi,1); vcol/=np.maximum(cnt,1)[:,None]
    wool=(vcol[:,1]>0.58)&(vcol[:,2]>0.40)
    wool&=~((pts[:,1]<-0.42)&(np.abs(pts[:,0])<0.45)&(pts[:,2]<0.35)); wool&=pts[:,2]>-0.55
    adj=[[] for _ in range(n)]
    for e in mesh.edges:
        a,b=e.vertices; adj[a].append(b); adj[b].append(a)
    dist=np.full(n,999); dist[~wool]=0; frontier=list(np.where(~wool)[0]); d=0
    while frontier:
        nxt=[]
        for a in frontier:
            for b in adj[a]:
                if dist[b]==999: dist[b]=d+1; nxt.append(b)
        frontier=nxt; d+=1
    taper=np.clip(dist/(10.0 if VAR in ('D','E') else 7.0),0,1); taper=taper*taper*(3-2*taper)
    # L1: Taubin smoothing of wool region, boundary (dist<=1) pinned
    sm=pts.copy(); smn=nor.copy()
    pin=dist<=1
    for it in range(28):
        for lam in (0.55,-0.58):
            new=sm.copy(); newn=smn.copy()
            for i in range(n):
                if pin[i] or not adj[i]: continue
                nb=adj[i]; new[i]=sm[i]+lam*(sm[nb].mean(0)-sm[i]); newn[i]=smn[i]+0.5*(smn[nb].mean(0)-smn[i])
            sm,smn=new,newn
    # blend smoothed by taper so boundary stays glued to frozen body
    base_all=pts*(1-taper[:,None])+sm*taper[:,None]
    nor_all=nor*(1-taper[:,None])+smn*taper[:,None]
    nor_all/=np.maximum(np.linalg.norm(nor_all,axis=1,keepdims=True),1e-9)
    if VAR=='E':
        band=(pts[:,1]<-0.28)&(pts[:,2]>-0.62)&(pts[:,2]<0.12)&(np.abs(pts[:,0])<0.50)
        ramp=ss(0.12,-0.38,pts[:,2])*0.9
        taper=np.where(band,np.maximum(taper,ramp),taper)
        print('E coverage band verts',int(band.sum()))
    faces_src=[]
    for p in mesh.polygons:
        vs=list(p.vertices)
        if sum(1 for v in vs if wool[v])>=2: faces_src.append(vs)
        elif VAR=='E':
            cen=pts[vs].mean(0)
            if cen[1]<-0.28 and -0.62<cen[2]<0.12 and abs(cen[0])<0.50 and sum(1 for v in vs if wool[v])>=1:
                faces_src.append(vs)
    used=sorted({v for f in faces_src for v in f}); remap={v:i for i,v in enumerate(used)}
    bp=base_all[used]; bn=nor_all[used]; bt=taper[used]; bvc=vcol[used]
    bfaces=[tuple(remap[v] for v in f) for f in faces_src]
    mid={}; allp=[tuple(p) for p in bp]; alln=[tuple(x) for x in bn]; allt=list(bt); allvc=[tuple(c) for c in bvc]
    def midpoint(a,b):
        key=(min(a,b),max(a,b))
        if key not in mid:
            mid[key]=len(allp); allp.append(tuple((bp[a]+bp[b])/2))
            mn=bn[a]+bn[b]; mn/=max(np.linalg.norm(mn),1e-9); alln.append(tuple(mn))
            allt.append((bt[a]+bt[b])/2); allvc.append(tuple((bvc[a]+bvc[b])/2))
        return mid[key]
    sub=[]
    for a,b,c in bfaces:
        ab,bc,ca=midpoint(a,b),midpoint(b,c),midpoint(c,a)
        sub+=[(a,ab,ca),(ab,b,bc),(ca,bc,c),(ab,bc,ca)]
    P=np.array(allp); N=np.array(alln); T=np.array(allt); VC=np.array(allvc)
    # regional smooth masks
    headtop=box_mask(P,-0.55,0.55,-0.75,0.15,0.30,0.95)
    belly=ss(-0.15,-0.55,N[:,2])*ss(0.05,-0.25,P[:,2])
    back=ss(0.15,0.45,P[:,2])*(1-headtop)
    chest=box_mask(P,-0.42,0.42,-0.95,-0.28,-0.42,0.30)
    neck=box_mask(P,-0.45,0.45,-0.75,-0.15,0.05,0.45)
    legroot=np.zeros(len(P))
    for sx in (-0.20,0.20):
        for sy in (-0.30,0.30):
            legroot=np.maximum(legroot,box_mask(P,sx-0.24,sx+0.24,sy-0.30,sy+0.30,-0.72,-0.28,0.16))
    # L2 large soft curls
    warp=np.stack([fbm(P,2.2,3,3.1)-0.5,fbm(P,2.2,3,7.7)-0.5,fbm(P,2.2,3,12.3)-0.5],axis=1)*P_['warp']
    q=P+warp
    lobe=fbm(q,P_['freq'],4,1.7)
    soft=ss(0.27,0.73,lobe)                      # broad crests/valleys, no sharp tanh
    density=fbm(P,1.8,3,21.5)
    amp=P_['amp']*(0.82+0.36*density)
    amp*=1+0.10*belly+0.06*back+0.14*legroot-0.08*headtop-0.10*chest-0.08*neck
    expand=P_['expand']*(1+0.35*belly+0.25*legroot+0.15*back-0.25*headtop-0.15*chest)
    height=expand+amp*(0.18+0.82*soft)
    # medium anisotropic curls: stretched along z (flow), varied by warp
    qm=q*np.array([1.0,1.0,0.62])
    med=(fbm(qm,P_['medf'],3,97.7)-0.5)*2
    med_amp=P_['meda']*(1-0.25*headtop+0.15*belly)
    height+=med_amp*np.tanh(1.35*med)*ss(0.02,0.05,height)
    ridge=1-np.abs(2*fbm(qm,P_['medf']*0.72,3,55.3)-1)
    height+=0.014*ss(0.58,0.96,ridge)*ss(0.02,0.05,height)*(1-0.3*headtop)
    subn=(fbm(q,5.2,3,83.1)-0.5)*2
    height+=0.005*np.tanh(1.1*subn)*ss(0.02,0.05,height)
    # wide shallow creases only
    rn=fbm(q,P_['freq']*2.6,3,31.9); crease=np.exp(-(((rn-0.5)/P_['cw'])**2))
    height=np.maximum(height-P_['cd']*crease,0.006)
    offset=(-0.006 if VAR in ('D','E') else -0.016)*(1-T)+height*(T**1.35 if VAR in ('D','E') else T)
    shell=P+N*offset[:,None]
    if VAR in ('D','E'):
        adj2=[[] for _ in range(len(shell))]
        for a,b,c in sub:
            adj2[a]+=[b,c]; adj2[b]+=[a,c]; adj2[c]+=[a,b]
        for it in range(16):
            new=shell.copy()
            for i in range(len(shell)):
                if T[i]>=0.8 or not adj2[i]: continue
                w=0.42*(1-T[i])
                new[i]=shell[i]+w*(shell[adj2[i]].mean(0)-shell[i])
            shell=new
        print('boundary feather smoothing done')
    # cream vertex colour, bright valley
    t_h=ss(0.06,0.92,np.clip(height/0.085,0,1))
    valley=np.array([0.815,0.675,0.515]); crest=np.array([1.0,0.965,0.885])
    col=valley[None,:]*(1-t_h[:,None])+crest[None,:]*t_h[:,None]
    micro=0.965+0.055*fbm(P,26.0,2,61.7); col*=micro[:,None]
    col*=(1-0.05*crease)[:,None]
    tb=ss(0.0,0.18,T); col=VC*(1-tb[:,None])+col*tb[:,None]
    print('FUR21 verts',len(shell),'faces',len(sub),'height min/med/max',
          round(float(height.min()),4),round(float(np.median(height)),4),round(float(height.max()),4))
    return shell,sub,col

def obj_hash(name):
    m=bpy.data.objects[name].data; co=np.empty(len(m.vertices)*3); m.vertices.foreach_get('co',co)
    return hashlib.sha256(co.tobytes()).hexdigest()

def make_material_and_bake(fobj):
    mat=bpy.data.materials.new('FurMatV21'); mat.use_nodes=True; nt=mat.node_tree
    fobj.data.materials.append(mat)
    bsdf=nt.nodes['Principled BSDF']
    vc=nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name='Color'
    coord=nt.nodes.new('ShaderNodeTexCoord')
    noise=nt.nodes.new('ShaderNodeTexNoise'); noise.inputs['Scale'].default_value=14.0
    noise.inputs['Detail'].default_value=5.0; noise.inputs['Roughness'].default_value=0.65
    if 'Distortion' in noise.inputs: noise.inputs['Distortion'].default_value=0.45
    nt.links.new(coord.outputs['Object'],noise.inputs['Vector'])
    vor=nt.nodes.new('ShaderNodeTexVoronoi'); vor.feature='DISTANCE_TO_EDGE'
    vor.inputs['Scale'].default_value=16.0; vor.inputs['Randomness'].default_value=1.0
    nt.links.new(coord.outputs['Object'],vor.inputs['Vector'])
    ramp_edge=nt.nodes.new('ShaderNodeValToRGB')
    ramp_edge.color_ramp.elements[0].position=0.0; ramp_edge.color_ramp.elements[0].color=(0.88,0.845,0.80,1)
    ramp_edge.color_ramp.elements[1].position=0.06; ramp_edge.color_ramp.elements[1].color=(1,1,1,1)
    nt.links.new(vor.outputs['Distance'],ramp_edge.inputs['Fac'])
    ramp_fiber=nt.nodes.new('ShaderNodeValToRGB')
    ramp_fiber.color_ramp.elements[0].position=0.30; ramp_fiber.color_ramp.elements[0].color=(0.955,0.945,0.93,1)
    ramp_fiber.color_ramp.elements[1].position=0.70; ramp_fiber.color_ramp.elements[1].color=(1.03,1.02,1.0,1)
    nt.links.new(noise.outputs['Fac'],ramp_fiber.inputs['Fac'])
    mix1=nt.nodes.new('ShaderNodeMixRGB'); mix1.blend_type='MULTIPLY'; mix1.inputs['Fac'].default_value=1.0
    nt.links.new(vc.outputs['Color'],mix1.inputs['Color1']); nt.links.new(ramp_fiber.outputs['Color'],mix1.inputs['Color2'])
    mix2=nt.nodes.new('ShaderNodeMixRGB'); mix2.blend_type='MULTIPLY'; mix2.inputs['Fac'].default_value=1.0
    nt.links.new(mix1.outputs['Color'],mix2.inputs['Color1']); nt.links.new(ramp_edge.outputs['Color'],mix2.inputs['Color2'])
    nt.links.new(mix2.outputs['Color'],bsdf.inputs['Base Color'])
    bump=nt.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value=0.5; bump.inputs['Distance'].default_value=0.012
    mixh=nt.nodes.new('ShaderNodeMixRGB'); mixh.blend_type='ADD'; mixh.inputs['Fac'].default_value=0.5
    nt.links.new(noise.outputs['Fac'],mixh.inputs['Color1']); nt.links.new(vor.outputs['Distance'],mixh.inputs['Color2'])
    nt.links.new(mixh.outputs['Color'],bump.inputs['Height']); nt.links.new(bump.outputs['Normal'],bsdf.inputs['Normal'])
    scene=bpy.context.scene; scene.render.engine='CYCLES'; scene.cycles.samples=16; scene.render.bake.margin=16
    bpy.context.view_layer.objects.active=fobj
    bpy.ops.object.select_all(action='DESELECT'); fobj.select_set(True)
    hidden=[]
    for o in bpy.data.objects:
        if o is not fobj and o.type=='MESH': o.hide_render=True; hidden.append(o)
    fur_img=bpy.data.images.new('FurTexV21',1024,1024)
    tn=nt.nodes.new('ShaderNodeTexImage'); tn.image=fur_img; nt.nodes.active=tn
    scene.render.bake.use_pass_direct=False; scene.render.bake.use_pass_indirect=False; scene.render.bake.use_pass_color=True
    bpy.ops.object.bake(type='DIFFUSE')
    px=np.empty(1024*1024*4,dtype=np.float32); fur_img.pixels.foreach_get(px); px=px.reshape(-1,4)
    bad=px[:,:3].max(1)<0.08; px[bad]=[0.95,0.90,0.82,1]; fur_img.pixels.foreach_set(px.ravel())
    fur_img.filepath_raw=f'{OUT}/fur-v21-color.png'; fur_img.file_format='PNG'; fur_img.save()
    nrm_img=bpy.data.images.new('FurNormalV21',1024,1024,alpha=False)
    nrm_img.colorspace_settings.name='Non-Color'
    tn2=nt.nodes.new('ShaderNodeTexImage'); tn2.image=nrm_img; nt.nodes.active=tn2
    scene.render.bake.normal_space='TANGENT'; bpy.ops.object.bake(type='NORMAL')
    px=np.empty(1024*1024*4,dtype=np.float32); nrm_img.pixels.foreach_get(px); px=px.reshape(-1,4)
    bad=px[:,:3].max(1)<0.08; px[bad]=[0.5,0.5,1.0,1]; nrm_img.pixels.foreach_set(px.ravel())
    nrm_img.filepath_raw=f'{OUT}/fur-v21-normal.png'; nrm_img.file_format='PNG'; nrm_img.save()
    for o in hidden: o.hide_render=False
    for nd in list(nt.nodes): nt.nodes.remove(nd)
    out_n=nt.nodes.new('ShaderNodeOutputMaterial'); b2=nt.nodes.new('ShaderNodeBsdfPrincipled')
    tc=nt.nodes.new('ShaderNodeTexImage'); tc.image=fur_img; nt.links.new(tc.outputs['Color'],b2.inputs['Base Color'])
    tnn=nt.nodes.new('ShaderNodeTexImage'); tnn.image=nrm_img; tnn.image.colorspace_settings.name='Non-Color'
    nmap=nt.nodes.new('ShaderNodeNormalMap'); nmap.inputs['Strength'].default_value=0.85
    nt.links.new(tnn.outputs['Color'],nmap.inputs['Color']); nt.links.new(nmap.outputs['Normal'],b2.inputs['Normal'])
    b2.inputs['Roughness'].default_value=1.0
    if 'Sheen Weight' in b2.inputs: b2.inputs['Sheen Weight'].default_value=0.6
    if 'Sheen Roughness' in b2.inputs: b2.inputs['Sheen Roughness'].default_value=0.5
    if 'Specular IOR Level' in b2.inputs: b2.inputs['Specular IOR Level'].default_value=0.15
    nt.links.new(b2.outputs['BSDF'],out_n.inputs['Surface'])
    fur_img.pack(); nrm_img.pack()
    return mat

def setup_render(res=560,samples=32):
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
    scene.render.engine='CYCLES'; scene.cycles.device='CPU'; scene.cycles.samples=samples
    scene.render.resolution_x=res; scene.render.resolution_y=res
    return scene,cam
def render(scene,cam,name,loc,target=(0,0,0),res=None,samples=None):
    if res: scene.render.resolution_x=res[0]; scene.render.resolution_y=res[1]
    if samples: scene.cycles.samples=samples
    cam.location=loc; cam.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    scene.render.filepath=f'{OUT}/{name}.png'; bpy.ops.render.render(write_still=True); print('rendered',name)

# ---------- main ----------
bpy.ops.wm.open_mainfile(filepath=f'{BASE}/sheep-refine-bell{PCT}.blend')
for im in bpy.data.images:
    try: im.reload()
    except Exception: pass
frozen_names=('geometry_0','ChestPatch','Bell','BellCrown','BellRing','BellStrap','BellClapper')
frozen_before={n:obj_hash(n) for n in frozen_names}
old=bpy.data.objects['FurV20']
old_uv=None
if old.data.uv_layers:
    uv=old.data.uv_layers[0].data; old_uv=np.empty(len(uv)*2,dtype=np.float32); uv.foreach_get('uv',old_uv)
shell,faces,col=build_fur()
print('shell verts vs FurV20',len(shell),len(old.data.vertices))
fmesh=bpy.data.meshes.new('FurV21'); fmesh.from_pydata([tuple(p) for p in shell],[],faces); fmesh.update()
print('shell faces vs FurV20',len(fmesh.polygons),len(old.data.polygons))
fobj=bpy.data.objects.new('FurV21',fmesh); bpy.context.scene.collection.objects.link(fobj)
ca=fmesh.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
carr=np.ones((len(shell),4),dtype=np.float32); carr[:,:3]=col.astype(np.float32)
ca.data.foreach_set('color',carr.ravel())
if old_uv is not None and len(old_uv)==len(fmesh.loops)*2:
    layer=fmesh.uv_layers.new(name='UVMap'); layer.data.foreach_set('uv',old_uv)
    print('UV copied from FurV20 loops',len(fmesh.loops))
else:
    bpy.context.view_layer.objects.active=fobj
    bpy.ops.object.select_all(action='DESELECT'); fobj.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0.002)
    bpy.ops.object.mode_set(mode='OBJECT')
    print('UV smart-projected loops',len(fmesh.loops))
for p in fmesh.polygons: p.use_smooth=True
mat=make_material_and_bake(fobj)
bpy.data.objects.remove(old,do_unlink=True)
for n,h in frozen_before.items(): assert obj_hash(n)==h, f'FROZEN CHANGED {n}'
print('FROZEN-OK variant',VAR,'pct',PCT)
if MODE=='variant':
    scene,cam=setup_render(560,32)
    render(scene,cam,f'var{VAR}-front',(0,-4,0.15))
    render(scene,cam,f'var{VAR}-oblique',(2.6,-2.88,1.68))
    render(scene,cam,f'var{VAR}-side',(3.2,-0.685,-0.47),(0,-0.685,-0.47))
    render(scene,cam,f'var{VAR}-headtop',(0.9,-1.7,1.55),(0,-0.25,0.45))
    render(scene,cam,f'var{VAR}-detail',(1.35,-1.55,0.75),(0.15,-0.35,-0.15))
    render(scene,cam,f'var{VAR}-chest',(0.85,-1.65,-0.05),(0,-0.685,-0.355))
    render(scene,cam,f'var{VAR}-belly',(1.15,-1.5,-1.35),(0,-0.05,-0.5))
    bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/variant{VAR}-bell{PCT}.blend')
elif MODE=='final':
    bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/sheep-refine-v21-bell{PCT}.blend')
    bpy.ops.export_scene.gltf(filepath=f'{OUT}/sheep-source-v21-bell{PCT}.glb',export_format='GLB',export_image_format='JPEG')
    print('SOURCE-DONE',PCT,os.path.getsize(f'{OUT}/sheep-source-v21-bell{PCT}.glb'))
print('DONE',MODE,VAR,PCT)
