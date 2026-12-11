#!/usr/bin/env python3
"""Environment decor N9–N15 — Level 1 scene production.

Sample authority: fig.1/2/4/5/6/7.
- Grass tufts: long pointed blades in small clusters (fig.2/4/6).
- Rocks: grey faceted rounded boulders, some with a moss cap (fig.2/4).
- Trees: round-crown (ball canopy on brown trunk, fig.1/7) and pine
  (stacked cones, fig.7 right panel).
- Flowers: white daisy + yellow flower, low ground-hugging heads with
  5–6 petals + coloured centre, no stem (reads at game distance;
  samples show them as small colour dots on the grass).
- Mushroom: red cap + cream stem, white dots (fig.1/fig.5).
- Clover: 4 flat leaves (fig.2/4/5).
All solid PBR, flat-shaded, low-poly. Origin: bottom centre (z=0).

Usage: blender -b --python build_decor.py -- --out-dir <dir>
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

GREEN_BRIGHT = (110, 190, 80)
GREEN_DARK = (85, 165, 70)
ROCK_GREY = (150, 150, 155)
MOSS = (110, 160, 90)
TRUNK = (140, 100, 65)
CROWN = (140, 195, 110)
PINE = (110, 175, 105)
PETAL_WHITE = (250, 250, 245)
PETAL_YELLOW = (250, 205, 70)
CENTRE_YELLOW = (250, 210, 60)
CENTRE_ORANGE = (240, 150, 50)
CAP_ORANGE_BROWN = (180, 120, 60)  # LINE A v2: orange-brown cap, NOT red.
# Replaces v1 CAP_RED (215,60,50). Hue moves red (~8 deg) -> orange-brown
# (~33 deg), R-G gap 198 -> 60: warm autumn tone kept, but the cap no
# longer competes with the spring red (228,30,30) / flag red (228,30,30),
# honouring the user rule "red only for springs and the finish flag".
# Cream stem + white dots and all geometry are unchanged.
CREAM = (245, 235, 215)
CLOVER = (90, 175, 85)


def pbr(name, rgb, rough=0.9, metal=0.0):
    m = make_pbr(name, rgb, roughness=rough, metallic=metal)
    m["rgb_srgb"] = rgb
    m["rough"] = rough
    m["metal"] = metal
    return m


def build_one(out_dir, stem, model_label, authority, meshes_mats,
              dims, dc_est):
    reset_scene_objects()
    root = new_root(stem)
    objs = []
    mats_meta = []
    for mesh, mat, obj_name in meshes_mats:
        objs.append(link_mesh(obj_name, mesh, mat, root))
    # material list (dedupe by name, keep order; mat may be a list)
    seen = []
    for _, mat, _ in meshes_mats:
        for m in (mat if isinstance(mat, list) else [mat]):
            if m.name not in seen:
                seen.append(m.name)
                mats_meta.append({"name": m.name, "type": "solid PBR",
                                  "rgb": list(m["rgb_srgb"]),
                                  "roughness": m["rough"],
                                  "metallic": m["metal"]})
    stats = {
        "model": model_label,
        "sample_authority": authority,
        "scale_game_per_blender": SCALE,
        "origin": "bottom centre (z=0 = ground)",
        "dimensions_game": dims,
        "materials": mats_meta,
        "textures": 0,
        "texture_source": "none embedded — solid PBR (plan §6.3: organic "
                          "decor prefers Blender geometry + solid PBR; "
                          "v4 grass/dirt/rock textures are the terrain "
                          "family and are NOT re-embedded here)",
        "dedup": "0 embedded textures; nothing to dedup",
        "draw_calls_estimate": dc_est,
        "triangles_budget": 3000,
    }
    finish(out_dir, stem, objs, stats)


def blade_mesh(stem, blades, h_min_g, h_max_g, lean, seed):
    """Cluster of tapered 4-sided blades (2-segment bend)."""
    rng = random.Random(seed)
    bm = bmesh.new()
    for _ in range(blades):
        ang = rng.uniform(0, 2 * math.pi)
        h = rng.uniform(h_min_g, h_max_g) / SCALE
        r0 = rng.uniform(0.02, 0.045)
        tilt = rng.uniform(0, lean)
        dx, dy = math.cos(ang) * tilt, math.sin(ang) * tilt
        bx, by = rng.uniform(-0.06, 0.06), rng.uniform(-0.06, 0.06)
        # base quad -> mid quad -> tip
        def ring(cx, cy, z, s):
            return [bm.verts.new((cx + s * math.cos(a),
                                  cy + s * math.sin(a), z))
                    for a in (0, math.pi / 2, math.pi, 3 * math.pi / 2)]
        b0 = ring(bx, by, 0, r0)
        b1 = ring(bx + dx * 0.5, by + dy * 0.5, h * 0.6, r0 * 0.55)
        tip = bm.verts.new((bx + dx, by + dy, h))
        bc = bm.verts.new((bx, by, 0))
        for i in range(4):
            j = (i + 1) % 4
            bm.faces.new((b0[i], b0[j], b1[j], b1[i]))
            bm.faces.new((b1[i], b1[j], tip))
            bm.faces.new((bc, b0[j], b0[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(stem + "Mesh")
    bm.to_mesh(mesh)
    bm.free()
    return mesh


def rock_mesh(stem, r_g, flat_z, seed):
    rng = random.Random(seed)
    bm = bmesh.new()
    r = r_g / SCALE
    mat = __import__('mathutils').Matrix.Diagonal((r, r * 0.9, r * flat_z, 1.0))
    bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1.0, matrix=mat)
    # jitter verts for faceted boulder look
    for v in bm.verts:
        f = 1.0 + rng.uniform(-0.12, 0.12)
        v.co.x *= f
        v.co.y *= f
        v.co.z *= (1.0 + rng.uniform(-0.08, 0.08))
    # lift so the bottom sits at z=0
    mn = min(v.co.z for v in bm.verts)
    for v in bm.verts:
        v.co.z -= mn
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(stem + "Mesh")
    bm.to_mesh(mesh)
    bm.free()
    return mesh


def moss_cap_mesh(stem, r_g, seed, lift):
    rng = random.Random(seed)
    bm = bmesh.new()
    r = r_g / SCALE
    mat = __import__('mathutils').Matrix.Diagonal((r, r * 0.9, r * 0.35, 1.0))
    bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1.0, matrix=mat)
    for v in bm.verts:
        if v.co.z < 0:
            v.co.z = 0
        v.co.z += lift  # sit on the boulder top, slightly embedded
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(stem + "MossMesh")
    bm.to_mesh(mesh)
    bm.free()
    return mesh


def tree_meshes(stem, kind):
    """Returns (trunk_mesh, crown_mesh)."""
    bm = bmesh.new()
    if kind == "round":
        h, r = 60.0 / SCALE, 6.0 / SCALE
    else:
        h, r = 50.0 / SCALE, 5.0 / SCALE
    seg = 8
    bot = [bm.verts.new((r * math.cos(2 * math.pi * i / seg),
                         r * math.sin(2 * math.pi * i / seg), 0))
           for i in range(seg)]
    top = [bm.verts.new((r * 0.7 * math.cos(2 * math.pi * i / seg),
                         r * 0.7 * math.sin(2 * math.pi * i / seg), h))
           for i in range(seg)]
    bc = bm.verts.new((0, 0, 0))
    for i in range(seg):
        j = (i + 1) % seg
        bm.faces.new((bot[i], bot[j], top[j], top[i]))
        bm.faces.new((bc, bot[j], bot[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    trunk = bpy.data.meshes.new(stem + "TrunkMesh")
    bm.to_mesh(trunk)
    bm.free()

    bm2 = bmesh.new()
    if kind == "round":
        # 3-ball crown cluster (fig.1/fig.7 round-crown tree)
        for (cx, cy, cz, cr) in ((0, 0, 95, 42), (-30, 12, 78, 28),
                                 (28, -10, 80, 26)):
            m = __import__('mathutils').Matrix.Translation(
                (cx / SCALE, cy / SCALE, cz / SCALE)) @ \
                __import__('mathutils').Matrix.Diagonal(
                    (cr / SCALE, cr / SCALE, cr / SCALE, 1.0))
            bmesh.ops.create_icosphere(bm2, subdivisions=1, radius=1.0,
                                       matrix=m)
    else:
        # 3 stacked cones (fig.7 pine)
        for (cz, cr, ch) in ((70, 34, 55), (105, 26, 50), (135, 18, 45)):
            ring = []
            seg2 = 7
            for i in range(seg2):
                a = 2 * math.pi * i / seg2
                ring.append(bm2.verts.new((cr / SCALE * math.cos(a),
                                           cr / SCALE * math.sin(a),
                                           cz / SCALE)))
            tip = bm2.verts.new((0, 0, (cz + ch) / SCALE))
            cen = bm2.verts.new((0, 0, cz / SCALE))
            for i in range(seg2):
                j = (i + 1) % seg2
                bm2.faces.new((ring[i], ring[j], tip))
                bm2.faces.new((cen, ring[j], ring[i]))
    bmesh.ops.recalc_face_normals(bm2, faces=bm2.faces)
    crown = bpy.data.meshes.new(stem + "CrownMesh")
    bm2.to_mesh(crown)
    bm2.free()
    return trunk, crown


def flower_mesh(stem, petal_rgb, centre_rgb, seed):
    """Ground-hugging flower head: 6 flat petals + centre dome.
    Two material slots (petals 0, centre 1) on ONE mesh -> 2 DC."""
    rng = random.Random(seed)
    bm = bmesh.new()
    # petals: flattened low spheres arranged in a ring
    for k in range(6):
        ang = 2 * math.pi * k / 6
        px, py = math.cos(ang) * 0.075, math.sin(ang) * 0.075
        m = __import__('mathutils').Matrix.Translation((px, py, 0.02)) @ \
            __import__('mathutils').Matrix.Diagonal((0.075, 0.045, 0.02, 1.0))
        vs_before = len(bm.verts)
        bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1.0, matrix=m)
        for f in bm.faces:
            if all(v.index >= vs_before for v in f.verts):
                f.material_index = 0
    # centre dome
    m = __import__('mathutils').Matrix.Translation((0, 0, 0.035)) @ \
        __import__('mathutils').Matrix.Diagonal((0.05, 0.05, 0.03, 1.0))
    vs_before = len(bm.verts)
    bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1.0, matrix=m)
    for f in bm.faces:
        if all(v.index >= vs_before for v in f.verts):
            f.material_index = 1
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(stem + "Mesh")
    bm.to_mesh(mesh)
    bm.free()
    return mesh


def mushroom_meshes(stem):
    """Cap (red) + stem+dots (cream, one material)."""
    bm = bmesh.new()
    # cap: squashed hemisphere (Translation @ Diagonal: translate first
    # in local space, then scale — the reverse order shrinks the offset)
    m = __import__('mathutils').Matrix.Translation((0, 0, 16 / SCALE)) @ \
        __import__('mathutils').Matrix.Diagonal(
            (14 / SCALE, 14 / SCALE, 9 / SCALE, 1.0))
    bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1.0, matrix=m)
    for v in list(bm.verts):
        if v.co.z < 16 / SCALE:
            v.co.z = 16 / SCALE
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    cap = bpy.data.meshes.new(stem + "CapMesh")
    bm.to_mesh(cap)
    bm.free()

    bm2 = bmesh.new()
    seg = 8
    r, h = 5.0 / SCALE, 16.0 / SCALE
    bot = [bm2.verts.new((r * math.cos(2 * math.pi * i / seg),
                          r * math.sin(2 * math.pi * i / seg), 0))
           for i in range(seg)]
    top = [bm2.verts.new((r * 0.85 * math.cos(2 * math.pi * i / seg),
                          r * 0.85 * math.sin(2 * math.pi * i / seg), h))
           for i in range(seg)]
    bc = bm2.verts.new((0, 0, 0))
    for i in range(seg):
        j = (i + 1) % seg
        bm2.faces.new((bot[i], bot[j], top[j], top[i]))
        bm2.faces.new((bc, bot[j], bot[i]))
    # 4 white dots on the cap (cream material, merged with stem mesh)
    for (dx, dy) in ((7, 4), (-6, 6), (-8, -3), (4, -7)):
        m = __import__('mathutils').Matrix.Translation(
            (dx / SCALE, dy / SCALE, 24 / SCALE)) @ \
            __import__('mathutils').Matrix.Diagonal(
                (2.5 / SCALE, 2.5 / SCALE, 1.2 / SCALE, 1.0))
        bmesh.ops.create_icosphere(bm2, subdivisions=1, radius=1.0, matrix=m)
    bmesh.ops.recalc_face_normals(bm2, faces=bm2.faces)
    stem_mesh = bpy.data.meshes.new(stem + "StemMesh")
    bm2.to_mesh(stem_mesh)
    bm2.free()
    return cap, stem_mesh


def clover_mesh(stem):
    bm = bmesh.new()
    for k in range(4):
        ang = 2 * math.pi * k / 4 + math.pi / 4
        px, py = math.cos(ang) * 0.07, math.sin(ang) * 0.07
        m = __import__('mathutils').Matrix.Translation((px, py, 0.015)) @ \
            __import__('mathutils').Matrix.Diagonal((0.07, 0.07, 0.012, 1.0))
        bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1.0, matrix=m)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(stem + "Mesh")
    bm.to_mesh(mesh)
    bm.free()
    return mesh


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument("--out-dir", required=True)
    args = ap.parse_args(argv)
    out = args.out_dir

    auth_g = "fig.2/4/6: long pointed grass blades in small clusters."
    auth_r = "fig.2/4: grey faceted rounded boulder."
    auth_t = "fig.1/7: round-crown tree / fig.7: pine."
    auth_f = "fig.1/2/4/5: small 5-6 petal flower, colour dot on grass."
    auth_m = ("fig.1/5 shape (red-cap white-dot mushroom in the samples); "
              "LINE A v2 recolours the cap orange-brown per the user rule "
              "'red only for springs and the finish flag' — geometry, stem "
              "and dots unchanged.")
    auth_c = "fig.2/4/5: 4-leaf clover."

    build_one(out, "grass-tuft-a", "Grass tuft A (N9)", auth_g,
              [(blade_mesh("grass-tuft-a", 5, 20, 30, 0.25, 1),
                pbr("GrassBright", GREEN_BRIGHT), "Tuft")],
              {"blades": 5, "height": "20-30"}, dc_est=1)
    build_one(out, "grass-tuft-b", "Grass tuft B (N9)", auth_g,
              [(blade_mesh("grass-tuft-b", 3, 26, 34, 0.35, 2),
                pbr("GrassDark", GREEN_DARK), "Tuft")],
              {"blades": 3, "height": "26-34"}, dc_est=1)
    build_one(out, "rock-a", "Rock A (N12)", auth_r,
              [(rock_mesh("rock-a", 26, 0.7, 3),
                pbr("RockGrey", ROCK_GREY), "Rock")],
              {"diameter": "~52"}, dc_est=1)
    # rock-b: same boulder + moss cap sitting on top (boulder top is at
    # ~30*0.7/SCALE*2 = 0.69 Blender units; cap lifts to 0.60, embedded)
    rb = rock_mesh("rock-b", 30, 0.7, 4)
    mc = moss_cap_mesh("rock-b", 22, 4, lift=0.60)
    build_one(out, "rock-b", "Rock B with moss (N12)", auth_r,
              [(rb, pbr("RockGrey", ROCK_GREY), "Rock"),
               (mc, pbr("MossGreen", MOSS), "MossCap")],
              {"diameter": "~60", "moss": "cap on top"}, dc_est=2)
    for stem, label, kind, h in (("tree-round", "Round-crown tree (N13)",
                                  "round", "~170"),
                                 ("tree-pine", "Pine tree (N13)",
                                  "pine", "~180")):
        trunk, crown = tree_meshes(stem, kind)
        build_one(out, stem, label, auth_t,
                  [(trunk, pbr("TrunkBrown", TRUNK, rough=0.95), "Trunk"),
                   (crown, pbr("CrownGreen" if kind == "round" else "PineGreen",
                               CROWN if kind == "round" else PINE), "Crown")],
                  {"height": h}, dc_est=2)
    for stem, label, prgb, crgb, seed in [
            ("flower-daisy", "Daisy, white (N10)", PETAL_WHITE,
             CENTRE_YELLOW, 5),
            ("flower-yellow", "Yellow flower (N10)", PETAL_YELLOW,
             CENTRE_ORANGE, 6)]:
        fm = flower_mesh(stem, prgb, crgb, seed)
        centre_name = "CentreYellow" if "daisy" in stem else "CentreOrange"
        centre_rgb = CENTRE_YELLOW if "daisy" in stem else CENTRE_ORANGE
        build_one(out, stem, label, auth_f,
                  [(fm, [pbr("Petal", prgb),
                         pbr(centre_name, centre_rgb)], "Flower")],
                  {"diameter": "~18"}, dc_est=2)
    cap, stem_m = mushroom_meshes("mushroom-v2")
    build_one(out, "mushroom-v2", "Orange-brown-cap mushroom (N11 v2)", auth_m,
              [(cap, pbr("MushroomOrangeBrown", CAP_ORANGE_BROWN, rough=0.6), "Cap"),
               (stem_m, pbr("MushroomCream", CREAM), "StemDots")],
              {"height": "~25"}, dc_est=2)
    build_one(out, "clover", "Clover (N10)", auth_c,
              [(clover_mesh("clover"), pbr("CloverGreen", CLOVER), "Clover")],
              {"diameter": "~18"}, dc_est=1)


if __name__ == "__main__":
    main()
