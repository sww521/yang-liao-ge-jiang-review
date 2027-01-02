import bpy, bmesh, os, random, math, json, sys
from mathutils import Vector
WORK=os.path.expanduser("~/workspace/yang-forest-lod-water-flow-001/work")
OUT=os.path.join(WORK,"lod"); os.makedirs(OUT,exist_ok=True)
SRC=os.path.join(WORK,"tree002/YLJ-TREEJS-GRASS-VISUAL-PROTOTYPE-002")
TEXFIX={"bright-spray-lobed.png":os.path.join(SRC,"grass/bright-spray-lobed.png"),
        "bright-spray-needle.png":os.path.join(SRC,"grass/bright-spray-needle.png"),
        "bark-furrowed.png":os.path.expanduser("~/workspace/tools/treejs-test/node_modules/@casmo/tree.js/dist/textures/painterly/bark-furrowed.png"),
        "bark-fibrous.png":os.path.expanduser("~/workspace/tools/treejs-test/node_modules/@casmo/tree.js/dist/textures/painterly/bark-fibrous.png")}
def fix_images():
    for im in bpy.data.images:
        base=os.path.basename(im.filepath)
        if base in TEXFIX and os.path.exists(TEXFIX[base]):
            im.filepath=TEXFIX[base]; im.reload()
            print("FIXIMG",base,im.size[:])
def tris(o): return sum(len(p.vertices)-2 for p in o.data.polygons)
def copy_obj(o,name):
    n=o.copy(); n.data=o.data.copy(); n.name=name
    bpy.context.scene.collection.objects.link(n); return n
def thin_leaves(o,keep,scale,seed):
    rng=random.Random(seed)
    me=o.data; bm=bmesh.new(); bm.from_mesh(me)
    faces=list(bm.faces)
    # stratified bins: height quintile x angle octant
    zs=[f.calc_center_median().z for f in faces]; zmin,zmax=min(zs),max(zs)
    bins={}
    for f in faces:
        c=f.calc_center_median()
        hq=min(4,int((c.z-zmin)/max(1e-6,zmax-zmin)*5))
        ang=int(((math.atan2(c.y,c.x)+math.pi)/(2*math.pi))*8)%8
        bins.setdefault((hq,ang),[]).append(f)
    kill=[]
    for key,fs in bins.items():
        rng.shuffle(fs); nk=int(round(len(fs)*(1-keep)))
        kill.extend(fs[:nk])
    # scale kept faces around centroid (fill gaps)
    killset=set(kill)
    for f in faces:
        if f in killset: continue
        c=f.calc_center_median()
        for v in f.verts: v.co=c+(v.co-c)*scale
    bmesh.ops.delete(bm,geom=kill,context='FACES_ONLY')
    # remove loose verts
    loose=[v for v in bm.verts if not v.link_faces]
    bmesh.ops.delete(bm,geom=loose,context='VERTS')
    bm.to_mesh(me); bm.free(); me.update()
def decimate(o,ratio):
    bpy.context.view_layer.objects.active=o
    mod=o.modifiers.new("dec","DECIMATE"); mod.ratio=ratio; mod.use_collapse_triangulate=True
    bpy.ops.object.modifier_apply(modifier=mod.name)
def export_glb(objs,path):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0]
    bpy.ops.export_scene.gltf(filepath=path,export_format='GLB',use_selection=True,
        export_yup=True,export_apply=True,export_materials='EXPORT')
    print("EXPORT",path,os.path.getsize(path))
def setup_render(res=768):
    sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=24
    sc.cycles.use_denoising=True; sc.render.resolution_x=res; sc.render.resolution_y=res
    sc.render.film_transparent=True
    sc.view_settings.view_transform='Standard'; sc.view_settings.look='None'; sc.view_settings.exposure=0.35
    world=bpy.data.worlds.new("W"); sc.world=world; world.use_nodes=True
    bg=world.node_tree.nodes["Background"]; bg.inputs[0].default_value=(0.62,0.80,0.95,1); bg.inputs[1].default_value=0.55
    sun=bpy.data.objects.new("Sun",bpy.data.lights.new("Sun",'SUN'))
    sc.collection.objects.link(sun); sun.data.energy=3.2; sun.data.color=(1.0,0.92,0.80)
    sun.rotation_euler=(math.radians(52),math.radians(12),math.radians(-38))
    cam=bpy.data.objects.new("Cam",bpy.data.cameras.new("Cam")); sc.collection.objects.link(cam)
    sc.camera=cam; return cam
def look_at(cam,target):
    d=Vector(target)-cam.location; cam.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
metrics={}
for species,blend in [("oak","oak-final.blend"),("spruce","spruce-final.blend")]:
    bpy.ops.wm.open_mainfile(filepath=os.path.join(SRC,"blender",blend))
    fix_images()
    for o in list(bpy.context.scene.objects):
        if o.name not in ("wood","leaves"): bpy.data.objects.remove(o,do_unlink=True)
    wood=bpy.data.objects["wood"]; leaves=bpy.data.objects["leaves"]
    height=max((wood.matrix_world@v.co).z for v in wood.data.vertices)
    height=max(height,max((leaves.matrix_world@v.co).z for v in leaves.data.vertices))
    print(species,"height",round(height,2),"wood tris",tris(wood),"leaf tris",tris(leaves))
    variants={}
    # LOD0 = original (export fresh so textures embedded consistently)
    w0=copy_obj(wood,f"{species}-lod0-wood"); l0=copy_obj(leaves,f"{species}-lod0-leaves")
    variants["lod0"]=[w0,l0]
    for lod,keep,scale,wratio,seed in [("lod1",0.55,1.16,0.65,101),("lod2",0.22,1.42,0.32,202)]:
        w=copy_obj(wood,f"{species}-{lod}-wood"); l=copy_obj(leaves,f"{species}-{lod}-leaves")
        decimate(w,wratio); thin_leaves(l,keep,scale,seed+(0 if species=="oak" else 7))
        variants[lod]=[w,l]
    # hide originals
    wood.hide_render=True; leaves.hide_render=True; wood.hide_viewport=True; leaves.hide_viewport=True
    for lod,objs in variants.items():
        for o in objs: o.hide_render=False; o.hide_viewport=False
        export_glb(objs,os.path.join(OUT,f"{species}-{lod}.glb"))
        metrics[f"{species}-{lod}"]={"tris":sum(tris(o) for o in objs),
            "verts":sum(len(o.data.vertices) for o in objs),
            "wood_tris":tris(objs[0]),"leaf_tris":tris(objs[1]),
            "meshes":len(objs),"height_m":round(height,3)}
        for o in objs: o.hide_render=True; o.hide_viewport=True
    # impostor sprites from LOD0: front + top ortho transparent
    cam=setup_render(640)
    for o in variants["lod0"]: o.hide_render=False; o.hide_viewport=False
    cam.data.type='ORTHO'; cam.data.ortho_scale=height*1.12
    cam.location=(0,-height*2.2,height*0.52); look_at(cam,(0,0,height*0.52))
    bpy.context.scene.render.filepath=os.path.join(OUT,f"{species}-impostor-front.png")
    bpy.ops.render.render(write_still=True)
    cam.location=(0,0.001,height*2.4); look_at(cam,(0,0,0))
    bpy.context.scene.render.filepath=os.path.join(OUT,f"{species}-impostor-top.png")
    bpy.ops.render.render(write_still=True)
    for o in variants["lod0"]: o.hide_render=True; o.hide_viewport=True
    # impostor geometry: 2 crossed vertical quads + 1 horizontal crown quad
    def quad(name,verts,tex):
        me=bpy.data.meshes.new(name); me.from_pydata(verts,[],[(0,1,2,3)]); me.update()
        uv=me.uv_layers.new(name="UVMap")
        for loop,co in zip(me.loops,[(0,0),(1,0),(1,1),(0,1)]): uv.data[loop.index].uv=co
        ob=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(ob)
        mat=bpy.data.materials.new(name+"-mat"); mat.use_nodes=True
        nt=mat.node_tree; bsdf=nt.nodes["Principled BSDF"]
        bsdf.inputs["Roughness"].default_value=1.0
        texnode=nt.nodes.new("ShaderNodeTexImage"); texnode.image=bpy.data.images.load(tex)
        nt.links.new(texnode.outputs["Color"],bsdf.inputs["Base Color"])
        nt.links.new(texnode.outputs["Alpha"],bsdf.inputs["Alpha"])
        mat.blend_method='HASHED'; mat.alpha_threshold=0.35
        me.materials.append(mat); return ob
    wdt=height*0.92; hgt=height
    front=os.path.join(OUT,f"{species}-impostor-front.png"); top=os.path.join(OUT,f"{species}-impostor-top.png")
    q1=quad(f"{species}-lod3-cross-a",[(-wdt/2,0,0),(wdt/2,0,0),(wdt/2,0,hgt),(-wdt/2,0,hgt)],front)
    q2=quad(f"{species}-lod3-cross-b",[(0,-wdt/2,0),(0,wdt/2,0),(0,wdt/2,hgt),(0,-wdt/2,hgt)],front)
    cz=hgt*0.72; r=wdt*0.52
    q3=quad(f"{species}-lod3-top",[(-r,-r,cz),(r,-r,cz),(r,r,cz),(-r,r,cz)],top)
    export_glb([q1,q2,q3],os.path.join(OUT,f"{species}-lod3.glb"))
    metrics[f"{species}-lod3"]={"tris":6,"verts":12,"wood_tris":0,"leaf_tris":6,"meshes":3,"height_m":round(height,3)}
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT,f"{species}-lod.blend"))
json.dump(metrics,open(os.path.join(OUT,"lod-metrics.json"),"w"),indent=1)
print(json.dumps(metrics,indent=1))
