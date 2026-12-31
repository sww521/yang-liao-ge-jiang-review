# Blender render script (adapted): GLB path from argv after --, else default original evidence GLB.
# Missing GLB -> prints FAIL and os._exit(2) so Blender process exit code is truly nonzero.
import bpy,math,mathutils,os,json,hashlib,platform,sys,datetime
BASE=os.path.dirname(os.path.abspath(__file__))
ORIG=os.path.join(os.path.dirname(BASE),"evidence-reconcile-e3-001")
argv=sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else []
GLB=argv[0] if argv else os.path.join(ORIG,"creator-project","assets","sheep-candidate4-final.glb")
OUT=argv[1] if len(argv)>1 else os.path.join(BASE,"logs","render-check")
def sha(p): return hashlib.sha256(open(p,'rb').read()).hexdigest()
if not os.path.isfile(GLB):
    print("BLENDER_VERSION",bpy.app.version_string,flush=True)
    print("FAIL GLB missing",GLB,flush=True); sys.stdout.flush(); os._exit(2)
print("RENDER_SOURCE",json.dumps({"input_path":GLB,"input_size":os.path.getsize(GLB),
 "input_sha256":sha(GLB),"blender_version":bpy.app.version_string,"os":platform.platform()}),flush=True)
os.makedirs(OUT,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=GLB)
sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=8;sc.cycles.device='CPU'
w=bpy.data.worlds.new('W');sc.world=w;w.use_nodes=True
w.node_tree.nodes['Background'].inputs[0].default_value=(0.8,0.9,0.97,1);w.node_tree.nodes['Background'].inputs[1].default_value=1.2
sun=bpy.data.objects.new('sun',bpy.data.lights.new('sun','SUN'));sc.collection.objects.link(sun)
sun.data.energy=2.5;sun.rotation_euler=(math.radians(50),0,math.radians(30))
cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam'));sc.collection.objects.link(cam);sc.camera=cam;cam.data.lens=50
sc.render.resolution_x=512;sc.render.resolution_y=512;cam.location=(0,-2.2,0.15)
cam.rotation_euler=(mathutils.Vector((0,0,0.05))-mathutils.Vector(cam.location)).to_track_quat('-Z','Y').to_euler()
p=os.path.join(OUT,'body-front-check.jpg');sc.render.filepath=p
sc.render.image_settings.file_format='JPEG';sc.render.image_settings.quality=92
bpy.ops.render.render(write_still=True)
print("DONE rendered",p,os.path.getsize(p),"sha_unchanged",sha(GLB),flush=True)
