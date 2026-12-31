import struct,json,io
import numpy as np
from PIL import Image,ImageDraw
exec(open('/home/hatch/workspace/yang-v4-pack2/check_anim.py').read().split("bind =")[0])
img_info=g['images'][0]; bv=g['bufferViews'][img_info['bufferView']]
tex=Image.open(io.BytesIO(buf[bv.get('byteOffset',0):bv.get('byteOffset',0)+bv['byteLength']])).convert('RGB')
uv=acc(prim['TEXCOORD_0']); tw,th=tex.size; texarr=np.array(tex)
cols=texarr[np.clip((uv[:,1]*(th-1)).astype(int),0,th-1),np.clip((uv[:,0]*(tw-1)).astype(int),0,tw-1)]
tris=acc(g['meshes'][1]['primitives'][0]['indices']).flatten().reshape(-1,3).astype(int)
# plaque mesh
pm=[m for m in g['meshes'] if m['name']=='plaque'][0]['primitives'][0]['attributes']
ppos=acc(pm['POSITION']); puv=acc(pm['TEXCOORD_0'])
ptris=acc([m for m in g['meshes'] if m['name']=='plaque'][0]['primitives'][0]['indices']).flatten().reshape(-1,3).astype(int)
pbv=g['bufferViews'][g['images'][-1]['bufferView']]
ptex=np.array(Image.open(io.BytesIO(buf[pbv.get('byteOffset',0):pbv.get('byteOffset',0)+pbv['byteLength']])).convert('RGB'))
ph,pw=ptex.shape[:2]
pcols=ptex[np.clip(((1-puv[:,1])*(ph-1)).astype(int),0,ph-1),np.clip((puv[:,0]*(pw-1)).astype(int),0,pw-1)]
rm=[m for m in g['meshes'] if m['name']=='plaque-cord'][0]['primitives'][0]['attributes']
rpos=acc(rm['POSITION']); rtris=acc([m for m in g['meshes'] if m['name']=='plaque-cord'][0]['primitives'][0]['indices']).flatten().reshape(-1,3).astype(int)

def skin_mesh(p,anim,t):
    # all body bone (joint1)
    W=world_mats(anim,t); M=W[joints[1]]@IBMs[1]
    ph=np.hstack([p,np.ones((len(p),1))]); return (M@ph.T).T[:,:3]

def render(anim,t,label,size=420):
    P=skinned(anim,t); PP=skin_mesh(ppos,anim,t); RP=skin_mesh(rpos,anim,t)
    im=Image.new('RGB',(size,size),(191,227,242)); dr=ImageDraw.Draw(im)
    scale=size/1.5
    def xy(A): return np.stack([size/2+A[:,0]*scale,size*0.92-A[:,1]*scale],axis=1)
    X=xy(P); RX=xy(RP); PX=xy(PP)
    items=[]
    for tri in tris: items.append((P[tri,2].mean(),[tuple(X[i]) for i in tri],tuple(cols[tri].mean(0).astype(int))))
    for tri in rtris: items.append((RP[tri,2].mean(),[tuple(RX[i]) for i in tri],(184,20,20)))
    for tri in ptris: items.append((PP[tri,2].mean(),[tuple(PX[i]) for i in tri],tuple(pcols[tri].mean(0).astype(int))))
    for _,poly,c in sorted(items,key=lambda x:x[0]):
        dr.polygon(poly,fill=c)
    dr.text((8,8),label,fill=(0,0,0)); return im

idle=[a for a in g['animations'] if a['name']=='idle'][0]
walk=[a for a in g['animations'] if a['name']=='walk'][0]
jump=[a for a in g['animations'] if a['name']=='jump'][0]
ims=[render(idle,0,'new idle t=0'),render(idle,0.51,'new idle t=0.51'),
     render(idle,1.02,'new idle t=1.02'),render(idle,1.53,'new idle t=1.53'),
     render(walk,0.26,'walk+plaque'),render(jump,0.65,'jump+plaque')]
sheet=Image.new('RGB',(420*3,420*2),(255,255,255))
for i,im in enumerate(ims): sheet.paste(im,((i%3)*420,(i//3)*420))
sheet.save('/home/hatch/workspace/yang-v4-pack2/final-refine-001/idle-plaque-compare.png')
print('saved')
