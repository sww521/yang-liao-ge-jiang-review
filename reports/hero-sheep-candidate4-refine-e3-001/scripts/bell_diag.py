import sys
import numpy as np
from PIL import Image
sys.path.insert(0,'scripts')
from glb_inspect import load_glb, accessor
from collections import Counter

data,js,binchunk = load_glb('assets/source-original/sheep-trio-runtime.glb')
p=js['meshes'][0]['primitives'][0]
pos,_=accessor(js,binchunk,p['attributes']['POSITION'])
nrm,_=accessor(js,binchunk,p['attributes']['NORMAL'])
uv,_=accessor(js,binchunk,p['attributes']['TEXCOORD_0'])
idx,_=accessor(js,binchunk,p['indices']); faces=idx.reshape(-1,3)
tex=np.asarray(Image.open('assets/source-original/trio-baked-2048.png').convert('RGB')).astype(float)/255
H,W,_=tex.shape
col=tex[(np.clip(uv[:,1],0,.9999)*H).astype(int),(np.clip(uv[:,0],0,.9999)*W).astype(int)]
x,y,z=pos.T; r,g,b=col.T
bell=(r>0.72)&(g>0.42)&(g<0.88)&(b<0.42)&(np.abs(x)<0.25)&(y<0.05)&(z>0.3)
print('bell verts',bell.sum(),'y range',y[bell].min(),y[bell].max())
# boundary edges overall and in bell region
edges=Counter()
for f in faces:
    for a,bb in [(f[0],f[1]),(f[1],f[2]),(f[2],f[0])]:
        edges[tuple(sorted((a,bb)))]+=1
boundary=[e for e,c in edges.items() if c==1]
print('total boundary edges',len(boundary))
bv=set()
for a,bb in boundary: bv.add(a); bv.add(bb)
bv=np.array(sorted(bv))
print('boundary verts',len(bv))
inbell=[v for v in bv if bell[v] or (abs(x[v])<0.25 and y[v]<-0.15 and z[v]>0.45)]
print('boundary verts in bell area',len(inbell))
for v in inbell[:40]:
    print(v,'pos',pos[v].round(3),'col',col[v].round(2),'nrm',nrm[v].round(2))
# bell bottom verts
bot=np.nonzero(bell&(y<-0.42))[0]
print('bell bottom verts y<-0.42:',len(bot))
for v in bot: print(v,'pos',pos[v].round(3),'col',col[v].round(2))
# faces with centroid in bell area but vertex colors whitish
fc=pos[faces].mean(1)
sel=np.nonzero((np.abs(fc[:,0])<0.2)&(fc[:,1]<-0.3)&(fc[:,2]>0.55))[0]
print('faces bell-front-bottom',len(sel))
white_faces=0
for fi in sel:
    cc=col[faces[fi]].mean(0)
    if cc.min()>0.85: white_faces+=1; print(' whitish face',fi,'centroid',fc[fi].round(3),'col',cc.round(2))
print('whitish faces',white_faces)
