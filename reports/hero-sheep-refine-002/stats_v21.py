import bpy, json, os, struct, sys
OUT='/home/hatch/workspace/yang-hero-refine-002/out'
def glb_info(path):
    data=open(path,'rb').read(); clen,ctype=struct.unpack('<II',data[12:20])
    g=json.loads(data[20:20+clen]); tris=0
    for mesh in g.get('meshes',[]):
        for prim in mesh['primitives']:
            idx=prim.get('indices')
            tris+= (g['accessors'][idx]['count']//3) if idx is not None else g['accessors'][prim['attributes']['POSITION']]['count']//3
    return dict(bytes=len(data),tris=tris,meshes=len(g.get('meshes',[])),
      materials=len(g.get('materials',[])),images=len(g.get('images',[])),
      animations=[a.get('name') for a in g.get('animations',[])],
      draw_calls_estimate=sum(len(m['primitives']) for m in g.get('meshes',[])))
def blend_info(path):
    bpy.ops.wm.open_mainfile(filepath=path); objs={}
    for o in bpy.data.objects:
        if o.type=='MESH':
            o.data.calc_loop_triangles()
            objs[o.name]=dict(verts=len(o.data.vertices),tris=len(o.data.loop_triangles),
              materials=[m.name if m else None for m in o.data.materials])
    mats=sorted({m for v in objs.values() for m in v['materials'] if m})
    imgs=[dict(name=i.name,size=list(i.size)) for i in bpy.data.images]
    return dict(objects=objs,total_tris=sum(v['tris'] for v in objs.values()),
      mesh_objects=len(objs),materials=mats,material_count=len(mats),images=imgs,
      draw_calls_estimate=sum(len(v['materials']) for v in objs.values()))
for pct in (70,65,60):
    st=dict(pct=pct,
      source=blend_info(f'{OUT}/sheep-refine-v21-bell{pct}.blend'),
      runtime=blend_info(f'{OUT}/sheep-runtime-v21-bell{pct}.blend'),
      source_glb=glb_info(f'{OUT}/sheep-source-v21-bell{pct}.glb'),
      runtime_glb=glb_info(f'{OUT}/sheep-runtime-v21-bell{pct}.glb'),
      opt_glb=glb_info(f'{OUT}/sheep-runtime-v21-bell{pct}-opt.glb'),
      textures={f:os.path.getsize(f'{OUT}/{f}') for f in ('fur-v21-color.png','fur-v21-normal.png')},
      blend_bytes={k:os.path.getsize(f'{OUT}/sheep-{k}-v21-bell{pct}.blend') for k in ('refine','runtime')})
    json.dump(st,open(f'{OUT}/stats-v21-bell{pct}.json','w'),indent=2)
    print('STATS',pct,'src tris',st['source']['total_tris'],'run tris',st['runtime']['total_tris'],
      'glb',st['runtime_glb']['bytes'],'opt',st['opt_glb']['bytes'],'dc~',st['runtime']['draw_calls_estimate'])
print('STATS-DONE')
