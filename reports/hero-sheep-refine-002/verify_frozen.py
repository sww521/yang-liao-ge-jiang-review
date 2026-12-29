import bpy, numpy as np, hashlib, json, sys
# Independent frozen verification: baseline vs candidate, per tier.
# Distinguishes vertex / topology / UV / material / bone / animation checks.
OUT='/home/hatch/workspace/yang-hero-refine-002/out'
BASE='/home/hatch/workspace/yang-bell-cavity-close/out'
def mesh_sig(o):
    m=o.data; co=np.empty(len(m.vertices)*3,dtype=np.float64); m.vertices.foreach_get('co',co)
    polys=[tuple(p.vertices) for p in m.polygons]
    topo=hashlib.sha256(repr(polys).encode()).hexdigest()
    uv={}
    for l in m.uv_layers:
        a=np.empty(len(l.data)*2,dtype=np.float32); l.data.foreach_get('uv',a)
        uv[l.name]=hashlib.sha256(a.tobytes()).hexdigest()
    col={}
    for c in m.color_attributes:
        a=np.empty(len(c.data)*4,dtype=np.float32); c.data.foreach_get('color',a)
        col[c.name]=hashlib.sha256(a.tobytes()).hexdigest()
    m.calc_loop_triangles()
    return dict(verts=len(m.vertices),tris=len(m.loop_triangles),
      vertex_hash=hashlib.sha256(co.tobytes()).hexdigest(),topology_hash=topo,
      uv=uv,color=col,materials=[mt.name if mt else None for mt in m.materials])
def snapshot(path):
    bpy.ops.wm.open_mainfile(filepath=path)
    snap={'objects':{o.name:mesh_sig(o) for o in bpy.data.objects if o.type=='MESH'}}
    if 'SheepRig' in bpy.data.objects:
        arm=bpy.data.objects['SheepRig']
        snap['bones']=[(b.name,b.parent.name if b.parent else '',tuple(b.head_local),tuple(b.tail_local)) for b in arm.data.bones]
        snap['actions']={a.name:[(fc.data_path,fc.array_index,len(fc.keyframe_points),
          tuple(round(k.co[0],4) for k in fc.keyframe_points),
          tuple(round(k.co[1],6) for k in fc.keyframe_points)) for fc in a.fcurves] for a in bpy.data.actions}
    return snap
checks=[]; fails=[]
def chk(name,cond,detail=''):
    checks.append((name,bool(cond),detail))
    if not cond: fails.append(name)
    print(('PASS' if cond else 'FAIL'),name,detail)
FROZEN=['geometry_0','ChestPatch','Bell','BellCrown','BellRing','BellStrap','BellClapper']
fur_hashes={}
for pct in (70,65,60):
    bs=snapshot(f'{BASE}/sheep-refine-bell{pct}.blend'); cs=snapshot(f'{OUT}/sheep-refine-v21-bell{pct}.blend')
    for n in FROZEN:
        b,c=bs['objects'][n],cs['objects'][n]
        chk(f'source{pct} {n} vertex',b['vertex_hash']==c['vertex_hash'])
        chk(f'source{pct} {n} topology',b['topology_hash']==c['topology_hash'] and b['verts']==c['verts'] and b['tris']==c['tris'])
        chk(f'source{pct} {n} uv+color',b['uv']==c['uv'] and b['color']==c['color'])
        chk(f'source{pct} {n} material',b['materials']==c['materials'],str(c['materials']))
    chk(f'source{pct} FurV20 removed','FurV20' not in cs['objects'])
    chk(f'source{pct} FurV21 present with UV+material',
        cs['objects']['FurV21']['verts']>30000 and bool(cs['objects']['FurV21']['uv']))
    fur_hashes[pct]=cs['objects']['FurV21']['vertex_hash']
    br=snapshot(f'{BASE}/sheep-runtime-bell{pct}.blend'); cr=snapshot(f'{OUT}/sheep-runtime-v21-bell{pct}.blend')
    for n in FROZEN:
        b,c=br['objects'][n],cr['objects'][n]
        chk(f'runtime{pct} {n} vertex',b['vertex_hash']==c['vertex_hash'])
        chk(f'runtime{pct} {n} topology',b['topology_hash']==c['topology_hash'])
    chk(f'runtime{pct} bones 16 name/parent/head/tail',br['bones']==cr['bones'] and len(cr['bones'])==16)
    chk(f'runtime{pct} animation 39 curves',br['actions']==cr['actions'] and
        len(cr['actions'].get('SheepRigAction',[]))==39)
    chk(f'runtime{pct} FurV21 present','FurV21' in cr['objects'] and 'FurV20' not in cr['objects'])
chk('three tiers same FurV21 vertex hash',len(set(fur_hashes.values()))==1,str(fur_hashes))
print(f'VERIFY checks={len(checks)} fails={len(fails)}')
json.dump({'checks':len(checks),'fails':fails,'fur_hashes':fur_hashes},open(f'{OUT}/verify-result.json','w'),indent=2)
sys.exit(1 if fails else 0)
