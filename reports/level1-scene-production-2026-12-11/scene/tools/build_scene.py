#!/usr/bin/env python3
"""Build the Level 1 full scene in Blender (headless, 4.0.2).

Reads scene/level1-layout.json, imports each GLB at scale 1.0 (native
Blender units already equal logic/60.71), wraps each instance in an Empty
named after the instance, and saves scene/level1-full-scene.blend.

Rules enforced here:
- Originals are never modified: GLBs are only IMPORTED (data copied into
  the .blend); the .blend therefore embeds copies. Re-run this script to
  refresh after any asset change. No test-project / formal-project file
  is touched, and no Cocos scene or Prefab is created on Linux.
- Floater B is a procedural grey box (scheme 4), not a model swap.
- Sheep V2.1 is a visual stand-in only (rest pose, no action).
- FX instances are static preview stand-ins only.

Usage:
  blender -b --python scene/tools/build_scene.py
"""
import bpy
import json
import math
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
SCENE_DIR = os.path.dirname(HERE)
LAYOUT_PATH = os.path.join(SCENE_DIR, "level1-layout.json")
BLEND_PATH = os.path.join(SCENE_DIR, "level1-full-scene.blend")

t0 = time.time()


def log(msg):
    print(f"[build_scene] {msg}", flush=True)


with open(LAYOUT_PATH, encoding="utf-8") as f:
    layout = json.load(f)

# ---- clean scene ----
bpy.ops.wm.read_factory_settings(use_empty=True)

# ---- world: sky blue, same as CameraRig SKY_BLUE (135,206,235) ----
world = bpy.data.worlds.new("Sky")
world.use_nodes = True
bg = world.node_tree.nodes["Background"]
bg.inputs["Color"].default_value = (135 / 255, 206 / 255, 235 / 255, 1.0)
bg.inputs["Strength"].default_value = 1.0
bpy.context.scene.world = world

# ---- lights: dual directional (plan §8.2), no new light types ----
def make_sun(name, energy, rotation_deg):
    sun = bpy.data.lights.new(name, type="SUN")
    sun.energy = energy
    obj = bpy.data.objects.new(name, sun)
    bpy.context.scene.collection.objects.link(obj)
    obj.rotation_euler = tuple(math.radians(a) for a in rotation_deg)
    return obj

# Main sun from the front-top-right (camera side), casts shadows.
make_sun("Sun_Main", 3.0, (50, 0, 30))
# Fill sun from the back-top-left, weaker, no shadow (softens backsides).
fill = make_sun("Sun_Fill", 1.0, (115, 0, -140))
fill.data.use_shadow = False

# ---- layer collections (plan §4 L0–L7) ----
layer_names = {
    "L0": "L0_Sky_Far",
    "L1": "L1_FarView",
    "L2": "L2_Terrain",
    "L3": "L3_Floaters",
    "L4": "L4_Props",
    "L5": "L5_Sheep",
    "L6": "L6_Decor",
    "L7": "L7_FX",
}
collections = {}
for layer, cname in layer_names.items():
    coll = bpy.data.collections.new(cname)
    bpy.context.scene.collection.children.link(coll)
    collections[layer] = coll


def set_active_collection(coll):
    layer_coll = bpy.context.view_layer.layer_collection.children[coll.name]
    bpy.context.view_layer.active_layer_collection = layer_coll


def import_instance(inst):
    """Import one GLB and wrap its root objects in an Empty at the target."""
    coll = collections[inst["layer"]]
    set_active_collection(coll)
    bpy.ops.object.select_all(action="DESELECT")
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=inst["source_glb"])
    imported = [o for o in bpy.data.objects if o not in before]
    if not imported:
        raise RuntimeError(f"import produced no objects: {inst['id']}")
    # Sheep: hold the bind pose (no animation action driving it).
    for o in imported:
        if o.type == "ARMATURE" and o.animation_data:
            o.animation_data.action = None
    empty = bpy.data.objects.new(inst["name"], None)
    coll.objects.link(empty)
    empty.empty_display_type = "PLAIN_AXES"
    empty.empty_display_size = 0.5
    for o in imported:
        if o.parent is None:
            o.parent = empty
    loc = inst["blender"]
    empty.location = (loc["x"], loc["y"], loc["z"])
    empty.rotation_euler[2] = math.radians(inst["rotation_z_deg"])
    s = inst["scale"]
    empty.scale = (s, s, s)
    return len(imported)


def make_greybox(inst):
    """Floater B placeholder: procedural grey box, 160x120x240 logic."""
    coll = collections[inst["layer"]]
    bpy.ops.mesh.primitive_cube_add(size=1.0)
    obj = bpy.context.active_object
    obj.name = inst["name"]
    # Cube of size 1 -> scale to half-extents (logic/60.71)/2 per axis.
    obj.scale = (160 / 60.71 / 2, 240 / 60.71 / 2, 120 / 60.71 / 2)
    loc = inst["blender"]
    obj.location = (loc["x"], loc["y"], loc["z"])
    mat = bpy.data.materials.new("Greybox_Mat")
    mat.use_nodes = True
    mat.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.5, 0.5, 0.5, 1.0)
    mat.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.9
    obj.data.materials.append(mat)
    # Move from whichever collection it landed in into the layer collection.
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    coll.objects.link(obj)
    return 1


counts = {}
for inst in layout["instances"]:
    if inst["source_glb"] is None:
        n = make_greybox(inst)
    else:
        n = import_instance(inst)
    counts[inst["id"]] = n
    log(f"{inst['id']:22s} {inst['asset'] or 'GREYBOX':18s} -> {inst['name']} ({n} objects)")

# ---- save ----
bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)
elapsed = time.time() - t0
log(f"saved {BLEND_PATH}")
log(f"instances={len(layout['instances'])} objects={len(bpy.data.objects)} "
    f"meshes={len(bpy.data.meshes)} materials={len(bpy.data.materials)} "
    f"images={len(bpy.data.images)} elapsed={elapsed:.1f}s")
