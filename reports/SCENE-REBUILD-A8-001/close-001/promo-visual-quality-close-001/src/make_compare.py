#!/usr/bin/env python3
"""Side-by-side before/after boards at identical cameras. No retouching of source pixels."""
from PIL import Image, ImageDraw
import os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
views=["01_overview_top","02_overview_tilt","03_game_panorama","04_start_to_crates",
"05_crates_to_bridge","06_bridge_to_sluice","07_sluice_to_goose","08_goose_to_plaza",
"09_plaza_to_return","10_return_to_start","11_waterfall_close","12_plaza_close",
"13_bridge_close","14_goose_wetland_close"]
os.makedirs(os.path.join(ROOT,"images/compare"),exist_ok=True)
for v in views:
    b=os.path.join(ROOT,"images/before",v+".png"); a=os.path.join(ROOT,"images/after",v+".png")
    if not (os.path.exists(b) and os.path.exists(a)): print("SKIP",v); continue
    bi,ai=Image.open(b).convert("RGB"),Image.open(a).convert("RGB")
    w,h=bi.size; ai=ai.resize((w,h))
    board=Image.new("RGB",(w,h*2+36),(24,24,24))
    board.paste(bi,(0,36)); board.paste(ai,(0,36+h))
    d=ImageDraw.Draw(board); d.text((10,8),f"{v}  BEFORE (top) / AFTER (bottom) - same camera",fill=(255,255,255))
    board.save(os.path.join(ROOT,"images/compare",v+"_compare.jpg"),quality=88)
    print("OK",v)
