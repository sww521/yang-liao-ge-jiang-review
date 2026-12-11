#!/usr/bin/env python3
"""Spring N2 — Level 1 scene production.

Sample authority: stage-2 samples fig.1 / fig.2 / fig.4 / fig.5 / fig.6.
Form (majority of samples): bright-red coil, ~4.5 turns, open top ring
(NO top pad — only the tall spring in fig.1 carries a wooden top pad;
fig.2/4/5/6 all show the open coil), round grey metal base plate with
4 small bolts. Base plate radius 45, coil radius 30, total height ~54
game units (plan: base r45 + coil r30, height ~56).

Build: Python-generated tube mesh along a helix (per prototype
check-report §6 recommendation), base plate + 4 bolts merged into one
metal mesh. 2 meshes / 2 materials -> 2 Draw Calls [estimate].
Origin: bottom centre (z=0 = ground). SCALE = 60.71.

Usage: blender -b --python build_spring.py -- --out-dir <dir>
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

# ---- dimensions (game units -> Blender) ----
COIL_R = 30.0 / SCALE
WIRE_R = 2.0 / SCALE
TURNS = 4.5
COIL_H = 48.0 / SCALE
BASE_R = 45.0 / SCALE
BASE_H = 6.0 / SCALE
BOLT_R = 4.0 / SCALE
BOLT_H = 3.0 / SCALE
BOLT_RING_R = 36.0 / SCALE
SEG_PER_TURN = 20
SECTION_SIDES = 6

RED = (222, 38, 38)          # spring red — the "action" signal colour
METAL = (150, 155, 160)      # grey metal base
BOLT = (92, 96, 102)         # darker bolt


def build_coil_mesh():
    """Tube along a helix: rings of SECTION_SIDES verts, ends capped."""
    bm = bmesh.new()
    rings = []
    total_rings = int(TURNS * SEG_PER_TURN) + 1
    for k in range(total_rings):
        t = k / (total_rings - 1)
        ang = 2 * math.pi * TURNS * t
        cx = COIL_R * math.cos(ang)
        cy = COIL_R * math.sin(ang)
        cz = BASE_H + COIL_H * t
        # section frame: radial dir + z dir (tube stays upright, no twist)
        ring = []
        for s in range(SECTION_SIDES):
            a = 2 * math.pi * s / SECTION_SIDES
            dx = math.cos(a) * math.cos(ang)
            dy = math.cos(a) * math.sin(ang)
            dz = math.sin(a)
            ring.append(bm.verts.new((cx + WIRE_R * dx,
                                      cy + WIRE_R * dy,
                                      cz + WIRE_R * dz)))
        rings.append(ring)
    for k in range(total_rings - 1):
        for s in range(SECTION_SIDES):
            s2 = (s + 1) % SECTION_SIDES
            bm.faces.new((rings[k][s], rings[k][s2],
                          rings[k + 1][s2], rings[k + 1][s]))
    # cap both ends with a centre fan (no hollow tube visible from above)
    from mathutils import Vector
    for ring, flip in ((rings[0], False), (rings[-1], True)):
        cpos = Vector((0, 0, 0))
        for v in ring:
            cpos += v.co
        cpos /= len(ring)
        c = bm.verts.new(cpos)
        for s in range(SECTION_SIDES):
            s2 = (s + 1) % SECTION_SIDES
            if flip:
                bm.faces.new((c, ring[s2], ring[s]))
            else:
                bm.faces.new((c, ring[s], ring[s2]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("CoilMesh")
    bm.to_mesh(mesh)
    bm.free()
    return mesh


def build_base_mesh():
    """Round base plate (24 seg) + 4 bolts, merged, one metal material."""
    bm = bmesh.new()

    def add_cylinder(cx, cy, z0, r, h, seg):
        bot = [bm.verts.new((cx + r * math.cos(2 * math.pi * i / seg),
                             cy + r * math.sin(2 * math.pi * i / seg), z0))
               for i in range(seg)]
        top = [bm.verts.new((cx + r * math.cos(2 * math.pi * i / seg),
                             cy + r * math.sin(2 * math.pi * i / seg),
                             z0 + h)) for i in range(seg)]
        bc = bm.verts.new((cx, cy, z0))
        tc = bm.verts.new((cx, cy, z0 + h))
        for i in range(seg):
            j = (i + 1) % seg
            bm.faces.new((bot[i], bot[j], top[j], top[i]))
            bm.faces.new((bc, bot[j], bot[i]))
            bm.faces.new((tc, top[i], top[j]))

    add_cylinder(0, 0, 0, BASE_R, BASE_H, 24)
    for k in range(4):
        ang = math.pi / 4 + k * math.pi / 2
        add_cylinder(BOLT_RING_R * math.cos(ang),
                     BOLT_RING_R * math.sin(ang),
                     BASE_H, BOLT_R, BOLT_H, 8)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("BaseMesh")
    bm.to_mesh(mesh)
    bm.free()
    return mesh


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument("--out-dir", required=True)
    args = ap.parse_args(argv)

    fresh_scene()
    red = make_pbr("SpringRed", RED, roughness=0.4, metallic=0.1)
    metal = make_pbr("SpringMetal", METAL, roughness=0.35, metallic=0.8)
    root = new_root("Spring")
    coil = link_mesh("Coil", build_coil_mesh(), red, root)
    base = link_mesh("Base", build_base_mesh(), metal, root)

    stats = {
        "model": "Spring (N2)",
        "sample_authority": "fig.1/2/4/5/6; open coil top, round grey "
                            "base + 4 bolts, no top pad (fig.1 wooden top "
                            "pad is the single outlier, not followed)",
        "scale_game_per_blender": SCALE,
        "origin": "bottom centre (z=0 = ground)",
        "dimensions_game": {"base_radius": 45, "coil_radius": 30,
                            "coil_turns": TURNS,
                            "total_height": round((BASE_H + COIL_H) * SCALE, 1)},
        "materials": [
            {"name": "SpringRed", "type": "solid PBR", "rgb": list(RED),
             "roughness": 0.4, "metallic": 0.1},
            {"name": "SpringMetal", "type": "solid PBR", "rgb": list(METAL),
             "roughness": 0.35, "metallic": 0.8},
        ],
        "textures": 0,
        "texture_source": "none embedded — solid PBR; v4 texture family "
                          "not needed (metal/red are plain colours)",
        "dedup": "0 embedded textures; nothing to dedup",
        "draw_calls_estimate": 2,
        "draw_calls_budget": 3,
        "triangles_budget": 3000,
        "compression_note": "no bones; squash via node scaleY at runtime "
                            "(prototype check-report §6.5); base stays put "
                            "because origin is the bottom centre",
    }
    finish(args.out_dir, "spring-n2", [coil, base], stats)


if __name__ == "__main__":
    main()
