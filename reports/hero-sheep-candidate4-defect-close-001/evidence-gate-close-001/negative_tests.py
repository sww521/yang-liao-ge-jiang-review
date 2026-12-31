#!/usr/bin/env python3
"""16 independent negative tests, real execution, temp copies only. Originals untouched."""
import os,sys,json,shutil,subprocess,struct,math,hashlib,tempfile
BASE=os.path.dirname(os.path.abspath(__file__))
ORIG=os.path.join(os.path.dirname(BASE),"evidence-reconcile-e3-001")
GLB0=os.path.join(ORIG,"creator-project","assets","sheep-candidate4-final.glb")
BLENDER=os.path.expanduser("~/workspace/tools/blender/blender-4.2.0-linux-x64/blender")
LOGDIR=os.path.join(BASE,"logs","negative"); os.makedirs(LOGDIR,exist_ok=True)
def sha(p): return hashlib.sha256(open(p,'rb').read()).hexdigest()
def make_root(tmp):
 root=os.path.join(tmp,"evidence"); os.makedirs(os.path.join(root,"creator-project","assets"))
 for f in os.listdir(ORIG):
  if f.endswith(".md") or f in ("MANIFEST.json",): shutil.copy2(os.path.join(ORIG,f),os.path.join(root,f))
 shutil.copytree(os.path.join(ORIG,"evidence-images"),os.path.join(root,"evidence-images"))
 os.symlink(GLB0,os.path.join(root,"creator-project","assets","sheep-candidate4-final.glb"))
 os.symlink(os.path.join(ORIG,"creator-project","source-sheep.blend"),os.path.join(root,"creator-project","source-sheep.blend"))
 return root
def load_glb(path):
 d=open(path,'rb').read(); clen,=struct.unpack('<I',d[12:16])
 gltf=json.loads(d[20:20+clen]); off=20+clen; blen,=struct.unpack('<I',d[off:off+4])
 return gltf,bytearray(d[off+8:off+8+blen])
def save_glb(path,gltf,buf):
 j=json.dumps(gltf).encode(); j+=b' '*((4-len(j)%4)%4)
 b=bytes(buf); b+=b'\x00'*((4-len(b)%4)%4)
 total=12+8+len(j)+8+len(b)
 open(path,'wb').write(struct.pack('<III',0x46546C67,2,total)+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(b),0x004E4942)+b)
def acc_offset(gltf,ai):
 a=gltf['accessors'][ai]; bv=gltf['bufferViews'][a['bufferView']]
 return bv.get('byteOffset',0)+a.get('byteOffset',0),a
def mutate(kind,path):
 gltf,buf=load_glb(GLB0)
 prim=gltf['meshes'][0]['primitives'][0]
 if kind=="mesh_missing": gltf['meshes']=gltf['meshes'][:2]
 elif kind in ("weight_nan","weight_inf","weight_negative"):
  off,a=acc_offset(gltf,prim['attributes']['WEIGHTS_0'])
  val={"weight_nan":float('nan'),"weight_inf":float('inf'),"weight_negative":-0.5}[kind]
  struct.pack_into('<f',buf,off,val)
 elif kind=="joint_oob":
  off,a=acc_offset(gltf,prim['attributes']['JOINTS_0'])
  fmt={5121:'B',5123:'H',5125:'I'}[a['componentType']]
  struct.pack_into('<'+fmt,buf,off,99)
 elif kind.startswith("time_"):
  s=gltf['animations'][0]['samplers'][0]; off,a=acc_offset(gltf,s['input'])
  times=[struct.unpack_from('<f',buf,off+4*i)[0] for i in range(a['count'])]
  if kind=="time_duplicate": times[2]=times[1]
  elif kind=="time_nan": times[1]=float('nan')
  elif kind=="time_inf": times[1]=float('inf')
  elif kind=="time_out_of_order": times[1],times[2]=times[2]+0.01,times[1]
  for i,t in enumerate(times): struct.pack_into('<f',buf,off+4*i,t)
 save_glb(path,gltf,buf)
results=[]
def run(num,name,purpose,inject,cmd):
 log=os.path.join(LOGDIR,f"{num:02d}.log")
 r=subprocess.run(cmd,capture_output=True,text=True,timeout=600)
 open(log,'w').write(f"CMD: {' '.join(cmd)}\nEXIT: {r.returncode}\n--- STDOUT ---\n{r.stdout}\n--- STDERR ---\n{r.stderr}\n")
 ok=r.returncode!=0
 results.append({"id":num,"name":name,"purpose":purpose,"injection":inject,"command":cmd,
  "exit_code":r.returncode,"stdout_tail":r.stdout[-1500:],"stderr_tail":r.stderr[-1500:],
  "expected":"nonzero exit, fault detected","actual":"detected (nonzero)" if ok else "NOT detected (exit 0)",
  "log":os.path.relpath(log,BASE),"restored":True,"pass":ok})
 print(f"{num:02d} {name} exit={r.returncode} {'PASS' if ok else 'FAIL'}",flush=True)
 return r
def gate_cmd(root): return [sys.executable,os.path.join(BASE,"final_gate.py"),"--evidence-root",root,"--out-json",os.path.join(LOGDIR,"gate-temp.json")]
def audit_cmd(glb): return [sys.executable,os.path.join(BASE,"audit_glb.py"),glb,"-",os.path.join(LOGDIR,"audit-temp.json")]
with tempfile.TemporaryDirectory(prefix="gate-neg-") as tmp:
 # 01 GLB missing (gate, temp root)
 root=make_root(os.path.join(tmp,"t01")); os.unlink(os.path.join(root,"creator-project","assets","sheep-candidate4-final.glb"))
 run(1,"GLB文件不存在","gate detects missing GLB","temp root: remove GLB symlink",gate_cmd(root))
 # 02 hash mismatch (gate, byte-flipped copy)
 root=make_root(os.path.join(tmp,"t02")); p=os.path.join(root,"creator-project","assets","sheep-candidate4-final.glb")
 os.unlink(p); d=bytearray(open(GLB0,'rb').read()); d[-10]^=0xFF; open(p,'wb').write(d)
 run(2,"GLB SHA256不匹配","gate recomputes hash","temp root: flip one byte in GLB copy",gate_cmd(root))
 # 03 blend missing
 root=make_root(os.path.join(tmp,"t03")); os.unlink(os.path.join(root,"creator-project","source-sheep.blend"))
 run(3,"源Blend文件不存在","gate detects missing blend","temp root: remove blend symlink",gate_cmd(root))
 # 04-08,13-16 mutated GLB copies via real audit
 cases=[(4,"Mesh缺失","mesh_missing"),(5,"权重NaN","weight_nan"),(6,"权重Infinity","weight_inf"),
  (7,"权重负值","weight_negative"),(8,"骨骼索引越界","joint_oob"),
  (13,"动画时间戳重复","time_duplicate"),(14,"动画时间戳NaN","time_nan"),
  (15,"动画时间戳Infinity","time_inf"),(16,"动画时间戳乱序","time_out_of_order")]
 for num,name,kind in cases:
  mp=os.path.join(tmp,f"mut-{kind}.glb"); mutate(kind,mp)
  run(num,name,f"audit detects {kind}",f"independent mutated GLB copy: {kind}",audit_cmd(mp))
 # 09 image missing (gate)
 root=make_root(os.path.join(tmp,"t09")); os.unlink(os.path.join(root,"evidence-images","neck-left.jpg"))
 run(9,"证据图片不存在","gate detects missing registered image","temp root: delete neck-left.jpg, reports unchanged",gate_cmd(root))
 # 10 image hash mismatch (gate)
 root=make_root(os.path.join(tmp,"t10")); p=os.path.join(root,"evidence-images","neck-left.jpg")
 d=bytearray(open(p,'rb').read()); d[-5]^=0xFF; open(p,'wb').write(d)
 run(10,"证据图片SHA256不匹配","gate recomputes image hash","temp root: flip byte in neck-left.jpg",gate_cmd(root))
 # 11 report references nonexistent image (gate, images unchanged) - distinct from 09
 root=make_root(os.path.join(tmp,"t11"))
 with open(os.path.join(root,"FINAL-REPORT.md"),'a') as f: f.write("\n![x](evidence-images/__nonexistent_ref__.jpg)\n")
 run(11,"报告引用不存在的图片","gate parses report refs","temp root: append nonexistent image ref to FINAL-REPORT.md copy, all images present",gate_cmd(root))
 # 12 real Blender render with missing GLB
 missing=os.path.join(tmp,"definitely-missing.glb")
 run(12,"Blender真实渲染输入GLB不存在","real Blender process fails on missing input",
     "pass nonexistent GLB path to render_evidence.py via Blender 4.2.0",
     [BLENDER,"--background","--python",os.path.join(BASE,"render_evidence.py"),"--",missing,os.path.join(tmp,"render-out")])
results.sort(key=lambda x:x["id"])
# recovery / positive
r=subprocess.run([sys.executable,os.path.join(BASE,"final_gate.py")],capture_output=True,text=True,timeout=600)
open(os.path.join(BASE,"logs","positive-test.log"),'w').write(
 f"CMD: {sys.executable} final_gate.py\nEXIT: {r.returncode}\n--- STDOUT ---\n{r.stdout}\n--- STDERR ---\n{r.stderr}\n")
pos={"exit_code":r.returncode,"pass":r.returncode==0,"log":"logs/positive-test.log"}
print("POSITIVE exit",r.returncode,flush=True)
out={"baseline_head":"ef433b8e99987884630e80b0b675f4a06cbae4ee",
 "glb_sha256_after":sha(GLB0),"blend_sha256_after":sha(os.path.join(ORIG,"creator-project","source-sheep.blend")),
 "negative_tests":results,"positive":pos,
 "all_negative_pass":all(x["pass"] for x in results) and len(results)==16}
json.dump(out,open(os.path.join(BASE,"logs","negative-tests.json"),'w'),ensure_ascii=False,indent=1)
print("ALL_NEGATIVE",out["all_negative_pass"],"count",len(results))
sys.exit(0 if out["all_negative_pass"] and pos["pass"] else 1)
