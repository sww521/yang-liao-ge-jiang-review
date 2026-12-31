from PIL import Image, ImageDraw
import random, os
out=os.path.expanduser("~/workspace/yang-scene-rebuild-a8-001/src/textures"); os.makedirs(out,exist_ok=True)
rng=random.Random(20261231)
# crate face: planks + frame + nails
im=Image.new("RGB",(512,512),(166,112,62)); d=ImageDraw.Draw(im)
for i in range(4):
    y=i*128; base=(158+rng.randint(-14,18),104+rng.randint(-10,14),56+rng.randint(-8,10))
    d.rectangle([0,y,512,y+128],fill=base)
    for _ in range(46):
        yy=y+rng.randint(6,122); x=rng.randint(0,380); ln=rng.randint(50,150)
        d.line([x,yy,x+ln,yy+rng.randint(-3,3)],fill=(base[0]-34,base[1]-24,base[2]-14),width=2)
    d.line([0,y,512,y],fill=(92,58,30),width=5)
for r in [(0,0,512,54),(0,458,512,512),(0,0,54,512),(458,0,512,512)]:
    d.rectangle(r,fill=(128,80,42),outline=(82,50,26),width=4)
d.line([54,458,458,54],fill=(128,80,42),width=42)
d.line([54,458,458,54],fill=(82,50,26),width=3)
for x,y in [(27,27),(485,27),(27,485),(485,485),(256,27),(256,485)]:
    d.ellipse([x-9,y-9,x+9,y+9],fill=(70,62,58))
im.save(f"{out}/crate.png")
# wood planks generic
im=Image.new("RGB",(512,256),(150,98,56)); d=ImageDraw.Draw(im)
for i in range(4):
    x=i*128; base=(146+rng.randint(-16,20),96+rng.randint(-12,14),52+rng.randint(-8,10))
    d.rectangle([x,0,x+128,256],fill=base)
    for _ in range(40):
        xx=x+rng.randint(6,122); d.line([xx,rng.randint(0,120),xx+rng.randint(-3,3),rng.randint(140,256)],fill=(base[0]-36,base[1]-24,base[2]-14),width=2)
    d.line([x,0,x,256],fill=(88,56,30),width=4)
im.save(f"{out}/wood.png")
# waterfall streaks RGBA
im=Image.new("RGBA",(256,512),(0,0,0,0)); d=ImageDraw.Draw(im)
for _ in range(340):
    x=rng.randint(4,252); w=rng.randint(2,9); a=rng.randint(120,240)
    col=(190,235,255,a) if rng.random()<0.45 else (85,185,235,a)
    d.line([x,-10,x+rng.randint(-8,8),522],fill=col,width=w)
for _ in range(60):
    x,y=rng.randint(0,256),rng.randint(380,512); r=rng.randint(6,22)
    d.ellipse([x-r,y-r//2,x+r,y+r//2],fill=(245,252,255,rng.randint(90,200)))
im.save(f"{out}/waterfall.png")
print("textures ok")
