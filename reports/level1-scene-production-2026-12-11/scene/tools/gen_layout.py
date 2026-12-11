#!/usr/bin/env python3
"""Generate scene/level1-layout.json — the single source of truth for the
Level 1 full-scene Blender assembly (2026-12-11, scene assembly line).

Sources (read-only, never modified here):
- FIRST_LEVEL_V2 in assets/scripts/core/first-level.ts (test project)
- scene3d-layout.ts levelModelPlacements() — the 17 existing instances
- level1-asset-inventory-2026-12-11.md App. A/B (measured GLB tables)
- assets-manifest.md §1 (24 new GLBs, measured)
- level1-complete-3d-scene-plan-2026-12-10.md §4 layers, App. A coords

Coordinate mapping (Blender units = logic / 60.71):
- Blender X = logic x / 60.71
- Blender Z = logic y / 60.71 (up; GLB origins are bottom-center, min.y = 0,
  except star N4 whose origin is its centre)
- Blender Y = depth: gameplay plane Y = 0; background negative Y
  (Cocos z maps 1:1 to Blender Y: far z < 0 -> far Y < 0)
- All GLB imports at scale 1.0 (native Blender units already equal
  logic/60.71 — verified: ground-v4 bbox width 6.58 u = 400 logic).
"""
import json, os

S = 60.71
PROD = os.path.expanduser("~/workspace/goals/yang-liao-ge-jiang-mini-game/hidden_files/level1-scene-production-2026-12-11")
TEST_L1 = os.path.expanduser("~/workspace/cocos/yang-liao-ge-jiang-v2-sheep-test/assets/resources/level1")
V21 = os.path.expanduser("~/workspace/goals/yang-liao-ge-jiang-mini-game/hidden_files/v21-prototype-2026-12-11")

def b(x, y, z=0.0):
    """logic (x, y, depth) -> Blender (x, y, z).

    Depth sign: the game camera sits on the -Y side in Blender (see
    render_shots.py: camera at Y=-D looking toward +Y), so background
    (Cocos z < 0, far) maps to Blender Y > 0, i.e. Y = -depth/60.71.
    """
    return [round(x / S, 4), round(-z / S, 4), round(y / S, 4)]

# asset key -> (relative source path, tris, meshes, materials)
A = {
    "ground-v4":       (f"{TEST_L1}/ground-v4.glb", 1980, 6, 11),
    "ground-140":      (f"{TEST_L1}/ground-140.glb", 792, 6, 11),
    "ground-240":      (f"{TEST_L1}/ground-240.glb", 1280, 6, 11),
    "ground-360":      (f"{TEST_L1}/ground-360.glb", 1784, 6, 11),
    "ground-thin-240": (f"{TEST_L1}/ground-thin-240.glb", 1176, 6, 11),
    "floater-a-v4":    (f"{TEST_L1}/floater-a-v4.glb", 1688, 7, 10),
    "floater-140":     (f"{TEST_L1}/floater-140.glb", 1570, 7, 10),
    "crate-v4":        (f"{TEST_L1}/crate-v4.glb", 632, 1, 5),
    "stone-pillar-n1": (f"{PROD}/assets/01-pillar/stone-pillar-n1.glb", 744, 2, 2),
    "star-n4":         (f"{PROD}/assets/01-star/star-n4.glb", 100, 1, 1),
    "spring-n2":       (f"{PROD}/assets/03-spring/spring-n2.glb", 1316, 2, 2),
    "finish-flag-n3":  (f"{PROD}/assets/03-flag/finish-flag-n3.glb", 400, 2, 2),
    "checkpoint-n5":   (f"{PROD}/assets/03-checkpoint/checkpoint-n5.glb", 73, 2, 2),
    "mountain-near":   (f"{PROD}/assets/02-sky/mountain-near.glb", 35, 2, 2),
    "mountain-mid":    (f"{PROD}/assets/02-sky/mountain-mid.glb", 40, 2, 2),
    "mountain-far":    (f"{PROD}/assets/02-sky/mountain-far.glb", 36, 1, 1),
    "cloud-small":     (f"{PROD}/assets/02-sky/cloud-small.glb", 400, 1, 1),
    "cloud-medium":    (f"{PROD}/assets/02-sky/cloud-medium.glb", 560, 1, 1),
    "cloud-large":     (f"{PROD}/assets/02-sky/cloud-large.glb", 720, 1, 1),
    "grass-tuft-a":    (f"{PROD}/assets/04-decor/grass-tuft-a.glb", 80, 1, 1),
    "grass-tuft-b":    (f"{PROD}/assets/04-decor/grass-tuft-b.glb", 48, 1, 1),
    "flower-daisy":    (f"{PROD}/assets/04-decor/flower-daisy.glb", 140, 1, 2),
    "flower-yellow":   (f"{PROD}/assets/04-decor/flower-yellow.glb", 140, 1, 2),
    "clover":          (f"{PROD}/assets/04-decor/clover.glb", 80, 1, 1),
    "mushroom":        (f"{PROD}/assets/04-decor/mushroom.glb", 184, 2, 2),
    "rock-a":          (f"{PROD}/assets/04-decor/rock-a.glb", 20, 1, 1),
    "rock-b":          (f"{PROD}/assets/04-decor/rock-b.glb", 40, 2, 2),
    "tree-round":      (f"{PROD}/assets/04-decor/tree-round.glb", 84, 2, 2),
    "tree-pine":       (f"{PROD}/assets/04-decor/tree-pine.glb", 66, 2, 2),
    "blob-shadow":     (f"{PROD}/assets/06-fx/blob-shadow-preview.glb", 32, 1, 1),
    "parabola":        (f"{PROD}/assets/06-fx/parabola-preview.glb", 368, 2, 2),
    "dust-puff":       (f"{PROD}/assets/06-fx/dust-puff-preview.glb", 480, 1, 1),
    "sheep-v21":       (f"{V21}/sheep-v21/fluffy-sheep-v2.1.glb", 5932, 29, 5),
}

instances = []
def add(id_, name, asset, lx, ly, depth=0.0, rot_z=0.0, scale=1.0,
        module="", layer="", status="", cocos="", note=""):
    path, tris, meshes, mats = A[asset]
    bx, by, bz = b(lx, ly, depth)
    instances.append({
        "id": id_, "name": name, "asset": asset,
        "source_glb": path, "module": module, "layer": layer,
        "logic": {"x": lx, "y": ly, "depth": depth},
        "blender": {"x": bx, "y": by, "z": bz},
        "rotation_z_deg": rot_z, "scale": scale,
        "tris": tris, "meshes": meshes, "materials": mats,
        "dc_estimate_materials": mats,
        "status": status, "cocos": cocos, "note": note,
    })

EXIST = "existing: scene3d-layout.ts levelModelPlacements()"
NEW = "new: not in test project; data + steps only, no code written"

# ---- L2 terrain: 10 instances (bottomY = top - height) ----
for i, x in enumerate((200, 600, 1000, 1400)):
    add(f"terrain-g1-{i}", f"G1_Terrain_{i}", "ground-v4", x, -60,
        module="1-terrain", layer="L2", status=EXIST,
        cocos="level1/ground-v4 Prefab (to be created in Creator); terrain[0] part %d" % i)
add("terrain-g2-0", "G2_Terrain", "ground-140", 1670, -20,
    module="1-terrain", layer="L2", status=EXIST,
    cocos="level1/ground-140 Prefab (to be created); terrain[1]")
add("terrain-g3-0", "G3_Terrain_Thin", "ground-thin-240", 1860, 180,
    module="1-terrain", layer="L2", status=EXIST,
    cocos="level1/ground-thin-240 Prefab (to be created); terrain[2] thin")
add("terrain-g4-0", "G4_Terrain", "ground-240", 1860, -60,
    module="1-terrain", layer="L2", status=EXIST,
    cocos="level1/ground-240 Prefab (to be created); terrain[3]")
add("terrain-g5-0", "G5_Terrain", "ground-v4", 2200, -60,
    module="1-terrain", layer="L2", status=EXIST,
    cocos="level1/ground-v4 Prefab (to be created); terrain[4]")
add("terrain-g6-0", "G6_Terrain", "ground-v4", 3320, -60,
    module="1-terrain", layer="L2", status=EXIST,
    cocos="level1/ground-v4 Prefab (to be created); terrain[5]")
add("terrain-g7-0", "G7_Terrain_FlagHill", "ground-360", 3780, 120,
    module="1-terrain", layer="L2", status=EXIST,
    cocos="level1/ground-360 Prefab (to be created); terrain[6]")

# ---- L3 floaters (bottomY = y - 120) ----
add("floater-a", "Floater_A", "floater-a-v4", 2540, 0,
    module="1-terrain", layer="L3", status=EXIST,
    cocos="level1/floater-a-v4 Prefab (to be created); floaters[0]")
add("floater-c", "Floater_C", "floater-a-v4", 2840, 0,
    module="1-terrain", layer="L3", status=EXIST,
    cocos="level1/floater-a-v4 Prefab (to be created); floaters[2]")
add("floater-d", "Floater_D", "floater-140", 3050, 40,
    module="1-terrain", layer="L3", status=EXIST,
    cocos="level1/floater-140 Prefab (to be created); floaters[3]")
# Floater B: greybox placeholder (scheme 4: keep greybox, no model swap
# until Bug1 concludes). NOT a GLB import — procedural grey box.
instances.append({
    "id": "floater-b-greybox", "name": "Floater_B_Greybox", "asset": None,
    "source_glb": None, "module": "1-terrain", "layer": "L3",
    "logic": {"x": 2840, "y": 100, "depth": 0},
    "blender": {"x": round(2840 / S, 4), "y": 0.0, "z": round(160 / S, 4)},
    "rotation_z_deg": 0.0, "scale": 1.0, "tris": 12, "meshes": 1,
    "materials": 1, "dc_estimate_materials": 1,
    "status": "greybox-placeholder: floater B stays greybox per plan §1.3 / scheme 4 (Bug1 undecided); procedural box 160x120x240 logic, centre y=160",
    "cocos": "no Prefab; syncFloaters greybox node as today",
    "note": "B sits directly above C (same x, 100 logic higher); visual layering B/C not yet done (plan R6)",
})

# ---- L4 props ----
for i, (x, y) in enumerate(((450, 60), (950, 60), (1930, 220), (3380, 60))):
    add(f"crate-{i+1}", f"Crate_{i+1}", "crate-v4", x, y,
        module="3-props", layer="L4", status=EXIST,
        cocos="level1/crate-v4 Prefab (to be created); mechanisms crate #%d" % i)
add("stone-pillar", "StonePillar_N1", "stone-pillar-n1", 620, 60,
    module="3-props", layer="L4", status=NEW,
    cocos="proposed level1/stone-pillar-n1 Prefab; mechanisms stone (620,60)",
    note="GLB height 124.86 logic (measured) vs spec 120 — 4.86 over, chamfer")
for i, (x, y) in enumerate(((1480, 40), (2370, 40), (3480, 40))):
    add(f"spring-{i+1}", f"Spring_S{i+1}", "spring-n2", x, y,
        module="3-props", layer="L4", status=NEW,
        cocos="proposed level1/spring-n2 Prefab, instanced x3; mechanisms spring #%d" % i,
        note="base bottom at y=40 per level data, 20 logic below ground top 60 — same as greybox (base spans 40..60); metal base disc hidden, red coil shows 60..96")
add("finish-flag", "FinishFlag_N3", "finish-flag-n3", 3760, 240,
    module="3-props", layer="L4", status=NEW,
    cocos="proposed level1/finish-flag-n3 Prefab; flag (3760,240)",
    note="pure-red RECTANGLE waving flag per sample fig.5 (asset production); inventory records triangle per fig.1/2/5 — UNRESOLVED, see report §unresolved-1")
add("star", "Star_N4", "star-n4", 1670, 180,
    module="3-props", layer="L4", status=NEW,
    cocos="proposed level1/star-n4 Prefab; star (1670,180) centre-origin",
    note="no rotation: the star's front face points to Blender -Y, which is the game-camera side")
for nm, (x, y) in (("A", (1260, 60)), ("B", (2340, 60)), ("C", (3050, 160))):
    add(f"checkpoint-{nm}", f"Checkpoint_{nm}", "checkpoint-n5", x, y,
        module="3-props", layer="L4", status=NEW,
        cocos="proposed level1/checkpoint-n5 Prefab, instanced x3; checkpoints %s" % nm,
        note="NEW DESIGN (mint ground ring + small flag): no checkpoint shape exists in the 7 sample images — [design pending user/ChatGPT confirmation]")

# ---- L5 sheep (visual focus only; V2.1 is a Blender stand-in here) ----
add("sheep-spawn", "Sheep_Spawn_V21", "sheep-v21", 120, 60,
    module="5-sheep", layer="L5",
    status="visual-stand-in only: fluffy-sheep V2.1 GLB placed at spawn (120,60) at true scale; V2.1 is NOT approved for the game and is NOT wired into any project here",
    cocos="none: game still runs V2.0; V2.1 route A/B unapproved",
    note="sheep faces +X (travel direction), as in-game; sample images show it 3/4 facing camera — artistic licence in samples, not copied")

# ---- L0/L1 background: mountains (3 layers) + clouds ----
# Instance scale < 1.0 is a LAYOUT choice (assets untouched): produced
# mountain heights are 620/470/400 logic, too tall to sit at L0/L1 depth
# unscaled; scaled so peaks read as distant low hills per samples.
for i, x in enumerate((300, 1400, 2500, 3600)):
    add(f"mountain-far-{i+1}", f"Mountain_Far_{i+1}", "mountain-far", x, 0,
        depth=-1500, scale=0.5, module="2-sky", layer="L0", status=NEW,
        cocos="proposed level1/mountain-far Prefab (3D background; see unresolved-3: plan §6.3 says 2D parallax, this build uses 3D per task brief)")
for i, x in enumerate((800, 2000, 3200)):
    add(f"mountain-mid-{i+1}", f"Mountain_Mid_{i+1}", "mountain-mid", x, 0,
        depth=-1100, scale=0.45, module="2-sky", layer="L0", status=NEW,
        cocos="proposed level1/mountain-mid Prefab (3D background; see unresolved-3)")
for i, x in enumerate((500, 1600, 2800, 3700)):
    add(f"mountain-near-{i+1}", f"Mountain_Near_{i+1}", "mountain-near", x, 0,
        depth=-730, scale=0.4, module="2-sky", layer="L1", status=NEW,
        cocos="proposed level1/mountain-near Prefab (3D background; see unresolved-3)")
for i, (asset, x, y, depth) in enumerate((
        ("cloud-small", 500, 420, -800), ("cloud-medium", 1200, 380, -900),
        ("cloud-large", 1900, 520, -1000), ("cloud-small", 2600, 480, -800),
        ("cloud-medium", 3300, 450, -900), ("cloud-large", 3800, 400, -1000))):
    add(f"cloud-{i+1}", f"Cloud_{i+1}", asset, x, y, depth=depth,
        module="2-sky", layer="L0", status=NEW,
        cocos="proposed level1/%s Prefab; drift is program behaviour, not in scene" % asset)

# ---- L1 far trees (behind the gameplay plane) ----
for i, (asset, x, y) in enumerate((
        ("tree-round", 400, 60), ("tree-pine", 1200, 60), ("tree-round", 1800, 60),
        ("tree-pine", 2600, 0), ("tree-round", 3000, 0))):
    add(f"fartree-{i+1}", f"FarTree_{i+1}", asset, x, y, depth=-300,
        module="2-sky", layer="L1", status=NEW,
        cocos="proposed level1/%s Prefab; background layer, no collision" % asset)

# ---- L6 foreground decor (on ground tops; clear of crates/springs/
#      pillar/checkpoints/spawn/parabola path) ----
decor = [
    ("grass-tuft-a", 250, 60), ("grass-tuft-b", 800, 60), ("grass-tuft-a", 1100, 60),
    ("grass-tuft-b", 1350, 60), ("grass-tuft-a", 1700, 100), ("grass-tuft-b", 1800, 220),
    ("grass-tuft-a", 2100, 60), ("grass-tuft-b", 2300, 60), ("grass-tuft-a", 3200, 60),
    ("grass-tuft-b", 3450, 60), ("grass-tuft-a", 3650, 240), ("grass-tuft-b", 3850, 240),
    ("flower-daisy", 300, 60), ("flower-yellow", 700, 60), ("flower-daisy", 1000, 60),
    ("flower-yellow", 1250, 60), ("flower-daisy", 1650, 100), ("flower-yellow", 2050, 60),
    ("flower-daisy", 2250, 60), ("flower-yellow", 3150, 60), ("flower-daisy", 3300, 60),
    ("flower-yellow", 3700, 240),
    ("clover", 200, 60), ("clover", 600, 60), ("clover", 900, 60),
    ("clover", 1500, 60), ("clover", 2200, 60), ("clover", 3400, 60),
    ("mushroom", 550, 60), ("mushroom", 1150, 60), ("mushroom", 2150, 60),
    ("mushroom", 3250, 60),
    ("rock-a", 350, 60), ("rock-a", 850, 60), ("rock-a", 1300, 60), ("rock-a", 3150, 60),
    ("rock-b", 1780, 60), ("rock-b", 2050, 60), ("rock-b", 3350, 60), ("rock-b", 3900, 240),
]
for i, (asset, x, y) in enumerate(decor):
    add(f"decor-{i+1:02d}", f"Decor_{i+1:02d}_{asset}", asset, x, y,
        module="4-decor", layer="L6", status=NEW,
        cocos="proposed level1/%s Prefab, instanced; no collision, must not block sheep/crate/floater/parabola" % asset,
        note="mushroom keeps the SAMPLE red cap — tension with user rule 'red only for springs and finish flag', see report §unresolved-2" if asset == "mushroom" else "")

# ---- L7 FX preview instances (Blender preview ONLY — do not import to Cocos;
#      runtime shadow/parabola/dust are 2D textures + particles per plan §8.3) ----
add("fx-blob-shadow", "FX_BlobShadow_Sheep", "blob-shadow", 120, 60,
    module="6-fx", layer="L7",
    status="preview-only: static GLB stand-in for the N7 runtime blob shadow; DO NOT import to Cocos",
    cocos="none: N7 is a 256x256 radial-gradient PNG + program scaling (see assets/06-fx/README-cocos-integration.md)",
    note="placed 0.02 u above ground top so it does not z-fight")
add("fx-parabola", "FX_Parabola_Sheep", "parabola", 120, 60,
    module="6-fx", layer="L7",
    status="preview-only: static GLB stand-in for the N8 drag-time parabola; DO NOT import to Cocos",
    cocos="none: N8 is program-drawn dotted arc + landing ring, shown only while dragging",
    note="arc spans +318 logic x / +155 logic y from the sheep; static pose only, runtime behaviour unverified")
for i, x in enumerate((40, 70, 95)):
    add(f"fx-dust-{i+1}", f"FX_DustPuff_{i+1}", "dust-puff", x, 62,
        module="6-fx", layer="L7",
        status="preview-only: static GLB stand-in for formal dust particles; DO NOT import to Cocos",
        cocos="none: formal dust is a particle prefab (D-line life-feel sample is separate work, not this line)",
        note="trailing puffs behind the sheep at spawn; static low-poly puffs only — the fading trail is particle behaviour and is NOT proven by a still image")

layout = {
    "meta": {
        "title": "Level 1 full 3D scene — layout data (Blender assembly)",
        "date": "2026-12-11",
        "level": "FIRST_LEVEL_V2 《第一次犟起来》",
        "level_size_logic": {"width": 3960, "height": 640},
        "unit_scale": S,
        "mapping": "Blender X = logic x / 60.71; Blender Z = logic y / 60.71 (up); Blender Y = -depth / 60.71 (gameplay plane 0; background positive Y, away from the game camera which sits at -Y — this keeps image-right = +X, same as Cocos)",
        "sources": [
            "first-level.ts FIRST_LEVEL_V2 (read-only)",
            "scene3d-layout.ts levelModelPlacements() (read-only)",
            "level1-asset-inventory-2026-12-11.md App. A/B (measured)",
            "assets-manifest.md §1 (measured)",
            "level1-complete-3d-scene-plan-2026-12-10.md §4, App. A",
        ],
        "camera_game": {"y_logic": 560, "z_logic": 560, "pitch_deg": 42, "fov_deg": 50, "aspect": "1280x720"},
        "notes": [
            "Gaps [1980,2000], [2400,3120], [3520,3600] are by design (fall = respawn); the scene does NOT fill them.",
            "Floater B is a greybox placeholder (scheme 4), not a model swap.",
            "FX instances (blob-shadow / parabola / dust) are Blender preview stand-ins only.",
            "Sheep V2.1 is a Blender visual stand-in only; the game still uses V2.0 and V2.1 is unapproved.",
        ],
    },
    "level_tables": {
        "terrains": [
            {"id": "G1", "x0": 0, "x1": 1600, "top": 60},
            {"id": "G2", "x0": 1600, "x1": 1740, "top": 100},
            {"id": "G3", "x0": 1740, "x1": 1980, "top": 220, "thin": True},
            {"id": "G4", "x0": 1740, "x1": 1980, "top": 60},
            {"id": "G5", "x0": 2000, "x1": 2400, "top": 60},
            {"id": "G6", "x0": 3120, "x1": 3520, "top": 60},
            {"id": "G7", "x0": 3600, "x1": 3960, "top": 240},
        ],
        "mechanisms": [
            {"kind": "crate", "x": 450, "y": 60, "hp": 1},
            {"kind": "stone", "x": 620, "y": 60},
            {"kind": "crate", "x": 950, "y": 60, "hp": 1},
            {"kind": "spring", "x": 1480, "y": 40, "angle": 80, "power": 700},
            {"kind": "crate", "x": 1930, "y": 220, "hp": 1},
            {"kind": "spring", "x": 2370, "y": 40, "angle": 80, "power": 700},
            {"kind": "crate", "x": 3380, "y": 60, "hp": 1},
            {"kind": "spring", "x": 3480, "y": 40, "angle": 75, "power": 780},
        ],
        "checkpoints": [
            {"id": "A", "x": 1260, "y": 60, "groundId": "ground-1"},
            {"id": "B", "x": 2340, "y": 60, "groundId": "ground-2-far"},
            {"id": "C", "x": 3050, "y": 160, "groundId": "floater-D"},
        ],
        "floaters": [
            {"id": "A", "x": 2540, "y": 120, "width": 160, "amp": 0, "period": 3},
            {"id": "B", "x": 2840, "y": 220, "width": 160, "amp": 80, "period": 3},
            {"id": "C", "x": 2840, "y": 120, "width": 160, "amp": 0, "period": 3},
            {"id": "D", "x": 3050, "y": 160, "width": 140, "amp": 0, "period": 3},
        ],
        "star": {"x": 1670, "y": 180, "radius": 60},
        "flag": {"x": 3760, "y": 240, "radius": 55},
        "start": {"x": 120, "y": 60},
        "gaps_by_design": [[1980, 2000], [2400, 3120], [3520, 3600]],
        "zones": [
            {"id": 1, "name": "起步草原", "x0": 0, "x1": 1600},
            {"id": 2, "name": "弹跳机关区", "x0": 1600, "x1": 2400},
            {"id": 3, "name": "浮岛跨越区", "x0": 2400, "x1": 3120},
            {"id": 4, "name": "终点挑战区", "x0": 3120, "x1": 3960},
        ],
    },
    "instances": instances,
}

out = os.path.join(PROD, "scene", "level1-layout.json")
with open(out, "w", encoding="utf-8") as f:
    json.dump(layout, f, ensure_ascii=False, indent=2)
n = len(instances)
tris = sum(i["tris"] for i in instances)
dc = sum(i["dc_estimate_materials"] for i in instances)
print(f"instances={n} tris={tris} dc_materials_est={dc} -> {out}")
from collections import Counter
print(Counter(i["module"] for i in instances))
print(Counter(i["layer"] for i in instances))
