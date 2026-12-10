# 第一关美术资源制作阶段 1 补充复检报告

- 日期：2026-12-10
- 范围：关闭统一验收报告（`level1-stage1-acceptance-2026-12-09.md`）§9 中两个记录层面的缺口（ChatGPT 选定方案 B）
  - 缺口一：地面 240、地面 360 未做 Blender 重导入
  - 缺口二：地面 140/240/360 三件 stats JSON 缺少三个字段
- 结论先说：**两个缺口均已关闭，未发现模型问题。** 五个 GLB 的 SHA-256 重算与原值逐项一致，交付模型文件未动。
- 本报告结论仅限 Blender 侧复检，不等于 Cocos 导入验证、Draw Call 实测或真机验收。未经批准，不进入第一关接入阶段。
- 工作边界：未访问正式工程，未修改测试工程、源码、场景、物理、碰撞、关卡坐标、羊模型、Prefab、骨架、动画；未导入新模型到 Cocos；未覆盖任何 GLB、.blend、贴图、构建脚本、渲染图。仅改动三件 stats JSON（拷回）与统一验收报告文末修订记录及 §9 两处状态后缀。

## 1. 复检方法

- Blender：`~/workspace/tools/blender-4.0.2/blender-4.0.2-linux-x64/blender`（4.0.2），与上一轮一致。
- Blender 重导入复检：使用参数化主脚本 `~/workspace/films/yang-liao-ge-jiang/level1-art/ground/variants/verify_ground_variant.py`（与上一轮地面 140、薄板 240 复检同一方法：干净场景导入 GLB，核对包围盒、面数、材质、UV、退化面、孤立顶点、贴图复用；另核对 .blend 源文件同一组检查）。
- stats JSON 再生成：使用参数化主脚本 `build_ground_variant.py`（同一目录）重跑到临时目录，事后仅拷 stats JSON 回交付目录。主脚本会连带重建 .blend/.glb，全部输出均在临时目录内，未触交付目录。
- 标签口径：[实测] 为本次 Blender / 文件实测值；[待验证] 为须 Windows Creator / 真机验证项。

## 2. 新增 Blender 重导入复检：地面 240

- 复检输出：`/tmp/recheck-2026-12-10/verify_ground_240_recheck.json`（21,784 B，SHA-256 `3614d25343d79b5826a3f58648c62d82e3c5426ff855dafe1c1847c5c732b0f0`）
- 总体结论：**通过**。`overall_pass: true`，`glb_pass: true`，`blend_pass: true`，`textures_embedded_pass: true`；GLB 与 .blend 各 10 项检查全部通过（网格数量与名称、面数在预算内、包围盒误差在 1 游戏单位内、原点底面中心、材质匹配、UV 层存在、UV 密度与 v4 一致、网格完整性干净、静态无骨架无动作、无导入杂物）。
- 包围盒 [实测]：240.00×240.00×119.99 游戏单位，误差 x 0.00、y 0.00、z 0.01（容限 1.0）；Blender 单位 bbox_min [-1.9766, -1.9766, 0.0]、bbox_max [1.9766, 1.9766, 1.9764]、中心 [0.0, 0.0, 0.9882]；原点底面中心（min z = 0，中心 x=0、y=0），朝向与 v4 一致。
- 面数 [实测]：1280 tris（预算 5000），分项：GrassCap 152、DirtLayer 188、RockLayer 224、GrassBlades 540、SidePebbles 104、Daisies 72。
- 网格 / 子网格 / 材质 [实测]：6 网格（GrassCap、DirtLayer、RockLayer、GrassBlades、SidePebbles、Daisies）、11 primitives（GLB 直读）、11 材质。
- 材质 [实测]：11 个全部匹配。3 个贴图材质（Grass=grass-top-1024、Dirt=dirt-top-1024、Rock=rock-bottom-1024，节点已链接到 Base Color、贴图已打包、1024×1024、粗糙度 0.9/0.85/0.9）；8 个纯色材质 RGB 差值均为 0（GrassBlade [126,206,110]、GrassDark [104,182,88]、RockDark [96,68,44]、PebbleGrey [150,152,155]、PebbleBeige [198,178,140]、PebbleBrown [140,110,85]、FlowerWhite [250,250,245]、FlowerYellow [245,200,60]）。
- UV [实测]：三层均有 UV 层。UV 密度 18 项全部精确等于 v4 参考值：顶面 du/dx 0.1518、dv/dy 0.2530；侧面 dv/dz 草 4.0、泥土 1.6010、岩石 1.1136。UV 范围：GrassCap u [0.0, 1.0] v [-0.073, 1.037]；DirtLayer u [0.0, 0.992] v [-0.019, 1.0]；RockLayer u [-0.0, 0.97] v [0.0, 1.0]。
- 网格完整性 [实测]：焊接后边界边 0、退化面 0、孤立顶点 0。
- 贴图复用 [实测]：GLB 内嵌 3 张贴图，无外部 URI，合计 833,391 B；名称与字节数与 1024 原图逐项一致（grass-top-1024 501,794 B、dirt-top-1024 170,717 B、rock-bottom-1024 160,880 B）。
- 静态 [实测]：无骨架、无动作；无导入杂物。
- 文件核对 [实测]：.blend 1,578,272 B（SHA `b3c630fa3740090249da11817459a78481460837b800632b35112eb39da5a2d6`）、.glb 933,512 B（SHA `503722a2f6476049d88bac6d2308a14c9e207f6e0d778d8026c605546d2e196d`），与统一验收报告 §2 记录一致。

## 3. 新增 Blender 重导入复检：地面 360

- 复检输出：`/tmp/recheck-2026-12-10/verify_ground_360_recheck.json`（21,794 B，SHA-256 `e3d048eb93e1e3f756158e9522f1d560176e367e4fdff4bd0ee0976733ae90ad`）
- 总体结论：**通过**。`overall_pass: true`，`glb_pass: true`，`blend_pass: true`，`textures_embedded_pass: true`；GLB 与 .blend 各 10 项检查全部通过（检查项同 §2）。
- 包围盒 [实测]：360.00×240.00×119.99 游戏单位，误差 x 0.00、y 0.00、z 0.01（容限 1.0）；Blender 单位 bbox_min [-2.9649, -1.9766, 0.0]、bbox_max [2.9649, 1.9766, 1.9765]、中心 [0.0, 0.0, 0.9882]；原点底面中心（min z = 0，中心 x=0、y=0），朝向与 v4 一致。
- 面数 [实测]：1784 tris（预算 5000），分项：GrassCap 200、DirtLayer 244、RockLayer 288、GrassBlades 800、SidePebbles 144、Daisies 108。
- 网格 / 子网格 / 材质 [实测]：6 网格（同 §2 名称）、11 primitives（GLB 直读）、11 材质。
- 材质 [实测]：11 个全部匹配，取值与 §2 地面 240 相同（3 贴图材质已链接、已打包；8 纯色材质 RGB 差值均为 0）。
- UV [实测]：三层均有 UV 层。UV 密度 18 项全部精确等于 v4 参考值（du/dx 0.1518、dv/dy 0.2530；侧面 dv/dz 草 4.0、泥土 1.6010、岩石 1.1136）。UV 范围：GrassCap u [-0.0, 1.0] v [-0.066, 1.039]；DirtLayer u [-0.0, 0.992] v [-0.016, 1.0]；RockLayer u [-0.0, 0.97] v [0.0, 1.0]。
- 网格完整性 [实测]：焊接后边界边 0、退化面 0、孤立顶点 0。
- 贴图复用 [实测]：GLB 内嵌 3 张贴图，无外部 URI，合计 833,391 B；名称与字节数与 1024 原图逐项一致（同 §2）。
- 静态 [实测]：无骨架、无动作；无导入杂物。
- 文件核对 [实测]：.blend 1,607,004 B（SHA `c0baa80f150af71979056d1037b6ebe496cb6c16b52e21412b4355d2019c6844`）、.glb 968,736 B（SHA `13e02b6a97cad0d35c9ccf82695cbae2778a884f3944f9136498541171e7402d`），与统一验收报告 §2 记录一致。

## 4. stats JSON 再生成：地面 140 / 240 / 360

### 经过

- 使用当前参数化主脚本 `build_ground_variant.py`（47,557 B，SHA `a6bfa827b3436941b490b988531a9498e4188989e4e4499a6867e70f9e853c26`，与统一验收报告 §2 记录一致，未改动），对地面 140、地面 240、地面 360 各重跑一次。
- 第一轮输出到绝对路径临时目录 `/tmp/stats-regen-2026-12-10/<变体>/`。逐项比对发现：除三个新增字段外，新旧 stats JSON 仅 `blend` / `glb` 两个路径字段不同（旧文件为相对路径 `./<变体>/<变体>.blend`，新文件为绝对临时路径），其余数值（尺寸、面数、UV、包围盒、GLB SHA）全部一致；且临时目录重建的 GLB SHA 与交付 GLB 逐项相同，可复现性成立。
- 为使拷回的 stats JSON 路径字段与旧文件约定一致（相对路径，指向交付目录内文件），第二轮改从 `/tmp/stats-regen-2026-12-10/` 为工作目录、以相对 `--out-dir ./<变体>` 重跑一次。重建的 GLB SHA 再次与交付 GLB 逐项相同；第二轮 stats JSON 与旧文件逐项比对，仅差三个新增字段（见下表），其余全部一致。
- 仅将三件 stats JSON 拷回对应交付目录；临时目录重建的 .blend / .glb 未拷回、未覆盖任何交付文件。交付目录内 GLB、.blend 的修改时间仍为 2026-12-09（未动），stats JSON 修改时间为 2026-12-10。

### 新旧字段对照

| 字段 | 旧值（2026-12-09） | 新值（2026-12-10） |
|---|---|---|
| `side_pebbles.spin_range` | 缺失 | [0.0, 6.283185307179586]（即 [0, 2π]，v4 默认全旋转，与主脚本 `VARIANT_SPECS` 中 140/240/360 未设 `pebble_spin_range`、取默认值一致） |
| `variant_parameters.side_z_blender` | 缺失 | {}（空对象：140/240/360 未设 `side_z` 覆盖，侧面竖直抖动取 v4 默认 `side_tan`；仅薄板 240 有覆盖值） |
| `variant_parameters.side_in_blender` | 缺失 | {}（空对象：同上，仅薄板 240 有覆盖值） |

- 除上述三字段外，新旧 stats JSON 无任何其他差异（`blend` / `glb` 路径字段经第二轮重跑已与旧值完全一致）。
- 三件新 stats JSON 均含三个字段的逐项核对（拷回后从交付目录直接重读确认）：
  - 地面 140：`spin_range` [0.0, 6.283185307179586] 有；`side_z_blender` {} 有；`side_in_blender` {} 有。
  - 地面 240：同上，三字段齐全。
  - 地面 360：同上，三字段齐全。
- 新 stats JSON 文件：
  - 地面 140：7,561 B（旧 7,446 B），SHA-256 `1f62bd3af69b2239bfe161bab583688a1c7f04ff08021834c75c7d24522b1691`（旧 SHA `2e424e25570ffac933a9a3f564eb3d71286890938692abf0fb4e9e8381d999e2`）
  - 地面 240：7,572 B（旧 7,457 B），SHA-256 `d338e0cace53c4922d5b4e29e355423b057a60685737b365f534e534cf1d1ace`（旧 SHA `5d8252db142a934c928e58fa48f67addc5207e6b2cdf4835acf08aa01369658b`）
  - 地面 360：7,573 B（旧 7,458 B），SHA-256 `2d9798235a78eb2c62a8deb8892b0e24e9778beed132b240ae32c97c854f2378`（旧 SHA `531f545c499bf89da6c21d57533e1a4f479f59414968a765a57e9057aaba0f00`）
- 旧文件大小引自统一验收报告 §2（7,446 / 7,457 / 7,458 B）；旧 SHA 为拷回前实测记录。

## 5. 五个 GLB 的 SHA-256 逐项对照

本次重算（2026-12-10，拷回 stats JSON 后）与统一验收报告 §1 原值逐项完全一致，交付 GLB 未被改动：

| 模型 | 本次重算 SHA-256 | 原值 | 对照 |
|---|---|---|---|
| 浮岛 140 | `1d03e006d8e33028a1240db0968b80bbc1c20979ca3bcb65bb113ecaf7c02556` | `1d03e006d8e33028a1240db0968b80bbc1c20979ca3bcb65bb113ecaf7c02556` | 一致 |
| 地面 140 | `54761d08f1dabc104f1ae60928ec1ad878a57aa180b57c1c17d4308a058d93e6` | `54761d08f1dabc104f1ae60928ec1ad878a57aa180b57c1c17d4308a058d93e6` | 一致 |
| 地面 240 | `503722a2f6476049d88bac6d2308a14c9e207f6e0d778d8026c605546d2e196d` | `503722a2f6476049d88bac6d2308a14c9e207f6e0d778d8026c605546d2e196d` | 一致 |
| 地面 360 | `13e02b6a97cad0d35c9ccf82695cbae2778a884f3944f9136498541171e7402d` | `13e02b6a97cad0d35c9ccf82695cbae2778a884f3944f9136498541171e7402d` | 一致 |
| 薄板 240 | `53959f12fc9b55c95facf1d8b964251c33cc71c15e9aee5fe2fe854783c03c95` | `53959f12fc9b55c95facf1d8b964251c33cc71c15e9aee5fe2fe854783c03c95` | 一致 |

## 6. 关于薄板 240 的核查说明（与任务书前提不符处，须复核方确认）

- 任务书前提称薄板 240 的 stats JSON 仍缺 2 个字段（`variant_parameters.side_z_blender`、`variant_parameters.side_in_blender`），要求在本报告中记为未关闭事项。
- 本轮直接重读交付文件核实，结论与该前提不符：薄板 240 的 stats JSON（`ground-thin-240/ground-thin-240-stats.json`，7,703 B，修改时间 2026-12-09 13:09，本轮未动）**三个字段齐全且均有真实取值**：
  - `side_pebbles.spin_range`：[-0.35, 0.35]
  - `variant_parameters.side_z_blender`：{"dirt": 0.0125, "rock": 0.0131}
  - `variant_parameters.side_in_blender`：{"dirt": 0.025, "rock": 0.0262}
- 该结果与统一验收报告 §9 第 6 项括号内说明一致（“薄板 240 的 stats 含这些字段，与当前脚本输出一致”），文件大小 7,703 B 也与 §2 记录一致。
- 因此：**薄板 240 不存在未关闭的 stats 字段缺口。** 本报告不将薄板 240 记为未关闭事项；任务书该前提与交付文件实测、与统一验收报告原文均不符，提请复核方（ChatGPT）确认是任务书前提有误，还是另有所指。若复核方另有指向，请指明具体文件与字段，本轮未作任何超出实测的断言。

## 7. 结论

- 缺口一已关闭：地面 240、地面 360 均完成 Blender 4.0.2 干净场景重新导入复检，GLB 与 .blend 各 10 项检查全部通过，包围盒误差 0.01 游戏单位，面数、材质、UV 密度、完整性、贴图复用全部 [实测] 通过。统一验收报告 §8 中两件的“通过（有条件）”现改为无条件通过，仍待 ChatGPT 统一审核。
- 缺口二已关闭：地面 140/240/360 三件 stats JSON 已用当前主脚本重生成并拷回，三字段齐全；除三字段外与旧文件无任何差异；重建 GLB 的 SHA 与交付 GLB 逐项相同；交付 GLB SHA 重算与原值逐项一致。
- 薄板 240：经直接重读核实，三字段齐全，无未关闭的 stats 字段缺口（见 §6，任务书前提不符处已标出，待复核方确认）。
- 本轮未发现任何模型实际问题，未修改任何模型。Cocos 导入验证、Draw Call 实测、真机验收仍为 [待验证]，不在本轮范围。
