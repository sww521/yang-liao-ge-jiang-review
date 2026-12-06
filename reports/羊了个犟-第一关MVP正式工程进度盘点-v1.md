# 《羊了个犟》第一关 MVP 正式工程进度盘点 v1

- 盘点日期：2026-12-06
- 盘点方式：只读审计（只检查、分析、形成报告；**未修改任何代码、场景、资源、Prefab、Meta、UUID**）
- 盘点范围：第一关《第一次犟起来》（P1 步骤 4，阶段 5 进行中）
- 设计依据：第一关重设计方案 v8（`第一关重设计方案-v8-2026-12-05.md`）
- 实施计划：P1 实施计划 v7（`P1-步骤4实施计划-v7.md`）与阶段 5 验收计划（`P1-步骤4-阶段5验收计划-2026-12-05.md`）

## §0 结论先说

- **第一关 MVP 的代码层（Node 可验证部分）已基本完成**：19 个 TS 文件、3,410 行；`npm run typecheck` 0 错、`npm run build` 0 错；本次复跑 **843 项测试全部通过、0 失败**（npm test 180 + sweep-v2 663）。
- **第一关 MVP 尚未形成“完整可玩”**：决定性缺口全部在 Windows 端实机验证——阶段 5 验收 17 项未关闭、第二阶段 A（给 Game 加 RenderRoot2D，失败飘字渲染的前提）尚未实施、微信开发者工具构建与真机运行零证据、包体与性能零数据。
- **P0 缺项共 5 项**（见 §5）：阶段 2A、阶段 5 验收 17 项、微信构建验证、真机运行验证、浮岛 B 停稳专项结论。
- **灰盒球体可玩，不依赖 GLB**：蓬松羊 GLB 验收等级为 B（有条件通过，2026-12-06），尚未采用；MVP 灰盒期用运行时生成的奶白球体即可完整游玩，正式模型接入属 P2。
- **两个工程的状态不得混为一谈**：本机 Linux 工作区无场景文件、无 git；场景、Prefab、编辑器挂载、Creator 预览、微信构建、真机数据只在用户 Windows 端。本报告凡是 Windows 端才有的状态，一律标注来源与核实状态。

## §1 工程版本与核实方法

### 1.1 版本标识

- **本机 Linux 工作区工程无 git 仓库（已核实 `.git` 不存在），因此没有提交号。文件哈希即版本标识。**
- 工程路径：`~/workspace/cocos/yang-liao-ge-jiang-v2/`
- 19 个 TS 文件总计 3,410 行、158,512 字节；`assets/resources/white.png` 1 个（64×64，153 字节）；`assets/docs/` 12 个文档（含 v8 设计方案与 P1 实施计划 v7）。
- 关键文件 SHA-256（本轮实测，首 16 位；完整值见附录 A）：

| 文件 | SHA-256（首 16 位） | 行数 | 最后修改 |
|---|---|---|---|
| `assets/scripts/game/GameFlow.ts` | `1ba49e4be60b9ac9` | 503 | 2026-12-06 |
| `assets/scripts/core/sprint-stepper.ts` | `fc3b16b913397a43` | 385 | 2026-12-06 前 |
| `assets/scripts/core/first-level.ts` | `9a32ee32d1105fc5` | 93 | 2026-12-06 前 |
| `assets/scripts/core/effects.ts` | `2f7c14f5f43b05e0` | 118 | 2026-12-06 |
| `assets/scripts/components/EffectsView.ts` | `9a163ae0f1904a3e` | 106 | 2026-12-06（方案 B 版） |
| `assets/scripts/components/HudView.ts` | `1286ea8f597f9377` | 143 | 2026-12-06 |
| `assets/scripts/core/level-ground.ts` | `cf2e29f40ea01ce5` | 238 | 2026-12-06 前 |
| `assets/scripts/core/types.ts` | `42095fa94a522bec` | 132 | 2026-12-06 前 |
| `assets/scripts/components/SheepView.ts` | `a62867efc40e5bee` | 168 | 2026-12-06 前 |
| `assets/scripts/components/CameraRig.ts` | `e10254a0c9e5ae4f` | 150 | 2026-12-06 前 |
| `assets/scripts/components/GameBootstrap.ts` | `4b491354f551212f` | 64 | 2026-12-06 前 |
| `assets/scripts/core/screen-mapping.ts` | `3d06965dab03ab88` | 217 | 2026-12-06 前 |

- 审查仓库最新提交（本报告撰写时）：第四十五提交 `124f02d44273dce08ebc301880c80f42b1c51682`（GLB 验收报告 v1）+ 渲染图提交 `db81aa2818f1f48b023436daa7f8a0772bff7740`；角色表现计划 v7 为第四十四提交 `34d2a4715875a0e4e4006b71515990326e77a08a`。
- **用户 Windows 正式工程**（`D:\桌面文件\yang-liao-ge-jiang-v2`）：本机无法直接核实其文件状态；据此前用户回传，Windows 端已同步：阶段 5 旧同步包（19 个 TS + white.png）、A1 三文件（effects.ts、GameFlow.ts、EffectsView.ts A1 版）、HudView.ts 修复版、方案 B EffectsView.ts（`9a163ae0…`，与本机一致）。场景文件只在 Windows 端，本机无哈希、无副本。

### 1.2 核实方法与证据等级

- **A 类证据**：本轮实际读源码（19 个 TS 全文）+ 复跑测试（typecheck / build / npm test / 全部 sweep-v2 文件逐个跑）。
- **B 类证据**：此前阶段报告与 ChatGPT 复审结论（已注明出处文件），本轮未重新跑其全部细节，但关键行号已抽查核对。
- **C 类证据（Windows 端用户回传）**：用户在 Windows Creator 预览中的操作结果与截图转录，本轮未独立复核，以“用户 2026-12-06 回传”标注。
- ****：本机无法确认、且无 Windows 端回传的项目，一律标记，不得推测为已完成。
- ****：须用户在 Windows Creator / 微信开发者工具 / 真机上操作后才能确认的项目。

### 1.3 测试复跑结果（本轮实测，2026-12-06）

| 命令 | 结果 |
|---|---|
| `npm run typecheck` | 0 错 |
| `npm run build` | 0 错 |
| `npm test`（sweep 99 + sweep-level1 46 + bootstrap-check 35） | 180 通过，0 失败 |
| sweep-v2-data | 80 通过 |
| sweep-v2-failfloat | 109 通过 |
| sweep-v2-flow-logic | 45 通过 |
| sweep-v2-flow | 202 通过 |
| sweep-v2-fxroot | 35 通过 |
| sweep-v2-ground | 42 通过 |
| sweep-v2-hud | 11 通过 |
| sweep-v2-levelview | 31 通过 |
| sweep-v2-stepper | 108 通过 |
| **合计** | **843 通过，0 失败** |

- **证据等级说明**：843 项是 Node（mock `cc`）测试，只验证 TypeScript 逻辑、启动接线与流程；**不覆盖真实渲染、真实触摸、帧率、编辑器场景值、包体、真机性能**。不得把 Node 测试通过说成“Creator 运行通过”或“第一关已完整可玩”。

## §2 检查范围逐项结论

### 2.1 第一关场景和地图是否完整

- **数据层完整（A）**：`first-level.ts` 的 `FIRST_LEVEL_V2`（第 66–93 行）含：地图宽 3960、高 640；地形 7 段（[0,1600]@60、[1600,1740]@100、[1740,1980]@220 薄板、[1740,1980]@60、[2000,2400]@60、[3120,3520]@60、[3600,3960]@240）；机关 8 个（木箱1 (450,60) hp=1、石柱 (620,60)、木箱2 (950,60) hp=1、S1 (1480,40) 80°/700、高台木箱 (1930,220) hp=1、S2 (2370,40) 80°/700、守门木箱 (3380,60) hp=1、S3 (3480,40) 75°/780）；浮岛 4 座（A (2540,120,160,amp0)、B (2840,220,160,amp80,period3)、C (2840,120,160,amp0)、D (3050,160,140,amp0)）；检查点 3 个（A (1260,60) `ground-1`、B (2340,60) `ground-2-far`、C (3050,160) `floater-D`）；星星 (1670,180) r60；旗子 (3760,240) r55；`parLaunches: 9`；`springRearm: true`。缺口三处：[1980,2000]、[2400,3120]、[3520,3600]。证据：sweep-v2-data 80 项通过（含逐项数据断言）。
- **表现层生成完整（A，Node 层）**：`LevelView.build()`（`LevelView.ts` 第 31–100 行）按数据生成地形盒子、机关几何体、浮岛盒子、星星金色球、旗杆+旗面；`hideStar()`、`syncFloaters(time)` 齐全。证据：sweep-v2-levelview 31 项通过。
- **场景文件本身**：本机工程无 `.scene`/`.fire` 文件，无法核实 Windows 场景是否按蓝本搭建。Windows 端 Hierarchy 截图（2026-12-06，用户回传）显示顶层 9 个节点、HUD 8 个子节点齐全，但多了 3 个蓝本外节点（Main Light、Main Camera、Camera），两个灯、三个相机；此前确认的 MainCamera 对应 “Main Camera” 还是 “Camera”，须以 `GameBootstrap.mainCamera` 的 @property 引用为准，****，ChatGPT 裁决未出。
- **盒子真实尺寸**：Node mock 读不到盒子尺寸（阶段 3 已知局限，测试注释中有写明）；阶段 5 第 3 项“V2 地形显示（含盒子真实尺寸）”须 Windows 端确认。

### 2.2 羊的出生、移动、蓄力、冲刺和物理逻辑

- **出生（A）**：出生点 (120,60)；`GameFlow.loadLevel()`（`GameFlow.ts` 第 166 行起）置 `pos = level.start`、`phase = 'observe'`、`syncSheepNode()`；`SheepView.ensure3DBody()`（`SheepView.ts` 第 53 行起）在 Sheep 节点下生成奶白球体（蓬松羊半径 34，球心 (0,34,0)，颜色 (250,244,230)）。证据：bootstrap-check 35 项、sweep-v2-flow。
- **移动/承载（A，Node 层；B，实机）**：plan/charge 阶段浮岛承载由 `floaterCarryDx`（`level-ground.ts`）实现，`GameFlow.update()` 每帧在 plan/charge 时调用，sprint 阶段绝不承载；浮岛显示与物理共用 `levelTime` 有效模拟时间。证据：sweep-v2-flow、sweep-v2-ground。**实机承载（浮岛 B）是已知设计风险**（见 §7 R1）：约 10 万组合穷举证明真实玩法里羊从不停在浮岛 B 上，plan/charge 承载可能永远触发不了；阶段 5 §5 专项待 Windows 端实测。
- **蓄力（A）**：`chargeFeedback(pull, maxPull=260)`（`game-state.ts`）三档（light/medium/heavy）+ 风险区（power ≥ 0.85）；`SheepView.applyCharge()` 后仰（`leanBackDeg = power×22`）、羊毛抖动、风险区左右抖动；`HudView.showCharge()` 蓄力条 + 档位文字（风险区变红）。发射守卫：`onTouchEnd`（`GameFlow.ts` 第 257 行起）按松手最终坐标重算，`pullLength < 24 || power < 0.05` 取消发射回 plan。证据：sweep-v2-flow、sweep-v2-hud。
- **冲刺物理（A）**：`SprintStepper` 12 步单步顺序（`sprint-stepper.ts` 第 12 步统一按优先级定最终结果：终点胜利 > plate-missed > too-weak > fell > timeout > 继续）；重力 1400（`physics.ts` `stepVelocity`）；固定步进 `FIXED_DT = 1/60`、`MAX_STEPS_PER_FRAME = 5`、`MAX_FRAME_DT = 0.1`（`fixed-timestep.ts`，防雪崩）；弹簧离场重武装（`springRearm: true`，dist > 90 重武装）；木箱破坏条件（撞击速度×质量 ≥ 420×hp，hp=1；撞不碎则推箱，速度 ×0.7）；石柱反弹（`radius + 30` 内且 `vel.x > 0`）；`maxTime` 默认 6 秒超时。证据：sweep-v2-stepper 108 项、sweep-v2-ground 42 项、sweep 99 项。
- **屏幕拖动换算（A，Node 层；B，真机）**：`screenDragToLaunch`（`screen-mapping.ts`）相机反投影换算（透视单应，局部比例 X 约 0.55、Y 约 0.74 逻辑单位/像素）；`cameraBounds(3960, 1280×720) = {minX: 623.678, maxX: 3336.322}`，可见宽 1247.4。**真机核对未做**：`getLocation()` 原点、不同长宽比下可见区域（`view.getVisibleOrigin()`）须真机核对，`screen-mapping.ts` 注释中已明确写明。
- **三只羊数值（A，数据层）**：`sheep-data.ts` 的 `SHEEP_DEFS`（蓬松羊 r34/m1.3/restitution 0.78/maxSpeed 0.95；犟角羊 r30/m1.1/1.3 倍力量；酷酷羊 r27/m0.9/1.2 倍速度）与 `WOOL_MODIFIERS`（蓬松 restitution +0.12 → 实际 0.90；瘦毛 radius ×0.72、restitution −0.08、slip +0.35）；`effectiveStats()` 已实现。**但第一关只用蓬松羊**：`GameFlow.selectSheep()` 存在，但**没有任何 UI 入口调用它**（全工程 grep 仅 `GameFlow.ts:189` 内部 `showSheep` 调用）；选羊界面属后续版本（D 类）。

### 2.3 A/B/C 三个检查点及失败重生逻辑

- **检查点定义（A）**：`first-level.ts` 第 80–84 行，A (1260,60)、B (2340,60)、C (3050,160)；激活两分支规则（`level-ground.ts` `checkCheckpoint`、stepper 第 8 步）：静态检查点接地越过定义 x 即激活（不要求停稳）；C 须接地且实际站在配对浮岛 D 上（坐标逐值配对，不加 `FloaterDef.id`），不要求 x > 3050。证据：sweep-v2-ground、sweep-v2-flow。
- **激活提交（A）**：`GameFlow.submitCheckpoint()`（第 422–435 行）守卫 `index <= lastCheckpointIndex`（只进不退）；`resolveCheckpoint()` 按定义坐标配对身份与所属浮岛；激活时 `sheep.onProud()` + 世界飘字 '✓ 检查点'。证据：sweep-v2-flow 第 ⑦ 组 A→B→C→D 推进通过（L3 失败后重生回 C (3050,160)，`lastCheckpointIndex` 0→1→2 单调递增）。
- **失败重生（A，Node 层；B，实机）**：`respawnAfterFall()`（`GameFlow.ts` 第 449–471 行）：fell/timeout 回最新已激活检查点（未激活时回出生点）；重生点地面复核（`groundBelow` 为 null 或 |y−g| ≥ 1 时回退出生点）；相机 `snap()`；`phase` 回 plan；`sheep.onLose()`；A1 失败飘字按重生目标区分。普通重生**不重置**已破坏木箱、弹簧武装表、星星状态、发射次数；整关重试（`retry()` → `loadLevel(1)`）**才**全重置。证据：sweep-v2-failfloat 109 项、sweep-v2-flow。**实机确认（C 类证据）**：用户 2026-12-06 14:43 回传“羊翻车后正确回到之前激活的检查点、能继续拖动，重生机制正常”。
- **too-weak 停稳续拉（A）**：`GameFlow.ts` 第 405–411 行：phase 回 plan、羊留在停稳位置、`onStopResume()`、`hud.clearResult()`、A1 飘字「力度不够，再试一次！」；不调 `onLose()`、不进 `resolve()`。证据：sweep-v2-failfloat、sweep-v2-flow。
- **plate-missed（A，代码层；第一关 V2 不可达）**：`first-level.ts` 第 66–73 行无压力板机制，`plateOk()` 恒真；`GameFlow.ts` 第 414–415 行 plate-missed → `resolve(false, '门没开！先踩一下压力板')` → `showLose`。这是 `showLose` 在真实玩法里唯一可达的入口。**检查点 D 不加**：ChatGPT 已裁决本轮不加（区域四是否加 D，等 Windows 实机验收数据后再定）。

### 2.4 GameFlow、GameBootstrap、CameraRig、SprintStepper 调用关系

- **调用链完整（A）**：`GameBootstrap.onLoad()`（`GameBootstrap.ts` 第 45–49 行）运行时 `addComponent` 挂 5 个组件（SheepView→sheepNode、LevelView→levelRoot、HudView→hudRoot、EffectsView→Game、CameraRig→mainCamera，`camera.target = sheepNode`）→ `new GameFlow({sheep, level, hud, fx, camera})` → `flow.start()`（订阅 4 种触摸事件、`loadLevel(1)`）；`GameBootstrap.update(dt)` → `flow.update(dt)`；`onDestroy()` → `flow.destroy()`（取消订阅）。`GameFlow` 不挂场景、不靠 @property 拿引用，引用全部由 Bootstrap 注入。
- **GameFlow → SprintStepper（A）**：`onTouchEnd` 建 `SprintStepper`（传入 attempt 级集合：brokenCrates、pushedCrates、sharedSprings、usedShearing、pressedPlates、starCollected）+ `FixedStepRunner`；`update()` 每帧 `runner.frame(dtC)` 逐条 `handleStepOutcome(out)`，先 `levelTime = sprintT0 + out.time` 再处理；`handleStepOutcome` 分发事件（spring/stone/crate-break/crate-push/shearing/plate/checkpoint/star）→ 表现层调用 → `out.done` 时按优先级分流（win → resolve(true)；too-weak → plan；fell/timeout → respawnAfterFall；plate-missed → resolve(false)）。证据：sweep-v2-flow 202 项（含逐帧比对独立 stepper）。
- **GameFlow → CameraRig（A）**：`loadLevel` 按关卡宽度与屏幕尺寸算 `cameraBounds` 调 `setBounds` + `snap()`；重生时 `camera.snap()`；触摸换算读 `camera.cameraX/cameraY/cameraZ/lookY`。`CameraRig`（`CameraRig.ts`）：跟随模式默认 `overview = false`（阶段 4 由 true 改为 false）；指数平滑跟随（smooth=4）；`snap()` 立即贴合。**注意**：`CAMERA_X_MIN = 197` / `CAMERA_X_MAX = 763` 是旧关（960 宽）默认值，`loadLevel` 里 `setBounds` 已覆盖为 623.7–3336.3（1280×720）；但 `CameraRig.ts` 头部注释仍写 197–763（文档滞后，不改行为，列 P2 清理）。
- **GameFlow → LevelView / SheepView / HudView / EffectsView（A）**：`loadLevel` 调 `levelView.build(level)`、`hud.showLevel(level)`、`hud.showWool(wool)`；`update` 每帧末尾 `levelView.syncFloaters(levelTime)`；触摸/冲刺各节点调对应表现方法。证据：sweep-v2-flow、sweep-v2-levelview、sweep-v2-hud、bootstrap-check 35 项。
- **Editor 指南一致性**：`EDITOR-SETUP.md` 场景树蓝本（Game 挂 GameBootstrap；MainCamera / UICamera / MainLight / Sheep / LevelRoot / Canvas 同级；HUD 为 Canvas 子节点）与代码接线一致；**但 Windows 实际场景多了 3 个节点**（见 §2.1），且 MainCamera 引用归属未确认，。

### 2.5 开局、游戏中、失败、重试、胜利流程

- **开局（A，Node 层）**：`GameFlow.start()` → `validateLevels()` → `refreshScreenSize()` → `hud.bindRetry(retry)` → `loadLevel(1)` → phase 'observe'；`showLevel` 显示关卡名与教学文案、蓄力条归零、结果文案清空、RetryButton 隐藏；`showWool('fluffy')`。无开场动画/无 'intro' 阶段（`GamePhase` 只有 observe/plan/charge/sprint/resolve 五态，`types.ts` 第 35–41 行）；开局亮相表现属蓬松羊计划第一批（未实施，P2）。
- **游戏中（A）**：observe/plan 可开始拖动 → charge（蓄力反馈）→ sprint（冲刺，期间不许直接转向）→ resolve。发射计数：每次真实有效发射只计一次（`onTouchEnd` 有效松手处 `launches += 1`，唯一计数点）。
- **失败（A，Node 层）**：fell（`pos.y < killY(-80)` 或 `pos.x > levelWidth+40` 或 `pos.x < -60`）、timeout（单发 ≥ 6 秒）、too-weak（停稳未到旗）、plate-missed（V2 不可达）。失败惩罚唯一货币是发射次数（影响星级）；不加生命值、失败次数上限、游戏币惩罚、整关失败机制（已批准留存设计）。
- **重试（A）**：`retry()`（`GameFlow.ts` 第 493–496 行）→ `loadLevel(1)`：羊回出生点、发射次数清零、关卡重建、木箱/弹簧/星星/检查点全部重置。RetryButton 点击已接线（`HudView.bindRetry` + `GameFlow.start` 注入）；显隐修复已实施并经 Windows 实测（见 §2.6）。
- **胜利（A，结算；C，通关后出口）**：`resolve(true, stars)` → `hud.showWin(stars)`（「过关啦！★★★」）+ `sheep.onWin()` + RetryButton 显示；`onWinHook()`（`GameFlow.ts` 第 488–490 行）是**空钩子**，通关后无“下一关”入口（v8 C.8/C9 定死第四阶段再接；第一关 MVP 通关后只有“再试一次”）。评星：≤9 三星、10 二星、≥11 一星（`physics.starsForLaunches`）。
- **死类型**：`SprintResult` 的 `'trapped'`（`types.ts` 第 44 行）在 stepper 与 GameFlow 内 0 命中，疑似从未发出的死类型；`GameFlow` 的 else 分支用通用文案兜底。列 P1 清理（须单独变更提案，不得顺手改）。

### 2.6 HUD、按钮、触摸输入和 UI 交互

- **HUD 8 个子节点（A，代码层；B，实机）**：`HudView.onLoad()`（第 21–44 行）按名字找 LevelLabel / TeachingLabel / ChargeBar / ChargeLabel / WoolLabel / ResultLabel / RetryButton / PauseButton，缺失时控制台警告，不静默失败。证据：sweep-v2-hud 11 项、bootstrap-check 35 项。
- **RetryButton（A，已 Windows 实测）**：点击已接线（`HudView.ts` 第 46–48 行）；显隐：`setRetryVisible()`（第 81–83 行），`showLevel` 调 false（开局隐藏）、`showWin`/`showLose` 调 true（结算后显示）。**Windows 实测确认（C 类证据）**：用户 2026-12-06 14:34 回传“开局没有「再试」按钮 ✓ 正常；过关后出现「重试」按钮 ✓ 正常”。
- **PauseButton（C，未实现）**：`HudView.ts` 第 36 行只 `findNode('PauseButton')`，**没有任何点击绑定、没有任何暂停逻辑**；`GameFlow` 无暂停状态、无暂停接口。暂停功能尚未实现，列 C 类 P1（见 §4）。
- **触摸输入（A，Node 层；B，真机）**：`TOUCH_START`（仅 observe/plan 可开始）→ `TOUCH_MOVE`（蓄力反馈 + 风险区羊毛炸开）→ `TOUCH_END`（按松手最终坐标重算发射）→ `TOUCH_CANCEL`（不发射，回 plan）；拖动换算走相机反投影（见 §2.2）。**真机触摸手感（方向、蓄力长度、边缘透视偏差）**，须 Creator 预览与真机核对。
- **HUD 文案（A）**：关卡名、教学文案（「按住蓬松羊往左拖，松手冲！撞碎木箱、踩弹簧上高台，斜着跳上浮岛，够到终点旗子。」）、蓄力三档文字（轻拉/中拉/重拉，风险区变红 + “高风险区”）、羊毛状态（蓬松/瘦毛）、结果文案（「冲啊！」「过关啦！★★★」「翻车啦！…」）、蓄力条（`white.png` 运行时动态加载为 `barSprite`，加载失败不阻断）。**注意**：失败飘字不在 HUD 里，是世界内文字（A1），须 RenderRoot2D（见 §2.7）。

### 2.7 特效、音效系统目前的实际完成情况

- **特效数据层（A）**：`effects.ts` 16 种 `EffectKind`（尘土、速度线、碰撞星星、木箱碎片、弹簧压缩/回弹、羊毛蓬、落地压扁、蓄力抖动、检查点、星星收集、A1 失败飘字 5 种）；`effectsFromSimEvents` / `speedLinesFromTrail` / `landEffects` / `chargeEffects` 四个翻译函数齐全。
- **特效表现层（A，调用链；B，真实渲染）**：`EffectsView` 16 种 kind 均有文案与公开方法（`playEffect`/`playEffects`/`dust`/`stars`/`spring`/`checkpoint`/`failFloat`/`starCollected`）；`spawnText` 0.45 秒上飘、480ms 销毁；速度线 0.15 秒节流。证据：sweep-v2-failfloat 109 项、sweep-v2-fxroot 35 项。**但是：全部特效目前是运行时创建的文字节点（💨/⭐/🪵 等 emoji 占位），不是真实粒子**；正式 3D 粒子到位后须把 `spawnText` 换成粒子预制件（`EffectsView.ts` 头部注释已写明接口不变）。
- **失败飘字渲染（B，阻塞中）**：A1 失败飘字 5 种 + `failFloat` 已实施并通过 ChatGPT 复审；方案 B（`spawnText` 守卫式添加 UITransform，`EffectsView.ts` 第 93 行）已实施并同步到 Windows（Creator 打开正常、无红字）。**但飘字在真实场景里是否显示，尚未验证**：RenderRoot2D 缺失已由用户在 Windows 实际场景证实（2026-12-06 17:52，6 项确认）；第二阶段 A（编辑器给 Game 加 RenderRoot2D）**尚未实施**，等 ChatGPT 批准。引擎源码已核实：`addComponent(Label)` 会自动加 UITransform，飘字不渲染的唯一已证实拦截点是 RenderRoot2D 祖先缺失。**在阶段 2A 完成并实测前，失败飘字属 B 类（已实现但尚未充分测试），不得说成已完成。**
- **音效系统（C，未实现）**：全工程无任何 `AudioSource` / `AudioClip` / `.mp3` / `.wav` / `.ogg` 引用（本轮 grep 全空）；无音效资源、无音效播放代码。v8 C.8 的星星“风铃音效（P5）”无从播放；蓬松羊计划 v7 只定了 14 条音效方案（蹬地声、空中风声、重生抖毛声、不服气咩叫等），不制作、不下载、不接入。音效属 P2（见 §5），不阻塞 MVP 可玩性（v8 分阶段计划把音效放在 P5）。

### 2.8 场景资源、Prefab、模型资源和引用完整性

- **本机工程资源（A）**：19 个 TS（158,512 字节）+ `white.png`（64×64，153 字节）+ 12 个 docs；无 `.scene` / `.fire` / `.prefab` / `.meta` 文件（本轮 find 全空）；无模型/骨骼/动画/贴图/音效资源（无 `.fbx` / `.anim` / `.clip` / `.mp3` / `.wav`）。
- **场景与 Prefab**：场景只在用户 Windows 工程（`D:\桌面文件\yang-liao-ge-jiang-v2\assets\scenes\level1-first-stubborn.scene`），本机无副本、无哈希；场景内引用完整性（GameBootstrap 4 个 @property 是否都拖对、HUD 8 个子节点是否齐全、UICamera 是否关联 Canvas）只能以用户回传与截图为准，。已知：HUD 8 个子节点齐全（截图）；Game/Sheep/LevelRoot/Canvas 同级（已确认）；多余节点 Main Light、Main Camera、Camera 未裁决；MainCamera 引用归属未确认。
- **引用完整性（A，代码层）**：`GameBootstrap` 只靠 4 个 @property 引用 + 运行时 `addComponent`，场景文件里无 7 处交叉引用，从根上避开 UUID 手写错误；`HudView` 按名字找 8 个子节点，缺失报控制台警告；`SheepView` 的 4 个 SpriteFrame @property（fluffyFrame/hornedFrame/coolFrame/sprite）在场景里均为空（EDITOR-SETUP.md 明说灰盒阶段用球体、可以空着），`ensure3DBody()` 在无立绘时建球体。
- **模型资源（C，P2）**：蓬松羊 GLB 候选模型验收已完成，等级 B（有条件通过，2026-12-06）；Creator 导入、Draw Call、手机性能均未测量，尚未采用，**不得接入正式工程**（本轮未接入，工程内无 GLB）。正式角色模型接入属 P2。

### 2.9 微信小游戏构建、包体和手机运行测试目前的状态

- **微信构建（C，零证据）**：本机工程无 `project.config.json` / `game.json` / `build-templates` / 构建产物；P1 计划步骤 13（E：微信开发者工具）尚未执行；**无任何微信开发者工具导入、预览、构建的记录**，。
- **包体（C，零数据）**：v8 H.2 预算：主包 ≤ 4MB（内部目标线 ≤ 3.2MB；引擎约 1.0–1.5MB、代码 ≤ 200KB、UI ≤ 300KB、羊模型 ≤ 800KB、音效 ≤ 300KB）。当前脚本全量约 48KB（编译后），但**无构建产物、无包体分析报告**，。
- **手机运行（C，零数据）**：v8 H.3 要求真机 ≥ 50 均值、最低帧 ≥ 30（中端安卓）、内存峰值 ≤ 256MB；**无任何真机运行记录**，。阶段 5 第 15 项低帧率观察（DevTools CPU 6x slowdown）也未执行（工具依赖 Windows 端）。
- **性能预算（B，设计值未实测）**：v8 H.1 预算 Draw Call ≤ 70（灰盒期）、三角面 ≤ 30k、FPS ≥ 55（编辑器预览）；当前灰盒约 70 个 MeshRenderer 节点（地形段 8 + 机关 12 + 浮岛 4 + 装饰 + 羊 1 + 特效节点），**无 Profiler 实测数据**，。另有已知风险：`primitive-factory.makeMaterial` 每调用一次就 `new Material()`，无材质缓存/共享，美术期节点数上去后 Draw Call 与内存双超（v8 H.1 已标明，美术期必须改）。

### 2.10 已有测试覆盖范围与尚未验证的风险

- **测试覆盖（A）**：843 项全部通过（见 §1.3）。覆盖：关卡数据（80）、冲刺物理（108）、地面查询（42）、流程状态机（202 + 45）、失败飘字（109）、HUD（11）、关卡表现（31）、RenderRoot2D 归属与 UITransform 守卫（35）、旧关回归（99 + 46）、启动接线（35）。
- **测试不覆盖的范围（B / 未核实）**：
- 真实渲染（3D 几何体尺寸/颜色、飘字 Label、HUD 布局、相机画面）——只在 Creator 预览里验证，阶段 5 未关闭。
- 真实触摸（方向、蓄力手感、边缘透视偏差、多尺寸屏幕）——未真机核对。
- 帧率、内存、包体、Draw Call 实测值——零数据。
- 浮岛 B 停稳承载的真实玩法触发——约 10 万组合穷举证明不可达（见 §7 R1）。
- 金色星星“高路拿不到”——sweep-v2-data 只断言了星星位置 (1670,180) r60、中岛顶 100、Op3-low 落中岛必收集（距 46 < 60）；**高路 S1 弹射弧线不触发星星的专项断言未找到**，。
- 四条路线 9 次通关的端到端 sweep——数据（parLaunches=9）与多发链（L1→L2→L3）已测试；四条路线各按 K.1a 表走满 9 次到旗的完整 sweep 与真机玩通未做（v8 N.1 第 4、18 项）。
- 弹簧甜点参数实机核对（S1/S2/S3 角度/力度区间，v8 N.1 第 2 项）——sweep 有断言，编辑器预览未做。
- 暂停、'trapped' 死类型、onWinHook 空钩子——代码现状已确认，属 C/D 类（见 §3、§4）。

## §3 第一关 MVP 功能清单

### 3.1 A 类：已完成且有测试证据

| # | 功能 | 证据 | 文件:行 |
|---|---|---|---|
| A1 | 第一关 V2 地图数据（7 段地形、8 机关、4 浮岛、3 检查点、星星、旗子） | sweep-v2-data 80 项 | `core/first-level.ts:66-93` |
| A2 | 冲刺物理步进器（12 步、重力 1400、弹簧/石柱/木箱/压力板/剪毛站/盐块、停稳/坠落/超时判定、结果优先级） | sweep-v2-stepper 108 项、sweep-v2-ground 42 项、sweep 99 项 | `core/sprint-stepper.ts`、`core/physics.ts`、`core/level-ground.ts` |
| A3 | 固定步进运行器（1/60、单帧最多 5 步、dt 钳制 0.1、防雪崩、时间同步） | sweep-v2-flow 202 项、flow-logic 45 项 | `core/fixed-timestep.ts` |
| A4 | 屏幕拖动→逻辑换算（相机反投影、cameraBounds） | sweep-v2-ground 相关断言 | `core/screen-mapping.ts` |
| A5 | 蓄力反馈（三档+风险区）与发射守卫（pull<24 或 power<0.05 取消） | sweep-v2-flow、sweep-v2-hud 11 项 | `core/game-state.ts`、`game/GameFlow.ts:257` |
| A6 | GameFlow 流程状态机（observe/plan/charge/sprint/resolve、loadLevel/retry/resolve/重生、检查点提交、星星收集、发射计数、评星） | sweep-v2-flow 202 项、flow-logic 45 项 | `game/GameFlow.ts` |
| A7 | 检查点 A/B/C 两分支激活 + 重生（只前进守卫、重生点地面复核、普通重生不重置、整关重试全重置） | sweep-v2-flow 第 ⑦ 组、sweep-v2-failfloat 109 项 | `core/level-ground.ts`、`game/GameFlow.ts:422-471` |
| A8 | 相机跟随（默认跟随模式、指数平滑、setBounds/snap、出生点相机 X=623.7 @1280×720） | bootstrap-check 35 项（B 轮）、sweep-v2-flow | `components/CameraRig.ts`、`game/GameFlow.ts:166` |
| A9 | HUD 基础显示（关卡名、教学文案、蓄力条/档位、羊毛状态、结果文案、RetryButton 显隐） | sweep-v2-hud 11 项 + Windows 实测 2026-12-06 14:34 | `components/HudView.ts` |
| A10 | 特效事件产出与调用链（16 种 kind、A1 失败飘字 5 种 + failFloat、检查点/星星/尘土/弹簧飘字） | sweep-v2-failfloat 109 项、sweep-v2-fxroot 35 项 | `core/effects.ts`、`components/EffectsView.ts` |
| A11 | 关卡表现层生成（地形/机关/浮岛/星星/旗子几何体、浮岛同步、星星隐藏） | sweep-v2-levelview 31 项 | `components/LevelView.ts`、`components/primitive-factory.ts` |
| A12 | 羊表现层基础动作（球体身体、蓄力后仰/抖动、发射拉伸、落地压扁、弹簧、碰撞、胜利小跳、失败蔫动作、停稳回正、得意小跳） | sweep-v2-flow 相关断言 | `components/SheepView.ts` |
| A13 | 三只羊数值定义 + 羊毛形态（SHEEP_DEFS、WOOL_MODIFIERS、effectiveStats） | sweep 99 项 | `core/sheep-data.ts` |
| A14 | 启动接线（GameBootstrap：4 个 @property、运行时 addComponent 5 个组件、输入订阅/取消、缺节点报错） | bootstrap-check 35 项 | `components/GameBootstrap.ts:45-63` |
| A15 | 旧 10 关数据保留与校验（levels.ts、validateLevels） | sweep 99 项 | `core/levels.ts` |
| A16 | 评星规则（≤9 三星、10 二星、≥11 一星） | sweep 相关断言 | `core/physics.ts`（`starsForLaunches`） |
| A17 | 低帧率时间同步（levelTime 有效模拟时间、浮岛同步、低帧率参照对齐） | sweep-v2-flow 第 ⑪ 项等 | `game/GameFlow.ts:322`、`core/fixed-timestep.ts` |
| A18 | 失败重生实机确认（掉沟回检查点、能继续拖动） | 用户 2026-12-06 14:43 回传（C 类证据） | `game/GameFlow.ts:449-471` |

**A 类合计 18 项。**

### 3.2 B 类：已实现但尚未充分测试

| # | 功能 | 缺什么测试 | 文件:行 |
|---|---|---|---|
| B1 | 世界飘字真实渲染（A1 失败飘字、检查点飘字、星星飘字） | RenderRoot2D 缺失已证实；阶段 2A 未实施；阶段 5 §8.2 第 1–4 项待实测 | `components/EffectsView.ts:91-104` |
| B2 | 阶段 5 验收 17 项整体（Creator 实机逐项验收） | 仅第 2 项（打开无报错）、第 13 项（重生）、第 16/17 项（RetryButton）有 Windows 回传；其余 14 项未正式验收 | 阶段 5 验收计划 |
| B3 | 浮岛 B 停稳承载（plan/charge 承载接线） | 接线已用等价构造测试；真实玩法触发约 10 万组合穷举无解，阶段 5 §5 专项待实测 | `core/level-ground.ts`（`floaterCarryDx`） |
| B4 | 相机完整跟随与边界（出生点→终点全程、623.7–3336.3） | Node 测试通过；Creator 实机第 12 项未正式验收 | `components/CameraRig.ts` |
| B5 | 触摸换算真机核对（getLocation 原点、不同长宽比可见区） | 未真机核对（`screen-mapping.ts` 注释已写明） | `core/screen-mapping.ts` |
| B6 | 弹簧甜点参数实机核对（S1/S2/S3 角度/力度区间） | sweep 有断言；编辑器预览未做（v8 N.1 第 2 项） | `core/first-level.ts:66-73` |
| B7 | 四条路线 9 次通关（端到端 sweep + 真机玩通） | 数据与多发链已测试；四条路线各按 K.1a 表走满 9 次到旗的完整 sweep 与真机玩通未做（v8 N.1 第 4、18 项） | `core/first-level.ts`、`game/GameFlow.ts` |
| B8 | 金色星星“高路拿不到” | 收集机制已测试；高路 S1 弧线不触发星星的专项断言未找到， | `core/first-level.ts:92` |
| B9 | 木箱跨发射不复活 / 弹簧武装表（实机） | Node 测试通过（flow 测试含破箱保留断言）；实机未验证（v8 N.1 第 6、7 项） | `game/GameFlow.ts` |
| B10 | 检查点 C 落 D 顶面激活（实机） | Node 测试通过（failfloat 第 ⑦ 组）；Creator 实机第 14 项未做 | `game/GameFlow.ts:422-435` |
| B11 | 低帧率观察（DevTools CPU 6x slowdown） | 未执行（工具依赖 Windows 端；阶段 5 第 15 项） | 阶段 5 验收计划第 15 项 |
| B12 | HUD 多尺寸手机适配（Canvas fitHeight/fitWidth、UICamera 正交） | 指南有要求；实机未验证 | `assets/docs/EDITOR-SETUP.md` |
| B13 | 3D 几何体真实尺寸与颜色（LevelView 盒子尺寸） | Node mock 读不到；阶段 5 第 3 项待 Windows 确认 | `components/LevelView.ts` |
| B14 | 旧 10 关数据与第一关 V2 的共存（levels.ts L1 不用、GameFlow 只用 FIRST_LEVEL_V2） | 代码已确认（`useFirstLevel = true` 恒真）；旧关在 Creator 里是否仍可打开未验证（不在第一关 MVP 范围内） | `core/levels.ts`、`game/GameFlow.ts:166` |

**B 类合计 14 项。**

### 3.3 C 类：尚未实现，但第一关 MVP 必须完成

| # | 功能 | 说明 | 优先级 |
|---|---|---|---|
| C1 | 第二阶段 A：编辑器给 Game 加 RenderRoot2D | 飘字渲染的前提；待 ChatGPT 批准后实施（计划 v3 §4.1 → §4.3） | P0 |
| C2 | 阶段 5 验收 17 项全部通过（Creator 实机） | MVP 验收门；须用户在 Windows 端逐项操作并返回结果 | P0 |
| C3 | 微信开发者工具构建验证（步骤 13 E：导入、预览、包体初步检查） | 零证据；MVP 必须验证能上微信 | P0 |
| C4 | 真机运行验证（至少 1 台中端安卓 + 1 台 iOS：能打开、能玩通、FPS/内存达标） | 零数据；v8 H.3 要求真机 ≥50 均值、最低帧 ≥30、内存 ≤256MB | P0 |
| C5 | 浮岛 B 停稳专项结论 | 阶段 5 §5 专项实测；若失败则属设计问题，须 ChatGPT 裁决/修订 v8（不在本轮改） | P0 |
| C6 | 暂停功能（PauseButton 点击 → 暂停/恢复） | 节点已找到但无绑定、无暂停逻辑、无暂停状态；实现须单独提案审批（涉及 GameFlow 核心流程） | P1 |
| C7 | 包体 ≤ 3.2MB 内部目标线验证 | 构建后才能测（v8 H.2） | P1 |
| C8 | 触摸换算真机核对（多尺寸/长宽比） | 与 B5 同一工作，实机执行时一并做 | P1 |
| C9 | 四条路线 9 次通关实机验证 + 星星高路不触发断言补测 | 与 B7/B8 同一工作，实机 + sweep 补断言 | P1 |
| C10 | 弹簧甜点参数实机核对（S1/S2/S3） | 与 B6 同一工作 | P1 |
| C11 | 检查点 C 落 D 顶面实机验收 | 与 B10 同一工作（阶段 5 第 14 项） | P1 |
| C12 | 低帧率观察 | 与 B11 同一工作（阶段 5 第 15 项） | P1 |

**C 类合计 12 项（其中 P0 5 项、P1 7 项）。**

### 3.4 D 类：暂时不需要，留到后续版本

| # | 功能 | 说明 |
|---|---|---|
| D1 | 检查点 D（区域四） | ChatGPT 已裁决本轮不加，等实机验收数据（C 到终点的失败频率、重试次数、实际体验）后再议 |
| D2 | 下一关入口 / 关卡选择界面 | v8 C.8/C9 定死第四阶段再接；`onWinHook` 空钩子已预留回调点 |
| D3 | 犟角羊 / 酷酷羊可选 + 差异玩法 | G.4 二段微调未设计；第一关只用蓬松羊；`selectSheep` 无 UI 入口 |
| D4 | 剪毛站 / 盐块 / 压力板 / 陷阱 / 传送门在第一关启用 | 类型与代码支持（`MechanismKind`、stepper 第 6 步），但第一关 V2 数据里没有这些机关 |
| D5 | 正式美术升级（P5：模型、贴图、粒子特效、场景装饰） | 灰盒期不做；正式模型接入见 P2 |
| D6 | 音效制作与接入（14 条方案已定） | v8 分阶段计划放在 P5；无音效不影响可玩性 |
| D7 | 商业化（内购、广告等） | P3，暂不做 |
| D8 | 第 2–10 关接入 | 数据已保留（levels.ts），未走 GameFlow；第一关 MVP 不含 |
| D9 | 角色表现第二批 / 第三批（翻滚、四脚朝天、连续失败不服气等） | 按计划 v7 分批提案审批；第一批本身属 P2 |
| D10 | 多羊选择 UI、选羊界面 | 第一关无选羊界面；`selectSheep` 接口存在但无入口 |

**D 类合计 10 项。**

## §4 保护范围核对（本轮未发现越界改动）

- 物理参数：重力 1400、`FIXED_DT = 1/60`、`MAX_STEPS_PER_FRAME = 5`、`MAX_FRAME_DT = 0.1`、木箱阈值 420×hp、`maxTime` 6 秒、蓄力门槛 pull<24——均与 v8 一致，未改动。
- 检查点：A/B/C 三个，坐标与激活规则与 v8 K.2 一致；检查点 D 未加。
- GameFlow 核心流程：五态状态机、`loadLevel` / `retry` / `resolve` / `respawnAfterFall` 语义与 v7/v8 一致；`onWinHook` 空钩子未动。
- 相机逻辑：`CameraRig` 跟随模式、指数平滑、`setBounds`/`snap` 未改动（仅 `overview` 默认值已按阶段 4 批准改为 false）。
- 输入逻辑：触摸四事件 + 发射守卫未改动。
- UUID / Meta：本机工程无 `.meta` 文件；未手写、未修改任何 UUID。
- GLB 模型：未接入正式工程（工程内无 GLB）；蓬松羊计划 v7 的角色表现未实施。

## §5 开发优先级

### P0：不完成就无法形成完整可玩的第一关

| # | 工作 | 依赖 | 责任方 |
|---|---|---|---|
| P0-1 | 第二阶段 A：编辑器给 Game 加 RenderRoot2D（计划 v3 §4.1 → §4.3；备份 → 添加 → 核对 → 保存 → 只读验证 → 更新指南） | ChatGPT 批准（36th/37th 提交待审核：Hierarchy 多余节点裁决 + MainCamera 引用确认） | 用户（Windows 编辑器操作） |
| P0-2 | 阶段 5 验收 17 项全部通过（Creator 实机逐项操作并返回结果；任一项失败按 §10.1 处理） | P0-1（飘字相关项）；同步包代码已就位 | 用户（Windows Creator 预览） |
| P0-3 | 微信开发者工具构建验证（步骤 13 E：导入、预览、包体初步检查） | P0-2（Creator 预览通过后） | 用户 + Muse（构建指导） |
| P0-4 | 真机运行验证（至少 1 台中端安卓 + 1 台 iOS：能打开、能玩通、FPS ≥50 均值/最低 ≥30、内存 ≤256MB） | P0-3 | 用户（真机） |
| P0-5 | 浮岛 B 停稳专项结论（阶段 5 §5：只许正常拖动发射测试） | 无（可与 P0-2 并行）；若失败则须 ChatGPT 裁决设计修订 | 用户（Windows Creator 预览） |

### P1：影响基本游戏体验，需要尽快完成

| # | 工作 | 说明 |
|---|---|---|
| P1-1 | 暂停功能（PauseButton 绑定 + 暂停/恢复逻辑） | 须单独提案审批（涉及 GameFlow 核心流程：新增暂停状态或 update 门）；暂停时 FixedStepRunner 停步、飘字 tween 与 setTimeout 的行为须一并定 |
| P1-2 | 四条路线 9 次通关实机验证 + 星星高路不触发断言补测 | sweep 补断言（Node）+ Creator/真机玩通 |
| P1-3 | 包体 ≤ 3.2MB 验证 | 构建后出包体分析报告 |
| P1-4 | 触摸换算真机核对（多尺寸/长宽比） | 与 P0-4 同一次真机验证做 |
| P1-5 | 弹簧甜点参数实机核对（S1/S2/S3） | Creator 预览至少各 3 组参数 |
| P1-6 | 检查点 C 落 D 顶面实机验收（阶段 5 第 14 项） | 左右半区分别验证 + 空中飞过对照组 |
| P1-7 | 低帧率观察（阶段 5 第 15 项） | DevTools CPU 6x slowdown；无法执行则标记「未执行」 |
| P1-8 | 'trapped' 死类型清理 | 小清理，须单独变更提案；不影响玩法，排最后 |

### P2：视觉品质提升，可以在 MVP 之后完成

| # | 工作 | 说明 |
|---|---|---|
| P2-1 | 正式蓬松羊 GLB 模型接入 | 前置：GLB 采用门关闭（Windows 导入测试 + 手机性能实测通过 + ChatGPT 审核 + 用户明确批准）；当前验收等级 B，未采用 |
| P2-2 | 角色表现第一批实施（计划 v7，第一批 8 项） | 前置：身体结构路线落地 + 第一批实施提案审批；含开局亮相、F1–F3 基础版等 |
| P2-3 | 音效系统（14 条方案已定；制作、接入、包体 ≤300KB） | v8 P5；星星风铃音效在内 |
| P2-4 | 真实粒子特效替换占位文字（`EffectsView.spawnText` → 粒子预制件） | 接口不变（调用方不用改） |
| P2-5 | 场景装饰与美术升级（P5 档位） | 含材质缓存/共享改造（`primitive-factory.makeMaterial` 每调一次 new Material()，美术期必须改） |
| P2-6 | CameraRig 注释旧值清理（197/763、960 旧关描述；EDITOR-SETUP.md:153 的 snap X=197 亦然） | 只改文档/注释，不改行为 |

### P3：商业化、更多角色、更多关卡，暂时不做

- 检查点 D（待实机数据后再议）、下一关入口/关卡选择（第四阶段）、犟角羊/酷酷羊可选 + 差异玩法、第 2–10 关接入、商业化、角色表现第二批/第三批。

## §6 预计实施顺序和依赖关系

```
阶段 2A（P0-1，待 ChatGPT 批准）
└─→ 飘字实机验收（阶段 5 第 1–4、13、16 项相关）
└─→ 阶段 5 其余 17 项逐项验收（P0-2，Windows Creator 预览）
├─→ 浮岛 B 停稳专项（P0-5，可与 P0-2 并行；若失败 → 设计裁决）
└─→ 步骤 13 E：微信构建验证（P0-3）
└─→ 真机运行验证（P0-4，含 P1-4 触摸核对、P1-3 包体）
└─→ 阶段 5 最终报告 → ChatGPT 复审阶段 5 → P1 步骤 4 关闭
└─→ P1 步骤 14 汇总报告

并行线（不依赖上述主线，可与 GLB 验收并行）：
- 暂停功能提案（P1-1，须单独审批；实现后走阶段 5 相关回归）
- 'trapped' 清理提案（P1-8）
- GLB 采用门：Windows 导入测试 + 手机性能实测（GLB 验收报告附录 A）
→ ChatGPT 审核 → 用户批准 → 模型接入（P2-1）
- 角色表现第一批提案（P2-2，前置：身体结构路线落地）
```

- **关键依赖**：P0-2 的飘字项依赖 P0-1；P0-3 依赖 P0-2；P0-4 依赖 P0-3；阶段 5 关闭依赖全部 17 项通过 + 最终报告 + ChatGPT 复审。
- **不阻塞 MVP 的线**：GLB 采用（P2-1）、角色表现（P2-2）、音效（P2-3）、粒子（P2-4）、美术升级（P2-5）均不阻塞灰盒 MVP 可玩。

## §7 可能影响进度的技术风险

| # | 风险 | 影响 | 现状与应对 |
|---|---|---|---|
| R1 | **浮岛 B 停稳设计风险（最高）**：约 10 万组合穷举证明真实玩法里羊从不停在浮岛 B 上（到 B 时水平速度恒 >20，浮岛仅 160 宽，摩擦停不住）；plan/charge 承载可能永远触发不了 | 区域三“停稳承载”玩法不成立；第 11 项承载验收与检查点 B→C 路线设计受影响 | 阶段 5 §5 专项待实测；若失败属设计问题，须 ChatGPT 裁决修订 v8（改浮岛宽度/摩擦/发射手感/关卡结构），不在本轮改 |
| R2 | 阶段 2A 未批准 + Hierarchy 多余节点未裁决 | 飘字渲染阻塞；MainCamera 引用归属未确认（“Main Camera”还是 “Camera”），可能影响相机接线判断 | 等 ChatGPT 审核 36th/37th 提交；不得自行添加或删除节点 |
| R3 | 场景只在 Windows，无版本控制 | 场景文件无 git、无哈希追溯；Windows 工程与 Linux 工作区靠手动同步包，存在漂移风险（已发生过 EffectsView 哈希期望值错误一例，36th 报告已修正） | 同步时一律用 SHA-256 核对；场景改动前备份 |
| R4 | Node 测试 ≠ Creator/真机 | 843 项通过不覆盖渲染、触摸、帧率、包体、真机；阶段 5 是唯一实机门，尚未关闭 | 不得把 Node 通过说成实机通过；阶段 5 逐项验收 |
| R5 | 触摸换算未真机核对 | getLocation 原点、长宽比可见区差异可能导致拖动方向/蓄力偏差 | 真机验证时核对（P1-4） |
| R6 | 材质无缓存（`makeMaterial` 每次 new Material()） | 美术期节点数 ~70 时 Draw Call 与内存双超 | v8 H.1 已标明，美术期必须改材质缓存/共享；灰盒期可接受 |
| R7 | 'trapped' 死类型 + onWinHook 空钩子 | 类型与实现不一致；通关后除重试外无出口 | P1-8 清理提案；下一关入口属第四阶段（D2） |
| R8 | 暂停缺失 + 切后台行为未定义 | 玩家无法中途暂停；切后台回来无暂停界面（仅 dt 钳制 0.1s 兜底） | P1-1 提案时一并定切后台行为 |
| R9 | GLB 采用不确定性（212 网格对象，Draw Call 与合批未知） | 若 Creator 导入实测不通过，美术升级线受阻；但不阻塞灰盒 MVP | GLB 采用门独立推进；MVP 不等 GLB |
| R10 | 包体与性能零数据 | H.2（≤3.2MB）与 H.3（真机 ≥50 帧、内存 ≤256MB）全未验证；超标时须返工 | 步骤 13 E 构建后出报告；装饰节点数封顶（草丛/花丛 ≤20） |

## §8 哪些工作可以与 GLB 验收并行

- GLB 验收已完成（等级 B，2026-12-06；报告见审查仓库第四十五提交 `124f02d4`），剩余工作是 Windows 端 Creator 导入测试 + 手机性能实测（验收报告附录 A），与第一关 MVP 主线**不互相阻塞**。
- **可并行（不依赖 GLB 采用）**：阶段 2A、阶段 5 实机验收 17 项、浮岛 B 专项、暂停功能提案、'trapped' 清理提案、步骤 13 微信构建验证、真机运行验证、四条路线实机验证、弹簧甜点核对。
- **不可并行、须等 GLB 采用门关闭**：正式模型接入（P2-1）、角色表现第一批中依赖身体结构的部分（P2-2）、模型期粒子/材质工作。
- **MVP 不等 GLB**：灰盒球体已可完整游玩；即使 GLB 最终不采用，第一关 MVP 仍可按灰盒交付，正式模型只影响视觉品质（P2）。

## §9 Windows 端与本机工作区不一致清单

| # | 项目 | 本机 Linux 工作区 | 用户 Windows 正式工程 | 状态 |
|---|---|---|---|---|
| 1 | 场景文件 | 无 `.scene`/`.fire` | `assets/scenes/level1-first-stubborn.scene`（只在 Windows） | 本机无副本 |
| 2 | 顶层节点 | 蓝本 7 个（Game、MainCamera、UICamera、MainLight、Sheep、LevelRoot、Canvas） | 实际 9 个，多了 Main Light、Main Camera、Camera | 不一致，待 ChatGPT 裁决 |
| 3 | 灯 | 蓝本 1 个 DirectionalLight（MainLight） | 2 个（Main Light、MainLight），哪个起作用未知 | |
| 4 | 相机 | 蓝本 2 个（MainCamera、UICamera） | 3 个（Main Camera、Camera、UICamera）；GameBootstrap.mainCamera 引用的是哪一个未知 | |
| 5 | MainCamera Visibility | 蓝本“只含 DEFAULT” | 实际勾选 Default、UI_2D、UI_3D、SELECT_ALL、IGNORE_RAYCAST | 不一致，对修复无影响，不得在本阶段改 |
| 6 | Canvas | 蓝本：UITransform + Canvas | 实际多一个 cc.Widget | 不一致，无影响（Widget 不渲染、不参与 2D 收集） |
| 7 | UICamera Visibility | 蓝本“只勾 UI_2D” | UI_2D 已勾、UI_3D 未勾、SELECT_ALL 显示部分选中横杠；精确掩码未定 | （点开下拉逐项读） |
| 8 | Canvas Design Resolution | 蓝本 1280×720（EDITOR-SETUP.md:59） | 实际值未回传 | |
| 9 | RenderRoot2D | 指南已补注“第二阶段目标”，场景里暂无 | 已证实缺失（2026-12-06 17:52，6 项确认） | 一致：都无；阶段 2A 待实施 |
| 10 | EffectsView.ts | 方案 B 版（106 行，`9a163ae0…`） | 已同步 B 版，Creator 打开正常、无红字（2026-12-06 18:46） | 一致 |
| 11 | effects.ts / GameFlow.ts | A1 版（`2f7c14f5…` / `1ba49e4b…`） | 已同步 A1 版（D1 核对 SHA 一致） | 一致 |
| 12 | HudView.ts | 修复版（143 行，`setRetryVisible`） | 已同步，用户实测开局无按钮、过关后出现（2026-12-06 14:34） | 一致 |
| 13 | 微信构建产物 | 无 | 无记录 | 一致：都没有， |
| 14 | 真机运行数据 | 无 | 无记录 | 一致：都没有， |

## §10 未核实项总表（不得推测为已完成）

| # | 项目 | 说明 |
|---|---|---|
| U1 | 阶段 5 验收 17 项（除第 2、13、16/17 项部分回传外） | 须用户在 Windows 端逐项操作并返回结果 |
| U2 | 微信开发者工具构建（导入、预览、包体） | 零证据；步骤 13 E 未执行 |
| U3 | 真机运行（打开、玩通、FPS、内存、卡顿） | 零数据 |
| U4 | 包体大小（主包 ≤4MB / 内部目标 ≤3.2MB） | 无构建产物 |
| U5 | Draw Call / 三角面 / 内存峰值实测值 | 无 Profiler 数据 |
| U6 | 浮岛 B 停稳承载真实玩法触发 | 约 10 万组合穷举无解；阶段 5 §5 专项待实测 |
| U7 | 金色星星“高路拿不到”专项断言 | sweep-v2-data 未找到该断言 |
| U8 | 四条路线 9 次通关端到端 sweep + 真机玩通 | 数据与多发链已测；完整路线 sweep 与真机玩通未做 |
| U9 | 触摸换算真机核对（getLocation 原点、长宽比可见区） | 未真机核对 |
| U10 | 弹簧甜点参数实机核对（S1/S2/S3） | sweep 有断言；预览未做 |
| U11 | 3D 几何体真实尺寸与颜色 | Node mock 读不到；阶段 5 第 3 项待确认 |
| U12 | HUD 多尺寸手机适配 | 未实机验证 |
| U13 | 低帧率观察（阶段 5 第 15 项） | 未执行 |
| U14 | Hierarchy 多余节点裁决 + MainCamera 引用归属 | 等 ChatGPT 审核 36th/37th 提交 |
| U15 | Canvas Design Resolution 实际值 + UICamera 精确 Visibility 掩码 | 待 Windows 端在同一次会话里记录 |
| U16 | 场景文件引用完整性（4 个 @property 是否都拖对） | 本机无场景副本，只能以回传为准 |
| U17 | 旧 10 关在 Creator 里是否仍可打开 | 不在第一关 MVP 范围内，未验证 |

## 附录 A：19 个 TS 文件完整 SHA-256（本轮实测，`sha256sum` 输出）

| 文件 | SHA-256 | 行数 | 字节 |
|---|---|---|---|
| `assets/scripts/core/effects.ts` | `2f7c14f5f43b05e0dd3ed044db1015a5f7f124a9c9345abae89c6a263f7b5e5d` | 118 | 5351 |
| `assets/scripts/core/first-level.ts` | `9a32ee32d1105fc5f6c66d00d7601add7f4500e883ab3c2bdbfdeb2b1ee9ce89` | 93 | 4811 |
| `assets/scripts/core/fixed-timestep.ts` | `63aa017e815bde750be0130f94c9124c6bcb87fe6d0c898c7490f3c06c022855` | 75 | 3883 |
| `assets/scripts/core/game-state.ts` | `59d22d53680e3856d4fb2f421bdf22bb547a49dfa70414daded62d01d8ca71d0` | 228 | 9327 |
| `assets/scripts/core/level-ground.ts` | `cf2e29f40ea01ce5cb5f52023039a5d6056243f539c69c077aeabe51b8c0072d` | 238 | 11183 |
| `assets/scripts/core/levels.ts` | `16de6acef6e275b4f5f503d01bcc63d49154eb33f1b48a182999a0f4ed1d0ef3` | 238 | 10188 |
| `assets/scripts/core/physics.ts` | `4b688147b49ae5a9668c196657900c343a10e1e793ada7f4de79ac3794253f51` | 151 | 6055 |
| `assets/scripts/core/screen-mapping.ts` | `3d06965dab03ab880bd75fc743a8fc6fe91d02993e781cf61a870e40581e3290` | 217 | 11478 |
| `assets/scripts/core/sheep-data.ts` | `1b2e7bce6cc3c2b5ea5091d175d51cbe2a352e9562c0c86acaa3afac89305769` | 103 | 3851 |
| `assets/scripts/core/sprint-stepper.ts` | `fc3b16b913397a43b5625fafed5d813e64517c571a2f7780c14cceb178f7f127` | 385 | 18715 |
| `assets/scripts/core/types.ts` | `42095fa94a522bece3246b3ae61b01fa3a3a07dfe47aefffa864071fb3ba6225` | 132 | 5389 |
| `assets/scripts/components/CameraRig.ts` | `e10254a0c9e5ae4feb41d0e2838498049f3d8ad28142ee5f7a180c2f8c45e10b` | 150 | 7189 |
| `assets/scripts/components/EffectsView.ts` | `9a163ae0f1904a3e375fe9a8b9354fb75a80cdc08b2df7ba545534d69b63a10f` | 106 | 4818 |
| `assets/scripts/components/GameBootstrap.ts` | `4b491354f551212f575d3027e88271a9a23af83b8ed146d3afea36ff2342eaa4` | 64 | 3475 |
| `assets/scripts/components/HudView.ts` | `1286ea8f597f93772972c6f71e5af3b4405ae84b39a233c7eb786d1381ddc42a` | 143 | 6386 |
| `assets/scripts/components/LevelView.ts` | `c4e17627d8abbb5d199e370c19936b7f6457cfa759472d301c5496ee68470238` | 173 | 8578 |
| `assets/scripts/components/SheepView.ts` | `a62867efc40e5beec4346e660fc237b43ed47f57a6bf4e63549ff4c74c8c0d22` | 168 | 6999 |
| `assets/scripts/components/primitive-factory.ts` | `c8b21bb8f4bebe36a730f1d9bd382d236aaee3e6cc939f8f0c0495d4cfab9ac7` | 125 | 7851 |
| `assets/scripts/game/GameFlow.ts` | `1ba49e4be60b9ac992e1d2dea2b71155a88bf61edebd0757b5b2d4cb7c58d1ad` | 503 | 22985 |

合计 3,410 行、158,512 字节（`wc -l -c` 实测）。

## 附录 B：阶段 5 验收 17 项状态（截至 2026-12-06）

| 项 | 内容 | 状态 |
|---|---|---|
| 1 | 相机默认模式验证（运行态跟随） | （已修订为运行态验证，未正式验收） |
| 2 | 打开无报错 | 部分确认（多次同步后 Creator 打开正常、无红字，用户回传） |
| 3 | V2 地形显示（含盒子真实尺寸） | |
| 4 | 机关显示 | |
| 5 | 浮岛显示 | |
| 6 | 星星显示 | |
| 7 | 发射与落地 | （Node 测试通过，实机未正式验收） |
| 8 | 弹簧 | |
| 9 | 检查点 B（经过即激活，不必停稳） | （Node 测试通过，实机未正式验收） |
| 10 | 星星收集与恢复 | |
| 11 | 承载（浮岛 B） | （与 §5 专项合并；设计风险见 R1） |
| 12 | 相机跟随及边界 | （Node 测试通过，实机未正式验收） |
| 13 | 失败与重生 | 部分确认（用户 2026-12-06 14:43：掉沟回检查点、能继续拖动；飘字部分待阶段 2A） |
| 14 | 浮岛检查点 C（落 D 顶面并接地） | |
| 15 | 低帧率观察 | 未执行（工具依赖 Windows 端） |
| 16 | HUD 显示 | 部分确认（RetryButton 开局隐藏、过关后显示，用户 2026-12-06 14:34 回传；其余 HUD 项未正式验收） |
| 17 | 通关流程 | 部分确认（过关后出现「重试」按钮，用户 2026-12-06 14:34 回传；通关全流程未正式验收） |

## 附录 C：P1 步骤状态（截至 2026-12-06）

| 步骤 | 内容 | 状态 |
|---|---|---|
| 0 | 备份与计划审查 | 完成（备份 zip 已存） |
| 1 | 实测横屏可见宽 | 完成（cameraX=197.0、可见宽 1247.4、1280×720，用户 Windows 实测） |
| 2 | 类型与地面接口 | 完成（ChatGPT 复审通过） |
| 3 | FIRST_LEVEL_V2 数据 | 完成（ChatGPT 2026-12-05 18:26 正式验收） |
| 4 | stepper 改造（阶段 1–4） | 阶段 1–4 完成（ChatGPT 复审通过）；**阶段 5 进行中** |
| 5–8 | Op2 / Op3-high / Op3-low / Op4-low 验证 | 已并入阶段 1–4 的 sweep 验证（Node 层）；实机验证属阶段 5 |
| 9–10 | 表现层改造 / GameFlow 流程改造 | 完成（阶段 3、阶段 4） |
| 11–12 | 区域三 / 区域四验证 | Node 层完成；实机验证属阶段 5 |
| 13 | 编辑器与真机验证（C/D/E） | **未开始**（C/D 在阶段 5，E 在步骤 13） |
| 14 | P1 汇总报告 | 未开始（阶段 5 关闭后） |

---

*本报告只审查、不修改正式工程、不实施任何功能。报告完成后停止，等待 ChatGPT 审核。*
