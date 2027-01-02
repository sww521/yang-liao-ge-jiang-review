import numpy as np, os
from PIL import Image, ImageFilter
rng=np.random.default_rng(20270102)
OUT=os.path.expanduser("~/workspace/yang-water-visual-prototype-001/stage/reports/YLJ-WATER-VISUAL-PROTOTYPE-001/textures")
os.makedirs(OUT,exist_ok=True)
def save(a,name):
    Image.fromarray(np.clip(a,0,255).astype(np.uint8)).save(os.path.join(OUT,name))
    print(name, os.path.getsize(os.path.join(OUT,name)))
# caustics tileable voronoi edge
S=512; n=90; pts=rng.random((n,2))
y,x=np.mgrid[0:S,0:S]; u=np.stack([x/S,y/S],-1)
d=np.full((S,S),9.); d2=np.full((S,S),9.)
for px,py in pts:
    for ox in(-1,0,1):
        for oy in(-1,0,1):
            dist=np.hypot(u[...,0]-(px+ox),u[...,1]-(py+oy))
            m=dist<d; d2=np.where(m,d,d2); d=np.where(m,dist,d)
            m2=(~m)&(dist<d2); d2=np.where(m2,dist,d2)
edge=np.exp(-((d2-d)*S)/7.0)
edge=np.clip(edge*1.15,0,1)**1.4
img=np.zeros((S,S,4)); img[...,0]=190; img[...,1]=240; img[...,2]=255; img[...,3]=edge*255
save(img,"caustics.png")
# foam: clustered soft blobs alpha, tileable-ish via wrap draw
S=512; a=np.zeros((S,S))
for _ in range(700):
    cx,cy=rng.random(2)*S; r=rng.uniform(3,16)
    yy,xx=np.mgrid[0:S,0:S]
    dx=np.minimum(np.abs(xx-cx),S-np.abs(xx-cx)); dy=np.minimum(np.abs(yy-cy),S-np.abs(yy-cy))
    a=np.maximum(a,np.exp(-(dx*dx+dy*dy)/(r*r))*rng.uniform(.35,1))
img=np.zeros((S,S,4)); img[...,:3]=[245,252,255]; img[...,3]=np.clip(a,0,1)*255
save(img,"foam.png")
# ripple ring irregular alpha
S=256; y,x=np.mgrid[0:S,0:S]; cx=cy=S/2
r=np.hypot(x-cx,y-cy)/(S/2); ang=np.arctan2(y-cy,x-cx)
wob=1+0.06*np.sin(ang*5+1.3)+0.04*np.sin(ang*9)
ring=np.exp(-((r*wob-0.72)**2)/0.004)+0.55*np.exp(-((r*wob-0.45)**2)/0.003)
img=np.zeros((S,S,4)); img[...,:3]=[235,250,255]; img[...,3]=np.clip(ring,0,1)*230
save(img,"ripple.png")
# splash droplet soft teardrop
S=128; y,x=np.mgrid[0:S,0:S]
d=np.hypot((x-64)/26,(y-70)/42); a=np.clip(1-d,0,1)**1.6
img=np.zeros((S,S,4)); img[...,:3]=[225,246,255]; img[...,3]=a*235
save(img,"splash.png")
# wet gradient: alpha v 1->0 with noisy edge (u along shore)
S=256; y,x=np.mgrid[0:S,0:S]; v=y/S
noise=np.sin(x/S*np.pi*2*7)*0.05+np.sin(x/S*np.pi*2*13+2)*0.03
a=np.clip(1-(v+noise),0,1)**1.5
img=np.zeros((S,S,4)); img[...,:3]=[92,84,66]; img[...,3]=a*165
save(img,"wet-gradient.png")
# falls streaks vertical irregular, tileable x
S=512; a=np.zeros((S,S))
for _ in range(130):
    cx=rng.random()*S; w=rng.uniform(2,9); amp=rng.uniform(.25,1); ph=rng.random()*6.28
    for yy in range(S):
        xx=int((cx+np.sin(yy/S*6.28*2+ph)*6)%S)
        a[yy,max(0,xx-int(w)):xx+int(w)+1]=np.maximum(a[yy,max(0,xx-int(w)):xx+int(w)+1],amp*(0.6+0.4*np.sin(yy/S*6.28*3+ph)))
img=np.zeros((S,S,4)); img[...,:3]=[240,252,255]; img[...,3]=np.clip(a,0,1)*200
im=Image.fromarray(img.astype(np.uint8)).filter(ImageFilter.GaussianBlur(2)); im.save(os.path.join(OUT,"falls-streak.png")); print("falls-streak.png",os.path.getsize(os.path.join(OUT,"falls-streak.png")))
# grass/sand subtle noise tileable
for name,base,amp in [("grass-noise.png",(86,168,74),16),("sand-noise.png",(238,214,160),12),("rock-noise.png",(150,148,140),18)]:
    S=256; n=rng.random((32,32)); im=Image.fromarray((n*255).astype(np.uint8)).resize((S,S),Image.BICUBIC).filter(ImageFilter.GaussianBlur(3))
    arr=np.asarray(im)/255.0
    img=np.zeros((S,S,4))
    for i in range(3): img[...,i]=base[i]+(arr-0.5)*2*amp
    img[...,3]=255; save(img,name)
