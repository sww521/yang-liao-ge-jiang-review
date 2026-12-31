#!/usr/bin/env python3
"""Offline showcase camera move. Usage: blender -b scene-promo.blend --python src/render_showcase.py -- [eevee|cycles] [frames]
Output video/frames/frame_####.png 1280x720. Labelled OFFLINE SHOWCASE in final mp4."""
import bpy, math, os, sys
from mathutils import Vector
argv = sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else []
engine = argv[0] if argv else "cycles"
nframes = int(argv[1]) if len(argv) > 1 else 288
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
scene = bpy.context.scene
# waypoints (Blender coords): start -> crates -> bridge/falls -> goose -> plaza -> pullback cloudsea
path = [((-50,-30,9),(-38,-14,4)), ((-40,-16,10),(-28,2,6)), ((-30,-4,12),(-14,12,7)),
        ((-14,-2,13),(2,12,6)), ((2,-2,13),(18,10,6)), ((16,0,14),(34,7,10)),
        ((26,-8,16),(38,8,11)), ((8,-34,26),(6,6,6)), ((-38,-52,34),(0,4,5))]
def catmull(p0,p1,p2,p3,t):
    return tuple(0.5*((2*p1[i])+(-p0[i]+p2[i])*t+(2*p0[i]-5*p1[i]+4*p2[i]-p3[i])*t*t+(-p0[i]+3*p1[i]-3*p2[i]+p3[i])*t*t*t) for i in range(3))
def sample(pts,t):
    n=len(pts)-1; seg=min(n-1,int(t*n)); lt=t*n-seg
    lt=lt*lt*(3-2*lt)
    p0=pts[max(0,seg-1)]; p1=pts[seg]; p2=pts[seg+1]; p3=pts[min(n,seg+2)]
    return catmull(p0,p1,p2,p3,lt)
cams=[p[0] for p in path]; tgts=[p[1] for p in path]
bpy.ops.object.camera_add()
cam=bpy.context.object; cam.name="showcase_cam"; cam.data.lens=46; cam.data.clip_end=700
scene.camera=cam
scene.render.resolution_x=1280; scene.render.resolution_y=720
scene.view_settings.view_transform='AgX'
try: scene.view_settings.look='Punchy'
except Exception: pass
if engine=="eevee":
    scene.render.engine='BLENDER_EEVEE_NEXT' if hasattr(scene,'eevee') else 'BLENDER_EEVEE'
else:
    scene.render.engine='CYCLES'; scene.cycles.samples=int(argv[2]) if len(argv)>2 else 4; scene.cycles.use_denoising=True; scene.cycles.device='CPU'
out=os.path.join(ROOT,"video/frames"); os.makedirs(out,exist_ok=True)
for f in range(nframes):
    t=f/max(1,nframes-1)
    loc=sample(cams,t); tgt=sample(tgts,t)
    cam.location=loc
    cam.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    scene.render.filepath=os.path.join(out,f"frame_{f:04d}.png")
    bpy.ops.render.render(write_still=True)
    print("FRAME",f,flush=True)
print("SHOWCASE_DONE",engine,nframes)
