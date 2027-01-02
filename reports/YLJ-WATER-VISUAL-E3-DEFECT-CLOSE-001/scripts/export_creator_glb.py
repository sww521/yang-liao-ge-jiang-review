import bpy, os
ROOT=os.path.expanduser("~/workspace/yang-water-e3-close-001/stage/reports/YLJ-WATER-VISUAL-E3-DEFECT-CLOSE-001")
# remove sheep (loaded separately, frozen read-only)
for o in list(bpy.context.scene.objects):
    if o.name.startswith("SHEEP_") or o.name=="A_cliff" or o.name.startswith("FXE_C_"):
        bpy.data.objects.remove(o,do_unlink=True)
# join decor by material to cut draw calls
groups={}
for o in list(bpy.context.scene.objects):
    if o.type!='MESH': continue
    if not any(k in o.name for k in ("falls","_pool","sea","topstream")) or o.name.endswith("_floor") or o.name.startswith("FXW_"):
        key=((o.name.split("_")[0]+"_"+o.name.split("_")[1]+"_") if o.name.startswith("FX") and len(o.name.split("_"))>1 else "")+(o.data.materials[0].name if o.data.materials else "none")
        groups.setdefault(key,[]).append(o)
for key,objs in groups.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0]
    bpy.ops.object.join()
    bpy.context.object.name=key if key.startswith("FX") else "DECOR_"+key
print("nodes after join",len(bpy.context.scene.objects))
tris=sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in bpy.context.scene.objects if o.type=='MESH')
print("tris",tris)
for img in bpy.data.images:
    if img.size[0]>256: img.scale(256,256)
out=os.path.join(ROOT,"creator-project","water-visual-prototype","assets","resources","water-scene.glb")
os.makedirs(os.path.dirname(out),exist_ok=True)
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',export_apply=True,export_yup=True)
print("creator glb bytes",os.path.getsize(out))
