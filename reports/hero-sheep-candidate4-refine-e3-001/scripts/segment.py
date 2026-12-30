import sys, json
import numpy as np
from PIL import Image
sys.path.insert(0, 'scripts')
from glb_inspect import load_glb, accessor

path = 'assets/source-original/sheep-trio-runtime.glb'
data, js, binchunk = load_glb(path)
p = js['meshes'][0]['primitives'][0]
pos,_ = accessor(js, binchunk, p['attributes']['POSITION'])
uv,_ = accessor(js, binchunk, p['attributes']['TEXCOORD_0'])
idx,_ = accessor(js, binchunk, p['indices']); idx = idx.ravel()
tex = np.asarray(Image.open('assets/source-original/trio-baked-2048.png').convert('RGB')).astype(float)/255
H,W,_ = tex.shape
u = np.clip(uv[:,0],0,0.9999); v = np.clip(uv[:,1],0,0.9999)
col = tex[(v*H).astype(int), (u*W).astype(int)]
x,y,z = pos[:,0],pos[:,1],pos[:,2]
r,g,b = col[:,0],col[:,1],col[:,2]
mx = col.max(1); mn = col.min(1); sat = mx-mn

def report(name, mask):
    if mask.sum()==0: print(name,0); return
    print(f"{name}: n={mask.sum()} x[{x[mask].min():.3f},{x[mask].max():.3f}] y[{y[mask].min():.3f},{y[mask].max():.3f}] z[{z[mask].min():.3f},{z[mask].max():.3f}] centroid={pos[mask].mean(0).round(3)} meancol={col[mask].mean(0).round(3)}")

# bell: gold yellow, front lower center
bell = (r>0.75)&(g>0.45)&(g<0.85)&(b<0.45)&(np.abs(x)<0.25)&(y<0.05)&(z>0.3)
report('bell-gold', bell)
# collar brown band
collar = (r>0.3)&(r<0.65)&(g>0.15)&(g<0.45)&(b<0.3)&(y>-0.15)&(y<0.2)&(z>0.2)
report('collar-brown-front', collar)
# horns: brown, upper sides
horn = (r>0.35)&(r<0.75)&(g>0.15)&(g<0.55)&(b<0.4)&(y>0.25)&(np.abs(x)>0.3)
report('horn-brown', horn)
report('horn-L(x>0)', horn&(x>0)); report('horn-R(x<0)', horn&(x<0))
# ears: pinkish light, sides mid height
ear = (r>0.85)&(g>0.6)&(g<0.9)&(b>0.55)&(b<0.9)&(np.abs(x)>0.42)&(y>0.0)&(y<0.45)
report('ear-pink', ear); report('ear-L', ear&(x>0)); report('ear-R', ear&(x<0))
# face skin: pinkish front center
face = (r>0.9)&(g>0.75)&(b>0.7)&(z>0.45)&(y>0.0)&(y<0.55)&(np.abs(x)<0.5)
report('face-skin-ish', face)
# eye white: very white front
eyew = (r>0.93)&(g>0.93)&(b>0.93)&(z>0.5)&(y>0.1)&(y<0.5)&(np.abs(x)>0.05)&(np.abs(x)<0.45)
report('eye-white', eyew); report('eye-white-L', eyew&(x>0)); report('eye-white-R', eyew&(x<0))
# pupil dark front
pupil = (mx<0.35)&(z>0.5)&(y>0.05)&(y<0.5)&(np.abs(x)<0.45)
report('pupil-dark', pupil); report('pupil-L', pupil&(x>0)); report('pupil-R', pupil&(x<0))
# brow dark brown front upper
brow = (mx<0.55)&(r>g)&(z>0.5)&(y>0.3)&(y<0.55)&(np.abs(x)<0.5)
report('brow-dark', brow)
# wool cream top
wool = (r>0.88)&(g>0.85)&(b>0.8)&(sat<0.12)
report('wool-cream-all', wool)
top = wool&(y>0.45)
report('wool-top y>0.45', top)
# hooves brown bottom
report('hoof', (r>0.3)&(r<0.7)&(b<0.4)&(y<-0.6))
np.savez('evidence/logs/segmentation.npz', pos=pos, uv=uv, col=col, idx=idx,
         bell=bell, horn=horn, ear=ear, eyew=eyew, pupil=pupil, wool=wool, top=top)
print('saved npz')
# UV ranges of regions
for name,m in [('bell',bell),('hornL',horn&(x>0)),('earL',ear&(x>0)),('eyewL',eyew&(x>0)),('pupilL',pupil&(x>0)),('top',top)]:
    if m.sum(): print(name,'uv u',uv[m,0].min().round(3),uv[m,0].max().round(3),'v',uv[m,1].min().round(3),uv[m,1].max().round(3))
