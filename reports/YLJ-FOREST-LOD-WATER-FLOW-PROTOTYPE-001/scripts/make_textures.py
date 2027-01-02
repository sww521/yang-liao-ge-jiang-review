import numpy as np, json, os
from PIL import Image, ImageFilter
rng=np.random.default_rng(20270102)
OUT=os.path.expanduser("~/workspace/yang-forest-lod-water-flow-001/work/tex")
os.makedirs(OUT,exist_ok=True)
def save(a,name):
    Image.fromarray(np.clip(a,0,255).astype(np.uint8)).save(os.path.join(OUT,name)); print(name,a.shape)
def noise(h,w,scale=8,seed=1):
    r=np.random.default_rng(seed); small=r.random((max(2,h//scale),max(2,w//scale))).astype(np.float32)
    im=Image.fromarray((small*255).astype(np.uint8)).resize((w,h),Image.BICUBIC)
    return np.asarray(im).astype(np.float32)/255
# waterfall curtain streaks (RGBA, tileable vertically-ish)
H=W=512
x=np.linspace(0,1,W)[None,:]; y=np.linspace(0,1,H)[:,None]
streak=np.zeros((H,W),np.float32)
for i in range(90):
    cx=rng.random(); wd=rng.uniform(0.004,0.03); amp=rng.uniform(0.25,1.0)
    d=np.abs(x-cx); d=np.minimum(d,1-d)
    col=np.exp(-(d/wd)**2)*amp
    seg=0.55+0.45*np.sin(2*np.pi*(y*rng.uniform(1,3)+rng.random()))
    streak+=col*seg
streak=np.clip(streak,0,1.4)/1.4
base=noise(H,W,16,3)*0.35
a=np.clip(0.35+streak*0.75+base*0.3,0,1)
img=np.zeros((H,W,4)); img[...,0]=185+60*streak; img[...,1]=228+27*streak; img[...,2]=245+10*streak; img[...,3]=a*235
save(img,"waterfall-curtain.png")
# stripe ribbon alpha: soft horizontal edges, vertical streak segments
sx=np.linspace(0,1,128)[None,:]; sy=np.linspace(0,1,512)[:,None]
edge=np.sin(np.pi*sx)**1.5
seg=0.6+0.4*np.sin(2*np.pi*(sy*2.2+0.15*np.sin(2*np.pi*sx)))
inner=0.7+0.3*noise(512,128,8,7)
alpha=np.clip(edge*seg*inner,0,1)
img=np.zeros((512,128,4)); img[...,0]=215; img[...,1]=242; img[...,2]=252; img[...,3]=alpha*255
save(img,"waterfall-stripe.png")
# mist radial
yy,xx=np.mgrid[0:256,0:256]; r=np.sqrt(((xx-128)/120)**2+((yy-128)/95)**2)
m=np.clip(1-r,0,1)**1.8*(0.75+0.25*noise(256,256,10,11))
img=np.zeros((256,256,4)); img[...,0]=240; img[...,1]=250; img[...,2]=252; img[...,3]=m*255
save(img,"mist.png")
# foam blob cluster
f=np.zeros((256,256),np.float32)
for i in range(70):
    cx,cy=rng.normal(128,55),rng.normal(128,40); rad=rng.uniform(6,26)
    f+=np.exp(-(((xx-cx)**2+(yy-cy)**2)/(2*rad**2)))*rng.uniform(0.4,1)
f=np.clip(f,0,1); f=f*(0.8+0.2*noise(256,256,6,13))
img=np.zeros((256,256,4)); img[...,0]=248; img[...,1]=252; img[...,2]=250; img[...,3]=np.clip(f*1.15,0,1)*255
save(img,"foam.png")
# ripple rings soft
rr=np.sqrt((xx-128)**2+(yy-128)**2)
ring=np.exp(-((rr-52)/7)**2)*0.8+np.exp(-((rr-88)/9)**2)*0.55+np.exp(-((rr-118)/10)**2)*0.3
img=np.zeros((256,256,4)); img[...,0]=225; img[...,1]=246; img[...,2]=250; img[...,3]=np.clip(ring,0,1)*255
save(img,"ripple.png")
# creek streak texture (flow-advected pattern): elongated dashes along +v
s=np.zeros((512,512),np.float32)
for i in range(260):
    cx,cy=rng.random()*512,rng.random()*512; ln=rng.uniform(18,70); wd=rng.uniform(1.5,4.5)
    yy2,xx2=np.mgrid[0:512,0:512]
    dx=np.minimum(np.abs(xx2-cx),512-np.abs(xx2-cx)); dy=np.minimum(np.abs(yy2-cy),512-np.abs(yy2-cy))
    s+=np.exp(-(dx/wd)**2)*np.exp(-(dy/(ln/2))**2)*rng.uniform(0.3,1)
s=np.clip(s,0,1)
img=np.zeros((512,512,4)); img[...,0]=200+55*s; img[...,1]=238+17*s; img[...,2]=246+9*s; img[...,3]=np.clip(0.25+s,0,1)*255
save(img,"creek-streak.png")
# grass ground painterly patches
g=noise(512,512,24,21)*0.6+noise(512,512,6,22)*0.4
img=np.zeros((512,512,4))
img[...,0]=92+70*g; img[...,1]=168+62*g; img[...,2]=74+44*g; img[...,3]=255
save(img,"grass-ground.png")
# rock warm grey patches
rk=noise(512,512,18,31)*0.65+noise(512,512,5,32)*0.35
img=np.zeros((512,512,4)); img[...,0]=128+52*rk; img[...,1]=122+46*rk; img[...,2]=112+38*rk; img[...,3]=255
save(img,"rock.png")
print("textures done")
