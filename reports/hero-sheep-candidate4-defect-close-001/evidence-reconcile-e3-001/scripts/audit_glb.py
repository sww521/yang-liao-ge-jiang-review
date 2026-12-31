#!/usr/bin/env python3
"""GLB topology + weight + animation numeric audit. Usage: audit_glb.py [glb] [expected_sha]"""
import json,struct,sys,os,hashlib,math,collections
BASE=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GLB=sys.argv[1] if len(sys.argv)>1 else os.path.join(BASE,"creator-project","assets","sheep-candidate4-final.glb")
EXP=sys.argv[2] if len(sys.argv)>2 else "9f1c38728481a142c911f256b931640208fb9bad28618300244d1821816d6eb8"
def fail(m): print("FAIL",m); sys.exit(2)
if not os.path.isfile(GLB): fail(f"GLB missing {GLB}")
data=open(GLB,'rb').read(); sha=hashlib.sha256(data).hexdigest()
if EXP and sha!=EXP: fail(f"sha mismatch {sha} != {EXP}")
magic,ver,length=struct.unpack('<III',data[:12])
clen,ctype=struct.unpack('<II',data[12:20]); gltf=json.loads(data[20:20+clen])
off=20+clen; blen,btype=struct.unpack('<II',data[off:off+8]); buf=data[off+8:off+8+blen]
CT={5120:('b',1),5121:('B',1),5122:('h',2),5123:('H',2),5125:('I',4),5126:('f',4)}
NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def acc(i):
 a=gltf['accessors'][i]; bv=gltf['bufferViews'][a['bufferView']]
 fmt,sz=CT[a['componentType']]; n=NC[a['type']]; stride=bv.get('byteStride',sz*n)
 start=bv.get('byteOffset',0)+a.get('byteOffset',0); out=[]
 for k in range(a['count']):
  out.append(struct.unpack_from('<'+fmt*n,buf,start+k*stride))
 return out
meshes=[]; weight_issues=[]; joints_used=set()
for mi,m in enumerate(gltf['meshes']):
 for pi,p in enumerate(m['primitives']):
  pos=acc(p['attributes']['POSITION']); idx=[x[0] for x in acc(p['indices'])] if 'indices' in p else list(range(len(pos)))
  tris=[tuple(idx[i:i+3]) for i in range(0,len(idx)-2,3)]
  edges=collections.Counter()
  for t in tris:
   for a,b in [(t[0],t[1]),(t[1],t[2]),(t[2],t[0])]: edges[tuple(sorted((a,b)))]+=1
  # components via union-find on vertices in tris
  parent=list(range(len(pos)))
  def find(x):
   while parent[x]!=x: parent[x]=parent[parent[x]]; x=parent[x]
   return x
  for t in tris:
   for a in t[1:]: parent[find(a)]=find(t[0])
  comps=len({find(t[0]) for t in tris}) if tris else 0
  dup=len(tris)-len({tuple(sorted(t)) for t in tris})
  degen=sum(1 for t in tris if len(set(t))<3)
  nrm=acc(p['attributes']['NORMAL']) if 'NORMAL' in p['attributes'] else []
  nbad=sum(1 for v in nrm if not all(math.isfinite(c) for c in v) or abs(math.sqrt(sum(c*c for c in v))-1)>0.05)
  meshes.append({"mesh":m.get('name',str(mi)),"prim":pi,"vertices":len(pos),"edges":len(edges),"faces_triangles":len(tris),
   "components":comps,"open_edges":sum(1 for c in edges.values() if c==1),
   "nonmanifold_edges":sum(1 for c in edges.values() if c>2),"duplicate_faces":dup,"degenerate_faces":degen,"normal_anomalies":nbad,
   "material":gltf['materials'][p['material']].get('name') if 'material' in p else None})
  if 'JOINTS_0' in p['attributes'] and 'WEIGHTS_0' in p['attributes']:
   J=acc(p['attributes']['JOINTS_0']); W=acc(p['attributes']['WEIGHTS_0'])
   nb=len(gltf['skins'][0]['joints']) if gltf.get('skins') else 0
   for vi,(j,w) in enumerate(zip(J,W)):
    joints_used.update(j[k] for k in range(4) if w[k]>0)
    bad=[]
    if any(not math.isfinite(x) for x in w): bad.append("nan_or_inf")
    if any(x<0 for x in w): bad.append("negative")
    if abs(sum(w)-1)>1e-3: bad.append(f"sum={sum(w):.6f}")
    if any(x>=nb for x in j): bad.append("joint_oob")
    if bad: weight_issues.append({"mesh":m.get('name'),"vertex":vi,"issues":bad,"joints":j,"weights":w})
anims=[]
for a in gltf.get('animations',[]):
 ch=[]; issues=[]
 for ci,c in enumerate(a['channels']):
  s=a['samplers'][c['sampler']]; times=[x[0] for x in acc(s['input'])]; vals=acc(s['output'])
  if times!=sorted(times): issues.append({"channel":ci,"issue":"time_not_increasing"})
  for ti,v in enumerate(vals):
   if any(not math.isfinite(x) for x in v): issues.append({"channel":ci,"key":ti,"issue":"nan_or_inf","value":v})
  ch.append({"node":gltf['nodes'][c['target']['node']].get('name'),"path":c['target']['path'],"keys":len(times),
             "t_first":times[0] if times else None,"t_last":times[-1] if times else None})
 anims.append({"name":a.get('name'),"channels":len(a['channels']),"channel_detail":ch,"issues":issues})
skin=gltf.get('skins',[{}])[0]
result={"glb":GLB,"size":len(data),"sha256":sha,"meshes":meshes,
 "bones":[gltf['nodes'][j].get('name') for j in skin.get('joints',[])],
 "weight_issue_count":len(weight_issues),"weight_issues_sample":weight_issues[:50],
 "unused_joints":sorted(set(range(len(skin.get('joints',[]))))-joints_used),
 "animations":anims,"materials":[m.get('name') for m in gltf.get('materials',[])],
 "nodes":[n.get('name') for n in gltf.get('nodes',[])]}
out=os.path.join(BASE,"logs","glb-audit.json"); json.dump(result,open(out,'w'),ensure_ascii=False,indent=1)
print(json.dumps({k:result[k] for k in ("size","sha256","meshes","bones","weight_issue_count","unused_joints")},ensure_ascii=False))
print("animations",[(a['name'],a['channels'],len(a['issues'])) for a in anims]); print("PASS audit written",out)
