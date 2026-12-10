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
