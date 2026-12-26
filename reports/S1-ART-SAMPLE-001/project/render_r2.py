#!/usr/bin/env python3
"""S1 R2: grass/flower/wood/rope/stump/dapple/water/region thumbnails."""
import math, random, json, pathlib
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
import render_sample as R

OUT = R.ROOT.parent / "renders-r2"; OUT.mkdir(exist_ok=True)
random.seed(7)

def tri(p1,p2,p3,col): return [(np.array([[p1,p2,p3]],float), np.array(col,float))]

def grass_flowers(pal):
    T=[]; greens=[pal['grass'],pal['grass2'],'#5DA653','#A8D97E']
    for _ in range(260):
        a=random.uniform(0,2*math.pi); r=random.uniform(1.2,6.8)
        x,z=r*math.cos(a),r*math.sin(a)*0.75+0.3
        if abs(x)<1.3 and abs(z-0.6)<1.3: continue
        h=random.uniform(0.18,0.42); w=0.05
        col=R.hexcol(random.choice(greens))
        for k in range(3):
            dx=random.uniform(-0.09,0.09); dz=random.uniform(-0.09,0.09)
            T+=tri([x+dx-w,0,z+dz],[x+dx+w,0,z+dz],
                   [x+dx+random.uniform(-0.08,0.08),h,z+dz],col)
    for _ in range(46):
        a=random.uniform(0,2*math.pi); r=random.uniform(1.8,6.2)
        x,z=r*math.cos(a),r*math.sin(a)*0.75+0.3
        if abs(x)<1.5 and abs(z-0.6)<1.5: continue
        col=R.hexcol(random.choice(['#FFD94D','#FF9FB2','#FFFFFF','#C9A7EB']))
        T+=R.disc(x,random.uniform(0.16,0.3),z,0.07,col,seg=8)
    return T

def wood_detail(pal):
    T=[]; cx,cy,cz,s=2.45,0.55,0.9,1.1
    # grain stripes front face
    for i in range(5):
        y=cy-s/2+0.14+i*0.2
        T+=R.box(cx,y,cz+s/2+0.012,s-0.18,0.035,0.02,R.hexcol(pal['wood_dark']))
    # rope cross + knot
    T+=R.box(cx,cy,cz+s/2+0.03,0.09,s,0.05,R.hexcol('#D9C29A'))
    T+=R.box(cx,cy,cz+s/2+0.03,s,0.09,0.05,R.hexcol('#D9C29A'))
    T+=R.disc(cx,cy,cz+s/2+0.07,0.11,R.hexcol('#B89B6E'),seg=10)
    # stump with rings left-front
    sx,sz=-3.6,2.3
    T+=R.cone(sx,0,sz,0.42,0.5,R.hexcol(pal['wood_dark']),seg=18)
    for rr,col in [(0.4,'#E3BC8A'),(0.3,'#C08A54'),(0.2,'#E3BC8A'),(0.1,'#8A5A34')]:
        T+=R.disc(sx,0.51,sz,rr,R.hexcol(col),seg=18)
    return T

def water(pal):
    T=[]
    T+=R.disc(4.3,0.02,2.9,1.5,R.hexcol('#2E8FB8'))
    T+=R.disc(4.1,0.04,2.7,1.0,R.hexcol('#7FD4E8'))
    for i in range(7):
        T+=R.disc(3.6+i*0.22,0.06,2.5+0.12*math.sin(i),0.09,R.hexcol('#F2FBFF'),seg=8)
    return T

def dapple(img):
    ov=Image.new('RGBA',img.size,(0,0,0,0)); dr=ImageDraw.Draw(ov)
    random.seed(11)
    for _ in range(26):
        x,y=random.uniform(80,1200),random.uniform(330,680); r=random.uniform(30,110)
        dr.ellipse([x-r,y-r*0.35,x+r,y+r*0.35],fill=(255,240,190,26))
    return Image.alpha_composite(img.convert('RGBA'),ov).convert('RGB')

def scene_r2(pal,sheep):
    return R.build_scene(pal,sheep)+grass_flowers(pal)+wood_detail(pal)+water(pal)

def region_thumb(pal,sheep,kind):
    T=R.build_scene(pal,sheep)
    if kind=='bridge':
        for i in range(6): T+=R.box(-2.5+i*1.0,0.25,2.6,0.92,0.14,1.3,R.hexcol(pal['wood']))
        T+=R.disc(0,0.02,3.4,3.2,R.hexcol('#2E8FB8'))
    elif kind=='sluice':
        T+=R.box(3.4,1.1,-1.6,0.3,2.2,2.4,R.hexcol('#B8B2A4'))
        T+=R.box(3.0,0.9,-1.6,0.16,1.9,1.7,R.hexcol('#7FD4E8'))
        T+=R.disc(2.6,0.05,-1.6,1.1,R.hexcol('#F2FBFF'))
    elif kind=='goose':
        T+=R.disc(3.2,0.02,1.8,1.9,R.hexcol('#A8C256'))
        T+=R.cone(3.2,0,1.8,0.34,0.8,R.hexcol('#FFFFFF'),seg=14)
        T+=R.box(3.2,0.85,1.8,0.16,0.5,0.16,R.hexcol('#FFFFFF'))
        T+=R.box(3.45,0.95,1.8,0.34,0.1,0.12,R.hexcol('#F29B38'))
    elif kind=='bell':
        T+=R.disc(0,0.02,2.8,2.6,R.hexcol('#D9C29A'))
        T+=R.box(3.6,1.3,-1.4,0.24,2.6,0.24,R.hexcol(pal['wood_dark']))
        T+=R.box(2.9,1.3,-1.4,0.24,2.6,0.24,R.hexcol(pal['wood_dark']))
        T+=R.cone(3.25,1.7,-1.4,0.5,0.9,R.hexcol('#E8B84B'),seg=16)
    elif kind=='grassland':
        T+=grass_flowers(pal)
    return dapple(R.render(pal,T))

def main():
    sheep=R.load_glb(R.ROOT/'assets/fluffy-sheep-v2.glb'); stats={}
    for key,pal in R.PALETTES.items():
        tris=scene_r2(pal,sheep)
        img=dapple(R.render(pal,tris)); img.save(OUT/f"{pal['name']}-full-r2.png")
        close=dapple(R.render(pal,tris,cam_dist=4.6,cam_h=2.6,look_y=0.75,zoom=1.15))
        close.save(OUT/f"{pal['name']}-sheep-closeup-r2.png")
        img.convert('L').convert('RGB').save(OUT/f"{pal['name']}-grayscale-r2.png")
        stats[key]=dict(triangles=sum(len(t[0]) for t in tris))
        print(key,stats[key])
    pal=R.PALETTES['C']
    # detail crop: crate/spring/stump area from C full
    c=Image.open(OUT/'C-balanced-mix-full-r2.png')
    c.crop((180,300,1080,620)).resize((1280,455)).save(OUT/'detail-crate-spring-stump.png')
    c.crop((760,380,1280,720)).resize((1040,680)).save(OUT/'detail-water.png')
    kinds=['grassland','bridge','sluice','goose','bell']
    thumbs=[]
    for k in kinds:
        im=region_thumb(pal,sheep,k); im.save(OUT/f'region-{k}.png')
        im.thumbnail((512,288)); thumbs.append(im)
    sheet=Image.new('RGB',(1024,864),'white')
    for i,im in enumerate(thumbs): sheet.paste(im,((i%2)*512,(i//2)*288))
    sheet.save(OUT/'regions-sheet.png')
    # ABC compare
    small=[]
    for pal2 in R.PALETTES.values():
        im=Image.open(OUT/f"{pal2['name']}-full-r2.png"); im.thumbnail((640,360)); small.append(im)
    comp=Image.new('RGB',(640,1080),'white')
    for i,im in enumerate(small): comp.paste(im,(0,i*360))
    comp.save(OUT/'ABC-compare-r2.png')
    (R.ROOT.parent/'render-stats-r2.json').write_text(json.dumps(stats,indent=1))

if __name__=='__main__': main()
