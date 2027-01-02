import bpy, os
WORK = os.path.expanduser("~/workspace/yang-forest-refine-001/work")
bpy.ops.wm.open_mainfile(filepath=os.path.join(WORK, "scene-v2.blend"))
# REFINE DrawCall: merge static scene-base by material; keep curtain/creek/stripes separate
keep = []
for o in bpy.context.scene.objects:
    if o.type != 'MESH': continue
    if o.name.startswith(("tree-", "row-", "hero-", "oak-", "spruce-")): continue
    if o.name in ("Cam", "Sun", "Fill"): continue
    keep.append(o)

def group_key(o):
    n = o.name
    if n == "falls-curtain": return "falls-curtain"
    if n == "creek-water": return "creek-water"
    for c in (8, 12, 16):
        if n.startswith(f"stripes{c}-"): return f"stripes{c}-merged"
    mat = o.data.materials[0].name if o.data.materials else "none"
    return "merged-" + mat

groups = {}
for o in keep: groups.setdefault(group_key(o), []).append(o)
print("groups", {k: len(v) for k, v in groups.items()})

merged = []
for key, objs in groups.items():
    if len(objs) == 1:
        objs[0].name = key if key.startswith("stripes") else objs[0].name
        merged.append(objs[0]); continue
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    ob.name = key
    merged.append(ob)
print("merged objects", len(merged), sorted(o.name for o in merged))
bpy.ops.object.select_all(action='DESELECT')
for o in merged: o.select_set(True); o.hide_viewport = False; o.hide_render = False
bpy.context.view_layer.objects.active = merged[0]
out = os.path.join(WORK, "creator/scene-base.glb")
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_yup=True, export_apply=True)
print("scene-base merged", len(merged), "objects", os.path.getsize(out))
