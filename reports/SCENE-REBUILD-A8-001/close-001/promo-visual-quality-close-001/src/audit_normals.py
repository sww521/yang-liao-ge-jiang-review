#!/usr/bin/env python3
"""CLOSE-003 dual normal audit. Two SEPARATE metric sets, never mixed:
A) geometric face winding per connected component (face normal vs component centroid outward)
B) exported GLB vertex NORMAL attribute (existence/NaN/Inf/zero/length/reversed vs adjacent faces)
Usage: audit_normals.py <glb> [--json out.json]  Exit 1 on parse failure or missing NORMAL."""
import json, struct, sys, hashlib
import numpy as np
def load(path):
    data=open(path,'rb').read()
    if len(data)<20: raise ValueError("file too short")
    magic,ver,length=struct.unpack('<III',data[:12])
    if magic!=0x46546C67 or length!=len(data): raise ValueError(f"bad GLB header magic={magic:#x} length={length} actual={len(data)}")
    clen,ctype=struct.unpack('<II',data[12:20]); g=json.loads(data[20:20+clen])
    off=20+clen; blen,btype=struct.unpack('<II',data[off:off+8]); buf=data[off+8:off+8+blen]
    return data,g,buf
def acc(g,buf,idx):
    a=g['accessors'][idx]; bv=g['bufferViews'][a['bufferView']]
    dt={5126:'<f4',5123:'<u2',5125:'<u4',5121:'<u1',5122:'<i2'}[a['componentType']]
    ncomp={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
    start=bv.get('byteOffset',0)+a.get('byteOffset',0)
    stride=bv.get('byteStride',np.dtype(dt).itemsize*ncomp)
    raw=np.frombuffer(buf,dtype=np.uint8,offset=start)
    arr=np.lib.stride_tricks.as_strided(raw,shape=(a['count'],ncomp*np.dtype(dt).itemsize),
        strides=(stride,1))
    return np.ascontiguousarray(arr).view(dt).reshape(a['count'],ncomp)
def audit(path):
    data,g,buf=load(path)
    node_mesh={}
    for n in g.get('nodes',[]):
        if 'mesh' in n: node_mesh.setdefault(n['mesh'],[]).append(n.get('name',''))
    rows=[]; tot=dict(triangles=0,outward=0,inward=0,degenerate=0,undetermined=0,nonmanifold_edges=0,boundary_edges=0,
        vertices=0,normal_valid=0,normal_missing=0,normal_zero=0,normal_abnormal=0,normal_reversed=0,components=0)
    missing_normal=False
    for mi,mesh in enumerate(g.get('meshes',[])):
        names=node_mesh.get(mi,[]) or [mesh.get('name',f'mesh{mi}')]
        for pi,prim in enumerate(mesh['primitives']):
            if prim.get('mode',4)!=4: continue
            pos=acc(g,buf,prim['attributes']['POSITION']).astype(np.float64)
            idx=acc(g,buf,prim['indices']).reshape(-1).astype(np.int64) if 'indices' in prim else np.arange(len(pos))
            tri=idx[:len(idx)//3*3].reshape(-1,3)
            # connected components (union-find over shared vertices)
            parent=np.arange(len(pos))
            def find(a):
                while parent[a]!=a: parent[a]=parent[parent[a]]; a=parent[a]
                return a
            for a,b in np.vstack([tri[:,:2],tri[:,1:],tri[:,[2,0]]]):
                ra,rb=find(int(a)),find(int(b))
                if ra!=rb: parent[ra]=rb
            roots=np.array([find(i) for i in range(len(pos))])
            uniq,comp=np.unique(roots,return_inverse=True); ncomp=len(uniq)
            cents=np.zeros((ncomp,3)); np.add.at(cents,comp,pos); counts=np.bincount(comp,minlength=ncomp)
            cents/=np.maximum(counts,1)[:,None]
            p0,p1,p2=pos[tri[:,0]],pos[tri[:,1]],pos[tri[:,2]]
            fn=np.cross(p1-p0,p2-p0); area2=np.linalg.norm(fn,axis=1)
            fc=(p0+p1+p2)/3; tri_comp=comp[tri[:,0]]
            dot=np.einsum('ij,ij->i',fn,fc-cents[tri_comp])
            degen=area2<1e-12
            outward=int(((dot>1e-12)&~degen).sum()); inward=int(((dot<-1e-12)&~degen).sum())
            undet=int(((np.abs(dot)<=1e-12)&~degen).sum()); deg=int(degen.sum())
            edges=np.sort(np.vstack([tri[:,:2],tri[:,1:],tri[:,[2,0]]]),axis=1)
            _,ec=np.unique(edges,axis=0,return_counts=True)
            nonman=int((ec>2).sum()); boundary=int((ec==1).sum())
            # vertex NORMAL
            if 'NORMAL' in prim['attributes']:
                nor=acc(g,buf,prim['attributes']['NORMAL']).astype(np.float64)
                finite=np.isfinite(nor).all(axis=1); ln=np.linalg.norm(np.where(np.isfinite(nor),nor,0),axis=1)
                zero=int((finite&(ln<1e-8)).sum()); abnormal=int((~finite|(finite&(ln>=1e-8)&(np.abs(ln-1)>0.01))).sum())
                valid=int((finite&(ln>=1e-8)&(np.abs(ln-1)<=0.01)).sum()); missing=0
                # reversed vs adjacent geometric face normals
                adj=np.zeros_like(pos); fnn=np.zeros_like(fn); m=area2>1e-12; fnn[m]=fn[m]/area2[m,None]
                for k in range(3): np.add.at(adj,tri[:,k],fnn)
                al=np.linalg.norm(adj,axis=1); judged=finite&(ln>=1e-8)&(al>1e-8)
                reversed_n=int((judged&(np.einsum('ij,ij->i',nor,adj)<0)).sum())
            else:
                missing_normal=True; missing=len(pos); valid=zero=abnormal=reversed_n=0
            row=dict(object=",".join(names),mesh=mesh.get('name',f'mesh{mi}'),prim=pi,components=int(ncomp),
                triangles=int(len(tri)),outward=outward,inward=inward,degenerate=deg,undetermined=undet,
                nonmanifold_edges=nonman,boundary_edges=boundary,vertices=int(len(pos)),
                normal_valid=valid,normal_missing=int(missing),normal_zero=zero,normal_abnormal=abnormal,
                normal_reversed=reversed_n)
            row['inward_frac']=round(inward/max(1,outward+inward),6)
            row['reversed_frac']=round(reversed_n/max(1,valid),6)
            rows.append(row)
            for k in tot: tot[k]+=row.get(k,0) if k in row else 0
    tot['inward_frac']=round(tot['inward']/max(1,tot['outward']+tot['inward']),6)
    tot['reversed_frac']=round(tot['normal_reversed']/max(1,tot['normal_valid']),6) if 'normal_reversed' in tot else 0
    return data,rows,tot,missing_normal
def main():
    path=sys.argv[1]
    try: data,rows,tot,missing=audit(path)
    except Exception as e:
        print("AUDIT_FAIL",path,e); return 1
    print(f"FILE {path} bytes={len(data)} sha256={hashlib.sha256(data).hexdigest()}")
    print("METRIC_A geometric face winding per connected component; METRIC_B GLB vertex NORMAL attribute. Separate, not interchangeable.")
    for r in rows:
        if r['triangles']>=50 or r['inward']>0 or r['normal_reversed']>0:
            print("ROW",json.dumps(r,ensure_ascii=False))
    print("TOTAL",json.dumps(tot,ensure_ascii=False))
    # focus objects (historical black-face meshes)
    for key in ['trees','bushes','rocks','far']:
        sel=[r for r in rows if key in r['object']]
        if sel:
            inw=sum(r['inward'] for r in sel); out=sum(r['outward'] for r in sel)
            rev=sum(r['normal_reversed'] for r in sel); val=sum(r['normal_valid'] for r in sel)
            print(f"FOCUS {key} winding_inward={inw} winding_outward={out} winding_inward_frac={inw/max(1,inw+out):.4f} normal_reversed={rev} normal_valid={val} normal_reversed_frac={rev/max(1,val):.4f}")
    if '--json' in sys.argv:
        json.dump({"file":path,"total":tot,"rows":rows},open(sys.argv[sys.argv.index('--json')+1],'w'),ensure_ascii=False,indent=1)
    print("AUDIT_RESULT","FAIL missing NORMAL" if missing else "OK")
    return 1 if missing else 0
if __name__=='__main__': sys.exit(main())
