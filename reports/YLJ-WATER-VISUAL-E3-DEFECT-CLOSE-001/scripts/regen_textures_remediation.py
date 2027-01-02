import numpy as np, os
from PIL import Image, ImageFilter
rng=np.random.default_rng(20270102)
TEX=os.path.expanduser("~/workspace/yang-water-visual-prototype-001/stage/reports/YLJ-WATER-VISUAL-PROTOTYPE-001/textures")
# ripple: smooth soft double ring, gentle low-freq wobble
S=512; y,x=np.mgrid[0:S,0:S]; cx=cy=S/2
dx=(x-cx)/cx; dy=(y-cy)/cy; r=np.sqrt(dx*dx+dy*dy); ang=np.arctan2(dy,dx)
wob=1+0.045*np.sin(ang*3+1.2)+0.03*np.sin(ang*5+0.5)
rr=r*wob
alpha=np.zeros((S,S))
for rad,width,amp in [(0.52,0.055,200),(0.78,0.045,140)]:
    alpha+=amp*np.exp(-((rr-rad)**2)/(2*width**2))
alpha*=np.clip(1.15-r,0,1)
img=np.zeros((S,S,4),dtype=np.uint8); img[...,:3]=(240,252,255); img[...,3]=np.clip(alpha,0,235)
Image.fromarray(img).filter(ImageFilter.GaussianBlur(1.2)).save(os.path.join(TEX,"ripple.png"))
# falls streak: broken vertical flow with horizontal breakup
S=512; y,x=np.mgrid[0:S,0:S]
col=rng.random(S); col=np.convolve(np.r_[col[-8:],col,col[:8]],np.ones(17)/17,mode='valid')[:S]
streak=np.tile(col,(S,1))
breakup=0.55+0.45*np.sin(y/23.0+2.5*np.sin(x/61.0)+rng.random()*0.0)
noise=rng.random((S//16,S//16)); noise=np.array(Image.fromarray((noise*255).astype(np.uint8)).resize((S,S),Image.BICUBIC))/255.0
a=(0.35+0.65*streak)*breakup*(0.6+0.4*noise)
a=np.clip(a,0,1)**1.3
img=np.zeros((S,S,4),dtype=np.uint8); img[...,:3]=(225,248,255); img[...,3]=(a*235).astype(np.uint8)
Image.fromarray(img).filter(ImageFilter.GaussianBlur(1.0)).save(os.path.join(TEX,"falls-streak.png"))
print("regen done", os.path.getsize(os.path.join(TEX,"ripple.png")), os.path.getsize(os.path.join(TEX,"falls-streak.png")))
