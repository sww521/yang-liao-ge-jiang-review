#!/usr/bin/env python3
"""Audit GLB mesh normals: for merged blob meshes, normal should point away from local centroid approx.
Reports fraction of vertices whose normal dot (pos - mesh centroid) < 0 for named meshes, plus material/doubleSided info."""
import json, struct, sys, math
path=sys.argv[1]
data=open(path,'rb').read()
clen,ctype=struct.unpack('<II',data[12:20]); g=json.loads(data[20:20+clen])
off=20+clen; blen,btype=struct.unpack('<II',data[off:off+8]); buf=data[off+8:off+8+blen]
def acc_data(idx):
    a=g['accessors'][idx]; bv=g['bufferViews'][a['bufferView']]
    comp={5126:('f',4),5123:('H',2),5125:('I',4)}[a['componentType']]
    ncomp={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
    start=bv.get('byteOffset',0)+a.get('byteOffset',0); stride=bv.get('byteStride',comp[1]*ncomp)
    out=[]
    for i in range(a['count']):
        out.append(struct.unpack_from('<'+comp[0]*ncomp,buf,start+i*stride))
    return out
print("materials:")
for i,m in enumerate(g.get('materials',[])):
    p=m.get('pbrMetallicRoughness',{})
    print(i,m.get('name'),"base",p.get('baseColorFactor'),"rough",p.get('roughnessFactor'),"metal",p.get('metallicFactor'),"doubleSided",m.get('doubleSided'),"alpha",m.get('alphaMode'))
node_mesh={}
for n in g.get('nodes',[]):
    if 'mesh' in n: node_mesh.setdefault(n['mesh'],[]).append(n.get('name',''))
for mi,mesh in enumerate(g.get('meshes',[])):
    names=node_mesh.get(mi,[])
    if not any(k in ' '.join(names) for k in ['trees','rocks','bushes','grass','far','terrain']): continue
    for prim in mesh['primitives']:
        pos=acc_data(prim['attributes']['POSITION']); nor=acc_data(prim['attributes']['NORMAL']) if 'NORMAL' in prim['attributes'] else []
        if not nor: continue
        c=[sum(p[i] for p in pos)/len(pos) for i in range(3)]
        inward=sum(1 for p,n in zip(pos,nor) if sum((p[i]-c[i])*n[i] for i in range(3))<0)
        cols=acc_data(prim['attributes']['COLOR_0']) if 'COLOR_0' in prim['attributes'] else []
        dark=sum(1 for col in cols if max(col[:3])<0.02) if cols else 0
        print(names,"verts",len(pos),"inward_frac",round(inward/len(pos),3),"dark_vcol",dark,"mat",prim.get('material'))

print("\ncomponent face-orientation audit (face normal vs outward from component centroid):")
for mi,mesh in enumerate(g.get('meshes',[])):
    names=node_mesh.get(mi,[])
    if not any(k in ' '.join(names) for k in ['trees','rocks','bushes','far']): continue
    for prim in mesh['primitives']:
        pos=acc_data(prim['attributes']['POSITION'])
        idx=[x[0] for x in acc_data(prim['indices'])] if 'indices' in prim else list(range(len(pos)))
        parent=list(range(len(pos)))
        def find(a):
            while parent[a]!=a: parent[a]=parent[parent[a]]; a=parent[a]
            return a
        for i in range(0,len(idx)-2,3):
            a,b,c=idx[i],idx[i+1],idx[i+2]
            for x,y in [(a,b),(b,c)]:
                ra,rb=find(x),find(y)
                if ra!=rb: parent[ra]=rb
        comps={}
        for v in range(len(pos)): comps.setdefault(find(v),[]).append(v)
        cents={r:[sum(pos[v][i] for v in vs)/len(vs) for i in range(3)] for r,vs in comps.items()}
        inward=outward=0
        for i in range(0,len(idx)-2,3):
            a,b,c=[pos[idx[i+j]] for j in range(3)]
            u=[b[k]-a[k] for k in range(3)]; v=[c[k]-a[k] for k in range(3)]
            n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
            fc=[(a[k]+b[k]+c[k])/3 for k in range(3)]; cen=cents[find(idx[i])]
            d=sum(n[k]*(fc[k]-cen[k]) for k in range(3))
            if d<0: inward+=1
            elif d>0: outward+=1
        print(names,"components",len(comps),"faces_inward",inward,"faces_outward",outward,"inward_frac",round(inward/max(1,inward+outward),3))
