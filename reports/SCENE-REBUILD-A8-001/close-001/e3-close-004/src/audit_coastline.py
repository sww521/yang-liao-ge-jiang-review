#!/usr/bin/env python3
"""Mesh-plane intersection waterline: terrain triangles vs sea level up=0."""
import json,math,os,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from audit_bridge import load_glb,accessor,quat_rot,ROOT
def main():
    glb=os.path.join(ROOT,"assets/scene-a8-high.glb")
    g,bin_data,sha=load_glb(glb)
    segments=[]
    for node in g.get('nodes',[]):
        if 'terrain' not in node.get('name',''): continue
        mesh=g['meshes'][node['mesh']]
        for prim in mesh['primitives']:
            pos=accessor(g,bin_data,prim['attributes']['POSITION'])
            idx=[i[0] for i in accessor(g,bin_data,prim['indices'])] if 'indices' in prim else list(range(len(pos)))
            t=node.get('translation',[0,0,0]); q=node.get('rotation',[0,0,0,1]); sc=node.get('scale',[1,1,1])
            world=[]
            for p in pos:
                r=quat_rot(q,(p[0]*sc[0],p[1]*sc[1],p[2]*sc[2]))
                world.append((r[0]+t[0],r[1]+t[1],-(r[2]+t[2])))  # x, up, y
            for i in range(0,len(idx)-2,3):
                tri=[world[idx[i]],world[idx[i+1]],world[idx[i+2]]]
                pts=[]
                for a,b in [(0,1),(1,2),(2,0)]:
                    pa,pb=tri[a],tri[b]
                    if (pa[1]<=0<pb[1]) or (pb[1]<=0<pa[1]):
                        s=(0-pa[1])/(pb[1]-pa[1])
                        pts.append((pa[0]+(pb[0]-pa[0])*s,pa[2]+(pb[2]-pa[2])*s))
                if len(pts)==2: segments.append(pts)
    # outer boundary: per degree, farthest intersection point (excludes interior lakes)
    radii=[0.0]*360; interior=0
    for seg in segments:
        for x,y in seg:
            deg=int(math.degrees(math.atan2(y,x)))%360; rad=math.hypot(x,y)
            if rad>radii[deg]:
                if radii[deg]>0: interior+=1
                radii[deg]=rad
            else: interior+=1
    vals=[r for r in radii if r>15]  # bins without outer coast excluded
    mean=sum(vals)/len(vals); sd=(sum((r-mean)**2 for r in vals)/len(vals))**0.5
    out={"method":"terrain triangle mesh-plane intersection up=0, outer boundary per degree",
         "glb_sha256":sha,"intersection_segments":len(segments),
         "interior_points_excluded":interior,"valid_angle_bins":len(vals),
         "mean_m":mean,"sd_m":sd,"cv":sd/mean,"min_m":min(vals),"max_m":max(vals),
         "samples_deg_radius":[[i,round(r,2)] for i,r in enumerate(radii)]}
    json.dump(out,open(os.path.join(ROOT,"COASTLINE-INTERSECTION-AUDIT.json"),"w"),indent=1)
    print(f"intersection segments={len(segments)} bins={len(vals)} mean={mean:.1f} sd={sd:.1f} cv={sd/mean:.3f} min={min(vals):.1f} max={max(vals):.1f}")
    return 0 if len(vals)>200 else 1
if __name__=="__main__": sys.exit(main())
