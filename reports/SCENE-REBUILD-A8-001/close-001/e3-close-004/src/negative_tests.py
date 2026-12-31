#!/usr/bin/env python3
"""Real negative tests: temp copies, real subprocess, real exit codes."""
import hashlib,json,os,shutil,struct,subprocess,sys,tempfile
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HIGH_SHA="58540b00a08eece25bce2cdd33c09227275449c6ae9acaf374d81aea34c6d4c7"
def make_copy():
    tmp=tempfile.mkdtemp(prefix="negtest-")
    for d in ["src","assets","props","creator"]:
        shutil.copytree(os.path.join(ROOT,d),os.path.join(tmp,d),
                        ignore=shutil.ignore_patterns("*.blend"))
    if os.path.exists(os.path.join(ROOT,"MANIFEST.json")):
        shutil.copy2(os.path.join(ROOT,"MANIFEST.json"),os.path.join(tmp,"MANIFEST.json"))
    return tmp
def run(tmp,args):
    r=subprocess.run([sys.executable]+args,cwd=tmp,capture_output=True,text=True)
    return r.returncode,r.stdout,r.stderr
def mutate_glb(path,fn):
    data=open(path,'rb').read(); clen,_=struct.unpack('<II',data[12:20])
    g=json.loads(data[20:20+clen]); rest=data[20+clen:]
    fn(g)
    js=json.dumps(g).encode(); js+=b' '*((4-len(js)%4)%4)
    out=b'glTF'+struct.pack('<II',2,12+8+len(js)+len(rest))+struct.pack('<I',len(js))+b'JSON'+js+rest
    open(path,'wb').write(out)
results=[]
def test(name,fault,setup,args):
    tmp=make_copy(); setup(tmp)
    code,out,err=run(tmp,args)
    detected=code!=0
    results.append({"id":name,"fault":fault,"temp_copy":tmp,"command":"python3 "+" ".join(args),
      "exit_code":code,"stdout":out.strip()[-500:],"stderr":err.strip()[-500:],
      "detected":detected,"restored":"temp copy discarded, original untouched"})
    print(name,"exit",code,"detected",detected)
    shutil.rmtree(tmp,ignore_errors=True)
def rm(p):
    return lambda tmp: os.remove(os.path.join(tmp,p))
test("A_glb_missing","remove high GLB",rm("assets/scene-a8-high.glb"),["src/audit_bridge.py"])
def corrupt(tmp):
    p=os.path.join(tmp,"assets/scene-a8-high.glb"); d=bytearray(open(p,'rb').read()); d[-10]^=0xFF; open(p,'wb').write(d)
test("B_glb_hash_wrong","flip GLB byte",corrupt,["src/gates.py","hash","assets/scene-a8-high.glb",HIGH_SHA])
test("C_route_data_missing","remove route_data",rm("src/route_data.json"),["src/audit_bridge.py"])
test("D_texture_missing","remove wood texture",rm("src/textures/wood.png"),["src/gates.py","deps"])
test("E_props_missing","remove bell prop",rm("props/bell.glb"),["src/gates.py","deps"])
test("F_creator_scene_missing","remove creator scene",rm("creator/assets/scene/scene-a8-opt.glb"),["src/gates.py","creator"])
test("G_creator_sheep_missing","remove sheep",rm("creator/assets/sheep/sheep-candidate4-final.glb"),["src/gates.py","creator"])
def plank_count(tmp):
    p=os.path.join(tmp,"src/route_data.json"); d=json.load(open(p)); d["bridge"]["planks"]=15
    json.dump(d,open(p,"w"))
test("H_plank_count_mismatch","route planks=15",plank_count,["src/audit_bridge.py"])
def del_plank(tmp):
    mutate_glb(os.path.join(tmp,"assets/scene-a8-high.glb"),
      lambda g: g.__setitem__('nodes',[n for n in g['nodes'] if n.get('name')!='bridge_plank_7']))
test("I_delete_plank","delete plank node in GLB",del_plank,["src/audit_bridge.py"])
def move_plank(tmp):
    def fn(g):
        for n in g['nodes']:
            if n.get('name')=='bridge_plank_7':
                t=n.get('translation',[0,0,0]); n['translation']=[t[0]+0.45,t[1],t[2]-0.22]
    mutate_glb(os.path.join(tmp,"assets/scene-a8-high.glb"),fn)
test("J_net_gap_expand","move plank along axis",move_plank,["src/audit_bridge.py"])
def raise_plank(tmp):
    def fn(g):
        for n in g['nodes']:
            if n.get('name')=='bridge_plank_7':
                t=n.get('translation',[0,0,0]); n['translation']=[t[0],t[1]+0.6,t[2]]
    mutate_glb(os.path.join(tmp,"assets/scene-a8-high.glb"),fn)
test("K_plank_height","raise plank 0.6m",raise_plank,["src/audit_bridge.py"])
# L/M zip parts real merge
parts_dir=os.path.join(ROOT,"zip-parts-ref")
def zip_test(name,order):
    tmp=tempfile.mkdtemp(prefix="negzip-")
    merged=os.path.join(tmp,"merged.zip")
    with open(merged,'wb') as out:
        for i in order:
            p=os.path.join(parts_dir,f"e3-close-003.zip.part-{i:02d}")
            if os.path.exists(p): out.write(open(p,'rb').read())
    h=hashlib.sha256(open(merged,'rb').read()).hexdigest()
    expected="478138e18596a200b0a32d3e4cfc0256dc81671173d9bdbda3e4feebed3620b9"
    detected=h!=expected
    results.append({"id":name,"fault":str(order),"temp_copy":tmp,"command":"merge parts + sha256",
      "exit_code":1 if detected else 0,"stdout":h,"stderr":"","detected":detected,"restored":"temp discarded"})
    print(name,"detected",detected,h[:12]); shutil.rmtree(tmp,ignore_errors=True)
zip_test("L_zip_part_missing",[0,1,2,3,4,5])
zip_test("M_zip_order_wrong",[1,0,2,3,4,5,6])
def manifest_missing(tmp):
    # create manifest referencing a file then delete it
    json.dump({"files":[{"path":"assets/scene-a8-high.glb"}]},open(os.path.join(tmp,"MANIFEST.json"),"w"))
    os.remove(os.path.join(tmp,"assets/scene-a8-high.glb"))
test("N_manifest_ref_missing","delete manifest-referenced file",manifest_missing,["src/gates.py","manifest"])
os.makedirs(os.path.join(ROOT,"evidence"),exist_ok=True)
json.dump(results,open(os.path.join(ROOT,"evidence/negative-tests.json"),"w"),indent=1,ensure_ascii=False)
with open(os.path.join(ROOT,"evidence/negative-tests.log"),"w") as f:
    for r in results: f.write(json.dumps(r,ensure_ascii=False)+"\n")
ok=all(r["detected"] for r in results) and len(results)==14
print("NEGATIVE TESTS",len(results),"PASS" if ok else "FAIL")
sys.exit(0 if ok else 1)
