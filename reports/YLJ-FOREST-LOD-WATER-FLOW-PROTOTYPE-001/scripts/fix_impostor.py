import bpy,os,math
from mathutils import Vector
WORK=os.path.expanduser("~/workspace/yang-forest-lod-water-flow-001/work")
LOD=os.path.join(WORK,"lod")
def look_at(cam,target):
    d=Vector(target)-cam.location; cam.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
for sp in ("oak","spruce"):
    bpy.ops.wm.open_mainfile(filepath=os.path.join(LOD,f"{sp}-lod.blend"))
    lod0=[o for o in bpy.context.scene.objects if o.name.startswith(f"{sp}-lod0-")]
    for o in bpy.context.scene.objects: o.hide_render=True; o.hide_viewport=True
    for o in lod0: o.hide_render=False; o.hide_viewport=False
    # bbox
    pts=[]
    for o in lod0: pts+=[o.matrix_world@Vector(c) for c in o.bound_box]
    xs=[p.x for p in pts]; ys=[p.y for p in pts]; zs=[p.z for p in pts]
    width=max(max(xs)-min(xs),max(ys)-min(ys)); height=max(zs)-min(zs)
    S=max(width,height)*1.12
    print(sp,"width",round(width,2),"height",round(height,2),"ortho",round(S,2))
    sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=20; sc.cycles.use_denoising=True
    sc.render.resolution_x=512; sc.render.resolution_y=512; sc.render.film_transparent=True
    sc.view_settings.view_transform='Standard'; sc.view_settings.exposure=0.38
    world=bpy.data.worlds.new("W"); sc.world=world; world.use_nodes=True
    bg=world.node_tree.nodes["Background"]; bg.inputs[0].default_value=(0.62,0.80,0.95,1); bg.inputs[1].default_value=1.0
    sun=bpy.data.objects.new("Sun",bpy.data.lights.new("Sun",'SUN')); sc.collection.objects.link(sun)
    sun.data.energy=4.0; sun.data.color=(1.0,0.92,0.80); sun.rotation_euler=(math.radians(52),math.radians(12),math.radians(-38))
    cam=bpy.data.objects.new("Cam",bpy.data.cameras.new("Cam")); sc.collection.objects.link(cam); sc.camera=cam
    cam.data.type='ORTHO'; cam.data.ortho_scale=S
    cz=(max(zs)+min(zs))/2
    cam.location=(0,-30,cz); look_at(cam,(0,0,cz))
    sc.render.filepath=os.path.join(LOD,f"{sp}-impostor-front.png"); bpy.ops.render.render(write_still=True)
    cam.location=(0,0.001,40); look_at(cam,(0,0,0))
    sc.render.filepath=os.path.join(LOD,f"{sp}-impostor-top.png"); bpy.ops.render.render(write_still=True)
    # downscale to 256 via blender image scale
    for kind in ("front","top"):
        im=bpy.data.images.load(os.path.join(LOD,f"{sp}-impostor-{kind}.png"))
        im.scale(256,256); im.filepath_raw=os.path.join(LOD,f"{sp}-impostor-{kind}.png"); im.file_format='PNG'; im.save()
    # rebuild lod3 quads sized S, bottom offset so tree base at 0: sprite center cz maps to quad center
    for o in list(bpy.context.scene.objects):
        if o.name.startswith(f"{sp}-lod3-"): bpy.data.objects.remove(o,do_unlink=True)
    def quad(name,verts,tex):
        me=bpy.data.meshes.new(name); me.from_pydata(verts,[],[(0,1,2,3)]); me.update()
        uv=me.uv_layers.new(name="UVMap")
        for loop,co in zip(me.loops,[(0,0),(1,0),(1,1),(0,1)]): uv.data[loop.index].uv=co
        ob=bpy.data.objects.new(name,me); sc.collection.objects.link(ob)
        mat=bpy.data.materials.new(name+"-mat"); mat.use_nodes=True
        bsdf=mat.node_tree.nodes["Principled BSDF"]; bsdf.inputs["Roughness"].default_value=1.0
        tn=mat.node_tree.nodes.new("ShaderNodeTexImage"); tn.image=bpy.data.images.load(tex)
        mat.node_tree.links.new(tn.outputs["Color"],bsdf.inputs["Base Color"])
        mat.node_tree.links.new(tn.outputs["Alpha"],bsdf.inputs["Alpha"])
        mat.blend_method='HASHED'; mat.alpha_threshold=0.35
        me.materials.append(mat); return ob
    z0=cz-S/2; z1=cz+S/2; hw=S/2
    front=os.path.join(LOD,f"{sp}-impostor-front.png"); top=os.path.join(LOD,f"{sp}-impostor-top.png")
    q1=quad(f"{sp}-lod3-cross-a",[(-hw,0,z0),(hw,0,z0),(hw,0,z1),(-hw,0,z1)],front)
    q2=quad(f"{sp}-lod3-cross-b",[(0,-hw,z0),(0,hw,z0),(0,hw,z1),(0,-hw,z1)],front)
    cz2=height*0.72; r=hw*0.95
    q3=quad(f"{sp}-lod3-top",[(-r,-r,cz2),(r,-r,cz2),(r,r,cz2),(-r,r,cz2)],top)
    bpy.ops.object.select_all(action='DESELECT')
    for o in (q1,q2,q3): o.select_set(True); o.hide_viewport=False; o.hide_render=False
    bpy.context.view_layer.objects.active=q1
    bpy.ops.export_scene.gltf(filepath=os.path.join(LOD,f"{sp}-lod3.glb"),export_format='GLB',use_selection=True,export_yup=True,export_apply=True)
    print(sp,"lod3 bytes",os.path.getsize(os.path.join(LOD,f"{sp}-lod3.glb")))
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(LOD,f"{sp}-lod.blend"))
