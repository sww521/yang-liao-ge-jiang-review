import bpy, math, os
from mathutils import Vector
OUT=os.path.expanduser("~/workspace/yang-hunyuan-final-close-001/stage/reports/YLJ-A8-HUNYUAN-AI-ASSET-PROTOTYPE-001/final-close-001")
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
def imp(path,loc,rot_z=0,scale=1.0):
    before=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=path)
    new=[o for o in bpy.data.objects if o not in before]
    for img in bpy.data.images:
        if '_' not in img.name or img.name.startswith('texture'):
            img.name=os.path.basename(path)+'_'+img.name
    for o in new:
        if o.parent is None:
            o.location=(o.location.x+loc[0],o.location.y+loc[1],o.location.z+loc[2])
            o.rotation_euler.z+=rot_z; o.scale=(o.scale.x*scale,o.scale.y*scale,o.scale.z*scale)
    return new
# ground + backdrop
bpy.ops.mesh.primitive_circle_add(vertices=64,radius=16,fill_type='NGON',location=(0,0,0))
g=bpy.context.object; m=bpy.data.materials.new("grass"); m.use_nodes=True
m.node_tree.nodes["Principled BSDF"].inputs[0].default_value=(0.45,0.80,0.42,1); g.data.materials.append(m)
sd=bpy.data.lights.new("Sun","SUN"); sd.energy=4.2; sd.color=(1,0.86,0.68); sd.angle=0.5
sun=bpy.data.objects.new("Sun",sd); scene.collection.objects.link(sun)
sun.rotation_euler=(math.radians(50),math.radians(10),math.radians(-40))
w=bpy.data.worlds.new("W"); scene.world=w; w.use_nodes=True
w.node_tree.nodes["Background"].inputs[0].default_value=(0.55,0.76,0.98,1)
w.node_tree.nodes["Background"].inputs[1].default_value=0.55
cam=bpy.data.cameras.new("C"); cam.lens=40; co=bpy.data.objects.new("C",cam); scene.collection.objects.link(co); scene.camera=co
scene.render.engine='CYCLES'; scene.cycles.samples=8; scene.cycles.use_denoising=True
scene.render.resolution_x=1280; scene.render.resolution_y=720
scene.view_settings.view_transform='Standard'; scene.view_settings.exposure=-0.25
def look(loc,target,name):
    co.location=loc
    d=Vector(target)-Vector(loc); co.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
    scene.render.filepath=f"{OUT}/renders/{name}.png"; bpy.ops.render.render(write_still=True)
    print("RENDERED",name)
A=f"{OUT}/assets"
trees=["tree_large_apple_cream","tree_large_round","tree_large_oak_layered","tree_medium_tall","tree_medium_pine_tiers","tree_medium_willow_droop"]
for i,t in enumerate(trees): imp(f"{A}/trees/{t}.glb",(-10+i*4,3.5,0))
look((0,-17,8),(0,3.5,2.0),"trees-family")
rocks=["rock_main_moss_boulder","rock_main_layered_slab","rock_main_tall_pillar","rock_aux_round","rock_aux_flat","rock_aux_pointy"]
for i,r in enumerate(rocks): imp(f"{A}/rocks/{r}.glb",(-7.5+i*3,-2.5,0))
look((0,-13,6),(0,-2.5,0.9),"rocks-family")
imp(f"{A}/waterfall/waterfall_cliff_combo.glb",(6.5,-6.5,0))
look((6.5,-16,5.5),(6.5,-6.5,1.4),"waterfall-front")
look((13.5,-6.5,3.2),(6.5,-6.5,1.3),"waterfall-side")
look((11.5,-12.5,6),(6.5,-6.5,1.3),"waterfall-three-quarter")
look((6.5,-10.5,3.4),(6.5,-6.2,2.4),"waterfall-outlet-closeup")
look((8.6,-10,2.2),(6.5,-7.0,1.2),"waterfall-mid-closeup")
look((6.5,-11,1.6),(6.5,-8.2,0.25),"waterfall-foam-closeup")
look((0,-21,11),(0,0,1.8),"family-combo")
look((-10,-4.5,3.2),(-10,3.5,2.6),"apple-cream-closeup")
# dynamic frames of waterfall (foam/mist animation baked in GLB)
scene.frame_start=1; scene.frame_end=48
look_loc=(11.5,-12.5,6); tgt=(6.5,-6.5,1.3)
co.location=look_loc; d=Vector(tgt)-Vector(look_loc); co.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
os.makedirs(f"{OUT}/renders/dynamic",exist_ok=True)
scene.render.resolution_x=854; scene.render.resolution_y=480; scene.cycles.samples=6
for fr in range(1,49,4):
    scene.frame_set(fr)
    scene.render.filepath=f"{OUT}/renders/dynamic/frame-{fr:03d}.png"
    bpy.ops.render.render(write_still=True)
print("RENDER_ALL_DONE")
