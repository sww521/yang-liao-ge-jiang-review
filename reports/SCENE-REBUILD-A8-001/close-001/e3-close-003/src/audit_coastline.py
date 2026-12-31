#!/usr/bin/env python3
"""Actual waterline from GLB terrain mesh at sea level, outer boundary only."""
import json,math,os,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from audit_bridge import load_glb,accessor,quat_rot,ROOT
def main():
    glb=os.path.join(ROOT,"assets/scene-a8-high.glb")
    if not os.path.exists(glb): glb=os.path.join(ROOT,"scene-a8-high.glb")
    g,bin_data,sha=load_glb(glb)
    radii=[0.0]*360
    for node in g.get('nodes',[]):
        if 'terrain' not in node.get('name',''): continue
        mesh=g['meshes'][node['mesh']]
        pos=accessor(g,bin_data,mesh['primitives'][0]['attributes']['POSITION'])
        t=node.get('translation',[0,0,0]); q=node.get('rotation',[0,0,0,1]); sc=node.get('scale',[1,1,1])
        for p in pos:
            r=quat_rot(q,(p[0]*sc[0],p[1]*sc[1],p[2]*sc[2]))
            x,up,y=r[0]+t[0],r[1]+t[1],-(r[2]+t[2])
            if abs(up)<1.2 and math.hypot(x,y)>15:  # near sea level
                deg=int(math.degrees(math.atan2(y,x)))%360
                rad=math.hypot(x,y)
                if rad>radii[deg]: radii[deg]=rad  # outer boundary, excludes interior water
    vals=[r for r in radii if r>0]
    mean=sum(vals)/len(vals); sd=(sum((r-mean)**2 for r in vals)/len(vals))**0.5
    out={"method":"GLB terrain mesh sea-level outer waterline 360deg","glb_sha256":sha,
         "bins_with_data":len(vals),"mean_m":mean,"sd_m":sd,"cv":sd/mean,
         "min_m":min(vals),"max_m":max(vals),
         "samples_deg_radius":[[i,round(r,2)] for i,r in enumerate(radii)]}
    json.dump(out,open(os.path.join(ROOT,"COASTLINE-AUDIT.json"),"w"),indent=1)
    print(f"waterline bins={len(vals)} mean={mean:.1f} sd={sd:.1f} cv={sd/mean:.3f} min={min(vals):.1f} max={max(vals):.1f}")
    return 0 if len(vals)>200 else 1
if __name__=="__main__": sys.exit(main())
