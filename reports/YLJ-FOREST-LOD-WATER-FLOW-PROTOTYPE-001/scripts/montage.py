from PIL import Image,ImageDraw,ImageFont
import os
WORK=os.path.expanduser("~/workspace/yang-forest-lod-water-flow-001/work")
IMG=os.path.join(WORK,"images")
def font(sz):
    for p in ["/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf","/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"]:
        if os.path.exists(p): return ImageFont.truetype(p,sz)
    return ImageFont.load_default()
def sheet(items,out,cols=2,w=640):
    rows=(len(items)+cols-1)//cols; h=int(w*9/16); label=34
    canvas=Image.new("RGB",(cols*w,rows*(h+label)),(245,248,250))
    d=ImageDraw.Draw(canvas)
    for i,(fn,lab) in enumerate(items):
        im=Image.open(os.path.join(IMG,fn)).convert("RGB"); im.thumbnail((w,h))
        x=(i%cols)*w; y=(i//cols)*(h+label)
        canvas.paste(im,(x,y+label)); d.text((x+10,y+7),lab,fill=(30,50,60),font=font(20))
    canvas.save(os.path.join(IMG,out)); print(out,canvas.size)
sheet([("falls-baseline.png","Waterfall baseline (curtain only)"),("falls-stripes8.png","8 stripes"),
       ("falls-stripes12.png","12 stripes"),("falls-stripes16.png","16 stripes")],"sheet-waterfall-stripes.png")
sheet([("creek-plain.png","Creek plain UV scroll"),("creek-flow.png","Creek FlowMap"),
       ("creek-flow-foam.png","FlowMap + noise + foam"),("creek-close.png","FlowMap+foam close (stones)")],"sheet-creek-modes.png")
sheet([("lod-switch-0-lod3.png","34m LOD3 impostor"),("lod-switch-1-lod2.png","27m LOD2"),
       ("lod-switch-2-lod1.png","20m LOD1"),("lod-switch-3-lod0.png","13m LOD0")],"sheet-lod-switch.png")
sheet([("lod-oak-row.png","Oak LOD0 LOD1 LOD2 LOD3"),("lod-spruce-row.png","Spruce LOD0 LOD1 LOD2 LOD3"),
       ("forest-wide.png","Forest wide (LOD by distance)"),("forest-near.png","Forest near")],"sheet-forest-lod.png")
