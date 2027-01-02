import numpy as np, json, os, sys
T=os.path.expanduser("~/workspace/yang-forest-lod-water-flow-001/work/tex")
d=np.load(os.path.join(T,"flowfield.npz")); du,dv,speed,mask,foam=d['du'],d['dv'],d['speed'],d['mask'],d['foam']
H,W=du.shape; fails=[]
def check(name,cond,detail):
    print(("PASS" if cond else "FAIL"),name,detail)
    if not cond: fails.append(name)
# encode/decode roundtrip (8-bit)
enc=np.stack([du*0.5+0.5,dv*0.5+0.5],-1); q=np.round(enc*255)/255; dec=q*2-1
err=np.abs(dec-np.stack([du,dv],-1)).max()
check("encode-decode-roundtrip",err<=1/255+1e-9,f"max_err={err:.5f} (<=1/255)")
# neutral: zero vector encodes 0.5,0.5 -> decode ~0
check("neutral-zero",abs((round(0.5*255)/255)*2-1)<0.01,"zero dir -> (128,128) -> ~0")
# direction along channel: world dir from uv dir
wx=du*10.0; wz=dv*28.0; n=np.sqrt(wx**2+wz**2); wx/=n; wz/=n
inside=mask>0.9
check("flow-never-upstream",float((wz[inside]>0).mean())>0.999,f"frac wz>0 inside={float((wz[inside]>0).mean()):.4f}")
check("flow-mostly-downstream",float((wz[inside]>0.55).mean())>0.95,f"frac wz>0.55 inside={float((wz[inside]>0.55).mean()):.4f} (rest=lateral around stones/banks)")
# bend: lateral component sign follows centerline slope at v=0.15 (slope?) sample rows
def row_of(v): return int((1-v)*(H-1))
for v in [0.12,0.35,0.62,0.88]:
    r=row_of(v); cols=np.where(mask[r]>0.9)[0]; c=cols[len(cols)//2]
    slope=(0.20*2*np.pi*1.15*np.cos(2*np.pi*1.15*v+0.4)*10)/28
    print(f" bend v={v} slope={slope:+.3f} dir=({wx[r,c]:+.3f},{wz[r,c]:+.3f})")
    check(f"bend-sign-v{v}",np.sign(wx[r,c])==np.sign(slope) or abs(slope)<0.15,f"slope={slope:+.3f} wx={wx[r,c]:+.3f}")
# stone: no flow into stone center (radial inward small at ring), foam downstream > upstream
ST=[(0.30,-0.03,0.55),(0.55,0.05,0.72),(0.78,-0.04,0.50)]
def center(v): return 0.5+0.20*np.sin(2*np.pi*1.15*v+0.4)
for i,(v,off,r_m) in enumerate(ST):
    sx=center(v)+off
    # upstream point 1.2r above stone, downstream 1.8r below
    def sample(uu,vv):
        rr=int((1-vv)*(H-1)); cc=int(uu*(W-1)); return foam[rr,cc],speed[rr,cc],wx[rr,cc],wz[rr,cc]
    fu,su,_,_=sample(sx,v-1.6*r_m/28); fd,sd,_,_=sample(sx,v+1.8*r_m/28)
    print(f" stone{i} foam up={fu:.3f} down={fd:.3f} speed up={su:.3f} down={sd:.3f}")
    check(f"stone{i}-foam-downstream",fd>fu+0.15,f"down={fd:.3f} up={fu:.3f}")
    # side speed > wake speed
    _,sside,_,_=sample(sx+1.4*r_m/10,v)
    check(f"stone{i}-side-faster-than-wake",sside>sd,f"side={sside:.3f} wake={sd:.3f}")
# speed center > edge
r=row_of(0.45); cols=np.where(mask[r]>0.5)[0]
check("center-faster-than-edge",speed[r,cols[len(cols)//2]]>speed[r,cols[2]],f"center={speed[r,cols[len(cols)//2]]:.3f} edge={speed[r,cols[2]]:.3f}")
# mask continuity: each row has channel
rows_ok=float(np.mean([ (mask[r]>0.5).sum()>20 for r in range(H)]))
check("channel-continuous",rows_ok>0.99,f"rows_with_channel={rows_ok:.4f}")
print("FAILS",fails); sys.exit(1 if fails else 0)
