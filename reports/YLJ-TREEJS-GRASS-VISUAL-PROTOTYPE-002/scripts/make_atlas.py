from PIL import Image, ImageDraw
import random, math, os, json
ROOT=os.path.expanduser('~/workspace/yang-treejs-grass-002/stage/reports/YLJ-TREEJS-GRASS-VISUAL-PROTOTYPE-002')
os.makedirs(os.path.join(ROOT,'grass'),exist_ok=True)
W=1024
img=Image.new('RGBA',(W,W),(0,0,0,0))
d=ImageDraw.Draw(img,'RGBA')
rng=random.Random(20270102)
# zones: name -> (x,y,w,h) in atlas pixels, origin top-left
zones={
 'grass_short':(0,0,256,256),'grass_medium':(256,0,256,256),'grass_long':(512,0,256,256),'flowers':(768,0,256,256),
 'leaves':(0,256,256,256),'combo_a':(256,256,256,256),'combo_b':(512,256,256,256),'ground_patch':(768,256,256,256),
 'grass_short2':(0,512,256,256),'grass_medium2':(256,512,256,256),'clover':(512,512,256,256),'fern':(768,512,256,256),
}
def lerp(a,b,t): return tuple(int(a[i]+(b[i]-a[i])*t) for i in range(3))
def blade(cx,base_y,h,w,lean,c_dark,c_light):
    # tapered curved blade as stacked segments with gradient
    steps=10; pts_l=[]; pts_r=[]
    for i in range(steps+1):
        t=i/steps
        x=cx+lean*t*t; y=base_y-h*t
        ww=w*(1-t*0.92)/2
        pts_l.append((x-ww,y)); pts_r.append((x+ww,y))
    for i in range(steps):
        t=i/steps; c=lerp(c_dark,c_light,t)
        d.polygon([pts_l[i],pts_r[i],pts_r[i+1],pts_l[i+1]],fill=c+(255,))
    # highlight stroke
    d.line([(cx,base_y),(cx+lean*0.7,base_y-h*0.75)],fill=lerp(c_light,(255,255,220),0.35)+(160,),width=2)
def grass_clump(zone,n,hmin,hmax,seed):
    r=random.Random(seed); x,y,w,h=zone
    for i in range(n):
        cx=x+w*0.5+r.gauss(0,w*0.20); cx=max(x+14,min(x+w-14,cx))
        hh=r.uniform(hmin,hmax); lean=r.uniform(-46,46)
        hue=r.random()
        c_dark=lerp((38,92,38),(52,110,44),hue); c_light=lerp((126,196,84),(168,220,110),hue)
        blade(cx,y+h-6,hh,r.uniform(9,15),lean,c_dark,c_light)
def flower(cx,cy,r,petal,center):
    for k in range(6):
        a=k*math.pi/3+rng.uniform(-0.1,0.1)
        px,py=cx+math.cos(a)*r,cy+math.sin(a)*r
        d.ellipse([px-r*0.62,py-r*0.62,px+r*0.62,py+r*0.62],fill=petal+(255,))
    d.ellipse([cx-r*0.42,cy-r*0.42,cx+r*0.42,cy+r*0.42],fill=center+(255,))
def stem_flower(zone,cx,h,petal):
    x,y,w,hh=zone; base=y+hh-6
    d.line([(cx,base),(cx+8,base-h)],fill=(52,116,52,255),width=5)
    blade(cx-4,base,h*0.55,10,-26,(40,96,40),(140,205,92))
    blade(cx+4,base,h*0.45,10,28,(40,96,40),(140,205,92))
    flower(cx+8,base-h,20,petal,(250,204,84))
grass_clump(zones['grass_short'],42,80,135,1)
grass_clump(zones['grass_medium'],38,135,205,2)
grass_clump(zones['grass_long'],30,195,245,3)
grass_clump(zones['grass_short2'],46,70,125,4)
grass_clump(zones['grass_medium2'],36,125,195,5)
# flowers zone: white/yellow/pale pink, no signal red
for i,(cx,petal) in enumerate([(830,(255,252,240)),(896,(255,226,120)),(962,(250,196,214))]):
    stem_flower(zones['flowers'],cx-768+768,150+i*18,petal) if False else None
x,y,w,h=zones['flowers']
stem_flower(zones['flowers'],x+55,150,(255,252,240)); stem_flower(zones['flowers'],x+128,185,(255,226,120)); stem_flower(zones['flowers'],x+200,160,(250,196,214))
# leaves sprig: curved leaf polygons
x,y,w,h=zones['leaves']
d.line([(x+128,y+h-8),(x+124,y+36)],fill=(70,110,52,255),width=6)
for i in range(7):
    t=i/6; cy=y+h-44-t*168; s=64-30*t
    for sgn in (-1,1):
        tip=(x+128+sgn*s,cy-30); base=(x+128,cy+6)
        pts=[]
        for k in range(9):
            u=k/8; px=base[0]+(tip[0]-base[0])*u; py=base[1]+(tip[1]-base[1])*u-14*math.sin(u*math.pi)
            pts.append((px,py))
        for k in range(8,-1,-1):
            u=k/8; px=base[0]+(tip[0]-base[0])*u; py=base[1]+(tip[1]-base[1])*u+10*math.sin(u*math.pi)
            pts.append((px,py))
        d.polygon(pts,fill=lerp((62,128,58),(146,210,100),t)+(255,))
        d.line([base,tip],fill=(52,110,50,200),width=3)
# combos
grass_clump(zones['combo_a'],34,110,200,6)
x,y,w,h=zones['combo_a']; stem_flower(zones['combo_a'],x+70,150,(255,252,240)); stem_flower(zones['combo_a'],x+185,175,(255,226,120))
grass_clump(zones['combo_b'],30,140,230,7)
x,y,w,h=zones['combo_b']; stem_flower(zones['combo_b'],x+128,190,(250,196,214))
# clover
grass_clump(zones['clover'],24,60,110,8)
x,y,w,h=zones['clover']
for cx,cy in [(x+70,y+150),(x+150,y+110),(x+195,y+175)]:
    for k in range(3):
        a=k*2.1; d.ellipse([cx+math.cos(a)*17-17,cy+math.sin(a)*17-17,cx+math.cos(a)*17+17,cy+math.sin(a)*17+17],fill=(92,176,84,255))
# fern: arcing fronds with leaflets
x,y,w,h=zones['fern']
for lean in (-86,-44,0,44,86):
    prev=None
    for i in range(13):
        t=i/12; cx=x+128+lean*t*t; cy=y+h-8-218*t+34*t*t
        if prev: d.line([prev,(cx,cy)],fill=(52,112,54,255),width=5)
        prev=(cx,cy)
        s=40*(1-t*0.72)
        for sgn in (-1,1):
            d.line([(cx,cy),(cx+sgn*s,cy+13)],fill=lerp((48,110,54),(138,204,98),t)+(255,),width=6)
# ground patch: hand-painted gradient + speckles (opaque)
x,y,w,h=zones['ground_patch']
for j in range(h):
    t=j/h; c=lerp((96,168,72),(66,138,58),t); d.line([(x,y+j),(x+w,y+j)],fill=c+(255,))
r=random.Random(9)
for i in range(900):
    px,py=x+r.random()*w,y+r.random()*h; c=lerp((70,140,60),(160,220,110),r.random())
    d.line([(px,py),(px+r.uniform(-3,3),py-r.uniform(3,9))],fill=c+(200,),width=2)
img.save(os.path.join(ROOT,'grass','grass-atlas.png'))
# UV zone map (glTF UV origin top-left in image, v down; Blender/Cocos flip handled in mesh UVs as 1-v)
uv={k:{'px':v,'u0':v[0]/W,'v0':v[1]/W,'u1':(v[0]+v[2])/W,'v1':(v[1]+v[3])/W} for k,v in zones.items()}
json.dump(uv,open(os.path.join(ROOT,'grass','grass-atlas-zones.json'),'w'),indent=2)
# annotated UV sheet
sheet=img.copy(); sd=ImageDraw.Draw(sheet)
for k,(x,y,w,h) in zones.items():
    sd.rectangle([x+2,y+2,x+w-3,y+h-3],outline=(255,255,255,255),width=3)
    sd.rectangle([x+2,y+2,x+2+len(k)*9+8,y+24],fill=(30,60,30,220))
    sd.text((x+7,y+7),k,fill=(255,255,255,255))
# checker behind transparent for viewing
bg=Image.new('RGBA',(W,W),(190,220,240,255)); bg.alpha_composite(sheet); bg.convert('RGB').save(os.path.join(ROOT,'images','grass-atlas-uv-zones.png'))
bg2=Image.new('RGBA',(W,W),(190,220,240,255)); bg2.alpha_composite(img); bg2.convert('RGB').save(os.path.join(ROOT,'images','grass-atlas.png'))
print('atlas done', img.size)
