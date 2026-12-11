# Cocos 侧布局引用说明（第一关完整 3D 实景 · 场景组装线）

- 日期：2026-12-11；性质：**只给数据与对应关系，不写进测试工程**。
  本文件不修改任何工程文件；新增实例的接入代码、Prefab 创建、导入验证
  全部是 Windows 端的后续工作，须 ChatGPT 审核通过 + 用户明确批准后才做。
- 唯一数据源：`scene/level1-layout.json`（95 个实例，含逻辑坐标、Blender
  坐标、旋转、缩放、模块、层、资产文件、tris/材质数）。
  Blender 坐标换算：Blender X = 逻辑 x / 60.71；Blender Z = 逻辑 y / 60.71；
  Blender Y = -逻辑 depth / 60.71（背景在 +Y，游戏相机在 -Y 侧，画面右侧 = +X，
  与 Cocos 一致）。GLB 一律 scale 1.0 导入（原生单位已是逻辑/60.71）。

## 一、已有 17 个实例（`scene3d-layout.ts` 已实现，`levelModelPlacements()`）

| 关卡元素 | GLB（`assets/resources/level1/`） | 实例 | 摆放（中心 x，底面 y，逻辑） | Cocos 现状 |
|---|---|---|---|---|
| G1（0–1600） | ground-v4 | 4 | (200,-60) (600,-60) (1000,-60) (1400,-60) | Prefab 待建（0 个已建）；`terrain[0]` part 0–3 |
| G2（1600–1740） | ground-140 | 1 | (1670,-20) | Prefab 待建；`terrain[1]` |
| G3（薄，1740–1980） | ground-thin-240 | 1 | (1860,180) | Prefab 待建；`terrain[2]` thin |
| G4（1740–1980） | ground-240 | 1 | (1860,-60) | Prefab 待建；`terrain[3]` |
| G5（2000–2400） | ground-v4 | 1 | (2200,-60) | Prefab 待建；`terrain[4]` |
| G6（3120–3520） | ground-v4 | 1 | (3320,-60) | Prefab 待建；`terrain[5]` |
| G7（旗丘，3600–3960） | ground-360 | 1 | (3780,120) | Prefab 待建；`terrain[6]` |
| 浮岛 A (2540,120) | floater-a-v4 | 1 | (2540,0) | Prefab 待建；`floaters[0]` |
| 浮岛 C (2840,120) | floater-a-v4 | 1 | (2840,0) | Prefab 待建；`floaters[2]` |
| 浮岛 D (3050,160) | floater-140 | 1 | (3050,40) | Prefab 待建；`floaters[3]` |
| 木箱 ×4 | crate-v4 | 4 | (450,60) (950,60) (1930,220) (3380,60) | Prefab 待建；mechanisms crate |

- 浮岛 B (2840,220)：**不换模型**（方案四，等 Bug1 结论）。Blender 场景里是
  一个 160×120×240 的灰色程序盒子（中心 y=160，即顶 220、底 100），只作占位；
  Cocos 侧继续由 `syncFloaters` 驱动灰盒节点，**不得**把灰盒盒子当作 Prefab 导入。
- 注意：浮岛 B 的底（y=100）比浮岛 C 的顶（y=120）低 20——两座岛在关卡数据里
  就是上下交叠 20 个单位（B 在 C 正上方、同 x）。Blender 渲染如实呈现了这一点
  （cam-floater 帧里站在 C 顶的羊被 B 的体积盖住，见场景报告 §5）。
  这是关卡数据的固有几何，不是组装错误；是否调整须 ChatGPT 裁决，**不得擅自改数据**。

## 二、新增实例（只给数据与步骤，不写进测试工程）

新增 71 个实例（95 − 17 已有 − 1 灰盒 B − 1 羊视觉替身 − 5 FX 预览件 = 71；
背景 22、装饰 40、机关道具 9，见下表）。
拟议 Prefab 路径均为 `assets/resources/level1/<名>`（只新增该目录，不动场景文件）。

| 实例 | GLB（生产目录 `assets/`） | 数量 | 摆放（逻辑） | Cocos 接入方式（待批准后实施） |
|---|---|---|---|---|
| 石柱 N1 | `01-pillar/stone-pillar-n1.glb` | 1 | (620,60)，底面原点 | 拷入 `level1/`，建独立 Prefab；`mechanisms stone` 分支（仿木箱 `modelNode`，带回退灰盒） |
| 弹簧 N2 | `03-spring/spring-n2.glb` | 3 | (1480,40) (2370,40) (3480,40)，底面原点 | 同一 Prefab 实例化 3 次；压缩动画由程序做节点 Y 缩放，不在模型内 |
| 终点旗 N3 | `03-flag/finish-flag-n3.glb` | 1 | (3760,240)，底面原点 | 建 Prefab；立于 G7 顶（240） |
| 星星 N4 | `01-star/star-n4.glb` | 1 | (1670,180)，**中心原点** | 建 Prefab；按中心点对齐（不是底面） |
| 检查点 N5 | `03-checkpoint/checkpoint-n5.glb` | 3 | (1260,60) (2340,60) (3050,160)，底面原点 | 同一 Prefab 实例化 3 次；**新设计造型，待用户/ChatGPT 确认后才接入** |
| 远山近/中/远 | `02-sky/mountain-near|mid|far.glb` | 4/3/4 | 见 layout（depth -730/-1100/-1500，scale 0.4/0.45/0.5） | 各建 Prefab；背景层 L0/L1；**天空 3D 化与方案 §6.3（2D 视差）不一致，待定**——如改回 2D，这 11 个实例作废 |
| 云 | `02-sky/cloud-small|medium|large.glb` | 各 2 | 见 layout（depth -800/-900/-1000，高 380–520） | 各建 Prefab；漂移由程序做，不在模型内 |
| 远景树 | `04-decor/tree-round|tree-pine.glb` | 3/2 | (400,60) (1200,60) (1800,60) (2600,0) (3000,0)，depth -300 | 各建 Prefab；L1 层，无碰撞 |
| 草丛/花/三叶草/蘑菇/石块 | `04-decor/grass-tuft-a|b, flower-daisy|yellow, clover, mushroom, rock-a|b.glb` | 12/10/6/4/8 | 见 layout（全部在地面顶面，不挡玩法元素） | 按种各建 Prefab，实例化摆放；无碰撞 |

- 弹簧底座注意：弹簧实例的底面 y=40，比地面顶（60）低 20——与灰盒一致
  （灰盒底座圆柱占 y 40–60，顶面与地面齐平）。新模型放下去后金属底座盘会被
  地面盖住，只露红线圈（60–96）。Blender 渲染如实呈现了这一点。
  样板图里弹簧底座是露在地面上的；两者不一致已记入未解决问题，**不得擅自
  把弹簧抬高到 60**（那是改关卡数据）。
- 石柱 GLB 实测高 124.86（倒角超 4.86），规格是 120——接入时以实测为准。

## 三、不进游戏的实例（Blender 预览替身，严禁导入 Cocos）

| 实例 | 说明 |
|---|---|
| 羊 V2.1（`Sheep_Spawn_V21`，出生点 120,60） | Blender 视觉替身。V2.1 路线 A/B 均未批准；游戏继续用 V2.0。**不得**把 V2.1 GLB 拷入工程、不得替换 V2.0 |
| 落点阴影 / 抛物线 / 尘土 ×3（L7，`06-fx/*.glb`） | 静态预览件。运行时是 N7/N8 2D 贴图 + 程序行为（阴影缩放/变淡、抛物线只在拖拽时显示）+ 正式尘土粒子；见 `assets/06-fx/README-cocos-integration.md` 与 `drop-shadow-parabola.ts`（参考实现，未接入） |

## 四、材质与贴图（去重口径，Windows 端执行）

- 8 个已有 GLB 各内嵌同一套 3 张贴图（草/泥土/岩石，共 833,391 B）+ 木箱
  1 张（148,744 B），合计内嵌贴图实测 5,982,481 B，重复 7 份——**去重未做**。
- 新建 22 件 GLB 内嵌贴图 0 张（石柱原型自带的 1 张岩石贴图除外，不新增）。
  v4 四张贴图已以共享文件形式放在生产目录 `assets/textures/`（草 501,794 B /
  泥土 170,717 B / 岩石 160,880 B / 木 148,744 B，SHA 与任务书一致），供 Cocos
  侧共用材质。
- 去重须重导出 v4，**另行批准**；512 版本未做，画质须用户看对比图确认。
  在批准前，Windows 端只做导入核对，**不得擅自改 GLB、不得擅自去重**。

## 五、与 `scene3d-layout.ts` 的关系（只读对照）

- `MODEL_SCALE = 60.71` 与本布局一致；`LEVEL1_MODEL_PATHS` 的 8 条路径
  就是表一的 Prefab 路径（GLB 文件本身不能按路径当 Prefab 加载——2026-12-08
  已证实，须由 GLB 建独立 Prefab，羊的 `sheep/fluffy-sheep-runtime` 同一做法）。
- `terrainModelPlacements / floaterModelPlacements / crateModelPlacement`
  算出的 17 个实例与本布局表一逐个一致（中心 x、底面 y、缩放 60.71）。
- `BACKDROP_SPEC`（天空/远景/装饰规格）与 `PENDING_PROP_MODELS`
  （N1–N5）现在有了对应的生产资产与摆放数据（表二），但代码侧仍是
  “只有规格、没有实现”的状态——**本文件不改代码**，接入须另行提案与审核。
- `upgradeToModels` 的回退逻辑不变：Prefab 未建 / 资源缺失时灰盒保留；
  本布局里任何一个新模型出问题，删掉该 GLB 即回退灰盒（须按方案 §11 执行）。
