#!/usr/bin/env python3
"""Compose comparison boards from rendered stills (no Chinese text in image;
labels are ASCII only, full captions live in CAMERA-COMPARISON.md)."""
import os, sys
from PIL import Image, ImageDraw
NEW = sys.argv[1]   # dir with new stills
OLD = sys.argv[2]   # previous round images dir
OUT = sys.argv[3]   # output dir
os.makedirs(OUT, exist_ok=True)
def board(pairs, cols, path, cell=(620, 349)):
    rows = (len(pairs) + cols - 1) // cols
    W, H = cols * cell[0], rows * (cell[1] + 26)
    img = Image.new('RGB', (W, H), (24, 28, 26))
    d = ImageDraw.Draw(img)
    for i, (label, p) in enumerate(pairs):
        x, y = (i % cols) * cell[0], (i // cols) * (cell[1] + 26)
        im = Image.open(p).convert('RGB').resize(cell)
        img.paste(im, (x, y + 26))
        d.text((x + 8, y + 7), label, fill=(235, 240, 235))
    img.save(path)
    print('BOARD', path, img.size)
pairs = []
for n in ['main', 'close_grass', 'close_tree', 'close_falls_curtain', 'overview', 'far_depth']:
    pairs.append((f'BEFORE {n}', f'{OLD}/{n}.png'))
    pairs.append((f'AFTER {n}', f'{NEW}/{n}.png'))
board(pairs, 4, f'{OUT}/before_after_board.png')
pairs = [('GRASS NEAR', f'{NEW}/close_grass.png'), ('GRASS MID', f'{NEW}/grass_mid.png'),
         ('GRASS FAR', f'{NEW}/grass_far.png'), ('TREE NEAR', f'{NEW}/close_tree.png'),
         ('TREE MID', f'{NEW}/tree_mid.png'), ('TREE FAR', f'{NEW}/tree_far.png'),
         ('FALLS NEAR', f'{NEW}/close_falls_curtain.png'), ('FALLS MID', f'{NEW}/zone_sluice.png'),
         ('FALLS FAR', f'{NEW}/falls_far.png')]
board(pairs, 3, f'{OUT}/near_mid_far_board.png')
