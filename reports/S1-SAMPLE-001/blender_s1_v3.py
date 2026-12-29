import bpy,math,random,sys
argv=sys.argv[sys.argv.index("--")+1:]; mode,out=argv[0],argv[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(name,rgb,rough=.85,alpha=1):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value=(*(c**2.2 for c in rgb),1); b.inputs["Roughness"].default_value=rough
    if alpha<1: b.inputs["Alpha"].default_value=alpha; m.blend_method='BLEND'
    return m
pals={"A":dict(sky=(.62,.84,.96),grass=(.38,.72,.28),grass2=(.55,.85,.35),water=(.15,.65,.9),wood=(.55,.34,.18),sun=3.4,world=.65),
"B":dict(sky=(.55,.86,1),grass=(.42,.88,.42),grass2=(.65,.98,.5),water=(.25,.8,.95),wood=(.68,.42,.22),sun=4.2,world=.8),
"C":dict(sky=(.25,.68,1),grass=(.22,.75,.2),grass2=(.45,.92,.3),water=(.05,.55,.95),wood=(.5,.3,.15),sun=5.2,world=.9)}
fur=mode if mode.startswith("M") else "neutral"; pal=pals[mode if mode in pals else "C"]
def sph(loc,scale,material):
    bpy.ops.mesh.primitive_uv_sphere_add(location=loc,segments=24,ring_count=16); o=bpy.context.object; o.scale=scale; o.data.materials.append(material); bpy.ops.object.shade_smooth(); return o
def cube(loc,scale,material,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(location=loc); o=bpy.context.object; o.scale=scale; o.rotation_euler=rot; o.data.materials.append(material); return o
def cyl(loc,r,d,material,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cylinder_add(location=loc,radius=r,depth=d,rotation=rot,vertices=24); o=bpy.context.object; o.data.materials.append(material); bpy.ops.object.shade_smooth(); return o
grass=mat("grass",pal["grass"],1); grass2=mat("grass2",pal["grass2"],1); rock=mat("rock",(.45,.42,.4),.95)
wood=mat("wood",pal["wood"],.8); wood2=mat("wood2",(.72,.48,.26),.8); red=mat("redcrate",(.78,.22,.16),.75)
water=mat("water",pal["water"],.15,.82); foam=mat("foam",(.95,.99,1),.4,.9); metal=mat("metal",(.42,.3,.22),.45)
# floating island: grass top, rock cliff cone below
sph((0,1.2,-.55),(6.5,4.6,1.1),grass)
bpy.ops.mesh.primitive_cone_add(location=(0,1.2,-2.6),radius1=5.6,radius2=.6,depth=3.6,vertices=28)
o=bpy.context.object; o.scale=(1,.72,1); o.data.materials.append(rock); bpy.ops.object.shade_smooth()
sph((-4.6,3.4,.1),(2.2,1.6,.75),grass); sph((4.8,3.2,.2),(2.4,1.7,.85),grass)
# clouds below / balloons
for x,y,z,s in [(-5,-1,-2.2,1.4),(5,-1,-2.4,1.6),(0,-3,-3,1.8),(-7,3,-1,1.2),(7,3,-1,1.2)]:
    for dx in (-.8,0,.8): sph((x+dx*s,y,z),(s,s*.55,s*.5),mat("cloud",(1,1,1),1))
for x,c in [(-5.6,(.1,.7,.85)),(-4.9,(.9,.3,.45)),(5.8,(1,.85,.25))]:
    sph((x,4.2,3.4),(.55,.55,.68),mat("balloon",c,.35)); cyl((x,4.2,2.55),.015,1.1,mat("string",(.3,.25,.2)))
# lush grass blades + flowers + clover
random.seed(11)
for _ in range(1800):
    x,y=random.uniform(-5.8,5.8),random.uniform(-2.6,4.4)
    if (x/6.2)**2+((y-1.2)/4.3)**2>1: continue
    h=random.uniform(.22,.55)
    bpy.ops.mesh.primitive_cone_add(location=(x,y,h/2),radius1=.035,radius2=0,depth=h,vertices=6)
    o=bpy.context.object; o.rotation_euler=(random.uniform(-.25,.25),random.uniform(-.25,.25),0)
    o.data.materials.append(grass2 if random.random()>.45 else grass)
for _ in range(260):
    x,y=random.uniform(-5.5,5.5),random.uniform(-2.4,4.2)
    if (x/6.2)**2+((y-1.2)/4.3)**2>1: continue
    c=random.choice([(1,.45,.75),(1,.85,.25),(.75,.5,1),(1,1,1),(.95,.25,.3)])
    sph((x,y,.14),(.075,.075,.05),mat("flower",c,.6)); sph((x,y,.18),(.03,.03,.03),mat("center",(1,.8,.2),.6))
# waterfall left + pool + foam
cube((-4.9,2.6,-.7),(.85,.12,2.3),water)
for i in range(5): cube((-5.5+i*.3,2.45,-.7),(.09,.05,2.25),foam)
sph((-4.7,.4,-1.75),(1.7,1.2,.28),water)
for _ in range(45): sph((random.uniform(-6,-3.4),random.uniform(-.5,1.4),-1.5),(random.uniform(.08,.22),)*3,foam)
# rope bridge to right-back
for i in range(7):
    x=2.2+i*.62; z=1.05+math.sin(i/6*math.pi)*.25
    cube((x,3.5,z),(.27,.62,.07),wood2 if i%2 else red,(0,0,random.uniform(-.04,.04)))
    cyl((x,2.92,z-.12),.035,.55,mat("rope",(.82,.72,.5),1),(math.radians(90),0,0))
    cyl((x,4.08,z-.12),.035,.55,mat("rope2",(.82,.72,.5),1),(math.radians(90),0,0))
# red crates + ramp + barrel + stump
for loc,s in [((-2.7,1.9,.55),.55),((-2.7,1.9,1.62),.5),((-1.65,2.1,.48),.48)]:
    cube(loc,(s,s,s),red)
    for r in (.7,-.7): cube((loc[0],loc[1]-s-.02,loc[2]),(.08,.03,s*1.25),wood,(0,0,r))
cube((-2.1,.55,.75),(.5,1.15,.09),wood2,(math.radians(-38),0,0))
cyl((-3.8,.7,.55),.42,1.1,wood)
for dz in (-.35,.35):
    bpy.ops.mesh.primitive_torus_add(location=(-3.8,.7,.55+dz),major_radius=.43,minor_radius=.035); bpy.context.object.data.materials.append(metal)
cyl((2.7,-.7,.42),.55,.84,wood2); cyl((2.7,-.7,.86),.52,.05,mat("stumpTop",(.88,.72,.5),.9)); sph((2.95,-.85,.92),(.34,.3,.1),grass2)
# sluice gear + pipes right
cyl((4.3,1.1,1.15),.62,.22,metal,(math.radians(90),0,0))
for i in range(10):
    a=i/10*6.28; cube((4.3+.68*math.cos(a),1.1,1.15+.68*math.sin(a)),(.13,.13,.13),metal,(0,-a,0))
cyl((4.3,1.1,2.15),.16,1.5,metal); cyl((5.1,1.1,.75),.3,1.5,metal,(0,math.radians(90),0))
for x,y,s in [(-4, -1.4,.5),(4.2,-1.6,.65),(-1.8,-2,.4)]:
    bpy.ops.mesh.primitive_ico_sphere_add(location=(x,y,s*.5),radius=s,subdivisions=2); o=bpy.context.object; o.scale=(1,.8,.75); o.data.materials.append(rock)
# sheep (reference middle, promo white clumps)
cream=mat("cream",(1,.97,.9),1); cream2=mat("cream2",(.95,.9,.8),1); face=mat("face",(1,.88,.75),.65)
for dx in (-.42,-.15,.2,.45): sph((dx,-.15,.18),(.13,.13,.2),mat("hoof",(.25,.2,.18),.8))
if fur=="M2":
    for i in range(6,0,-1): sph((0,0,.78),(.78+i*.045,.68+i*.04,.72+i*.04),mat(f"shell{i}",(1-i*.012,.97-i*.015,.9-i*.02),1))
else:
    sph((0,0,.78),(.78,.68,.72),cream); random.seed(3)
    for _ in range(130 if fur in ("M1","M3") else 75):
        a=random.uniform(0,6.28); z=random.uniform(-.55,.92); r=math.sqrt(max(0,1-z*z)); s=random.uniform(.13,.23)
        sph((.74*r*math.cos(a),.64*r*math.sin(a)-.08,.78+.68*z),(s,s,s),cream if random.random()>.35 else cream2)
    if fur=="M3":
        for i in range(3): sph((0,.14,.78),(.84+i*.04,.58,.78+i*.04),cream2)
for s in (-1,1):
    bpy.ops.mesh.primitive_torus_add(location=(s*.52,-.22,1.6),major_radius=.29,minor_radius=.105,rotation=(math.radians(90),0,0))
    bpy.context.object.data.materials.append(mat("horn",(.58,.36,.2),.55))
    sph((s*.6,-.4,1.36),(.23,.09,.13),mat("ear",(1,.82,.72),.65))
sph((0,-.48,1.3),(.5,.34,.46),face); random.seed(5)
for _ in range(32):
    s=random.uniform(.12,.21); sph((random.uniform(-.5,.5),-.42,1.7+random.uniform(-.08,.16)),(s,s,s),cream)
for s in (-1,1):
    sph((s*.22,-.8,1.36),(.14,.06,.17),mat("eyeW",(1,1,1),.25)); sph((s*.22,-.86,1.34),(.065,.03,.085),mat("eye",(.22,.11,.06),.2))
    cube((s*.24,-.82,1.56),(.2,.03,.045),mat("brow",(.15,.11,.09),.8),(0,0,s*-.35))
sph((0,-.62,.8),(.15,.1,.18),mat("bell",(1,.72,.16),.28))

# grass color patches for texture layers
random.seed(21)
for _ in range(140):
    x,y=random.uniform(-5.8,5.8),random.uniform(-2.6,4.4)
    if (x/6.2)**2+((y-1.2)/4.3)**2>1: continue
    sph((x,y,.03),(random.uniform(.35,.9),random.uniform(.25,.6),.045),grass2 if random.random()>.5 else mat("patch",(.28,.6,.22),1))
# trees and bushes
for tx,ty,ts in [(-4.6,1.8,1.0),(5.2,3.4,.9),(-3.4,3.6,.8),(3.6,-2.4,.75)]:
    cyl((tx,ty,.7*ts),.14*ts,1.4*ts,wood)
    for dx,dy,dz,r in [(0,0,1.8,.85),(-.45,0,1.45,.6),(.45,0,1.5,.65),(0,.3,1.55,.55)]:
        sph((tx+dx*ts,ty+dy*ts,dz*ts),(r*ts,r*ts,r*.85*ts),grass2)
for bx,by in [(-2.4,-2.2),(2.6,1.6),(-5.2,-.4),(1.8,-2.9),(-1.8,3.1)]:
    sph((bx,by,.32),(.55,.5,.4),grass2)
for i in range(9):
    sph((-2.8+i*.7,-1.35+.25*((i%3)-1),.06),(.34,.26,.07),rock)

bpy.ops.object.camera_add(location=(0,-16,10.5),rotation=(math.radians(57),0,0)); bpy.context.scene.camera=bpy.context.object
bpy.ops.object.light_add(type='SUN',location=(6,-5,9),rotation=(math.radians(48),0,math.radians(35))); bpy.context.object.data.energy=pal["sun"]
w=bpy.data.worlds.new("W"); bpy.context.scene.world=w; w.use_nodes=True
w.node_tree.nodes["Background"].inputs[0].default_value=(*(c**2.2 for c in pal["sky"]),1); w.node_tree.nodes["Background"].inputs[1].default_value=pal["world"]
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=128; sc.cycles.device='GPU'
prefs=bpy.context.preferences.addons['cycles'].preferences; prefs.compute_device_type='CUDA'; prefs.get_devices(); [setattr(d,'use',True) for d in prefs.devices]
sc.render.resolution_x=1280; sc.render.resolution_y=720; sc.render.filepath=out
if out.endswith('.blend'):
    bpy.ops.wm.save_as_mainfile(filepath=out)
    bpy.ops.export_scene.gltf(filepath=out.replace('.blend','.glb'),export_format='GLB')
else:
    bpy.ops.render.render(write_still=True)
