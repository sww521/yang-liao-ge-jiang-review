# Route/level diagrams (PIL, SC font index2). Proposal labels explicit.
from PIL import Image,ImageDraw,ImageFont
import math,os
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'stage/reports/S1-WORLD-EXPERIENCE-DIRECTION-001-CLOSE-001/level')
os.makedirs(OUT,exist_ok=True)
F='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
def font(n): return ImageFont.truetype(F,n,index=2)
W,H=1600,1200; CX,CY,R=800,600,430
Z=[('起点草原',0.0,(90,180,90)),('木箱区',0.20,(200,140,70)),('弹簧木桥',0.30,(170,120,80)),('水闸瀑布',0.42,(70,150,200)),('大鹅领地',0.58,(240,220,120)),('救援·晨钟广场',0.70,(230,120,90))]
def pt(s,r=R): a=-math.pi/2-2*math.pi*s; return (CX+r*math.cos(a),CY+r*math.sin(a))
def base(title):
    im=Image.new('RGB',(W,H),(235,246,250)); d=ImageDraw.Draw(im)
    d.ellipse([CX-R-70,CY-R-70,CX+R+70,CY+R+70],fill=(150,205,130),outline=(90,150,90),width=4)
    d.ellipse([CX-250,CY-250,CX+250,CY+250],fill=(120,200,225),outline=(80,160,200),width=3)
    d.text((CX,CY), '中央湖泊',font=font(34),fill=(30,90,130),anchor='mm')
    d.text((60,40),title,font=font(44),fill=(30,60,40))
    d.text((60,H-70),'样板提案/待确认：拓扑、捷径、水闸因果未冻结',font=font(30),fill=(160,60,40))
    return im,d
def zones(d):
    for name,s,c in Z:
        x,y=pt(s); d.ellipse([x-26,y-26,x+26,y+26],fill=c,outline=(255,255,255),width=4)
        d.text((x,y-48),name,font=font(32),fill=(30,50,30),anchor='mm',stroke_width=3,stroke_fill=(255,255,255))
def arc(d,s0,s1,color,width=10):
    pts=[pt(s0+(s1-s0)*i/60) for i in range(61)]
    d.line(pts,fill=color,width=width)
    x,y=pts[-1]; x0,y0=pts[-4]; a=math.atan2(y-y0,x-x0)
    d.polygon([(x,y),(x-28*math.cos(a-0.45),y-28*math.sin(a-0.45)),(x-28*math.cos(a+0.45),y-28*math.sin(a+0.45))],fill=color)
# 1 overall
im,d=base('第一关整体路线图'); arc(d,0.0,0.70,(230,90,60)); arc(d,0.70,1.0,(70,130,220)); zones(d)
d.text((60,110),'橙=去程开路救援  蓝=回程护送',font=font(32),fill=(60,60,60)); im.save(f'{OUT}/route_overall.png')
im,d=base('去程路线标注'); arc(d,0.0,0.70,(230,90,60),14); zones(d)
for t,s in [('出发方向',0.05),('障碍突破',0.20),('机关改变环境',0.42),('终点挑战',0.58),('救援',0.70)]:
    x,y=pt(s,R+95); d.text((x,y),t,font=font(30),fill=(180,60,30),anchor='mm')
im.save(f'{OUT}/route_outbound.png')
im,d=base('回程路线标注'); arc(d,0.70,1.0,(70,130,220),14); zones(d)
for t,s in [('小羊羔趴背',0.74),('护送',0.86),('回到起点',0.99)]:
    x,y=pt(s,R+95); d.text((x,y),t,font=font(30),fill=(40,90,180),anchor='mm')
im.save(f'{OUT}/route_return.png')
im,d=base('四区域空间关系'); zones(d)
for a,b in [(0,0.2),(0.2,0.42),(0.42,0.58),(0.58,0.70)]:
    arc(d,a,b,(120,120,120),6)
d.text((60,110),'起点→木箱→水闸瀑布→大鹅→救援（环路顺序为样板提案）',font=font(32),fill=(60,60,60)); im.save(f'{OUT}/zones_relation.png')
print('maps done',os.listdir(OUT))
