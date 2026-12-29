import bpy, hashlib, sys
import numpy as np
# Independent verification: baseline ultimate-close vs cavity-close candidate.
# Prints CHECK lines; exit 1 if any FAIL.
BASE='/home/hatch/workspace/yang-bell-ultimate-close/out'
CAND='/home/hatch/workspace/yang-bell-cavity-close/out'
fails=0; checks=0
def check(name, ok, detail=''):
    global fails, checks
    checks+=1
    print(f"CHECK {'PASS' if ok else 'FAIL'} {name} {detail}")
    if not ok: fails+=1
def obj_hash(o):
    co=np.empty(len(o.data.vertices)*3); o.data.vertices.foreach_get('co',co)
    return hashlib.sha256(co.tobytes()).hexdigest()
def range_hash(mesh,a,b):
    co=np.empty((b-a)*3)
    for i,v in enumerate(mesh.vertices[a:b]): co[i*3:i*3+3]=v.co
    return hashlib.sha256(co.tobytes()).hexdigest()
def snapshot(path):
    bpy.ops.wm.open_mainfile(filepath=path)
    snap={}
    for o in bpy.data.objects:
        if o.type=='MESH':
            snap[o.name]={'hash':obj_hash(o),'verts':len(o.data.vertices),'polys':len(o.data.polygons),
                          'uv':[l.name for l in o.data.uv_layers],
                          'mats':[m.name if m else None for m in o.data.materials]}
            if o.name=='ChestPatch':
                m=o.data
                snap[o.name]['continuous']=range_hash(m,1082,4756)
                snap[o.name]['throat']=range_hash(m,4756,6438)
                snap[o.name]['tufts48']=range_hash(m,6438,8454)
                snap[o.name]['filler']=range_hash(m,0,1082)
                ca=m.color_attributes['Color']
                vals=[tuple(d.color) for d in ca.data[1082:]]
                snap[o.name]['colours']=hashlib.sha256(np.array(vals,dtype=np.float32).tobytes()).hexdigest()
        elif o.type=='ARMATURE':
            snap[o.name]={'bones':[(b.name,b.parent.name if b.parent else '',tuple(b.head_local),tuple(b.tail_local)) for b in o.data.bones]}
    snap['_actions']={a.name:[(fc.data_path,fc.array_index,len(fc.keyframe_points),
                        tuple(round(k.co[0],4) for k in fc.keyframe_points),
                        tuple(round(k.co[1],6) for k in fc.keyframe_points)) for fc in a.fcurves]
                      for a in bpy.data.actions}
    snap['_materials']={}
    for m in bpy.data.materials:
        vals=[]
        if m.use_nodes:
            for n in m.node_tree.nodes:
                if n.type=='BSDF_PRINCIPLED':
                    vals.append((round(n.inputs['Roughness'].default_value,4),
                                 tuple(round(x,4) for x in n.inputs['Base Color'].default_value)))
        snap['_materials'][m.name]=vals
    return snap

for pct in (70,65,60):
    base=snapshot(f'{BASE}/sheep-refine-bell{pct}.blend')
    cand=snapshot(f'{CAND}/sheep-refine-bell{pct}.blend')
    for name in ('geometry_0','FurV20','Bell','BellCrown','BellRing','BellStrap','BellClapper'):
        check(f'{pct} frozen-vertex-hash {name}', base[name]['hash']==cand[name]['hash'])
        check(f'{pct} topology {name}', base[name]['verts']==cand[name]['verts'] and base[name]['polys']==cand[name]['polys'])
        check(f'{pct} uv-materials {name}', base[name]['uv']==cand[name]['uv'] and base[name]['mats']==cand[name]['mats'])
    for comp in ('continuous','throat','tufts48','colours'):
        check(f'{pct} chest-keep {comp}', base['ChestPatch'][comp]==cand['ChestPatch'][comp])
    check(f'{pct} filler-changed', base['ChestPatch']['filler']!=cand['ChestPatch']['filler'])
    check(f'{pct} chest-topology', base['ChestPatch']['verts']==cand['ChestPatch']['verts']==8454)
    check(f'{pct} material-values', base['_materials']==cand['_materials'])
    # runtime: rig + actions + frozen
    base=snapshot(f'{BASE}/sheep-runtime-bell{pct}.blend')
    cand=snapshot(f'{CAND}/sheep-runtime-bell{pct}.blend')
    check(f'{pct} runtime-rig-bones', base['SheepRig']['bones']==cand['SheepRig']['bones'],
          f"bones={len(cand['SheepRig']['bones'])}")
    check(f'{pct} runtime-actions', base['_actions']==cand['_actions'],
          f"actions={list(cand['_actions'])}")
    for name in ('geometry_0','FurV20','Bell','BellCrown','BellRing','BellStrap','BellClapper'):
        check(f'{pct} runtime-frozen {name}', base[name]['hash']==cand[name]['hash'])
print(f'VERIFY checks={checks} failures={fails}')
sys.exit(1 if fails else 0)
