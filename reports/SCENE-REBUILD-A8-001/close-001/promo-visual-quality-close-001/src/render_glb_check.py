#!/usr/bin/env python3
"""CLOSE-004 visual regression: render the FINAL GLB itself (imported into
Blender), not the build scene, so the images prove what the delivered asset
contains (no sheep reference, trees/rocks/far intact, no black faces/holes).
Usage: blender -b --python src/render_glb_check.py -- <glb> <outdir>
Cameras match build_scene VIEWS (Blender coords; glTF Y-up import converts).
"""
import math, os, sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:]
GLB, OUT = argv[0], argv[1]
os.makedirs(OUT, exist_ok=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete()
bpy.ops.import_scene.gltf(filepath=GLB)
print("IMPORTED_OBJECTS", len(bpy.data.objects),
      [o.name for o in bpy.data.objects if 'sheep' in o.name.lower()
       or 'plaque' in o.name.lower() or 'redcord' in o.name.lower()])

world = bpy.data.worlds.new("World"); bpy.context.scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes["Background"]
bg.inputs[0].default_value = (0.05, 0.30, 0.93, 1.0)
bg.inputs[1].default_value = 0.95
bpy.ops.object.light_add(type='SUN', location=(40, -30, 70))
sun = bpy.context.object
sun.data.energy = 6.4; sun.data.angle = 0.05; sun.data.color = (1.0, 0.88, 0.70)
sun.rotation_euler = (math.radians(52), math.radians(12), math.radians(38))

VIEWS = [
    ("close004_01_overview_tilt", (-72, -78, 58), (2, 2, 3), 42),
    ("close004_02_game_panorama", (-52, -42, 26), (-6, 4, 5), 46),
    ("close004_03_start_no_sheep_ref", (-47, -27, 8), (-33, -5, 4), 46),
    ("close004_04_tree_canopy", (-40, -30, 7), (-34, -14, 5), 50),
    ("close004_05_rock", (-36, -4, 13), (-19, 7, 3), 50),
    ("close004_06_far_cloudsea", (0, -62, 30), (0, 10, 4), 46),
]
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 16
scene.cycles.device = 'CPU'
scene.render.resolution_x = 960
scene.render.resolution_y = 540
scene.render.image_settings.file_format = 'PNG'
for name, loc, target, lens in VIEWS:
    bpy.ops.object.camera_add(location=loc)
    cam = bpy.context.object; cam.data.lens = lens; cam.data.clip_end = 600
    d = Vector(target) - Vector(loc)
    cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    scene.camera = cam
    scene.render.filepath = os.path.join(OUT, name + ".png")
    bpy.ops.render.render(write_still=True)
    print("RENDERED", name, flush=True)
print("RENDER_GLB_CHECK_DONE", OUT)
