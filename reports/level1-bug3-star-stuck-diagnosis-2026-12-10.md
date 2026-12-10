# 第一关 Bug3 诊断报告：隐藏奖励（星星）触发后的状态异常与位置回退

- 日期：2026-12-10
- 任务：用户下达正式任务 Bug3（隐藏奖励触发后的状态异常与位置回退），只读源码诊断。
- 边界：只读测试工程源码；不访问正式工程（Linux 与用户 Windows 正式路径一律未碰）；不修改代码、场景、模型、Prefab、碰撞、物理、关卡数据；不主动复现；不要求用户重复碰星星；Bug1、Bug2 独立管理，本报告不套用其诊断结论（仅复用同一 `respawnAfterFall` 代码事实，并注明与 Bug2 同一区域的重叠待 ChatGPT 协调）。
- 基准源码（只读核对，2026-12-10）：`GameFlow.ts` SHA-256 `686debb3…`、`first-level.ts` `9a32ee32…`、`LevelView.ts` `24eafe86…`（三份与 V0 核验一致）；`SheepView.ts` `d2e05e82…`（437 行，含临时 `[Diag]` 诊断代码）；其余文件 SHA 见附录 B。
- 证据原件：视频（45 秒，3 星通关）与卡住照片已发布于审查仓库 Release `bug3-evidence-2026-12-10`：https://github.com/sww521/yang-liao-ge-jiang-review/releases/tag/bug3-evidence-2026-12-10 （视频 79 MB、照片 773 KB，2026-12-10 21:07 发布）。
- 结论先行：星星收集本身不调用重生、不改状态、不重置位置（代码证实）；“回上一个位置”只有一条代码入口——`fell`/`timeout` 后的 `respawnAfterFall`，回的是上一个检查点（代码证实）；“卡住不动”最符合的两个并列解释是重生后无限等输入（候选 A）与薄平台停稳等输入（候选 C），两者外观都是“静止、不弹、不拖一直卡着”；视觉/逻辑位置偏离的 tween 假说已被模拟证伪（候选 B）；木箱顶滞留假说结构成立但可达性未证实（候选 D）。

## §1 现象（用户试玩记录，2026-12-10，两把）

1. 碰到第一关星星（1670,180，黄色圆圈/光圈）后，羊进入类似重生/开场动画的状态，静止不动；只要不拖就一直卡在那。
2. 拖一下后，羊回到上一次的位置（不是出生点 (120,60)）。
3. 用户确认：只要触发隐藏奖励，羊就会卡在那不动——触发导致卡住是确定性的，概率只在于是否碰到星星。
4. 正常蹦跳、未掉入空隙时，羊也可能回到先前位置。
5. 碰到未破坏的木箱时，羊也可能回到先前位置。
6. 暂停按钮点了没反应（已知暂停功能未做，P1，属预期行为，不作为本次卡住根因）；重试按钮只在通关后才出现，游玩中无法手动重置。
7. 卡住位置：第一处弹簧 (1480,40) / 星星 (1670,180) / 薄平台 (1740–1980，顶面 220) 一带。第一把视频 45 秒 3 星通关：24 秒左右过检查点 A（画面有“✓ 检查点”飘字），25–27 秒羊在弹簧左边地上静止约 2 秒，之后上薄平台、过浮岛、通关。第二把在同一位置卡住（照片）。
8. 本 bug 与 Bug1（浮岛穿顶）无关，单独成 bug；与 Bug2（第一处弹簧薄平台弹跳超时）同一片区域，须区分是否同一根因。

## §2 关键调用链（文件、函数、行号）

### 2.1 星星收集链——收集本身不触发重生、不改状态、不重置位置

- 碰撞检测（步进器第 9 步）：`sprint-stepper.ts:411-416`，本帧位移段与星星的最近点距离 `< radius`（60）即命中，每发只发一次，事件 `'star'`；第 9 步不结束本发。
- 事件分发：`GameFlow.ts:394-396`（`handleStepOutcome` 事件循环），`kind === 'star'` → `submitStar()`；事件先于最终结果处理（`GameFlow.ts:385` 注释）。
- 收集提交：`GameFlow.ts:445-452` `submitStar()`：
  - `this.starCollected = true`；`this.levelView.hideStar()`（`LevelView.ts:127-129`，仅 `starNode.active = false`）；
  - `this.fx?.starCollected(star.x, star.y)` → `EffectsView.ts:102-104`，飘字 `'★ 隐藏奖励！'`（`EffectsView.ts:23`）；
  - `this.sheep.onProud()`。
- 得意小跳：`SheepView.ts:426-431` `onProud()`，`angle = 0` + `tween(this.node).by(0.2, {position: +30y}).by(0.2, {position: -30y})`，总计 0.4 秒；注释原文：“纯视觉 tween，不碰 basePos 与物理”。
- 星星定义：`types.ts:127-128`，“金色星星（P1；隐藏奖励…不进 MechanismKind）”；`first-level.ts:92`，`star: { x: 1670, y: 180, radius: 60 }`。
- **代码证实：收集星星不调用重生、不改 `phase`、不重置位置、不播 `intro`/`respawn_sheepish`、不弹任何弹窗、不阻断输入。**星星收集的全部副作用就是以上四行。

### 2.2 位置回退唯一入口——`respawnAfterFall`（回上一个检查点）

- 入口：`GameFlow.ts:455-476` `respawnAfterFall(reason: 'fell' | 'timeout')`：
  - `respawn = checkpointRespawnPoint(上一个检查点)`，无检查点或地面校验失败时回退出生点（`GameFlow.ts:458-466`）；
  - `this.pos = respawn; this.syncSheepNode(); this.camera?.snap(); this.phase = 'plan'; this.sheep.onLose();`（`GameFlow.ts:467-472`）；
  - 随后显示失败提示，文案按重生目标区分（`GameFlow.ts:474-476`）：检查点时 `'掉沟了，回到检查点！'`（`EffectsView.ts:24`）或 `'超时了，回到检查点！'`（`EffectsView.ts:26`）。
- 唯一触发点：`GameFlow.ts:418-419`，`handleStepOutcome` 的 `done` 分支中 `reason === 'fell' || reason === 'timeout'` 时调用。
- `too-weak`（停稳）不进重生：`GameFlow.ts:412-417`，羊留在实际停稳位置，`phase = 'plan'`，`sheep.onStopResume()`，提示 `'力度不够，再试一次！'`（`EffectsView.ts:28`），注释原文：“停稳续拉：羊留在实际停稳位置，不回出生点；不调 onLose，不进 resolve”。
- `win` 进结算 `resolve(true)`（`GameFlow.ts:409-411`）；`plate-missed` 等进 `resolve(false)`（`GameFlow.ts:420-424`），第一关 V2 无压力板，不触发。
- 重生动画：`SheepView.ts:402-412` `onLose()`，模型分支播 `respawn_sheepish` 一次，播完由 `FINISHED` 处理回 `idle`（`SheepView.ts:219-222`）；白球分支 `angle = -12` + 缩放 tween。`onLose` 本身无任何位置改动。
- `SprintResult` 类型含 `'trapped'`（`types.ts:44`），但步进器从不产生它（全工程 grep 仅此一处）；第一关 V2 实际产生的结束原因只有 `win` / `fell` / `timeout` / `too-weak`（`sprint-stepper.ts:432-447`，优先级写死：win > plate-missed > too-weak > fell > timeout）。

### 2.3 拖动链——拖动本身不重置位置、不触发恢复

- `onTouchStart`（`GameFlow.ts:227-235`）：仅 `observe`/`plan` 阶段进入 `charge`。
- `onTouchMove`（`GameFlow.ts:238-254`）：仅 `charge` 阶段，`sheep.applyCharge(fb)` 只做蓄力视觉；风险抖动是 `±3px` 围绕 `basePos` 的绝对位置（`SheepView.ts:307` 与 `317`），不累加。
- `onTouchEnd`（`GameFlow.ts:256-308`）：蓄力不足（`pullLength < 24` 或 `power < 0.05`）→ 回 `plan`，不发射、不动位置；有效 → 以 `this.pos` 为起点新建 `SprintStepper`，`phase = 'sprint'`，`sheep.onLaunch()`。
- **代码证实：触摸三件套中没有任何一处调用重生、重试、位置恢复或状态重置。**“拖后回位”不可能是拖动的直接效果（机制解释见 §4 末）。
- 其余全部位置写入点（全工程核查，无遗漏）：
  - `loadLevel`：`GameFlow.ts:148,171-176`，`this.pos = level.start`（仅开局/重试；`useFirstLevel = true`，`GameFlow.ts:46`，故第一关用 `FIRST_LEVEL_V2`）；
  - 冲刺中每步：`GameFlow.ts:352-354`，`this.pos = { ...out.pos }; syncSheepNode()`；
  - 浮岛承载：`GameFlow.ts:336-343`，仅 `plan`/`charge` 阶段、仅浮岛 B 区域（`dx !== 0` 时才同步），与星星区无关；
  - `retry()`：`GameFlow.ts:500-503` → `loadLevel(1)`，仅经 `RetryButton` 触发（见 §2.6）；
  - 位置同步唯一出口：`GameFlow.ts:504-506` `syncSheepNode()` → `SheepView.ts:91-94` `setBasePosition()`，绝对赋值 `node.setPosition(basePos)`。
- `GameBootstrap.ts` 只负责挂组件、接线、驱动 `flow.update(dt)`，无位置/输入逻辑；`CameraRig.ts` 只跟随羊节点 X（平滑）与 `snap()`，不写羊位置。

### 2.4 检查点与星星：无共享可变状态（除同调 `onProud`）

- 检查点定义：`first-level.ts:80-84`，A (1260,60)、B (2340,60)、C (3050,160，浮岛 D)。
- 激活提交：`GameFlow.ts:430-443` `submitCheckpoint()`，更新 `lastCheckpointIndex` / `lastCheckpoint`，调 `sheep.onProud()`，飘字 `'✓ 检查点'`（`EffectsView.ts:22`）。
- 星星与检查点各用独立标志（`starCollected` vs `lastCheckpoint`/`lastCheckpointIndex`），无共享可变状态；唯一的交集是两者都调 `sheep.onProud()`——若检查点 A 与星星在 0.4 秒内先后触发，两个 `onProud` tween 会在同一羊节点上重叠（残留偏移至多 +30y，且下一次 `syncSheepNode` 即纠正；静态推断，未模拟）。
- `intro` 只在模型挂载时播一次：`SheepView.ts:226-230`，须同时满足 `!touched`、`!introPlayed`（静态标志，本会话只播一次）、`intro` State 存在；重生、收星、检查点均不触发 `intro`。用户说的“像出生点出现时的动作”在代码上对应的是每次重生播的 `respawn_sheepish`，不是 `intro`。

### 2.5 木箱链——未破箱是阻挡，不是重生（单独结论见 §5）

- 碰撞：`sprint-stepper.ts:317-345`，圆对 AABB（68×68，`x∈[m.x−34, m.x+34]`、`y∈[m.y, m.y+68]`）；撞向时先判破箱阈值 `impact × mass >= 420 × hp`（`physics.ts` `crateBreaks`）。
- 破箱：`crate-break` 事件，破后不做位置修正，羊直接通过；`GameFlow.ts:397-399` 隐藏对应木箱节点。
- 撞不碎：推出箱外 + 法线方向速度清零（**不反弹**、不穿过），记入 `pushedCrates`（仅记录，不屏蔽后续检测）；`GameFlow.ts:400-403`，`crate-push` 事件只产尘土。
- 贴面滑行：只做位置修正，不改速度、不发事件。
- 木箱不计入地面：`groundBelow` 只查地形与浮岛（`level-ground.ts`）；停稳条件要求 `grounded && vel.y === 0 && |vel.x| < 20`（`sprint-stepper.ts:382-384`）。

### 2.6 暂停 / 重试——核实结果

- **暂停按钮：全工程无任何暂停处理。**`HudView.ts:43` 只找到 `PauseButton` 节点，`HudView.ts:74-76` 只给 `RetryButton` 绑了 CLICK 处理；`HudView.ts:142-143` 只暴露 `bindRetry`，无 `bindPause`。P1 未实现，属预期行为，不是卡住根因。（`SheepView.ts:276` 的 `st.pause()` 是骨骼动画 State 的暂停，与暂停按钮无关。）
- 重试按钮：`HudView.ts:152-156` `showLevel` 时隐藏，`HudView.ts:193-196` `showWin` / `HudView.ts:199-202` `showLose` 时显示；`fell`/`timeout`/`too-weak` 不经过 `resolve`，故游玩中无重试按钮，无法手动重置。用户说法属实。

## §3 已证实事实

### 3.1 代码证实

- F1：星星收集的全部副作用是置旗、隐藏星星节点、飘字 `'★ 隐藏奖励！'`、播 0.4 秒 `onProud` 小跳；不调用重生、不改 `phase`、不重置位置、不播 `intro`/`respawn_sheepish`、不弹弹窗、不阻断输入。（§2.1）
- F2：位置回退只有一条代码入口 `respawnAfterFall`，只由 `fell`/`timeout` 触发，回上一个检查点（无检查点或地面校验失败时回出生点）。（§2.2）
- F3：拖动三件套中无任何位置重置、重生、重试入口；拖动不能直接让羊回位。（§2.3）
- F4：未破箱撞击后是阻挡 + 法线速度清零，不反弹、不重生、不进失败分支。（§2.5）
- F5：暂停按钮无处理、重试游玩中隐藏，两者均属已知/预期行为，与卡住无关。（§2.6）
- F6：`onProud` / `onWin` 是羊节点上仅有的两个相对位置 tween（其余 tween 均为缩放/角度）；`SheepView.ts:249` 注释明确其余根节点 tween 短暂且自回归、不统一停掉，以免打断 `onProud`/`onWin` 的位置 tween 收尾。

### 3.2 模拟证实（Node 定向扫测，模拟结果，不是真机结论）

方法：测试工程 `tsc` 新鲜编译到 `/tmp/star-sim/dist/`（0 错误）；直调与 `GameFlow` 同一物理实现 `SprintStepper`；固定步长 1/60；蓬松羊；脚本 `/tmp/star-sim/sim.mjs`、`sim2.mjs`、`sim3.mjs`。

- S1（`onProud` 窗口）：761 次收星发射中，星星事件 → 本发结束的间隔 `Δt < 0.4s` 为 **0 次**。实验 1（检查点 A 出发，88 发，收星 52）：最小 `Δt` 0.83 秒，中位 3.03 秒；实验 2（弹簧/中岛附近直打，704 发，收星 377）：最小 0.73 秒，中位 3.55 秒；补充 A（头顶星星直打，490 发，收星 332）：最小 0.62 秒。0.4 秒是 `onProud` tween 的总时长。
- S2（收星后结局）：收星发射以 `fell`/`timeout` 结束（→ 重生回检查点）的比例：实验 1 为 44/52（84%：`fell` 34、`timeout` 10）；实验 2 为 286/377（76%）；补充 A 为 231/332（70%）。其余为 `too-weak`（停稳原地）与少量 `win`。星星一带是 `fell`/`timeout` 高发区：薄平台之后是三处缺口 `[1980,2000]`、`[2400,3120]`、`[3520,3600]`，加单发 6 秒超时。
- S3（未破箱侧撞）：薄平台 (1862,220) 蓄力 0.1 推向木箱 1930 → `crate-push`，0.02 秒后以 `too-weak` 停稳于 (1862,220)，**不回退**。
- S4（木箱顶滞留，未能构造）：从木箱 1930 顶（288）上方 10–32px、木箱 950 顶（128）上方 27px 以蓄力 0.1 直落，冲击仍超破箱阈值（发射初速约 310 + 重力），箱子先碎（`crate-break:1930` / `crate-break:950`），羊落回地面停稳。滞留 → 超时链的可达性未证实（见候选 D）。

## §4 机制分析与候选根因（并列，不强行选定）

### 候选 A（主，权重高）：`fell` / `timeout` → `respawnAfterFall` 回上一个检查点

- 证据：F2（唯一回退入口，代码证实）；S2（收星后 70–84% 以 `fell`/`timeout` 结束 → 重生，模拟证实）。
- 契合用户描述：重生播 `respawn_sheepish`（用户说的“像出生点出现时的动作”）；重生后 `phase = 'plan'` 无限等输入（不拖一直卡着）；重生位置是上一个检查点 A (1260,60)，不是出生点 (120,60)。
- 张力（须如实写明）：
  - 用户描述的卡住位置在星星/薄平台一带，重生点检查点 A 在 (1260,60) 地面，二者位置不一致；
  - 重生时有失败提示“掉沟了，回到检查点！”或“超时了，回到检查点！”，用户未提及是否看到；
  - 模拟中收星后 `fell`/`timeout` 是 70–84% 而非 100%，与用户“触发就必卡”的确定性表述有差距（用户实际发射路线可能集中在失败子集，待 §6 核对）。

### 候选 B（已证伪作为永久卡住的解释，保留为已排除项）：`onProud` 相对位置 tween 与 `syncSheepNode` 冲突致视觉/逻辑位置偏离

- 结构真实存在（F6）：`onProud` 是相对位置 tween；冲刺中每步结果都调 `syncSheepNode` 做绝对同步；若冲刺在 tween 0.4 秒跑完前结束，节点可被留在陈旧位置，直到下一次发射才由 `syncSheepNode`  snap 回逻辑位置——对应“卡住不动、拖一下回到上一个位置”。
- **但成立的必要条件 `Δt < 0.4s` 在 761 次收星发射中出现 0 次（S1，最小 0.62 秒）。**且帧 pacing 只会让真实 `Δt` 更长：跑不满时模拟时间落后于真实时间，tween（真实时间 0.4 秒）只会更早跑完；模拟时间不可能超前于真实时间。
- 结论：B 至多解释 0.4 秒内的瞬时视觉偏移，不能解释“不拖一直卡着”。如用户卡住是永久偏离，B 不是根因。检查点 A 与星星先后触发时的双 `onProud` 重叠（§2.4）同样受此约束，残留偏移至多 +30y 且下一次同步即纠正。

### 候选 C（并列主，解释“卡在星星一带不动”）：`too-weak` 停稳在薄平台

- 证据：S2（收星后 15–29% 以 `too-weak` 停稳：实验 1 为 8/52、实验 2 为 77/377、补充 A 为 97/332；停稳点多为薄平台 (1862,220)）。
- 契合：停稳后 `phase = 'plan'`、`onStopResume` → `idle`，羊静止等输入——外观就是“卡在星星/薄平台一带不动，不拖一直卡着”，且位置与用户描述完全吻合。
- 局限：C 本身不回退位置；“拖后回上一个位置”须由下一发的 `fell`/`timeout`（候选 A）接力。
- **A + C 组合可完整复现用户序列**：收星 → 停稳薄平台（C，看似卡住）→ 拖动再发射 → 掉沟/超时 → 重生回检查点 A（A，看似“拖后回上一个位置”）。本组合是目前与代码 + 模拟最一致的解释，但仍属合理假设，待 §6 核对。

### 候选 D（木箱分支，静态推断，未证实可达）：未破木箱顶滞留 → 6 秒超时 → 重生

- 结构成立（代码证实）：羊落在未破木箱顶上时，圆对 AABB 推出每帧清零竖直速度，但 `groundBelow` 不认木箱为地面（§2.5），故永不满足停稳条件，拖到 6 秒超时（`maxTime`，`sprint-stepper.ts:154`）→ `respawnAfterFall`。与“碰未破木箱后回上一个位置”在机制上吻合。
- 可达性未证实（S4）：直接下落/发射的冲击超过破箱阈值，箱子先碎；侧撞则原地停稳不回退（S3）。滞留须以 `impact < 323` 的低能量到达箱顶，常规发射初速约 310 + 重力几乎不可能直落达成，须经多次弹跳衰减后轻落——模拟中未构造出该情形。

### “拖一下后回到上一个位置”的机制解释（代码证实 + 模拟证实）

拖动本身不重置位置（F3），用户感知的“拖后回位”只能是以下两种时序之一：

- (a) 重生已在冲刺结束时发生（羊已在检查点 A），拖动只是下一次发射，随后再次 `fell`/`timeout` 又回检查点；用户把整段压缩为“拖后回位”。**目前唯一与代码 + 模拟一致的解释。**
- (b) 视觉/逻辑偏离在发后残留，下一次发射的第一步 `syncSheepNode` 把视觉 snap 回逻辑位置（检查点）。但 (b) 依赖候选 B 的成立条件，已被模拟证伪（S1）；仅当真机出现模拟未覆盖的时序时才成立，待验证。

### 三类触发是否同一条路径

回退本身是同一条（`respawnAfterFall` → 上一个检查点，F2）；触发不同：

- 碰星星——星星本身不触发回退（F1）；回退来自收星后同一发的 `fell`/`timeout`（A）或下一发（A + C 组合）；
- 正常蹦跳——同一发的 `fell`（掉沟）/`timeout`（6 秒）直接触发 A；
- 碰未破木箱——侧撞只停稳不回退（S3）；回退须经木箱顶滞留超时（D，未证实可达）或撞箱后滑落入沟/超时（A 的后续）。木箱结论单独列于 §5。

## §5 木箱结论（单独列出）

- 未破箱撞击后是**阻挡 + 法线速度清零，不反弹、不重生、不进失败分支**（代码证实，`sprint-stepper.ts:330-341`；`GameFlow.ts:400-403`，`crate-push` 只产尘土）。
- 模拟证实：侧撞未破箱 → 原地停稳（`too-weak`），不回退（S3：薄平台蓄力 0.1 推箱 1930，停稳于 (1862,220)）。
- 因此“碰未破木箱后回上一个位置”**不是木箱碰撞本身的直接结果**；须是撞箱后的后续事件：从箱顶/箱边滑落入沟（`fell`）、6 秒超时（`timeout`，含木箱顶滞留假设 D）、或下一发失败。D 的可达性未证实（S4）。

## §6 待验证项（需用户或真机确认）

1. 卡住瞬间屏幕上是否出现失败提示？“掉沟了，回到检查点！”或“超时了，回到检查点！”（→ 候选 A）还是“力度不够，再试一次！”（→ 候选 C）？三者区分 A 与 C。
2. 卡住时羊的具体位置：是在检查点 A 地面 (1260,60) 附近（→ A），还是在薄平台 (1862,220) 一带（→ C），还是在空中？——区分 A 与 C 的最关键一项。
3. 拖动后是“立即”回到上一个位置（松手瞬间 snap，→ §4(b)），还是“飞了一段后”才回去（→ §4(a)）？
4. 收星瞬间是否看到“★ 隐藏奖励！”飘字、星星是否消失？——确认收集事件本身正常。
5. 卡住时羊的动画：是蔫头耷脑后抬头（`respawn_sheepish`，→ A）还是单纯站立（`idle`，→ C）？
6. 木箱情形：羊是撞在木箱侧面、顶上，还是撞后滑落？撞后是否立即回位还是等了几秒？——验证 D。

## §7 最小验证方案（提案，须 ChatGPT 审核后才能执行；本次不执行）

- V1 被动观察（用户正常游玩，不主动复现）：按下次试玩记录 §6 的 6 项（提示文案、卡住位置、拖动后时序、飘字、动画、木箱细节），附 10 秒内录像或连拍照片；不改工程、不重碰星星。
- V2 日志验证（须 ChatGPT 审核 + 用户批准后，由助理在测试工程实施）：在 `handleStepOutcome` 的 `done` 分支与 `submitStar` 处加只读 `[Diag]` 打印（事件、结束原因、重生前后 `this.pos`、`phase`），用户 Windows 端正常游玩一次后回传 Console 日志；验证完即删。
- V3 模拟补测（助理侧，不碰工程）：构造经多次弹跳衰减后轻落木箱顶的发射序列，验证 D 的可达性；扫测检查点 A → 星星 0.4 秒内连续触发的双 `onProud` 重叠情形。
- 注：V1 不改任何东西即可做；V2/V3 须先经 ChatGPT 复审批准。本报告不宣布验证授权。

## §8 修复方向建议及风险（只提案，不实施）

- 方向 1（低风险，表现层）：重生后在 HUD 或飘字上明确显示“已回到检查点 A”，减少“卡住”误读；不碰物理与状态机。风险低。
- 方向 2（中风险，状态机/表现层同步）：若 V2 日志证实真机存在 tween 残留，则在 `respawnAfterFall` 前停掉羊节点上的位置 tween 再同步位置；并核查 `onProud` 与重生时序。风险中：改动表现层同步点，须 ChatGPT 审核 + 用户批准 + 回归测试。
- 方向 3（高风险，红色）：任何对 `respawnAfterFall`、检查点记录、木箱碰撞、6 秒超时、发射门限的改动均属红色风险，须 ChatGPT 审核 + 用户明确批准，不得自行实施。
- 方向 4（木箱顶滞留）：若 V3 证实 D 可达，考虑让木箱顶计入可站立面或给滞留态加显式处理；改动碰撞/停稳判定，红色风险，同方向 3。
- 本报告不宣布修复授权，不开始任何验证或修改。完成后停下等 ChatGPT 复审。

## 附录 A 模拟方法与复现

- 新鲜编译：测试工程 `tsc -p tools/typecheck/tsconfig.json --outDir /tmp/star-sim/dist`，0 错误；脚本 `/tmp/star-sim/sim.mjs`、`sim2.mjs`、`sim3.mjs`；固定步长 1/60；蓬松羊；直调 `SprintStepper`（与 `GameFlow` 同一物理实现）。
- 扫测网格：实验 1 起点检查点 A (1260,60)，角度 30–80°（步 5°）、蓄力 0.3–1.0（步 0.1），88 发；实验 2 起点 (1400/1500/1600/1630/1650/1670/1700, 60/100)，同网格，704 发；补充 A 起点中岛/台阶 7 处、角度 45–90°、蓄力 0.2–0.8，490 发；木箱试验见 S3/S4。
- 明确：模拟结果不是真机结论；真机帧 pacing、tween 时序以 Windows Creator 实测为准。模拟不能复现用户实际发射的全部路线，§6 的真机核对仍是必需的。

## 附录 B 基准源码 SHA-256（只读核对，2026-12-10）

| 文件 | SHA-256 |
|---|---|
| `assets/scripts/game/GameFlow.ts`（508 行） | `686debb31d06b7bf7c09fa6626b2aee7919b9cd12bf618d9ce8bca1d9a1cb40c` |
| `assets/scripts/core/first-level.ts` | `9a32ee32d1105fc5f6c66d00d7601add7f4500e883ab3c2bdbfdeb2b1ee9ce89` |
| `assets/scripts/components/LevelView.ts` | `24eafe86afca3ec8f5e28ca263b8f2e5e0822ac32807537790cdb084e115a3ae` |
| `assets/scripts/components/SheepView.ts`（437 行） | `d2e05e82c0ed9112e14238b00e568a57914eababf05b26bf175bb9e2ca3e2c3b` |
| `assets/scripts/core/sprint-stepper.ts`（461 行） | `320fa93ca662a450e3a6a1667cda68690d22a4229afe171703306ed75de387e9` |
| `assets/scripts/components/HudView.ts` | `c6fe172b2b06c91b7ceff4622cdfb691e12a74fd53bdc58c4a1dcd6df0f27698` |
| `assets/scripts/core/types.ts` | `42095fa94a522bece3246b3ae61b01fa3a3a07dfe47aefffa864071fb3ba6225` |
| `assets/scripts/components/EffectsView.ts` | `6e59122a6d4ac979643a38e48436c5f877373f12efa1d26caeda237e7c46ef03` |
| `assets/scripts/components/GameBootstrap.ts` | `4b491354f551212f575d3027e88271a9a23af83b8ed146d3afea36ff2342eaa4` |
| `assets/scripts/components/CameraRig.ts` | `e10254a0c9e5ae4feb41d0e2838498049f3d8ad28142ee5f7a180c2f8c45e10b` |
| `assets/scripts/core/physics.ts` | `4b688147b49ae5a9668c196657900c343a10e1e793ada7f4de79ac3794253f51` |
| `assets/scripts/core/level-ground.ts` | `cf2e29f40ea01ce5cb5f52023039a5d6056243f539c69c077aeabe51b8c0072d` |
| `assets/scripts/core/fixed-timestep.ts` | `63aa017e815bde750be0130f94c9124c6bcb87fe6d0c898c7490f3c06c022855` |
| `assets/scripts/core/game-state.ts` | `59d22d53680e3856d4fb2f421bdf22bb547a49dfa70414daded62d01d8ca71d0` |
| `assets/scripts/core/effects.ts` | `2f7c14f5f43b05e0dd3ed044db1015a5f7f124a9c9345abae89c6a263f7b5e5d` |

- 基准数据（以 `first-level.ts` V2 为准）：出生点 (120,60)；星星 (1670,180,r=60)；弹簧 (1480,40,80°,700)；检查点 A (1260,60)、B (2340,60)、C (3050,160)；`killY=-80`；`parLaunches=9`；重力 1400；固定步长 1/60；单发上限 6 秒；蓬松羊半径 34、反弹 0.90、质量 1.3（`sheep-data.ts` / `physics.ts`）；破箱阈值 `impact × mass >= 420 × hp`。
- 正式工程未访问。本报告未修改任何源码或工程文件。

## 补充（2026-12-10 21:16–21:21，用户确认；报告已推送后追加，原正文 §1–§8 与附录未动）

1. 卡住时屏幕显示“冲啊！”。经只读核对，“冲啊！”是 HudView `showSprint()`（HudView.ts:188-191）在发射时给 resultLabel 设的常驻文字，松手后即显示、一直留在屏幕上，直到过关（`showWin`）或翻车（`showLose`）才换掉；它不是失败提示。A 与 C 两种情况它都在，因此“冲啊！”本身不区分 A/C。
2. 卡住位置在第一个弹簧旁边绿色方块（薄平台）上方。薄平台为 x 1740–1980、顶面 y=220，即第一处弹簧 (1480,40) 右侧紧邻的绿色方块；羊在其上方。该位置与候选 C（薄平台 too-weak 停稳，约 (1862,220)）一致，与候选 A（重生回检查点 A 地面 (1260,60)，在弹簧左侧贴地）不一致。位置是目前区分 A/C 的最可靠信号，指向 C。
3. 用户从没见过“掉沟了/超时了/力度不够”等失败提示。含义：失败飘字无法用来区分 A 与 C（对用户不出现）；位置仍是唯一可靠信号（指向 C）。另存疑：用户看得到“✓ 检查点”飘字（第一把视频 24 秒有），却从没见过失败飘字——或为一闪而过未注意，或为失败飘字未显示；原报告按“失败飘字会出现”书写，本条为新增未覆盖项，请 ChatGPT 复核：失败飘字是否实际显示、若不显示是否另有显示层问题、以及这是否影响 A/C 判定。

## 补充（二）：失败提示为什么用户从未看到（2026-12-10，只读核查；原正文 §1–§8 与附录及补充（一）未动）

- 任务：用户下达 Bug3 补充调查——为什么从未见过失败提示。只读测试工程源码核查，不修改任何文件，不主动复现，不要求用户重新试玩。
- 基准确认：本次只读核对的 5 份文件 SHA-256 与报告附录 B 一致（GameFlow.ts `686debb3…`、EffectsView.ts `6e59122a…`、HudView.ts `c6fe172b…`、sprint-stepper.ts `320fa93c…`、GameBootstrap.ts `4b491354…`），基准未变。本次未修改任何源码或工程文件。

### （一）三条用户实际观察（准确记录，不改写成代码结论）

1. “冲啊！”不是失败提示。它是羊发射后常驻的标签，A 和 C 两种情况都会显示，不能用它区分候选根因 A、C。（注：本补充（二）核查后发现，该句对 C 情形需订正，见“（三）对补充（一）的订正”。）
2. 卡住位置是第一个弹簧旁边绿色方块（薄平台）上方。对应薄平台 X=1740–1980、顶面 Y=220。这个位置更符合候选 C（薄平台停稳），而不是候选 A（重生回检查点 A，坐标约 1260、60）。
3. 用户从未见过“掉沟了”“超时了”“力度不够”等失败提示。用户能看到“✓ 检查点”，但从未注意到任何失败飘字。因此失败提示目前不能作为区分 A、C 的证据，卡住位置是目前更可靠的观察依据。

### （二）8 点调查的逐项核实结果

**1. `EffectsView.showFail()` 的具体实现及其调用链。**

- 事实：`EffectsView.showFail()` 这个方法不存在（全工程 grep 无此方法）。实际存在两个失败提示实现：
  - (a) `EffectsView.failFloat(reason, toCheckpoint, x, y)`（EffectsView.ts:97-99）：世界飘字路径，经 `playEffect` → `spawnText`；但全工程无任何调用点（仅定义与注释引用），其注释明确“GameFlow 已改调 HudView.showFailMessage（独立 FailLabel），本方法保留备用，不再是失败提示的主路径”（EffectsView.ts:95）。
  - (b) `HudView.showFailMessage(text)`（HudView.ts:121-139）：当前主路径，独立 FailLabel。
- 调用链（当前唯一，全工程 grep 确认仅两处）：
  - `GameFlow.handleStepOutcome` 的 done 分支 → too-weak 时 `GameFlow.ts:417` 直接调 `hud.showFailMessage(EffectsView.failText('too-weak', false))`；
  - `fell`/`timeout` 时 `GameFlow.ts:418-419` → `respawnAfterFall` → `GameFlow.ts:475` 调 `hud.showFailMessage(EffectsView.failText(reason, fromCheckpoint))`。
  - 文案由静态映射 `EffectsView.failText`（EffectsView.ts:82-84）经 `failKind`（:75-79）查 `EFFECT_TEXT`（:24-28）得到。
- 接线证实：`GameBootstrap.ts:onLoad` 把 `HudView` 挂在 hudRoot（要求为 Canvas 的子节点）、`EffectsView` 挂在 Game 节点，并注入 `GameFlow`；`hud` 非空（`showSprint` 等无 `?.` 的调用正常执行、用户能看到“冲啊！”，即 `HudView.onLoad` 已跑、FailLabel 已创建）。因此调用链是通的，`showFailMessage` 会被执行。

**2. 三条文案分别由什么条件触发。**

- “掉沟了，回到检查点！”（EffectsView.ts:24）/“掉沟了，回到出生点！”（:25）：`reason='fell'`，`toCheckpoint=fromCheckpoint`（是否实际重生到检查点）。`fell` 由步进器判定（sprint-stepper.ts:425-427）：`pos.y < killY(-80)` 或 `pos.x > levelWidth+40` 或 `pos.x < -60`。经 `GameFlow.ts:418-419` → `respawnAfterFall('fell')` → `:475` 显示。
- “超时了，回到检查点！”（:26）/“超时了，回到出生点！”（:27）：`reason='timeout'`。`timeout` 由步进器判定（sprint-stepper.ts:428）：`time >= maxTime`（6 秒，:154）。经 `:418-419` → `respawnAfterFall('timeout')` → `:475` 显示。
- “力度不够，再试一次！”（:28）：`reason='too-weak'`。由步进器判定（sprint-stepper.ts:384）：`stopCandidate = grounded && vel.y === 0 && |vel.x| < 20`（第 7 步停稳条件）。经 `GameFlow.ts:412-417` 直接调 `showFailMessage`，不进重生。
- 优先级（sprint-stepper.ts:432-446，写死）：win > plate-missed > too-weak > fell > timeout。

**3. 失败提示显示多长时间，是否会自动隐藏，是否可能一闪而过。**

- FailLabel（当前主路径）：`HudView.showFailMessage`（HudView.ts:129-136）以 tween 实现“延迟 1.2 秒 + 0.3 秒淡出”，合计 1.5 秒，随后 `active=false` 自动隐藏。会自己消失。1.5 秒不算“闪一下就没”（<0.5 秒），但对注意力在羊身上的玩家来说很短，容易错过。
- `failFloat`（备用路径，未使用）：仅 600 毫秒（EffectsView.ts:143 `setTimeout` 销毁；淡出为 0.15 秒延迟 + 0.45 秒）。若走这条路径，确实一闪而过。但 `GameFlow` 不调它，与本案无关。
- 对比：检查点飘字同样走 `spawnText`，仅 600 毫秒（EffectsView.ts:106-143），比失败提示更短，但用户看到了。说明“时长”不是决定因素（见第 7 点）。

**4. `respawnAfterFall()` 调用失败提示后，是否可能被其他 HUD 更新覆盖。**

- 否。`showFailMessage` 是 `respawnAfterFall` 的最后一行（GameFlow.ts:475），调用后 `handleStepOutcome` 即返回。之后能触及 HUD 的更新全部只写别的 Label：
  - `showSprint`（GameFlow.ts:307 → HudView.ts:188-191）只写 ResultLabel；`showCharge` 只写 ChargeBar/ChargeLabel；`showWin`/`showLose`（HudView.ts:193-202）只写 ResultLabel + RetryButton；`showLevel`（:152-156）只清 ResultLabel、藏 RetryButton；`clearResult`（:206-208）只清 ResultLabel。
  - 全工程 grep 确认：除 `showFailMessage` 自身外，没有任何代码触碰 `failLabel` / `failOpacity` / `failLabelNode` / `failSeq`（HudView.ts 之外零引用）。
  - 唯一能“替换”失败提示的是下一次 `showFailMessage` 调用（新文案替换旧文案、重启 1.5 秒计时），且有双重保护（`Tween.stopAllByTarget` + `failSeq` 序号，HudView.ts:124-125、134），旧淡出回调不会误清新提示。这是正确替换，不是覆盖丢失。
  - 结论：失败提示一旦调出，不会被其他 HUD 更新覆盖或提前隐藏；唯一的消失途径是 1.5 秒后自己的淡出回调，或被下一条失败提示替换。

**5. 失败提示所在节点是否激活、是否可能被遮挡，实际显示条件是什么。**

- 节点创建：`HudView.onLoad`（HudView.ts:54-72）运行时新建 `Node('FailLabel')`，位置 (0,100,0)（:58），字号 28（:61），深灰字（:62）+ 白描边 2px（:63-65），UIOpacity 255（:66-67），父节点为 HUD 根节点（:68），初始 `active=false`（:69）。
- 显示条件：`showFailMessage`（:121-128）要求 `failLabel` / `failOpacity` / `failLabelNode` 均非空（否则静默返回，:122），然后设文案、opacity=255、`active=true`。
- 遮挡：按设计，FailLabel 在 ResultLabel (0,180) 下方 80 处，不重叠；y=100 高于画面中心，不遮羊（HudView.ts:54-56 注释）。代码层面无遮挡。
- 无法确认的部分：FailLabel 是否真正渲染，取决于场景层级（HUD 根节点是否在 Canvas 下、兄弟节点顺序、Canvas 设置），而 Linux 测试工程内无 `.scene` 文件（场景只在用户 Windows 机器上）。因此源码能证实“调用链完整、节点已创建、调用会执行”，但不能证实“用户屏幕上确实渲染出来”。若场景层级有问题（如 HUD 根节点未正确挂在 Canvas 下、或 FailLabel 被不透明节点盖住），提示会全程不显示——源码无法排除这一可能，须真机证据。

**6. 检查点提示和失败提示是否使用同一个 Label 或同一显示区域，二者是否存在覆盖、时序或状态冲突。**

- 否，完全分开：
  - 检查点：`EffectsView` 世界飘字（`GameFlow.ts:430-443` `submitCheckpoint` → `fx.checkpoint(p.x, p.y)` → `playEffect` → `spawnText`，EffectsView.ts:106-143），节点 `fx-checkpoint`，世界坐标（羊所在位置），600 毫秒。
  - 失败：`HudView` 屏幕固定 FailLabel（`GameFlow.ts:417` / `:475` → `showFailMessage`），屏幕坐标 (0,100)，1.5 秒。
  - 不同 Label、不同坐标系（世界 vs 屏幕）、不同位置、不同时长。无共享 Label，无共享区域，无覆盖冲突。
  - 两者可能同时显示（同一发内先过检查点、后失败），但位置不同（羊身旁 vs 屏幕上方），互不遮挡。

**7. 为什么用户能看到“✓ 检查点”，却从未见过失败提示。**

- 位置/注意力是主因：检查点飘字出现在羊的世界位置——用户视线正跟着羊走，飘字就在注视点上；失败提示固定在屏幕上方 (0,100)——用户视线在羊身上，屏幕上方是视野边缘。0.6 秒的世界飘字被看到、1.5 秒的屏幕标签被错过，说明决定因素是位置/注意力，不是时长。
- 时机：失败提示出现在发射结束瞬间（重生/停稳），正是画面发生剧烈变化（羊 snap 回检查点、或突然停住）的时刻，用户的注意力被羊的位置突变占据；1.5 秒的窗口在用户处理“羊怎么回来了/怎么不动了”的过程中过去。等用户回过神看屏幕文字时，提示已消失，只剩常驻的“冲啊！”（A 情形）或空白（C 情形）。
- “冲啊！”的掩盖作用：A 情形下 ResultLabel 的“冲啊！”一直留着（见第 8 点），是用户事后回忆时屏幕上唯一的文字；失败提示只是短暂出现又消失，事后无痕。用户“从没见过”不等于“从没显示过”。
- 不能排除的另一种可能：显示层问题（见第 5 点）。源码无法证实 FailLabel 在用户 Windows 构建中确实渲染。若场景层级有问题，提示会一次都不显示——与用户“一次都没见过”也吻合。两种解释（注意力错过 vs 显示层未渲染）在现有证据下无法区分，须真机证据（见“尚未解决的问题”）。

**8. `too-weak` 的“力度不够”提示是否也使用同一显示节点，是否存在显示冲突。**

- 是，同一节点。三条失败文案全部走同一个 FailLabel：too-weak（GameFlow.ts:417）、fell/timeout（:475）。连续调用之间无冲突：`stopAllByTarget` + `failSeq` 双重保护（HudView.ts:124-125、134），新提示正确替换旧提示，旧回调不会误清新提示。
- 但 too-weak 与 fell/timeout 在“冲啊！”的处理上有不对称（本次新增的关键发现，见（三））：
  - too-weak（GameFlow.ts:412-417）：先 `hud.clearResult()`（:415）清掉“冲啊！”，再 `showFailMessage`（:417）。停稳后 1.5 秒内屏幕显示“力度不够，再试一次！”；1.5 秒后两个 Label 都空，屏幕无文字。
  - fell/timeout（`respawnAfterFall`，:455-476）：不调 `clearResult`，“冲啊！”一直留在 ResultLabel 上；失败提示在 FailLabel 上并行显示 1.5 秒后消失；之后屏幕上只剩“冲啊！”。

### （三）对补充（一）的订正（重要）

- 补充（一）（2026-12-10 21:16–21:21，已推送，提交 `92540165`）写道：“‘冲啊！’……A 与 C 两种情况它都在，因此‘冲啊！’本身不区分 A/C。”
- 该句对 C 情形不准确：C（too-weak）分支调了 `hud.clearResult()`（GameFlow.ts:415），停稳瞬间即清掉“冲啊！”。因此在“羊已停稳不动”的状态下：
  - A（fell/timeout 重生）：屏幕显示“冲啊！”（常驻）+ 失败提示 1.5 秒 → 之后只剩“冲啊！”。
  - C（too-weak 停稳）：屏幕先显示“力度不够”1.5 秒 → 之后两个 Label 都空，无文字。
- 所以“冲啊！”在停稳状态下的有无，实际上可以区分 A 与 C（A 有、C 无），与补充（一）的结论相反。但本订正的有效性取决于用户看到“冲啊！”的精确时刻：
  - 若用户是在照片里看到“冲啊！”（照片中羊在空中，属发射中），那是 sprint 阶段，A、C 都有，不区分。
  - 若用户是在“羊已停住不动”时看到屏幕上有“冲啊！”，则指向 A，与位置证据（指向 C）形成张力。
  - 用户 21:16 的原话是“有一个冲啊的显示。怎么区分a和c，就是第一个弹簧旁边绿色方块的上方”——将“冲啊！”与卡住位置并列陈述，未明确“冲啊！”是在飞行中还是停住后看到的。照片中羊在空中，倾向于飞行中。精确时刻未解决（见“尚未解决的问题”第 2 项）。

### （四）候选 A、C、A+C 的更新判断

- 候选 A（fell/timeout → 重生回检查点）：权重不变，仍为主候选之一。失败提示的 1.5 秒短暂显示 + 注意力解释，说明“用户没看到失败提示”与 A 并不矛盾——A 也会产生用户看不到提示的情况（提示 1.5 秒后消失，只剩“冲啊！”）。A 的张力仍是位置（重生点 1260,60 与用户说的薄平台上方不一致），这一点未变。
- 候选 C（too-weak → 停稳在薄平台）：仍是“卡住位置”的最佳解释（位置指向薄平台约 (1862,220)，与用户描述一致）。但新增一张力：若用户在“羊已停住”时确实看到“冲啊！”，则与 C 的 `clearResult` 行为矛盾（C 会清掉它）。该张力的强度取决于用户看到“冲啊！”的精确时刻，目前未解决。若照片（飞行中）是“冲啊！”的唯一来源，则此张力不存在。
- A+C 组合：仍是能完整复现用户序列的解释（先 C 停稳薄平台 → 拖动再发射 → A 重生回检查点）。补充一点时序细节：组合中的 C 步结束时屏幕无文字（`clearResult` + 1.5 秒后失败提示消失），A 步结束时屏幕留“冲啊！”。用户最终看到的屏幕状态取决于序列停在 C 步还是 A 步。
- 失败提示的缺席：不能作为区分 A/C 的证据（两者共用同一 FailLabel、同一 1.5 秒机制、同一错过原因）。位置仍是目前区分 A/C 的最可靠信号，指向 C。

### （五）事实 / 判断 / 假设 的明确区分

- 已由源码证实（事实）：
  - F7：`EffectsView.showFail()` 不存在；当前失败提示主路径是 `HudView.showFailMessage`（独立 FailLabel），`EffectsView.failFloat` 是未被调用的备用路径。
  - F8：三条失败文案的触发条件与优先级（too-weak = 停稳条件；fell = 低于 killY/越界；timeout = 6 秒；优先级 win > plate-missed > too-weak > fell > timeout）。
  - F9：失败提示显示 1.5 秒后自动隐藏；不会被其他 HUD 更新覆盖或提前隐藏；检查点飘字与失败提示分属不同 Label/坐标系，无冲突。
  - F10：too-weak 分支调 `clearResult()` 清掉“冲啊！”，fell/timeout 分支不调；停稳状态下 A 留“冲啊！”、C 不留。补充（一）“A 与 C 两种情况‘冲啊！’都在”的说法对 C 情形不准确。
  - F11：FailLabel 的调用链完整、节点已创建；但 Linux 测试工程内无 `.scene` 文件，无法从源码证实其在用户 Windows 构建中确实渲染。
- 根据用户试玩记录得到的判断：
  - J1：卡住位置（薄平台上方）仍是区分 A/C 的最可靠信号，指向 C。
  - J2：用户“从没见过失败提示”最可能的解释是注意力错过（1.5 秒 + 屏幕上方边缘位置 + 发射结束瞬间的视觉干扰 + “冲啊！”掩盖），而非提示从未触发。
  - J3：用户看到“冲啊！”的精确时刻未明确，照片倾向于飞行中；若仅为飞行中，则“冲啊！”不区分 A/C。
- 尚未验证的假设：
  - H1：FailLabel 在用户 Windows 构建中可能因场景层级问题未渲染（与“一次都没见过”也吻合）。源码无法证实或证伪，须真机证据。
  - H2：若用户在羊已停住时确实看到“冲啊！”，则指向 A、与位置证据（指向 C）冲突。须用户确认精确时刻才能定性。

### （六）尚未解决的问题和所需证据

1. FailLabel 在用户 Windows 构建中是否实际渲染？所需证据：用户在下一次 fell/timeout 或 too-weak 发生后 1.5 秒内截图/录像（或开 Console 看有无报错）。若多次失败后 1.5 秒内截图仍无失败提示，则指向显示层问题（H1）；若某次拍到，则证实显示正常、此前是注意力错过（J2）。
2. 用户看到“冲啊！”的精确时刻：是飞行中（照片），还是羊已停住不动时？所需证据：用户确认。这一项决定“冲啊！”能否作为区分 A/C 的信号（见（三））。
3. 卡住时屏幕的完整状态：失败提示是否在 1.5 秒内出现过、屏幕最终是留“冲啊！”还是空白。所需证据：10 秒内录像或连拍（从发射结束到卡住后 3 秒）。
4. 原 §6 的其余项（拖动后时序、收星飘字、卡住时动画、木箱细节）仍有效，未解决。
5. 本补充不宣布 Bug3 已查明，不开始修复，不实施 §7 的验证方案。完成后停下等 ChatGPT 复审。
