import bpy,math,random,os
from mathutils import Vector
random.seed(20270102)
W="/home/hatch/workspace/yang-route-d-slice-001/work"
Q=f"{W}/quaternius/glTF"
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
# --- terrain ---
def road_x(y): return 3.2*math.sin(y*0.16)
def height(x,y):
    h=0.55*math.sin(x*0.22+1.3)*math.cos(y*0.19)+0.35*math.sin(x*0.53)*math.sin(y*0.41+2.0)+0.9*max(0,(y-8)/14)**2*2.2
    d=abs(x-road_x(y))
    road_h=0.25*math.sin(y*0.3)+0.9*max(0,(y-8)/14)**2*2.2
    t=min(1,max(0,(d-1.6)/2.6)); t=t*t*(3-2*t)
    return road_h*(1-t)+h*t, d
NX,NY=110,80; SX,SY=52,38
verts=[];cols=[];faces=[]
for j in range(NY+1):
    for i in range(NX+1):
        x=-SX/2+SX*i/NX; y=-SY/2+SY*j/NY; h,d=height(x,y); verts.append((x,y,h))
        n=0.5+0.5*math.sin(x*1.7+y*2.3)*math.sin(x*0.6-y*1.1)
        g=(0.05+0.04*n,0.30+0.10*n,0.04+0.03*n)  # spring green layers
        if h>1.6: g=(0.10,0.38,0.08)
        road=(0.52,0.36,0.17)
        t=min(1,max(0,(d-1.35)/0.9)); t=t*t*(3-2*t)
        cols.append(tuple(road[k]*(1-t)+g[k]*t for k in range(3))+(1,))
for j in range(NY):
    for i in range(NX):
        a=j*(NX+1)+i; faces.append((a,a+1,a+NX+2,a+NX+1))
me=bpy.data.meshes.new("Terrain"); me.from_pydata(verts,[],faces); me.update()
ca=me.color_attributes.new(name="Col",type='FLOAT_COLOR',domain='POINT')
for i,c in enumerate(cols): ca.data[i].color=c
terr=bpy.data.objects.new("Terrain",me); sc.collection.objects.link(terr)
mat=bpy.data.materials.new("TerrainMat"); mat.use_nodes=True
bsdf=mat.node_tree.nodes["Principled BSDF"]; bsdf.inputs["Roughness"].default_value=0.95
vc=mat.node_tree.nodes.new("ShaderNodeVertexColor"); mat.node_tree.links.new(vc.outputs["Color"],bsdf.inputs["Base Color"])
me.materials.append(mat)
# --- import helper ---
def imp(path,loc,scale=1.0,rot=0.0,name=None):
    before=set(bpy.context.scene.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    new=[o for o in bpy.context.scene.objects if o not in before]
    root=[o for o in new if o.parent is None]
    for o in root:
        o.location=Vector(loc); o.scale=(scale,scale,scale); o.rotation_euler[2]=rot
        if name: o.name=name
    return new
def ground(x,y): return height(x,y)[0]
# vegetation scatter avoiding road
placed=[]
def scatter(files,count,smin,smax,margin=2.6):
    n=0;tries=0
    while n<count and tries<count*30:
        tries+=1; x=random.uniform(-24,24); y=random.uniform(-17,17)
        if abs(x-road_x(y))<margin: continue
        if y<-13 and abs(x+9)<6: continue
        if any((x-px)**2+(y-py)**2<1.2 for px,py in placed): continue
        placed.append((x,y)); imp(f"{Q}/{random.choice(files)}",(x,y,ground(x,y)-0.05),random.uniform(smin,smax),random.uniform(0,6.28)); n+=1
    return n
print("trees",scatter([f"CommonTree_{i}.gltf" for i in range(1,6)],26,0.9,1.5,3.4))
print("pines",scatter([f"Pine_{i}.gltf" for i in range(1,6)],7,0.9,1.4,3.4))
print("bush",scatter(["Plant_1.gltf","Plant_7.gltf"],36,0.7,1.1,2.4))
print("rocks",scatter([f"Pebble_Round_{i}.gltf" for i in range(1,6)],22,1.2,2.6,2.2))
print("grass",scatter(["Grass_Wispy_Tall.gltf","Grass_Common_Tall.gltf","Grass_Wispy_Short.gltf"],340,0.4,0.75,1.7))
print("flowers",scatter(["Flower_3_Group.gltf","Flower_4_Group.gltf","Clover_1.gltf","Fern_1.gltf"],50,0.45,0.7,1.8))
# --- far mountains: layered ridges ---
def ridge(y0,hmax,color,seed):
    vs=[];fs=[];N=60
    for i in range(N+1):
        x=-70+140*i/N; h=hmax*(0.55+0.45*math.sin(i*0.55+seed)*math.sin(i*0.23+seed*2))
        vs.append((x,y0,-1)); vs.append((x,y0+6,h))
    for i in range(N): a=2*i; fs.append((a,a+2,a+3,a+1))
    m=bpy.data.meshes.new("Ridge"); m.from_pydata(vs,[],fs); m.update()
    o=bpy.data.objects.new("FarMountain",m); sc.collection.objects.link(o)
    mt=bpy.data.materials.new("RidgeMat"); mt.use_nodes=True
    b=mt.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value=color+(1,); b.inputs["Roughness"].default_value=1
    m.materials.append(mt)
ridge(30,9,(0.10,0.28,0.24),1.7); ridge(44,14,(0.20,0.38,0.48),4.1)
# --- sheep / crate / spring read-only originals (copies in scene) ---
sy=-4.0; sx=road_x(sy)
imp("/home/hatch/workspace/yang-v10-action-final-001/frozen-v10/sheep_hunyuan_v10_game.glb",(sx,sy,ground(sx,sy)),1.0,0.5,"SheepV10")
imp("/home/hatch/workspace/yang-s1-001/work/assets/crate.glb",(sx+2.2,sy+1.2,ground(sx+2.2,sy+1.2)),0.9,0.4,"Crate")
imp("/home/hatch/workspace/yang-s1-001/work/assets/spring.glb",(sx-2.3,sy+2.0,ground(sx-2.3,sy+2.0)),0.9,-0.3,"Spring")
for o in sc.objects:
    if o.type=='MESH': print("OBJ",o.name,tuple(round(v,2) for v in o.dimensions),len(o.data.polygons))
# --- light/sky ---
w=bpy.data.worlds.new("Sky"); sc.world=w; w.use_nodes=True
bg=w.node_tree.nodes["Background"]; bg.inputs[0].default_value=(0.62,0.80,1.0,1); bg.inputs[1].default_value=0.9
sun=bpy.data.objects.new("Sun",bpy.data.lights.new("S",'SUN')); sc.collection.objects.link(sun)
sun.rotation_euler=(math.radians(48),0,math.radians(35)); sun.data.energy=3.2; sun.data.color=(1,0.92,0.80)
sc.render.engine='CYCLES'; sc.cycles.samples=24; sc.cycles.device='CPU'
sc.view_settings.view_transform='Standard'
sc.render.resolution_x=960; sc.render.resolution_y=540
cam=bpy.data.objects.new("Cam",bpy.data.cameras.new("C")); sc.collection.objects.link(cam); sc.camera=cam
def shot(name,loc,target):
    cam.location=loc; d=Vector(target)-Vector(loc); cam.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
    sc.render.filepath=f"{W}/{name}.png"; bpy.ops.render.render(write_still=True); print("SHOT",name)
shot("main",(sx-9,-21,11),(sx+1,5,1.0))
shot("side",(16,-6,6),(0,2,1))
shot("close",(sx-3.2,sy-4.5,2.2),(sx,sy,0.7))
shot("far",(0,-30,16),(0,14,2))
for nm in ["Crate","Spring"]:
    o=bpy.data.objects.get(nm)
    if o and o.type=='MESH':
        bpy.context.view_layer.objects.active=o
        m=o.modifiers.new("dec",'DECIMATE'); m.ratio=8000/max(1,len(o.data.polygons))
        bpy.ops.object.modifier_apply(modifier=m.name)
bpy.ops.wm.save_as_mainfile(filepath=f"{W}/route-d-slice.blend")
bpy.ops.export_scene.gltf(filepath=f"{W}/route-d-slice.glb",export_format='GLB',export_apply=True)
print("EXPORTED",os.path.getsize(f"{W}/route-d-slice.glb"))
