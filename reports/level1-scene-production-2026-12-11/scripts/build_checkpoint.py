#!/usr/bin/env python3
"""Checkpoint N5 — Level 1 scene production.

Plan spec (no concrete shape in the plan): small flag / ground ring,
diameter ~60, pale colour, 1 standard piece instanced 3x (A/B/C).
No checkpoint visual appears in any of the 7 stage-2 samples, so the
shape below is OUR DESIGN, marked [design pending user/ChatGPT
confirmation] in the manifest:
  - flat pale-mint ground ring (outer r30, inner r24), lying on the
    ground — reads as a "you are here / progress" mark without
    shouting;
  - a short pale pole with a small pale-green triangular pennant, so
    the point is visible from the follow camera even when the ring is
    edge-on.
Deliberately quiet (plan: "not steal the show"); red is reserved for
spring + finish flag, gold for the star.

Origin: ground centre (z=0). 2 meshes / 2 materials -> 2 DC [estimate].
A/B/C share this one GLB (instances differ by position only).

Usage: blender -b --python build_checkpoint.py -- --out-dir <dir>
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

R_OUT = 30.0 / SCALE
R_IN = 24.0 / SCALE
POLE_H = 30.0 / SCALE
POLE_R = 1.5 / SCALE
PEN_W = 18.0 / SCALE
PEN_H = 12.0 / SCALE

MINT = (170, 220, 180)     # pale mint ring + pole
LEAF = (140, 200, 150)     # slightly deeper pale-green pennant


def build_ring_mesh():
    bm = bmesh.new()
    seg = 24
    z = 0.5 / SCALE  # 0.5 game units above ground: avoids z-fighting
    outer = [bm.verts.new((R_OUT * math.cos(2 * math.pi * i / seg),
                           R_OUT * math.sin(2 * math.pi * i / seg), z))
             for i in range(seg)]
    inner = [bm.verts.new((R_IN * math.cos(2 * math.pi * i / seg),
                           R_IN * math.sin(2 * math.pi * i / seg), z))
             for i in range(seg)]
    for i in range(seg):
        j = (i + 1) % seg
        bm.faces.new((outer[i], outer[j], inner[j], inner[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("RingMesh")
    bm.to_mesh(mesh)
    bm.free()
    return mesh


def build_marker_mesh():
    """Pole + triangular pennant, one mesh, pennant material slot 2.
    Pole verts get material index 0, pennant index 1."""
    bm = bmesh.new()
    seg = 8
    bot = [bm.verts.new((POLE_R * math.cos(2 * math.pi * i / seg),
                         POLE_R * math.sin(2 * math.pi * i / seg), 0.0))
           for i in range(seg)]
    top = [bm.verts.new((POLE_R * math.cos(2 * math.pi * i / seg),
                         POLE_R * math.sin(2 * math.pi * i / seg), POLE_H))
           for i in range(seg)]
    bc = bm.verts.new((0, 0, 0))
    for i in range(seg):
        j = (i + 1) % seg
        bm.faces.new((bot[i], bot[j], top[j], top[i]))
        bm.faces.new((bc, bot[j], bot[i]))
    # pennant: triangle in XZ plane, attached at pole top
    z_top = POLE_H
    z_bot = POLE_H - PEN_H
    a = bm.verts.new((POLE_R * 0.8, 0, z_top))
    b = bm.verts.new((POLE_R * 0.8, 0, z_bot))
    c = bm.verts.new((POLE_R * 0.8 + PEN_W, 0, (z_top + z_bot) / 2))
    f = bm.faces.new((a, b, c))
    f.material_index = 1
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("MarkerMesh")
    bm.to_mesh(mesh)
    bm.free()
    return mesh


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument("--out-dir", required=True)
    args = ap.parse_args(argv)

    fresh_scene()
    mint = make_pbr("CheckpointMint", MINT, roughness=0.9, metallic=0.0,
                    emission_rgb=MINT)
    leaf = make_pbr("CheckpointLeaf", LEAF, roughness=0.85, metallic=0.0)
    root = new_root("Checkpoint")
    ring = link_mesh("Ring", build_ring_mesh(), mint, root)
    marker = link_mesh("Marker", build_marker_mesh(), mint, root)
    marker.data.materials.append(leaf)

    stats = {
        "model": "Checkpoint (N5)",
        "sample_authority": "NONE — no checkpoint visual in any of the 7 "
                            "samples. Shape is OUR DESIGN: pale-mint "
                            "ground ring + short pole + small pale-green "
                            "pennant. [DESIGN PENDING user/ChatGPT "
                            "confirmation]",
        "scale_game_per_blender": SCALE,
        "origin": "ground centre (z=0)",
        "dimensions_game": {"ring_diameter": 60, "pole_height": 30,
                            "pennant": "18 x 12"},
        "materials": [
            {"name": "CheckpointMint", "type": "solid PBR + pale emission",
             "rgb": list(MINT), "roughness": 0.9, "metallic": 0.0},
            {"name": "CheckpointLeaf", "type": "solid PBR",
             "rgb": list(LEAF), "roughness": 0.85, "metallic": 0.0},
        ],
        "textures": 0,
        "texture_source": "none embedded — solid PBR",
        "dedup": "0 embedded textures; nothing to dedup",
        "draw_calls_estimate": 2,
        "draw_calls_budget": 2,
        "triangles_budget": 3000,
        "instances": "A/B/C share this one GLB (positions 1260/2340/3050 "
                     "per plan appendix A); no per-checkpoint variants",
    }
    finish(args.out_dir, "checkpoint-n5", [ring, marker], stats)


if __name__ == "__main__":
    main()
