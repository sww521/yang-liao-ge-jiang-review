# 供体 GLB 导出脚本（线 C，2026-12-11）
# 用途：从 V2.1 .blend 的工作副本中只导出嘴网格为独立小 GLB。
# 来源：V2.1 .blend 的副本 /tmp/mouth-donor-work.blend（原件只读未动）。
# 导出方式：保留完整骨架（SheepArmature，9 根骨骼），只留 Mouth 对象；
#   其余 28 个网格对象全部删除；不新建任何几何、不改任何顶点。
# 导出设置与 V2.1 一致（检查报告 §12），唯一偏差：export_animations=False
#   （供体不需要动画剪辑；避免 6 个动作被误认为测试资产；不影响蒙皮导出）。
# 运行：blender -b /tmp/mouth-donor-work.blend --python export_mouth_donor.py
import bpy

OUT = "/home/hatch/workspace/goals/yang-liao-ge-jiang-mini-game/hidden_files/mesh-swap-test-package-2026-12-11/mouth-donor-v2.1.glb"

print("=== 导出前场景对象 ===")
for o in bpy.data.objects:
    print(f"  {o.name!r} type={o.type} mesh={o.data.name if o.type=='MESH' else '-'}")

# 只保留 Mouth 网格对象与 Armature 对象，其余全部删除
keep = set()
for o in bpy.data.objects:
    if o.type == 'ARMATURE':
        keep.add(o.name)
    elif o.type == 'MESH' and o.data and o.data.name == 'SmileCurveV21':
        keep.add(o.name)
print("保留对象:", sorted(keep))
for o in list(bpy.data.objects):
    if o.name not in keep:
        bpy.data.objects.remove(o, do_unlink=True)

print("=== 导出后剩余对象 ===")
for o in bpy.data.objects:
    print(f"  {o.name!r} type={o.type}")
    if o.type == 'MESH':
        me = o.data
        print(f"    mesh={me.name!r} verts={len(me.vertices)} polys={len(me.polygons)}")
        mods = [(m.type, m.object.name if getattr(m, 'object', None) else None) for m in o.modifiers]
        print(f"    modifiers={mods}")
        print(f"    vertex_groups={[g.name for g in o.vertex_groups]}")
    if o.type == 'ARMATURE':
        print(f"    bones={[b.name for b in o.data.bones]}")

# 确保只导出剩余对象（此时场景里只剩 Mouth + Armature，全量导出即等价）
bpy.ops.export_scene.gltf(
    filepath=OUT,
    export_format='GLB',
    export_yup=True,
    export_apply=False,
    export_animations=False,
    export_skins=True,
    export_morph=False,
    export_cameras=False,
    export_lights=False,
)
print("导出完成:", OUT)
