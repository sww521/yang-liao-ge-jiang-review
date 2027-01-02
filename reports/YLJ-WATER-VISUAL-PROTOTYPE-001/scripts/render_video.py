import bpy,os,subprocess
from mathutils import Vector
ROOT=os.path.expanduser("~/workspace/yang-water-visual-prototype-001/stage/reports/YLJ-WATER-VISUAL-PROTOTYPE-001")
s=bpy.context.scene; s.render.engine='CYCLES'; c=s.cycles
c.samples=3; c.use_denoising=True; c.max_bounces=3; c.transparent_max_bounces=12; c.diffuse_bounces=1; c.glossy_bounces=0; c.transmission_bounces=0; c.volume_bounces=0
c.caustics_reflective=False; c.caustics_refractive=False
s.render.resolution_x=854; s.render.resolution_y=480; s.render.resolution_percentage=100
s.render.image_settings.file_format='JPEG'; s.render.image_settings.quality=85
cam=s.camera
shots=[("A-waterfall",(-24,-12,8.5),(-18,0.5,1.8)),("B-sea-shore",(-8,-12,9),(0,-1,0.4)),("C-sheep-entry",(11,-11,8),(18,-0.6,0.6))]
for name,loc,tgt in shots:
    cam.location=loc; cam.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    d=os.path.join(ROOT,"videos","frames",name); os.makedirs(d,exist_ok=True)
    for i,f in enumerate(range(1,97,2)):
        s.frame_set(f); s.render.filepath=os.path.join(d,f"{i:03d}.jpg")
        bpy.ops.render.render(write_still=True); print("VFRAME",name,i,flush=True)
    out=os.path.join(ROOT,"videos",name+".mp4")
    subprocess.run(["ffmpeg","-y","-framerate","12","-i",os.path.join(d,"%03d.jpg"),"-c:v","libx264","-pix_fmt","yuv420p","-crf","23",out],check=True)
    print("VIDEO",name,os.path.getsize(out))
