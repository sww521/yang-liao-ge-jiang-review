import json, math, os, sys, types
# stub bpy/mathutils so build_scene height functions import without Blender
sys.modules['bpy']=types.ModuleType('bpy')
mu=types.ModuleType('mathutils'); mu.Vector=object; sys.modules['mathutils']=mu
sys.path.insert(0, os.path.expanduser("~/workspace/yang-scene-rebuild-a8-001/src"))
import importlib.util
spec=importlib.util.spec_from_file_location("bs", os.path.expanduser("~/workspace/yang-scene-rebuild-a8-001/src/build_scene.py"))
bs=importlib.util.module_from_spec(spec); spec.loader.exec_module(bs)
from PIL import Image, ImageDraw, ImageFont
ROOT=os.path.expanduser("~/workspace/yang-scene-rebuild-a8-001")
OUT=os.path.join(ROOT,"images"); os.makedirs(OUT,exist_ok=True)
FONT="/usr/share/fonts/truetype/wqy/wqy-microhei.ttc"
def font(sz):
    for p in [FONT,"/home/hatch/LXGWWenKai-Regular.ttf"]:
        if os.path.exists(p):
            try: return ImageFont.truetype(p,sz,index=0)
            except Exception: pass
    return ImageFont.load_default()
W,H=1280,860
def xy(x,y): return ((x+60)/120*W, H-(y+42)/84*H)
# height map base
im=Image.new("RGB",(W,H),(70,150,205)); d=ImageDraw.Draw(im)
for j in range(0,H,4):
    for i in range(0,W,4):
        x=i/W*120-60; y=(H-j)/H*84-42; h=bs.ground_h(x,y)
        if h<0: continue
        t=min(1,max(0,h/12))
        col=(int(70+120*t),int(165-35*t),int(70+40*t)) if h>1 else (215,200,160)
        d.rectangle([i,j,i+4,j+4],fill=col)
base=im.copy()
zones=bs.DATA["zones"]; route=bs.ROUTE
def draw_route(img,title,labels=True):
    d=ImageDraw.Draw(img)
    pts=[xy(x,y) for x,y,z in route]
    d.line(pts,fill=(255,240,200),width=11,joint="curve")
    d.line(pts,fill=(190,90,40),width=5,joint="curve")
    for z in zones:
        x,y,_=z["pos"]; px,py=xy(x,y)
        d.ellipse([px-13,py-13,px+13,py+13],fill=(255,255,255),outline=(180,40,40),width=4)
        d.text((px-7,py-11),str(z["stage"]),fill=(180,40,40),font=font(20))
        if labels:
            d.rectangle([px+16,py-14,px+16+len(z["name"])*21+8,py+14],fill=(255,255,255))
            d.text((px+20,py-12),z["name"],fill=(30,50,40),font=font(20))
    d.rectangle([18,14,18+len(title)*26+16,58],fill=(255,255,255))
    d.text((26,20),title,fill=(20,40,60),font=font(26))
    return img
draw_route(base.copy(),"路线叠加图（候选，未冻结）").save(f"{OUT}/15_route_overlay.png")
img=base.copy(); d=ImageDraw.Draw(img)
regions=[("区域一 草原与木箱",-38,-13,(255,180,80)),("区域二 弹簧桥与水闸",-11,13,(120,200,255)),
         ("区域三 鹅领地与救援通道",24,12,(160,255,170)),("区域四 救援与返程",12,-20,(255,170,200))]
for name,x,y,col in regions:
    px,py=xy(x,y); d.ellipse([px-120,py-70,px+120,py+70],outline=col,width=6)
    d.rectangle([px-110,py-92,px+110,py-62],fill=(255,255,255))
    d.text((px-102,py-90),name,fill=(30,50,40),font=font(21))
draw_route(img,"区域标注图 四区域七阶段").save(f"{OUT}/16_zone_map.png")
# water map
img=base.copy(); d=ImageDraw.Draw(img)
waters=[("上游湖",-2,27),("水闸",-2,21),("瀑布",-2,14),("水潭",0,3),("湿地",18,8),("出海口",42,-14)]
pts=[xy(x,y) for _,x,y in waters]
d.line(pts,fill=(40,140,230),width=9,joint="curve")
for name,x,y in waters:
    px,py=xy(x,y); d.ellipse([px-11,py-11,px+11,py+11],fill=(40,140,230),outline=(255,255,255),width=3)
    d.rectangle([px+14,py-13,px+14+len(name)*21+8,py+13],fill=(255,255,255))
    d.text((px+18,py-11),name,fill=(20,60,110),font=font(20))
d.rectangle([18,14,520,58],fill=(255,255,255))
d.text((26,20),"水系关系图（因果未冻结）",fill=(20,40,60),font=font(26))
img.save(f"{OUT}/17_water_map.png")
# profile along route
im=Image.new("RGB",(1280,620),(245,250,255)); d=ImageDraw.Draw(im)
dists=[0]
for i in range(1,len(route)):
    dists.append(dists[-1]+math.hypot(route[i][0]-route[i-1][0],route[i][1]-route[i-1][1]))
total=dists[-1]
def px(dist): return 70+dist/total*1140
def py(z): return 520-z/13*430
pts=[]
for i in range(len(route)-1):
    for k in range(24):
        t=k/24; x=route[i][0]+(route[i+1][0]-route[i][0])*t; y=route[i][1]+(route[i+1][1]-route[i][1])*t
        dist=dists[i]+(dists[i+1]-dists[i])*t
        z=bs.ground_h(x,y)
        if i==4: z=route[i][2]+(route[i+1][2]-route[i][2])*t-math.sin(t*math.pi)*0.85
        pts.append((px(dist),py(z)))
d.polygon(pts+[(px(total),540),(70,540)],fill=(150,205,140))
d.line(pts,fill=(60,120,60),width=4)
for z in zones:
    # nearest route dist
    best=min(range(len(route)),key=lambda i:math.hypot(route[i][0]-z["pos"][0],route[i][1]-z["pos"][1]))
    X,Y=px(dists[best]),py(z["pos"][2])
    d.ellipse([X-8,Y-8,X+8,Y+8],fill=(200,50,50))
    d.text((X-30,Y-38),z["name"][:4],fill=(40,40,40),font=font(19))
d.text((30,24),f"地形剖面 沿路线约{total:.0f}米（候选）",fill=(20,40,60),font=font(27))
d.text((70,555),"起点",fill=(40,40,40),font=font(20)); d.text((1150,555),"回起点",fill=(40,40,40),font=font(20))
im.save(f"{OUT}/18_profile.png")
print("diagrams ok route_len",round(total,1))
