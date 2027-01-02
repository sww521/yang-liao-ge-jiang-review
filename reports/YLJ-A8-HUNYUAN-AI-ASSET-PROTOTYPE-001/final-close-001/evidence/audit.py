import json, struct, os, sys, hashlib
ROOT=sys.argv[1]
def audit(path):
    data=open(path,'rb').read()
    assert data[:4]==b'glTF', path
    ln=struct.unpack('<I',data[12:16])[0]
    g=json.loads(data[20:20+ln])
    tris=0; prims=0
    for mesh in g.get('meshes',[]):
        for p in mesh['primitives']:
            prims+=1
            acc=g['accessors'][p['indices']] if 'indices' in p else g['accessors'][p['attributes']['POSITION']]
            tris+=acc['count']//3
    mats=g.get('materials',[])
    transparent=sum(1 for m in mats if m.get('alphaMode') in ('BLEND','MASK'))
    tex_bytes=0; images=[]
    for im in g.get('images',[]):
        bv=g['bufferViews'][im['bufferView']] if 'bufferView' in im else {}
        tex_bytes+=bv.get('byteLength',0); images.append(im.get('mimeType'))
    return {"file":os.path.relpath(path,ROOT),"bytes":len(data),"sha256":hashlib.sha256(data).hexdigest(),
      "meshes":len(g.get('meshes',[])),"primitives_drawcall_est":prims,"tris":tris,
      "materials":len(mats),"transparent_materials":transparent,"images":len(images),
      "image_bytes_embedded":tex_bytes,"animations":len(g.get('animations',[])),
      "nodes":len(g.get('nodes',[]))}
out=[]
for dp,_,fs in os.walk(ROOT):
    for f in sorted(fs):
        if f.endswith('.glb'): out.append(audit(os.path.join(dp,f)))
print(json.dumps(out,ensure_ascii=False,indent=1))
# gates
fails=[]
trees=[a for a in out if 'trees/' in a['file']]; rocks=[a for a in out if 'rocks/' in a['file']]
if len(trees)!=6: fails.append(f"trees={len(trees)}!=6")
if len(rocks)!=6: fails.append(f"rocks={len(rocks)}!=6")
wf=[a for a in out if 'waterfall' in a['file']]
if not wf or wf[0]['animations']<1: fails.append("waterfall animation missing")
for a in out:
    if a['tris']<=0: fails.append(f"zero tris {a['file']}")
print("GATE_FAILS",fails,file=sys.stderr)
sys.exit(1 if fails else 0)
