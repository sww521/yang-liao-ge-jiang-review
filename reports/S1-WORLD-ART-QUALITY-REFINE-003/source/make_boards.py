#!/usr/bin/env python3
"""REFINE-003 comparison boards: promo vs refine, CLOSE-002 vs REFINE-003 same camera."""
import os, sys
from PIL import Image, ImageDraw
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FINAL=os.path.join(ROOT,'work/final'); PROMO=os.path.join(ROOT,'work/promo_frames')
BEFORE=os.path.expanduser('~/workspace/yang-s1-world-art-close-002/stage/reports/S1-WORLD-ART-QUALITY-CLOSE-002/images')
OUT=sys.argv[1] if len(sys.argv)>1 else os.path.join(ROOT,'work/boards'); os.makedirs(OUT,exist_ok=True)
def board(name,rows):
    w,h=560,315; sheet=Image.new('RGB',(2*w,len(rows)*(h+30)),'white'); d=ImageDraw.Draw(sheet)
    for i,(label,a,b) in enumerate(rows):
        y=i*(h+30); d.text((8,y+6),label,fill='black')
        for j,path in enumerate([a,b]):
            if os.path.isfile(path):
                sheet.paste(Image.open(path).convert('RGB').resize((w,h)),(j*w,y+30))
            else:
                d.text((j*w+8,y+60),'MISSING '+path,fill='red')
    sheet.save(os.path.join(OUT,name)); print(name,sheet.size)
# promo frames: f_01=0s grass, f_07=3s bridge, f_11=5s sluice, f_15=7s plaza, f_19=9s plaza
board('promo_vs_refine_board.png',[
 ('grass | promo 0s vs refine close_grass',f'{PROMO}/f_01.png',f'{FINAL}/close_grass.png'),
 ('bridge/falls | promo 3s vs refine bridge_showcase',f'{PROMO}/f_07.png',f'{FINAL}/bridge_showcase.png'),
 ('sluice water | promo 5s vs refine zone_sluice',f'{PROMO}/f_11.png',f'{FINAL}/zone_sluice.png'),
 ('falls curtain | promo 2s vs refine close_falls_curtain',f'{PROMO}/f_05.png',f'{FINAL}/close_falls_curtain.png'),
 ('plaza | promo 7s vs refine plaza_low_showcase',f'{PROMO}/f_15.png',f'{FINAL}/plaza_low_showcase.png'),
 ('plaza bell | promo 9s vs refine plaza_overall',f'{PROMO}/f_19.png',f'{FINAL}/plaza_overall.png'),
 ('world | promo 4s vs refine overview',f'{PROMO}/f_09.png',f'{FINAL}/overview.png'),
])
board('before_after_board.png',[
 ('overview same camera CLOSE-002 vs REFINE-003',f'{BEFORE}/overview.png',f'{FINAL}/overview.png'),
 ('main same camera',f'{BEFORE}/main.png',f'{FINAL}/main.png'),
 ('grass same camera',f'{BEFORE}/close_grass.png',f'{FINAL}/close_grass.png'),
 ('far depth same camera',f'{BEFORE}/far_depth.png',f'{FINAL}/far_depth.png'),
 ('lake shore same camera',f'{BEFORE}/water_shore.png',f'{FINAL}/water_shore.png'),
 ('falls same camera',f'{BEFORE}/close_falls_curtain.png',f'{FINAL}/close_falls_curtain.png'),
 ('plaza same camera',f'{BEFORE}/plaza_overall.png',f'{FINAL}/plaza_overall.png'),
])
