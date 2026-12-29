import bpy, json, hashlib
import numpy as np
bpy.ops.wm.open_mainfile(filepath='/home/hatch/workspace/yang-bell-cavity-close/out/sheep-runtime-bell65.blend')
for o in bpy.data.objects:
    info={'name':o.name,'type':o.type,'parent':o.parent.name if o.parent else None,'loc':tuple(round(v,4) for v in o.location),'scale':tuple(round(v,4) for v in o.scale)}
    if o.type=='MESH':
        m=o.data; m.calc_loop_triangles()
        co=np.empty(len(m.vertices)*3); m.vertices.foreach_get('co',co)
        info.update(verts=len(m.vertices),tris=len(m.loop_triangles),polys=len(m.polygons),
            bbox_min=[round(float(co[i::3].min()),4) for i in range(3)],
            bbox_max=[round(float(co[i::3].max()),4) for i in range(3)],
            mats=[s.material.name if s.material else None for s in o.material_slots],
            vgroups=[g.name for g in o.vertex_groups],
            uv=[l.name for l in m.uv_layers],
            color_attrs=[c.name for c in m.color_attributes],
            mods=[(md.name,md.type) for md in o.modifiers],
            shape_keys=[k.name for k in m.shape_keys.key_blocks] if m.shape_keys else [])
    if o.type=='ARMATURE':
        info['bones']=[(b.name,b.parent.name if b.parent else None) for b in o.data.bones]
    print('OBJ',json.dumps(info,ensure_ascii=False))
print('ACTIONS',[(a.name,len(a.fcurves)) for a in bpy.data.actions])
print('IMAGES',[(i.name,tuple(i.size),i.filepath) for i in bpy.data.images])
print('MATERIALS',[m.name for m in bpy.data.materials])
for m in bpy.data.materials:
    if m.use_nodes:
        print('MAT',m.name,[(n.name,n.type) for n in m.node_tree.nodes])
