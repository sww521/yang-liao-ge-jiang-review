#!/usr/bin/env python3
"""GLB audit: topology, weights, joints, animation timestamps (strictly increasing).
Usage: audit_glb.py [glb] [expected_sha|-] [out_json]
Exit 0 only if no weight/joint/timestamp/output anomalies. Mesh count etc reported.
"""
import json,struct,sys,os,hashlib,math,collections
BASE=os.path.dirname(os.path.abspath(__file__))
ORIG=os.path.join(os.path.dirname(BASE),"evidence-reconcile-e3-001")
GLB=sys.argv[1] if len(sys.argv)>1 else os.path.join(ORIG,"creator-project","assets","sheep-candidate4-final.glb")
EXP=sys.argv[2] if len(sys.argv)>2 else "9f1c38728481a142c911f256b931640208fb9bad28618300244d1821816d6eb8"
OUT=sys.argv[3] if len(sys.argv)>3 else os.path.join(BASE,"logs","glb-audit.json")
def fail(m): print("FAIL",m,flush=True); sys.exit(2)
if not os.path.isfile(GLB): fail(f"GLB missing {GLB}")
data=open(GLB,'rb').read(); sha=hashlib.sha256(data).hexdigest()
if EXP and EXP!="-" and sha!=EXP: fail(f"sha mismatch {sha} != {EXP}")
try:
 magic,ver,length=struct.unpack('<III',data[:12])
 if magic!=0x46546C67: fail("bad GLB magic")
 clen,ctype=struct.unpack('<II',data[12:20]); gltf=json.loads(data[20:20+clen])
 off=20+clen; blen,btype=struct.unpack('<II',data[off:off+8]); buf=data[off+8:off+8+blen]
except SystemExit: raise
except Exception as e: fail(f"GLB parse error {type(e).__name__}: {e}")
CT={5120:('b',1),5121:('B',1),5122:('h',2),5123:('H',2),5125:('I',4),5126:('f',4)}
NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def acc(i):
 a=gltf['accessors'][i]
 if 'bufferView' not in a: return [(0,)*NC[a['type']]]*a['count']
 bv=gltf['bufferViews'][a['bufferView']]
 fmt,sz=CT[a['componentType']]; n=NC[a['type']]; stride=bv.get('byteStride',sz*n)
 start=bv.get('byteOffset',0)+a.get('byteOffset',0)
 return [struct.unpack_from('<'+fmt*n,buf,start+k*stride) for k in range(a['count'])]
meshes=[]; weight_issues=[]; joint_issues=[]; joints_used=set()
nb=len(gltf['skins'][0]['joints']) if gltf.get('skins') else 0
for mi,m in enumerate(gltf.get('meshes',[])):
 for pi,p in enumerate(m['primitives']):
  pos=acc(p['attributes']['POSITION']); idx=[x[0] for x in acc(p['indices'])] if 'indices' in p else list(range(len(pos)))
  tris=[tuple(idx[i:i+3]) for i in range(0,len(idx)-2,3)]
  edges=collections.Counter()
  for t in tris:
   for a,b in [(t[0],t[1]),(t[1],t[2]),(t[2],t[0])]: edges[tuple(sorted((a,b)))]+=1
  parent=list(range(len(pos)))
  def find(x):
   while parent[x]!=x: parent[x]=parent[parent[x]]; x=parent[x]
   return x
  for t in tris:
   for a in t[1:]: parent[find(a)]=find(t[0])
  comps=len({find(t[0]) for t in tris}) if tris else 0
  nrm=acc(p['attributes']['NORMAL']) if 'NORMAL' in p['attributes'] else []
  nbad=sum(1 for v in nrm if not all(math.isfinite(c) for c in v) or abs(math.sqrt(sum(c*c for c in v))-1)>0.05)
  meshes.append({"mesh":m.get('name',str(mi)),"prim":pi,"vertices":len(pos),"edges":len(edges),"faces_triangles":len(tris),
   "components":comps,"open_edges":sum(1 for c in edges.values() if c==1),
   "nonmanifold_edges":sum(1 for c in edges.values() if c>2),
   "duplicate_faces":len(tris)-len({tuple(sorted(t)) for t in tris}),
   "degenerate_faces":sum(1 for t in tris if len(set(t))<3),"normal_anomalies":nbad,
   "material":gltf['materials'][p['material']].get('name') if 'material' in p else None})
  if 'JOINTS_0' in p['attributes'] and 'WEIGHTS_0' in p['attributes']:
   J=acc(p['attributes']['JOINTS_0']); W=acc(p['attributes']['WEIGHTS_0'])
   for vi,(j,w) in enumerate(zip(J,W)):
    joints_used.update(j[k] for k in range(4) if isinstance(w[k],float) and math.isfinite(w[k]) and w[k]>0)
    bad=[]
    if any(not math.isfinite(x) for x in w): bad.append("weight_nan_or_inf")
    if any(math.isfinite(x) and x<0 for x in w): bad.append("weight_negative")
    if all(math.isfinite(x) for x in w) and abs(sum(w)-1)>1e-3: bad.append(f"weight_sum={sum(w):.6f}")
    if bad: weight_issues.append({"mesh":m.get('name'),"vertex":vi,"issues":bad,"joints":list(j),"weights":[x if math.isfinite(x) else str(x) for x in w]})
    if any(x>=nb or x<0 for x in j): joint_issues.append({"mesh":m.get('name'),"vertex":vi,"issue":"joint_index_out_of_bounds","joints":list(j),"bone_count":nb})
anims=[]; time_issues=[]; output_issues=[]
for ai,a in enumerate(gltf.get('animations',[])):
 ch=[]
 for ci,c in enumerate(a['channels']):
  s=a['samplers'][c['sampler']]; times=[x[0] for x in acc(s['input'])]; vals=acc(s['output'])
  node=gltf['nodes'][c['target']['node']].get('name') if c['target'].get('node') is not None else None
  for ti,t in enumerate(times):
   if not isinstance(t,(int,float)) or not math.isfinite(t):
    kind="timestamp_nan" if isinstance(t,float) and math.isnan(t) else "timestamp_inf"
    time_issues.append({"animation":a.get('name'),"channel":ci,"node":node,"path":c['target']['path'],"index":ti,"issue":kind,"value":str(t)})
  for ti in range(1,len(times)):
   if math.isfinite(times[ti]) and math.isfinite(times[ti-1]):
    if times[ti]==times[ti-1]:
     time_issues.append({"animation":a.get('name'),"channel":ci,"node":node,"path":c['target']['path'],"index":ti,"issue":"timestamp_duplicate_not_strictly_increasing","prev":times[ti-1],"value":times[ti]})
    elif times[ti]<times[ti-1]:
     time_issues.append({"animation":a.get('name'),"channel":ci,"node":node,"path":c['target']['path'],"index":ti,"issue":"timestamp_out_of_order","prev":times[ti-1],"value":times[ti]})
  if len(times)!=len(vals):
   time_issues.append({"animation":a.get('name'),"channel":ci,"node":node,"issue":"input_output_count_mismatch","input_count":len(times),"output_count":len(vals)})
  for ti,v in enumerate(vals):
   if any(not math.isfinite(x) for x in v):
    output_issues.append({"animation":a.get('name'),"channel":ci,"node":node,"path":c['target']['path'],"key":ti,"issue":"output_nan_or_inf","value":[str(x) for x in v]})
  ch.append({"node":node,"path":c['target']['path'],"keys":len(times),
             "t_first":times[0] if times else None,"t_last":times[-1] if times else None,
             "strictly_increasing":all(math.isfinite(times[i]) and math.isfinite(times[i-1]) and times[i]>times[i-1] for i in range(1,len(times)))})
 anims.append({"name":a.get('name'),"channels":len(a['channels']),"channel_detail":ch})
skin=gltf.get('skins',[{}])[0]
result={"glb":os.path.abspath(GLB),"size":len(data),"sha256":sha,"meshes":meshes,"mesh_count":len(meshes),
 "bones":[gltf['nodes'][j].get('name') for j in skin.get('joints',[])],"bone_count":nb,
 "weight_issue_count":len(weight_issues),"weight_issues_sample":weight_issues[:50],
 "joint_issue_count":len(joint_issues),"joint_issues_sample":joint_issues[:50],
 "unused_joints":sorted(set(range(nb))-joints_used),
 "animations":anims,"animation_channels":sum(a['channels'] for a in anims),
 "timestamp_issue_count":len(time_issues),"timestamp_issues_sample":time_issues[:50],
 "output_issue_count":len(output_issues),"output_issues_sample":output_issues[:50],
 "materials":[m.get('name') for m in gltf.get('materials',[])],
 "nodes":[n.get('name') for n in gltf.get('nodes',[])]}
os.makedirs(os.path.dirname(os.path.abspath(OUT)),exist_ok=True)
json.dump(result,open(OUT,'w'),ensure_ascii=False,indent=1,allow_nan=False)
print(json.dumps({k:result[k] for k in ("size","sha256","mesh_count","bone_count","animation_channels","weight_issue_count","joint_issue_count","timestamp_issue_count","output_issue_count","unused_joints")},ensure_ascii=False))
print("meshes",json.dumps(meshes,ensure_ascii=False))
problems=[]
if len(meshes)!=3: problems.append(f"mesh_count={len(meshes)} expected 3 (mesh missing)")
if nb!=16: problems.append(f"bone_count={nb} expected 16")
if result["animation_channels"]!=48: problems.append(f"animation_channels={result['animation_channels']} expected 48")
if weight_issues: problems.append(f"weight_issues={len(weight_issues)} first={weight_issues[0]}")
if joint_issues: problems.append(f"joint_issues={len(joint_issues)} first={joint_issues[0]}")
if time_issues: problems.append(f"timestamp_issues={len(time_issues)} first={time_issues[0]}")
if output_issues: problems.append(f"output_issues={len(output_issues)} first={output_issues[0]}")
if problems: fail("; ".join(problems))
print("PASS audit written",OUT)
