import bpy, math, os, random
from mathutils import Vector
random.seed(730)
OUT=os.path.expanduser("~/workspace/yang-visual-training-001/stage/reports/YLJ-VISUAL-COGNITION-TRAINING-001")
ASSETS=os.path.expanduser("~/workspace/yang-hunyuan-final-close-001/stage/reports/YLJ-A8-HUNYUAN-AI-ASSET-PROTOTYPE-001/final-close-001/assets")
def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(name,color,rough=0.9,alpha=1.0):
    m=bpy.data.materials.new(name); m.use_nodes=True; bs=m.node_tree.nodes["Principled BSDF"]
    bs.inputs["Base Color"].default_value=(*color,1); bs.inputs["Roughness"].default_value=rough; bs.inputs["Alpha"].default_value=alpha
    if alpha<1: m.surface_render_method='BLENDED'
    return m
M={}
def mats():
    M.clear()
    M.update({'grass':mat("grass",(0.14,0.52,0.13)),'grass2':mat("grass2",(0.22,0.62,0.16)),
    'dirt':mat("dirt",(0.35,0.22,0.11)),'wood':mat("wood",(0.32,0.18,0.07)),'wood2':mat("wood2",(0.45,0.28,0.12)),
    'stone':mat("stone",(0.45,0.42,0.38)),'white':mat("sheep_white",(0.95,0.93,0.88),1.0),
    'pink':mat("flower_pink",(0.85,0.35,0.55)),'yellow':mat("flower_yellow",(0.95,0.75,0.15)),
    'leaf':mat("leaf",(0.07,0.40,0.08)),'leaf2':mat("leaf2",(0.15,0.55,0.10)),
    'mountain':mat("mountain",(0.35,0.55,0.65)),'rope':mat("rope",(0.55,0.42,0.25))})
def imp(path,loc,rot=0,scale=1.0):
    before=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=path)
    for img in bpy.data.images:
        if img.name.startswith('texture'): img.name=os.path.basename(path)+img.name
    for o in bpy.data.objects:
        if o not in before and o.parent is None:
            o.location=(o.location.x*scale+loc[0],o.location.y*scale+loc[1],o.location.z*scale+loc[2])
            o.rotation_euler.z+=rot; o.scale=(o.scale.x*scale,o.scale.y*scale,o.scale.z*scale)
def terrain(radius=11,height=0.7):
    bpy.ops.mesh.primitive_circle_add(vertices=48,radius=radius,fill_type='TRIFAN',location=(0,0,0))
    o=bpy.context.object; o.name="terrain"
    # subdivide via simple: use grid instead
    bpy.data.objects.remove(o)
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=40,y_subdivisions=40,size=radius*2,location=(0,0,0))
    o=bpy.context.object; o.name="terrain"
    for v in o.data.vertices:
        d=math.hypot(v.co.x,v.co.y)
        v.co.z=height*math.sin(v.co.x*0.35)*math.cos(v.co.y*0.3)-max(0,d-radius*0.75)*0.55
        if d>radius: v.co.z-= (d-radius)*1.2
    o.data.materials.append(M['grass'])
    for p in o.data.polygons: p.use_smooth=True
    # cliff skirt
    bpy.ops.mesh.primitive_cone_add(vertices=32,radius1=radius*0.55,radius2=radius*0.98,depth=3.2,location=(0,0,-2.2))
    c=bpy.context.object; c.name="cliff_skirt"; c.data.materials.append(M['grass'])
    for p in c.data.polygons: p.use_smooth=False
def patches(n=14,area=8):
    for i in range(n):
        bpy.ops.mesh.primitive_circle_add(vertices=10,radius=random.uniform(0.7,1.6),fill_type='NGON',
            location=(random.uniform(-area,area),random.uniform(-area,area),0.24))
        o=bpy.context.object; o.scale=(1.4,0.8,1); o.rotation_euler.z=random.uniform(0,3)
        o.data.materials.append(M['grass2'])
def tufts(n,area=9,zbase=0.2):
    for i in range(n):
        x,y=random.uniform(-area,area),random.uniform(-area,area)
        if math.hypot(x,y)>area: continue
        bpy.ops.mesh.primitive_cone_add(vertices=6,radius1=0.24,radius2=0.05,depth=random.uniform(0.22,0.42),location=(x,y,zbase))
        o=bpy.context.object; o.data.materials.append(M['grass2'] if i%2 else M['leaf2'])
def flowers(n,area=8):
    for i in range(n):
        x,y=random.uniform(-area,area),random.uniform(-area,area)
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=0.09,location=(x,y,0.35))
        o=bpy.context.object; o.data.materials.append(M['pink'] if i%2 else M['yellow'])
def bush(loc,r=0.7):
    for k in range(10):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=r*random.uniform(0.35,0.55),
            location=(loc[0]+random.uniform(-r,r)*0.7,loc[1]+random.uniform(-r,r)*0.7,loc[2]+random.uniform(0,r*0.7)))
        o=bpy.context.object; o.data.materials.append(M['leaf'] if k%2 else M['leaf2'])
        for p in o.data.polygons: p.use_smooth=False
def sheep_placeholder(loc):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3,radius=0.55,location=(loc[0],loc[1],loc[2]+0.65))
    o=bpy.context.object; o.name="sheep_placeholder_readonly"; o.scale=(1.15,0.95,0.9); o.data.materials.append(M['white'])
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=0.32,location=(loc[0]+0.55,loc[1],loc[2]+0.95))
    h=bpy.context.object; h.data.materials.append(M['white'])
    for dx,dy in [(-0.35,-0.25),(-0.35,0.25),(0.35,-0.25),(0.35,0.25)]:
        bpy.ops.mesh.primitive_cylinder_add(radius=0.09,depth=0.5,location=(loc[0]+dx,loc[1]+dy,loc[2]+0.25))
        bpy.context.object.data.materials.append(M['white'])
def setup_render(gray=False):
    s=bpy.context.scene
    sd=bpy.data.lights.new("Sun","SUN"); sd.energy=4.5; sd.color=(1,0.86,0.68); sd.angle=0.5
    sun=bpy.data.objects.new("Sun",sd); s.collection.objects.link(sun)
    sun.rotation_euler=(math.radians(50),math.radians(10),math.radians(-40))
    w=bpy.data.worlds.new("W"); s.world=w; w.use_nodes=True
    w.node_tree.nodes["Background"].inputs[0].default_value=(0.5,0.5,0.5,1) if gray else (0.45,0.72,0.98,1)
    w.node_tree.nodes["Background"].inputs[1].default_value=0.6
    cam=bpy.data.cameras.new("C"); cam.lens=38; co=bpy.data.objects.new("C",cam); s.collection.objects.link(co); s.camera=co
    s.render.engine='CYCLES'; s.cycles.samples=10; s.cycles.use_denoising=True
    s.render.resolution_x=1280; s.render.resolution_y=720
    s.view_settings.view_transform='Standard'; s.view_settings.exposure=-0.2
    if gray:
        for m in bpy.data.materials:
            if m.use_nodes and "Principled BSDF" in m.node_tree.nodes:
                bs=m.node_tree.nodes["Principled BSDF"]; c=bs.inputs["Base Color"].default_value
                g=0.3*c[0]+0.59*c[1]+0.11*c[2]; bs.inputs["Base Color"].default_value=(g,g,g,1)
    return co
def shot(co,loc,tgt,path):
    co.location=loc; d=Vector(tgt)-Vector(loc); co.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
    bpy.context.scene.render.filepath=path; bpy.ops.render.render(write_still=True); print("SHOT",path)
def save(name):
    bpy.ops.wm.save_as_mainfile(filepath=f"{OUT}/blender-source/{name}.blend")
# FOREST
clear(); mats(); terrain(11,0.7)
imp(f"{ASSETS}/trees/tree_large_round.glb",(-5,3,0.2),0.4); imp(f"{ASSETS}/trees/tree_large_oak_layered.glb",(4.5,3.5,0.1),-0.3)
imp(f"{ASSETS}/trees/tree_medium_pine_tiers.glb",(-7,-1,0),0); imp(f"{ASSETS}/trees/tree_medium_willow_droop.glb",(7,0,0),0.8)
imp(f"{ASSETS}/trees/tree_large_apple_cream.glb",(0,5.5,-0.2),0.2,0.85); imp(f"{ASSETS}/trees/tree_medium_tall.glb",(-2.5,6,-0.3),0,0.9)
imp(f"{ASSETS}/rocks/rock_main_moss_boulder.glb",(3,-3,0)); imp(f"{ASSETS}/rocks/rock_aux_round.glb",(-4,-4,0))
for loc in [(-3,0,0.2),(2,1,0.3),(6,-3.5,0),(-6,4,0)]: bush(loc)
patches(); tufts(220); flowers(60); sheep_placeholder((0,-1.5,0.1))
co=setup_render(); save("forest-exam")
shot(co,(0,-16,8),(0,1,1.5),f"{OUT}/forest-exam/forest-front.png")
shot(co,(15,-2,6),(0,1,1.5),f"{OUT}/forest-exam/forest-side.png")
shot(co,(11,-12,9),(0,1,1.2),f"{OUT}/forest-exam/forest-three-quarter.png")
shot(co,(3.5,-6,2.5),(0,-1,0.8),f"{OUT}/forest-exam/forest-closeup.png")
shot(co,(0,-24,14),(0,2,1),f"{OUT}/forest-exam/forest-far.png")
# gray same camera
co2=setup_render(gray=True)
shot(co2,(0,-16,8),(0,1,1.5),f"{OUT}/forest-exam/forest-gray.png")
# WATERFALL
clear(); mats(); terrain(10,0.4)
imp(f"{ASSETS}/waterfall/waterfall_cliff_combo.glb",(0,1.5,0))
imp(f"{ASSETS}/trees/tree_medium_willow_droop.glb",(-5.5,2,0),0.5,0.9); imp(f"{ASSETS}/trees/tree_medium_pine_tiers.glb",(5.5,2.5,0))
imp(f"{ASSETS}/rocks/rock_aux_pointy.glb",(-3.5,-2.5,0)); imp(f"{ASSETS}/rocks/rock_aux_flat.glb",(3.8,-2,0))
bush((-4,0,0.2)); bush((4.5,-0.5,0.2)); patches(10,7); tufts(140,8); flowers(30,7); sheep_placeholder((1.8,-3.2,0))
co=setup_render(); save("waterfall-exam")
shot(co,(0,-14,6),(0,0.5,1.4),f"{OUT}/waterfall-exam/waterfall-front.png")
shot(co,(12,0,4),(0,0.5,1.3),f"{OUT}/waterfall-exam/waterfall-side.png")
shot(co,(9,-10,7),(0,0.5,1.2),f"{OUT}/waterfall-exam/waterfall-three-quarter.png")
shot(co,(0,-6,3.4),(0,0.8,2.6),f"{OUT}/waterfall-exam/waterfall-outlet-closeup.png")
shot(co,(0,-7,1.6),(0,-1.2,0.3),f"{OUT}/waterfall-exam/waterfall-foam-closeup.png")
# ISLAND
clear(); mats(); terrain(13,0.9)
imp(f"{ASSETS}/waterfall/waterfall_cliff_combo.glb",(-6,4,0),0.5,0.9)
imp(f"{ASSETS}/trees/tree_large_round.glb",(5,4,0.2),0.3); imp(f"{ASSETS}/trees/tree_large_oak_layered.glb",(8,-1,0),-0.4,0.9)
imp(f"{ASSETS}/trees/tree_medium_pine_tiers.glb",(-2,7,-0.2)); imp(f"{ASSETS}/trees/tree_medium_willow_droop.glb",(2,6.5,-0.2),0.7,0.85)
imp(f"{ASSETS}/rocks/rock_main_moss_boulder.glb",(6,-4,0)); imp(f"{ASSETS}/rocks/rock_main_tall_pillar.glb",(-8,-2,0))
# path stones
for i in range(9):
    bpy.ops.mesh.primitive_circle_add(vertices=9,radius=0.55,fill_type='NGON',location=(-4+i*1.05,-4.5+math.sin(i)*0.8,0.28))
    bpy.context.object.data.materials.append(M['stone'])
# wooden bridge + crates + barrel
for i in range(7):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(-1.5+i*0.55,1.8,0.75+math.sin(i/6*math.pi)*0.35))
    o=bpy.context.object; o.scale=(0.26,1.1,0.07); o.rotation_euler=(0,0,0); o.data.materials.append(M['wood'] if i%2 else M['wood2'])
for x in (-1.7,2.0):
    for y in (0.9,2.7):
        bpy.ops.mesh.primitive_cylinder_add(radius=0.09,depth=1.5,location=(x,y,0.7)); bpy.context.object.data.materials.append(M['wood'])
for loc,s in [((4,-2.5,0.45),0.9),((4.9,-2.2,0.35),0.7),((4.4,-2.4,1.25),0.65)]:
    bpy.ops.mesh.primitive_cube_add(size=s,location=loc); o=bpy.context.object; o.rotation_euler.z=random.uniform(0,0.6); o.data.materials.append(M['wood2'])
bpy.ops.mesh.primitive_cylinder_add(radius=0.42,depth=0.9,location=(3.2,-3.4,0.45)); bpy.context.object.data.materials.append(M['wood'])
# far mountains
for loc,r,h in [((-26,34,-3),8,9),((0,40,-3),11,12),((26,33,-3),7,8)]:
    bpy.ops.mesh.primitive_cone_add(vertices=7,radius1=r,radius2=r*0.15,depth=h,location=loc)
    o=bpy.context.object; o.data.materials.append(M['mountain'])
    for p in o.data.polygons: p.use_smooth=False
bush((-3,-1,0.3)); bush((7,2,0.2)); patches(16,10); tufts(260,11); flowers(70,10); sheep_placeholder((0.5,-3.5,0.15))
co=setup_render(); save("island-exam")
shot(co,(0,-20,11),(0,1.5,1.5),f"{OUT}/island-exam/island-front.png")
shot(co,(18,-3,8),(0,1.5,1.5),f"{OUT}/island-exam/island-side.png")
shot(co,(14,-15,12),(0,1.5,1.2),f"{OUT}/island-exam/island-three-quarter.png")
shot(co,(0,-30,18),(0,3,1),f"{OUT}/island-exam/island-far.png")
print("EXAMS_DONE")
