#!/usr/bin/env python3
"""Delivery verification: files, image sizes, hashes vs manifest, video frame diff.
Exit 0 = all pass, 1 = fail. Usage: verify_delivery.py [stage_dir]"""
import os, sys, json, hashlib
from PIL import Image
ROOT = os.path.dirname(os.path.abspath(__file__))
if len(sys.argv)>1:
    STAGE = sys.argv[1]
elif os.path.isdir(os.path.join(ROOT,'images')):  # run from inside stage/source copy
    STAGE = os.path.dirname(ROOT)
else:
    STAGE = os.path.join(ROOT,'stage/reports/S1-WORLD-EXPERIENCE-DIRECTION-001')
fails=[]
def check(cond,msg):
    print(('PASS ' if cond else 'FAIL ')+msg)
    if not cond: fails.append(msg)
REQUIRED_IMAGES = ['overview','main','zone_start','zone_crates_bridge','zone_sluice','zone_goose_plaza',
 'close_grass','close_crate','close_stump','close_rock','close_falls','close_sluice_mech','close_sheep_lamb',
 'key_env_before','key_env_after','key_rescue','key_return']
for n in REQUIRED_IMAGES:
    p=os.path.join(STAGE,'images',n+'.png')
    ok=os.path.isfile(p) and os.path.getsize(p)>20000
    sz=''
    if ok:
        with Image.open(p) as im: sz=str(im.size); ok = im.size==(1280,720)
    check(ok,f'image {n}.png 1280x720 {sz}')
p=os.path.join(STAGE,'images','route_map.png')
ok=os.path.isfile(p)
if ok:
    with Image.open(p) as im: ok=im.size==(1600,1200)
check(ok,'image route_map.png 1600x1200')
for kf in ['keyframe_01','keyframe_02','keyframe_03']:
    p=os.path.join(STAGE,'video',kf+'.png')
    check(os.path.isfile(p) and os.path.getsize(p)>10000,f'video keyframe {kf}.png')
mp4=os.path.join(STAGE,'video','dynamic.mp4')
check(os.path.isfile(mp4) and os.path.getsize(mp4)>100000,'video dynamic.mp4 present >100KB')
# frame difference between keyframes (real motion evidence)
try:
    import numpy as np
    a=np.asarray(Image.open(os.path.join(STAGE,'video','keyframe_01.png')).convert('L'),dtype=float)
    b=np.asarray(Image.open(os.path.join(STAGE,'video','keyframe_03.png')).convert('L'),dtype=float)
    diff=float(abs(a-b).mean())
    check(diff>2.0,f'keyframe mean abs diff {diff:.2f} > 2.0 (motion is real)')
except Exception as e:
    check(False,f'frame diff computed ({e})')
for rel in ['source/build_world.py','source/make_route_map.py','source/verify_delivery.py',
            'source/scene.blend.zip','source/scene.glb','manifest.json','SHA256SUMS.txt',
            'reports/REPORT.md','reports/camera_scale.md','reports/tech_cost.md',
            'reports/promo_comparison.md','reports/residual.md']:
    p=os.path.join(STAGE,rel)
    check(os.path.isfile(p) and os.path.getsize(p)>100,f'file {rel}')
# manifest hashes match actual files
mp=os.path.join(STAGE,'manifest.json')
if os.path.isfile(mp):
    man=json.load(open(mp))
    bad=[]
    for entry in man.get('files',[]):
        p=os.path.join(STAGE,entry['path'])
        if not os.path.isfile(p): bad.append(entry['path']+':missing'); continue
        h=hashlib.sha256(open(p,'rb').read()).hexdigest()
        if h!=entry['sha256'] or os.path.getsize(p)!=entry['bytes']: bad.append(entry['path'])
    check(not bad,f'manifest {len(man.get("files",[]))} entries hash/bytes match (bad={bad[:5]})')
print('RESULT','FAIL '+str(len(fails)) if fails else 'ALL PASS')
sys.exit(1 if fails else 0)
