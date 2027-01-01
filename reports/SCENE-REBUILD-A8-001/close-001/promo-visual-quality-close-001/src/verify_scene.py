#!/usr/bin/env python3
"""CLOSE-004 unified GLB statistics + route + sheep-residue checks. One FINAL GLB.
Triangles reported per-mesh (shared once) AND per-node (shared per instance);
the two口径 must never be mixed (CLOSE-004 rebuild-diff root cause).
Usage: verify_scene.py [--root PKG]  Exit 1 on any fail. No SKIP."""
import json,os,struct,sys,hashlib,math,types,importlib.util
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if '--root' in sys.argv: ROOT=os.path.abspath(sys.argv[sys.argv.index('--root')+1])
fails=[]
def check(name,cond,detail=""):
    print(("PASS " if cond else "FAIL ")+name,detail)
    if not cond: fails.append(name)
def glb_stats(path):
    data=open(path,'rb').read()
    magic,ver,length=struct.unpack('<III',data[:12])
    assert magic==0x46546C67 and length==len(data),"bad header"
    clen,ctype=struct.unpack('<II',data[12:20]); g=json.loads(data[20:20+clen])
    off=20+clen; blen,btype=struct.unpack('<II',data[off:off+8])
    verts=tris=prims=0; mesh_tris=[]; mesh_verts=[]
    for m in g.get('meshes',[]):
        mt=mv=0
        for p in m['primitives']:
            prims+=1; mv+=g['accessors'][p['attributes']['POSITION']]['count']
            acc=g['accessors'][p['indices']] if 'indices' in p else g['accessors'][p['attributes']['POSITION']]
            mt+=acc['count']//3
        mesh_tris.append(mt); mesh_verts.append(mv); tris+=mt; verts+=mv
    node_mesh=[n['mesh'] for n in g.get('nodes',[]) if 'mesh' in n]
    tris_node=sum(mesh_tris[i] for i in node_mesh)
    verts_node=sum(mesh_verts[i] for i in node_mesh)
    names=[n.get('name','') for n in g.get('nodes',[])]+[m.get('name','') for m in g.get('meshes',[])]+[m.get('name','') for m in g.get('materials',[])]+[im.get('name','') for im in g.get('images',[])]
    sheep_hits=[n for n in names if any(k in n.lower() for k in ('hunyuantriosheep','plaque','redcord','hunyuantriobaked'))]
    img_bytes=0; fmts={}
    for im in g.get('images',[]):
        fmts[im.get('mimeType','?')]=fmts.get(im.get('mimeType','?'),0)+1
        if 'bufferView' in im: img_bytes+=g['bufferViews'][im['bufferView']]['byteLength']
    return dict(file=os.path.relpath(path,ROOT),bytes=len(data),sha256=hashlib.sha256(data).hexdigest(),
        nodes=len(g.get('nodes',[])),meshes=len(g.get('meshes',[])),primitives=prims,
        objects=sum(1 for n in g.get('nodes',[]) if 'mesh' in n),vertices=verts,triangles=tris,
        triangles_per_mesh=tris,triangles_per_node=tris_node,vertices_per_node=verts_node,
        sheep_reference_hits=sheep_hits,
        faces_note="GLB primitives are triangles; faces==triangles here, vertices!=faces",
        materials=len(g.get('materials',[])),images=len(g.get('images',[])),image_bytes=img_bytes,
        image_formats=fmts,embedded_resources=len(g.get('bufferViews',[])),extensions=g.get('extensionsUsed',[]))
man_p=os.path.join(ROOT,"FINAL-ASSET-MANIFEST.json")
check("manifest_exists",os.path.exists(man_p))
man=json.load(open(man_p)) if os.path.exists(man_p) else {}
for label,key in [("before","before_glb"),("final","final_glb")]:
    rel=man.get(key,""); p=os.path.join(ROOT,rel)
    check(f"{label}_glb_exists",bool(rel) and os.path.isfile(p),rel)
    if rel and os.path.isfile(p):
        s=glb_stats(p); print("STATS",label,json.dumps(s,ensure_ascii=False))
        check(f"{label}_sha_matches_manifest",s['sha256']==man.get(key.replace('_glb','_sha256') or ''),s['sha256'])
        if label=="final":
            for f in ["bytes","triangles","vertices","meshes","materials","images","nodes","triangles_per_node"]:
                if f in man: check(f"final_{f}_matches_manifest",s[f]==man[f],f"{s[f]} vs {man[f]}")
            check("final_no_sheep_reference_residue",not s["sheep_reference_hits"],str(s["sheep_reference_hits"]))
# route checks via build_scene pure functions (bpy stubbed; route_data must exist)
rd=os.path.join(ROOT,"src/route_data.json"); check("route_data_exists",os.path.exists(rd))
if os.path.exists(rd):
    sys.modules['bpy']=types.ModuleType('bpy'); mu=types.ModuleType('mathutils'); mu.Vector=object; sys.modules['mathutils']=mu
    spec=importlib.util.spec_from_file_location("bs",os.path.join(ROOT,"src/build_scene.py"))
    bs=importlib.util.module_from_spec(spec)
    # build_scene ROOT is its own parent; ensure it reads this package route_data
    try:
        spec.loader.exec_module(bs); route=bs.ROUTE
        check("route_points",len(route)>=5,str(len(route)))
        gaps=sum(1 for i in range(len(route)-1) if i!=4 and abs(route[i+1][2]-route[i][2])>6)
        check("route_no_big_height_gaps",gaps==0,f"gaps={gaps}")
    except Exception as e: check("build_scene_import",False,str(e))
print("RESULT","FAIL "+",".join(fails) if fails else "ALL PASS")
sys.exit(1 if fails else 0)
