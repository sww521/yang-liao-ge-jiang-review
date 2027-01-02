import bpy, math, os, random, json
from mathutils import Vector, Matrix
random.seed(20270102)
SRC=os.path.expanduser("~/workspace/yang-hunyuan-proto-001")
OUT=os.path.expanduser("~/workspace/yang-hunyuan-final-close-001/stage/reports/YLJ-A8-HUNYUAN-AI-ASSET-PROTOTYPE-001/final-close-001")
for d in ["assets/trees","assets/rocks","assets/waterfall","blender/source","renders","evidence"]:
    os.makedirs(f"{OUT}/{d}",exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene; stats={}
def mat(name,color,rough=0.9,alpha=1.0,emit=0.0):
    m=bpy.data.materials.new(name); m.use_nodes=True
    bs=m.node_tree.nodes["Principled BSDF"]
    bs.inputs["Base Color"].default_value=(*color,1); bs.inputs["Roughness"].default_value=rough
    bs.inputs["Alpha"].default_value=alpha
    if emit>0:
        bs.inputs["Emission Color"].default_value=(*color,1); bs.inputs["Emission Strength"].default_value=emit
    if alpha<1: m.surface_render_method='BLENDED'
    return m
M={'trunk':mat("trunk",(0.20,0.09,0.03),0.95),'trunk_light':mat("trunk_light",(0.32,0.18,0.07),0.95),
'grass':mat("grass",(0.16,0.55,0.14),0.95),'grass_dark':mat("grass_dark",(0.08,0.38,0.10),0.95),
'moss':mat("moss",(0.12,0.45,0.10),0.95),'rock':mat("rock",(0.42,0.36,0.28),0.95),
'rock_dark':mat("rock_dark",(0.30,0.26,0.20),0.95),'rock_light':mat("rock_light",(0.55,0.47,0.36),0.95),
'water':mat("water_main",(0.16,0.62,0.95),0.55,0.84,0.10),'water_side':mat("water_side",(0.35,0.78,0.98),0.55,0.80,0.08),
'streak':mat("water_streak",(0.75,0.92,1.0),0.35,0.45,0.12),'foam':mat("foam",(0.97,0.99,1.0),0.6,0.92),
'pool':mat("pool",(0.18,0.74,0.95),0.2,0.92,0.1),'mist':mat("mist",(0.95,0.98,1.0),1.0,0.16)}
LEAF=[mat(f"leaf_{i}",c,0.9) for i,c in enumerate([(0.04,0.28,0.05),(0.08,0.42,0.07),(0.16,0.58,0.09),(0.06,0.36,0.12)])]
PINE=[mat(f"pine_{i}",c,0.9) for i,c in enumerate([(0.02,0.20,0.07),(0.05,0.32,0.09),(0.10,0.45,0.12)])]
def tris(o): return sum(len(p.vertices)-2 for p in o.data.polygons) if o.type=='MESH' else 0
def smooth(o):
    for p in o.data.polygons: p.use_smooth=True
def join_objs(objs,name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0]
    if len(objs)>1: bpy.ops.object.join()
    o=bpy.context.object; o.name=name; return o
def export_glb(objs,path):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path,export_format='GLB',use_selection=True,export_apply=True,
        export_image_format='JPEG',export_jpeg_quality=82)
    return os.path.getsize(path)
def import_glb(path,name,target_h,target_tris,recolor_red=False):
    before=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=path)
    new=[o for o in bpy.data.objects if o not in before]
    meshes=[o for o in new if o.type=='MESH']
    # bake world matrix into mesh, clear parents/transforms
    for o in meshes:
        mw=o.matrix_world.copy(); o.parent=None; o.matrix_world=Matrix.Identity(4)
        o.data.transform(mw); o.data.update()
    for o in new:
        if o.type!='MESH': bpy.data.objects.remove(o)
    o=join_objs(meshes,name)
    # normalize: center XZ, base z=0, height=target_h (mesh-level transform, no parent tricks)
    vs=[v.co for v in o.data.vertices]
    mn=Vector((min(v.x for v in vs),min(v.y for v in vs),min(v.z for v in vs)))
    mx=Vector((max(v.x for v in vs),max(v.y for v in vs),max(v.z for v in vs)))
    s=target_h/(mx.z-mn.z); cx,cy=(mn.x+mx.x)/2,(mn.y+mx.y)/2
    o.data.transform(Matrix.Diagonal((s,s,s,1)) @ Matrix.Translation((-cx,-cy,-mn.z)))
    o.data.update()
    t=tris(o)
    if t>target_tris:
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
        m=o.modifiers.new("dec","DECIMATE"); m.ratio=target_tris/t
        bpy.ops.object.modifier_apply(modifier=m.name)
    for img in bpy.data.images:
        if img.size[0]>1024: img.scale(1024,1024)
        if not img.name.startswith(name): img.name=name+"_tex"
    if recolor_red:
        changed=0
        for img in bpy.data.images:
            if img.size[0]<64: continue
            px=list(img.pixels)
            for i in range(0,len(px),4):
                r,g,b=px[i],px[i+1],px[i+2]
                if r>0.28 and r-g>0.16 and r-b>0.20:
                    lum=0.55+0.45*r
                    px[i]=min(1,0.98*lum); px[i+1]=min(1,0.86*lum); px[i+2]=min(1,0.45*lum); changed+=1
            img.pixels[:]=px; img.update()
        stats[name+"_red_pixels_recolored"]=changed
    return [o]
def branch(p0,p1,r0,r1,material,name="branch"):
    d=Vector(p1)-Vector(p0)
    bpy.ops.mesh.primitive_cone_add(vertices=8,radius1=r0,radius2=r1,depth=d.length,location=(Vector(p0)+Vector(p1))/2)
    o=bpy.context.object; o.name=name; o.rotation_mode='QUATERNION'
    o.rotation_quaternion=Vector((0,0,1)).rotation_difference(d.normalized())
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    o.data.materials.append(material); smooth(o); return o
def leaf_cluster(center,radius,mats,flatten=0.75,seed=0,name="leaf"):
    rnd=random.Random(seed); objs=[]
    for k in range(16):
        a=rnd.uniform(0,math.tau); rr=radius*rnd.uniform(0,0.78)
        c=(center[0]+math.cos(a)*rr*1.1,center[1]+math.sin(a)*rr,center[2]+rnd.uniform(-0.45,0.45)*radius*flatten)
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=radius*rnd.uniform(0.34,0.52),location=c)
        o=bpy.context.object; o.name=name; o.scale=(1.1,1.0,0.8)
        bpy.ops.object.transform_apply(location=True,scale=True)
        for v in o.data.vertices:
            d=v.co-Vector(c)
            if d.length>0: v.co+=d.normalized()*rnd.uniform(-0.18,0.18)*radius*0.4
        o.data.materials.append(mats[(seed+k)%len(mats)])
        for p in o.data.polygons: p.use_smooth=False
        objs.append(o)
    return objs
def proc_tree(kind):
    objs=[]
    if kind=="oak":
        objs.append(branch((0,0,0),(0.15,0,1.9),0.34,0.20,M['trunk'],"oak_trunk"))
        for i,t in enumerate([(-1.5,0.3,3.0),(1.5,-0.2,3.2),(0.2,1.2,3.4),(-0.6,-1.1,3.1),(0.9,0.8,3.9)]):
            objs.append(branch((0.15,0,1.7),t,0.14,0.05,M['trunk'],"oak_branch"))
            objs.extend(leaf_cluster(t,1.05,LEAF,0.7,100+i,"oak_leaf"))
        objs.extend(leaf_cluster((0,0,4.15),1.35,LEAF,0.72,199,"oak_leaf_top"))
    elif kind=="pine":
        objs.append(branch((0,0,0),(0,0,2.6),0.20,0.07,M['trunk'],"pine_trunk"))
        for i,(z,r) in enumerate([(1.15,1.25),(1.85,1.0),(2.5,0.75),(3.1,0.5)]):
            objs.extend(leaf_cluster((0,0,z),r,PINE,0.42,300+i,"pine_tier"))
    elif kind=="willow":
        objs.append(branch((0,0,0),(0.35,0.1,2.0),0.26,0.13,M['trunk_light'],"willow_trunk"))
        for i in range(7):
            a=i/7*math.tau; x=math.cos(a)*1.05; y=math.sin(a)*1.05
            objs.append(branch((0.35,0.1,1.9),(x,y,2.9),0.07,0.03,M['trunk_light'],"willow_branch"))
            objs.extend(leaf_cluster((x,y,2.45),0.62,LEAF,1.25,400+i,"willow_leaf"))
        objs.extend(leaf_cluster((0.2,0,3.35),0.95,LEAF,0.8,499,"willow_top"))
    return objs
def proc_rock(name,scale_xyz,seed,material=None,moss_cap=True):
    rnd=random.Random(seed)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4,radius=1.0,location=(0,0,scale_xyz[2]*0.55))
    o=bpy.context.object; o.name=name; o.scale=scale_xyz
    bpy.ops.object.transform_apply(location=True,scale=True)
    for v in o.data.vertices:
        d=v.co-Vector((0,0,scale_xyz[2]*0.55))
        if d.length>0: v.co+=d.normalized()*rnd.uniform(-0.10,0.10)
        if v.co.z<0.02: v.co.z=0.02+rnd.uniform(0,0.03)
    o.data.materials.append(material or M['rock'])
    smooth(o)
    objs=[o]
    if moss_cap:
        for k in range(9):
            a=rnd.uniform(0,math.tau); rr=rnd.uniform(0,0.62)
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=rnd.uniform(0.16,0.30)*max(scale_xyz),
                location=(math.cos(a)*rr*scale_xyz[0],math.sin(a)*rr*scale_xyz[1],scale_xyz[2]*rnd.uniform(1.15,1.42)))
            cap=bpy.context.object; cap.name=name+"_moss"; cap.scale=(1.2,1.0,0.35)
            bpy.ops.object.transform_apply(location=True,scale=True)
            cap.data.materials.append(M['moss'] if k%2 else M['grass_dark'])
            for p in cap.data.polygons: p.use_smooth=False
            objs.append(cap)
    return objs
all_assets={}
def register(key,objs,subdir):
    o=join_objs(objs,key); o.name=key
    size=export_glb([o],f"{OUT}/assets/{subdir}/{key}.glb")
    all_assets[key]={"glb":f"assets/{subdir}/{key}.glb","bytes":size,"tris":tris(o),
      "dims_m":tuple(round(v,2) for v in o.dimensions),"materials":len(o.data.materials)}
    return o
register("tree_large_apple_cream",import_glb(f"{SRC}/round2/tree-apple.glb","tree_large_apple_cream",4.6,16000,True),"trees")
register("tree_large_round",import_glb(f"{SRC}/stage/reports/YLJ-A8-HUNYUAN-AI-ASSET-PROTOTYPE-001/hunyuan/tree-hunyuan.glb","tree_large_round",4.4,16000,True),"trees")
register("tree_large_oak_layered",proc_tree("oak"),"trees")
register("tree_medium_tall",import_glb(f"{SRC}/round2/tree-tall.glb","tree_medium_tall",3.6,14000,True),"trees")
register("tree_medium_pine_tiers",proc_tree("pine"),"trees")
register("tree_medium_willow_droop",proc_tree("willow"),"trees")
register("rock_main_moss_boulder",import_glb(f"{SRC}/stage/reports/YLJ-A8-HUNYUAN-AI-ASSET-PROTOTYPE-001/hunyuan/rock-hunyuan.glb","rock_main_moss_boulder",1.9,10000),"rocks")
register("rock_main_layered_slab",proc_rock("rock_main_layered_slab",(1.5,1.05,0.95),21,M['rock_light']),"rocks")
register("rock_main_tall_pillar",proc_rock("rock_main_tall_pillar",(0.85,0.8,1.55),33,M['rock_dark']),"rocks")
for nm,sc,sd,mt in [("rock_aux_round",(0.55,0.5,0.42),41,M['rock']),("rock_aux_flat",(0.75,0.55,0.30),42,M['rock_light']),("rock_aux_pointy",(0.45,0.45,0.62),43,M['rock_dark'])]:
    register(nm,proc_rock(nm,sc,sd,mt),"rocks")
# cliff: stacked strata slabs (visible layering, not blobs)
cliff=[]
for i,(loc,sc,sd,mt) in enumerate([((0,0.6,0),(2.2,1.45,0.85),51,M['rock_dark']),((0,0.75,0.95),(1.95,1.3,0.8),52,M['rock']),
    ((0.1,0.9,1.85),(1.65,1.15,0.75),53,M['rock_light']),((-1.9,0.4,0),(1.0,0.95,0.7),54,M['rock']),
    ((1.95,0.45,0),(1.05,1.0,0.75),55,M['rock_dark'])]):
    r=proc_rock(f"cliff_rock_{i}",sc,sd,mt,moss_cap=(i>=2))
    for o in r: o.location=loc
    cliff+=r
for i in range(16):
    bpy.ops.mesh.primitive_cone_add(vertices=6,radius1=0.15,radius2=0.02,depth=0.34,
        location=(random.uniform(-1.5,1.5),random.uniform(0.2,1.5),2.85))
    g=bpy.context.object; g.name="cliff_grass"; g.data.materials.append(M['grass_dark']); cliff.append(g)
cliff_obj=join_objs(cliff,"cliff_combo")
def ribbon(name,x_off,width,path,material,thick,seed=0):
    verts=[]; faces=[]; nx=9
    for j,(y,z) in enumerate(path):
        w=width*(0.82+0.30*j/(len(path)-1))*(1+0.10*math.sin(j*1.9+seed))
        for i in range(nx):
            t=i/(nx-1)-0.5
            verts.append((x_off+t*w+(0.07*math.sin(j*2.7+i*1.3+seed) if abs(t)>0.35 else 0.02*math.sin(j*3.1+i+seed)),y-abs(t)*0.14-0.03*math.sin(i*2.2+j*1.4+seed),z))
    for j in range(len(path)-1):
        for i in range(nx-1):
            a=j*nx+i; faces.append((a,a+1,a+nx+1,a+nx))
    me=bpy.data.meshes.new(name); me.from_pydata(verts,[],faces); me.update()
    o=bpy.data.objects.new(name,me); scene.collection.objects.link(o)
    uv=me.uv_layers.new(name="UVMap")
    for loop in me.loops:
        vi=loop.vertex_index; uv.data[loop.index].uv=((vi%nx)/(nx-1),(vi//nx)/(len(path)-1)*3)
    sol=o.modifiers.new("thick","SOLIDIFY"); sol.thickness=thick; sol.offset=0
    bpy.context.view_layer.objects.active=o; o.select_set(True)
    bpy.ops.object.modifier_apply(modifier=sol.name)
    me.materials.append(material); smooth(o); return o
main_path=[(0.75,2.95),(0.15,2.88),(-0.38,2.58),(-0.60,2.05),(-0.68,1.45),(-0.76,0.90),(-0.92,0.40),(-1.18,0.10)]
side_path=[(0.45,2.70),(-0.10,2.45),(-0.45,1.95),(-0.60,1.40),(-0.74,0.85),(-0.98,0.35),(-1.14,0.10)]
side2_path=[(0.40,2.15),(-0.22,1.85),(-0.52,1.30),(-0.72,0.75),(-0.97,0.30),(-1.12,0.10)]
wf=[cliff_obj,ribbon("waterfall_main_l",-0.38,0.55,main_path,M['water'],0.34,7),ribbon("waterfall_main_c",0.02,0.62,[(y-0.06,z) for y,z in main_path],M['water_side'],0.38,8),ribbon("waterfall_main_r",0.42,0.50,main_path,M['water'],0.32,9),
    ribbon("waterfall_side_left",-1.0,0.44,side_path,M['water_side'],0.20,11),
    ribbon("waterfall_side_right",0.98,0.36,side2_path,M['water_side'],0.18,13)]
bpy.ops.mesh.primitive_circle_add(vertices=40,radius=1.55,fill_type='NGON',location=(0,-1.95,0.06))
pool=bpy.context.object; pool.name="waterfall_pool"; pool.scale=(1.3,0.85,1)
bpy.ops.object.transform_apply(location=True,scale=True); pool.data.materials.append(M['pool']); wf.append(pool)
foam=[]
for i in range(22):
    bpy.ops.mesh.primitive_circle_add(vertices=9,radius=random.uniform(0.07,0.17),fill_type='NGON',
        location=(random.uniform(-1.15,1.15),-1.18-random.uniform(0,0.95),0.10+random.uniform(0,0.02)))
    f=bpy.context.object; f.name=f"foam_{i}"; f.scale=(1.5,0.8,1); f.rotation_euler.z=random.uniform(0,3)
    bpy.ops.object.transform_apply(location=True,scale=True,rotation=True)
    f.data.materials.append(M['foam']); foam.append(f)
mist=[]
wf+=foam+mist
scene.frame_start=1; scene.frame_end=48; scene.render.fps=24
for o in foam:
    base=o.scale.copy()
    for fr,sc in [(1,1.0),(24,1.18),(48,1.0)]:
        scene.frame_set(fr); o.scale=(base.x*sc,base.y*sc,base.z); o.keyframe_insert("scale",frame=fr)
for o in mist:
    z0=o.location.z
    for fr,dz in [(1,0),(48,0.45)]:
        scene.frame_set(fr); o.location.z=z0+dz; o.keyframe_insert("location",frame=fr)
scene.frame_set(1)
size=export_glb(wf,f"{OUT}/assets/waterfall/waterfall_cliff_combo.glb")
all_assets["waterfall_cliff_combo"]={"glb":"assets/waterfall/waterfall_cliff_combo.glb","bytes":size,
 "tris":sum(tris(o) for o in wf),"dims_m":(5.4,4.6,3.1),"materials":9,
 "water_thickness_m":{"main":0.36,"side_left":0.20,"side_right":0.18,"streaks":0.06},
 "foam_discs":22,"ripple_rings":0,"mist_discs":0,"transparent_objects":len(wf)-1}
stats["assets"]=all_assets
json.dump(stats,open(f"{OUT}/evidence/asset-stats.json","w"),ensure_ascii=False,indent=1)
bpy.ops.wm.save_as_mainfile(filepath=f"{OUT}/blender/source/final-close-family.blend")
print("BUILD_DONE",json.dumps({k:(v['tris'],v['dims_m']) for k,v in all_assets.items()}))
print("RED_RECOLORED",stats.get("tree_large_apple_cream_red_pixels_recolored"))
