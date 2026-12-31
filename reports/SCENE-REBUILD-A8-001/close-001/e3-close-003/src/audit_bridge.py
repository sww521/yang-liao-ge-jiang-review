#!/usr/bin/env python3
"""Bridge audit from actual GLB mesh geometry: net gaps along bridge axis."""
import copy,hashlib,json,math,os,struct,sys
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def load_glb(path):
    if not os.path.exists(path): print("FAIL missing GLB",path); sys.exit(2)
    data=open(path,'rb').read(); clen,_=struct.unpack('<II',data[12:20])
    g=json.loads(data[20:20+clen])
    off=20+clen; blen,_=struct.unpack('<II',data[off:off+8]); bin_data=data[off+8:off+8+blen]
    return g,bin_data,hashlib.sha256(data).hexdigest()
def accessor(g,bin_data,idx):
    acc=g['accessors'][idx]; bv=g['bufferViews'][acc['bufferView']]
    start=bv.get('byteOffset',0)+acc.get('byteOffset',0)
    ncomp={'SCALAR':1,'VEC2':2,'VEC3':3}[acc['type']]
    fmt={5126:'f',5123:'H',5125:'I'}[acc['componentType']]
    size=struct.calcsize(fmt); out=[]
    stride=bv.get('byteStride',size*ncomp)
    for i in range(acc['count']):
        out.append(struct.unpack_from('<'+fmt*ncomp,bin_data,start+i*stride))
    return out
def quat_rot(q,v):
    x,y,z,w=q; vx,vy,vz=v
    # v + 2*cross(q.xyz, cross(q.xyz,v)+w*v)
    cx=y*vz-z*vy+w*vx; cy=z*vx-x*vz+w*vy; cz=x*vy-y*vx+w*vz
    return (vx+2*(y*cz-z*cy),vy+2*(z*cx-x*cz),vz+2*(x*cy-y*cx))
def planks(g,bin_data):
    out=[]
    for node in g.get('nodes',[]):
        name=node.get('name','')
        if not name.startswith('bridge_plank_'): continue
        mesh=g['meshes'][node['mesh']]
        pos=accessor(g,bin_data,mesh['primitives'][0]['attributes']['POSITION'])
        t=node.get('translation',[0,0,0]); q=node.get('rotation',[0,0,0,1]); sc=node.get('scale',[1,1,1])
        world=[]
        for p in pos:
            r=quat_rot(q,(p[0]*sc[0],p[1]*sc[1],p[2]*sc[2]))
            world.append((r[0]+t[0],r[1]+t[1],r[2]+t[2]))  # glTF: x, up, -y_blender
        out.append({"name":name,"index":int(name.split('_')[-1]),"world":world,
                    "center":[sum(w[i] for w in world)/len(world) for i in range(3)]})
    return sorted(out,key=lambda p:p['index'])
def audit(pl,route,sag,expected_count):
    a,b=route[4],route[5]
    axis=(b[0]-a[0],b[1]-a[1]); alen=math.hypot(*axis); axis=(axis[0]/alen,axis[1]/alen)
    fails=[]
    if len(pl)!=expected_count: fails.append("plank_count")
    if [p['index'] for p in pl]!=list(range(len(pl))): fails.append("index_continuity")
    proj=[]
    for p in pl:
        vals=[(w[0]-a[0])*axis[0]+(-w[2]-a[1])*axis[1] for w in p['world']]
        proj.append((min(vals),max(vals)))
    net=[proj[i+1][0]-proj[i][1] for i in range(len(pl)-1)]
    centers=[math.hypot(pl[i+1]['center'][0]-pl[i]['center'][0],pl[i+1]['center'][2]-pl[i]['center'][2]) for i in range(len(pl)-1)]
    lengths=[p[1]-p[0] for p in proj]
    tops=[max(w[1] for w in p['world']) for p in pl]
    slopes=[abs(tops[i+1]-tops[i])/centers[i] for i in range(len(pl)-1)] if centers else []
    dev=[]
    for i,top in enumerate(tops):
        t=i/(len(pl)-1); dev.append(abs(top-(a[2]+(b[2]-a[2])*t-math.sin(t*math.pi)*sag+0.09)))
    if net and max(net)>0.20: fails.append("net_gap")
    if slopes and max(slopes)>0.35: fails.append("slope")
    if dev and max(dev)>0.25: fails.append("deviation")
    return {"plank_count":len(pl),"index_continuous":[p['index'] for p in pl]==list(range(len(pl))),
      "center_distances_m":[round(c,4) for c in centers],
      "plank_axis_lengths_m":[round(x,4) for x in lengths],
      "net_gaps_m":[round(x,4) for x in net],
      "net_gap_max_m":max(net) if net else None,"net_gap_min_m":min(net) if net else None,
      "net_gap_mean_m":sum(net)/len(net) if net else None,
      "max_slope":max(slopes) if slopes else None,"max_deviation_m":max(dev) if dev else None,
      "west_top_z":tops[0] if tops else None,"east_top_z":tops[-1] if tops else None,"fails":fails}
def main():
    rd_path=os.path.join(ROOT,"src/route_data.json")
    if not os.path.exists(rd_path): print("FAIL missing route_data"); return 2
    rd=json.load(open(rd_path)); route=rd["route"]; sag=rd["bridge"]["sag"]; cnt=rd["bridge"]["planks"]
    glb=os.path.join(ROOT,"assets/scene-a8-high.glb")
    if not os.path.exists(glb): glb=os.path.join(ROOT,"scene-a8-high.glb")
    g,bin_data,sha=load_glb(glb); pl=planks(g,bin_data)
    res=audit(pl,route,sag,cnt); res["glb_sha256"]=sha; res["route_endpoints"]=[route[4],route[5]]; res["sag"]=sag
    faults={}
    def shift(p,dx,dy,dz):
        p['world']=[(w[0]+dx,w[1]+dy,w[2]+dz) for w in p['world']]
        p['center']=[p['center'][0]+dx,p['center'][1]+dy,p['center'][2]+dz]
    axis=(route[5][0]-route[4][0],route[5][1]-route[4][1]); al=math.hypot(*axis)
    ux,uy=axis[0]/al,axis[1]/al
    for name,mut in [("delete_plank",lambda p:p.pop(7)),
      ("raise_plank",lambda p:shift(p[7],0,0.6,0)),
      ("lower_plank",lambda p:shift(p[7],0,-0.6,0)),
      ("move_along_axis_net_gap",lambda p:shift(p[7],ux*0.5,0,-uy*0.5)),
      ("endpoint_height",lambda p:shift(p[0],0,0.8,0))]:
        cp=copy.deepcopy(pl); mut(cp); r=audit(cp,route,sag,cnt)
        faults[name]={"detected":len(r["fails"])>0,"fails":r["fails"],"exit_code":1 if r["fails"] else 0}
    res["fault_injection"]=faults
    json.dump(res,open(os.path.join(ROOT,"BRIDGE-GEOMETRY-AUDIT.json"),"w"),indent=1)
    print(json.dumps({k:res[k] for k in ["plank_count","net_gap_max_m","net_gap_min_m","net_gap_mean_m","max_slope","max_deviation_m","fails"]},indent=1))
    print("faults",faults)
    ok=not res["fails"] and all(f["detected"] for f in faults.values())
    print("BRIDGE AUDIT","PASS" if ok else "FAIL"); return 0 if ok else 1
if __name__=="__main__": sys.exit(main())
