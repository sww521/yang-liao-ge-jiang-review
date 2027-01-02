import numpy as np, json, os
from PIL import Image
OUT=os.path.expanduser("~/workspace/yang-forest-lod-water-flow-001/work/tex")
W=H=512; WORLD_W=10.0; WORLD_L=28.0; HALF=0.16
STONES=[{"v":0.30,"off":-0.03,"r_m":0.55},{"v":0.55,"off":0.05,"r_m":0.72},{"v":0.78,"off":-0.04,"r_m":0.50}]
def center(v): return 0.5+0.20*np.sin(2*np.pi*1.15*v+0.4)
def center_slope(v): # dX/dZ world
    return (0.20*2*np.pi*1.15*np.cos(2*np.pi*1.15*v+0.4)*WORLD_W)/WORLD_L
us=np.linspace(0,1,W)[None,:].repeat(H,0)
vs=np.linspace(1,0,H)[:,None].repeat(W,1)  # row0 = v=1
cx=center(vs); dx_m=(us-cx)*WORLD_W
slope=center_slope(vs)
dirx=slope/np.sqrt(1+slope**2); dirz=1/np.sqrt(1+slope**2)
# pull toward centerline (banks steer flow)
pull=np.clip(-dx_m*0.34,-0.5,0.5)
dirx=dirx+pull*dirz; dirz=dirz-pull*dirx
speed=0.45+0.55*np.clip(1-(dx_m/(HALF*WORLD_W))**2,0,1)  # center faster
foam=np.zeros_like(speed)
for st in STONES:
    sx=center(st["v"])+st["off"]; px=(us-sx)*WORLD_W; pz=(vs-st["v"])*WORLD_L
    d=np.sqrt(px**2+pz**2)+1e-6; r=st["r_m"]
    # potential-flow-ish deflection: kill inward radial component near stone, boost tangential
    nx,nz=px/d,pz/d
    radial=dirx*nx+dirz*nz
    infl=np.clip(1-(d/(2.4*r))**2,0,1)**1.5
    kill=np.where(radial<0,infl,infl*0.35)
    dirx=dirx-radial*nx*kill; dirz=dirz-radial*nz*kill
    side=np.exp(-((d-1.35*r)/(0.55*r))**2)
    speed=speed+0.45*side*np.abs(nx)  # faster around sides
    wake=np.exp(-((pz-1.5*r)/(1.6*r))**2)*np.exp(-(px/(0.85*r))**2)*(pz>0)
    foam=np.maximum(foam,wake)
    speed=speed*(1-0.45*wake)
norm=np.sqrt(dirx**2+dirz**2)+1e-9; dirx/=norm; dirz/=norm
# UV-space direction (what shader offsets)
du=dirx/WORLD_W; dv=dirz/WORLD_L
un=np.sqrt(du**2+dv**2)+1e-9; du/=un; dv/=un
mask=np.clip(1-(np.abs(us-cx)-HALF*0.82)/(HALF*0.36),0,1)
mask=mask*mask*(3-2*mask)
speed=np.clip(speed,0,1.6)/1.6
img=np.zeros((H,W,4))
img[...,0]=(du*0.5+0.5)*255; img[...,1]=(dv*0.5+0.5)*255
img[...,2]=np.clip(speed+foam*0.0,0,1)*255  # B=speed
img[...,3]=mask*255
# foam mask separate texture (same uv)
Image.fromarray(np.clip(img,0,255).astype(np.uint8)).save(os.path.join(OUT,"creek-flowmap.png"))
fimg=np.zeros((H,W,4)); fimg[...,0]=248;fimg[...,1]=252;fimg[...,2]=250;fimg[...,3]=np.clip(foam,0,1)*255
Image.fromarray(fimg.astype(np.uint8)).save(os.path.join(OUT,"creek-foam-mask.png"))
# preview visualization: direction hue-ish + mask
prev=np.zeros((H,W,4)); prev[...,0]=(du*0.5+0.5)*255; prev[...,1]=(dv*0.5+0.5)*255; prev[...,2]=speed*255; prev[...,3]=255
prev[mask<0.05]=[70,150,80,255]
Image.fromarray(prev.astype(np.uint8)).save(os.path.join(OUT,"creek-flowmap-preview.png"))
meta={"world_w_m":WORLD_W,"world_l_m":WORLD_L,"halfwidth_uv":HALF,"stones":STONES,
 "centerline":"cx(v)=0.5+0.20*sin(2pi*1.15*v+0.4)","encoding":"R=du*0.5+0.5 G=dv*0.5+0.5 (UV-space unit dir), B=speed01, A=channel mask",
 "import":"linear/Non-Color, no sRGB"}
json.dump(meta,open(os.path.join(OUT,"creek-flowmap.json"),"w"),indent=1)
np.savez(os.path.join(OUT,"flowfield.npz"),du=du,dv=dv,speed=speed,mask=mask,foam=foam,dirx=dirx,dirz=dirz)
print("flowmap done; mask coverage",float((mask>0.5).mean()))
