# 尘土配方 dust-recipe.md

**目的**：供渲染线在动作 `.blend` 里一步步重建本线尘土效果。全部数值为 `dust-test.blend`（2026-12-11 02:36 保存版）的实测值，不是建议值。Blender 4.0.2，单位米、Z 朝上，24 fps。

**来源**：V2.1 `.blend` 原件 `fluffy-sheep-v2.1.blend`（1,354,000 B，SHA-256 `e976ab39…`）复制后改名 `dust-test.blend`；原件不动，羊模型、骨骼、动作一律不改。

---

## 1. 场景（先建这 4 样，原文件里都没有）

| 对象 | 操作 | 数值 |
|---|---|---|
| 地面 `Ground` | `Add > Mesh > Plane`，尺寸 10×10 | 位置 `(0, -1.1, 0)`；材质 `GroundMat`：Principled，Base Color `(0.42, 0.52, 0.30)`，Roughness `1.0` |
| 地面碰撞 | 选中 Ground，`Add Modifier > Collision` | Damping `0.2`，Friction `0.2`，不要勾 `Kill Particles` |
| 相机 `DustCam` | `Add > Camera`，Lens `35 mm` | 位置 `(2.5, -4.8, 1.9)`，朝向目标点 `(0, -1.1, 0.25)`（用 Track To 或手动旋转对准） |
| 太阳光 `DustSun` | `Add > Light > Sun`，Energy `3.0` | 位置 `(3, -2, 6)`，旋转 `(50°, 0, 25°)` |
| 世界 `DustWorld` | World 用节点，Background | 颜色 `(0.88, 0.91, 0.94)`，Strength `1.0` |

场景帧范围 `1–96`（4 秒），帧率 24。

## 2. 实例小体（粒子渲染成的“ puff”）

两个对象，做法相同，只换材质：

1. `Add > Mesh > Ico Sphere`，Radius `1.0`，位置 `(5, 5, -5)`（扔到镜头外）。
2. 核对面数：**20 面、12 顶点**（二十面体）。若得到 80 面，把 Subdivisions 改为 `0`。
3. 全选面设 Smooth Shading（右键 `Shade Smooth`）。
4. `hide_render = True`（源物体本身不渲染，实例照常渲染——这一点已验证）。
5. `DustPuff_Core` 挂材质 `DustMat_Core`；`DustPuff_Halo` 挂材质 `DustMat_Halo`。

## 3. 发射器（两个圆盘，放在羊脚下地面）

| 发射器 | 位置 | 尺寸 |
|---|---|---|
| `DustEmitter_Takeoff`（起跳） | `(0, 0, 0.02)` | Circle，Radius `0.45`，Vertices `24`，Fill Type `NGON` |
| `DustEmitter_Landing`（落地） | `(0, -2.2, 0.02)` | 同上 |

- 起跳点 `(0, 0)` = 羊静止站位；落地点 `(0, -2.2)` = 沿羊面朝方向（-Y）前跳 **2.2 m**，这是常规跳跃摆位、不是动作线实测值。动作线定下真实跳跃距离后，把落地点移到真实落地点（高度仍 `z=0.02`，半径仍 `0.45`），落地爆发帧改为真实落地帧。
- **关键**：发射器 `hide_render` 必须为 `False`。Blender 4.0 里发射器物体隐藏渲染会连同它的粒子一起隐藏（本线实测：隐藏时画面完全没有尘土）。
- 发射器圆盘本身不能出现在画面里：给它材质 `DustEmitterMat`——节点只有 `Transparent BSDF → Material Output`，`blend_method = BLEND`，Viewport Display 颜色 Alpha `0`。

## 4. 四个粒子系统（每处两层，分层是“柔软云团”的关键）

在发射器上 `Add Modifier > Particle System`，Type `Emitter`，其余按下表逐项填。`Render > Render As` 选 `Object`，`Instance Object` 选对应小体，勾 `Scale`（`use_scale_instance`）和 `Rotation`。

| 系统 | 发射器 | 数量 | Seed | 发射帧 | 寿命（帧） | 寿命随机 | 大小 | 大小随机 |
|---|---|---|---|---|---|---|---|---|
| `Dust_Takeoff_Core` | 起跳 | 300 | 7 | 1–5 | 48（2.0 s） | 0.35 | 0.055 | 0.55 |
| `Dust_Takeoff_Halo` | 起跳 | 150 | 11 | 1–6 | 60（2.5 s） | 0.35 | 0.14 | 0.55 |
| `Dust_Landing_Core` | 落地 | 350 | 21 | 37–41 | 48（2.0 s） | 0.35 | 0.06 | 0.55 |
| `Dust_Landing_Halo` | 落地 | 180 | 33 | 37–42 | 60（2.5 s） | 0.35 | 0.15 | 0.55 |

速度与物理（四个系统通用值，只列不同的两项）：

| 系统 | Normal | Tangent | Factor Random | Brownian | Drag | Damping | Gravity（Effector Weights） |
|---|---|---|---|---|---|---|---|
| Takeoff_Core | 0.60 | 2.0 | 0.5 | 0.40 | 0.15 | 0.15 | 0.10 |
| Takeoff_Halo | 0.40 | 2.6 | 0.5 | 0.45 | 0.25 | 0.15 | 0.08 |
| Landing_Core | 0.55 | 2.1 | 0.5 | 0.40 | 0.15 | 0.15 | 0.10 |
| Landing_Halo | 0.40 | 2.7 | 0.5 | 0.45 | 0.25 | 0.15 | 0.08 |

其余统一：`Emit From = Face`，`Distribution = Jittered`，`Use Even Distribution = On`，Physics `Newtonian`，Mass `1.0`。落地爆发帧 37 = 起跳后 36 帧（1.5 s 腾空）；若动作线腾空时间不同，落地两系统的发射帧整体平移，帧宽（核心 5 帧、外围 6 帧）不变。

**为什么是这些数**：第一版 Drag 0.6–0.9 + 地面摩擦 0.9 时粒子在约第 12 帧就基本停住（实测平均速度 f12 0.32 → f24 0.03 m/s，平均半径只扩到 0.44 m）。改成上表后，平均半径 f2 0.33 m → f24 0.57 m，最大半径约 1.05 m，f24 平均速度仍有 0.15 m/s 在缓慢爬行，平均高度 0.05–0.10 m 贴地——拖尾连贯、地面滞留同时成立。

## 5. 材质节点（两层共用同一节点结构，只换年龄曲线峰值）

每个尘土材质的节点图（按连线顺序建）：

```
Particle Info --Age--> Math(DIVIDE) <--Lifetime-- Particle Info
Math.Value --> ColorRamp_AGE.Fac
Layer Weight.Facing --> ColorRamp_EDGE.Fac
ColorRamp_AGE.Color --\ 
                       Math(MULTIPLY) --> Mix Shader.Fac
ColorRamp_EDGE.Color -/
Transparent BSDF --> Mix Shader.Shader(上)
Principled BSDF  --> Mix Shader.Shader(下)
Mix Shader --> Material Output.Surface
```

- Principled：Base Color `(0.97, 0.96, 0.93)`，Roughness `1.0`。
- 年龄曲线 `ColorRamp_AGE`（横轴 = 年龄/寿命，纵轴 = 不透明度），Core 与 Halo 只有数值不同：

| 位置 | Core | Halo |
|---|---|---|
| 0.00 | 0.00 | 0.00 |
| 0.06 | 0.62 | 0.30 |
| 0.35 | 0.53 | 0.25 |
| 0.65 | 0.28 | 0.14 |
| 0.90 | 0.00 | 0.00 |
| 1.00 | 0.00 | 0.00 |

- 边缘柔化曲线 `ColorRamp_EDGE`（横轴 = Layer Weight 的 Facing，Blend `0.5`），两层相同：`0.00→0.00，0.35→0.55，0.70→0.90，1.00→1.00`。作用是让每个小球中心实、边缘虚，叠起来才像云而不是一堆硬球。
- 原理说明（不是“调大一点”）：不透明度 = 年龄曲线 × 边缘曲线；粒子出生后约 6% 寿命内快速显形，之后缓慢衰减，90% 寿命处归零。

## 6. 渲染设置（有两处不按默认会直接翻车）

- 引擎 `Cycles`，Device `CPU`，Samples `24`，Denoise `Off`，分辨率 `640×360`。
- **关键**：`Render Properties > Light Paths > Max Bounces = 64`，`Transparent Max Bounces = 64`。默认透明反弹只有 8 次，相机射线穿过重叠的透明小球堆超过 8 层就直接返回黑色——本线实测：默认 8 次时消散末期的尘土在画面上是一团黑斑（与太阳无关，关掉太阳光黑斑仍在）；改成 64 次后黑斑消失，消散末期只剩淡淡白雾。代价：6 张静帧渲染时间从约 54 秒涨到约 4.5 分钟。
- 烘焙：`Particle Properties > Cache > Bake All Dynamics`（或 `bpy.ops.ptcache.bake_all(bake=True)`），帧 1–96。改粒子数/速度/寿命后必须先 `Free Bake` 再重烘；只改材质不用重烘。
- 静帧验证帧（已出图）：`4`（起跳爆发）、`16`（起跳扩散）、`34`（起跳滞留）、`40`（落地爆发）、`56`（落地扩散）、`84`（落地消散末）。

## 7. 运动预览（Workbench，3 秒）

- 引擎切 `BLENDER_WORKBENCH`，Shading Light `STUDIO`，Color Type `MATERIAL`，分辨率 `480×270`，帧 `1–72`，渲染动画出 PNG 序列，再用 ffmpeg 合成：`ffmpeg -framerate 24 -i wb_f%04d.png -c:v libx264 -pix_fmt yuv420p dust_preview_workbench_3s.mp4`。
- 本机原来没有 `libEGL.so.1`，Workbench 会直接崩溃（EEVEE 同样原因不可用）。已装：`libegl-mesa0 25.2.8-0ubuntu0.24.04.5` + `libegl1 1.7.0-1build1`（archive.ubuntu.com 直接下载 .deb，`dpkg -i`；注意本机 mesa 栈是 25.2.8，主源 24.0.5 版会因 libgbm1 版本冲突装不上）。装完后 Workbench 可跑，但仍有 EGL 警告，不影响出图。
- Workbench 局限（必须写进验收说明）：它不算 shader 节点，年龄透明衰减在预览里**看不到**——粒子显示为实心灰白小球，寿命结束时突然消失。预览只能证明运动轨迹连贯、扩散贴地；透明度衰减以 Cycles 静帧为准。

## 8. 重建后核对清单（逐项打勾才算重建成功）

1. Ico 小体面数 20，Smooth Shading 已开，`hide_render=True`。
2. 发射器 `hide_render=False`，挂 `DustEmitterMat`，画面里看不到圆盘。
3. 四个系统数量/帧/寿命/种子与 §4 表逐项一致；烘焙完成（时间轴拖动时粒子位置稳定）。
4. `Transparent Max Bounces = 64`（不是默认 8）。
5. 渲染 f84：落地点只剩淡淡白雾，没有黑斑；渲染 f16：起跳点是柔软白云，不是硬球堆。
6. 若跳跃距离/腾空时间与 §3、§4 不同：只改落地点位置与落地发射帧，其余不动。
