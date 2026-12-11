#!/usr/bin/env python3
"""FX N7/N8 — blob shadow + parabola preview (Level 1 scene production).

Sample authority: fig.2 (pale yellow-white dotted arc + landing dot),
fig.4 (white dotted arc to the thin platform), fig.3 (soft dark
ellipse blob shadow under the sheep on the floater), fig.6 (42-degree
follow-camera single frame; camera Y=560, Z=560, FOV 50 — NO R1
push-in: R1 is NOT approved, the previews use the existing follow
camera only).

These are RUNTIME PROCEDURAL effects, not baked models:
- Blob shadow (N7): a flat ellipse under the sheep, scaled + faded by
  sheep height (plan §8.3). The .glb here is a STATIC PREVIEW OBJECT
  (one ellipse at rest size) so the shape/colour can be checked; the
  runtime behaviour lives in drop-shadow-parabola.ts.
- Parabola preview (N8): dotted arc + landing ring. The .glb is a
  STATIC PREVIEW INSTANCE (one sampled arc); the runtime draws the arc
  from live launch parameters in drop-shadow-parabola.ts.
The .ts file is a REFERENCE implementation only — it is NOT wired into
the test project and touches no engine code (see 06-fx/README).

Usage: blender -b --python build_fx.py -- --out-dir <dir>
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

SHADOW_RGB = (20, 20, 20)
DOT_RGB = (255, 244, 200)    # pale yellow-white dots (fig.2)
RING_RGB = (255, 255, 255)


def blob_mesh():
    """Flat ellipse, rx 40 / ry 30 game units (sheep radius 34), 32 seg."""
    bm = bmesh.new()
    seg = 32
    rx, ry = 40.0 / SCALE, 30.0 / SCALE
    ring = [bm.verts.new((rx * math.cos(2 * math.pi * i / seg),
                          ry * math.sin(2 * math.pi * i / seg), 0.0))
            for i in range(seg)]
    c = bm.verts.new((0, 0, 0))
    for i in range(seg):
        j = (i + 1) % seg
        bm.faces.new((c, ring[i], ring[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("BlobShadowMesh")
    bm.to_mesh(mesh)
    bm.free()
    return mesh


def parabola_meshes():
    """Dotted arc: 16 low-poly spheres along a parabola from (0,0,0) to
    (300,0,0) game units, apex 150; plus a flat landing ring at the end.
    Arc lies in the XZ plane (game x / game up)."""
    bm = bmesh.new()
    x0, x1, apex = 0.0, 300.0 / SCALE, 150.0 / SCALE
    n = 16
    for k in range(n):
        t = k / (n - 1)
        x = x0 + (x1 - x0) * t
        z = apex * 4 * t * (1 - t) + 0.02
        r = 4.0 / SCALE
        m = __import__('mathutils').Matrix.Translation((x, 0, z)) @ \
            __import__('mathutils').Matrix.Diagonal((r, r, r, 1.0))
        bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1.0, matrix=m)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    dots = bpy.data.meshes.new("ParabolaDotsMesh")
    bm.to_mesh(dots)
    bm.free()

    bm2 = bmesh.new()
    seg = 24
    ro, ri = 18.0 / SCALE, 14.0 / SCALE
    outer = [bm2.verts.new((x1 + ro * math.cos(2 * math.pi * i / seg),
                            ro * math.sin(2 * math.pi * i / seg), 0.005))
             for i in range(seg)]
    inner = [bm2.verts.new((x1 + ri * math.cos(2 * math.pi * i / seg),
                            ri * math.sin(2 * math.pi * i / seg), 0.005))
             for i in range(seg)]
    for i in range(seg):
        j = (i + 1) % seg
        bm2.faces.new((outer[i], outer[j], inner[j], inner[i]))
    bmesh.ops.recalc_face_normals(bm2, faces=bm2.faces)
    ring = bpy.data.meshes.new("LandingRingMesh")
    bm2.to_mesh(ring)
    bm2.free()
    return dots, ring


def dust_mesh():
    """One dust puff cluster: 6 overlapping flattened soft-white spheres
    of varying sizes, layered like the sprint dust in the samples
    (fig.1/2/5/6/7) and the user's 《羊羊大师》 reference — a fluffy
    white cloud, not a single hard ball. Static preview of ONE puff;
    the runtime spawns a trail of these (see TS)."""
    bm = bmesh.new()
    puffs = [(0, 0, 0.10, 0.22), (0.22, 0.06, 0.08, 0.16),
             (-0.20, 0.05, 0.07, 0.15), (0.08, -0.12, 0.06, 0.13),
             (-0.08, 0.12, 0.12, 0.12), (0.30, -0.08, 0.05, 0.10)]
    for (px, py, pz, r) in puffs:
        m = __import__('mathutils').Matrix.Translation((px, py, pz)) @ \
            __import__('mathutils').Matrix.Diagonal((r, r, r * 0.6, 1.0))
        bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1.0, matrix=m)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("DustPuffMesh")
    bm.to_mesh(mesh)
    bm.free()
    return mesh


TS_SOURCE = '''/**
 * Blob shadow (N7) + parabola preview (N8) — REFERENCE implementation.
 *
 * Status: reference only. NOT wired into the test project, NOT imported
 * by any engine file, touches no physics / collision / input / level
 * data. Copy into the project only after ChatGPT review + user approval.
 *
 * Conventions (plan appendix A, unchanged): gravity 1400 game units/s^2,
 * fixed step 1/60, sheep collision radius 34 (fluffy). Camera is the
 * EXISTING follow camera (Y=560, Z=560, ~42 deg, FOV 50); NO R1 push-in
 * is implemented or assumed here (R1 camera design is NOT approved).
 *
 * Sample authority: fig.2 dotted arc (pale yellow-white dots + landing
 * dot), fig.4 white dotted arc, fig.3 soft dark ellipse under the sheep.
 */

export interface Vec2 { x: number; y: number; }

/** Sample a jump parabola. v0: launch velocity (game units/s).
 *  Returns points from launch to landing (y back to launch height). */
export function sampleParabola(v0: Vec2, g = 1400, steps = 24): Vec2[] {
  const pts: Vec2[] = [];
  // time of flight back to launch height
  const tEnd = (2 * Math.max(v0.y, 0)) / g;
  if (tEnd <= 0) return [{ x: 0, y: 0 }];
  for (let i = 0; i <= steps; i++) {
    const t = (tEnd * i) / steps;
    pts.push({ x: v0.x * t, y: v0.y * t - 0.5 * g * t * t });
  }
  return pts;
}

/** Blob shadow under the sheep (N7, plan §8.3).
 *  height: sheep height above the ground it will land on (game units).
 *  Returns scale multiplier and opacity: higher -> bigger + fainter.
 *  Rest (height 0): scale 1.0, opacity 0.35 (matches the preview GLB). */
export function blobShadow(height: number): { scale: number; opacity: number } {
  const h = Math.max(0, height);
  const scale = 1 + Math.min(h / 400, 0.6);       // up to 1.6x at 240+
  const opacity = Math.max(0.35 - h / 1200, 0.12); // 0.35 -> 0.12 floor
  return { scale, opacity };
}

/** Parabola dot spacing for the drag preview (N8): dots every ~40 game
 *  units along the arc; the landing ring sits at the last sample. The
 *  preview is shown ONLY while dragging and hidden on release. */
export const PARABOLA_DOT_SPACING = 40;
export const PARABOLA_DOT_RADIUS = 4;
export const LANDING_RING_RADIUS = 18;

/** Sprint dust (user requirement, original words: "精致，而不是粗制滥造";
 *  reference: the user's 《羊羊大师》 video — soft, layered, fluffy
 *  white cloud with a coherent trailing fade, NOT a single hard ball
 *  or a rough '💨' emoji placeholder. ChatGPT has not ruled on dust;
 *  per the user's rule the requirement stands as written.
 *  Runtime: spawn one puff (shape/colour per dust-puff-preview.glb:
 *  6 overlapping flattened spheres) every ~90ms of sprint, each puff
 *  grows ~1.5x and fades to 0 over ~0.6s, trailing behind the sheep.
 *  The static GLB proves the puff SHAPE only; the trailing fade is a
 *  particle-system behaviour and is [not proven by a still image]. */
export const DUST_SPAWN_INTERVAL_MS = 90;
export const DUST_PUFF_LIFETIME_S = 0.6;
export const DUST_PUFF_GROWTH = 1.5;
export const DUST_PUFF_BASE_RADIUS = 13; // game units, largest sphere
'''

README = '''# 06-fx — 落点阴影 (N7) 与抛物线预览 (N8)

## 这是什么
运行时**程序化**效果，不是烘焙模型。样板依据：图 2（淡黄白虚线圆点弧 +
落点）、图 4（白色虚线弧落到薄高台）、图 3（羊脚下柔和深色椭圆阴影）、
图 6（现有跟随相机单帧：Y=560、Z=560、约 42°、FOV 50）。

## 交付物
| 文件 | 说明 |
|---|---|
| `blob-shadow-preview.glb` / `.blend` | 落点阴影静态预览件：椭圆 80×60（羊半径 34，阴影略大），黑色、透明度 0.35。只用于看形状/颜色，不进游戏。 |
| `parabola-preview.glb` / `.blend` | 抛物线静态预览件：16 个淡黄白圆点沿抛物线（0→300，顶点 150）+ 落点圈 r18。只用于看形态，不进游戏。 |
| `dust-puff-preview.glb` / `.blend` | 尘土单团静态预览件：6 个重叠扁球组成的蓬松白云团。用户质量标准原话“精致，而不是粗制滥造”，对照《羊羊大师》参考视频。只证明单团形状，拖尾渐隐是运行时粒子行为，静态图不能证明。 |
| `drop-shadow-parabola.ts` | Cocos 侧参考实现（纯函数：`sampleParabola` / `blobShadow` + 常量）。**未接入测试工程**，不 import 任何引擎文件，不碰物理/碰撞/输入/关卡数据。 |
| `*-preview.png` | 各一件的渲染预览图。 |

## Cocos 侧接入方式（供后续阶段，不在本轮执行）
1. 落点阴影：一个扁椭圆平面节点挂在羊下方（地面高度处，不跟羊升空），
   每帧按 `blobShadow(羊离地高度)` 改缩放与透明度：越高越大、越淡
   （静止时缩放 1.0、透明度 0.35；240 单位以上约 1.6 倍、透明度 0.12）。
   不开实时阴影（方案 §3.4 明确排除），不新增光源。
2. 抛物线预览：拖拽时才显示，松手消失。用 `sampleParabola(发射初速度)`
   采样 24 个点，按 `PARABOLA_DOT_SPACING=40` 摆小圆点（半径 4），
   落点处摆 `LANDING_RING_RADIUS=18` 的圈。只在拖拽时显示。
3. 镜头：**不做 R1 推近**——R1 六态相机设计未批准实施（ChatGPT 明确否决
   蓄力推近；飞行只跟随、落地不动、重生是唯一适合推近的时刻、通关推近、
   失败零打扰）。本预览与脚本一律按现有跟随相机呈现。
4. 装饰不得遮挡：落点阴影与抛物线在效果层（方案 L7），装饰（L6）摆位时
   须避开抛物线路径与落点圈，接入时目视核对。

## 未验证
- Cocos 内实际显示、Draw Call、帧率：[待 Windows 验证]。
- 羊在真实游戏距离下占屏高约 9%、虹膜仅 5.6 px，只能辨认“有脸有表情”，
  认不出表情——本预览不声称表情可读（阶段二缺口 2 保留）。
'''


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument("--out-dir", required=True)
    args = ap.parse_args(argv)
    out = args.out_dir

    # --- blob shadow preview ---
    fresh_scene()
    shadow_mat = make_pbr("BlobShadow", SHADOW_RGB, roughness=1.0,
                          metallic=0.0, alpha=0.35)
    root = new_root("BlobShadow")
    blob = link_mesh("BlobShadow", blob_mesh(), shadow_mat, root)
    finish(out, "blob-shadow-preview", [blob], {
        "model": "Blob shadow preview (N7, static preview object)",
        "sample_authority": "fig.3: soft dark ellipse under the sheep",
        "scale_game_per_blender": SCALE,
        "origin": "ellipse centre (z=0 = ground under the sheep)",
        "dimensions_game": {"ellipse": "80 x 60", "opacity": 0.35},
        "materials": [{"name": "BlobShadow", "type": "solid PBR, alpha 0.35",
                       "rgb": list(SHADOW_RGB), "roughness": 1.0,
                       "metallic": 0.0}],
        "textures": 0,
        "texture_source": "none — flat colour + alpha (plan §8.3)",
        "dedup": "0 embedded textures; nothing to dedup",
        "draw_calls_estimate": 1,
        "triangles_budget": 3000,
        "runtime": "procedural: scale/opacity from sheep height via "
                   "blobShadow() in drop-shadow-parabola.ts; this GLB is "
                   "preview-only and does NOT go into the game",
    })

    # --- parabola preview ---
    fresh_scene()
    dot_mat = make_pbr("ParabolaDot", DOT_RGB, roughness=0.6, metallic=0.0,
                       emission_rgb=DOT_RGB)
    ring_mat = make_pbr("LandingRing", RING_RGB, roughness=0.6, metallic=0.0,
                        emission_rgb=RING_RGB)
    root = new_root("ParabolaPreview")
    dots, ring = parabola_meshes()
    d_obj = link_mesh("ParabolaDots", dots, dot_mat, root)
    r_obj = link_mesh("LandingRing", ring, ring_mat, root)
    finish(out, "parabola-preview", [d_obj, r_obj], {
        "model": "Parabola preview (N8, static preview object)",
        "sample_authority": "fig.2 pale yellow-white dotted arc + landing "
                            "dot; fig.4 white dotted arc to thin platform",
        "scale_game_per_blender": SCALE,
        "origin": "launch point (0,0,0); arc spans x 0-300, apex 150",
        "dimensions_game": {"span": 300, "apex_height": 150,
                            "dot_radius": 4, "landing_ring_radius": 18},
        "materials": [
            {"name": "ParabolaDot", "type": "solid PBR + pale emission",
             "rgb": list(DOT_RGB), "roughness": 0.6, "metallic": 0.0},
            {"name": "LandingRing", "type": "solid PBR + pale emission",
             "rgb": list(RING_RGB), "roughness": 0.6, "metallic": 0.0},
        ],
        "textures": 0,
        "texture_source": "none — flat colours",
        "dedup": "0 embedded textures; nothing to dedup",
        "draw_calls_estimate": 2,
        "triangles_budget": 3000,
        "runtime": "procedural: sampleParabola() in "
                   "drop-shadow-parabola.ts; shown only while dragging; "
                   "this GLB is preview-only and does NOT go into the game",
    })

    with open(os.path.join(out, "drop-shadow-parabola.ts"), "w") as f:
        f.write(TS_SOURCE)
    with open(os.path.join(out, "README-cocos-integration.md"), "w") as f:
        f.write(README)

    # --- dust puff preview (user quality bar: 《羊羊大师》 reference) ---
    fresh_scene()
    dust_mat = make_pbr("DustWhite", (248, 247, 243), roughness=1.0,
                        metallic=0.0)
    root = new_root("DustPuff")
    puff = link_mesh("DustPuff", dust_mesh(), dust_mat, root)
    finish(out, "dust-puff-preview", [puff], {
        "model": "Dust puff preview (sprint dust, static preview object)",
        "sample_authority": "fig.1/2/5/6/7 fluffy white sprint dust + "
                            "user's 《羊羊大师》 reference video; user "
                            "original words: '精致，而不是粗制滥造'",
        "scale_game_per_blender": SCALE,
        "origin": "puff cluster centre",
        "dimensions_game": {"cluster": "~50 wide, largest sphere r13"},
        "materials": [{"name": "DustWhite", "type": "solid PBR",
                       "rgb": [248, 247, 243], "roughness": 1.0,
                       "metallic": 0.0}],
        "textures": 0,
        "texture_source": "none — flat colour",
        "dedup": "0 embedded textures; nothing to dedup",
        "draw_calls_estimate": 1,
        "triangles_budget": 3000,
        "runtime": "procedural particle: spawn per DUST_* constants in "
                   "drop-shadow-parabola.ts; this GLB proves puff shape "
                   "only — the trailing fade is [not proven by a still]",
    })
    print("WROTE:", os.path.join(out, "drop-shadow-parabola.ts"))
    print("WROTE:", os.path.join(out, "README-cocos-integration.md"))


if __name__ == "__main__":
    main()
