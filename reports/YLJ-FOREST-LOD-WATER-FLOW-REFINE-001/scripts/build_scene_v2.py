import bpy, bmesh, os, math, random, json
from mathutils import Vector
WORK=os.path.expanduser("~/workspace/yang-forest-refine-001/work")
TEX=os.path.join(WORK,"tex"); LOD=os.path.join(WORK,"lod")
IMG=os.path.join(WORK,"images-after"); os.makedirs(IMG,exist_ok=True)
rng=random.Random(20270102)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
# ---------- helpers ----------
def mat_principled(name,color,rough=0.95,alpha=1.0,tex=None,tex_alpha=False,repeat=(1,1),emission=0.0):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree
    bsdf=nt.nodes["Principled BSDF"]; bsdf.inputs["Base Color"].default_value=(*color,1)
    bsdf.inputs["Roughness"].default_value=rough; bsdf.inputs["Alpha"].default_value=alpha
    if emission>0:
        bsdf.inputs["Emission Color"].default_value=(*color,1); bsdf.inputs["Emission Strength"].default_value=emission
    if tex:
        tc=nt.nodes.new("ShaderNodeTexCoord"); mp=nt.nodes.new("ShaderNodeMapping")
        mp.inputs["Scale"].default_value=(repeat[0],repeat[1],1)
        ti=nt.nodes.new("ShaderNodeTexImage"); ti.image=bpy.data.images.load(tex)
        nt.links.new(tc.outputs["UV"],mp.inputs["Vector"]); nt.links.new(mp.outputs["Vector"],ti.inputs["Vector"])
        nt.links.new(ti.outputs["Color"],bsdf.inputs["Base Color"])
        if tex_alpha: nt.links.new(ti.outputs["Alpha"],bsdf.inputs["Alpha"])
        m.user_data if False else None
        m["mapping_node"]=mp.name
    if alpha<1 or tex_alpha: m.blend_method='HASHED'
    return m
def link_obj(ob): sc.collection.objects.link(ob); return ob
def mesh_obj(name,verts,faces,mat=None,uvs=None):
    me=bpy.data.meshes.new(name); me.from_pydata(verts,[],faces); me.update()
    if uvs:
        uv=me.uv_layers.new(name="UVMap")
        for poly in me.polygons:
            for li in poly.loop_indices:
                uv.data[li].uv=uvs[me.loops[li].vertex_index]
    ob=bpy.data.objects.new(name,me); link_obj(ob)
    if mat: me.materials.append(mat)
    return ob
def grid_plane(name,cx,cy,z,w,l,nx,ny,mat,uv_repeat=(1,1)):
    verts=[];uvs=[]
    for j in range(ny+1):
        for i in range(nx+1):
            verts.append((cx-w/2+w*i/nx,cy-l/2+l*j/ny,z)); uvs.append((i/nx*uv_repeat[0],j/ny*uv_repeat[1]))
    faces=[]
    for j in range(ny):
        for i in range(nx):
            a=j*(nx+1)+i; faces.append((a,a+1,a+nx+2,a+nx+1))
    return mesh_obj(name,verts,faces,mat,uvs)
def blob(name,loc,scale,mat,seed=1,detail=4,flat=False):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=detail,radius=1,location=loc)
    ob=bpy.context.active_object; ob.name=name; ob.scale=scale
    r=random.Random(seed)
    for v in ob.data.vertices:
        n=v.co.normalized(); v.co=v.co*(1+r.uniform(-0.16,0.16))
    if flat:
        for p in ob.data.polygons: p.use_smooth=False
    if mat: ob.data.materials.append(mat)
    return ob
def disc(name,cx,cy,z,rx,ry,mat,seg=40):
    verts=[(cx,cy,z)]; uvs=[(0.5,0.5)]
    for i in range(seg):
        a=2*math.pi*i/seg; verts.append((cx+rx*math.cos(a),cy+ry*math.sin(a),z))
        uvs.append((0.5+0.5*math.cos(a),0.5+0.5*math.sin(a)))
    faces=[(0,1+i,1+(i+1)%seg) for i in range(seg)]
    return mesh_obj(name,verts,faces,mat,uvs)
def look_at(cam,target):
    d=Vector(target)-cam.location; cam.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
# ---------- world / light / camera ----------
world=bpy.data.worlds.new("W"); sc.world=world; world.use_nodes=True
bg=world.node_tree.nodes["Background"]; bg.inputs[0].default_value=(0.55,0.78,0.96,1); bg.inputs[1].default_value=1.05
sun=link_obj(bpy.data.objects.new("Sun",bpy.data.lights.new("Sun",'SUN')))
sun.data.energy=4.3; sun.data.color=(1.0,0.93,0.82); sun.data.angle=0.06
sun.rotation_euler=(math.radians(50),math.radians(10),math.radians(-35))
fill=link_obj(bpy.data.objects.new("Fill",bpy.data.lights.new("Fill",'SUN')))
fill.data.energy=0.95; fill.data.color=(0.75,0.85,1.0)
fill.rotation_euler=(math.radians(65),math.radians(-20),math.radians(140))
cam=link_obj(bpy.data.objects.new("Cam",bpy.data.cameras.new("Cam"))); sc.camera=cam
cam.data.lens=42; cam.data.clip_end=300
# ---------- materials ----------
grass_mat=mat_principled("grass",(0.45,0.75,0.38),1.0,tex=os.path.join(TEX,"grass-ground.png"),repeat=(14,11))
rock_mat=mat_principled("rock",(0.62,0.58,0.52),0.98,tex=os.path.join(TEX,"rock.png"),repeat=(2,2))
rock_dark=mat_principled("rock-dark",(0.48,0.46,0.43),0.98,tex=os.path.join(TEX,"rock.png"),repeat=(3,3))
sand_mat=mat_principled("sand",(0.90,0.83,0.64),1.0)
pool_mat=mat_principled("pool",(0.16,0.55,0.72),0.25,alpha=0.92)
pool_deep=mat_principled("pool-deep",(0.08,0.38,0.58),0.3,alpha=0.95)
pool_shallow=mat_principled("pool-shallow",(0.42,0.78,0.84),0.3,alpha=0.75)
curtain_mat=mat_principled("falls-curtain",(0.75,0.92,0.97),0.35,tex=os.path.join(TEX,"waterfall-curtain.png"),tex_alpha=True,repeat=(1,1.6),emission=0.12)
foam_mat=mat_principled("foam",(0.97,0.99,0.98),0.9,alpha=0.92,tex=os.path.join(TEX,"foam.png"),tex_alpha=True,emission=0.15)
mist_mat=mat_principled("mist",(0.94,0.98,1.0),1.0,alpha=0.34,tex=os.path.join(TEX,"mist.png"),tex_alpha=True,emission=0.08)
ripple_mat=mat_principled("ripple",(0.88,0.97,1.0),1.0,alpha=0.8,tex=os.path.join(TEX,"ripple.png"),tex_alpha=True,emission=0.2)
stripe_mats=[]
for i,(op,rep) in enumerate([(0.95,1.8),(0.8,2.3),(0.65,1.4)]):
    m=mat_principled(f"falls-stripe-{i}",(0.85,0.96,0.99),0.3,alpha=op,tex=os.path.join(TEX,"waterfall-stripe.png"),tex_alpha=True,repeat=(1,rep),emission=0.18)
    stripe_mats.append(m)
# ---------- ground ----------
ground=grid_plane("ground",0,2,-0.02,96,76,24,19,grass_mat,uv_repeat=(1,1))
# gentle undulation away from sample centers
for v in ground.data.vertices:
    d=min(math.hypot(v.co.x+16,v.co.y-14),math.hypot(v.co.x-15,v.co.y-10),math.hypot(v.co.x-2,v.co.y+16))
    if d>16: v.co.z+=0.5*math.sin(v.co.x*0.11)*math.cos(v.co.y*0.09)*min(1,(d-16)/14)
# ---------- forest ----------
# append LOD objects from lod blends
lod_objs={}
for species in ("oak","spruce"):
    with bpy.data.libraries.load(os.path.join(LOD,f"{species}-lod.blend")) as (src,dst):
        dst.objects=[n for n in src.objects if "-lod" in n]
    for ob in dst.objects:
        if ob is None: continue
        link_obj(ob); ob.hide_render=True; ob.hide_viewport=True
        lod_objs[ob.name]=ob
print("LOD objects",sorted(lod_objs.keys()))
def place_tree(species,lod,x,y,scale=1.0,rot=0.0,name=None):
    parts=[o for n,o in lod_objs.items() if n.startswith(f"{species}-lod{lod}-")]
    out=[]
    for p in parts:
        c=p.copy()  # linked mesh data
        c.name=name or f"tree-{species}-lod{lod}"
        link_obj(c); c.hide_render=False; c.hide_viewport=False
        c.location=(x,y,0); c.scale=(scale,scale,scale); c.rotation_euler=(0,0,rot)
        out.append(c)
    return out
forest_trees=[]
# rows for LOD comparison at y=26
row_trees=[]
for i,lod in enumerate(range(4)):
    row_trees+=place_tree("oak",lod,-24+i*6.2,27,1.0,0.3,f"row-oak-lod{lod}")
    row_trees+=place_tree("spruce",lod,-24+i*6.2,20.5,1.0,-0.2,f"row-spruce-lod{lod}")
# forest scatter: distance rings from forest cam preset (-16,-2,9) looking north
cam_pos=Vector((-16,-4,8))
positions=[]
attempts=0
while len(positions)<46 and attempts<1400:
    attempts+=1
    x=rng.uniform(-36,2); y=rng.uniform(4,34)
    if y>18 and -27<x<-2: continue  # keep row clearing
    if any(math.hypot(x-px,y-py)<5.6 for px,py in positions): continue
    positions.append((x,y))
for (x,y) in positions:
    dist=math.hypot(x-cam_pos.x,y-cam_pos.y)
    lod=0 if dist<18 else 1 if dist<34 else 2 if dist<52 else 3
    species="oak" if rng.random()<0.58 else "spruce"
    s=rng.uniform(0.52,0.78)
    forest_trees+=place_tree(species,lod,x,y,s,rng.uniform(0,6.28))
# hero tree for switch sequence (separate, toggled)
hero={}
for lod in range(4):
    hero[lod]=place_tree("oak",lod,-16,10,1.05,0.4,f"hero-lod{lod}")
    for o in hero[lod]: o.hide_render=True
# ---------- waterfall ----------
falls_group=[]
FX,FY=15,12
# cliff mass
cliff_specs=[(0,3.6,2.4,(5.4,2.2,2.8)),(-3.9,1.6,1.6,(2.4,2.0,2.0)),(3.9,1.6,1.7,(2.5,2.0,2.1)),
             (-3.2,2.8,4.1,(2.8,1.9,1.8)),(3.2,2.8,4.2,(2.8,1.9,1.9)),(0,3.4,5.2,(4.8,2.0,1.2)),
             (-5.0,0.0,0.8,(1.7,1.6,1.1)),(5.0,0.0,0.9,(1.8,1.6,1.2)),(-2.6,3.0,2.6,(2.0,1.7,2.4)),(2.6,3.0,2.6,(2.0,1.7,2.4))]
for i,(dx,dy,z,s) in enumerate(cliff_specs):
    falls_group.append(blob(f"cliff-{i}",(FX+dx,FY+dy,z),s,rock_mat if i%2==0 else rock_dark,seed=40+i))
# grass cap + top stream
cap=disc("cliff-grass-cap",FX,FY+3.9,5.88,4.6,1.5,grass_mat); falls_group.append(cap)
stream=grid_plane("top-stream",FX,FY+2.6,5.90,2.6,3.4,1,4,pool_mat,uv_repeat=(1,2)); falls_group.append(stream)
for i in range(9):
    lx=FX-2.2+i*0.55+rng.uniform(-0.12,0.12)
    falls_group.append(blob(f"lip-rock-{i}",(lx,FY+0.85+rng.uniform(-0.15,0.25),5.72+rng.uniform(-0.12,0.12)),(rng.uniform(0.34,0.55),rng.uniform(0.3,0.45),rng.uniform(0.28,0.42)),rock_mat if i%2 else rock_dark,seed=600+i))
lip_foam=disc("lip-foam",FX,FY+0.95,5.93,1.7,0.5,foam_mat,seg=24); falls_group.append(lip_foam)
for i in range(7):
    falls_group.append(blob(f"cap-rock-{i}",(FX+rng.uniform(-4.4,4.4),FY+rng.uniform(1.2,4.4),5.95),
                            (rng.uniform(0.3,0.7),)*3,rock_mat,seed=80+i))
# curtain curved sheet
def curtain_point(u,t):  # u 0..1 across, t 0 top .. 1 bottom
    x=FX+(u-0.5)*3.3*(1+0.22*t)*(1+0.05*math.sin(t*9+u*3))
    z=5.85-5.75*t
    y=FY+0.55-1.55*(t**1.35)-0.35*math.sin(math.pi*t)
    y+=0.10*math.sin(u*math.pi*5+t*2)
    return (x,y,z)
def sheet(name,u0,u1,offset,mat,nx=20,nz=18,vrep=1.0):
    verts=[];uvs=[]
    for j in range(nz+1):
        t=j/nz
        for i in range(nx+1):
            u=u0+(u1-u0)*i/nx
            x,y,z=curtain_point(u,t); verts.append((x,y-offset,z)); uvs.append((i/nx,(1-t)*vrep))
    faces=[]
    for j in range(nz):
        for i in range(nx):
            a=j*(nx+1)+i; faces.append((a,a+nx+1,a+nx+2,a+1))
    ob=mesh_obj(name,verts,faces,mat,uvs)
    for p in ob.data.polygons: p.use_smooth=True
    return ob
curtain=sheet("falls-curtain",0.02,0.98,0.0,curtain_mat)
falls_group.append(curtain)
stripe_groups={}
for count in (8,12,16):
    grp=[]
    r2=random.Random(500+count)
    edges=[0.04]
    widths=[r2.uniform(0.5,1.6) for _ in range(count)]; tot=sum(widths)
    pos=0.04
    for i in range(count):
        w=0.92*widths[i]/tot
        ob=sheet(f"stripes{count}-{i}",pos+0.004,pos+w-0.004,0.07+0.11*r2.random(),
                 stripe_mats[i%3],nx=2,nz=14,vrep=r2.uniform(1.2,2.2))
        # random v offset per stripe (phase difference)
        uv=ob.data.uv_layers.active
        off=r2.random()
        for d in uv.data: d.uv=(d.uv.x,d.uv.y+off)
        ob.hide_render=True; grp.append(ob); pos+=w
    stripe_groups[count]=grp
# pool + foam + mist + ripples + splash
pool=disc("falls-pool",FX,FY-1.7,0.06,4.1,2.7,pool_shallow); falls_group.append(pool)
falls_group.append(disc("falls-pool-mid",FX,FY-1.55,0.075,3.2,2.05,pool_mat))
falls_group.append(disc("falls-pool-deep",FX,FY-1.25,0.09,2.1,1.35,pool_deep))
pool_rim=disc("falls-pool-sand",FX,FY-1.7,0.03,4.6,3.1,sand_mat); falls_group.append(pool_rim)
for i in range(9):
    a=rng.uniform(0,6.28)
    falls_group.append(blob(f"pool-rock-{i}",(FX+4.3*math.cos(a),FY-1.7+2.9*math.sin(a),0.25),
                            (rng.uniform(0.35,0.8),rng.uniform(0.3,0.6),rng.uniform(0.25,0.5)),rock_mat,seed=120+i))
foam_blobs=[]
for i in range(14):
    x=FX+rng.uniform(-1.9,1.9); y=FY-1.15+rng.uniform(-0.7,0.55)
    ob=disc(f"falls-foam-{i}",x,y,0.10+rng.uniform(0,0.05),rng.uniform(0.35,0.85),rng.uniform(0.25,0.55),foam_mat,seg=20)
    foam_blobs.append(ob); falls_group.append(ob)
for i in range(5):
    ob=disc(f"falls-ripple-{i}",FX+rng.uniform(-2.4,2.4),FY-2.2+rng.uniform(-0.8,0.8),0.09,
            rng.uniform(0.7,1.4),rng.uniform(0.45,0.9),ripple_mat,seg=28)
    falls_group.append(ob)
mist_planes=[]
for i in range(7):
    x=FX+rng.uniform(-1.8,1.8); z=rng.uniform(0.5,1.7); s=rng.uniform(1.1,2.1)
    ob=mesh_obj(f"falls-mist-{i}",[(x-s,FY-1.35,z-s*0.55),(x+s,FY-1.35,z-s*0.55),(x+s,FY-1.35,z+s*0.55),(x-s,FY-1.35,z+s*0.55)],
                [(0,1,2,3)],mist_mat,[(0,0),(1,0),(1,1),(0,1)])
    mist_planes.append(ob); falls_group.append(ob)
for i in range(26):
    x=FX+rng.uniform(-1.8,1.8); y=FY-1.1+rng.uniform(-0.5,0.4); z=rng.uniform(0.15,1.15)
    s=rng.uniform(0.05,0.13)
    falls_group.append(blob(f"splash-{i}",(x,y,z),(s,s,s*1.7),foam_mat,seed=200+i,detail=1))
# ---------- creek ----------
CX,CY=2,-17
creek_bank=grid_plane("creek-bank",CX,CY,0.0,15,33,1,1,grass_mat,uv_repeat=(4,9))
creek_sand=grid_plane("creek-sand",CX,CY,0.025,11.6,29.5,1,1,sand_mat,uv_repeat=(3,8))
# flowmap material (Blender node implementation of same two-phase flowmap)
def creek_material(mode):
    m=bpy.data.materials.new(f"creek-{mode}"); m.use_nodes=True; m.blend_method='HASHED'
    nt=m.node_tree; bsdf=nt.nodes["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value=0.3
    tc=nt.nodes.new("ShaderNodeTexCoord")
    def tex(path,noncolor=False):
        ti=nt.nodes.new("ShaderNodeTexImage"); ti.image=bpy.data.images.load(path)
        if noncolor: ti.image.colorspace_settings.name='Non-Color'
        nt.links.new(tc.outputs["UV"],ti.inputs["Vector"]); return ti
    flow=tex(os.path.join(TEX,"creek-flowmap.png"),True)
    sep=nt.nodes.new("ShaderNodeSeparateRGB"); nt.links.new(flow.outputs["Color"],sep.inputs["Image"])
    # dir = (RG-0.5)*2
    comb=nt.nodes.new("ShaderNodeCombineXYZ")
    for ch,out in (("R","X"),("G","Y")):
        sub=nt.nodes.new("ShaderNodeMath"); sub.operation='SUBTRACT'; sub.inputs[1].default_value=0.5
        mul=nt.nodes.new("ShaderNodeMath"); mul.operation='MULTIPLY'; mul.inputs[1].default_value=2.0
        nt.links.new(sep.outputs[ch],sub.inputs[0]); nt.links.new(sub.outputs[0],mul.inputs[0])
        nt.links.new(mul.outputs[0],comb.inputs[out])
    time_node=nt.nodes.new("ShaderNodeValue"); time_node.name="CreekTime"; time_node.outputs[0].default_value=0.0
    # phase = fract(time*(0.25+speed*0.55))
    sp_mul=nt.nodes.new("ShaderNodeMath"); sp_mul.operation='MULTIPLY'; sp_mul.inputs[1].default_value=0.55
    nt.links.new(sep.outputs["B"],sp_mul.inputs[0])
    sp_add=nt.nodes.new("ShaderNodeMath"); sp_add.operation='ADD'; sp_add.inputs[1].default_value=0.25
    nt.links.new(sp_mul.outputs[0],sp_add.inputs[0])
    ph_mul=nt.nodes.new("ShaderNodeMath"); ph_mul.operation='MULTIPLY'
    nt.links.new(time_node.outputs[0],ph_mul.inputs[0]); nt.links.new(sp_add.outputs[0],ph_mul.inputs[1])
    def fract_node(inp,offset=0.0):
        add=nt.nodes.new("ShaderNodeMath"); add.operation='ADD'; add.inputs[1].default_value=offset
        nt.links.new(inp,add.inputs[0])
        fr=nt.nodes.new("ShaderNodeMath"); fr.operation='FRACT'
        nt.links.new(add.outputs[0],fr.inputs[0]); return fr.outputs[0]
    phase=fract_node(ph_mul.outputs[0]); phase2=fract_node(ph_mul.outputs[0],0.5)
    # base uv scaled
    scale_vec=nt.nodes.new("ShaderNodeCombineXYZ")
    scale_vec.inputs["X"].default_value=2.0; scale_vec.inputs["Y"].default_value=7.0
    base_vm=nt.nodes.new("ShaderNodeVectorMath"); base_vm.operation='MULTIPLY'
    nt.links.new(tc.outputs["UV"],base_vm.inputs[0]); nt.links.new(scale_vec.outputs[0],base_vm.inputs[1])
    def streak_sample(phase_out,extra_off):
        # offset = dir * phase * 0.16 * scale
        d1=nt.nodes.new("ShaderNodeVectorMath"); d1.operation='SCALE'
        nt.links.new(comb.outputs[0],d1.inputs[0]); nt.links.new(phase_out,d1.inputs["Scale"])
        d2=nt.nodes.new("ShaderNodeVectorMath"); d2.operation='MULTIPLY'
        nt.links.new(d1.outputs[0],d2.inputs[0]); nt.links.new(scale_vec.outputs[0],d2.inputs[1])
        d3=nt.nodes.new("ShaderNodeVectorMath"); d3.operation='SCALE'; d3.inputs["Scale"].default_value=0.16
        nt.links.new(d2.outputs[0],d3.inputs[0])
        sub=nt.nodes.new("ShaderNodeVectorMath"); sub.operation='SUBTRACT'
        nt.links.new(base_vm.outputs[0],sub.inputs[0]); nt.links.new(d3.outputs[0],sub.inputs[1])
        add=nt.nodes.new("ShaderNodeVectorMath"); add.operation='ADD'
        add.inputs[1].default_value=(extra_off[0],extra_off[1],0)
        nt.links.new(sub.outputs[0],add.inputs[0])
        ti=nt.nodes.new("ShaderNodeTexImage"); ti.image=bpy.data.images.load(os.path.join(TEX,"creek-streak.png"))
        nt.links.new(add.outputs[0],ti.inputs["Vector"]); return ti
    if mode=="plain":
        # uv scroll only: base - (0,time*0.55)
        scroll=nt.nodes.new("ShaderNodeCombineXYZ"); scroll.inputs["X"].default_value=0
        sm=nt.nodes.new("ShaderNodeMath"); sm.operation='MULTIPLY'; sm.inputs[1].default_value=0.55
        nt.links.new(time_node.outputs[0],sm.inputs[0]); nt.links.new(sm.outputs[0],scroll.inputs["Y"])
        sub=nt.nodes.new("ShaderNodeVectorMath"); sub.operation='SUBTRACT'
        nt.links.new(base_vm.outputs[0],sub.inputs[0]); nt.links.new(scroll.outputs[0],sub.inputs[1])
        ti=nt.nodes.new("ShaderNodeTexImage"); ti.image=bpy.data.images.load(os.path.join(TEX,"creek-streak.png"))
        nt.links.new(sub.outputs[0],ti.inputs["Vector"])
        mixc=nt.nodes.new("ShaderNodeMixRGB"); mixc.inputs["Fac"].default_value=0.55
        mixc.inputs["Color1"].default_value=(0.30,0.66,0.78,1)
        nt.links.new(ti.outputs["Color"],mixc.inputs["Color2"])
        nt.links.new(mixc.outputs["Color"],bsdf.inputs["Base Color"])
    else:
        s1=streak_sample(phase,(0,0)); s2=streak_sample(phase2,(0.37,0.61))
        # blendW=abs(phase-0.5)*2
        bw1=nt.nodes.new("ShaderNodeMath"); bw1.operation='SUBTRACT'; bw1.inputs[1].default_value=0.5
        nt.links.new(phase,bw1.inputs[0])
        bw2=nt.nodes.new("ShaderNodeMath"); bw2.operation='ABSOLUTE'; nt.links.new(bw1.outputs[0],bw2.inputs[0])
        bw3=nt.nodes.new("ShaderNodeMath"); bw3.operation='MULTIPLY'; bw3.inputs[1].default_value=2.0
        nt.links.new(bw2.outputs[0],bw3.inputs[0])
        mixs=nt.nodes.new("ShaderNodeMixRGB"); nt.links.new(bw3.outputs[0],mixs.inputs["Fac"])
        nt.links.new(s1.outputs["Color"],mixs.inputs["Color1"]); nt.links.new(s2.outputs["Color"],mixs.inputs["Color2"])
        mixc=nt.nodes.new("ShaderNodeMixRGB"); mixc.inputs["Fac"].default_value=0.6
        mixc.inputs["Color1"].default_value=(0.30,0.66,0.78,1)
        nt.links.new(mixs.outputs["Color"],mixc.inputs["Color2"])
        final_color=mixc.outputs["Color"]
        if mode=="flow-foam":
            foam_tex=tex(os.path.join(TEX,"creek-foam-mask.png"))
            noise=nt.nodes.new("ShaderNodeTexNoise"); noise.inputs["Scale"].default_value=9.0
            noise.inputs["Detail"].default_value=3.0
            # animate noise via mapping offset from time (approx drift)
            mp=nt.nodes.new("ShaderNodeMapping")
            nt.links.new(tc.outputs["UV"],mp.inputs["Vector"])
            nt.links.new(mp.outputs["Vector"],noise.inputs["Vector"])
            ramp=nt.nodes.new("ShaderNodeValToRGB")
            ramp.color_ramp.elements[0].position=0.42; ramp.color_ramp.elements[0].color=(0,0,0,1)
            ramp.color_ramp.elements[1].position=0.78; ramp.color_ramp.elements[1].color=(1,1,1,1)
            mulf=nt.nodes.new("ShaderNodeMath"); mulf.operation='MULTIPLY'
            nt.links.new(foam_tex.outputs["Alpha"],mulf.inputs[0]); nt.links.new(noise.outputs["Fac"],mulf.inputs[1])
            nt.links.new(mulf.outputs[0],ramp.inputs["Fac"])
            mixf=nt.nodes.new("ShaderNodeMixRGB")
            nt.links.new(ramp.outputs["Color"],mixf.inputs["Fac"])
            nt.links.new(final_color,mixf.inputs["Color1"])
            mixf.inputs["Color2"].default_value=(0.97,0.99,0.98,1)
            final_color=mixf.outputs["Color"]
            m["noise_mapping"]=mp.name
        nt.links.new(final_color,bsdf.inputs["Base Color"])
    # alpha = mask smoothstep approx: use A channel directly (already smooth)
    nt.links.new(flow.outputs["Alpha"],bsdf.inputs["Alpha"])
    return m
creek_mats={mode:creek_material(mode) for mode in ("plain","flow","flow-foam")}
creek=grid_plane("creek-water",CX,CY,0.05,10,28,1,1,creek_mats["flow-foam"])
# creek stones at flowmap positions
def center_x(v): return 0.5+0.20*math.sin(2*math.pi*1.15*v+0.4)
stones=[(0.30,-0.03,0.55),(0.55,0.05,0.72),(0.78,-0.04,0.50)]
stone_objs=[]
for i,(v,off,r) in enumerate(stones):
    u=center_x(v)+off; x=CX+(u-0.5)*10; y=CY+(v-0.5)*28
    stone_objs.append(blob(f"creek-stone-{i}",(x,y,r*0.42),(r,r*0.85,r*0.62),rock_mat,seed=300+i))
for i in range(16):  # bank stones
    v=rng.random(); side=rng.choice([-1,1]); u=center_x(v)+side*rng.uniform(0.19,0.30)
    x=CX+(u-0.5)*10; y=CY+(v-0.5)*28; s=rng.uniform(0.18,0.45)
    stone_objs.append(blob(f"bank-stone-{i}",(x,y,s*0.4),(s,s*0.8,s*0.6),rock_mat,seed=340+i))
# drifting foam discs (animated in video; static placement for stills)
foam_drifts=[]
for i,(v,off,r) in enumerate(stones):
    for k in range(4):
        vv=v+0.02+k*0.022; u=center_x(vv)+off+rng.uniform(-0.02,0.02)
        x=CX+(u-0.5)*10; y=CY+(vv-0.5)*28
        ob=disc(f"creek-foam-drift-{i}-{k}",x,y,0.09,0.32-k*0.05,0.22-k*0.03,foam_mat,seg=18)
        foam_drifts.append(ob)
# a few trees near creek/falls for context
context_trees=[]
context_trees+=place_tree("oak",1,FX-8.5,FY+3.5,0.68,0.8)
context_trees+=place_tree("spruce",1,FX+8.8,FY+2.5,0.72,2.1)
context_trees+=place_tree("oak",1,CX-7.5,CY+9,0.65,1.4)
context_trees+=place_tree("spruce",2,CX+7.8,CY-6,0.75,0.2)
# ---------- render setup ----------
sc.render.engine='CYCLES'; sc.cycles.samples=8; sc.cycles.use_denoising=True
sc.cycles.use_adaptive_sampling=True; sc.cycles.adaptive_threshold=0.06
sc.cycles.max_bounces=5; sc.cycles.transparent_max_bounces=4
sc.render.resolution_x=960; sc.render.resolution_y=540
sc.view_settings.view_transform='Standard'; sc.view_settings.exposure=0.38
def render(name,cam_loc,target,lens=42):
    if False:
        print("SKIP existing",name); return
    cam.location=cam_loc; cam.data.lens=lens; look_at(cam,target)
    sc.render.filepath=os.path.join(IMG,name+".png")
    bpy.ops.render.render(write_still=True); print("RENDER",name)
def set_stripes(count):
    for c,grp in stripe_groups.items():
        for o in grp: o.hide_render=(c!=count)
def set_creek(mode):
    creek.data.materials.clear(); creek.data.materials.append(creek_mats[mode])
    for o in foam_drifts: o.hide_render=(mode!="flow-foam")
def set_time(t):
    for m in creek_mats.values():
        for n in m.node_tree.nodes:
            if n.name=="CreekTime": n.outputs[0].default_value=t
    # stripe/curtain scroll via mapping offset
    for m in stripe_mats+[curtain_mat]:
        mp=m.node_tree.nodes.get(m.get("mapping_node",""))
        if mp: mp.inputs["Location"].default_value=(0,-t*0.45,0)
set_time(0.35)
# LOD rows
for o in forest_trees+context_trees: o.hide_render=True
spruce_row=[o for o in row_trees if "spruce" in o.name]
oak_row=[o for o in row_trees if "oak" in o.name]
for o in spruce_row: o.hide_render=True
#render("lod-oak-row",(-14.8,-4.5,6.0),(-14.8,27,2.2),36)
for o in spruce_row: o.hide_render=False
for o in oak_row: o.hide_render=True
#render("lod-spruce-row",(-14.8,-11,6.0),(-14.8,20.5,2.4),36)
for o in oak_row: o.hide_render=False
for o in row_trees: o.hide_render=True
for o in forest_trees+context_trees: o.hide_render=False
render("forest-wide",(-16,-15,17),(-16,16,0),38)
#render("forest-near",(-24,-3,4.2),(-14,12,2.2),42)
# switch sequence sheet frames
for o in forest_trees: o.hide_render=True
switch_frames=[(34,3),(27,2),(20,1),(13,0)]
for idx,(dist,lod) in enumerate(switch_frames):
    for l,objs in hero.items():
        for o in objs: o.hide_render=(l!=lod)
    #render(f"lod-switch-{idx}-lod{lod}",(-16,10-dist,3.4+dist*0.14),(-16,10,2.6),44)
for l,objs in hero.items():
    for o in objs: o.hide_render=True
for o in forest_trees: o.hide_render=False
# waterfall variants
falls_cam=((FX-2.0,FY-17.5,5.6),(FX,FY,2.6))
set_stripes(0); #render("falls-baseline",*falls_cam,44)
for c in (12,):
    set_stripes(c); render(f"falls-stripes{c}",*falls_cam,44)
set_stripes(12)
render("falls-close",(FX-5.5,FY-10.5,2.6),(FX,FY-0.6,2.4),44)
# creek variants
creek_cam=((CX-7.5,CY-13,9.5),(CX+0.5,CY+1,0))
for mode in ("flow-foam",):
    set_creek(mode); render(f"creek-{mode}",*creek_cam,42)
set_creek("flow-foam")
render("creek-close",(CX-4.2,CY-2.5,4.2),(CX+0.6,CY+2.2,0),46)
# combined
set_stripes(12)
render("combined-wide",(-2,-30,24),(0,8,1),38)
# save blend (source)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(WORK,"scene-v2.blend"))
print("SCENE DONE")
