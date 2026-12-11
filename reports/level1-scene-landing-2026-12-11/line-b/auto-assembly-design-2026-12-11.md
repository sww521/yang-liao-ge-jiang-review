# 第一关完整 3D 场景 · 自动组装方案（线 B）

- 日期：2026-12-11；版本：v0.4.0-line-b
- 性质：**设计 + 扩展代码 + 试验包 + 接线提案**。本机无 Creator，全部只经过
  静态检查（`node --check` / `tsc --noEmit`）与 Mock 冒烟，**未在 Cocos Creator
  3.8.6 上验证**，不得声称已验证可用。
- 依据（只读回读）：Prefab 扩展 v0.3.0（`hidden_files/prefab-auto-v03-2026-12-11/`）；
  场景组装报告（`hidden_files/level1-scene-production-2026-12-11/scene/`）与修正后
  布局数据（`hidden_files/level1-scene-landing-2026-12-11/line-a/scene/level1-layout-v2-corrected.json`，
  95 实例，SHA `31a543c9…`）；测试工程只读文件
  `scene3d-layout.ts`（17 实例 + `resources.load('level1/<名>', Prefab)`）、
  `LevelView.ts`（灰盒先建、模型异步替换、加载失败回灰盒）、`first-level.ts`
  （FIRST_LEVEL_V2，未切换，GameFlow 仍跑 V1）。
- 边界：**不访问正式工程（含只读）**；`first-level.ts`、`LevelView.ts`、
  `GameFlow.ts` 冻结，只读参考，本线不改；不改 Bug1/2/3 物理、碰撞、玩法逻辑；
  不改关卡坐标或碰撞数据；不把 Blender 渲染冒充 Creator 实机效果；不让用户
  手写代码；不推送、不发 Release；完成即停，等 ChatGPT 审核。

## §0 结论（先给结果）

- 自动组装分两层，各走各的验证链，互不冒充：
  1. **编辑器层（本线已交付代码）**：扩展 `ylgj-prefab-auto` v0.4.0（`line-b/extension/`）
     把 29 个 GLB 转同名 Prefab（4 批、逐批人工确认门控），再按内置 `layout.json`
     在专用预览场景 `level1-assembly-preview` 里自动建分层父节点、摆放 88 个实例。
     预览组装只验证“资产进得来、摆得对、拆得掉”，**不等于游戏里已接线**。
  2. **运行时层（本线只给提案，不实施）**：`line-b/runtime-wiring/` 给出新数据模块
     `level1-assembly-layout.ts`（纯函数，可独立编译检查）与精确接线说明
     （往 `scene3d-layout.ts` 加 21 条路径与三组摆放函数、往 `LevelView.upgradeToModels`
     加分支、只加分支不改现有逻辑）。**须 ChatGPT 审核通过 + 用户明确批准后才改
     LevelView.ts / scene3d-layout.ts**；批准前游戏继续跑灰盒 + 8 个已有模型
     （待 Prefab 建好后经现有 `upgradeToModels` 替换）。
- 单资产试验包（`line-b/trial/`）：独立扩展 `ylgj-scene-trial` v0.1.0，只做
  ground-v4 一个资产从导入、建 Prefab、摆 6 实例、核对、回退演练全流程；
  试验包通过是跑批量与完整组装的前提，不是可选项。
- 最大未验证项仍是 v0.3.0 的两项：`scene:create-prefab` 在 3.8.6 是否生效；
  真实 `.glb.meta` 结构（测试工程与目标工作区内 0 个 `.glb.meta`，假设未经
  真实文件核对）。另新增一项：`contributions.scene` 字符串形在 3.8.6 是否
  被接受未核实——本版已改官方文档对象形消除该疑问，但对象形本身也须
  Windows 实测确认（见 §7）。

## §1 架构总览

```
Blender 生产资产（24 件 GLB，生产目录）
        │ ① 人工拷入（只拷 GLB，不拷 .blend；同名已存在即停）
        ▼
测试工程 assets/resources/level1/（8 已有 + 21 新增 = 29 件 GLB）
        │ ② 扩展 v0.4.0：asset-db 查询 → 场景脚本临时节点 →
        │    scene:create-prefab → 六项文件校验 → 人工确认（4 批门控）
        ▼
29 个独立 .prefab（与 resources.load('level1/<名>', Prefab) 一一对应）
        │ ③ 扩展 v0.4.0 菜单 ⑥：按 layout.json 在预览场景自动摆放
        ▼
预览场景 level1-assembly-preview（88 实例，分层 L0/L1/L2/L3/L4/L6）
        │ ④ 人工目视核对（位置、尺寸、遮挡）→ 截图留证
        ▼
运行时接线提案（runtime-wiring/，未实施，待审核批准）
        │ ⑤ scene3d-layout.ts 加路径与摆放函数 → LevelView.upgradeToModels 加分支
        ▼
游戏内 LevelView：灰盒先建 → 异步换模型 → 失败回灰盒（现有机制不变）
```

- 两条验证链分开记分：编辑器链（Prefab 建没建、摆没摆对）与运行时链
  （游戏里换没换上、回退生不生效）各有自己的判定标准（§8），一链通过
  不得冒充另一链通过。
- 扩展不写任何 `.prefab` / `.scene` / `.meta` 文件，不写 UUID，不自动保存
  场景，不自动删除资产（与 v0.3.0 一致）。预览场景 `level1-assembly-preview`
  由用户在编辑器里手动新建（File → New Scene，见扩展 README §5），扩展
  只在里面放节点，绝不创建场景文件。
- 游戏相机与关卡逻辑不动：CameraRig（SKY_BLUE Clear Color、跟随逻辑）、
  GameFlow、LevelView 的 build / syncFloaters / hideCrate / hideStar 引用与
  流程全部保留；新资产只通过 `upgradeToModels` 的新增分支接入（提案），
  不碰现有分支。

## §2 资产清单（29 个，分 4 批 + 试跑）

| 批次 | 资产 | 实例数 | 层 | 说明 |
|---|---|---|---|---|
| 试跑 | ground-v4 | 6（G1×4、G5、G6） | L2 | 唯一试跑资产；全流程演练 |
| 第 1 批 | floater-a-v4、crate-v4、floater-140、ground-140、ground-240、ground-360、ground-thin-240 | 11 | L2/L3/L4 | 已有 7 个（v0.3.0 的批量范围）；地形收尾 + 静态浮岛 + 木箱 |
| 第 2 批 | stone-pillar-n1、spring-n2、finish-flag-n3-v2、star-n4、checkpoint-n5 | 9 | L4 | 机关道具；石柱 1、弹簧 3、终点旗 1、星星 1、检查点 3 |
| 第 3 批 | mountain-near、mountain-mid、mountain-far、cloud-small、cloud-medium、cloud-large | 17 | L0/L1 | 天空；远山 11、云 6 |
| 第 4 批 | grass-tuft-a、grass-tuft-b、flower-daisy、flower-yellow、clover、mushroom-v2、rock-a、rock-b、tree-round、tree-pine | 45 | L1/L6 | 装饰；远景树 5 + 地面装饰 40 |
| **合计** | **29** | **88** | — | 与 layout.json 的 88 个运行时实例一致 |

- 不进游戏的 7 个 layout 实例（95 − 88）：浮岛 B 灰盒占位（asset 为空，
  继续由 `syncFloaters` 驱动灰盒，方案四，等 Bug1 结论）、羊 V2.1 视觉替身
  （V2.1 未批准，严禁拷入工程）、FX 预览件 3 种 5 实例（落点阴影/抛物线/
  尘土是运行时 2D 贴图 + 粒子，不进 GLB）。
- 排除检查：每批开始前扩展扫 `assets/resources/level1/` 目录名，一旦出现
  `blob-shadow-preview` / `parabola-preview` / `dust-puff-preview` /
  `sheep-v21` / `fluffy-sheep-v21` 即拒绝运行（fail-closed，须人工移出文件
  后再跑）。只比文件名，不读、不删文件。

## §3 数据流与坐标换算

- 唯一数据源：`level1-layout-v2-corrected.json`（95 实例，SHA `31a543c9…`）。扩展内置 `layout.json` 由
  脚本从它生成（只留运行时需要的 88 实例与 8 个字段：id、asset、layer、
  x、y、depth、rotZ、scale），生成时 SHA 已核对源文件
  （`31a543c9613f156152f4f3ed07c3e7591532faaaa7bf6a9fef8681ac22cedc65`）。
  layout.json 内嵌 source_sha256，改源文件须重新生成，不得手改内置表。
- 换算（与 `scene3d-layout.ts` 的 MODEL_SCALE = 60.71 一致，预览组装与
  运行时共用同一口径）：
  - 场景坐标 = 逻辑坐标：节点位置 `(x, y, depth)`，即 layout 的 logic.x /
    logic.y / logic.depth（depth 为负表示背景远离相机，相机在 -Y 侧）。
  - 实例缩放 = `60.71 × layout.scale`（地形/浮岛/木箱/机关/装饰 scale 1.0；
    远山 scale 0.4 / 0.45 / 0.5）。
  - 绕 Z 旋转 = layout.rotation_z_deg（本批全部 0.0，字段保留以备后续资产）。
  - GLB 原点一律底面中心（生产时逐件核对 bbox min.y = 0），layout 的
    logic.y 就是底面高度；**唯一例外是星星**：原点在中心，layout 的
    (1670,180) 是中心点，与 LevelView 现有星星球心 (star.x, star.y) 一致，
    摆放时不做底面换算。
- 已知几何问题原样带入组装，不擅自修（须 ChatGPT 裁决，见场景报告 §5）：
  浮岛 B 底（y=100）比浮岛 C 顶（y=120）低 20，上下交叠；弹簧底座埋入地面
  20，只露红线圈；画面下方约 45% 空天、远山帧顶被切；G1 四块平铺接缝。
  预览组装会如实呈现这些问题，目视核对时记录，不得在组装时私自移位。

## §4 节点分层设计

### 4.1 预览组装分层（编辑器，扩展自动建）

```
Level1_Assembly_Preview（组装根节点，拆除时整个删除）
├── L0_Sky（13：远山远/中 7 + 云 6；depth -1500/-1100/-1000/-900/-800）
├── L1_FarView（9：远山近 4 + 远景树 5；depth -730/-300）
├── L2_Terrain（10：G1×4、G2、G3、G4、G5、G6、G7）
├── L3_Floaters（3：静态浮岛 A、C、D；浮岛 B 不进组装，仍是灰盒）
├── L4_Props（13：木箱 4、石柱 1、弹簧 3、终点旗 1、星星 1、检查点 3）
└── L6_Decor（40：草丛 12、花 10、三叶草 6、蘑菇 4、石块 8）
```

- L5（羊）与 L7（效果）**不在预览组装里建**：羊是游戏运行时对象（继续用
  V2.0，V2.1 未批准），效果是运行时 2D 贴图 + 粒子；预览场景里建空父节点
  会让人误以为它们已摆好，故不建。
- 组装是幂等的：重跑菜单 ⑥ 时先删旧根节点再重摆，不叠加、不重复。
- 组装成功标准：88 个实例全部到位；缺 Prefab 的实例留空并记入
  `assemble-last-run.json`，只算“部分组装”，不得声称完整组装。

### 4.2 运行时分层（提案，未实施）

- 沿用 LevelView 现有结构：模型实例直接挂到 LevelRoot（`this.node`）下，
  与灰盒同一父节点，替换时引用映射（`terrainNodes` / `floaterNodes` /
  `crateNodes`）同步指向模型实例——现有 `swapGreyBoxForModel` 的做法，
  新增分支照此办理，不另起分层节点。
- 背景（L0/L1）与装饰（L6）建议挂到两个新建的空父节点 `BackdropRoot` /
  `DecorRoot`（LevelRoot 的子节点，build 时新建、重建时销毁），只为
  Hierarchy 清晰与一键隐藏调试，不参与玩法、不参与碰撞。是否新建这两个
  父节点由 ChatGPT 裁决（提案里写为可选项，默认不建也能跑）。
- 羊始终是视觉中心：背景饱和度低于羊（生产清单已按此做），装饰不得遮挡
  羊、木箱、浮岛、抛物线（摆放后逐个目视，挡了只移装饰实例，不改关卡数据）。

## §5 与 LevelView / scene3d-layout 的衔接点

### 5.1 已有机制（不动，直接复用）

| 现有机制 | 位置 | 组装如何用它 |
|---|---|---|
| `resources.load('level1/<名>', Prefab)` + `instantiate` | `primitive-factory.ts` `loadModelNode` | 全部 29 个 Prefab 都走这条加载路径；Prefab 未建 / 资源缺失时 `onReady(null)`，灰盒保留 |
| 灰盒先建、模型异步替换 | `LevelView.build` → `upgradeToModels` | 新资产只加分支，不改现有地形/浮岛/木箱分支；`buildSeq` 代次校验、过期回调丢弃、孤儿实例销毁全部沿用 |
| 引用映射同步 | `LevelView.swapGreyBoxForModel` | 木箱替换后 `crateNodes` 指向模型实例，`hideCrate` 继续生效；浮岛同理，`syncFloaters` 继续生效 |
| 失败回灰盒 | `loadModelNode` 的 `console.warn` + `onReady(null)` | 任何一个新模型加载失败都不影响游戏进行，只留灰盒 + 日志 |
| 关卡数据 | `first-level.ts` FIRST_LEVEL_V2（只读） | 摆放坐标、弹簧角度/力度、检查点、星星、终点旗全部以它为准；组装不改数据 |
| 相机与底色 | `CameraRig`（SKY_BLUE Clear Color、Y=560/Z=560/42°/FOV 50） | 组装不碰相机；预览场景用编辑器默认相机只看摆放，不冒充游戏相机帧 |

### 5.2 新增接线（提案，未实施，见 `runtime-wiring/`）

| 新增项 | 位置 | 内容（只加，不改现有行） |
|---|---|---|
| 21 条 Prefab 路径 | `scene3d-layout.ts` `LEVEL1_MODEL_PATHS` | 石柱/弹簧/终点旗/星星/检查点/远山×3/云×3/草×2/花×2/三叶草/蘑菇/石块×2/树×2 |
| 三组摆放函数 | `scene3d-layout.ts`（新模块 `level1-assembly-layout.ts`，纯函数） | `propPlacements(level)`（石柱/弹簧/终点旗/星星/检查点 9 实例）、`backdropPlacements()`（远山/云/远景树 22 实例）、`decorPlacements()`（装饰 40 实例）；浮岛 B 永远排除、FX 永远排除 |
| 三个新增分支 | `LevelView.upgradeToModels` | 按现有模式调 `loadModelNode`；弹簧实例挂后记入 `springNodes`（供以后压缩动画做 scaleY 用，本线不做动画）；星星挂后记入 `starNode`（替换现有星星球，`hideStar` 继续生效）；检查点挂后记入 `checkpointNodes`；终点旗挂后替换现有旗杆 + 旗面 |
| 两个可选父节点 | `LevelView.build` | `BackdropRoot` / `DecorRoot`（可选项，默认不建也能跑，见 §4.2） |
| 模型替换计数 | `LevelView.modelSwapCount` | 沿用现有只读计数；新分支换上的实例同样计入 |

- 接线禁令：不改 `terrainModelPlacements` / `floaterModelPlacements` /
  `crateModelPlacement` 的任何一行；不改 `swapGreyBoxForModel` 的地形/
  浮岛/木箱逻辑；不改 `buildMechanism` 的灰盒生成（新模型失败时灰盒仍在）；
  不改弹簧触发、木箱破碎、星星收集、检查点、终点判定的任何逻辑。
- 终点旗形状：2026-12-11 11:35 落地任务书已确认纯红三角旗；生产资产做的是
  纯红矩形飘旗（按图 5），两者不一致。线 A 已交付 v2 三角旗资产
  （finish-flag-n3-v2.glb，376 tris）；组装与接线改用 v2 资产
  （`level1/finish-flag-n3-v2`，见布局 v2 与线 B 同步修复记录），待 ChatGPT 审核。
- 检查点造型待定（新设计，7 张图无依据）：同上，接线前须确认。
- 天空 3D 化与方案 §6.3（2D 视差）不一致：本线按任务书做 3D 版；如改回
  2D，11 个远山 + 6 个云实例作废，`backdropPlacements` 的天空部分作废。

## §6 失败回退设计

分层回退，每层独立，上一层失败不拖垮下一层：

| 层 | 失败情形 | 回退 | 谁执行 |
|---|---|---|---|
| GLB 导入 | GLB 未拷入 / 损坏（文件头校验失败） | 该资产跳过，记入报告；其余资产继续；游戏里该位置是灰盒 | 扩展：批开始前 `checkGlbFile`；人工：重拷 GLB |
| Prefab 创建 | `scene:create-prefab` 未生效（15 秒超时）或文件校验失败 | 停在该资产，不继续批量；坏 Prefab 人工删除后重跑；游戏里该位置是灰盒 | 扩展：失败即停；人工：删坏 Prefab |
| .meta 结构不符 | 真实 `.meta` 与假设不符 | 返回“无法判定”并停止，不得放行；把真实 `.meta` 留证反馈，等修订 | 扩展：fail-closed；人工：留证反馈 |
| 预览组装 | 某 Prefab 未建 | 该资产实例留空，记入 `assemble-last-run.json`，其余照摆；只算部分组装 | 扩展：留空 + 报告 |
| 预览组装 | 某实例加载/实例化失败 | 记入 errors 继续摆其余的；组装后 Hierarchy 核对 | 扩展：继续 + 报告；人工：核对 |
| 预览组装残留 | 拆除后根节点仍在 | 报错并提示人工在 Hierarchy 删除 | 人工 |
| 运行时加载 | Prefab 未建 / 资源缺失 / 实例化失败 | `onReady(null)`，灰盒保留，`console.warn` 留日志；游戏继续 | 现有 `loadModelNode` 机制 |
| 运行时重建 | build 重建后过期回调到达 | `buildSeq` 对不上，销毁孤儿实例，不换错节点 | 现有 `upgradeToModels` 机制 |
| 全部新美术有问题 | 多个新模型异常 | 删掉 `assets/resources/level1/` 下所有新 GLB，场景自动回退全灰盒；游戏逻辑零影响 | 人工（按 windows-package.md §8） |
| Draw Call / 包体超预算 | M1/M2 实测超限 | 先砍装饰（N9–N15）和背景细节，保核心玩法模型；材质合并 / 贴图 512 / 分包须实测后另行批准 | 待 M1/M2 后决定 |

- 扩展永不自动删除资产、永不自动保存场景、永不伪造标记（`trial-passed.json` /
  `batch<N>-passed.json` 只由人工确认菜单写，脚本只写 pending）。
- 每个 Prefab 建好后、每批跑完后、组装前后，都有人工目视核对步骤与截图
  留证要求（见扩展 README 与 checklist）。

## §7 真实接口清单（每项 API + 文档依据 + 验证状态）

核实日期 2026-12-11。状态分三档：**[已核实]**（官方文档原文可查）、
**[间接证据]**（官方论坛官方人员回答 / 第三方实测记录，非手册）、
**[未核实]**（查不到官方依据，不得当作已确认用）。

| # | 调用 | 用途 | 文档依据 | 验证状态 |
|---|---|---|---|---|
| 1 | `Editor.Message.request('scene', 'execute-scene-script', { name, method, args })` | 主进程调 scene.js 方法 | [已核实] 官方手册 3.5《Calling the Engine API and Project Script》：`ExecuteSceneScriptMethodOptions`（name/method/args）与调用示例原文 | 3.8.6 上桥接通否待 Windows 验证（试跑第 1 次运行揭示） |
| 2 | `contributions.scene = { "script": "./scene.js" }` | 注册场景脚本 | [已核实] 同上：对象形为手册唯一写法；官方 shader-graph 扩展（editor ≥3.8.2）亦用对象形 | 本版已改对象形；注册成功否待 Windows 验证 |
| 3 | `contributions.scene = "./scene.js"`（字符串形） | 同上（v0.3.0 用法） | [未核实] 官方手册只给对象形；2.4 版 package.json 参考另有顶层 `scene-script` 字段（字符串），与 3.x 的 `contributions.scene` 不是同一字段 | v0.3.0 的字符串形是否被 3.8.6 接受未核实；本版已改对象形，不再依赖字符串形 |
| 4 | `Editor.Ipc.sendToPanel('scene', 'scene:create-prefab', nodeUuid, prefabUrl)` | 调编辑器创建 Prefab | [间接证据] 官方 FAQ（2.4 / 3.0 / 3.3 版手册）原文有此调用；3.8 版手册 FAQ 未查到该条 | **3.8.6 生效性未验证**（本线最大未验证项之一）；第三方称 3.8.x 上 brittle、3.8.8 实测通过（PolicyLayer）与“改用场景进程序列化”（funplay MCP）两种说法并存，以 Windows 试跑为准 |
| 5 | `Editor.Message.send('scene', 'create-prefab', nodeUuid, prefabUrl)`（Editor.Ipc 不可用时的备用） | 同上 | [未核实] 查不到官方依据；只有第三方 MCP 文档称“scene create-prefab 消息可用时使用” | 未核实；备用路径是否生效待 Windows 验证（主路径失败时才走到它） |
| 6 | `Editor.Message.request('asset-db', 'query-asset-info', url)` | 查 GLB / Prefab 的 uuid | [间接证据] Cocos 官方论坛官方人员回答原文：`query-asset-info` 参数为 url、返回 `AssetInfo \| null`；另有 `query-asset-meta` | 3.8 手册未收录消息清单；3.8.6 上返回字段待 Windows 验证（试跑日志揭示） |
| 7 | `Editor.Message.request('asset-db', 'refresh-asset', url)` | 创建后刷新资产查询 | [未核实] 查不到官方依据；只有第三方 MCP 实测消息列表含 `refresh-asset` | 未核实；刷新是否生效待 Windows 验证（失败时不致命，只再查一次） |
| 8 | `Editor.Ipc.sendToPanel` / `Editor.Ipc.sendToMain` | 主进程 ↔ 面板 IPC | [已核实] 官方手册 3.1《IPC workflow》：`sendToPanel(panelID, message, ...args, callback, timeout)` 等 | 3.8.6 主进程 `Editor.Ipc` 可用否待 Windows 验证（代码已做 `typeof Editor.Ipc` 防御） |
| 9 | `module.paths.push(join(Editor.App.path, 'node_modules'))` 后 `require('cc')` | scene.js 里调引擎 API | [已核实] 官方手册 3.5 scene-script 页示例原文 | 待 Windows 验证（scene.js 加载成功即证实） |
| 10 | `director.getScene()` | 取当前场景 | [已核实] 官方手册 3.5 scene-script 页示例原文（`director.getScene().getChildByName("Main Camera")`） | 待 Windows 验证 |
| 11 | `assetManager.loadAny({ uuid }, cb)` | 场景进程加载模型/Prefab 资源 | [间接证据] 引擎 API（`cc.assetManager.loadAny` 为公开引擎 API）；官方手册有 Asset Manager 章节，loadAny 参数形未在本轮逐字核对 | 待 Windows 验证（试跑揭示） |
| 12 | `ModelAsset.createNode(cb)` / `cc.instantiate(asset)` | 把模型资源实例化成节点 | [未核实] GLB 主资源在 3.8 下到底走 `createNode` 还是 `instantiate` 分支，查不到官方依据；两支都已写好，由试跑日志的“经 createNode / instantiate”字样揭示 | 未核实；以试跑为准 |
| 13 | `Editor.Project.path` | 取当前工程路径（安全门） | [间接证据] 扩展常用 API，v0.3.0 已用；官方手册未在本轮逐字核对 | 待 Windows 验证（登记路径比对在试跑第 1 次运行揭示） |
| 14 | `resources.load('level1/<名>', Prefab, cb)`（运行时） | 游戏内加载 Prefab | [已核实] 项目内已有代码在用（`primitive-factory.ts` `loadModelNode`）；蓬松羊 `sheep/fluffy-sheep-runtime` 同一做法已在 Windows 验证 | 运行时链待新 Prefab 建好后验证（`resources.load` 验证见 checklist） |
| 15 | `node.setPosition / setScale / setRotationFromEuler / setParent / removeFromParent / destroy` | 场景脚本摆节点 | [已核实] 引擎公开 API（Node 变换接口）；项目内 `LevelView.ts` 同样用法 | 待 Windows 验证（组装步骤揭示） |
| 16 | `Editor.Message.request('asset-db', 'query-uuid' / 'query-url' / 'import-asset' / 'create-asset')` | 资产查询/导入（本线未用） | [未核实] 仅第三方 MCP 实测消息列表有；本线不调用，仅列为后续可选 | 未核实；本线不依赖 |

- 凡标 [未核实] 的，本线代码一律按“可能不存在 / 可能不生效”来写：调用
  前做 `typeof` 防御、调用后用 asset-db 轮询 + 文件校验判定成败、失败即停，
  不轻信发送成功。Mock、静态检查、Node 模拟结果一律标注为未验证，不得
  写成编辑器验证通过。

## §8 分批扩展方案（顺序、判定、停下点）

| 步骤 | 内容 | 通过判定（全部满足才算通过） | 停下点（任一不满足即停） |
|---|---|---|---|
| 0 前置 | 备份测试工程；8 已有 GLB 核对 SHA；21 新 GLB 拷入 `level1/`（只拷 GLB，同名已存在即停）；新建预览场景 `level1-assembly-preview`（空场景，保存一次） | 备份路径已记；29 个 GLB 都在目录里；排除检查通过（无 FX 预览件 / V2.1）；预览场景已建 | 任一 GLB 缺失/损坏/同名冲突；排除检查命中；无备份 |
| 1 试跑 | 试验包（或正式扩展菜单 ①）：ground-v4 建 Prefab → 摆 6 实例 → 核对 → 回退演练 | Console 日志齐全（§见试验包 README）；6 实例位置与 layout 一致（G1×4 中心 x=200/600/1000/1400，G5 2200、G6 3320，底面 y=-60）；拆除后 Hierarchy 无残留；Prefab 双击能打开、模型完整；截图 2 张 | 任一步日志/数量/位置不符；拆除残留；Prefab 打不开 |
| 2 试跑人工确认 | 按 README §2 第 5 步检查，点菜单 ⑧（试验包点 ③） | `trial-passed.json` 已写且 `humanConfirmed: true`；`trial-pending.json` 已删 | 未做人工检查不得点确认；确认前 Prefab uuid 变化须重跑试跑 |
| 3 第 1 批 | 7 个已有 Prefab | 每个走完“GLB uuid → 临时节点 → Prefab 已生成 → 六项校验通过 → 临时节点已删除”；逐个双击复核；点菜单 ⑧ 确认 | 任一失败即停（已完成的保留，重跑跳过）；未确认不得跑第 2 批 |
| 4 第 2 批 | 5 个机关 Prefab | 同上；另核对星星 Prefab 原点在中心（双击 Prefab 看原点位置） | 同上 |
| 5 第 3 批 | 6 个天空 Prefab | 同上；另核对远山 scale（近 0.4 / 中 0.45 / 远 0.5）在 layout 里，不在 Prefab 里改 | 同上 |
| 6 第 4 批 | 10 个装饰 Prefab | 同上 | 同上 |
| 7 完整组装 | 菜单 ⑥：摆 88 实例 | `assemble-last-run.json` 显示 placed=88、missing=[]；分层计数 L0=13、L1=9、L2=10、L3=3、L4=13、L6=40；逐层目视核对通过，截图留证；目视对照 7 张样板图（`review-repo/reports/level1-stage2-visual-sample-2026-12-10-*.png`，用户 2026-12-11 11:43 再次强调为场景落地的最终美术目标） | 缺任一实例只算部分组装；位置/遮挡问题记入报告，不得私自移位 |
| 8 关闭重开验证 | 关闭 Creator 再重开测试工程 | 29 个 Prefab 仍在、双击能打开；有条件时跑一次 `resources.load('level1/<名>', Prefab)` 验证加载成功 | 任一 Prefab 打不开即停下报告 |
| 9 运行时接线 | 另行提案，**本线不做** | 须 ChatGPT 审核通过 + 用户明确批准；按 `runtime-wiring/` 的接线说明实施 | 未批准不得改 LevelView.ts / scene3d-layout.ts |

- 每批之间设停下点：上一批未人工确认，下一批的菜单直接拒绝（代码门控），
  不靠人工自觉。任何一批失败都不影响前面已确认的批。
- 全部 29 个 Prefab 建好之前，游戏跑起来仍是灰盒（已有 17 实例待 Prefab）
  或部分模型——这是预期行为，不是故障。

## §9 未验证清单（摘要；完整版见 `unverified-list-2026-12-11.md`）

1. `scene:create-prefab` 在 3.8.6 是否生效（主路径 + 备用路径）。
2. 真实 `.glb.meta` 结构（0 个真实文件核对过；结构不符即“无法判定”并停止）。
3. Prefab 引用正确性（网格引用是否指向正确的 GLB 子资产；名称只作报告项）。
4. `contributions.scene` 对象形在 3.8.6 的注册（v0.3.0 字符串形未核实，本版已改）。
5. `execute-scene-script` 桥对异步方法（`loadAny` / `createNode`）的 await 行为。
6. GLB 主资源走 `createNode` 还是 `instantiate` 分支。
7. `Editor.Ipc` 在 3.8.6 主进程是否可用；`refresh-asset` 是否生效。
8. 登记路径安全门在 Windows 真实路径下的表现（大小写、斜杠、尾部斜杠、UNC、8.3 短文件名）。
9. 预览组装 88 实例的位置、尺寸、遮挡目视核对；M1（Draw Call）/ M2（包体）/ M3（4MB 规则）。
10. 运行时加载回退实测（Prefab 缺失时灰盒保留、日志明确）。

## §10 交付物清单（本线）

| 文件 | 内容 |
|---|---|
| `auto-assembly-design-2026-12-11.md` | 本文件（自动组装方案） |
| `extension/ylgj-prefab-auto/` | 扩展 v0.4.0：main.js / scene.js / package.json / layout.json（88 实例） |
| `extension/README-windows.md` | 扩展 Windows 操作说明（9 项菜单、分批步骤、回退） |
| `extension/checklist.md` | 扩展验证清单（设计保证 / 待 Windows 验证） |
| `trial/ylgj-scene-trial/` | 试验包 v0.1.0：main.js / scene.js / package.json / layout-trial.json（6 实例） |
| `trial/README-windows-trial.md` | 试验包 Windows 试跑步骤 |
| `trial/expected-results-trial.md` | 试验包预期结果与判定标准（成功/失败各什么样） |
| `trial/checklist-trial.md` | 试验包检查清单 |
| `runtime-wiring/level1-assembly-layout.ts` | 运行时接线数据模块（纯函数，未接入，`tsc --noEmit` 通过） |
| `runtime-wiring/level1-assembly-wiring-2026-12-11.md` | 运行时接线说明（精确到行，未实施，须审核批准） |
| `unverified-list-2026-12-11.md` | 未验证清单（逐项） |
| `line-b-report-2026-12-11.md` | 本线汇报（文件名、行数、SHA-256，原件抽查） |

- 全部文件只写在 `hidden_files/level1-scene-landing-2026-12-11/line-b/` 下；
  v0.3.0、生产目录、测试工程文件一个字节未动（SHA 抽查见汇报文件）。

## §11 样板图逐张对照（最终美术目标，2026-12-11 逐张看过后补写）

- 准绳：7 张样板图（`review-repo/reports/level1-stage2-visual-sample-2026-12-10-*.png`）
  是第一关完整 3D 场景的**最终美术目标**，用户 2026-12-11 11:43 再次强调；
  本轮落地工作的每一项交付都以它们为准绳，**不得因工具限制降低品质，
  不得用背景图片冒充 3D 实景**。本节逐张写清：图里有什么、本线组装达到
  什么、差距是什么、差距归谁（本线 / 线 A / 待裁决）。样板图是 AI 生成的
  效果示意（非 Cocos 实机渲染），对照的是风格、结构、比例、配色与构图，
  不是逐像素复制；图里羊的大小、相机角度凡与真实数据冲突的，以关卡数据
  与真实相机为准（见各图“不得照抄”项）。
- 阶段二四项缺口原样保留（本节不再写成通过）：①整体场景视觉验收；
  ②真实距离下羊脸可读性；③终点区与浮岛区真实单帧构图；④图 6 羊的真实
  单帧比例。

### 图 1 overview（整体关卡效果图，四区压缩排布的全关一览示意）

- 图里有什么：四区压缩在一帧里——起步草原（木箱、苔藓石柱、红帽蘑菇、
  白花黄花）、弹跳机关区（高台、红弹簧、发光金星星）、浮岛区（三座圆
  浮岛上下错落）、终点区（旗丘、纯红三角旗、守门木箱、弹簧）；草顶亮绿
  + 橙棕土层 + 灰岩底三层结构；远山三层淡绿 + 白云；羊大眼睛微笑跳跃，
  身后蓬松白尘土；地面纵深大、画面饱满。
- 本线达到：88 实例按真实坐标摆出，四区、地形 7 段、浮岛 4 座、机关 8 处、
  检查点 3 处、星星、终点旗、远山三层、云、装饰全部入画（预览组装）；
  三层结构（草顶/土层/岩底）与配色口径与图一致（亮绿草顶、橙棕土层、
  灰岩底、羊毛奶白最亮、红只给弹簧和终点旗——蘑菇红帽除外，见差距）。
- 差距（逐项）：
  1. 图 1 是**四区压缩排布的全关一览示意，不得当坐标依据**：真实关卡宽
     3960，单帧只能看到一区；预览总览拉远后地面只剩一条薄带、上下大片
     空天，羊只剩小白点（生产报告 §4 总览已如实记录）。不得把总览帧说成
     真实单帧。
  2. 图 1 的羊约真实 2.2 倍、大眼睛微笑可读；真实游戏相机下羊占屏高约
     8.4%（61 px），脸不可读（阶段二缺口②原样保留）。不得按图 1 的羊大小做。
  3. 图 1 的弹簧底座露在地面上（金属底盘 + 螺栓完整可见）；关卡数据弹簧
     y=40、地面顶 60，底座埋入地面 20，只露红线圈（生产报告 §5.2）。
     抬高即改关卡数据，本线不改；是否修美术呈现待 ChatGPT 裁决（线 A
     最小修正方案②）。
  4. 图 1 的旗丘是圆润草丘；生产 G7 是方正 360 宽地块（模型如此）。
     终点旗图 1 是纯红三角旗，落地任务书已定改为纯红三角旗；生产资产是
     纯红矩形飘旗，差异待线 A 修正（见 §5.2）。
  5. 图 1 的浮岛 B/C 有上下分层（上亮下暗/边缘高亮），生产未做（R6 保留）；
     且数据上 B 底比 C 顶低 20、同 x 上下交叠，站在 C 顶的羊会被 B 盖住
     （生产报告 §5.1），图 1 里 B/C 是错开的、没有交叠。交叠是关卡数据
     的固有几何，须 ChatGPT 裁决（线 A 最小修正方案①），本线不改数据。
  6. 图 1 的尘土是蓬松白云团带拖尾；本线尘土是静态预览件，不进游戏，
     正式尘土是 D 线运行时粒子（用户原话“精致，而不是粗制滥造”）。
  7. 图 1 的蘑菇是红帽；与用户“红色只给弹簧和终点旗”的要求有张力，
     待用户定夺（保留红帽，或改橙棕帽），本线不裁决。
- 本线组装对照图 1 的方法：预览组装后截总览帧（拉远，注明总览拉远、
  羊会变小）与四区帧，逐项核对上表“达到”项；差距项记入组装报告，
  不得写成已达到。

### 图 2 sheep-scale（羊比例图：前景大羊 + 浮岛 + 抛物线 + 远处红旗）

- 图里有什么：前景一只大羊（占画面约 1/3 高，大眼睛、微笑、黑蹄、
  身后白尘土）；木箱；红弹簧（金属底盘完整露在草地上）；淡黄白圆点
  抛物线弧线；远处浮岛（草顶 + 土层 + 岩底）；纯红矩形旗；刻面淡绿
  远山；花、三叶草、石块、圆冠树。
- 本线达到：木箱、弹簧、抛物线（运行时 2D 圆点弧，只在拖拽时显示）、
  浮岛、远山、装饰的模型与位置全部按 layout 摆出；弹簧红线圈 + 灰金属
  底座、木箱暖棕 + 金属包角、星星金黄的配色口径与图一致。
- 差距（逐项）：
  1. 图 2 的羊约为真实 2.2 倍（与图 6 同一口径）：**构图结论成立（羊是
     视觉中心、前景有虚化草叶），但羊大小未验证，不得按图 2 的羊大小做**；
     真实比例羊占屏高约 6.4%–8.4%，脸不可读（阶段二缺口④原样保留）。
  2. 图 2 的弹簧底盘完整露在草地上；关卡数据弹簧 y=40，底座埋入地面 20，
     只露线圈（同图 1 差距 3）。本线不改数据。
  3. 图 2 的远处红旗是矩形旗；落地任务书已定纯红三角旗，生产资产矩形旗
     待线 A 修正（同图 1 差距 4）。
  4. 图 2 有前景草叶虚化；生产装饰无前景虚化（虚化是相机景深行为，
     不在模型内；是否做由 ChatGPT 定）。
  5. 图 2 的抛物线是淡黄白圆点；生产预览件按图 2 做淡黄白（图 2 与图 4
     颜色本来就不一致，须定一种——待定，本线不定）。
- 试验包对照图 2 的方法：试验包只摆地面（ground-v4），对照的是图 2
  的地面三层结构与草顶配色，不对照羊、弹簧、抛物线、旗（试验包不含
  这些资产）。

### 图 3 floater-bc（浮岛 B/C 图：多座圆浮岛上下错落 + 羊跳跃）

- 图里有什么：五座圆形浮岛（草顶亮绿 + 橙棕土层 + 灰岩底，顶部有草丛
  小花），上下左右错落、互不遮挡；羊在岛间跳跃（大眼睛微笑）；背景是
  刻面淡绿远山 + 白云；岛与岛之间有明确空隙。
- 本线达到：静态浮岛 A、C、D 按 layout 摆出（floater-a-v4 ×2、floater-140
  ×1），三层结构与配色与图一致；浮岛顶部草丛小花由装饰实例覆盖。
- 差距（逐项）：
  1. 图 3 的浮岛互相错开、上下分层清晰（上亮下暗/边缘高亮）；数据上
     B 底比 C 顶低 20、同 x 交叠，B 是灰盒占位（方案四，等 Bug1 结论，
     不换模型），C 顶 20 会被 B 的体积切入，站在 C 顶的羊会被 B 盖住
     （生产报告 §5.1、cam-floater 帧已如实拍到）。R6 视觉分层未做。
     本线不改数据、不换 B 的模型。
  2. 图 3 的羊在岛间跳跃、大而清晰；真实比例羊小且浮岛帧里可能被 B 盖住
     （同上）。不得按图 3 的羊大小与位置做。
  3. 图 3 的浮岛是圆形；生产浮岛 A 是 160 宽方形变体（模型如此），
     与图 3 的圆形有形制差距，如实记录。
- 本线组装对照图 3 的方法：预览组装后截浮岛区帧（游戏相机），核对
  A/C/D 三岛位置与上下关系；B/C 交叠如实记录，不得修图掩盖。

### 图 4 thin-platform-star（薄高台 + 星星图：高台、木箱、发光星星、弹簧、抛物线）

- 图里有什么：薄高台（草顶 + 橙棕土层 + 灰岩底座，台面有木箱与草丛
  三叶草）；发光金黄五角星（带星芒与光晕）；羊从下方红弹簧跃起，
  白色圆点抛物线弧线指向星星；弹簧金属底盘完整露在泥地上；背景刻面
  远山；花、蘑菇、石块。
- 本线达到：薄高台 G3（ground-thin-240）、木箱（1930,220）、星星
  （1670,180，中心原点）、弹簧（1480,40）按 layout 摆出；星星金黄 +
  自发光材质、木箱暖棕、弹簧红线圈的配色口径与图一致。
- 差距（逐项）：
  1. 图 4 的星星有光晕星芒；生产星星是纯色无光晕（自发光材质在 Cycles
     下无辉光，Cocos 实机有无辉光待验证）。不得把 Blender 渲染的星星
     说成实机效果。
  2. 图 4 的弹簧底盘完整露在地面上；关卡数据弹簧 y=40，底座埋入地面 20
     （同图 1 差距 3）。本线不改数据。
  3. 图 4 的高台下是实心岩体；数据上 G3 与 G4 之间是 120 高的开放空洞
     （薄高台下方镂空，数据如此），生产如实呈现空洞。不得填补。
  4. 图 4 的抛物线是白色圆点；图 2 是淡黄白（颜色不一致，须定一种，
     待定，本线不定）。
  5. 图 4 的羊大而清晰；真实比例羊小（同图 2 差距 1）。
- 本线组装对照图 4 的方法：预览组装后截二区帧（游戏相机），核对薄高台、
  木箱、星星、弹簧四者的相对位置；星星光晕缺失记入差距，不得用后期
  补光冒充。

### 图 5 finish（终点图：旗丘、纯红旗、守门木箱、弹簧、尘土）

- 图里有什么：圆润草丘旗丘（满是小花三叶草）；纯红矩形飘旗（木杆 +
  球顶）；守门木箱；红弹簧（金属底盘露在草地上）；羊跃起、身后蓬松
  白尘土拖尾；刻面淡绿远山；蓝天白云。
- 本线达到：旗丘 G7（ground-360）、终点旗、守门木箱（3380,60）、弹簧
  S3（3480,40）、旗丘装饰（花/草）按 layout 摆出；红旗 + 木杆 + 球顶
  的结构与图一致（形状除外，见差距）。
- 差距（逐项）：
  1. **图 5 的旗是纯红矩形飘旗；本轮已定改为纯红三角旗**（落地任务书，
     2026-12-11 11:35；图 1 亦为三角旗）。生产资产是按图 5 做的矩形旗，
     与已定形状不一致，待线 A 修正方案；**不得恢复红白格旗**（任何一版
     都不许）。本线组装暂用矩形旗资产，如实记录差异，不擅自改资产。
  2. 图 5 的旗丘是圆润草丘；生产 G7 是方正 360 宽地块（模型如此）。
  3. 图 5 的弹簧底盘露在草地上；关卡数据弹簧 y=40，底座埋入地面 20
     （同图 1 差距 3）。本线不改数据。
  4. 图 5 的尘土是蓬松白云团带拖尾；本线尘土是静态预览件，不进游戏，
     正式尘土是 D 线运行时粒子（同图 1 差距 6）。
  5. 图 5 的羊大而清晰；真实比例羊小（同图 2 差距 1）。
- 本线组装对照图 5 的方法：预览组装后截四区帧（游戏相机），核对旗丘、
  旗、木箱、弹簧的位置；旗形差异单独列入组装报告，不得写成已符合图 5。

### 图 6 camera-frame（真实游戏相机单帧：地面铺满画面、木箱、弹簧、星星、羊）

- 图里有什么：真实游戏相机视角的单帧——地面铺满画面（无空天）、
  木箱、红弹簧线圈（直接坐在草地上）、薄高台边缘 + 发光金星星、
  羊跳跃带尘土拖尾、前景草叶虚化、地面花草三叶草密集。
- 本线达到：构图口径与图一致——地面铺满画面是组装目标，相机沿用
  现有跟随相机（Y=560、Z=560、约 42°、FOV 50），不另设相机；木箱、
  弹簧、星星、装饰的模型与位置按 layout 摆出。
- 差距（逐项）：
  1. 图 6 的羊约为真实 2.2 倍：**构图结论成立（地面铺满、羊居中、前景
     虚化），但羊大小未验证，不得按图 6 的羊大小做**（阶段二缺口④
     原样保留）；真实比例羊占屏高约 8.4%，脸不可读。
  2. 真实几何只有 240 深的地面 slab，真实相机下画面下方约 45% 是空天、
     远山在帧顶被切（生产报告 §5.3）；图 6 的地面铺满画面是绘本式纵深
     地面（几百单位深的草地）才做到的效果，真实数据做不到。是否要背景/
     虚空处理（如下方加远景地带、或接受空天），待用户/ChatGPT 定，
     本线不加任何不在数据里的东西。
  3. 图 6 有前景草叶虚化；生产装饰无前景虚化（同图 2 差距 4）。
  4. 图 6 的弹簧线圈直接坐在草地上、无底盘；生产弹簧有金属底盘（按图 2/
     图 4 做），且底盘埋入地面 20 只露线圈。弹簧底盘形态图 6 与图 2/图 4
     本来就不一致，以生产资产为准，差异如实记录。
- 本线组装对照图 6 的方法：预览组装后用游戏相机参数截一区与浮岛区单帧，
  核对“地面铺满”是否成立；下方空天与远山裁切如实记录，不得裁剪画面
  冒充铺满。

### 图 7 sheep-distance（羊距离三档图：近/中/远三档羊大小与脸部可读性）

- 图里有什么：三联档——近档羊巨大、脸部完全可读（大眼睛、眉毛、微笑、
  耳朵）；中档羊中等、脸可读；远档羊极小（只占画面约 5% 高）、脸不可读，
  只剩一团白毛 + 尘土拖尾；背景是草地、木箱、树、石块。
- 本线达到：无。本图不考核场景组装，考核的是**羊在真实游戏距离下的
  脸部可读性**——而组装不碰羊（羊继续用 V2.0，V2.1 未批准；羊与三羊
  参考图不一致的问题待定）。
- 差距（逐项，如实记录，不得写成已证明）：
  1. **图 7 真实游戏距离档脸部可读性未证明，不得写成已证明**：实测
     游戏相机下羊占屏高约 8.4%（61 px），虹膜仅 5.6 px、脸盘 19 px，
     只能辨认“有脸有表情”，转路线 B 也突破不了像素上限；须在拉近镜头、
     接受“辨认”、或 HUD 辅助之间三选一，等用户和 ChatGPT 定
     （阶段二缺口②原样保留）。
  2. 图 7 近档羊的脸（大眼睛、明确表情）是三羊参考图憨笑羊的标准；
     游戏内只有蓬松羊 V2.0，脸小、没有参考图的大眼睛和明确表情，
     犟角/酷酷两只无 3D 模型；差距属实，是否做新模型待定（用户
     2026-12-10 已确认，须做成参考图的样子，未立项）。
  3. 图 7 的尘土拖尾是蓬松白云团；正式尘土是 D 线运行时粒子，本线不做。
- 本线组装对照图 7 的方法：不对照——组装报告里写明“图 7 不在本线考核
  范围”，不得把组装通过写成羊脸可读已证明；游戏相机下羊三档截图
  （近/中/远）待 Windows 实机验证时再拍，与图 7 逐档核对。

## §12 线 D 契约 B1–B10（未实现，等 ChatGPT 裁决）

- 线 D 契约 B1–B10 由线 D 定义（回退方案《level1-scene-rollback-plan-2026-12-11.md》§5 清单与 §1 日志文本表），v0.4.0 未实现：扩展 main.js/scene.js、试验包与本文档中 0 处出现。线 B 同步修复（2026-12-11）在此补记标注，仍不实施。
- 契约摘要：B1 新日志文本逐字采用（E19/E20/E21、R2–R5）；B2 失败即停；B3 批量前重验试跑；B4 永不自动删资产/存场景/手写 .prefab/.scene/.meta；B5 last-run.json 保留字段；B6 不一致按矩阵处理记 E21；B7 运行时只记 Console 日志回灰盒；B8 新资产回退按回退方案 §2.2；B9 布局缺失按情形四；B10 安全门 fail-closed 与运行锁不变。新日志文本逐字见未验证清单 §七与线 D 回退方案 §1。
- 是否由线 B 实现、实现范围与顺序，等 ChatGPT 裁决；裁决前不得擅自改代码或文档声称已实现。
