import bpy,math,mathutils,os,json,bmesh,collections
ROOT=os.path.expanduser("~/workspace/yang-defect-close-001"); OUT=os.path.join(ROOT,"evidence-e3-close-001/images"); os.makedirs(OUT,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT,"export/sheep-defect-close.glb"))
print("OBJECTS",[(o.name,o.type,len(o.data.vertices) if o.type=='MESH' else None) for o in bpy.data.objects])
# audit
audit={}
for o in bpy.data.objects:
 if o.type!='MESH': continue
 bm=bmesh.new(); bm.from_mesh(o.data)
 open_e=sum(1 for e in bm.edges if len(e.link_faces)==1); non=sum(1 for e in bm.edges if len(e.link_faces)>2)
 audit[o.name]={'vertices':len(o.data.vertices),'edges':len(bm.edges),'faces':len(bm.faces),'open_edges':open_e,'nonmanifold_edges':non,
 'vertex_groups':[g.name for g in o.vertex_groups],'zero_weight_vertices':sum(1 for v in o.data.vertices if not v.groups or sum(g.weight for g in v.groups)==0),
 'uv_layers':[u.name for u in o.data.uv_layers],'materials':[m.name if m else None for m in o.data.materials]}
 bm.free()
arm=[o for o in bpy.data.objects if o.type=='ARMATURE']
audit['_armature']={'bones':[b.name for b in arm[0].data.bones] if arm else [],'actions':[a.name for a in bpy.data.actions],
 'fcurves':[len(a.fcurves) for a in bpy.data.actions]}
json.dump(audit,open(os.path.join(ROOT,"evidence-e3-close-001/STRUCTURE-AUDIT.json"),'w'),ensure_ascii=False,indent=1)
print("AUDIT",json.dumps(audit,ensure_ascii=False))
sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=8;sc.cycles.max_bounces=2;sc.cycles.device='CPU';sc.cycles.use_denoising=True
w=bpy.data.worlds.new('W');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(0.8,0.9,0.97,1);w.node_tree.nodes['Background'].inputs[1].default_value=1.2
sun=bpy.data.objects.new('sun',bpy.data.lights.new('sun','SUN'));sc.collection.objects.link(sun);sun.data.energy=2.5;sun.rotation_euler=(math.radians(50),0,math.radians(30))
cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam'));sc.collection.objects.link(cam);sc.camera=cam;cam.data.lens=50
clay=bpy.data.materials.new('Clay');clay.use_nodes=True;clay.node_tree.nodes['Principled BSDF'].inputs[0].default_value=(0.75,0.75,0.75,1)
def R(name,loc,tgt,frame=1,use_clay=False):
 sc.frame_set(frame); sc.view_layers[0].material_override=clay if use_clay else None
 sc.render.resolution_x=512;sc.render.resolution_y=512;cam.location=loc
 cam.rotation_euler=(mathutils.Vector(tgt)-mathutils.Vector(loc)).to_track_quat('-Z','Y').to_euler()
 sc.render.filepath=os.path.join(OUT,name+'.jpg');sc.render.image_settings.file_format='JPEG';sc.render.image_settings.quality=92
 bpy.ops.render.render(write_still=True);print('R',name,flush=True)
V=[
('neck-left',(-1.3,-0.7,0.1),(-0.35,-0.3,-0.05)),('neck-right',(1.3,-0.7,0.1),(0.35,-0.3,-0.05)),
('neck-front-chin-chest',(0,-1.5,-0.25),(0,-0.45,-0.1)),
('ear-left-front',(-1.15,-0.85,0.3),(-0.62,-0.4,0.1)),('ear-left-back',(-1.15,0.55,0.3),(-0.62,-0.1,0.1)),
('ear-right-front',(1.15,-0.85,0.3),(0.62,-0.4,0.1)),('ear-right-back',(1.15,0.55,0.3),(0.62,-0.1,0.1)),
('collar-front',(0,-1.4,0.05),(0,-0.45,-0.05)),('collar-left',(-1.4,-0.35,0.05),(-0.4,-0.2,-0.05)),
('collar-right',(1.4,-0.35,0.05),(0.4,-0.2,-0.05)),('collar-back',(0,1.3,0.25),(0,0.1,0)),
('hoof-front-left-bottom',(-0.45,-0.85,-1.15),(-0.3,-0.35,-0.62)),('hoof-front-right-bottom',(0.45,-0.85,-1.15),(0.3,-0.35,-0.62)),
('hoof-back-left-bottom',(-0.45,0.95,-1.15),(-0.3,0.4,-0.62)),('hoof-back-right-bottom',(0.45,0.95,-1.15),(0.3,0.4,-0.62)),
('body-front',(0,-2.2,0.15),(0,0,0.05)),('body-back',(0,2.2,0.3),(0,0,0.05)),
('body-left',(-2.2,0,0.15),(0,0,0.05)),('body-right',(2.2,0,0.15),(0,0,0.05)),
('body-bottom',(0,0,-2.2),(0,0,-0.2)),('body-top-head',(0,-0.7,2.0),(0,-0.2,0.3)),
('chest-plaque',(0,-1.4,-0.3),(0,-0.55,-0.25)),('horn-root-right',(1.05,-0.75,0.85),(0.55,-0.35,0.45)),
('eye-left',(-0.35,-1.25,0.3),(-0.22,-0.55,0.18))]
for n,l,t in V: R(n,l,t)
R('neck-left-clay',(-1.3,-0.7,0.1),(-0.35,-0.3,-0.05),use_clay=True)
R('neck-right-clay',(1.3,-0.7,0.1),(0.35,-0.3,-0.05),use_clay=True)
R('collar-front-clay',(0,-1.4,0.05),(0,-0.45,-0.05),use_clay=True)
for fr in (8,15,20,25):
 R(f'anim{fr}-side',(1.9,0,-0.1),(0,0,-0.15),frame=fr)
 R(f'anim{fr}-side-close',(1.55,-0.1,-0.35),(0.2,0.1,-0.35),frame=fr)
print('DONE')
