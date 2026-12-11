#!/usr/bin/env python3
"""Sky backdrop N6/N14 — Level 1 scene production.

Sample authority: fig.1/fig.2/fig.3/fig.5/fig.6/fig.7.
- Mountains: low-poly FACETED pyramids, low-saturation pale green,
  darker near / paler far (3 depth layers); the two nearer ones carry
  a small white snow cap, as in fig.2/fig.5. Flat-shaded, jittered
  base ring for a hand-made ridge line.
- Clouds: PUFFY white 3D clusters of flattened spheres (NOT billboards,
  NOT a background image), as in fig.1/fig.2/fig.5.
- Trees in the far distance are decor (04-decor), not sky.

DEVIATION NOTE: plan §6.3 says sky should be "2D parallax layers,
do not model 3D geometry". This task explicitly orders 3D geometry
far mountains + 3D clouds instead. The deviation is recorded in the
manifest; the 2D-parallax alternative is untouched (no 2D layers
were made). If ChatGPT/user prefer 2D layers, these GLBs are dropped
and nothing else changes.

Origin: bottom centre (mountains) / cluster centre (clouds).
Mountains: 2 meshes (body + snow cap) / 2 materials, far mountain 1+1.
Clouds: 1 merged mesh / 1 material -> 1 DC [estimate].

Usage: blender -b --python build_sky.py -- --out-dir <dir>
"""
import argparse
import math
import os
import random
import sys

import bpy
import bmesh

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import (SCALE, fresh_scene, reset_scene_objects, make_pbr,
                    new_root, link_mesh, finish)

# low-saturation pale greens, near -> far (fig.2/fig.5)
GREEN_NEAR = (150, 195, 140)
GREEN_MID = (165, 205, 155)
GREEN_FAR = (182, 212, 178)
SNOW = (240, 244, 240)
CLOUD = (245, 248, 250)


def mountain_mesh(stem, width_g, height_g, seg, jitter, seed, snow):
    """Faceted pyramid: jittered base ring + mid ring + apex. Optional
    snow cap = small cone fitted on the apex (separate mesh)."""
    rng = random.Random(seed)
    w = width_g / SCALE
    h = height_g / SCALE
    bm = bmesh.new()
    base = []
    for i in range(seg):
        ang = 2 * math.pi * i / seg
        r = (w / 2) * (1.0 + rng.uniform(-jitter, jitter))
        base.append(bm.verts.new((r * math.cos(ang), r * math.sin(ang), 0)))
    mid = []
    for i in range(seg):
        ang = 2 * math.pi * i / seg + math.pi / seg
        r = (w / 2) * 0.55 * (1.0 + rng.uniform(-jitter, jitter))
        mid.append(bm.verts.new((r * math.cos(ang), r * math.sin(ang),
                                 h * 0.55)))
    apex = bm.verts.new((0, 0, h))
    bc = bm.verts.new((0, 0, 0))
    for i in range(seg):
        j = (i + 1) % seg
        bm.faces.new((base[i], base[j], mid[j], mid[i]))
        bm.faces.new((mid[i], mid[j], apex))
        bm.faces.new((bc, base[j], base[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(stem + "Mesh")
    bm.to_mesh(mesh)
    bm.free()
    cap = None
    if snow:
        # Snow cap: small faceted cone hugging the apex. Its base radius
        # must EXCEED the mountain radius at the cap-base height, or the
        # cap ends up buried inside the mountain (mountain radius there
        # is 0.367 * (w/2) for cap_h = 0.32h, so 0.40 leaves a small lip).
        bm2 = bmesh.new()
        cap_r = (w / 2) * 0.40
        cap_h = h * 0.32
        ring = []
        for i in range(seg):
            ang = 2 * math.pi * i / seg
            ring.append(bm2.verts.new((cap_r * math.cos(ang),
                                       cap_r * math.sin(ang),
                                       h - cap_h)))
        tip = bm2.verts.new((0, 0, h + 0.01))
        for i in range(seg):
            j = (i + 1) % seg
            bm2.faces.new((ring[i], ring[j], tip))
        bmesh.ops.recalc_face_normals(bm2, faces=bm2.faces)
        cap = bpy.data.meshes.new(stem + "SnowMesh")
        bm2.to_mesh(cap)
        bm2.free()
    return mesh, cap


def cloud_mesh(stem, puffs, width_g, seed):
    """Cluster of flattened low-poly spheres, merged into one mesh."""
    rng = random.Random(seed)
    bm = bmesh.new()
    w = width_g / SCALE
    for _ in range(puffs):
        px = rng.uniform(-w / 2, w / 2) * 0.7
        py = rng.uniform(-w / 6, w / 6)
        pz = rng.uniform(0, w * 0.08)
        r = rng.uniform(w * 0.14, w * 0.24)
        mat = __import__('mathutils').Matrix.Translation((px, py, pz)) @ \
            __import__('mathutils').Matrix.Diagonal(
                (r, r, r * 0.55, 1.0))
        bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1.0,
                                   matrix=mat)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(stem + "Mesh")
    bm.to_mesh(mesh)
    bm.free()
    return mesh


def build_one(out_dir, stem, model_label, authority, meshes_mats,
              dims, tris_budget=3000, dc_est=1):
    reset_scene_objects()
    root = new_root(stem)
    objs = []
    mats_meta = []
    for mesh, mat, obj_name in meshes_mats:
        objs.append(link_mesh(obj_name, mesh, mat, root))
        mats_meta.append({"name": mat.name, "type": "solid PBR",
                          "rgb": list(mat["rgb_srgb"]),
                          "roughness": mat["rough"],
                          "metallic": mat["metal"]})
    stats = {
        "model": model_label,
        "sample_authority": authority,
        "scale_game_per_blender": SCALE,
        "origin": "bottom centre (mountains) / cluster centre (clouds)",
        "dimensions_game": dims,
        "materials": mats_meta,
        "textures": 0,
        "texture_source": "none embedded — solid PBR (far backdrop is "
                          "low-saturation by design, fig.1/2/5)",
        "dedup": "0 embedded textures; nothing to dedup",
        "draw_calls_estimate": dc_est,
        "triangles_budget": tris_budget,
    }
    finish(out_dir, stem, objs, stats)


def pbr(name, rgb, rough=0.95, metal=0.0):
    m = make_pbr(name, rgb, roughness=rough, metallic=metal)
    m["rgb_srgb"] = rgb
    m["rough"] = rough
    m["metal"] = metal
    return m


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument("--out-dir", required=True)
    args = ap.parse_args(argv)
    out = args.out_dir

    auth_m = ("fig.1/2/5: low-saturation pale-green faceted pyramid, "
              "snow cap on nearer peaks, 3 depth layers (near/mid/far).")
    auth_c = ("fig.1/2/5: puffy white multi-sphere cloud cluster, 3D "
              "geometry, NOT a billboard / background image.")

    # --- mountains ---
    for stem, label, rgb, w, h, seg, jit, seed, snow, dc in [
            ("mountain-near", "Far mountain — near layer", GREEN_NEAR,
             900, 620, 7, 0.14, 11, True, 2),
            ("mountain-mid", "Far mountain — mid layer", GREEN_MID,
             700, 470, 8, 0.12, 22, True, 2),
            ("mountain-far", "Far mountain — far layer", GREEN_FAR,
             1100, 400, 9, 0.10, 33, False, 1)]:
        body, cap = mountain_mesh(stem, w, h, seg, jit, seed, snow)
        mm = [(body, pbr("Mountain" + stem.split("-")[1].title(), rgb),
               "Mountain")]
        if cap is not None:
            mm.append((cap, pbr("Snow", SNOW), "SnowCap"))
        build_one(out, stem, label, auth_m, mm,
                  {"width": w, "height": h}, dc_est=dc)

    # --- clouds ---
    for stem, label, puffs, w, seed in [
            ("cloud-small", "Cloud — small", 5, 200, 44),
            ("cloud-medium", "Cloud — medium", 7, 320, 55),
            ("cloud-large", "Cloud — large", 9, 480, 66)]:
        mesh = cloud_mesh(stem, puffs, w, seed)
        build_one(out, stem, label, auth_c,
                  [(mesh, pbr("CloudWhite", CLOUD, rough=1.0), "Cloud")],
                  {"puffs": puffs, "width": w}, dc_est=1)


if __name__ == "__main__":
    main()
