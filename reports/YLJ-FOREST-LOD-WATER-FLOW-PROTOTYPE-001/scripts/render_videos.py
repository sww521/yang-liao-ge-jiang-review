import bpy,os,math
WORK=os.path.expanduser("~/workspace/yang-forest-lod-water-flow-001/work")
bpy.ops.wm.open_mainfile(filepath=os.path.join(WORK,"scene.blend"))
sc=bpy.context.scene
sc.cycles.samples=5; sc.cycles.adaptive_threshold=0.09
sc.render.resolution_x=512; sc.render.resolution_y=288
cam=bpy.data.objects["Cam"]
from mathutils import Vector
def look_at(target):
    d=Vector(target)-cam.location; cam.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
def set_time(t):
    for m in bpy.data.materials:
        for n in m.node_tree.nodes if m.use_nodes else []:
            if n.name=="CreekTime": n.outputs[0].default_value=t
        mp=None
        if m.use_nodes:
            for n in m.node_tree.nodes:
                if n.type=='MAPPING': mp=n
        if mp and ("stripe" in m.name or "curtain" in m.name):
            mp.inputs["Location"].default_value=(0,-t*0.45,0)
def set_stripes(count):
    for o in bpy.context.scene.objects:
        if o.name.startswith("stripes"):
            c=int(o.name.split("-")[0].replace("stripes","")); o.hide_render=(c!=count)
# waterfall video 36f
for o in bpy.context.scene.objects:
    if o.name.startswith(("row-","hero-")): o.hide_render=True
set_stripes(12)
cam.location=(13.5,-1.5,4.6); cam.data.lens=44; look_at((15,12,2.7))
os.makedirs(os.path.join(WORK,"video/falls"),exist_ok=True)
for f in range(24):
    t=f/24.0; set_time(t)
    for i,o in enumerate([o for o in bpy.context.scene.objects if o.name.startswith("falls-mist")]):
        s=1+0.10*math.sin(t*2.2+i*1.7); o.scale=(s,1,s)
    sc.render.filepath=os.path.join(WORK,f"video/falls/frame-{f:03d}.png")
    bpy.ops.render.render(write_still=True); print("falls frame",f)
# creek video 36f flow-foam
creek=bpy.data.objects["creek-water"]
creek.data.materials.clear(); creek.data.materials.append(bpy.data.materials["creek-flow-foam"])
cam.location=(-5.5,-30,9.5); cam.data.lens=42; look_at((2.5,-16,0))
drifts=[o for o in bpy.context.scene.objects if o.name.startswith("creek-foam-drift")]
base={o.name:o.location.copy() for o in drifts}
os.makedirs(os.path.join(WORK,"video/creek"),exist_ok=True)
for f in range(24):
    t=f/24.0; set_time(t)
    for i,o in enumerate(drifts):
        o.hide_render=False
        o.location.y=base[o.name].y+ (t*0.55)%1.4
        s=1+0.25*((t*0.4+i*0.13)%1); o.scale=(s,s,1)
    sc.render.filepath=os.path.join(WORK,f"video/creek/frame-{f:03d}.png")
    bpy.ops.render.render(write_still=True); print("creek frame",f)
print("VIDEOS DONE")
