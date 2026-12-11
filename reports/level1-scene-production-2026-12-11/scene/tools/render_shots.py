#!/usr/bin/env python3
"""Render the Level 1 preview shots from scene/level1-full-scene.blend.

Game camera (verified against screen-mapping.ts: position (camX, 560, 560),
~42 deg pitch, FOV 50, 1280x720):
- Blender: camera at (cx, -D, tz + 0.894*D), D = 560/60.71 = 9.22,
  looking at (cx, 0, tz); vertical FOV 50 deg (lens 21.7 mm, 36 mm
  sensor, horizontal fit, 16:9). The camera sits on the -Y side so
  image-right = +X, exactly like the Cocos camera (background is at
  +Y in Blender, i.e. Blender Y = -Cocos z / 60.71). Earlier attempts
  with the camera on +Y produced a horizontally mirrored frame
  (to_track_quat('-Z','Y')) or an upside-down frame
  (to_track_quat('-Z','Z')); the -Y placement is the correct one,
  verified by projecting known instance positions to screen x.
- Zone 1 is 1600 logic wide, wider than one game frame, so it is pulled
  back to D = 12.0 (labelled on the image name, not hidden).
- Overview is pulled back to D = 30.6 to fit the whole 3960 width; it is
  labelled "full-level overview, NOT a real single frame", same nature
  as sample fig. 1.
- Camera frames move ONLY the sheep (+ its blob shadow) to the frame
  location for the render, then restore it: the saved .blend keeps the
  sheep at spawn (120,60). This mirrors the game camera following the
  sheep; the move is recorded in the report, not hidden.

Usage:
  blender -b scene/level1-full-scene.blend --python scene/tools/render_shots.py -- [all|shot ...]
Shots: overview zone1 zone2 zone3 zone4 cam-checkpoint-a cam-floater
"""
import bpy
import math
import os
import sys
import time
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
SCENE_DIR = os.path.dirname(HERE)
RENDER_DIR = os.path.join(SCENE_DIR, "renders")
S = 60.71
PITCH_TAN = math.tan(math.radians(41.7))  # 0.894

# name -> (camera centre x in logic, target z in logic, D, sheep override)
SHOTS = {
    "overview":        (1980, 3.0, 30.6, None),
    "zone1":           (800, 1.0, 12.0, None),
    "zone2":           (2000, 1.5, 9.22, None),
    "zone3":           (2760, 2.0, 9.22, None),
    "zone4":           (3540, 2.5, 9.22, None),
    "cam-checkpoint-a": (1260, 1.0, 9.22, (1260, 60)),
    "cam-floater":     (2840, 2.0, 9.22, (2840, 120)),
}


def log(msg):
    print(f"[render_shots] {msg}", flush=True)


def look_at(obj, target):
    direction = Vector(target) - obj.location
    obj.rotation_euler = direction.to_track_quat("-Z", "Z").to_euler()


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    wanted = list(SHOTS) if not argv or argv == ["all"] else argv
    for name in wanted:
        assert name in SHOTS, f"unknown shot: {name}"

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 32
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1280
    scene.render.resolution_y = 720
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"

    cam_data = bpy.data.cameras.new("GameCamera")
    cam_data.sensor_fit = "HORIZONTAL"
    cam_data.sensor_width = 36.0
    cam_data.lens = 21.7  # vertical FOV 50 deg at 16:9
    cam = bpy.data.objects.new("GameCamera", cam_data)
    scene.collection.objects.link(cam)
    scene.camera = cam

    sheep = bpy.data.objects.get("Sheep_Spawn_V21")
    blob = bpy.data.objects.get("FX_BlobShadow_Sheep")
    parabola = bpy.data.objects.get("FX_Parabola_Sheep")
    assert sheep is not None, "sheep empty not found in .blend"
    sheep_home = sheep.location.copy()
    blob_home = blob.location.copy() if blob else None
    parabola_home = parabola.location.copy() if parabola else None

    for name in wanted:
        cx_logic, tz_logic, D, sheep_xy = SHOTS[name]
        t0 = time.time()
        cx, tz = cx_logic / S, tz_logic / S
        cam.location = (cx, -D, tz + PITCH_TAN * D)
        look_at(cam, (cx, 0.0, tz))
        moved = ""
        if sheep_xy is not None:
            sx, sy = sheep_xy
            sheep.location = (sx / S, 0.0, sy / S)
            if blob:
                blob.location = (sx / S, 0.0, sy / S + 0.02)
            if parabola and name == "cam-checkpoint-a":
                parabola.location = (sx / S, 0.0, sy / S)
            moved = f" (sheep temporarily moved to {sheep_xy} for this frame only)"
        scene.render.filepath = os.path.join(RENDER_DIR, f"{name}.png")
        bpy.ops.render.render(write_still=True)
        # restore
        sheep.location = sheep_home
        if blob:
            blob.location = blob_home
        if parabola:
            parabola.location = parabola_home
        log(f"{name}.png rendered in {time.time() - t0:.1f}s{moved}")

    # Do not save the .blend (sheep is restored anyway; keep file pristine).
    log("done; .blend left unsaved (renders only)")


main()
