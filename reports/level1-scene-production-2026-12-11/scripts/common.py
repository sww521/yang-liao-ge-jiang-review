#!/usr/bin/env python3
"""Shared helpers for level1 scene production builds (Blender 4.0.2 headless).

Conventions (same as v21 prototype props):
- SCALE = 60.71 game units per Blender unit; Blender x = game x,
  Blender y = game depth, Blender z = game up; origin = bottom centre
  for ground-standing props.
- All new GLBs embed ZERO textures (solid PBR only): the v4 texture
  family (grass/dirt/rock/wood) is delivered as shared files under
  assets/textures/ for Cocos-side shared materials, never duplicated
  inside a new GLB. See assets-manifest.md for the dedup record.
- Flat shading everywhere (low-poly cartoon, matches the 7 samples).
- Emission Strength kept at exactly 1.0 when used, so the glTF
  exporter writes plain emissiveFactor with NO KHR extension.
"""
import hashlib
import json
import math
import os

import bpy

SCALE = 60.71


def srgb_to_linear(c):
    c = c / 255.0
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def lin(rgb):
    return tuple(srgb_to_linear(c) for c in rgb)


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def make_pbr(name, rgb, roughness=0.9, metallic=0.0,
             emission_rgb=None, alpha=None):
    """Principled BSDF solid colour. emission_rgb enables emission at
    strength exactly 1.0 (no glTF extension). alpha<1 -> transparent."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    l = lin(rgb)
    bsdf.inputs["Base Color"].default_value = (l[0], l[1], l[2], 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission_rgb is not None:
        e = lin(emission_rgb)
        bsdf.inputs["Emission Color"].default_value = (e[0], e[1], e[2], 1.0)
        bsdf.inputs["Emission Strength"].default_value = 1.0
    if alpha is not None:
        bsdf.inputs["Alpha"].default_value = alpha
        try:
            mat.surface_render_method = 'DITHERED'
        except Exception:
            pass
        mat.blend_method = 'BLEND'
    return mat


def new_root(name):
    root = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(root)
    return root


def link_mesh(name, mesh, mat, parent):
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    if mat is not None:
        mats = mat if isinstance(mat, list) else [mat]
        for m in mats:
            obj.data.materials.append(m)
    if parent is not None:
        obj.parent = parent
    for p in mesh.polygons:
        p.use_smooth = False
    return obj


def mesh_stats(objects):
    """Return (total_tris, per-object tris, bbox min/max/size in Blender
    units, bbox size in game units)."""
    total = 0
    per = {}
    mins = [1e9] * 3
    maxs = [-1e9] * 3
    for obj in objects:
        if obj.type != 'MESH':
            continue
        obj.data.calc_loop_triangles()
        n = len(obj.data.loop_triangles)
        per[obj.name] = n
        total += n
        for v in obj.data.vertices:
            w = obj.matrix_world @ v.co
            for i in range(3):
                mins[i] = min(mins[i], w[i])
                maxs[i] = max(maxs[i], w[i])
    size = [round(maxs[i] - mins[i], 4) for i in range(3)]
    return {
        "triangles": total,
        "triangles_per_object": per,
        "bbox_min_blender": [round(v, 4) for v in mins],
        "bbox_max_blender": [round(v, 4) for v in maxs],
        "bbox_size_blender": size,
        "bbox_size_game": [round(s * SCALE, 2) for s in size],
    }


def finish(out_dir, stem, deliverables, stats_extra):
    """Save .blend, export selected deliverables as .glb, write stats json.
    deliverables: list of mesh objects to export (root empties excluded).
    Returns the stats dict."""
    os.makedirs(out_dir, exist_ok=True)
    bpy.ops.object.select_all(action='DESELECT')
    for o in deliverables:
        o.select_set(True)
    bpy.context.view_layer.objects.active = deliverables[0]

    stats = mesh_stats(deliverables)
    stats.update(stats_extra)

    blend_path = os.path.join(out_dir, stem + ".blend")
    glb_path = os.path.join(out_dir, stem + ".glb")
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)
    bpy.ops.export_scene.gltf(
        filepath=glb_path,
        export_format='GLB',
        export_yup=True,
        export_apply=True,
        export_materials='EXPORT',
        export_animations=False,
        export_texcoords=True,
        export_normals=True,
        export_skins=False,
        export_morph=False,
        export_cameras=False,
        export_lights=False,
        use_selection=True,
    )
    stats["blend"] = blend_path
    stats["glb"] = glb_path
    stats["blend_bytes"] = os.path.getsize(blend_path)
    stats["glb_bytes"] = os.path.getsize(glb_path)
    stats["glb_sha256"] = sha256(glb_path)
    with open(os.path.join(out_dir, stem + "-stats.json"), "w") as f:
        json.dump(stats, f, indent=2, ensure_ascii=False)
    print("BUILT:", stem, "tris", stats["triangles"],
          "glb", stats["glb_bytes"], "B",
          "sha", stats["glb_sha256"][:12])
    return stats


def fresh_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def reset_scene_objects():
    """Delete all objects in the current scene WITHOUT wiping datablocks.
    Use between assets in one script run: meshes built before this call
    (passed in as arguments) survive as orphan data and are linked right
    after. (read_factory_settings would destroy them.)"""
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)


def jittered_cone(name, radius, height, segments, z_base, jitter=0.12,
                  seed=1):
    """Low-poly faceted cone (apex top) with deterministic radial jitter
    on the base ring. Returns a bmesh-free mesh via primitive + edits."""
    import bmesh
    import random
    rng = random.Random(seed)
    bm = bmesh.new()
    base = []
    for i in range(segments):
        ang = 2 * math.pi * i / segments
        r = radius * (1.0 + rng.uniform(-jitter, jitter))
        base.append(bm.verts.new((r * math.cos(ang), r * math.sin(ang),
                                  z_base)))
    apex = bm.verts.new((0.0, 0.0, z_base + height))
    bottom = bm.verts.new((0.0, 0.0, z_base))
    for i in range(segments):
        j = (i + 1) % segments
        bm.faces.new((base[i], base[j], apex))
        bm.faces.new((bottom, base[j], base[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    return mesh
