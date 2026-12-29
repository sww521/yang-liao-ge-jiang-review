#!/usr/bin/env python3
# Compose labelled JPG evidence from PNG renders. Chinese labels via PIL,
# Noto Sans CJK SC (ttc index=2). Left=v20 right=v21 for comparisons.
import os, glob
from PIL import Image, ImageDraw, ImageFont
OUT='/home/hatch/workspace/yang-hero-refine-002/out'
STAGE='/home/hatch/workspace/yang-hero-refine-002/stage'
os.makedirs(STAGE,exist_ok=True)
FONT='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
def font(sz): return ImageFont.truetype(FONT,sz,index=2)
def label(img,text):
    img=img.convert('RGB'); d=ImageDraw.Draw(img); f=font(max(20,img.width//34))
    tw=d.textlength(text,font=f); pad=10
    d.rectangle([8,8,8+tw+pad*2,8+f.size+pad*2],fill=(30,30,34))
    d.text((8+pad,8+pad-2),text,font=f,fill=(255,255,255)); return img
def save(img,name): img.save(os.path.join(STAGE,name),quality=88); print('jpg',name,img.size)
LABELS={'front':'正面','oblique':'右斜侧','oblique-left':'左斜侧','side':'右侧面','side-left':'左侧面',
'back':'背面','gameview':'斜俯视游戏镜头(机位估算未冻结)','headtop':'头顶特写','forehead-cheek':'额头脸颊交界',
'backhead':'后脑勺','neck':'脖颈','chest':'胸口','back-detail':'背部','belly':'腹部',
'legroot-front':'前腿根','legroot-back':'后腿根','hooves':'四蹄','bell-front':'铜铃正面',
'bell-oblique':'铜铃右斜侧','bell-oblique-left':'铜铃左斜侧','bell-bottom':'铜铃底部',
'connection':'铜铃连接近景','bottom':'底部','clay-connection':'黏土诊断连接','clay-bottom':'黏土诊断底部',
'trot-f1':'小跑关键帧1','trot-f7':'小跑关键帧7','trot-f13':'小跑关键帧13','trot-f19':'小跑关键帧19',
'head-turn':'头部转动姿态','body-turn':'身体转向姿态'}
for png in sorted(glob.glob(os.path.join(OUT,'v21-bell*.png'))+glob.glob(os.path.join(OUT,'var*.png'))):
    base=os.path.basename(png)[:-4]
    view=base.split('-',2)[-1] if base.startswith('v21') else base.split('-',1)[-1]
    ver='v21' if base.startswith('v21') else '变体'+base[3]
    txt=f"{ver} {LABELS.get(view,view)}"
    if 'bell' in base: txt+=f" 铃{base.split('bell')[1][:2]}%"
    save(label(Image.open(png),txt),base+'.jpg')
# v20 vs v21 comparisons (same camera/light/exposure/samples)
for view in ('front','oblique','side','back','headtop','chest','belly','legroot-front'):
    a=os.path.join(OUT,f'v20-bell65-{view}.png'); b=os.path.join(OUT,f'v21-bell65-{view}.png')
    if not (os.path.exists(a) and os.path.exists(b)): print('skip compare',view); continue
    ia,ib=Image.open(a).convert('RGB'),Image.open(b).convert('RGB')
    h=min(ia.height,ib.height); ia=ia.resize((int(ia.width*h/ia.height),h)); ib=ib.resize((int(ib.width*h/ib.height),h))
    comp=Image.new('RGB',(ia.width+ib.width+8,h),(255,255,255)); comp.paste(ia,(0,0)); comp.paste(ib,(ia.width+8,0))
    save(label(comp,f"左v20 右v21 {LABELS.get(view,view)} 同条件对照"),f'compare-v20-v21-{view}.jpg')
# three tiers same frame
imgs=[]
for pct in (70,65,60):
    p=os.path.join(OUT,f'v21-bell{pct}-front.png')
    if os.path.exists(p): imgs.append((pct,Image.open(p).convert('RGB')))
if len(imgs)==3:
    h=640; imgs=[(p,im.resize((int(im.width*h/im.height),h))) for p,im in imgs]
    comp=Image.new('RGB',(sum(im.width for _,im in imgs)+16,h),(255,255,255)); x=0
    for pct,im in imgs: comp.paste(label(im,f'v21 铃{pct}% 正面'),(x,0)); x+=im.width+8
    save(comp,'compare-v21-bell-70-65-60.jpg')
print('COMPOSE-DONE')
