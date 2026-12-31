#!/usr/bin/env python3
"""Audit actual bridge plank geometry from final GLB node transforms."""
import hashlib,json,math,os,struct,sys
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def load_glb(path):
    data=open(path,'rb').read()
    clen,_=struct.unpack('<II',data[12:20])
    return json.loads(data[20:20+clen]),hashlib.sha256(data).hexdigest()
def planks(g):
    out=[]
    for n in g.get('nodes',[]):
        name=n.get('name','')
        if name.startswith('bridge_plank_'):
            # glTF Y-up: translation [x, z_blender, -y_blender]
            t=n.get('translation',[0,0,0])
            out.append({"name":name,"x":t[0],"y":-t[2],"top_z":t[1]+0.09})
    return sorted(out,key=lambda p:int(p['name'].split('_')[-1]))
def audit(pl,route,sag):
    a,b=route[4],route[5]; fails=[]
    if len(pl)<10: fails.append("plank_count")
    gaps=[]; slopes=[]
    for i in range(len(pl)-1):
        d=math.hypot(pl[i+1]['x']-pl[i]['x'],pl[i+1]['y']-pl[i]['y'])
        gaps.append(d); slopes.append(abs(pl[i+1]['top_z']-pl[i]['top_z'])/d if d else 9)
    expected=math.hypot(b[0]-a[0],b[1]-a[1])/(len(pl)-1) if len(pl)>1 else 0
    if gaps and max(gaps)>expected*1.35: fails.append("gap")
    if slopes and max(slopes)>0.35: fails.append("slope")
    # continuity vs design curve
    dev=[]
    for i,p in enumerate(pl):
        t=i/(len(pl)-1); design=a[2]+(b[2]-a[2])*t-math.sin(t*math.pi)*sag+0.09
        dev.append(abs(p['top_z']-design))
    if dev and max(dev)>0.25: fails.append("deviation")
    return {"planks":pl,"count":len(pl),"max_gap_m":max(gaps) if gaps else None,
            "expected_spacing_m":expected,"max_slope":max(slopes) if slopes else None,
            "max_deviation_m":max(dev) if dev else None,
            "west_top_z":pl[0]['top_z'] if pl else None,"east_top_z":pl[-1]['top_z'] if pl else None,
            "mid_top_z":pl[len(pl)//2]['top_z'] if pl else None,"fails":fails}
def main():
    route_data=json.load(open(os.path.join(ROOT,"src/route_data.json")))
    route=route_data["route"]; sag=route_data["bridge"]["sag"]
    glb=os.path.join(ROOT,"scene-a8-high.glb")
    g,sha=load_glb(glb); pl=planks(g)
    res=audit(pl,route,sag); res["glb_sha256"]=sha; res["route_endpoints"]=[route[4],route[5]]; res["sag"]=sag
    # fault injections on copies
    import copy
    faults={}
    for name,mut in [("raise_plank",lambda p:p.__setitem__(7,{**p[7],"top_z":p[7]["top_z"]+0.6})),
                     ("lower_plank",lambda p:p.__setitem__(7,{**p[7],"top_z":p[7]["top_z"]-0.6})),
                     ("gap",lambda p:p.pop(7)),
                     ("endpoint_height",lambda p:p.__setitem__(0,{**p[0],"top_z":p[0]["top_z"]+0.8}))]:
        cp=copy.deepcopy(pl); mut(cp)
        r=audit(cp,route,sag); faults[name]={"detected":len(r["fails"])>0,"fails":r["fails"]}
    res["fault_injection"]=faults
    json.dump(res,open(os.path.join(ROOT,"BRIDGE-GEOMETRY-AUDIT.json"),"w"),indent=1)
    print(json.dumps({k:res[k] for k in ["count","max_gap_m","max_slope","max_deviation_m","west_top_z","east_top_z","mid_top_z","fails"]},indent=1))
    print("faults",faults)
    ok=not res["fails"] and all(f["detected"] for f in faults.values())
    print("BRIDGE AUDIT","PASS" if ok else "FAIL")
    return 0 if ok else 1
if __name__=="__main__": sys.exit(main())
