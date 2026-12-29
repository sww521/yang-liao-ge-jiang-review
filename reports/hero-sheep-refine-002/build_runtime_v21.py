import bpy, numpy as np, hashlib, json, sys, os
from mathutils import kdtree
# Runtime: baseline runtime blend, swap FurV20 -> decimated FurV21,
# weights nearest-neighbour transferred from baseline runtime FurV20.
ARGS=sys.argv[sys.argv.index('--')+1:]; PCT=int(ARGS[0])
BASE='/home/hatch/workspace/yang-bell-cavity-close/out'
OUT='/home/hatch/workspace/yang-hero-refine-002/out'
def obj_hash(name):
    m=bpy.data.objects[name].data; co=np.empty(len(m.vertices)*3); m.vertices.foreach_get('co',co)
    return hashlib.sha256(co.tobytes()).hexdigest()
bpy.ops.wm.open_mainfile(filepath=f'{BASE}/sheep-runtime-bell{PCT}.blend')
frozen=('geometry_0','ChestPatch','Bell','BellCrown','BellRing','BellStrap','BellClapper')
before={n:obj_hash(n) for n in frozen}
arm=bpy.data.objects['SheepRig']
rig_before=[(b.name,b.parent.name if b.parent else '',tuple(b.head_local),tuple(b.tail_local)) for b in arm.data.bones]
act_before={a.name:[(fc.data_path,fc.array_index,len(fc.keyframe_points),
  tuple(round(k.co[0],4) for k in fc.keyframe_points),tuple(round(k.co[1],6) for k in fc.keyframe_points)) for fc in a.fcurves] for a in bpy.data.actions}
old=bpy.data.objects['FurV20']
old_co=np.empty(len(old.data.vertices)*3); old.data.vertices.foreach_get('co',old_co); old_co=old_co.reshape(-1,3)
bone_names=[b.name for b in arm.data.bones]
old_weights=[]
for v in old.data.vertices:
    old_weights.append([(old.vertex_groups[g.group].name,g.weight) for g in v.groups if g.weight>0.001])
with bpy.data.libraries.load(f'{OUT}/sheep-refine-v21-bell{PCT}.blend') as (df,dt):
    dt.objects=['FurV21']
new=dt.objects[0]; bpy.context.scene.collection.objects.link(new); new.name='FurV21'
bpy.data.objects.remove(old,do_unlink=True)
new.data.calc_loop_triangles(); dec=new.modifiers.new('Decimate','DECIMATE'); dec.ratio=min(0.95,19706/max(1,len(new.data.loop_triangles))); print('decimate ratio',dec.ratio)
bpy.context.view_layer.objects.active=new; bpy.ops.object.select_all(action='DESELECT'); new.select_set(True)
bpy.ops.object.modifier_apply(modifier=dec.name)
kd=kdtree.KDTree(len(old_co))
for i,p in enumerate(old_co): kd.insert(tuple(p),i)
kd.balance()
for bn in bone_names: new.vertex_groups.new(name=bn)
for v in new.data.vertices:
    _,idx,_=kd.find(tuple(v.co))
    for bn,w in old_weights[idx]: new.vertex_groups[bn].add([v.index],w,'REPLACE')
mod=new.modifiers.new('Armature','ARMATURE'); mod.object=arm; new.parent=arm
for n,h in before.items(): assert obj_hash(n)==h, f'FROZEN CHANGED {n}'
rig_after=[(b.name,b.parent.name if b.parent else '',tuple(b.head_local),tuple(b.tail_local)) for b in arm.data.bones]
assert rig_before==rig_after,'RIG CHANGED'
act_after={a.name:[(fc.data_path,fc.array_index,len(fc.keyframe_points),
  tuple(round(k.co[0],4) for k in fc.keyframe_points),tuple(round(k.co[1],6) for k in fc.keyframe_points)) for fc in a.fcurves] for a in bpy.data.actions}
assert act_before==act_after,'ACTIONS CHANGED'
print('FROZEN-OK RIG-OK ACTIONS-OK runtime',PCT,'fur verts',len(new.data.vertices))
bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/sheep-runtime-v21-bell{PCT}.blend')
bpy.ops.export_scene.gltf(filepath=f'{OUT}/sheep-runtime-v21-bell{PCT}.glb',export_format='GLB',
  export_animations=True,export_apply=False,export_image_format='JPEG')
print('RUNTIME-DONE',PCT,os.path.getsize(f'{OUT}/sheep-runtime-v21-bell{PCT}.glb'))
