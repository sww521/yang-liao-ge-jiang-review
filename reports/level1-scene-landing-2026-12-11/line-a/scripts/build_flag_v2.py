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
    """TRIANGULAR pennant in the XZ plane (faces the game camera), static
    wave: displacement grows toward the fly end, two sine components.
    Shape: vertical hoist edge (40 game units tall) at the pole, tapering
    to a single point at the fly end (60 game units out) at mid-height.
    Line-A revision of the v1 rectangular flag: pole, ball, red and
    origin are unchanged; only the flag outline changes.
    Grid: full rows for 0 < v < 1; the bottom (v=0) and top (v=1) rows
    collapse to a single hoist point each, stitched with triangle fans
    (no degenerate quads)."""
    nx, nz = 12, 8
    bm = bmesh.new()
    grid = []
    for iz in range(nz + 1):
        v = iz / nz
        w_frac = 1.0 - abs(v - 0.5) * 2.0  # 1 at mid-height, 0 at top/bottom
        if iz == 0 or iz == nz:
            z = FLAG_TOP - FLAG_H + v * FLAG_H
            grid.append([bm.verts.new((POLE_R * 0.9, 0.0, z))])
            continue
        row = []
        for ix in range(nx + 1):
            u = ix / nx
            x = POLE_R * 0.9 + u * FLAG_W * w_frac
            z = FLAG_TOP - FLAG_H + v * FLAG_H
            # wave: amplitude 0 at the pole, up to ~5 game units at edge
            y = (math.sin(u * math.pi * 2.2) * 0.55
                 + math.sin(v * math.pi * 1.5 + 0.6) * 0.25) \
                * u * (5.0 / SCALE)
            row.append(bm.verts.new((x, y, z)))
        grid.append(row)
    # bottom fan: single hoist point -> first full row
    for ix in range(nx):
        bm.faces.new((grid[0][0], grid[1][ix + 1], grid[1][ix]))
    # middle quads between full rows
    for iz in range(1, nz - 1):
        for ix in range(nx):
            bm.faces.new((grid[iz][ix], grid[iz + 1][ix],
                          grid[iz + 1][ix + 1], grid[iz][ix + 1]))
    # top fan: last full row -> single hoist point
    for ix in range(nx):
        bm.faces.new((grid[nz][0], grid[nz - 1][ix], grid[nz - 1][ix + 1]))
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
        "model": "Finish flag v2 (N3 v2) — LINE A revision",
        "sample_authority": "inventory records PURE RED TRIANGULAR flag "
                            "(fig.1/2/5 all pure red, wooden pole, ball "
                            "finial). Line A changes ONLY the flag outline "
                            "from the v1 rectangle (built per fig.5) to the "
                            "confirmed triangle; pole, ball, red, origin "
                            "and wave are unchanged. Red-white checkered "
                            "flag NOT used.",
        "revision": "line-a 2026-12-11: flag outline rectangle -> triangle; "
                    "pole/ball/red/origin/wave unchanged from "
                    "finish-flag-n3 (v1).",
        "scale_game_per_blender": SCALE,
        "origin": "bottom centre of pole (z=0 = ground)",
        "dimensions_game": {"pole_height": 120, "flag": "triangle: hoist 40, fly 60, apex at mid-height"},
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
    finish(args.out_dir, "finish-flag-n3-v2", [pole, flag], stats)


if __name__ == "__main__":
    main()
