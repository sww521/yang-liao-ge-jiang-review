import bpy,bmesh,os,json,hashlib,sys
BASE=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BLEND=os.path.join(BASE,"creator-project","source-sheep.blend")
def sha(p): return hashlib.sha256(open(p,'rb').read()).hexdigest()
if not os.path.isfile(BLEND): print("FAIL blend missing"); sys.exit(2)
print("BLEND",BLEND,os.path.getsize(BLEND),sha(BLEND),"blender",bpy.app.version_string)
bpy.ops.wm.open_mainfile(filepath=BLEND)  # audit copy in memory only, never saved
res={"blend_path":BLEND,"blend_sha256":sha(BLEND),"blender_version":bpy.app.version_string,
"weld_tolerance":0.0005,"weld_on_audit_copy_only":True,"objects":{}}
for o in bpy.data.objects:
 if o.type!='MESH': continue
 bm=bmesh.new(); bm.from_mesh(o.data); before=len(bm.verts)
 bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=0.0005)
 res["objects"][o.name]={"verts_before_weld":before,"verts_after_weld":len(bm.verts),"edges":len(bm.edges),"faces":len(bm.faces),
  "open_edges":sum(1 for e in bm.edges if len(e.link_faces)==1),
  "nonmanifold_edges":sum(1 for e in bm.edges if len(e.link_faces)>2)}
 bm.free()
json.dump(res,open(os.path.join(BASE,"logs","blend-weld-audit.json"),'w'),ensure_ascii=False,indent=1)
print(json.dumps(res,ensure_ascii=False)); print("PASS (not saved)")
