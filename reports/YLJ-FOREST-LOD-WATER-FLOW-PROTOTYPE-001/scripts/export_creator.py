import bpy,os
WORK=os.path.expanduser("~/workspace/yang-forest-lod-water-flow-001/work")
bpy.ops.wm.open_mainfile(filepath=os.path.join(WORK,"scene.blend"))
# scene-base: everything except trees (forest built in TS from LOD prefabs), row/hero/context
keep=[]
for o in bpy.context.scene.objects:
    if o.type!='MESH': continue
    if o.name.startswith(("tree-","row-","hero-")): continue
    if o.name in ("Cam","Sun","Fill"): continue
    keep.append(o)
# context trees were placed via place_tree -> names tree-* already excluded
bpy.ops.object.select_all(action='DESELECT')
for o in keep: o.select_set(True); o.hide_viewport=False; o.hide_render=False
bpy.context.view_layer.objects.active=keep[0]
out=os.path.join(WORK,"creator/scene-base.glb")
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',use_selection=True,export_yup=True,export_apply=True)
print("scene-base",len(keep),"objects",os.path.getsize(out))
print(sorted(o.name for o in keep))
