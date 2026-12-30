#!/usr/bin/env python3
import os,sys,json,hashlib,subprocess
ROOT=sys.argv[1] if len(sys.argv)>1 else os.path.join(os.path.dirname(os.path.abspath(__file__)),'stage/reports/S1-WORLD-EXPERIENCE-DIRECTION-001-CLOSE-001')
fails=[]
def chk(cond,msg):
    print(('PASS ' if cond else 'FAIL ')+msg)
    if not cond: fails.append(msg)
imgs=['main','overview','zone_start','zone_crates','zone_sluice','zone_goose','zone_rescue','zone_return','close_grass','close_tree','close_rock','close_falls_curtain','sluice_compare','far_depth','player_cam_start']
for n in imgs:
    p=f'{ROOT}/images/{n}.png'; chk(os.path.isfile(p) and os.path.getsize(p)>10000,f'image {n}')
for n in ['route_overall','route_outbound','route_return','zones_relation','rescue_compare','lamb_back','outbound_return_diff']:
    p=f'{ROOT}/level/{n}.png'; chk(os.path.isfile(p) and os.path.getsize(p)>10000,f'level {n}')
for n in ['world_experience','sluice_before_after','rescue_back','return_escort']:
    p=f'{ROOT}/video/{n}.mp4'; chk(os.path.isfile(p),f'video exists {n}')
    if os.path.isfile(p):
        r=subprocess.run(['ffprobe','-v','error','-select_streams','v:0','-count_frames','-show_entries','stream=codec_name,width,height,r_frame_rate,nb_read_frames','-show_entries','format=duration,size','-of','json',p],capture_output=True,text=True)
        print('FFPROBE',n,r.stdout.strip())
        chk(r.returncode==0,f'ffprobe {n}')
        try:
            d=json.loads(r.stdout); st=d['stream'] if 'stream' in d else d['streams'][0]
            chk(st['codec_name']=='h264' and int(st["width"])>=384 and int(st['nb_read_frames'])>=8,f'video meta {n}')
            dec=subprocess.run(['ffmpeg','-v','error','-i',p,'-f','null','-'],capture_output=True,text=True)
            chk(dec.returncode==0,f'video decodes {n}')
        except Exception as e: chk(False,f'video parse {n} {e}')
for n in ['REPORT.md','VISUAL-COMPARISON.md','LEVEL-EXPERIENCE.md','TECHNICAL-VALIDATION.md','DEPENDENCY-MANIFEST.md','RESIDUAL-ISSUES.md']:
    chk(os.path.isfile(f'{ROOT}/reports/{n}'),f'report {n}')
man=json.load(open(f'{ROOT}/manifest.json'))
for e in man['files']:
    p=os.path.join(ROOT,e['path'])
    if not os.path.isfile(p): chk(False,'manifest missing '+e['path']); continue
    h=hashlib.sha256(open(p,'rb').read()).hexdigest()
    chk(h==e['sha256'] and os.path.getsize(p)==e['bytes'],'hash '+e['path'])
print('RESULT','FAIL' if fails else 'PASS',len(fails))
sys.exit(1 if fails else 0)
