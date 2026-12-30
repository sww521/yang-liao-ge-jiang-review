#!/usr/bin/env python3
"""YLJ-S1-WORLD-ART-QUALITY-CLOSE-002 delivery verifier.
Usage: python3 verify_art.py [ROOT]  (default: stage dir next to this file)
Exit 0 only if every check passes; one PASS/FAIL line per check."""
import os, sys, json, hashlib, subprocess
ROOT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(
    os.path.dirname(os.path.abspath(__file__)),
    'stage/reports/S1-WORLD-ART-QUALITY-CLOSE-002')
fails = []
def chk(cond, msg):
    print(('PASS ' if cond else 'FAIL ') + msg)
    if not cond: fails.append(msg)
imgs = ['main','sheep_world','zone_start','close_grass','grass_mid',
        'close_tree','tree_mid','zone_sluice','close_falls_curtain',
        'sluice_compare','water_shore','rock_ground','far_depth',
        'plaza_overall','key_rescue','key_return','overview',
        'lighting_check','before_after_board','near_mid_far_board']
for n in imgs:
    p = f'{ROOT}/images/{n}.png'
    chk(os.path.isfile(p) and os.path.getsize(p) > 10000, f'image {n}')
for n in ['world','vegetation','falls','rescue']:
    p = f'{ROOT}/video/{n}.mp4'
    chk(os.path.isfile(p), f'video exists {n}')
    if not os.path.isfile(p): continue
    r = subprocess.run(['ffprobe','-v','error','-select_streams','v:0',
        '-count_frames','-show_entries',
        'stream=codec_name,width,height,r_frame_rate,nb_read_frames',
        '-show_entries','format=duration,size','-of','json',p],
        capture_output=True, text=True)
    print('FFPROBE', n, r.stdout.strip())
    chk(r.returncode == 0, f'ffprobe {n}')
    try:
        st = json.loads(r.stdout)['streams'][0]
        num, den = st['r_frame_rate'].split('/')
        fps = float(num)/float(den)
        chk(st['codec_name']=='h264' and int(st['width'])==1280
            and int(st['height'])==720 and abs(fps-24.0)<0.01
            and int(st['nb_read_frames'])>=48, f'video meta {n}')
        dec = subprocess.run(['ffmpeg','-v','error','-i',p,'-f','null','-'],
                             capture_output=True, text=True)
        chk(dec.returncode == 0, f'video decodes {n}')
    except Exception as e:
        chk(False, f'video parse {n} {e}')
for n in ['ART-DIRECTION.md','ASSET-CHANGES.md','CAMERA-COMPARISON.md',
          'TECHNICAL-REPORT.md','RESIDUAL-ISSUES.md','REPORT.md']:
    p = f'{ROOT}/reports/{n}'
    chk(os.path.isfile(p) and os.path.getsize(p) > 500, f'report {n}')
for rel in ['source/scene.blend','source/build_art.py','source/verify_art.py',
            'source/scene.glb','source/scene_optimized.glb','source/DEPENDENCIES.md']:
    p = os.path.join(ROOT, rel)
    chk(os.path.isfile(p) and os.path.getsize(p) > 100, f'source {rel}')
mp = f'{ROOT}/manifest.json'
chk(os.path.isfile(mp), 'manifest exists')
if os.path.isfile(mp):
    man = json.load(open(mp))
    chk(len(man.get('files',[])) >= 30, 'manifest file count >= 30')
    for e in man['files']:
        p = os.path.join(ROOT, e['path'])
        if not os.path.isfile(p):
            chk(False, 'manifest missing ' + e['path']); continue
        h = hashlib.sha256(open(p,'rb').read()).hexdigest()
        chk(h == e['sha256'] and os.path.getsize(p) == e['bytes'], 'hash ' + e['path'])
print('RESULT', 'FAIL' if fails else 'PASS', len(fails))
sys.exit(1 if fails else 0)
