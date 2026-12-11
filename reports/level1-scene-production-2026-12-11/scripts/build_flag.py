#!/usr/bin/env python3
"""Finish flag N3 — Level 1 scene production.

Sample authority: fig.5 (finish detail, authoritative) + fig.1/fig.2.
PURE RED rectangular flag, waving (static bent grid mesh, no bones),
wooden pole with round ball finial. Fig.5 shows a rectangular red flag;
fig.1 shows a triangular pennant — fig.5 wins (it is the finish
detail). NO red-white checkered flag (explicitly forbidden).

Dimensions (plan): pole height 120, flag 60 x 40 game units.
Origin: bottom centre of pole (z=0 = ground, flag hill top).
2 meshes / 2 materials -> 2 Draw Calls [estimate].

Usage: blender -b --python build_flag.py -- --out-dir <dir>
"""
import argparse
import math
import os
import sys

import bpy
import bmesh

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import (SCALE, fresh_scene, make_pbr, new_root, link_mesh,
                    finish)

POLE_H = 120.0 / SCALE
POLE_R = 2.5 / SCALE
BALL_R = 4.0 / SCALE
FLAG_W = 60.0 / SCALE
FLAG_H = 40.0 / SCALE
FLAG_TOP = POLE_H - 2.0 / SCALE   # flag top just below the ball

WOOD = (150, 105, 60)      # warm wooden pole (fig.5)
RED = (228, 30, 30)        # pure red flag — the finish accent


def build_pole_mesh():
    bm = bmesh.new()
    seg = 10
    bot = [bm.verts.new((POLE_R * math.cos(2 * math.pi * i / seg),
                         POLE_R * math.sin(2 * math.pi * i / seg), 0.0))
           for i in range(seg)]
    top = [bm.verts.new((POLE_R * math.cos(2 * math.pi * i / seg),
                         POLE_R * math.sin(2 * math.pi * i / seg), POLE_H))
           for i in range(seg)]
    bc = bm.verts.new((0, 0, 0))
    tc = bm.verts.new((0, 0, POLE_H))
    for i in range(seg):
        j = (i + 1) % seg
        bm.faces.new((bot[i], bot[j], top[j], top[i]))
        bm.faces.new((bc, bot[j], bot[i]))
        bm.faces.new((tc, top[i], top[j]))
    # ball finial: low-poly UV sphere on top
    bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=8,
                              radius=BALL_R,
                              matrix=__import__('mathutils').Matrix.Translation(
                                  (0, 0, POLE_H + BALL_R * 0.8)))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("PoleMesh")
    bm.to_mesh(mesh)
    bm.free()
    return mesh


def build_flag_mesh():
    """Rectangular flag in the XZ plane (faces the game camera), static
    wave: displacement grows toward the free edge, two sine components."""
    nx, nz = 12, 8
    bm = bmesh.new()
    grid = []
    for ix in range(nx + 1):
        row = []
        u = ix / nx
        for iz in range(nz + 1):
            v = iz / nz
            x = POLE_R * 0.9 + u * FLAG_W
            z = FLAG_TOP - FLAG_H + v * FLAG_H
            # wave: amplitude 0 at the pole, up to ~5 game units at edge
            y = (math.sin(u * math.pi * 2.2) * 0.55
                 + math.sin(v * math.pi * 1.5 + 0.6) * 0.25) \
                * u * (5.0 / SCALE)
            row.append(bm.verts.new((x, y, z)))
        grid.append(row)
    for ix in range(nx):
        for iz in range(nz):
            bm.faces.new((grid[ix][iz], grid[ix + 1][iz],
                          grid[ix + 1][iz + 1], grid[ix][iz + 1]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("FlagMesh")
    bm.to_mesh(mesh)
    bm.free()
    return mesh


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument("--out-dir", required=True)
    args = ap.parse_args(argv)

    fresh_scene()
    wood = make_pbr("FlagWood", WOOD, roughness=0.8, metallic=0.0)
    red = make_pbr("FlagRed", RED, roughness=0.6, metallic=0.0)
    root = new_root("FinishFlag")
    pole = link_mesh("Pole", build_pole_mesh(), wood, root)
    flag = link_mesh("Flag", build_flag_mesh(), red, root)
    # double-sided so the flag reads from both sides in Cocos
    flag.data.materials[0].use_backface_culling = False

    stats = {
        "model": "Finish flag (N3)",
        "sample_authority": "fig.5 (finish detail, authoritative): pure "
                            "red RECTANGULAR waving flag, wooden pole, "
                            "ball finial. Fig.1 triangular pennant NOT "
                            "followed; red-white checkered flag NOT used.",
        "scale_game_per_blender": SCALE,
        "origin": "bottom centre of pole (z=0 = ground)",
        "dimensions_game": {"pole_height": 120, "flag": "60 x 40"},
        "materials": [
            {"name": "FlagWood", "type": "solid PBR", "rgb": list(WOOD),
             "roughness": 0.8, "metallic": 0.0},
            {"name": "FlagRed", "type": "solid PBR, double-sided",
             "rgb": list(RED), "roughness": 0.6, "metallic": 0.0},
        ],
        "textures": 0,
        "texture_source": "none embedded — solid PBR",
        "dedup": "0 embedded textures; nothing to dedup",
        "draw_calls_estimate": 2,
        "draw_calls_budget": 3,
        "triangles_budget": 3000,
        "note": "wave is a static bent grid, no bones/animation; a "
                "runtime flutter (if wanted) is a program job, not a "
                "model job.",
    }
    finish(args.out_dir, "finish-flag-n3", [pole, flag], stats)


if __name__ == "__main__":
    main()
