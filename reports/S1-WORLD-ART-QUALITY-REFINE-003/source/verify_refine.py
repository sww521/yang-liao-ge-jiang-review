#!/usr/bin/env python3
"""YLJ-S1-WORLD-ART-QUALITY-REFINE-003 delivery verifier. Exit 0 only if all pass."""
import os,sys,json,hashlib,subprocess
ROOT=sys.argv[1] if len(sys.argv)>1 else '.'
fails=[]
def chk(c,m):
    print(('PASS ' if c else 'FAIL ')+m)
    if not c: fails.append(m)
imgs=['overview','main','world_showcase','zone_start','zone_crates','bridge_showcase','zone_sluice','zone_goose','plaza_overall','plaza_low_showcase','zone_return','close_grass','grass_mid','close_tree','tree_mid','rock_ground','water_shore','close_falls_curtain','falls_far','close_crate','far_depth','player_cam_start','key_env_before','key_env_after','key_rescue','lighting_check','sheep_world','close_sheep_lamb','promo_vs_refine_board','before_after_board','promo_contact_sheet']
for n in imgs:
    p=f'{ROOT}/images/{n}.png'; chk(os.path.isfile(p) and os.path.getsize(p)>10000,f'image {n}')
for n,frames in [('world',72),('vegetation',48),('falls',56),('plaza',64)]:
    p=f'{ROOT}/video/{n}.mp4'; chk(os.path.isfile(p),f'video exists {n}')
    if not os.path.isfile(p): continue
    r=subprocess.run(['ffprobe','-v','error','-select_streams','v:0','-count_frames','-show_entries','stream=codec_name,width,height,r_frame_rate,nb_read_frames','-show_entries','format=duration,size','-of','json',p],capture_output=True,text=True)
    print('FFPROBE',n,r.stdout.strip()); chk(r.returncode==0,f'ffprobe {n}')
    try:
        st=json.loads(r.stdout)['streams'][0]; num,den=st['r_frame_rate'].split('/'); fps=float(num)/float(den)
        chk(st['codec_name']=='h264' and int(st['width'])==1280 and int(st['height'])==720 and abs(fps-24)<0.01 and int(st['nb_read_frames'])==frames,f'video meta {n} frames={frames}')
        dec=subprocess.run(['ffmpeg','-v','error','-i',p,'-f','null','-'],capture_output=True,text=True)
        chk(dec.returncode==0,f'video decodes {n}')
    except Exception as e: chk(False,f'video parse {n} {e}')
for n in ['PROMO-BREAKDOWN.md','GAP-ANALYSIS.md','ART-DIRECTION.md','ASSET-CHANGES.md','CAMERA-COMPARISON.md','TECHNICAL-REPORT.md','RESIDUAL-ISSUES.md','TASK-RESULT.md']:
    p=f'{ROOT}/reports/{n}'; chk(os.path.isfile(p) and os.path.getsize(p)>500,f'report {n}')
for rel in ['source/scene.blend','source/build_refine.py','source/verify_refine.py','source/make_boards.py','source/scene.glb','source/scene_optimized.glb','source/DEPENDENCIES.md','SHA256SUMS.txt']:
    p=os.path.join(ROOT,rel); chk(os.path.isfile(p) and os.path.getsize(p)>100,f'source {rel}')
mp=f'{ROOT}/manifest.json'; chk(os.path.isfile(mp),'manifest exists')
if os.path.isfile(mp):
    man=json.load(open(mp)); chk(len(man.get('files',[]))>=40,'manifest count>=40')
    for e in man['files']:
        p=os.path.join(ROOT,e['path'])
        if not os.path.isfile(p): chk(False,'manifest missing '+e['path']); continue
        h=hashlib.sha256(open(p,'rb').read()).hexdigest()
        chk(h==e['sha256'] and os.path.getsize(p)==e['bytes'],'hash '+e['path'])
print('RESULT','FAIL' if fails else 'PASS',len(fails)); sys.exit(1 if fails else 0)
