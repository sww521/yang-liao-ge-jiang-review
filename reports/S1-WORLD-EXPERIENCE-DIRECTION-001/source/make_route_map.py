#!/usr/bin/env python3
"""Exploration route expression map (candidate only, PROPOSED/OPEN). Chinese via PIL, SC font index=2."""
import math, os
from PIL import Image, ImageDraw, ImageFont

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)),
                   'stage/reports/S1-WORLD-EXPERIENCE-DIRECTION-001/images/route_map.png')
FONT = '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
def F(size): return ImageFont.truetype(FONT, size, index=2)  # index=2 = Simplified Chinese
W,H = 1600,1200
img = Image.new('RGB',(W,H),(214,235,248)); d = ImageDraw.Draw(img,'RGBA')
CX,CY,SC = 620,600,13.2   # px per metre; island diameter 74m
def XY(s,r):
    th=-math.pi/2-2*math.pi*s
    return (CX+SC*r*math.cos(th), CY-SC*r*math.sin(th))  # north up
# far preview islets
for s,r,lab in [(0.08,46,'远景预告\n浮岛'),(0.34,48,'远景预告\n洞穴线索'),(0.58,47,'远景预告\n营地线索'),(0.92,45,'远景预告\n浮岛')]:
    x,y=XY(s,r); d.ellipse([x-46,y-26,x+46,y+26],fill=(168,205,170),outline=(120,160,140),width=3)
    d.polygon([(x-30,y+18),(x+30,y+18),(x,y+52)],fill=(150,150,145))
    d.multiline_text((x,y-8),lab,font=F(19),fill=(60,90,80),anchor='mm',align='center')
# island body + ring + lagoon
d.ellipse([CX-37*SC,CY-37*SC,CX+37*SC,CY+37*SC],fill=(140,205,120),outline=(90,150,85),width=5)
d.ellipse([CX-30*SC,CY-30*SC,CX+30*SC,CY+30*SC],fill=(165,220,130))
d.ellipse([CX-15.6*SC,CY-15.6*SC,CX+15.6*SC,CY+15.6*SC],fill=(90,195,215),outline=(240,230,190),width=6)
d.text((CX,CY),'中央湖\n瀑布汇入',font=F(24),fill=(20,90,120),anchor='mm',align='center')
# inner shortcut candidate (dashed, not open)
pts=[XY(0.68+0.30*i/60,17.6) for i in range(61)]
for i in range(0,60,2): d.line([pts[i],pts[i+1]],fill=(240,140,40),width=7)
x,y=XY(0.90,17.6); d.text((x-30,y+40),'内圈捷径候选（未开放）',font=F(22),fill=(200,100,20),anchor='mm',
                           stroke_width=3,stroke_fill=(255,255,255))
# main route ring
pts=[XY(i/240,24.5) for i in range(241)]
d.line(pts,fill=(255,255,255),width=17); d.line(pts,fill=(235,90,70),width=9)
# branch spurs
for s,r1,r2,lab in [(0.05,24.5,29,'探索支线\n花甸'),(0.47,24.5,19,'探索支线\n湖岸'),(0.76,24.5,29.5,'探索支线\n高处眺望')]:
    d.line([XY(s,r1),XY(s,r2)],fill=(120,80,200),width=7)
    x,y=XY(s,r2+2.6); d.multiline_text((x,y),lab,font=F(20),fill=(90,55,160),anchor='mm',align='center',
                                       stroke_width=3,stroke_fill=(255,255,255))
# zones
zones=[(0.0,'① 起点草原','开始探索'),(0.13,'② 木箱区','发现可改变世界'),(0.26,'③ 弹簧木桥','跨越沟谷'),
       (0.40,'④ 水闸瀑布','奇观·机关'),(0.53,'⑤ 大鹅领地','危险与绕行'),(0.65,'⑥ 救援终点','晨钟广场·救小羊羔'),
       (0.83,'⑦ 回程护送','趴背回家')]
for s,name,sub in zones:
    x,y=XY(s,24.5)
    d.ellipse([x-17,y-17,x+17,y+17],fill=(255,255,255),outline=(200,60,45),width=5)
    lx,ly=XY(s,33.5)
    d.multiline_text((lx,ly),name+'\n'+sub,font=F(25),fill=(35,60,45),anchor='mm',align='center',
                     stroke_width=4,stroke_fill=(255,255,255))
# direction arrows on main route
for s in (0.06,0.20,0.33,0.46,0.59,0.74,0.92):
    x,y=XY(s,24.5); th=-math.pi/2-2*math.pi*s
    tx,ty=math.sin(th),math.cos(th)  # travel dir in screen coords (y flipped)
    d.polygon([(x+tx*20,y+ty*20),(x-ty*11-tx*8,y+tx*11-ty*8),(x+ty*11-tx*8,y-tx*11-ty*8)],fill=(255,255,255))
# title / legend / notes
d.text((60,44),'第一关探索路线表达图（候选空间关系）',font=F(40),fill=(25,55,70))
d.text((60,100),'环岛拓扑 PROPOSED · 坐标/捷径条件/水闸因果 OPEN · 不构成正式地图冻结',font=F(24),fill=(160,70,40))
lx,ly=1255,180
d.rounded_rectangle([lx-25,ly-25,1575,1090],radius=18,fill=(255,255,255,235),outline=(150,180,200),width=3)
d.text((lx,ly),'图例',font=F(30),fill=(25,55,70)); ly+=58
items=[((235,90,70),'主线：去程→救援→回程'),((240,140,40),'内圈捷径候选（未开放）'),
       ((120,80,200),'探索支线：好奇但不迷路'),((140,180,160),'远景预告：第一关不可达'),
       ((90,195,215),'中央湖与瀑布水系')]
for col,lab in items:
    d.line([(lx,ly+14),(lx+52,ly+14)],fill=col,width=9)
    d.text((lx+66,ly),lab,font=F(21),fill=(40,60,70)); ly+=52
ly+=14
notes=['线索设计：','· 水流方向指向水闸','· 脚印羽毛提示大鹅领地','· 木箱摆放暗示可推动','· 水位痕迹暗示环境变化','',
       '尺度：环岛直径约74米','主路一圈约154米','羊高约1.15米（参照）','相机参数 OPEN 未冻结']
for n in notes:
    d.text((lx,ly),n,font=F(22),fill=(40,60,70)); ly+=38
# north + scale bar
d.polygon([(118,1010),(100,1062),(136,1062)],fill=(25,55,70))
d.text((118,1072),'北',font=F(26),fill=(25,55,70),anchor='mm')
d.line([(220,1046),(220+10*SC,1046)],fill=(25,55,70),width=6)
d.text((220+5*SC,1072),'10 米',font=F(22),fill=(25,55,70),anchor='mm')
os.makedirs(os.path.dirname(OUT),exist_ok=True)
img.save(OUT); print('saved',OUT,img.size)
