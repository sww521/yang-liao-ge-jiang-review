# 《羊了个犟》第一关完整 3D 场景落地准备 · 线 C：全部资产与 Prefab 映射表

- 日期：2026-12-11｜线别：线 C｜状态：**待 ChatGPT 审核；未推送、未发 Release**
- 机器可读版：`line-c-asset-prefab-mapping.json`（与本表逐行一致，含全部字段与全值 SHA-256；每行含 `sample_images` / `sample_status` / `sample_gap`，与本节对照表一致）
- 汇报：`line-c-report-2026-12-11.md`（交付文件清单、实测方法、不一致项）

## 口径说明（先读）

1. **大小/tris/网格/材质/SHA 均为本线 Python 直读 glTF JSON 块实测现算**（35 个已交付文件），未抄汇报数字；核对结果见汇报文件——与 assets-manifest、layout JSON、00-inventory 三处逐项一致，**差异 0 项**（仅下述 D1–D5 为文本记录层面的出入，非实测数字差异）。
2. **目标 Prefab 一律 `assets/resources/level1/<资产名>.prefab`**（测试工程内）。GLB 文件本身不能按路径当 Prefab 加载（2026-12-08 已证实），须由 GLB 建独立 Prefab，与羊 `sheep/fluffy-sheep-runtime` 同一做法。**本线交付时 0 个 Prefab 已创建**（已有 8 + 新建 21 全部待建）。Prefab 扩展 v0.3.0 只覆盖 8 个已有 GLB；新建 21 件须扩展或手工创建（windows-package §3 手工回退流程），须另行批准。
3. **DC 列为单实例按材质计的 Linux 估算（=材质数），不是实测**；整关 DC 实测以 M1 为准。包体数字为 GLB 源文件体积，不是构建包体；构建包体增量以 M2 实测为准。Blender 渲染图为效果示意，**不是 Creator 实机画面**。
4. **羊 V2.1 只作 Blender 视觉替身**：未批准接入，游戏继续用 V2.0，不得把 V2.1 GLB 拷入工程、不得替换 V2.0。
5. **FX 三件（B22–B24）为静态预览件，严禁拷入工程、严禁建 Prefab**；运行时落点阴影/抛物线/尘土是 2D 贴图 + 程序行为/粒子，另行接入。
6. **C01/C02（线 A 新版旗、新版蘑菇）已核对**：线 A 已交付，协调员按实测 GLB 补填本表两行（大小/SHA/tris/网格/材质均现算）；替换与拷入、建 Prefab 须 ChatGPT 审核 + 用户批准后实施。旧版旗（B04）与旧版蘑菇（B20）数据按 production 目录实测值保留。
7. 本表不含 layout 实例 `floater-b-greybox`（浮岛 B）：无 GLB，程序灰盒 160×120×240，仍由 `syncFloaters` 驱动，等 Bug1 结论；不建 Prefab。口径核对时它计 12 tris / DC 1，见 §口径核对。
8. 分层：L0/L1 背景（天空/远山/远景树/云）、L2 地形、L3 浮岛、L4 机关、L5 羊、L6 装饰、L7 效果；module/layer 与 `level1-layout.json` 逐项一致。

## A 组 · 已有 8 件（测试工程 `assets/resources/level1/` 已有 GLB）

| # | 资产 | GLB 大小 (B) | tris | 网格/材质 | 实例 | 分层 | 目标 Prefab | 加载方式 | 回退 |
|---|---|---|---|---|---|---|---|---|---|
| A01 | `ground-v4`<br>`98c919e00cbd…` | 981,984 | 1,980 | 6/11 | 6 | 1-terrain L2（地形） | `assets/resources/level1/ground-v4.prefab` | 已接线：LEVEL1_MODEL_PATHS + upgradeToModels 异步替换 | 失败 → 保留灰盒 |
| A02 | `floater-a-v4`<br>`0991a487b7b7…` | 947,792 | 1,688 | 7/10 | 2 | 1-terrain L3（浮岛） | `assets/resources/level1/floater-a-v4.prefab` | 已接线：LEVEL1_MODEL_PATHS + upgradeToModels 异步替换 | 失败 → 保留灰盒 |
| A03 | `crate-v4`<br>`de86068f217f…` | 197,784 | 632 | 1/5 | 4 | 3-props L4（机关） | `assets/resources/level1/crate-v4.prefab` | 已接线：LEVEL1_MODEL_PATHS + upgradeToModels 异步替换 | 失败 → 保留灰盒 |
| A04 | `floater-140`<br>`1d03e006d8e3…` | 940,964 | 1,570 | 7/10 | 1 | 1-terrain L3（浮岛） | `assets/resources/level1/floater-140.prefab` | 已接线：LEVEL1_MODEL_PATHS + upgradeToModels 异步替换 | 失败 → 保留灰盒 |
| A05 | `ground-140`<br>`54761d08f1da…` | 899,488 | 792 | 6/11 | 1 | 1-terrain L2（地形） | `assets/resources/level1/ground-140.prefab` | 已接线：LEVEL1_MODEL_PATHS + upgradeToModels 异步替换 | 失败 → 保留灰盒 |
| A06 | `ground-240`<br>`503722a2f647…` | 933,512 | 1,280 | 6/11 | 1 | 1-terrain L2（地形） | `assets/resources/level1/ground-240.prefab` | 已接线：LEVEL1_MODEL_PATHS + upgradeToModels 异步替换 | 失败 → 保留灰盒 |
| A07 | `ground-360`<br>`13e02b6a97ca…` | 968,736 | 1,784 | 6/11 | 1 | 1-terrain L2（地形） | `assets/resources/level1/ground-360.prefab` | 已接线：LEVEL1_MODEL_PATHS + upgradeToModels 异步替换 | 失败 → 保留灰盒 |
| A08 | `ground-thin-240`<br>`53959f12fc9b…` | 926,268 | 1,176 | 6/11 | 1 | 1-terrain L2（地形） | `assets/resources/level1/ground-thin-240.prefab` | 已接线：LEVEL1_MODEL_PATHS + upgradeToModels 异步替换 | 失败 → 保留灰盒 |

小计：A 组：8 行，实测文件 8 件，共 6,796,528 B、10,902 tris；layout 实例 17 个，实例 tris 合计 24,386，实例 DC[估算]合计 160。内嵌贴图：7 件各 3 张（草/泥土/岩石，共 833,391 B/件）+ 木箱 1 张（148,744 B），合计实测 5,982,481 B，重复 7 份，去重未做（须重导出 v4、另行批准）。

## B 组 · 新建 24 件（production 目录，尚未拷入测试工程）

| # | 资产 | GLB 大小 (B) | tris | 网格/材质 | 实例 | 分层 | 目标 Prefab | 加载方式 | 回退 |
|---|---|---|---|---|---|---|---|---|---|
| B01 | `stone-pillar-n1`<br>`7f5bd3f5c4aa…` | 215,428 | 744 | 2/2 | 1 | 3-props L4（机关） | `assets/resources/level1/stone-pillar-n1.prefab` | 待接线：拷入 + 建 Prefab，同 upgradeToModels 模式 | 失败 → 保留灰盒 |
| B02 | `star-n4`<br>`2ad1fd0b65b7…` | 7,068 | 100 | 1/1 | 1 | 3-props L4（机关） | `assets/resources/level1/star-n4.prefab` | 待接线：拷入 + 建 Prefab，同 upgradeToModels 模式 | 失败 → 保留灰盒 |
| B03 | `spring-n2`<br>`e0ad0cefb9a3…` | 70,348 | 1,316 | 2/2 | 3 | 3-props L4（机关） | `assets/resources/level1/spring-n2.prefab` | 待接线：拷入 + 建 Prefab，同 upgradeToModels 模式 | 失败 → 保留灰盒 |
| B04 | `finish-flag-n3`<br>`88d421e7374b…` | 23,680 | 400 | 2/2 | 1 | 3-props L4（机关） | `assets/resources/level1/finish-flag-n3.prefab` | 待接线：拷入 + 建 Prefab，同 upgradeToModels 模式 | 失败 → 保留灰盒 |
| B05 | `checkpoint-n5`<br>`0919d869c1ed…` | 5,192 | 73 | 2/2 | 3 | 3-props L4（机关） | `assets/resources/level1/checkpoint-n5.prefab` | 待接线：拷入 + 建 Prefab，同 upgradeToModels 模式 | 失败 → 保留灰盒 |
| B06 | `mountain-near`<br>`00287c837280…` | 4,008 | 35 | 2/2 | 4 | 2-sky L1（背景·远景） | `assets/resources/level1/mountain-near.prefab` | 待接线：拷入 + 建 Prefab，同 upgradeToModels 模式 | 失败 → 该实例省略（背景/装饰，无碰撞） |
| B07 | `mountain-mid`<br>`dd5244cf46f9…` | 4,300 | 40 | 2/2 | 3 | 2-sky L0（背景·远景） | `assets/resources/level1/mountain-mid.prefab` | 待接线：拷入 + 建 Prefab，同 upgradeToModels 模式 | 失败 → 该实例省略（背景/装饰，无碰撞） |
| B08 | `mountain-far`<br>`b54ed4e4db74…` | 3,044 | 36 | 1/1 | 4 | 2-sky L0（背景·远景） | `assets/resources/level1/mountain-far.prefab` | 待接线：拷入 + 建 Prefab，同 upgradeToModels 模式 | 失败 → 该实例省略（背景/装饰，无碰撞） |
| B09 | `cloud-small`<br>`eb45b06173fa…` | 32,272 | 400 | 1/1 | 2 | 2-sky L0（背景·天空） | `assets/resources/level1/cloud-small.prefab` | 待接线：拷入 + 建 Prefab，同 upgradeToModels 模式 | 失败 → 该实例省略（背景/装饰，无碰撞） |
| B10 | `cloud-medium`<br>`0f9c09fc58c5…` | 44,756 | 560 | 1/1 | 2 | 2-sky L0（背景·天空） | `assets/resources/level1/cloud-medium.prefab` | 待接线：拷入 + 建 Prefab，同 upgradeToModels 模式 | 失败 → 该实例省略（背景/装饰，无碰撞） |
| B11 | `cloud-large`<br>`6aee408dc43a…` | 57,232 | 720 | 1/1 | 2 | 2-sky L0（背景·天空） | `assets/resources/level1/cloud-large.prefab` | 待接线：拷入 + 建 Prefab，同 upgradeToModels 模式 | 失败 → 该实例省略（背景/装饰，无碰撞） |
| B12 | `grass-tuft-a`<br>`a535483dab21…` | 5,528 | 80 | 1/1 | 6 | 4-decor L6（装饰） | `assets/resources/level1/grass-tuft-a.prefab` | 待接线：拷入 + 建 Prefab，同 upgradeToModels 模式 | 失败 → 该实例省略（背景/装饰，无碰撞） |
| B13 | `grass-tuft-b`<br>`34b2b56dd40d…` | 3,748 | 48 | 1/1 | 6 | 4-decor L6（装饰） | `assets/resources/level1/grass-tuft-b.prefab` | 待接线：拷入 + 建 Prefab，同 upgradeToModels 模式 | 失败 → 该实例省略（背景/装饰，无碰撞） |
| B14 | `rock-a`<br>`9cb90f6efe69…` | 2,632 | 20 | 1/1 | 4 | 4-decor L6（装饰） | `assets/resources/level1/rock-a.prefab` | 待接线：拷入 + 建 Prefab，同 upgradeToModels 模式 | 失败 → 该实例省略（背景/装饰，无碰撞） |
| B15 | `rock-b`<br>`b3ac214e5113…` | 4,828 | 40 | 2/2 | 4 | 4-decor L6（装饰） | `assets/resources/level1/rock-b.prefab` | 待接线：拷入 + 建 Prefab，同 upgradeToModels 模式 | 失败 → 该实例省略（背景/装饰，无碰撞） |
| B16 | `tree-round`<br>`f1f3a267f6ea…` | 7,756 | 84 | 2/2 | 3 | 2-sky L1（背景·远景） | `assets/resources/level1/tree-round.prefab` | 待接线：拷入 + 建 Prefab，同 upgradeToModels 模式 | 失败 → 该实例省略（背景/装饰，无碰撞） |
| B17 | `tree-pine`<br>`3a98dc94296c…` | 5,416 | 66 | 2/2 | 2 | 2-sky L1（背景·远景） | `assets/resources/level1/tree-pine.prefab` | 待接线：拷入 + 建 Prefab，同 upgradeToModels 模式 | 失败 → 该实例省略（背景/装饰，无碰撞） |
| B18 | `flower-daisy`<br>`e702dd70deca…` | 12,800 | 140 | 1/2 | 5 | 4-decor L6（装饰） | `assets/resources/level1/flower-daisy.prefab` | 待接线：拷入 + 建 Prefab，同 upgradeToModels 模式 | 失败 → 该实例省略（背景/装饰，无碰撞） |
| B19 | `flower-yellow`<br>`774c17c64bf6…` | 12,808 | 140 | 1/2 | 5 | 4-decor L6（装饰） | `assets/resources/level1/flower-yellow.prefab` | 待接线：拷入 + 建 Prefab，同 upgradeToModels 模式 | 失败 → 该实例省略（背景/装饰，无碰撞） |
| B20 | `mushroom`<br>`060f26c0b21a…` | 13,308 | 184 | 2/2 | 4 | 4-decor L6（装饰） | `assets/resources/level1/mushroom.prefab` | 待接线：拷入 + 建 Prefab，同 upgradeToModels 模式 | 失败 → 该实例省略（背景/装饰，无碰撞） |
| B21 | `clover`<br>`90c6c554fbbe…` | 7,348 | 80 | 1/1 | 6 | 4-decor L6（装饰） | `assets/resources/level1/clover.prefab` | 待接线：拷入 + 建 Prefab，同 upgradeToModels 模式 | 失败 → 该实例省略（背景/装饰，无碰撞） |
| B22 | `blob-shadow-preview`<br>`1e8d0c9c2027…` | 2,056 | 32 | 1/1 | 1 | 6-fx L7（效果·预览件） | `—` | 不导入：仅 Blender 预览替身 | 不适用（不进游戏） |
| B23 | `parabola-preview`<br>`4924db5ba6ed…` | 28,360 | 368 | 2/2 | 1 | 6-fx L7（效果·预览件） | `—` | 不导入：仅 Blender 预览替身 | 不适用（不进游戏） |
| B24 | `dust-puff-preview`<br>`db17c121eeda…` | 38,520 | 480 | 1/1 | 3 | 6-fx L7（效果·预览件） | `—` | 不导入：仅 Blender 预览替身 | 不适用（不进游戏） |

小计：B 组：24 行，实测文件 24 件，共 612,436 B、6,186 tris；layout 实例 76 个，实例 tris 合计 15,023，实例 DC[估算]合计 115。其中运行时 21 件：543,500 B、5,306 tris、71 个 layout 实例（与场景报告“71 个新资产实例”一致）；FX 预览件 3 件：68,936 B、880 tris、5 个 Blender 预览实例（不进游戏）。新建 22 件（除石柱/星星原型复制件外）内嵌贴图 0 张；石柱原型自带岩石贴图 1 张 160,880 B（原型已有，不新增）。

## C 组 · 线 A 新版 2 行（已核对，协调员按实测补填）

| # | 资产 | GLB 大小 (B) | tris | 网格/材质 | 实例 | 分层 | 目标 Prefab | 加载方式 | 回退 |
|---|---|---|---|---|---|---|---|---|---|
| C01 | `finish-flag-n3-v2`<br>`62026e074d53…` | 22,956 | 376 | 2/2 | 1 | 3-props L4（机关） | `assets/resources/level1/finish-flag-n3-v2.prefab` | 待接线：拷入 + 建 Prefab，同 upgradeToModels 模式 | 失败 → 保留灰盒 |
| C02 | `mushroom-v2`<br>`9d4d7d0f7f8b…` | 13,320 | 184 | 2/2 | 4 | 4-decor L6（装饰） | `assets/resources/level1/mushroom-v2.prefab` | 待接线：拷入 + 建 Prefab，同 upgradeToModels 模式 | 失败 → 该实例省略（背景/装饰，无碰撞） |

小计：C 组 2 行，已核对（协调员按线 A 实测补填）；拟替换实例：C01 替换 B04 的 1 个实例 (3760,240)，C02 替换 B20 的 4 个实例 (550/1150/2150/3250, y=60)。替换与拷入、建 Prefab 须 ChatGPT 审核 + 用户批准后实施。

## D 组 · 羊 V2.1（视觉替身，1 件）

| # | 资产 | GLB 大小 (B) | tris | 网格/材质 | 实例 | 分层 | 目标 Prefab | 加载方式 | 回退 |
|---|---|---|---|---|---|---|---|---|---|
| D01 | `fluffy-sheep-v2.1`<br>`01fbb4ea8285…` | 427,236 | 5,932 | 29/5 | 1 | 5-sheep L5（羊·视觉替身） | `—` | 无：不拷入、不建 Prefab、不接代码 | 不适用（游戏继续用 V2.0） |

小计：D 组 1 行，427,236 B、5,932 tris、29 网格/5 材质、6 个动画剪辑、1 个 skin；layout 实例 1 个（`sheep-spawn`，出生点 120,60）。**V2.1 未批准接入，游戏继续用 V2.0**（415,784 B、5,872 tris，SHA `96e75c59…`）。

## 全表合计

- 表格行数：35 行（A 8 + B 24 + C 2 + D 1）；已实测文件 35 件，共 7,872,476 B、23,580 tris。
- layout 实例（不含浮岛 B 灰盒）：94 个，实例 tris 合计 45,341，实例 DC[估算]合计 280。

## 口径核对（与 layout JSON / 场景报告一致）

- 实例数：本表 94 + 浮岛 B 灰盒 1 = **95**，与 `level1-layout.json` 一致。
- 实例 tris：本表 45,341 + 灰盒 12 = **45,353**，与场景报告 §3/§6 一致。
- 实例 DC[估算]：本表 280 + 灰盒 1 = **281**，与场景报告 §3/§6 一致（按材质计、无合批/共享的上限口径，不是实测）。
- GLB 源体积：已有 6,796,528 B + 新建 612,436 B = 7,408,964 B，与场景报告 §6 一致；新建运行时 21 件 543,500 B 与 assets-manifest §二一致。
- 逐项核对：35 个已交付文件的大小、tris、网格、材质、SHA 与 assets-manifest / layout JSON / 00-inventory 逐项一致，**差异 0 项**（SHA 全值核对：新建 24 件全值见于 manifest；已有 8 件前 12 位见于 inventory 附表 A，与本线实测全值前缀一致；羊 V2.1 前 12 位 `01fbb4ea8285` 与场景报告记录一致）。

## 七张样板图对照（2026-12-11 11:44 补写，逐张看过 7 张样板图）

7 张样板图是第一关完整 3D 场景的**最终美术目标**（用户 2026-12-11 11:43 再次强调）：本轮落地工作的每一项交付都必须以它们为准绳，不得因工具限制降低品质，不得用背景图片冒充 3D 实景。7 张图为**工程外 AI 生成的效果示意，非 Cocos 实机渲染、非 GLB 渲染**；图中石柱、弹簧、旗、星星、检查点、装饰是临时占位造型，不是最终模型。

图号与文件（`review-repo/reports/`）：**图 1** `…-overview.png` 整体关卡效果图；**图 2** `…-sheep-scale.png` 羊比例图；**图 3** `…-floater-bc.png` 浮岛 B/C 图；**图 4** `…-thin-platform-star.png` 薄高台与星星图；**图 5** `…-finish.png` 终点图；**图 6** `…-camera-frame.png` 真实单帧构图图；**图 7** `…-sheep-distance.png` 羊三档距离图。

诚实偏差（继续执行，不得照抄、不得写成已证明）：图 1 是四区压缩排布的全关一览示意，不得当坐标依据；图 5 终点旗纯红，不得恢复红白格旗，本轮已定改为纯红三角旗；图 6 羊约为真实 2.2 倍，构图结论成立但羊大小未验证，不得按图 6 的羊大小做；图 7 真实游戏距离档脸部可读性未证明，不得写成已证明；阶段二四项缺口原样保留——整体场景视觉验收、真实距离羊脸可读性、终点区与浮岛区真实单帧构图、图 6 羊的真实单帧比例。

逐图要点（本线逐张看过后记录）：

- **图 1**：四区压缩总览——亮绿草顶 + 橙棕土层 + 灰岩底三层地形、浮岛、红线圈弹簧（高弹簧带木顶垫）、金黄发光星星、**三角**红旗、苔藓石柱、暖棕木箱、红帽蘑菇、雏菊/黄花、三叶草、圆顶树/松树、淡绿刻面远山、白云、羊身后蓬松尘土拖尾。羊为放大示意，大小与坐标均不得照抄。
- **图 2**：羊约 2.2 倍的弹簧区单帧——红线圈弹簧底座**露在地面上**（金属圆盘 + 螺栓）、木箱、浮岛上的**矩形**红旗、淡黄白虚线抛物线弧 + 落点圈、羊身后尘土团、有雪顶的刻面远山、草丛/三叶草/石块/花。羊大小不得按图做；弹簧底座形态与本件埋入地面的现状不一致（见 B03 差距）。
- **图 3**：浮岛 B/C 上下叠放——上亮下暗/边缘高亮分层，羊在浮岛间跳跃；浮岛草顶 + 土层 + 岩底。分层是本件未做的 R6；B/C 交叠 20 是关卡数据固有几何（见 D7）。
- **图 4**：薄高台（顶面木箱 + 金黄发光星星 + 光晕星芒）、白色虚线抛物线、红弹簧（金属底座盘露在泥地上）、羊大特写、花/三叶草/石块、远山。薄高台下是实心岩体，与本件 G3/G4 间开放空洞不一致；抛物线颜色与图 2 不一致（图 2 淡黄、图 4 白），须定一种。
- **图 5**：终点——**纯红矩形飘旗**（木杆 + 球顶）、**圆润草丘**旗丘（非方正地块）、守门木箱、红弹簧（底座露出）、羊身后蓬松尘土拖尾、花/三叶草/石块、远山。旗形与图 1 三角旗不一致；本轮已定改为纯红三角旗（C01），形态以图 1 为准。
- **图 6**：真实单帧构图准绳——单帧只含一个局部区域（弹簧区）、前后遮挡与纵深清楚（木箱—羊—弹簧—星星—台阶由近及远）、前景草叶虚化、落点阴影与抛物线清楚、金黄星星带星芒。羊约为真实 2.2 倍，大小不得照抄；前景虚化本件没有。
- **图 7**：羊三档距离——近档脸可读（大圆眼睛、明确眉毛、微笑）、中档约为真实 2.7 倍、真实游戏距离档羊只剩小白团、脸不可读、身后尘土拖尾；远景圆顶树/松树/石块。真实距离档脸部可读性未证明，不得写成已证明。

逐项对照（状态：达到 / 部分达到 / 无样板依据 / 待核对 / 未证明（仅目标））：

| 资产 | 对应样板图 | 状态 | 差距 |
|---|---|---|---|
| `ground-v4` | 图1、图2、图3、图4、图5、图6、图7 | 部分达到 | 三层结构（亮绿草顶+橙棕土层+灰岩底）与样品一致；差距：图1/图5 旗丘是圆润草丘，G7 本件为方正 360 宽地块；G1 四块平铺接缝在 Blender 帧可见细竖线，待 Windows 目视；真实坐标下拉远总览地面只剩薄带、下方约 45% 空天（固有几何，待决策）；图1 不得当坐标依据。 |
| `floater-a-v4` | 图1、图3 | 部分达到 | 草顶+土层+岩底三层、形态配色与样品一致；差距：图3 B/C 上下分层（上亮下暗/边缘高亮）未做（R6 保留）；浮岛 B 仍灰盒（等 Bug1）；B 底比 C 顶低 20 交叠，cam-floater 帧站在 C 顶的羊会被 B 体积盖住。 |
| `crate-v4` | 图1、图2、图4、图5、图6、图7 | 部分达到 | 暖棕+金属包角与样品一致；差距：UV 竹帘问题（每块板显示全部 7 排木纹）未定是否修。 |
| `floater-140` | 图3 | 部分达到 | 同 A02：三层结构与样品一致；差距：B/C 视觉分层未做（R6 保留）。 |
| `ground-140` | 图1、图2、图4 | 部分达到 | 三层结构与样品一致；差距：图4 薄高台下是实心岩体，本件 G3 与 G4 之间为 120 高的开放空洞（关卡数据如此）。 |
| `ground-240` | 图1 | 部分达到 | 三层结构与样品一致；差距：同 A01（接缝、空天为整关共性问题）。 |
| `ground-360` | 图1、图5 | 部分达到 | 三层结构与样品一致；差距：图5 旗丘是圆润草丘，本件为方正 360 宽地块。 |
| `ground-thin-240` | 图4 | 部分达到 | 薄高台草顶+土层+岩底形态与图4 一致；差距：图4 高台下是实心岩体，本件下方为 120 高开放空洞；图4 星星有光晕星芒（见 B02）。 |
| `stone-pillar-n1` | 图1 | 部分达到 | 苔藓灰岩形态与图1 一致；差距：Blender 帧里读起来像棕色树干（岩石贴图偏棕、刻面少），样品是灰岩+苔藓；实测高 124.86，规格 120，倒角超 4.86。 |
| `star-n4` | 图1、图4、图6 | 部分达到 | 金黄五角、纯色+自发光与样品一致；差距：样品星星有光晕星芒，本件自发光材质在 Cycles 下无辉光。 |
| `spring-n2` | 图1、图2、图4、图5、图6 | 部分达到 | 红线圈 4.5 圈、圆灰金属底座+4 螺栓、无顶垫、开口顶圈，与图2/4/5/6 一致；差距：线圈截面 6 边，近看有棱角（样品线圈更圆润）；样品底座露在地面上，本件底座埋入地面 20、只露红线圈（数据 y=40，抬高即改关卡数据）；压缩动画是程序缩放，不在模型内；图1 高弹簧有木顶垫，按多数（无顶垫）做。 |
| `finish-flag-n3` | 图1、图2、图5 | 部分达到 | 纯红、无红白格、木杆+球顶与样品一致；差距：图1 是三角旗、图5 是矩形旗，两图本身不一致，本件按图5 做矩形旗；本轮已定改为纯红三角旗（C01，线 A 已交付，协调员已核对）；波浪是静态弯曲，无飘动动画。 |
| `checkpoint-n5` | 无 | 无样板依据 | 7 张样板图里没有检查点造型；淡薄荷地环+小旗为新设计，待用户/ChatGPT 确认后才接入。 |
| `mountain-near` | 图1、图2、图5、图7 | 部分达到 | 低饱和浅绿刻面金字塔、三层由近深到远淡、近层有雪顶，与样品一致；差距：远景纵深与遮挡须整关组装后看单帧才能定；山体只有 7–9 个面，轮廓比样品更简；雪顶是独立白锥，近看像白三角贴在峰顶；真实相机下远山在帧顶被切、基座在帧外（固有几何，待决策）。 |
| `mountain-mid` | 图1、图2、图5 | 部分达到 | 同 B06（中层，有雪顶）；差距：山体面数少、轮廓比样品更简；雪顶近看生硬；帧顶被切。 |
| `mountain-far` | 图1、图2、图5 | 部分达到 | 同 B06（远层，无雪顶）；差距：山体面数少、轮廓比样品更简；帧顶被切。 |
| `cloud-small` | 图1、图2、图5 | 部分达到 | 白色多球蓬松团、3D 几何、非贴图面片，与样品一致；差距：单球仍可见刻面（已从 20 面升到 80 面）；样品云更柔软，低多边形风格下到此为止；真实相机下云在帧顶被切。 |
| `cloud-medium` | 图1、图2、图5 | 部分达到 | 同 B09（中号云）；差距：单球刻面、样品云更柔软、帧顶被切。 |
| `cloud-large` | 图1、图2、图5 | 部分达到 | 同 B09（大号云）；差距：单球刻面、样品云更柔软、帧顶被切。 |
| `grass-tuft-a` | 图1、图2、图4、图5、图6、图7 | 部分达到 | 亮绿草簇形态配色与样品一致；差距：Blender 帧里草丛是细尖刺状，样品是圆润草簇；图6 前景草叶虚化，本件无虚化。 |
| `grass-tuft-b` | 图1、图2、图4、图5、图6、图7 | 部分达到 | 同 B12（深绿草簇）；差距：细尖刺状 vs 样品圆润草簇；无前景虚化。 |
| `rock-a` | 图1、图2、图4、图5、图6、图7 | 部分达到 | 灰色刻面圆石与样品一致；差距：样品岩石带苔藓帽、更圆润，本件为纯灰刻面石。 |
| `rock-b` | 图1、图2、图4、图5、图6、图7 | 部分达到 | 灰+苔藓绿与样品方向一致；差距：苔藓帽像一块平盖，贴合感一般。 |
| `tree-round` | 图1、图2、图5、图7 | 部分达到 | 棕干+浅绿冠圆顶树与样品一致；差距：样品树冠更圆润饱满，本件低多边形刻面。 |
| `tree-pine` | 图1、图7 | 部分达到 | 棕干+深绿三层锥松树与样品一致；差距：样品树冠更饱满，本件低多边形刻面。 |
| `flower-daisy` | 图1、图2、图4、图5、图6 | 部分达到 | 白瓣+黄心与样品一致；差距：花无茎（贴地花头）；花高仅约 3.6 逻辑，游戏距离下几乎不可见（原样摆放，未放大）。 |
| `flower-yellow` | 图1、图2、图4、图5、图6 | 部分达到 | 黄瓣+橙心与样品一致；差距：同 B18（无茎、游戏距离下几乎不可见）。 |
| `mushroom` | 图1、图5 | 部分达到 | 红帽+奶油茎/白点与样品图1/5 一致；差距/待定：红帽与用户“红色只给弹簧和终点旗”有张力，待用户定夺；线 A 新版改不抢主色（C02）。 |
| `clover` | 图1、图2、图4、图5、图6 | 部分达到 | 绿色三叶草与样品一致；差距：高仅约 1.8 逻辑，游戏距离下几乎不可见（原样摆放，未放大）。 |
| `blob-shadow-preview` | 图3、图6、图7 | 部分达到 | 柔和深色椭圆、半透明，与图3 浮岛上羊的软影、图7 羊下软影一致；差距：运行时缩放/变淡是程序行为，静态图不能证明；本件为预览件，不进游戏。 |
| `parabola-preview` | 图2、图4 | 部分达到 | 淡黄白虚线圆点弧+落点圈，与图2 一致；差距：图2 是淡黄圆点、图4 是白色圆点，两图颜色本来就不一致，须定一种；只在拖拽时显示，运行时行为未验证；本件为预览件，不进游戏。 |
| `dust-puff-preview` | 图1、图2、图5、图6、图7 | 部分达到 | 6 球重叠蓬松白团，单团形状与样品一致；差距：静态低多边形团 ≠ 样品的柔软体积尘；拖尾渐隐是粒子行为，静态图不能证明；未达到《羊羊大师》参考视频的柔软分层蓬松白云拖尾标准（用户原话“精致，而不是粗制滥造”）；本件为预览件，不进游戏。 |
| `finish-flag-n3-v2` | 图1、图5 | 部分达到 | 纯红三角旗：三角形态与图1一致、纯红与图1/图5一致、无红白格、木杆+球顶；差距：图5旗面是矩形飘旗，本件三角旗与图5形状不符（三角取自盘点定稿）；旗面静态，无飘动动画。 |
| `mushroom-v2` | 图1、图5 | 部分达到 | 几何/剪影与样品图1/5一致；有意偏离：帽改橙棕 (180,120,60)，取代样品红帽，系按用户“红色只给弹簧和终点旗”改色；奶油茎/白点不变。 |
| `fluffy-sheep-v2.1` | 图1、图2、图3、图4、图5、图6、图7 | 未证明（仅目标） | 目标外观（大眼微笑、成簇圆球卷毛、桃色脸盘、粉红耳内、小黑蹄）以 7 张图为准；差距：V2.1 脸盘×1.25/虹膜×1.40/眉毛约×2/嘴×1.50 后仍未达样品，游戏内实际用 V2.0（用户 2026-12-10 确认与参考图不一样）；真实距离下羊占屏高约 9%、虹膜仅 5.6 px，只能辨认“有脸有表情”，脸部可读性未证明；图6 羊约 2.2 倍、图7 中档约 2.7 倍，大小不得照抄；V2.1 未批准接入。 |

小结：35 行中，**无一行标“达到”**——全部新建与已有资产对照样板图均为“部分达到”（形态/配色方向一致、细节有差距），检查点 1 行“无样板依据”，线 A 2 行“部分达到”，羊 1 行“未证明（仅目标）”。差距最大处：①弹簧底座埋入地面（样品底座露出）；②浮岛 B/C 分层未做 + 交叠 20；③旗丘方正 vs 样品圆润草丘；④花/三叶草游戏距离下几乎不可见；⑤尘土静态团 vs 样品与《羊羊大师》视频的柔软体积尘拖尾；⑥羊真实距离下脸不可读。以上差距不得因工具限制抹掉，须用户/ChatGPT 裁决或线 A/后续工作处理。

## 加载方式与回退（逐组总述，逐行完整版见 JSON）

- **A 组（已有 8 件）**：已接线。`scene3d-layout.ts` 的 `LEVEL1_MODEL_PATHS`（`resources.load('level1/<名>', Prefab)`）+ `LevelView.upgradeToModels`：灰盒先建、模型异步替换。加载失败 → 保留灰盒（回退逻辑不变）。
- **B 组运行时 21 件**：待接线（须 ChatGPT 审核 + 用户批准后实施）。拷入 `assets/resources/level1/` → 各建独立 Prefab → 同 `upgradeToModels` 模式灰盒先建、模型异步替换。加载失败 → 机关件保留灰盒，背景/装饰件省略该实例（无碰撞、玩法不受影响）；删 GLB 即回退（windows-package §8）。
- **B 组 FX 预览件 3 件**：不导入。运行时对应物：落点阴影 N7（256×256 径向渐变 PNG + 程序缩放/变淡）、抛物线 N8（程序画线，拖拽时显示）、正式尘土（运行时粒子，D 线样板另行推进）。
- **C 组 2 行**：待线 A 交付并核对 SHA/大小/tris 后，再按 B 组运行时流程接线；核对前不拷入、不建 Prefab。
- **D 组羊 V2.1**：无加载。仅 Blender 视觉替身；游戏继续用 V2.0。

## 不一致项与待定事项（文本记录层面；实测数字差异 0 项）

- **D1 终点旗形状**：00-inventory §三/附表 C 记“纯红三角旗”；production 实际做的是纯红矩形飘旗（按样板图 5）。B04 按实测矩形旗列出；**本轮已定改为纯红三角旗**（C01，线 A 已交付，协调员已核对；三角旗形态以样板图 1 为准，纯红以图 1/图 5 为准，不得恢复红白格旗）。是否替换、替换后验收，待用户/ChatGPT 定。
- **D2 蘑菇红帽**：样品图 1/5 蘑菇即红帽，B20 按样品做红帽；与用户“红色只给弹簧和终点旗”的要求有张力，待用户定夺（保留红帽，或改橙棕帽）；线 A 新版蘑菇（C02）已交付（橙棕帽），协调员已核对。
- **D3 检查点造型**：B05 淡薄荷地环 + 小旗为新设计，7 张样板图无依据，待用户/ChatGPT 确认后才接入。
- **D4 天空 3D 化**：B06–B11、B16–B17 按任务书做 3D 几何远山 + 云，与方案 §6.3（2D 视差图层）不一致，待定；如改回 2D，11 个远山 + 6 个云实例作废。
- **D5 任务书路径笔误**：任务书所写测试工程 `assets/scripts/scene3d-layout.ts` 不存在，实际文件在 `assets/scripts/core/scene3d-layout.ts`；本线按实际路径回读，`LEVEL1_MODEL_PATHS` 8 条与本表 A 组一致。
- **D6 弹簧底座**：B03 底面 y=40，金属底座盘被地面盖住、只露红线圈（与灰盒一致）；抬高到 60 即改关卡数据，不得擅自。
- **D7 浮岛 B/C 交叠**：B 底 y=100 比 C 顶 y=120 低 20，站在 C 顶的羊会被 B 体积盖住；关卡数据固有几何，待 ChatGPT 裁决，本轮未改数据。浮岛 B 不换模型、仍灰盒。
- **D8 贴图去重未做**：A 组内嵌贴图合计实测 5,982,481 B，重复 7 份；去重须重导出 v4、另行批准；512 版本未做。
- **D9 远景可读性缺口保留**：花/三叶草在游戏距离下几乎不可见（原样摆放，未放大）；羊在真实游戏距离下占屏高约 9%、脸不可读（阶段二缺口原样保留）。

## SHA-256 全值表（本线实测，35 件）

| 资产 | SHA-256 |
|---|---|
| `ground-v4` | `98c919e00cbd7d5ec3f33181f6c19783ba0dfbda7941af49b482c50730c5c725` |
| `floater-a-v4` | `0991a487b7b734137820cd5351d2816330ac1d4123e5068debfb44f1004a3c22` |
| `crate-v4` | `de86068f217fffac54f9dc14a17c2d672a565c763d4814e3c29e06598b909602` |
| `floater-140` | `1d03e006d8e33028a1240db0968b80bbc1c20979ca3bcb65bb113ecaf7c02556` |
| `ground-140` | `54761d08f1dabc104f1ae60928ec1ad878a57aa180b57c1c17d4308a058d93e6` |
| `ground-240` | `503722a2f6476049d88bac6d2308a14c9e207f6e0d778d8026c605546d2e196d` |
| `ground-360` | `13e02b6a97cad0d35c9ccf82695cbae2778a884f3944f9136498541171e7402d` |
| `ground-thin-240` | `53959f12fc9b55c95facf1d8b964251c33cc71c15e9aee5fe2fe854783c03c95` |
| `stone-pillar-n1` | `7f5bd3f5c4aa30c26fffb35da90ec3d41466b5c774f476ac1dfb0fb3f4323164` |
| `star-n4` | `2ad1fd0b65b7bac25c3a913e4e3004e9f0ec947b09b58fba669d199dffb66b89` |
| `spring-n2` | `e0ad0cefb9a3c4e3885ec7aee31c8483fe26e26f61c50753066f1d73e2cb13df` |
| `finish-flag-n3` | `88d421e7374b3610618130409ba7fdb8d9a4b57cf793e6d0b4df35e55e9b7f65` |
| `finish-flag-n3-v2` | `62026e074d53d1f0b84d35fdb466719722c2a825b99ad95d1661318680cfcd59` |
| `checkpoint-n5` | `0919d869c1edd054a8c895e27d62b131fbbeafa8a24d4047237a58398166fbee` |
| `mountain-near` | `00287c837280765a61388d701caa53680cc66daeec9ff357c0685c20e57545ca` |
| `mountain-mid` | `dd5244cf46f971de166e1c67f6c32957ba86cfd7b45e143dd3bcf5900155ff29` |
| `mountain-far` | `b54ed4e4db74b6b9782f7af465ede72a9a6fc75d6b6cd102389cf00471c0af61` |
| `cloud-small` | `eb45b06173fa8aa05d09bce2e5b1243758d27d9717b0a3bba641cfe92b57879d` |
| `cloud-medium` | `0f9c09fc58c546e53b01d4bd3ee1f157dd710eb32180aeb8f42108fd396d42ed` |
| `cloud-large` | `6aee408dc43acbf04ff7386dfdd2fcddcb3927b626231d371985567daf395c08` |
| `grass-tuft-a` | `a535483dab21d07c5c25b4f3935c7e9357f3e6e68870a5369b1fce94ea7b9649` |
| `grass-tuft-b` | `34b2b56dd40df6105efd281d669ab932456fe1098604ae122cb9ac7e40cfda6d` |
| `rock-a` | `9cb90f6efe69a0644958b7d8be2e23d6dc711f6d6e782a4b5cac0d4c3c05abfa` |
| `rock-b` | `b3ac214e5113d8d4ea1144c55c68ff2e099ebb0117a60c089561914be335cebd` |
| `tree-round` | `f1f3a267f6eaae9c183b71c5d5257f2de2df4e8605b3a9d444c992223fb5399c` |
| `tree-pine` | `3a98dc94296c8f346f179b53e3a50f59121f97de6b923e19a34ddf2be4c4f13a` |
| `flower-daisy` | `e702dd70decac863c84393fb86686f6ac01a1e8b16545fb56799d9b48f7e8871` |
| `flower-yellow` | `774c17c64bf6cb8be1ca12a04f4659c747a7a6d5030bfad9b9883193d924189f` |
| `mushroom` | `060f26c0b21a5ea85458027d2aa9c680bdef80fe6e35717bc890624db39b96e6` |
| `mushroom-v2` | `9d4d7d0f7f8b8b08d860abdaac41c91559e5ee27c986cf1374532beb8ae3cf5b` |
| `clover` | `90c6c554fbbea7071c80fb06d24101086aef5267a3f70121b3aaf6367c324d69` |
| `blob-shadow-preview` | `1e8d0c9c20270a3cfbdad434309eb3cd6ef2a848c307ee329b7f1c1157faf8c5` |
| `parabola-preview` | `4924db5ba6ed5ed55f003122fce4cf8579980eac539639a8a87d21267c891857` |
| `dust-puff-preview` | `db17c121eeda0f96f3ab9dd7c2ce5030c06481edd49fdb7b7faefb8ff11eeb03` |
| `fluffy-sheep-v2.1` | `01fbb4ea8285692b08cd36f2b807d72aacb1180bddd4446e5ed759d69174738f` |

## 边界遵守

- 未访问正式工程（含只读）；只读参考测试工程与 production 目录，未修改任何原件。
- 未改关卡数据、物理、碰撞、Bug1/2/3 代码；未创建任何 Prefab/场景；未推送、未发 Release。
- 本表完成后停止，等 ChatGPT 审核。
