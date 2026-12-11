from PIL import Image, ImageDraw, ImageFilter
import numpy as np, os, random, math
ROOT=os.path.expanduser('~/workspace/goals/yang-liao-ge-jiang-mini-game/hidden_files/model-repair-ground-pillar-2026-12-11')
OUT=os.path.join(ROOT,'assets','textures'); os.makedirs(OUT,exist_ok=True)
rng=np.random.default_rng(20261211); random.seed(20261211)

def periodic_noise(size,cells,seed):
    r=np.random.default_rng(seed); grid=r.random((cells,cells))
    y,x=np.mgrid[0:size,0:size]; gx=x/size*cells; gy=y/size*cells
    x0=np.floor(gx).astype(int); y0=np.floor(gy).astype(int); fx=gx-x0; fy=gy-y0
    sx=fx*fx*(3-2*fx); sy=fy*fy*(3-2*fy)
    a=grid[y0%cells,x0%cells]; b=grid[y0%cells,(x0+1)%cells]; c=grid[(y0+1)%cells,x0%cells]; d=grid[(y0+1)%cells,(x0+1)%cells]
    return (a*(1-sx)+b*sx)*(1-sy)+(c*(1-sx)+d*sx)*sy

def fbm(size,seed):
    return (0.48*periodic_noise(size,4,seed)+0.28*periodic_noise(size,8,seed+1)+0.16*periodic_noise(size,16,seed+2)+0.08*periodic_noise(size,32,seed+3))

def mix(c1,c2,t):
    c1=np.array(c1,float); c2=np.array(c2,float); return c1*(1-t[...,None])+c2*t[...,None]

def save(arr,name):
    im=Image.fromarray(np.clip(arr,0,255).astype(np.uint8),'RGB')
    im.save(os.path.join(OUT,name),quality=84,subsampling=1)
    print(name,im.size,os.path.getsize(os.path.join(OUT,name)))

def strokes(im,count,colors,length=(5,15),width=2,vertical=True):
    d=ImageDraw.Draw(im,'RGBA'); w,h=im.size
    for _ in range(count):
        x=random.randrange(w); y=random.randrange(h); l=random.uniform(*length); a=random.uniform(-0.45,0.45)+(math.pi/2 if vertical else 0)
        col=random.choice(colors); alpha=random.randrange(45,125)
        d.line([x,y,x+math.cos(a)*l,y+math.sin(a)*l],fill=col+(alpha,),width=width)
    return im

# Grass: soft yellow-green, painterly patches, no fluorescent saturation.
size=1024; n=fbm(size,11); n2=fbm(size,31)
arr=mix((76,136,58),(154,194,88),np.clip(n*0.82+n2*0.28,0,1))
arr=mix(arr,(196,210,112),np.clip((n2-0.55)*0.9,0,0.42))
arr=mix(arr,(58,112,48),np.clip((0.42-n)*0.85,0,0.34))
im=Image.fromarray(arr.astype(np.uint8)); im=strokes(im,22000,[(58,112,48),(91,154,62),(126,184,76),(170,202,96)],(5,14),2,True)
im=im.filter(ImageFilter.GaussianBlur(0.45)); save(np.array(im),'grass-soft-1024.jpg')

# Dirt: warm horizontal strata.
size=512; n=fbm(size,41); y=np.linspace(0,1,size)[:,None]
bands=0.5+0.5*np.sin((y*7.0+n*1.15)*math.pi*2)
arr=mix((122,72,39),(190,116,58),np.clip(0.40+bands*0.18+n*0.42,0,1))
arr=mix(arr,(92,55,34),np.clip((0.38-bands)*0.8,0,0.35))
im=Image.fromarray(arr.astype(np.uint8)); im=strokes(im,2600,[(92,55,34),(205,138,76),(154,91,48)],(8,28),2,False)
d=ImageDraw.Draw(im,'RGBA')
for _ in range(90):
    x=random.randrange(size); yy=random.randrange(size); r=random.uniform(2,7)
    d.ellipse([x-r,yy-r*0.55,x+r,yy+r*0.55],fill=random.choice([(104,91,76),(177,145,105),(84,58,40)])+(random.randrange(55,120),))
save(np.array(im.filter(ImageFilter.GaussianBlur(0.35))),'dirt-strata-512.jpg')

# Rock: warm grey faceted cells with strata tint.
size=512; pts=rng.random((95,2))*size; shades=rng.random(95)
yy,xx=np.mgrid[0:size,0:size]; nearest=np.empty((size,size)); edge=np.empty((size,size))
for yy0 in range(0,size,64):
    coords=np.stack([xx[yy0:yy0+64].ravel(),yy[yy0:yy0+64].ravel()],axis=1)
    dist=np.linalg.norm(coords[:,None,:]-pts[None,:,:],axis=2)
    idx=np.argmin(dist,axis=1); sd=np.partition(dist,1,axis=1)
    nearest[yy0:yy0+64]=shades[idx].reshape(-1,size); edge[yy0:yy0+64]=(sd[:,1]-sd[:,0]).reshape(-1,size)
n=fbm(size,61); strata=0.5+0.5*np.sin((np.linspace(0,1,size)[:,None]*6+n*0.4)*math.pi*2)
arr=mix((91,79,68),(158,141,119),np.clip(nearest*0.62+n*0.28+strata*0.16,0,1))
arr=mix(arr,(62,54,47),np.clip((7-edge)/7,0,1)*0.55)
im=Image.fromarray(arr.astype(np.uint8)); im=strokes(im,1200,[(70,61,52),(176,158,132),(116,99,82)],(5,18),1,False)
save(np.array(im.filter(ImageFilter.GaussianBlur(0.3))),'rock-strata-512.jpg')

# Pillar stone: pale warm grey irregular facets, cracks and speckles; no brick rows, no green.
size=512; pts=rng.random((220,2))*size; shades=rng.random(220)
yy,xx=np.mgrid[0:size,0:size]; nearest=np.empty((size,size)); edge=np.empty((size,size))
for yy0 in range(0,size,64):
    coords=np.stack([xx[yy0:yy0+64].ravel(),yy[yy0:yy0+64].ravel()],axis=1)
    dist=np.linalg.norm(coords[:,None,:]-pts[None,:,:],axis=2)
    idx=np.argmin(dist,axis=1); sd=np.partition(dist,1,axis=1)
    nearest[yy0:yy0+64]=shades[idx].reshape(-1,size); edge[yy0:yy0+64]=(sd[:,1]-sd[:,0]).reshape(-1,size)
n=fbm(size,71); arr=mix((116,108,96),(188,176,155),np.clip(nearest*0.58+n*0.42,0,1))
arr=mix(arr,(76,69,59),np.clip((5-edge)/5,0,1)*0.18)
im=Image.fromarray(arr.astype(np.uint8)); d=ImageDraw.Draw(im,'RGBA')
for _ in range(5200):
    x=random.randrange(size); yy=random.randrange(size); r=random.uniform(0.7,2.4)
    d.ellipse([x-r,yy-r,x+r,yy+r],fill=random.choice([(92,84,73),(205,193,170),(142,130,112)])+(random.randrange(35,95),))
for _ in range(58):
    x=random.randrange(size); yy=random.randrange(size); pts2=[(x,yy)]
    for i in range(random.randrange(3,7)): x+=random.uniform(-16,16); yy+=random.uniform(8,26); pts2.append((x,yy))
    d.line(pts2,fill=(76,68,58,105),width=1)
save(np.array(im.filter(ImageFilter.GaussianBlur(0.6))),'pillar-stone-512.jpg')

# Moss: deep-to-yellow green cushion.
size=512; n=fbm(size,83); n2=fbm(size,97)
arr=mix((58,108,48),(138,184,82),np.clip(n*0.85+n2*0.25,0,1))
arr=mix(arr,(178,198,102),np.clip((n2-0.68)*0.7,0,0.28))
im=Image.fromarray(arr.astype(np.uint8)); im=strokes(im,9000,[(48,91,42),(83,139,58),(132,184,82),(176,202,104)],(4,11),2,True)
save(np.array(im.filter(ImageFilter.GaussianBlur(0.45))),'moss-soft-512.jpg')
