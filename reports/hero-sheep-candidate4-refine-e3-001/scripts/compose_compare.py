from PIL import Image, ImageDraw, ImageFont
import os
FONT='/usr/share/fonts/truetype/noto/NotoSansCJK-Regular.ttc'
def font(sz):
    try: return ImageFont.truetype(FONT, sz, index=2)
    except Exception: return ImageFont.load_default()
def pair(before, after, out, label):
    a=Image.open(before); b=Image.open(after)
    h=min(a.height,b.height); a=a.resize((int(a.width*h/a.height),h)); b=b.resize((int(b.width*h/b.height),h))
    canvas=Image.new('RGB',(a.width+b.width+12,h+44),(240,240,240))
    canvas.paste(a,(0,44)); canvas.paste(b,(a.width+12,44))
    d=ImageDraw.Draw(canvas); f=font(26)
    d.text((10,8),f'{label} 修改前',fill=(30,30,30),font=f)
    d.text((a.width+22,8),f'{label} 修改后',fill=(30,30,30),font=f)
    canvas.save(out,quality=90); print(out)
os.makedirs('visual/comparison',exist_ok=True)
pair('visual/before/orig-front.jpg','visual/after/final-front.jpg','visual/comparison/compare-front.jpg','正面')
pair('visual/before/orig-oblique.jpg','visual/after/final-oblique.jpg','visual/comparison/compare-oblique.jpg','四分之三')
pair('visual/before/orig-headtop.jpg','visual/after/final-headtop.jpg','visual/comparison/compare-headtop.jpg','头顶毛绒')
pair('visual/before/orig-eyes.jpg','visual/after/final-eyes.jpg','visual/comparison/compare-eyes.jpg','眼睛')
pair('visual/before/orig-bell-bottom.jpg','visual/after/final-bell-bottom.jpg','visual/comparison/compare-bell.jpg','金铃铛底部')
