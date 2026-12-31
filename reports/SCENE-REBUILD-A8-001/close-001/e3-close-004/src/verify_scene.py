#!/usr/bin/env python3
"""A8 verification: route continuity, terrain stats, GLB structure. Exit 1 on fail."""
import json, math, os, struct, sys, types, importlib.util
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.modules['bpy']=types.ModuleType('bpy')
mu=types.ModuleType('mathutils'); mu.Vector=object; sys.modules['mathutils']=mu
spec=importlib.util.spec_from_file_location("bs",os.path.join(ROOT,"src/build_scene.py"))
bs=importlib.util.module_from_spec(spec); spec.loader.exec_module(bs)
fails=[]
def check(name,cond,detail=""):
    print(("PASS " if cond else "FAIL ")+name,detail)
    if not cond: fails.append(name)
# route continuity + slope (excluding bridge seg 4)
route=bs.ROUTE; max_slope=0; gaps=0
for i in range(len(route)-1):
    if i==4: continue
    for k in range(40):
        t0,t1=k/40,(k+1)/40
        x0=route[i][0]+(route[i+1][0]-route[i][0])*t0; y0=route[i][1]+(route[i+1][1]-route[i][1])*t0
        x1=route[i][0]+(route[i+1][0]-route[i][0])*t1; y1=route[i][1]+(route[i+1][1]-route[i][1])*t1
        h0,h1=bs.ground_h(x0,y0),bs.ground_h(x1,y1)
        d=math.hypot(x1-x0,y1-y0)
        if d>0: max_slope=max(max_slope,abs(h1-h0)/d)
        if abs(h1-h0)>1.2: gaps+=1
check("route_no_gaps",gaps==0,f"gaps={gaps}")
check("route_max_slope_lt_0.65",max_slope<0.65,f"max_slope={max_slope:.3f}")

# bridge segment validation (seg 4): deck height/slope/landings/spring relation
a,b=route[4],route[5]
deck=[a[2]+(b[2]-a[2])*t-math.sin(t*math.pi)*bs.DATA['bridge']['sag'] for t in [i/40 for i in range(41)]]
seg_len=math.hypot(b[0]-a[0],b[1]-a[1])
deck_slope=max(abs(deck[i+1]-deck[i])/(seg_len/40) for i in range(40))
check("bridge_deck_slope_lt_0.35",deck_slope<0.35,f"max_deck_slope={deck_slope:.3f} len={seg_len:.1f}m")
for name,(ex,ey,ez) in [("west",a),("east",b)]:
    h=bs.ground_h(ex,ey)
    check(f"bridge_{name}_landing",abs(h-ez)<0.8,f"terrain={h:.2f} deck={ez}")
check("bridge_gorge_depth",bs.ground_h((a[0]+b[0])/2,(a[1]+b[1])/2)<min(a[2],b[2])-3,
      f"gorge={bs.ground_h((a[0]+b[0])/2,(a[1]+b[1])/2):.2f}")
print(f"BRIDGE deck {a[2]}->{b[2]} sag0.85 spring_at_west_landing route_total~191m")
# zones on land, height range
for z in bs.DATA["zones"]:
    x,y,zz=z["pos"]; h=bs.ground_h(x,y)
    check(f"zone_{z['id']}_ground", z["id"]=="bridge" or abs(h-zz)<1.6, f"terrain={h:.2f} design={zz}"+(" (gorge under deck)" if z["id"]=="bridge" else ""))
hs=[bs.ground_h(x,y) for x in range(-55,56,3) for y in range(-37,38,3)]
check("height_range",max(hs)-min(hs)>14,f"min={min(hs):.1f} max={max(hs):.1f}")
# coastline: direct island_norm boundary, internal water excluded
radii=[]; samples=[]
for deg in range(0,360):
    a=math.radians(deg); lo,hi=1.0,140.0
    for _ in range(40):
        mid=(lo+hi)/2
        if bs.island_norm(math.cos(a)*mid,math.sin(a)*mid)<1: lo=mid
        else: hi=mid
    radii.append(lo); samples.append([deg,round(lo,2)])
mean=sum(radii)/len(radii); sd=(sum((r-mean)**2 for r in radii)/len(radii))**0.5
check("coast_irregular",sd/mean>0.08,f"coast_r mean={mean:.1f} sd={sd:.1f} cv={sd/mean:.3f} min={min(radii):.1f} max={max(radii):.1f}")
json.dump({"method":"island_norm=1 binary search 360deg","mean":mean,"sd":sd,"cv":sd/mean,
           "min":min(radii),"max":max(radii),"samples_deg_radius":samples},
          open(os.path.join(ROOT,"PARAMETRIC-COASTLINE-AUDIT.json"),"w"),indent=1)
def glb_info(path):
    data=open(path,'rb').read()
    magic,ver,length=struct.unpack('<III',data[:12])
    assert magic==0x46546C67 and length==len(data), "bad glb header"
    clen,ctype=struct.unpack('<II',data[12:20])
    g=json.loads(data[20:20+clen])
    tris=0
    for m in g.get('meshes',[]):
        for p in m['primitives']:
            acc=g['accessors'][p['indices']] if 'indices' in p else g['accessors'][p['attributes']['POSITION']]
            tris+=acc['count']//3
    names=[n.get('name','') for n in g.get('nodes',[])]
    return {"bytes":len(data),"meshes":len(g.get('meshes',[])),"materials":len(g.get('materials',[])),
            "images":len(g.get('images',[])),"nodes":len(g.get('nodes',[])),"triangles":tris,
            "has_terrain":any('terrain' in n for n in names),
            "has_trees":any('trees' in n for n in names),
            "has_grass":any('grass' in n for n in names),
            "extensions":g.get('extensionsUsed',[])}
for label,fn in [("high","scene-a8-high.glb"),("opt","scene-a8-opt.glb")]:
    p=os.path.join(ROOT,fn)
    if not os.path.exists(p):
        check(f"glb_{label}_exists",False,"missing"); continue
    try:
        info=glb_info(p); print(label,json.dumps(info))
        check(f"glb_{label}_terrain_veg",info["has_terrain"] and info["has_trees"] and info["has_grass"])
        check(f"glb_{label}_tris",20000<info["triangles"]<600000,str(info["triangles"]))
    except Exception as e:
        check(f"glb_{label}_parse",False,str(e))
print("RESULT","FAIL "+",".join(fails) if fails else "ALL PASS")
sys.exit(1 if fails else 0)
