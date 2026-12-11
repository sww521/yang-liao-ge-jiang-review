#!/usr/bin/env python3
"""Render a preview PNG for every .blend under the production assets dir.

Cycles CPU, 640x480, 32 samples, pale sky-blue world (matches the
samples' sky), grass-green preview ground for ground-standing props,
no ground for sky assets. Camera: oblique ~42-degree follow-camera
angle (the EXISTING game camera — no R1 push-in anywhere).

For 06-fx previews a white sheep-scale sphere (radius 34 game units,
the real sheep size) is added at render time ONLY (never saved) so the
preview shows true scale: the sheep is ~9% of screen height at real
game distance, NOT the 2.2x oversized sheep of sample fig.6.

Usage: blender -b --python render_all.py -- --assets-dir <dir>
"""
import argparse
import glob
import json
import math
import os
import sys

import bpy
from mathutils import Vector

SKY_DIRS = ("02-sky",)
FX_DIRS = ("06-fx",)


def render_one(blend_path, out_png, kind):
    bpy.ops.wm.open_mainfile(filepath=blend_path)
    scene = bpy.context.scene
    scene.render.resolution_x = 640
    scene.render.resolution_y = 480
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = False
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 32
    scene.cycles.use_denoising = True
    scene.cycles.device = 'CPU'

    world = bpy.data.worlds["World"] if "World" in bpy.data.worlds \
        else bpy.data.worlds.new("World")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (0.74, 0.84, 0.93, 1.0)  # pale sky blue
    bg.inputs[1].default_value = 0.7

    # target = centre of the deliverable meshes' bbox
    mins = Vector((1e9, 1e9, 1e9))
    maxs = Vector((-1e9, -1e9, -1e9))
    for o in bpy.context.scene.objects:
        if o.type != 'MESH':
            continue
        for v in o.data.vertices:
            w = o.matrix_world @ v.co
            mins = Vector(map(min, mins, w))
            maxs = Vector(map(max, maxs, w))
    centre = (mins + maxs) / 2
    size = max(maxs - mins)
    if size <= 0:
        size = 1.0
    dist = size * 2.6

    if kind != "sky":
        # grass-green preview ground (samples' ground, not grey)
        bpy.ops.mesh.primitive_plane_add(size=max(size * 6, 6),
                                         location=(centre.x, centre.y,
                                                   mins.z - 0.001))
        plane = bpy.context.object
        plane.name = "PreviewGround"
        mat = bpy.data.materials.new("PreviewGrass")
        mat.use_nodes = True
        bsdf = mat.node_tree.nodes["Principled BSDF"]
        bsdf.inputs["Base Color"].default_value = (0.32, 0.52, 0.22, 1.0)
        bsdf.inputs["Roughness"].default_value = 1.0
        plane.data.materials.append(mat)

    if kind == "fx":
        # white sheep-scale sphere (r 34 game units) — render-time only
        bpy.ops.mesh.primitive_uv_sphere_add(
            segments=24, ring_count=16, radius=34.0 / 60.71,
            location=(centre.x - size * 0.9, centre.y, mins.z + 34.0 / 60.71))
        sph = bpy.context.object
        sph.name = "SheepScaleRef"
        mat = bpy.data.materials.new("SheepWhite")
        mat.use_nodes = True
        bsdf = mat.node_tree.nodes["Principled BSDF"]
        bsdf.inputs["Base Color"].default_value = (0.96, 0.94, 0.88, 1.0)
        bsdf.inputs["Roughness"].default_value = 0.95
        sph.data.materials.append(mat)

    sun_data = bpy.data.lights.new("SunKey", 'SUN')
    sun_data.energy = 2.2
    sun_data.color = (1.0, 0.98, 0.94)
    sun = bpy.data.objects.new("SunKey", sun_data)
    bpy.context.scene.collection.objects.link(sun)
    sun.rotation_euler = (math.radians(50), 0, math.radians(30))

    # oblique follow-camera angle (~42 deg down, from the front)
    cam_pos = (centre.x + dist * 0.45, centre.y - dist * 0.85,
               centre.z + dist * 0.62)
    bpy.ops.object.empty_add(location=centre)
    tgt = bpy.context.object
    cam_data = bpy.data.cameras.new("PreviewCam")
    cam_data.lens = 50
    cam = bpy.data.objects.new("PreviewCam", cam_data)
    bpy.context.scene.collection.objects.link(cam)
    cam.location = cam_pos
    con = cam.constraints.new('TRACK_TO')
    con.target = tgt
    con.track_axis = 'TRACK_NEGATIVE_Z'
    con.up_axis = 'UP_Y'
    scene.camera = cam

    bpy.context.view_layer.update()
    scene.render.filepath = out_png
    bpy.ops.render.render(write_still=True)
    print("RENDERED:", out_png, os.path.getsize(out_png), "bytes")


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument("--assets-dir", required=True)
    ap.add_argument("--only", default="")
    args = ap.parse_args(argv)

    blends = sorted(glob.glob(os.path.join(args.assets_dir, "**",
                                            "*.blend"), recursive=True))
    for bp in blends:
        stem = os.path.splitext(os.path.basename(bp))[0]
        if args.only and args.only not in stem:
            continue
        parent = os.path.basename(os.path.dirname(bp))
        kind = "sky" if parent in SKY_DIRS else \
            "fx" if parent in FX_DIRS else "prop"
        # fx asset stems already end in "-preview" (they ARE preview
        # objects); their PNG is <stem>.png, not <stem>-preview.png
        suffix = ".png" if stem.endswith("-preview") else "-preview.png"
        out = os.path.join(os.path.dirname(bp), stem + suffix)
        if os.path.exists(out):
            print("SKIP (exists):", out)
            continue
        try:
            render_one(bp, out, kind)
        except Exception as e:
            print("RENDER FAILED:", bp, repr(e))


if __name__ == "__main__":
    main()
