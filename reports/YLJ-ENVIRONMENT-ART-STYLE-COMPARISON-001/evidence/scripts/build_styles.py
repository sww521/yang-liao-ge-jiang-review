import bpy, math, random, os, json, sys
from mathutils import Vector
W="/home/hatch/workspace/yang-env-style-001/work"
Q="/home/hatch/workspace/yang-route-d-slice-001/work/quaternius/glTF"
os.makedirs(f"{W}/renders",exist_ok=True)
# shared placement (fair comparison: same terrain/camera/light/positions)
random.seed(20270102)
def road_x(y): return 3.2*math.sin(y*0.16)
def height(x,y):
    h=0.55*math.sin(x*0.22+1.3)*math.cos(y*0.19)+0.35*math.sin(x*0.53)*math.sin(y*0.41+2.0)+0.9*max(0,(y-8)/14)**2*2.2
    d=abs(x-road_x(y)); road_h=0.25*math.sin(y*0.3)+0.9*max(0,(y-8)/14)**2*2.2
    t=min(1,max(0,(d-1.6)/2.6)); t=t*t*(3-2*t)
    return road_h*(1-t)+h*t, d
def ground(x,y): return height(x,y)[0]
def scatter_pos(count,margin,seed):
    r=random.Random(seed); out=[]; tries=0
    while len(out)<count and tries<count*40:
        tries+=1; x=r.uniform(-24,24); y=r.uniform(-17,17)
        if abs(x-road_x(y))<margin: continue
        if any((x-p[0])**2+(y-p[1])**2<1.44 for p in out): continue
        out.append((x,y,r.uniform(0,6.28),r.random()))
    return out
TREES=scatter_pos(22,3.6,11); BUSH=scatter_pos(34,2.5,22); ROCKS=scatter_pos(20,2.3,33)
GRASS=scatter_pos(520,1.75,44); FLOWERS=scatter_pos(70,1.9,55)
PAL={
 "A": dict(grass=(0.16,0.62,0.14),grass2=(0.30,0.78,0.20),road=(0.78,0.58,0.30),ridge1=(0.20,0.55,0.38),ridge2=(0.45,0.68,0.85),tuft=(0.20,0.70,0.18),flower=(1.0,0.85,0.35)),
 "B": dict(grass=(0.13,0.48,0.13),grass2=(0.28,0.62,0.18),road=(0.62,0.45,0.24),ridge1=(0.14,0.40,0.30),ridge2=(0.38,0.58,0.72),tuft=(0.16,0.55,0.15),flower=(0.98,0.88,0.55)),
 "C": dict(grass=(0.10,0.36,0.10),grass2=(0.22,0.48,0.14),road=(0.50,0.38,0.22),ridge1=(0.10,0.30,0.24),ridge2=(0.30,0.46,0.60),tuft=(0.12,0.42,0.11),flower=(0.92,0.85,0.65)),
}
def mat(name,color,rough=0.95):
    m=bpy.data.materials.new(name); m.use_nodes=True
    b=m.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value=color+(1,); b.inputs["Roughness"].default_value=rough
    return m
def imp(path,loc,scale=1.0,rot=0.0,name=None):
    before=set(bpy.context.scene.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    new=[o for o in bpy.context.scene.objects if o not in before]
    for o in new:  # remediation: brighten dark leaf canopies, desaturate slightly
        if o.type=='MESH':
            for ms in o.material_slots:
                m=ms.material
                if m and m.use_nodes and ('leaf' in m.name.lower() or 'leaves' in m.name.lower()):
                    nt=m.node_tree; pr=[n for n in nt.nodes if n.type=='BSDF_PRINCIPLED']
                    if pr and pr[0].inputs['Base Color'].links and not any(n.type=='HUE_SAT' for n in nt.nodes):
                        src=pr[0].inputs['Base Color'].links[0].from_socket
                        hs=nt.nodes.new('ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value=0.82; hs.inputs['Value'].default_value=1.8
                        nt.links.new(src,hs.inputs['Color']); nt.links.new(hs.outputs['Color'],pr[0].inputs['Base Color'])
    for o in [o for o in new if o.parent is None]:
        o.location=Vector(loc); o.scale=(scale,scale,scale); o.rotation_euler[2]=rot
        if name: o.name=name
    return new
def terrain(style):
    p=PAL[style]; NX,NY=110,80; SX,SY=52,38; verts=[];cols=[];faces=[];uvs=[]
    for j in range(NY+1):
        for i in range(NX+1):
            x=-SX/2+SX*i/NX; y=-SY/2+SY*j/NY; h,d=height(x,y); verts.append((x,y,h)); uvs.append((x/6,y/6))
            n=0.5+0.5*math.sin(x*1.7+y*2.3)*math.sin(x*0.6-y*1.1)
            n2=0.5+0.5*math.sin(x*4.3-y*3.1)*math.sin(x*2.2+y*1.4)
            g=tuple(p["grass"][k]*(1-n*0.6)+p["grass2"][k]*(n*0.6) for k in range(3))
            if style in "BC": g=tuple(min(1,c*(0.85+0.3*n2)) for c in g)  # finer mottling, breaks flat green
            t=min(1,max(0,(d-1.35)/0.9)); t=t*t*(3-2*t)
            cols.append(tuple(p["road"][k]*(1-t)+g[k]*t for k in range(3))+(1,))
    for j in range(NY):
        for i in range(NX):
            a=j*(NX+1)+i; faces.append((a,a+1,a+NX+2,a+NX+1))
    me=bpy.data.meshes.new("Terrain"); me.from_pydata(verts,[],faces); me.update()
    ca=me.color_attributes.new(name="Col",type='FLOAT_COLOR',domain='POINT')
    for i,c in enumerate(cols): ca.data[i].color=c
    uv=me.uv_layers.new(name="UVMap")
    for loop in me.loops: uv.data[loop.index].uv=uvs[loop.vertex_index]
    o=bpy.data.objects.new("Terrain",me); bpy.context.scene.collection.objects.link(o)
    m=bpy.data.materials.new("TerrainMat"); m.use_nodes=True; nt=m.node_tree
    b=nt.nodes["Principled BSDF"]; b.inputs["Roughness"].default_value=0.97
    vc=nt.nodes.new("ShaderNodeVertexColor")
    if style=="C":  # Poly Haven CC0 aerial grass/rock detail multiplied over vertex colour
        tex=nt.nodes.new("ShaderNodeTexImage")
        tex.image=bpy.data.images.load("/home/hatch/workspace/tools/polyhaven/aerial_grass_rock_diff_1k.jpg")
        mix=nt.nodes.new("ShaderNodeMixRGB"); mix.blend_type='MULTIPLY'; mix.inputs[0].default_value=0.55
        nt.links.new(vc.outputs["Color"],mix.inputs[1]); nt.links.new(tex.outputs["Color"],mix.inputs[2])
        nt.links.new(mix.outputs["Color"],b.inputs["Base Color"])
    else:
        nt.links.new(vc.outputs["Color"],b.inputs["Base Color"])
    me.materials.append(m)
def tufts(style):
    # opaque curved-ribbon grass tufts merged into ONE mesh (no transparent cards -> no overdraw/sorting)
    p=PAL[style]; verts=[];faces=[];cols=[]
    r=random.Random(99)
    for (x,y,rot,rv) in GRASS:
        gz=ground(x,y)
        for k in range(5):
            a=rot+k*1.256; lean=0.16+0.14*r.random(); hgt=(0.34+0.22*r.random())*(1.15 if style=="C" else 1.0)
            dx,dy=math.cos(a),math.sin(a); px,py=-dy*0.045,dx*0.045
            base=len(verts)
            verts += [(x-px,y-py,gz),(x+px,y+py,gz),
                      (x-px*0.6+dx*lean*0.5,y-py*0.6+dy*lean*0.5,gz+hgt*0.6),
                      (x+px*0.6+dx*lean*0.5,y+py*0.6+dy*lean*0.5,gz+hgt*0.6),
                      (x+dx*lean,y+dy*lean,gz+hgt)]
            faces += [(base,base+1,base+3,base+2),(base+2,base+3,base+4)]
            shade=0.75+0.45*r.random()
            cols += [tuple(min(1,c*shade*0.7) for c in p["tuft"])+(1,)]*2+[tuple(min(1,c*shade) for c in p["tuft"])+(1,)]*3
    me=bpy.data.meshes.new("GrassTufts"); me.from_pydata(verts,[],faces); me.update()
    ca=me.color_attributes.new(name="Col",type='FLOAT_COLOR',domain='POINT')
    for i,c in enumerate(cols): ca.data[i].color=c
    o=bpy.data.objects.new("GrassTufts",me); bpy.context.scene.collection.objects.link(o)
    m=bpy.data.materials.new("TuftMat"); m.use_nodes=True
    b=m.node_tree.nodes["Principled BSDF"]; b.inputs["Roughness"].default_value=1
    vc=m.node_tree.nodes.new("ShaderNodeVertexColor"); m.node_tree.links.new(vc.outputs["Color"],b.inputs["Base Color"])
    me.materials.append(m)
def flowers(style):
    p=PAL[style]; verts=[];faces=[]
    for (x,y,rot,rv) in FLOWERS:
        gz=ground(x,y)+0.22; s=0.07
        base=len(verts)
        verts+=[(x,y,gz+s),(x-s,y,gz),(x,y-s,gz),(x+s,y,gz),(x,y+s,gz),(x,y,gz-s)]
        faces+=[(base,base+1,base+2),(base,base+2,base+3),(base,base+3,base+4),(base,base+4,base+1),
                (base+5,base+2,base+1),(base+5,base+3,base+2),(base+5,base+4,base+3),(base+5,base+1,base+4)]
    me=bpy.data.meshes.new("Flowers"); me.from_pydata(verts,[],faces); me.update()
    o=bpy.data.objects.new("Flowers",me); bpy.context.scene.collection.objects.link(o)
    me.materials.append(mat("FlowerMat",p["flower"],0.8))
def ridge(style,y0,hmax,color,seed):
    vs=[];fs=[];N=60
    for i in range(N+1):
        x=-70+140*i/N; h=hmax*(0.55+0.45*math.sin(i*0.55+seed)*math.sin(i*0.23+seed*2))
        vs.append((x,y0,-1)); vs.append((x,y0+6,h))
    for i in range(N): a=2*i; fs.append((a,a+2,a+3,a+1))
    m=bpy.data.meshes.new("Ridge"); m.from_pydata(vs,[],fs); m.update()
    o=bpy.data.objects.new("FarMountain",m); bpy.context.scene.collection.objects.link(o)
    m.materials.append(mat("RidgeMat",color,1))
def build(style):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; p=PAL[style]
    terrain(style); tufts(style); flowers(style)
    ridge(style,30,9,p["ridge1"],1.7); ridge(style,44,14,p["ridge2"],4.1)
    if style=="A":  # Route1: free CC0 assets unified by palette (Quaternius, recolored via material tint is limited; keep originals)
        for i,(x,y,rot,rv) in enumerate(TREES):
            imp(f"{Q}/CommonTree_{1+i%5}.gltf",(x,y,ground(x,y)-0.05),0.9+0.5*rv,rot)
        for i,(x,y,rot,rv) in enumerate(BUSH):
            imp(f"{Q}/Plant_{1 if i%2 else 7}.gltf",(x,y,ground(x,y)-0.05),0.7+0.4*rv,rot)
        for i,(x,y,rot,rv) in enumerate(ROCKS):
            imp(f"{Q}/Pebble_Round_{1+i%5}.gltf",(x,y,ground(x,y)-0.05),1.2+1.2*rv,rot)
    elif style=="B":  # Route2+3: tree.js painterly oak (procedural) + Hunyuan bush/rock singles
        for i,(x,y,rot,rv) in enumerate(TREES):
            src="/home/hatch/workspace/yang-env-style-001/work/assets/oak-painterly-clean.glb" if i%2==0 else "/home/hatch/workspace/yang-hunyuan-final-close-001/stage/reports/YLJ-A8-HUNYUAN-AI-ASSET-PROTOTYPE-001/final-close-001/assets/trees/tree_medium_tall.glb"
            imp(src,(x,y,ground(x,y)-0.05),0.85+0.45*rv,rot)
        for i,(x,y,rot,rv) in enumerate(BUSH):
            imp("/home/hatch/workspace/yang-ai-pipeline-001/work/assets/bush_opt.glb",(x,y,ground(x,y)-0.05),0.7+0.4*rv,rot)
        for i,(x,y,rot,rv) in enumerate(ROCKS):
            imp("/home/hatch/workspace/yang-ai-pipeline-001/work/assets/rock_opt.glb",(x,y,ground(x,y)-0.05),0.8+0.9*rv,rot)
    else:  # C: tree.js realistic oak + Hunyuan layered rock, denser detail
        for i,(x,y,rot,rv) in enumerate(TREES):
            src="/home/hatch/workspace/yang-env-style-001/work/assets/oak-realistic-clean.glb" if i%2==0 else "/home/hatch/workspace/yang-hunyuan-final-close-001/stage/reports/YLJ-A8-HUNYUAN-AI-ASSET-PROTOTYPE-001/final-close-001/assets/trees/tree_large_oak_layered.glb"
            imp(src,(x,y,ground(x,y)-0.05),0.85+0.45*rv,rot)
        for i,(x,y,rot,rv) in enumerate(BUSH):
            imp("/home/hatch/workspace/yang-ai-composition-001/work/assets/bush2_opt.glb",(x,y,ground(x,y)-0.05),0.7+0.4*rv,rot)
        for i,(x,y,rot,rv) in enumerate(ROCKS):
            imp("/home/hatch/workspace/yang-hunyuan-final-close-001/stage/reports/YLJ-A8-HUNYUAN-AI-ASSET-PROTOTYPE-001/final-close-001/assets/rocks/rock_main_layered_slab.glb",(x,y,ground(x,y)-0.05),0.7+0.8*rv,rot)
    sy=-4.0; sx=road_x(sy)
    imp("/home/hatch/workspace/yang-v10-action-final-001/frozen-v10/sheep_hunyuan_v10_game.glb",(sx,sy,ground(sx,sy)),1.0,0.5,"SheepV10")
    imp("/home/hatch/workspace/yang-s1-001/work/assets/crate.glb",(sx+2.2,sy+1.2,ground(sx+2.2,sy+1.2)),0.9,0.4,"Crate")
    imp("/home/hatch/workspace/yang-s1-001/work/assets/spring.glb",(sx-2.3,sy+2.0,ground(sx-2.3,sy+2.0)),0.9,-0.3,"Spring")
    w=bpy.data.worlds.new("Sky"); sc.world=w; w.use_nodes=True
    bg=w.node_tree.nodes["Background"]; bg.inputs[0].default_value=(0.62,0.80,1.0,1); bg.inputs[1].default_value=0.9
    sun=bpy.data.objects.new("Sun",bpy.data.lights.new("S",'SUN')); sc.collection.objects.link(sun)
    sun.rotation_euler=(math.radians(48),0,math.radians(35)); sun.data.energy=3.2; sun.data.color=(1,0.92,0.80)
    sc.render.engine='CYCLES'; sc.cycles.samples=24; sc.cycles.device='CPU'
    sc.view_settings.view_transform='Standard'; sc.render.resolution_x=960; sc.render.resolution_y=540
    cam=bpy.data.objects.new("Cam",bpy.data.cameras.new("C")); sc.collection.objects.link(cam); sc.camera=cam
    def shot(name,loc,target):
        cam.location=loc; d=Vector(target)-Vector(loc); cam.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
        sc.render.filepath=f"{W}/renders/{style}-{name}.png"; bpy.ops.render.render(write_still=True); print("SHOT",style,name,flush=True)
    shot("main",(sx-9,-21,11),(sx+1,5,1.0)); shot("close",(sx-3.2,sy-4.5,2.2),(sx,sy,0.7)); shot("far",(0,-30,16),(0,14,2))
    bpy.ops.wm.save_as_mainfile(filepath=f"{W}/style-{style}.blend")
    bpy.ops.export_scene.gltf(filepath=f"{W}/style-{style}.glb",export_format='GLB',export_apply=True)
    tris=sum(len(o.data.polygons) for o in sc.objects if o.type=='MESH')
    print("DONE",style,"glb",os.path.getsize(f"{W}/style-{style}.glb"),"polys",tris,"objects",len(sc.objects),flush=True)
for s in sys.argv[sys.argv.index("--")+1:]: build(s)
