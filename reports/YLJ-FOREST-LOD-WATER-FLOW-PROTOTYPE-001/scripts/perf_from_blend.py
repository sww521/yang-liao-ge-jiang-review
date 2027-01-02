import bpy,os,json,collections
WORK=os.path.expanduser("~/workspace/yang-forest-lod-water-flow-001/work")
bpy.ops.wm.open_mainfile(filepath=os.path.join(WORK,"scene.blend"))
def tris(o):
    if o.type!='MESH': return 0
    return sum(len(p.vertices)-2 for p in o.data.polygons)
out={}
# forest trees: name tree-oak-lodN / tree-spruce-lodN (scatter) ; row-*, hero-*
forest=[o for o in bpy.context.scene.objects if o.name.startswith("tree-")]
bylod=collections.Counter(); cnt=collections.Counter()
for o in forest:
    lod=o.name.split("-lod")[1][0]; bylod[lod]+=tris(o); cnt[lod]+=1
out["forest_meshes"]=len(forest); out["forest_tris_by_lod"]=dict(bylod); out["forest_mesh_count_by_lod"]=dict(cnt)
out["forest_total_tris"]=sum(bylod.values())
# hypothetical all-lod0: trees = meshes/2 approx (wood+leaves; lod3 has 3)
lod_metrics=json.load(open(os.path.join(WORK,"lod/lod-metrics.json")))
out["lod_metrics"]=lod_metrics
# waterfall
for name in ["falls-curtain"]:
    o=bpy.data.objects.get(name); out[name+"_tris"]=tris(o) if o else None
for c in (8,12,16):
    objs=[o for o in bpy.context.scene.objects if o.name.startswith(f"stripes{c}-")]
    out[f"stripes{c}"]={"meshes":len(objs),"tris":sum(tris(o) for o in objs)}
out["falls_transparent_meshes_12"]=1+12+len([o for o in bpy.context.scene.objects if o.name.startswith(("falls-mist","falls-foam","falls-ripple"))])
# creek
o=bpy.data.objects.get("creek-water"); out["creek_tris"]=tris(o)
out["creek_stones"]=len([o for o in bpy.context.scene.objects if "stone" in o.name])
out["total_scene_meshes"]=len([o for o in bpy.context.scene.objects if o.type=='MESH'])
out["total_scene_tris_all_variants"]=sum(tris(o) for o in bpy.context.scene.objects)
json.dump(out,open(os.path.join(WORK,"perf.json"),"w"),indent=1)
print(json.dumps(out,indent=1))
