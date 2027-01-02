import bpy, os, math, sys
from mathutils import Vector
ROOT=os.path.expanduser("~/workspace/yang-water-visual-prototype-001/stage/reports/YLJ-WATER-VISUAL-PROTOTYPE-001")
OUT=os.path.join(ROOT,"renders"); os.makedirs(OUT,exist_ok=True)
scene=bpy.context.scene; cam=scene.camera
scene.render.engine='CYCLES'; scene.cycles.samples=4; scene.cycles.max_bounces=4; scene.cycles.transparent_max_bounces=12; scene.cycles.diffuse_bounces=1; scene.cycles.glossy_bounces=1; scene.cycles.transmission_bounces=0; scene.cycles.volume_bounces=0; scene.cycles.caustics_reflective=False; scene.cycles.caustics_refractive=False; scene.cycles.blur_glossy=2.0; scene.cycles.use_denoising=True; scene.cycles.device='CPU'
scene.render.image_settings.file_format='JPEG'; scene.render.image_settings.quality=88
def aim(loc,target):
    cam.location=loc; d=Vector(target)-Vector(loc); cam.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
def toggles(caustics=2,wet=True,entry=True):
    for o in scene.objects:
        if o.name.startswith("FXC2_"): o.hide_render=caustics<2
        elif o.name.startswith("FXC_"): o.hide_render=caustics<1
        elif o.name.startswith("FXW_"): o.hide_render=not wet
        elif o.name.startswith("FXE_"): o.hide_render=not entry
def shot(name,loc,target,frame=48,**kw):
    if os.path.exists(os.path.join(OUT,name+'.jpg')): print('skip',name); return
    toggles(**kw); aim(loc,target); scene.frame_set(frame)
    scene.render.filepath=os.path.join(OUT,name+".jpg")
    bpy.ops.render.render(write_still=True); print("SHOT",name)
AX,BX,CX=-18,0,18
# A
shot("A_front",(AX,-15,5.5),(AX,0.8,2.0))
shot("A_side",(AX+14,-6,5),(AX,0.8,2.0))
shot("A_oblique",(AX-9,-12,10),(AX,0.5,1.6))
shot("A_close",(AX-4.5,-7,3.2),(AX,-0.2,1.4))
shot("A_caustics_none",(AX-6,-10,8),(AX,-0.5,0.8),caustics=0)
shot("A_caustics_single",(AX-6,-10,8),(AX,-0.5,0.8),caustics=1)
shot("A_caustics_double",(AX-6,-10,8),(AX,-0.5,0.8),caustics=2)
shot("A_wet_off",(AX-6,-10,8),(AX,-0.5,0.8),wet=False)
shot("A_wet_on",(AX-6,-10,8),(AX,-0.5,0.8),wet=True)
# B
shot("B_front",(BX,-16,6),(BX,-0.5,0.8))
shot("B_oblique",(BX-9,-12,10),(BX,-0.5,0.5))
shot("B_close",(BX-5,-8,3.5),(BX-1,-1.6,0.4))
shot("B_baseline",(BX-8,-12,9),(BX,-1,0.4),caustics=0,wet=False)
shot("B_caustics_only",(BX-8,-12,9),(BX,-1,0.4),caustics=2,wet=False)
shot("B_wet_only",(BX-8,-12,9),(BX,-1,0.4),caustics=0,wet=True)
shot("B_combo",(BX-8,-12,9),(BX,-1,0.4),caustics=2,wet=True)
# C frames: contact f20, expand f40, trail f70, fade f95
shot("C_oblique",(CX-8,-12,9),(CX,-0.6,0.6),frame=40)
shot("C_close",(CX-4.5,-7,3.2),(CX-0.4,-0.8,0.6),frame=40)
shot("C_contact",(CX-7,-11,8),(CX,-0.6,0.6),frame=20)
shot("C_expand",(CX-7,-11,8),(CX,-0.6,0.6),frame=48)
shot("C_trail",(CX-7,-11,8),(CX,-0.6,0.6),frame=75)
shot("C_fade",(CX-7,-11,8),(CX,-0.6,0.6),frame=95)
shot("overview",(0,-44,27),(0,0,1))
print("DONE")
