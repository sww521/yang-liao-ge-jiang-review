import numpy as np
from PIL import Image
from scipy import ndimage

tex = np.asarray(Image.open('assets/source-original/trio-baked-2048.png').convert('RGB')).astype(float)/255
H,W,_ = tex.shape
r,g,b = tex[:,:,0],tex[:,:,1],tex[:,:,2]
# face island box estimate
box = np.zeros((H,W),bool); box[int(0.34*H):int(0.68*H), int(0.76*W):int(0.96*W)] = True
white = box & (r>0.90)&(g>0.90)&(b>0.90)
lab,n = ndimage.label(white)
print('white comps in face box', n)
for i in range(1,n+1):
    m = lab==i
    if m.sum()<200: continue
    ys,xs = np.nonzero(m)
    print(f' white comp {i}: n={m.sum()} x[{xs.min()},{xs.max()}] y[{ys.min()},{ys.max()}] centroid=({xs.mean():.0f},{ys.mean():.0f}) uv=({xs.mean()/W:.3f},{ys.mean()/H:.3f})')
dark = box & (tex.max(2)<0.45)
lab,n = ndimage.label(dark)
print('dark comps', n)
for i in range(1,n+1):
    m = lab==i
    if m.sum()<200: continue
    ys,xs = np.nonzero(m)
    print(f' dark comp {i}: n={m.sum()} x[{xs.min()},{xs.max()}] y[{ys.min()},{ys.max()}] centroid=({xs.mean():.0f},{ys.mean():.0f})')
# gold bell pixels whole atlas
gold = (r>0.72)&(g>0.42)&(g<0.88)&(b<0.42)
lab,n = ndimage.label(gold)
print('gold comps', n, 'total', gold.sum())
comps=[]
for i in range(1,n+1):
    m=lab==i
    if m.sum()<300: continue
    ys,xs=np.nonzero(m); comps.append((m.sum(),xs.min(),xs.max(),ys.min(),ys.max()))
for c in sorted(comps,reverse=True)[:15]: print(' gold',c)
# white pixels near gold (within 12px) but not gold: candidate bake spots
near_gold = ndimage.binary_dilation(gold, iterations=12)
whitish = (r>0.88)&(g>0.86)&(b>0.82)
cand = whitish & near_gold & ~gold
# exclude wool cream: wool has b relatively high and r-b small; spots are near pure white
pure = (r>0.93)&(g>0.92)&(b>0.90)
cand2 = pure & near_gold & ~gold
print('whitish near gold', cand.sum(), 'pure white near gold', cand2.sum())
lab,n = ndimage.label(cand2)
for i in range(1,n+1):
    m=lab==i
    if m.sum()<30: continue
    ys,xs=np.nonzero(m)
    print(f' whitespot comp {i}: n={m.sum()} x[{xs.min()},{xs.max()}] y[{ys.min()},{ys.max()}]')
# save diagnostic crop of face island and gold areas
Image.fromarray((tex*255).astype(np.uint8)).crop((int(0.76*W),int(0.34*H),int(0.96*W),int(0.68*H))).save('/tmp/face-island.png')
print('saved /tmp/face-island.png')
