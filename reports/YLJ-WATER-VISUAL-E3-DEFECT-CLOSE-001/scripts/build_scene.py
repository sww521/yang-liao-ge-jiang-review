import bpy, math, random, os
from mathutils import Vector
random.seed(20270102)
ROOT=os.path.expanduser("~/workspace/yang-water-e3-close-001/stage/reports/YLJ-WATER-VISUAL-E3-DEFECT-CLOSE-001")
TEX=os.path.join(ROOT,"textures")
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='BLENDER_EEVEE_NEXT' if hasattr(scene,'eevee') else 'BLENDER_EEVEE'
try: scene.render.engine='BLENDER_EEVEE_NEXT'
except: scene.render.engine='BLENDER_EEVEE'
scene.render.resolution_x=1280; scene.render.resolution_y=720; scene.render.resolution_percentage=100
scene.render.fps=24; scene.frame_start=1; scene.frame_end=96
scene.view_settings.view_transform='Standard'; scene.view_settings.look='None'; scene.view_settings.exposure=0.0; scene.view_settings.gamma=1.0
scene.eevee.taa_render_samples=32
world=bpy.data.worlds.new("World"); scene.world=world; world.use_nodes=True
bg=world.node_tree.nodes["Background"]; bg.inputs[0].default_value=(0.70,0.87,0.97,1); bg.inputs[1].default_value=0.7
# sun
sun_data=bpy.data.lights.new("Sun",'SUN'); sun_data.energy=3.2; sun_data.color=(1,0.92,0.80); sun_data.angle=0.12
sun=bpy.data.objects.new("Sun",sun_data); scene.collection.objects.link(sun); sun.rotation_euler=(math.radians(52),math.radians(18),math.radians(-38))
fill_data=bpy.data.lights.new("Fill",'SUN'); fill_data.energy=0.55; fill_data.color=(0.75,0.86,1)
fill=bpy.data.objects.new("Fill",fill_data); scene.collection.objects.link(fill); fill.rotation_euler=(math.radians(70),0,math.radians(140))

def mat(name,color,rough=0.85,alpha=1.0,tex=None,tex_alpha=False,emission=0.0,repeat=(1,1),alpha_factor=1.0):
    m=bpy.data.materials.new(name); m.use_nodes=True
    if alpha<1 or tex_alpha:
        m.blend_method='BLEND'; m.shadow_method='NONE'; m.use_transparency_overlap=False
    bsdf=m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value=(*color,1)
    bsdf.inputs["Roughness"].default_value=rough
    bsdf.inputs["Alpha"].default_value=alpha
    if emission:
        try:
            bsdf.inputs["Emission Color"].default_value=(*color,1); bsdf.inputs["Emission Strength"].default_value=emission
        except: pass
    if tex:
        nt=m.node_tree; tc=nt.nodes.new("ShaderNodeTexCoord"); mp=nt.nodes.new("ShaderNodeMapping")
        mp.inputs["Scale"].default_value=(repeat[0],repeat[1],1); mp.name="Map_"+name
        im=nt.nodes.new("ShaderNodeTexImage"); im.image=bpy.data.images.load(os.path.join(TEX,tex)); im.extension='REPEAT'
        nt.links.new(tc.outputs["UV"],mp.inputs["Vector"]); nt.links.new(mp.outputs["Vector"],im.inputs["Vector"])
        if tex_alpha:
            mul=nt.nodes.new("ShaderNodeMath"); mul.operation='MULTIPLY'; mul.inputs[1].default_value=alpha_factor
            nt.links.new(im.outputs["Alpha"],mul.inputs[0]); nt.links.new(mul.outputs[0],bsdf.inputs["Alpha"])
        else:
            nt.links.new(im.outputs["Color"],bsdf.inputs["Base Color"])
    return m

M={}
M['grass']=mat("grass",(0.36,0.66,0.30),0.95,tex="grass-noise.png",repeat=(6,6))
M['grass2']=mat("grass2",(0.45,0.74,0.34),0.95)
M['sand']=mat("sand",(0.93,0.84,0.63),0.95,tex="sand-noise.png",repeat=(5,5))
M['rock']=mat("rock",(0.58,0.58,0.55),0.9,tex="rock-noise.png",repeat=(2,2))
M['rockdark']=mat("rockdark",(0.45,0.47,0.46),0.92)
M['cliff']=mat("cliff",(0.55,0.54,0.50),0.95,tex="rock-noise.png",repeat=(3,3))
M['water']=mat("water",(0.20,0.66,0.74),0.65,alpha=0.80)
M['waterdeep']=mat("waterdeep",(0.10,0.48,0.68),0.65,alpha=0.86)
M['watershallow']=mat("watershallow",(0.45,0.85,0.82),0.65,alpha=0.55)
M['falls']=mat("falls",(0.62,0.90,0.97),0.9,emission=0.12,alpha=0.9,tex="falls-streak.png",tex_alpha=True,repeat=(1,1),alpha_factor=0.88)
M['fallscore']=mat("fallscore",(0.78,0.95,1.0),0.9,alpha=0.5,emission=0.18)
M['foam']=mat("foam",(0.97,0.99,1.0),0.6,tex="foam.png",tex_alpha=True,repeat=(2,2),alpha_factor=0.85)
M['caustics']=mat("caustics",(0.75,0.94,1.0),0.4,tex="caustics.png",tex_alpha=True,emission=0.18,repeat=(3,3),alpha_factor=0.15)
M['caustics2']=mat("caustics2",(0.85,0.97,1.0),0.4,tex="caustics.png",tex_alpha=True,emission=0.14,repeat=(1.7,1.7),alpha_factor=0.11)
# soften caustics alpha via material alpha multiply not possible with tex alpha link; use color darkening already
M['wet']=mat("wet",(0.64,0.57,0.42),0.7,tex="wet-gradient.png",tex_alpha=True,repeat=(6,1),alpha_factor=0.34)
M['foamring']=mat("foamring",(0.97,0.99,1.0),0.8,tex="foam.png",tex_alpha=True,repeat=(10,1),alpha_factor=0.34)
M['wetrock']=mat("wetrock",(0.34,0.36,0.34),0.5,alpha=0.55)
M['ripple']=mat("ripple",(0.92,0.98,1.0),0.9,tex="ripple.png",tex_alpha=True,alpha_factor=0.85)
M['trailfoam']=mat("trailfoam",(0.95,0.99,1.0),0.9,tex="foam.png",tex_alpha=True,repeat=(2,1),alpha_factor=0.38)
M['splash']=mat("splash",(0.88,0.97,1.0),0.9,tex="splash.png",tex_alpha=True,alpha_factor=0.9)
M['trunk']=mat("trunk",(0.45,0.32,0.22),0.9)
M['leaf']=mat("leaf",(0.30,0.62,0.32),0.9)
M['leaf2']=mat("leaf2",(0.42,0.72,0.36),0.9)
M['flower']=mat("flower",(1.0,0.75,0.35),0.7,emission=0.1)
M['cloud']=mat("cloud",(1,1,1),1,emission=0.65)

def link(obj):
    scene.collection.objects.link(obj); return obj
def mesh_obj(name,verts,faces,material,uvs=None,smooth=True):
    me=bpy.data.meshes.new(name); me.from_pydata(verts,[],faces); me.update()
    if uvs:
        uv=me.uv_layers.new(name="UVMap")
        for loop in me.loops: uv.data[loop.index].uv=uvs[loop.vertex_index]
    ob=bpy.data.objects.new(name,me); link(ob)
    if material: me.materials.append(material)
    if smooth:
        for p in me.polygons: p.use_smooth=True
    return ob
def prim(kind,name,loc,scale,material,rot=(0,0,0)):
    if kind=='cube': bpy.ops.mesh.primitive_cube_add(location=loc)
    elif kind=='sphere': bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=16,location=loc)
    elif kind=='ico': bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,location=loc)
    elif kind=='cone': bpy.ops.mesh.primitive_cone_add(vertices=20,location=loc)
    elif kind=='cyl': bpy.ops.mesh.primitive_cylinder_add(vertices=24,location=loc)
    ob=bpy.context.object; ob.name=name; ob.scale=scale; ob.rotation_euler=rot
    if material: ob.data.materials.append(material)
    for p in ob.data.polygons: p.use_smooth=True
    return ob
def rock(name,loc,scale,material=None,seed=1):
    rnd=random.Random(seed)
    ob=prim('ico',name,loc,scale,material or M['rock'])
    for v in ob.data.vertices:
        n=v.co.normalized(); v.co*= (1+rnd.uniform(-0.16,0.16))
        v.co.z*=0.82
    return ob
def ground_disc(name,cx,cy,r,material,z=0.0,irr=0.12):
    verts=[(cx,cy,z)]; uvs=[(0.5,0.5)]; faces=[]
    rings=4; seg=40
    for ri in range(1,rings+1):
        for si in range(seg):
            a=si/seg*math.tau; rr=r*ri/rings*(1+irr*math.sin(a*3+cx)+0.05*math.sin(a*7))
            zz=z+0.10*math.sin(a*4+ri)*(ri/rings) -0.25*(ri/rings)**2
            verts.append((cx+math.cos(a)*rr,cy+math.sin(a)*rr*0.78,zz)); uvs.append((0.5+math.cos(a)*ri/rings/2,0.5+math.sin(a)*ri/rings/2))
    for si in range(seg): faces.append((0,1+si,1+(si+1)%seg))
    for ri in range(rings-1):
        b0=1+ri*seg; b1=b0+seg
        for si in range(seg):
            s2=(si+1)%seg; faces.append((b0+si,b1+si,b1+s2,b0+s2))
    return mesh_obj(name,verts,faces,material,uvs)
def plane_grid(name,cx,cy,w,d,z,material,nx=24,ny=16,wave=0.03):
    verts=[];uvs=[];faces=[]
    for j in range(ny+1):
        for i in range(nx+1):
            x=cx-w/2+w*i/nx; y=cy-d/2+d*j/ny
            zz=z+wave*math.sin(x*1.7+y*1.1)+wave*0.6*math.sin(x*3.1-y*2.0)
            verts.append((x,y,zz)); uvs.append((i/nx,j/ny))
    for j in range(ny):
        for i in range(nx):
            a=j*(nx+1)+i; faces.append((a,a+1,a+nx+2,a+nx+1))
    return mesh_obj(name,verts,faces,material,uvs)
def ring_strip(name,cx,cy,r0,r1,z,material,seg=48,y_scale=0.78,wob=0.08):
    verts=[];uvs=[];faces=[]
    for si in range(seg+1):
        a=si/seg*math.tau; w=1+wob*math.sin(a*5+cx)+0.04*math.sin(a*11)
        verts.append((cx+math.cos(a)*r0*w,cy+math.sin(a)*r0*w*y_scale,z)); uvs.append((si/seg,0))
        verts.append((cx+math.cos(a)*r1*w,cy+math.sin(a)*r1*w*y_scale,z+0.02)); uvs.append((si/seg,1))
    for si in range(seg):
        a=si*2; faces.append((a,a+2,a+3,a+1))
    return mesh_obj(name,verts,faces,material,uvs)
def tree(name,x,y,s=1.0):
    prim('cyl',name+"_trunk",(x,y,0.55*s),(0.09*s,0.09*s,0.55*s),M['trunk'])
    for i,(zz,rr) in enumerate([(1.15,0.75),(1.65,0.58),(2.1,0.4)]):
        prim('cone',f"{name}_leaf{i}",(x,y,zz*s),(rr*s,rr*s,0.55*s),M['leaf'] if i%2==0 else M['leaf2'])
def flowers(prefix,cx,cy,r,n=18):
    for i in range(n):
        a=random.random()*math.tau; rr=r*random.uniform(0.55,0.95)
        prim('sphere',f"{prefix}_flower{i}",(cx+math.cos(a)*rr,cy+math.sin(a)*rr*0.7,0.12),(0.05,0.05,0.04),M['flower'])
def grass_tufts(prefix,cx,cy,r,n=26):
    for i in range(n):
        a=random.random()*math.tau; rr=r*random.uniform(0.5,0.98)
        prim('cone',f"{prefix}_tuft{i}",(cx+math.cos(a)*rr,cy+math.sin(a)*rr*0.7,0.14),(0.07,0.07,0.11),M['grass2'])

def disc_plane(name,cx,cy,r,z,material,y_scale=0.58,seg=44):
    verts=[(cx,cy,z)];uvs=[(0.5,0.5)];faces=[]
    for ri in range(1,5):
        for si in range(seg):
            a=si/seg*math.tau; rr=r*ri/4*(1+0.07*math.sin(a*5+cx))
            verts.append((cx+math.cos(a)*rr,cy+math.sin(a)*rr*y_scale,z+0.008*math.sin(a*6+ri))); uvs.append((0.5+math.cos(a)*ri/8,0.5+math.sin(a)*ri/8))
    for si in range(seg): faces.append((0,1+si,1+(si+1)%seg))
    for ri in range(3):
        b0=1+ri*seg;b1=b0+seg
        for si in range(seg):
            s2=(si+1)%seg; faces.append((b0+si,b1+si,b1+s2,b0+s2))
    return mesh_obj(name,verts,faces,material,uvs)
# ---------- A waterfall at x=-14 ----------
AX=-18
ground_disc("A_island",AX,0,5.6,M['grass'],z=0.0)
# cliff
cliff=prim('cube',"A_cliff",(AX,2.7,2.5),(3.6,1.5,2.7),M['cliff'])
rnd=random.Random(7)
for v in cliff.data.vertices: v.co.x+=rnd.uniform(-0.08,0.08); v.co.y+=rnd.uniform(-0.1,0.1)
bpy.ops.object.select_all(action='DESELECT'); cliff.select_set(True); bpy.context.view_layer.objects.active=cliff
mod=cliff.modifiers.new("sub",'SUBSURF'); mod.levels=2; bpy.ops.object.modifier_apply(modifier=mod.name)
for v in cliff.data.vertices:
    if v.co.y<-0.5: v.co.y+=0.18*math.sin(v.co.x*4.0+v.co.z*3.0)
cliff.scale=(0.01,0.01,0.01); cliff.location=(AX,6,0)
for i,(dx,dz,sc) in enumerate([(-2.6,1.2,1.5),(-1.3,2.2,1.7),(0,2.9,1.9),(1.4,2.3,1.6),(2.7,1.3,1.4),(-0.7,4.1,1.3),(0.9,4.2,1.2),(0,1.0,1.6)]):
    rock(f"A_cliffrock{i}",(AX+dx,2.9,dz),(sc,1.15,sc*0.95),material=M['cliff'],seed=40+i)
rock("A_rockL",(AX-3.1,1.2,0.7),(1.1,0.9,1.0),seed=11); rock("A_rockR",(AX+3.2,1.0,0.6),(0.95,0.85,0.85),seed=12)
rock("A_rockPoolL",(AX-2.4,-1.5,0.25),(0.65,0.55,0.5),seed=13); rock("A_rockPoolR",(AX+2.5,-1.3,0.22),(0.55,0.5,0.45),seed=14)
tree("A_treeL",AX-4.2,1.8,1.0); tree("A_treeR",AX+4.3,2.0,0.85)
grass_tufts("A",AX,0,5.2,22); flowers("A",AX,0,5.0,14)
# top stream + pool
prim('sphere',"A_topfoam",(AX,1.45,4.58),(1.05,0.55,0.18),M['foam'])
disc_plane("A_pool_floor",AX,-0.9,3.35,-0.18,M['sand'])
disc_plane("A_pool",AX,-0.9,3.45,0.02,M['water'])
# falls ribbons with thickness
def falls_ribbon(name,cx,width,top_z=4.5,bot_y=-0.2,material=None,phase=0):
    segx=10; segz=22; verts=[];uvs=[];faces=[]
    for j in range(segz+1):
        t=j/segz; z=top_z*(1-t)+0.05*t
        y=1.55*(1-t)**1.6 + bot_y*t  # curves out at bottom
        w=width*(0.72+0.5*t)*(1+0.06*math.sin(t*7+phase))
        for i in range(segx+1):
            u=i/segx; edge=math.sin(u*math.pi)
            x=cx+(u-0.5)*w + 0.05*math.sin(t*9+phase+u*4)
            yy=y -0.28*edge*(1-t*0.4) + 0.03*math.sin(u*12+phase)
            verts.append((x,yy,z)); uvs.append((u,t*2))
    for j in range(segz):
        for i in range(segx):
            a=j*(segx+1)+i; faces.append((a,a+1,a+segx+2,a+segx+1))
    ob=mesh_obj(name,verts,faces,material or M['falls'],uvs)
    sol=ob.modifiers.new("thick",'SOLIDIFY'); sol.thickness=0.30; sol.offset=0
    return ob
falls_ribbon("A_falls_main",AX,1.75,phase=0)
falls_ribbon("A_falls_left",AX-1.55,0.62,top_z=4.1,phase=2.1)
falls_ribbon("A_falls_right",AX+1.6,0.55,top_z=3.9,phase=4.0)
falls_ribbon("A_falls_core",AX,0.85,material=M['fallscore'],phase=1.0)
# foam base flattened irregular
foam=prim('sphere',"A_foam_base",(AX,-0.35,0.06),(2.5,1.15,0.16),M['foam'])
ring_strip("FXE_A_foamring",AX,-0.5,2.2,3.1,0.07,M['foamring'],y_scale=0.58)
for i in range(10):
    a=random.uniform(-0.4,math.pi+0.4)
    prim('sphere',f"A_splashblob{i}",(AX+math.cos(a)*random.uniform(0.6,2.0),-0.3+math.sin(a)*0.5,random.uniform(0.15,0.55)),(0.16,0.12,0.10),M['foam'])
# caustics overlays pool floor + wet bands
disc_plane("FXC_A_pool_caustics",AX,-0.9,3.25,-0.10,M['caustics'])
disc_plane("FXC2_A_pool_caustics2",AX,-0.9,3.25,-0.08,M['caustics2'])
ring_strip("FXW_A_pool_wet",AX,-0.9,3.05,3.75,0.045,M['wet'],y_scale=0.58)
for nm,(x,y,s) in {"L":(AX-2.4,-1.5,0.72),"R":(AX+2.5,-1.3,0.62)}.items():
    ring_strip(f"FXW_A_rockwet{nm}",x,y,s,s+0.30,0.06,M['wet'],seg=64,y_scale=0.85,wob=0.03)

# ---------- B sea shore at x=0 ----------
ground_disc("B_island",0,3.4,5.6,M['grass'],z=0.42)
disc_plane("B_sand",0,0.4,6.0,0.04,M['sand'],y_scale=0.42)
plane_grid("B_seafloor",0,-3.6,12,4.6,-0.35,M['sand'],wave=0.01)
sea=plane_grid("B_sea",0,-4.2,16,6.4,-0.02,M['water'],wave=0.03)
# vertex color depth gradient shallow->deep (exports to GLB)
vc=sea.data.color_attributes.new(name="Col",type='FLOAT_COLOR',domain='POINT')
for i,v in enumerate(sea.data.vertices):
    t=max(0.0,min(1.0,(-v.co.y-1.2)/4.5))
    vc.data[i].color=(0.45+(0.08-0.45)*t,0.85+(0.45-0.85)*t,0.82+(0.68-0.82)*t,1)
# material with vertex color
mv=bpy.data.materials.new("sea_grad"); mv.use_nodes=True; mv.blend_method='BLEND'; mv.shadow_method='NONE'
bs=mv.node_tree.nodes["Principled BSDF"]; bs.inputs["Roughness"].default_value=0.65; bs.inputs["Alpha"].default_value=0.82
vnode=mv.node_tree.nodes.new("ShaderNodeVertexColor"); mv.node_tree.links.new(vnode.outputs["Color"],bs.inputs["Base Color"])
sea.data.materials.clear(); sea.data.materials.append(mv)
plane_grid("FXC_B_sea_caustics",0,-3.4,11.5,4.2,-0.22,M['caustics'],wave=0.005)
plane_grid("FXC2_B_sea_caustics2",0,-3.4,11.5,4.2,-0.20,M['caustics2'],wave=0.005)
# shoreline wet band: long strip along x with wavy edge
def shore_strip(name,y0,y1,material,z=0.06):
    seg=48; verts=[];uvs=[];faces=[]
    for i in range(seg+1):
        x=-5.8+11.6*i/seg; w=0.22*math.sin(x*1.3)+0.1*math.sin(x*3.1)
        verts.append((x,y0+w,z)); uvs.append((i/seg*6,0))
        verts.append((x,y1+w*0.6,z+0.05)); uvs.append((i/seg*6,1))
    for i in range(seg):
        a=i*2; faces.append((a,a+2,a+3,a+1))
    return mesh_obj(name,verts,faces,material,uvs)
shore_strip("FXW_B_shore_wet",-1.75,-0.30,M['wet'])
shore_strip("B_shore_foam",-1.85,-1.45,M['foamring'],z=0.075)
rock("B_rock1",(-3.4,-1.9,0.15),(0.9,0.75,0.7),seed=21); rock("B_rock2",(2.8,-2.3,0.1),(0.7,0.6,0.55),seed=22); rock("B_rock3",(4.6,-1.2,0.25),(0.55,0.5,0.5),seed=23)
for nm,(x,y,s) in {"1":(-3.4,-1.9,0.95),"2":(2.8,-2.3,0.75),"3":(4.6,-1.2,0.6)}.items():
    ring_strip(f"FXW_B_rockwet{nm}",x,y,s,s+0.30,0.05,M['wet'],seg=64,y_scale=0.85,wob=0.03)
    ring_strip(f"B_rockfoam{nm}",x,y,s+0.28,s+0.58,0.065,M['foamring'],seg=64,y_scale=0.85,wob=0.03)
tree("B_treeL",-4.4,2.6,1.05); tree("B_treeR",4.5,2.9,0.9)
grass_tufts("B",0,3.6,4.8,24); flowers("B",0,3.6,4.6,16)

# ---------- C sheep entry pool at x=14 ----------
CX=18
ground_disc("C_island",CX,4.9,4.7,M['grass'],z=0.32)
disc_plane("C_sand",CX,-0.8,4.15,-0.06,M['sand'],y_scale=0.64)
disc_plane("C_pool_floor",CX,-0.8,3.6,-0.22,M['sand'],y_scale=0.62)
disc_plane("C_pool",CX,-0.8,3.7,0.0,M['water'],y_scale=0.62)
disc_plane("FXC_C_pool_caustics",CX,-0.8,3.5,-0.14,M['caustics'],y_scale=0.62)
disc_plane("FXC2_C_pool_caustics2",CX,-0.8,3.5,-0.12,M['caustics2'],y_scale=0.62)
ring_strip("FXW_C_pool_wet",CX,-0.8,3.35,4.05,0.05,M['wet'],y_scale=0.62)
rock("C_rockL",(CX-3.3,-1.6,0.2),(0.65,0.55,0.5),seed=31); rock("C_rockR",(CX+3.4,-0.6,0.18),(0.55,0.5,0.45),seed=32)
ring_strip("FXW_C_rockwetL",CX-3.3,-1.6,0.7,0.98,0.055,M['wet'],seg=64,y_scale=0.85,wob=0.03)
tree("C_tree",CX+4.2,3.4,0.95); grass_tufts("C",CX,4.6,4.2,20); flowers("C",CX,4.6,4.0,12)
# entry FX static pose (animated in video / Creator pool)
def flat_plane(name,x,y,z,sx,sy,material,rot_z=0):
    bpy.ops.mesh.primitive_plane_add(size=2,location=(x,y,z),rotation=(0,0,rot_z))
    ob=bpy.context.active_object; ob.name=name; ob.scale=(sx,sy,1)
    if material: ob.data.materials.append(material)
    return ob
for i,(s,zz) in enumerate([(2.6,0.06)]):
    flat_plane(f"FXE_C_ripple{i}",CX-0.4,-0.8,zz,s/2,s/2*0.78,M['ripple'])
_tv=[(CX-0.55,-0.8-0.16,0.045),(CX-0.55,-0.8+0.16,0.045),(CX-2.9,-0.8+0.52,0.045),(CX-2.9,-0.8-0.52,0.045)]
mesh_obj("FXE_C_trail",_tv,[(0,1,2,3)],M['trailfoam'],[(1,0.35),(1,0.65),(0,1),(0,0)])
for i in range(14):
    a=i/14*math.tau; rr=random.uniform(0.55,0.95)
    ob=flat_plane(f"FXE_C_splash{i}",CX-0.4+math.cos(a)*rr,-0.8+math.sin(a)*rr*0.7,random.uniform(0.25,0.75),0.07,0.11,M['splash'])
    ob.rotation_euler=(math.radians(65),0,-a)
# sheep V10 read-only import
sheep_path=os.path.expanduser("~/workspace/yang-v10-action-final-001/frozen-v10/sheep_hunyuan_v10_game.glb")
bpy.ops.import_scene.gltf(filepath=sheep_path)
sheep_objs=[o for o in bpy.context.selected_objects]
# find root empties / top objects
tops=[o for o in sheep_objs if o.parent is None]
print("SHEEP tops",[o.name for o in tops],"all",len(sheep_objs))
for o in sheep_objs: o.name="SHEEP_"+o.name
# compute bbox
import mathutils
mins=Vector((1e9,)*3); maxs=Vector((-1e9,)*3)
dg=bpy.context.evaluated_depsgraph_get()
for o in sheep_objs:
    if o.type=='MESH':
        for c in o.bound_box:
            w=o.matrix_world @ Vector(c); mins=Vector(map(min,mins,w)); maxs=Vector(map(max,maxs,w))
size=maxs-mins; print("SHEEP bbox",tuple(mins),tuple(maxs),tuple(size))
target_h=1.05; sc=target_h/max(size.z,0.001)
for o in tops:
    o.scale=(o.scale.x*sc,o.scale.y*sc,o.scale.z*sc)
bpy.context.view_layer.update()
mins=Vector((1e9,)*3); maxs=Vector((-1e9,)*3)
for o in sheep_objs:
    if o.type=='MESH':
        for c in o.bound_box:
            w=o.matrix_world @ Vector(c); mins=Vector(map(min,mins,w)); maxs=Vector(map(max,maxs,w))
center=(mins+maxs)/2; print("SHEEP scaled bbox",tuple(mins),tuple(maxs))
# move so center x/y at entry point, feet z=0.05, face camera-ish (rotate z)
dx=(CX-0.4)-center.x; dy=(-0.8)-center.y; dz=0.02-mins.z
for o in tops:
    o.location.x+=dx; o.location.y+=dy; o.location.z+=dz
    o.rotation_euler.z+=math.radians(18)
# clouds backdrop
for i,(x,y,z,s) in enumerate([(-18,9,7,1.6),(-6,10,8,2.0),(6,9,7.5,1.7),(18,10,8,1.9)]):
    for j in range(3):
        prim('sphere',f"cloud{i}_{j}",(x+j*s*0.7-s*0.7,y,z+0.15*math.sin(j*2)),(s*0.75,s*0.4,s*0.32),M['cloud'])
# camera
cam_data=bpy.data.cameras.new("Cam"); cam_data.lens=42; cam_data.clip_end=200
cam=bpy.data.objects.new("Cam",cam_data); scene.collection.objects.link(cam); scene.camera=cam
def aim(cam,loc,target):
    cam.location=loc; d=Vector(target)-Vector(loc); cam.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
aim(cam,(0,-20,10),(0,0,1))
# animation: caustics/falls mapping scroll + ripple pulse + sheep bob
def key_mapping(matname,frame,loc):
    m=bpy.data.materials[matname]; mp=m.node_tree.nodes["Map_"+matname]
    mp.inputs["Location"].default_value=loc
    mp.inputs["Location"].keyframe_insert("default_value",frame=frame)
for f in (1,96):
    t=(f-1)/95
    key_mapping("caustics",f,(t*0.35,t*0.22,0)); key_mapping("caustics2",f,(-t*0.28,t*0.18,0))
    key_mapping("falls",f,(0,-t*1.6,0)); key_mapping("foam",f,(t*0.08,0,0))
for i in range(1):
    ob=bpy.data.objects[f"FXE_C_ripple{i}"]; base=ob.scale.copy()
    for f,s in [(1,0.55),(48,1.0),(96,1.45)]:
        ob.scale=(base.x*s,base.y*s,base.z); ob.keyframe_insert("scale",frame=f)
for o in tops:
    z0=o.location.z
    for f,dz in [(1,0.55),(24,0.12),(40,0.0),(96,0.03)]:
        o.location.z=z0+dz; o.keyframe_insert("location",frame=f)
    o.location.z=z0
# stats
tris=0
for o in scene.objects:
    if o.type=='MESH':
        tris+=sum(len(p.vertices)-2 for p in o.data.polygons)
print("STATS objects",len(scene.objects),"tris",tris,"materials",len(bpy.data.materials))
os.makedirs(os.path.join(ROOT,"source"),exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,"source","water-prototype.blend"))
# export GLB (apply modifiers, Y-up)
bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT,"source","water-prototype.glb"),export_format='GLB',export_apply=True,export_yup=True)
print("EXPORTED")
