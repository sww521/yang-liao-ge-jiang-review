import struct,json,os
ROOT=os.path.expanduser("~/workspace/yang-water-visual-prototype-001/stage/reports/YLJ-WATER-VISUAL-PROTOTYPE-001")
p=os.path.join(ROOT,"creator-project","water-visual-prototype","assets","resources","water-scene.glb")
d=open(p,'rb').read(); ln=struct.unpack('<I',d[12:16])[0]; j=json.loads(d[20:20+ln])
def tris(node):
    if 'mesh' not in node: return 0
    t=0
    for prim in j['meshes'][node['mesh']]['primitives']:
        acc=j['accessors'][prim['indices']]; t+=acc['count']//3
    return t
rows=[]
for n in j['nodes']:
    rows.append((n.get('name',''),tris(n)))
total=sum(t for _,t in rows)
fxc=[r for r in rows if r[0].startswith('FXC')]
fxw=[r for r in rows if r[0].startswith('FXW')]
print("nodes",len(rows),"meshes",len(j['meshes']),"materials",len(j['materials']),"images",len(j['images']),"tris",total)
print("FXC",fxc,"sum",sum(t for _,t in fxc))
print("FXW",fxw,"sum",sum(t for _,t in fxw))
for im in j['images']:
    print("img",im.get('name'),j['bufferViews'][im['bufferView']]['byteLength'])
print("glb bytes",len(d))
sheep=os.path.join(ROOT,"creator-project","water-visual-prototype","assets","resources","sheep-v10.glb")
print("sheep bytes",os.path.getsize(sheep))
texdir=os.path.join(ROOT,"textures")
for f in sorted(os.listdir(texdir)): print("tex",f,os.path.getsize(os.path.join(texdir,f)))
json.dump({"nodes":len(rows),"materials":len(j['materials']),"images":len(j['images']),"tris":total,"fxc_nodes":len(fxc),"fxc_tris":sum(t for _,t in fxc),"fxw_nodes":len(fxw),"fxw_tris":sum(t for _,t in fxw),"glb_bytes":len(d)},open(os.path.expanduser("~/workspace/yang-water-visual-prototype-001/work/perf.json"),"w"),indent=1)
