#!/usr/bin/env python3
"""Procedural textures for A8 visual sample: sky gradient, wood, falls streaks, mist sprite.
All original, generated locally. No external assets."""
import math, random, os
from PIL import Image, ImageDraw, ImageFilter
OUT = os.path.join(os.path.dirname(__file__), "..", "textures")
os.makedirs(OUT, exist_ok=True)
rng = random.Random(20270101)

# sky gradient: deep zenith -> bright horizon (v=1 top in UV; image row0 = top)
W, H = 64, 512
img = Image.new("RGB", (W, H))
top = (52, 128, 218); mid = (96, 172, 242); hor = (205, 235, 252)
for y in range(H):
    t = y / (H - 1)  # 0 top .. 1 bottom(horizon)
    if t < 0.88:
        k = t / 0.88; c = tuple(int(top[i] + (mid[i]-top[i])*k) for i in range(3))
    else:
        k = (t-0.88)/0.12; c = tuple(int(mid[i] + (hor[i]-mid[i])*k) for i in range(3))
    for x in range(W):
        img.putpixel((x, y), c)
img.save(os.path.join(OUT, "sky_gradient.png"))

# wood planks: warm brown, grain streaks, plank seams horizontal
W = H = 512
img = Image.new("RGB", (W, H), (150, 102, 62))
d = ImageDraw.Draw(img)
for plank in range(4):
    y0 = plank * 128
    base = (rng.randint(138, 168), rng.randint(92, 116), rng.randint(52, 72))
    d.rectangle([0, y0, W, y0+128], fill=base)
    for _ in range(90):  # grain
        gy = y0 + rng.randint(4, 124); gx = rng.randint(-40, W)
        ln = rng.randint(60, 260); shade = rng.randint(-26, 22)
        col = tuple(max(0, min(255, base[i]+shade)) for i in range(3))
        d.line([gx, gy, gx+ln, gy+rng.randint(-3, 3)], fill=col, width=rng.randint(1, 3))
    for _ in range(3):  # knots
        kx, ky = rng.randint(30, W-30), y0 + rng.randint(24, 104)
        for r in range(9, 0, -2):
            d.ellipse([kx-r, ky-r*0.6, kx+r, ky+r*0.6], outline=(96, 60, 34))
    d.line([0, y0, W, y0], fill=(84, 54, 30), width=4)
    d.line([0, y0+3, W, y0+3], fill=(196, 146, 96), width=2)
img = img.filter(ImageFilter.GaussianBlur(0.6))
img.save(os.path.join(OUT, "wood_planks.png"))

# waterfall streaks RGBA: turquoise-white vertical strands, alpha variation, tileable vertically-ish
W, H = 256, 512
img = Image.new("RGBA", (W, H), (60, 175, 220, 105))
d = ImageDraw.Draw(img)
for _ in range(240):
    x = rng.randint(0, W-1); w = rng.randint(1, 5)
    y0 = rng.randint(-80, H); ln = rng.randint(90, 420)
    white = rng.random() < 0.42
    col = (245, 252, 255, rng.randint(120, 235)) if white else (70, 175, 220, rng.randint(90, 190))
    d.line([x, y0, x+rng.randint(-4, 4), y0+ln], fill=col, width=w)
    d.line([x, y0-H, x, y0+ln-H], fill=col, width=w)  # wrap for tiling
for _ in range(500):  # foam speckles
    x, y = rng.randint(0, W-1), rng.randint(0, H-1); r = rng.randint(1, 3)
    d.ellipse([x-r, y-r, x+r, y+r], fill=(255, 255, 255, rng.randint(90, 220)))
img = img.filter(ImageFilter.GaussianBlur(0.8))
img.save(os.path.join(OUT, "falls_streaks.png"))

# mist radial sprite
S = 256
img = Image.new("RGBA", (S, S), (255, 255, 255, 0))
px = img.load()
for y in range(S):
    for x in range(S):
        dx, dy = (x-S/2)/(S/2), (y-S/2)/(S/2)
        r = math.sqrt(dx*dx+dy*dy)
        a = max(0.0, 1-r) ** 1.8
        px[x, y] = (248, 252, 255, int(a*150))
img.save(os.path.join(OUT, "mist_sprite.png"))

# sea sparkle subtle noise (multiplied over vertex gradient via baseColor texture)
W = H = 256
img = Image.new("RGB", (W, H), (255, 255, 255))
d = ImageDraw.Draw(img)
for _ in range(900):
    x, y = rng.randint(0, W-1), rng.randint(0, H-1); ln = rng.randint(4, 18)
    v = rng.randint(215, 255)
    d.line([x, y, x+ln, y], fill=(v, v, 255), width=1)
img = img.filter(ImageFilter.GaussianBlur(0.7))
img.save(os.path.join(OUT, "sea_sparkle.png"))
print("textures done", os.listdir(OUT))
