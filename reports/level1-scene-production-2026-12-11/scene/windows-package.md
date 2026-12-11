# Windows 操作包：Creator 3.8.6 里完成第一关完整 3D 实景组装

- 日期：2026-12-11；执行方：用户 Windows 端（本机是 Linux，没有 Creator
  编辑器，**未完成 Creator 场景组装**——见 §0）。
- 依据：`scene/level1-layout.json`（95 实例，唯一数据源）、
  `scene/tools/cocos-layout-reference.md`（新旧实例对照）、
  `scene/tools/build_scene.py`（Blender 组装脚本，可复现）、
  `scene/renders/*.png`（7 张预览图，组装目标对照）。
- 边界：只在**测试工程**操作；正式工程禁止访问（含只读）；不改关卡数据、
  物理、碰撞、Bug1/2/3 代码；任何一步与本包不符（目标目录/同名 GLB/同名
  场景已存在、导入报错）即**停止并报告**，不得覆盖、不得强行继续。

## §0 明确声明：Linux 侧未完成 Creator 场景组装

- Linux 环境没有 Cocos Creator 编辑器（官方无 Linux 版），无法创建
  Creator 场景（`.scene`）、无法创建 Prefab（`.prefab`）、无法在编辑器里
  摆放节点、无法做 M1/M2/M3 实测。
- 本线交付的是：**全部 GLB 资产 + Blender 完整场景（`level1-full-scene.blend`）
  + 布局数据（`level1-layout.json`）+ 组装脚本 + 本 Windows 操作包**。
  Creator 场景组装、Prefab 创建、导入验证、Draw Call/包体/帧率实测，
  全部是 Windows 端的后续工作，按下述步骤执行。
- 不得把 Blender 渲染图说成 Creator 实机画面，不得把 Linux 估算说成实测。

## §1 准备

1. 确认测试工程是最新同步状态（按三方同步规矩：以用户 Windows 端实际文件
   与 SHA 为准；如工程不是最新，先同步，**不要**反向覆盖 Windows 工程）。
2. 备份：复制 `assets/resources/level1/`（如已存在）与 `assets/scripts/`
   到备份目录；记下备份路径。
3. 取资产：生产目录 `hidden_files/level1-scene-production-2026-12-11/assets/`
   下 24 件 GLB（新建 22 件 + 原型复制 2 件）。核对 SHA（见场景报告 §8
   SHA 表；石柱 `7f5bd3f5…`、星星 `2ad1fd0b…` 与原型原件一致）。
   **只拷 GLB**；`.blend` 源文件不进工程。
4. 目标目录：测试工程 `assets/resources/level1/`。该目录已有 8 个 GLB
   （ground-v4、floater-a-v4、crate-v4、五变体）；**同名文件已存在即停止报告**，
   不得覆盖——8 个已有 GLB 一个字节都不动。

## §2 导入新 GLB（共 21 件运行时 + 3 件不进游戏）

拷入 `assets/resources/level1/` 的 21 件（按种）：

| 资产 | 文件 | 数量 |
|---|---|---|
| 石柱 N1 | `stone-pillar-n1.glb` | 1 |
| 星星 N4 | `star-n4.glb` | 1 |
| 弹簧 N2 | `spring-n2.glb` | 1（实例化 3 次） |
| 终点旗 N3 | `finish-flag-n3.glb` | 1 |
| 检查点 N5 | `checkpoint-n5.glb` | 1（实例化 3 次） |
| 远山 | `mountain-near.glb`、`mountain-mid.glb`、`mountain-far.glb` | 各 1 |
| 云 | `cloud-small.glb`、`cloud-medium.glb`、`cloud-large.glb` | 各 1 |
| 草丛 | `grass-tuft-a.glb`、`grass-tuft-b.glb` | 各 1 |
| 花 | `flower-daisy.glb`、`flower-yellow.glb` | 各 1 |
| 三叶草 | `clover.glb` | 1 |
| 蘑菇 | `mushroom.glb` | 1 |
| 石块 | `rock-a.glb`、`rock-b.glb` | 各 1 |
| 远景树 | `tree-round.glb`、`tree-pine.glb` | 各 1 |

**不拷入**的 3 件（Blender 预览替身，严禁进工程）：
`06-fx/blob-shadow-preview.glb`、`parabola-preview.glb`、`dust-puff-preview.glb`
（运行时落点阴影/抛物线/尘土是 2D 贴图 + 粒子，见 §6）。

逐件导入核对（每件都要过）：
- 在 Creator 资源面板确认 GLB 显示正常、无报错；点开看网格、材质、贴图引用。
- 新 GLB 内嵌贴图 0 张（石柱原型自带 1 张岩石贴图除外）；如某件显示多出贴图，
  停下报告（与生产清单不符）。
- 石柱实测高 124.86（规格 120，倒角超 4.86），以实测为准，不用改模型。

## §3 创建 Prefab（共 29 个：8 已有 + 21 新增）

1. **GLB 文件本身不能按路径当 Prefab 加载**（2026-12-08 已证实：GLB 的
   Prefab 是子资源，文件路径 + Prefab 打不到它）。必须为每个 GLB 建一个
   **独立 `.prefab`**（与蓬松羊 `sheep/fluffy-sheep-runtime` 同一做法）。
2. 为 8 个已有 GLB 各建 1 个 Prefab（名与 `level1/<名>` 路径一致，
   见 `scene3d-layout.ts` 的 `LEVEL1_MODEL_PATHS`）。
3. 为 21 个新 GLB 各建 1 个 Prefab（`level1/stone-pillar-n1`、
   `level1/spring-n2`、`level1/finish-flag-n3`、`level1/star-n4`、
   `level1/checkpoint-n5`、`level1/mountain-near|mid|far`、
   `level1/cloud-small|medium|large`、`level1/grass-tuft-a|b`、
   `level1/flower-daisy|yellow`、`level1/clover`、`level1/mushroom`、
   `level1/rock-a|b`、`level1/tree-round|pine`）。
4. 每个 Prefab 建好后，在独立测试场景 `level1-import-test` 里拖入验证一次：
   显示正常、尺寸与 layout 一致（原点在底面中心，星星除外——星星原点在中心）、
   材质无黑斑（双灯下检查）。
5. Prefab 未建好之前，游戏跑起来仍是灰盒——这是预期行为，不是故障。

## §4 按布局数据摆放（只读 `level1-layout.json`，不改关卡数据）

- 换算：Cocos 单位 = 逻辑坐标；Prefab 缩放统一 60.71（`MODEL_SCALE`）；
  原点在底面中心（星星除外：按中心点 (1670,180) 对齐）。
- 17 个已有实例：按 `scene3d-layout.ts` 的 `levelModelPlacements()` 摆放
  （地形 10、静态浮岛 3、木箱 4；坐标见布局文件表一）。
  浮岛 B **不摆模型**，继续由 `syncFloaters` 驱动灰盒节点。
- 9 个机关道具：石柱 (620,60)、弹簧 (1480,40)/(2370,40)/(3480,40)、
  终点旗 (3760,240)、星星 (1670,180)、检查点 (1260,60)/(2340,60)/(3050,160)。
- 背景 22 个：远山 11（depth -730/-1100/-1500，scale 0.4/0.45/0.5）、
  云 6（depth -800/-900/-1000，高 380–520）、远景树 5（depth -300）。
- 装饰 40 个：按 layout 逐个摆放（全部在地面顶面）；**不挡羊、不挡木箱、
  不挡浮岛、不挡抛物线**——摆完后逐个目视，挡了就移（只移装饰实例，
  不改关卡数据）。
- 分层：按方案 §4 的 L0–L7（天空/远景 → 地形 → 浮岛 → 机关 → 羊 →
  前景装饰 → 效果层），羊始终是视觉中心。
- 关卡缺口 [1980,2000]、[2400,3120]、[3520,3600] 是设计（掉下去重生），
  **美术不得填补**。

## §5 灯光与材质设置

- 灯光：沿用工程内已有的双方向光（主光 + 补光），**不新增光源、不开实时阴影**
  （第一版用 blob shadow 代替，见 §6）。
- 逐件检查新模型在双灯下有无黑斑（弹簧、旗、星星、石柱重点查）。
- 材质：全部 PBR，粗糙度 0.85–0.9；羊毛奶白 (250,244,230) 是全场景最亮，
  场景饱和度比羊低半档。
- 贴图去重：**本轮不做**（须重导出 v4、另行批准）。共享贴图在生产目录
  `assets/textures/`（草/泥土/岩石/木，四张 JPG），只作对照；去重与 512
  版本等批准后再做，**不得擅自改 GLB**。
- 木箱 UV 竹帘问题（每块板显示全部 7 排木纹）、RockDark 补丁与泥土偏橙：
  未定，用户拍板前不动。

## §6 效果层（落点阴影 / 抛物线 / 尘土——不在 GLB 里）

- 落点阴影 N7、抛物线预览 N8 是 2D 贴图 + 程序逻辑（阴影挂羊下方随高度
  缩放/变淡；抛物线只在拖拽时显示），不是 GLB 导入。
  参考实现：`assets/06-fx/drop-shadow-parabola.ts`（未接入）与
  `assets/06-fx/README-cocos-integration.md`。
- 正式尘土粒子：D 线生命感样板是独立工作，不属本线；本线只给了静态预览
  件（不进游戏）。尘土须达到《羊羊大师》参考的蓬松白云团拖尾效果
  （用户原话：“精致，而不是粗制滥造”），静态图不能证明拖尾渐隐。
- 弹簧压缩：程序做节点 Y 缩放（scaleY 0.35–0.5），不用骨骼；木箱破碎沿用
  `hideCrate` 隐藏整模型 + 粒子待补。

## §7 验证清单与截图要求（逐项打勾，全部通过才算完成）

- [ ] M1：Draw Call 实测（单件 + 同屏）：独立测试场景实测，填实测值；
  Linux 估算（本线：全关按材质计 281，核心 183）**不得**当实测。
  目标 60 是项目自定目标（不是微信硬上限），保持不变；是否调整由用户
  在实测后定。
- [ ] M2：包体增量实测：构建一次微信小游戏包，填实测值；源 GLB 体积
  （全关 7,408,964 B）**不得**直接当构建包体。
- [ ] M3：微信 4MB 主包规则复核（以构建时查询为准）。
- [ ] 逐件导入显示正常（§2 清单），Prefab 全部建好（§3 清单）。
- [ ] 17 个已有实例位置与 `scene3d-layout.ts` 一致；G1 四块平铺接缝目视
      （明显则报“须做 1600 宽单块”，须批准，不擅自做）。
- [ ] 浮岛 B 仍是灰盒（未换模型）；B/C 上下叠放目视（B 底比 C 顶低 20，
      见场景报告 §5——如实记录，不得擅自改数据）。
- [ ] 弹簧底座埋入地面 20（只露红线圈）如实记录；星星金黄醒目；终点旗
      立于旗丘顶（纯红矩形飘旗，**不得**恢复红白格旗）。
- [ ] 截图（真实第一关场景预览，跟随相机 Y=560、Z=560、约 42°、FOV 50）：
      起步/机关/浮岛/终点四区各 1 张 + 全景总览 1 张（注明总览拉远、羊会变小，
      不得冒充真实单帧）+ 羊近/中/远三档各 1 张。
- [ ] 完整一局试玩：木箱破碎、浮岛移动、弹簧、星星收集、终点旗全部正常；
      装饰不遮挡玩法视线。
- [ ] 全程只动测试工程；正式工程未访问；测试工程原有文件未改（除
      `LevelView.ts` / `primitive-factory.ts` 按另行批准的方案加分支外，
      且改前已备份）。

## §8 回退

- 某个新模型有问题：删掉该 GLB，该位置回退灰盒（`modelNode` 带回退逻辑）。
- 全部新美术有问题：删掉 `assets/resources/level1/` 下所有新 GLB，场景
  自动回退全灰盒；游戏逻辑零影响。
- Draw Call / 包体超预算：先砍装饰（N9–N15）和背景细节，保核心玩法模型；
  材质合并 / 贴图 512 / 分包须 M1/M2 实测后另行批准，不得擅自做。
