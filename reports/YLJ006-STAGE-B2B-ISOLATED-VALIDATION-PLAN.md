# YLJ-006 阶段 B2b 隔离验证方案（Sprint / Charge）

- 性质：**只交付方案 + 静态分析，不编码、不接入**。隔离播放≠正式玩法接入≠新增玩法授权；不为播放 Charge 创造蓄力玩法。
- 依据：根 `AGENTS.md`、11 号纲领、B2 设计方案 `reports/YLJ006-STAGE-B2-DESIGN-PROPOSAL.md`（§5.1 Charge 暂缓仅隔离验证、§5.2 Sprint 条件值得、§9 第 2 步 B2b）、B1 最终实施方案与冻结基线 `579f16cf9a4405359942a20998e82bfe9eabc29b`、B2a 冻结基线 `f50d993ca5e2aeb1e4d33f0f3d7237eb3e3dabc4`、B2a E3 视觉复核 `c5a1b230ab46572a8d3f4d773c36b7ce4a4965da`（无不通过项；bob/急停/Fall/B 开关画面无法确认，非证伪）。
- 禁止：改 B1/B2a 冻结代码、正式工程 YLJ-001、GLB/Prefab/Meta/场景/标定、玩法/输入/速度/冲撞/物理；新增 walk/trot、jump/fall 资源。
- 四类信息分开：下文「实测」=本轮只读解析 GLB 的来源事实；「解释」=对照 11 号的研究解释；「假设」=项目设计假设；「待验证」=须隔离播放 E3 才能关闭。

## 1. 静态分析结果（实测，只读解析，未改资源）

对象 `fluffy-sheep-v2.glb` 415784 字节，SHA256 `96e75c594c38ae778f6a0aae687806dcdea12fda029620681d0ae64e868a316d`（与阶段 A 基准一致）。层级 `FluffySheep>SheepArmature>Root>(Body>Head>Ear_L/Ear_R, Leg_FL/FR/BL/BR)`，9 关节，无尾骨骼。预验证 V3 已实测六 State 裸名识别成功：idle 2.0s、charge 1.0s、sprint 1.0s、landing 0.767s、respawn_sheepish 1.5s、intro 1.5s——**识别成功不等于播放姿态已验证**，sprint/charge 从未实际播放过。

两 Clip 结构相同：各 27 通道（9 关节 × translation/rotation/scale），关键帧时间 0.042–1.000s，动态轨道 24 键（约 24fps 采样），其余为 2 键 STEP 恒定轨道。

### 1.1 Root Motion：无（两 Clip 相同结论）

| 轨道 | sprint | charge |
|---|---|---|
| Root translation | 恒 (0,0,0)，范围 0 | 恒 (0,0,0)，范围 0 |
| Root rotation | 恒等四元数，范围 0 | 恒等，范围 0 |
| Root scale | 恒 (1,1,1) | 恒 (1,1,1) |
| 全部关节 translation | 全部恒定（Body (0,0.52,0)、Head (0,0.36,0.36)、耳/腿为绑定偏移） | 同左，全部恒定 |

结论：与 idle/landing 同型（见 `YLJ006-GLB-ANIM-TRACK-ANALYSIS.md`），**无根节点位移/旋转/缩放轨道，不会成为第二位移来源，不影响模型标定节点（scale=1/y=-0.65/yaw=180）与物理根**。动态内容只有骨骼 rotation 与 Body scale，均为模型内部变形。

### 1.2 Sprint 轨道分布（实测）

- 腿：四腿 rotation 大幅摆动，相对首帧最大偏转约 63°；前腿对（FL/FR）逐键完全同步、后腿对（BL/BR）同步，前后对反相——bound（蹦跳式）步态，非交替 trot。
- Body rotation 偏转约 2.3°、Head 约 1.1°（小幅俯仰）；Body scale 在 (0.94,1.10,0.94) 附近小幅变化（范围 x/z 0.02、y 0.04），即身体拉长-压缩配合蹦跳。
- Ear_L/R rotation 恒定（无耳动）；其余 scale 恒 (1,1,1)。
- **首尾闭合**：全部轨道首帧=末帧，可无缝 Loop（静态层面）。

### 1.3 Charge 轨道分布（实测）

- Body rotation 单调俯仰至约 16°、Head 约 8.6°、Ear_L/R 约 10.3°（耳朵后摆）；Body scale 由 (1,1,1) 单调变为 (1.06,1.06,0.86)（横向胀、纵向压——蓄势压缩）。
- 四腿 rotation 相对首帧偏转约 20.1° 后停住（前腿四元数 x 分量符号翻转 1→-0.985，属同姿态的等价表示，插值路径须实测确认不绕远路）。
- **首尾不闭合**：末帧是压缩蓄势姿态，与首帧/idle 姿态不同。直接 Loop 会在回绕瞬间突跳；它在形态上是「进入蓄势的一次性过渡」，不是可循环待机，也不是释放动作。

### 1.4 与 B1 控制器的静态冲突面

- 两 Clip 写入的骨骼集合与 idle/landing 完全相同（9 关节全覆盖）。同一 SkeletalAnimation 同时只能由一个 State 主导姿态：未来若接入，sprint/charge 播放期间 idle 呼吸、landing 挤压必然被整段替换，不存在轨道级叠加——这与 B1「landing 独占、squash 门控」的既有分工同型，但**接入时的优先级/打断规则须另行裁决**（B2 方案 §4 已预留：起跳>landing>腾空>sprint 条件>charge 暂缓>move>idle）。
- B2a 程序化层写 `sheep-visual`（bob/pitch/roll），与骨骼轨道不写同一节点；但 sprint 自带 Body 拉长与腿摆动，若与 move bob 同时开启可能双重起伏——隔离验证须单列观察，接入时须门控（假设，待验证）。
- B1 强制快照恢复的是骨骼初始 TRS，与两 Clip 无关；任何隔离播放结束后都可用快照/切回 idle 验证无残留。

## 2. 分别要验证什么

### Sprint（回答：能不能播、像不像在跑、循环干不干净）
1. Loop 连续播放 ≥5 圈：无突跳、无姿态漂移、脚底不穿地/不悬空异常（标定不变前提下）。
2. bound 步态视觉：前后腿反相是否读作「蹦着跑」而非抽搐；Body 拉长与腿摆动相位是否协调。
3. 腿四元数符号翻转段插值是否平滑（无瞬间翻腿）。
4. 与 idle 互切（idle→sprint→idle）：切换瞬间姿态跳变幅度；切回后呼吸恢复、无残留。
5. **滑步验收边界（修订）**：原地播放只能验证 bound 步态结构、腿部动作自然度、循环接缝、腿部插值异常、身体压缩与腿部协调；**不得写成真实移动滑步验收结论**。真实速度与步频同步（速率随速、防滑步）留未来独立接入阶段实测。

### Charge（回答：能不能播、蓄势读不读得懂、末帧怎么收）
1. 单次播放（Normal，不 Loop）：压缩过程是否单调可读——低头、压身、耳后摆是否形成「犟着蓄势」的性格表达（对照 11 号 §3.1 预备姿态、§7.2 动作人格）。
2. 末帧保持：播完停在末帧是否稳定、无抖动；保持期间切回 idle 的跳变幅度（这是未来「取消蓄力」路径的静态预演，仅记录不设计玩法）。
3. 前腿符号翻转插值是否平滑。
4. 明确记录：Charge 无释放段、无循环段——若未来玩法需要「持续蓄力保持」或「释放冲出」，现有 Clip 不够，须新资源报批，不得靠 Loop 硬凑。

## 3. 隔离播放技术方案：独立测试场景（修订固定，待授权后实施，本轮不做）

**取消**修改 `GreyboxMain.ts` 挂载钩子方案。固定采用独立测试场景，与正式游戏场景完全分离：

- 场景结构：`B2bProbe.scene`（新建）→ Main Camera（独立相机，固定近景，羊体占画面宽 ≥1/4）+ Directional Light（独立灯光）+ 地面参考平面（仅视觉参照，无碰撞）+ `fluffy-sheep-runtime` Prefab 实例（直接加载现有 Prefab，标定不变）+ 探针节点（只挂 `AnimProbeB2b.ts`）。
- **不挂载** GreyboxMain、SheepAnimController 或任何正式游戏控制器；不接输入/移动/物理/玩法事件；无 RigidBody/Collider 参与（羊原地站立播放）。
- 探针只做按序播放与日志：idle 2s → sprint Loop 5s → idle 2s → charge Normal 单次 → 末帧保持 2s（§3.1）→ 切回 idle，逐段打 `[B2B-PROBE]`（State 存在、wrapMode、isPlaying/isPaused、time/duration、切换时刻、羊世界坐标）。
- 最小文件范围（实施时报批）：新增 `assets/scenes/B2bProbe.scene(+meta)`、`assets/scripts/AnimProbeB2b.ts(+meta imported=false)`、指南/README；资源依赖仅现有 `assets/resources/sheep/` 三件（GLB+meta、Prefab）原样复用，零改动。独立 ZIP，验证完即弃，不进正式工程。
- 因场景内无 B1/B2a 控制器，天然无抢占 SkeletalAnimation、无 bob 双重起伏污染；回滚=删隔离包，B1 `579f16cf…`/B2a `f50d993c…` 基线不受影响。

### 3.1 Charge 末帧保持（Creator 3.8.6 API 依据，不改 GLB）

依据 Cocos Creator 3.x 官方动画文档（AnimationState / Controlling Animation with Scripts）：`AnimationClip.WrapMode.Normal` = 播到末尾后停止、repeatCount=1；`AnimationState` 提供 `play()/pause()/resume()/stop()` 与只读 `isPlaying/isPaused`、可读写累计 `time`、只读进度 `current∈[0,duration]`；改 `wrapMode` 会重置累计时间；`SkeletalAnimation` 提供 `getState(name)`、`play(name)`、`crossFade(name,duration)`，完成事件为 `Animation.EventType.FINISHED`（回调参数含 state）。

- Normal 结束行为（待 E3 实测确认，不预设）：State 停止推进，`isPlaying` 转 false 并发 FINISHED；骨骼姿态停留在最后采样帧还是被引擎复位，官方文档未保证——**这正是本轮要实测的点**，不得假设。
- 末帧保持实现（探针内，优先序）：①播放前 `state.wrapMode=AnimationClip.WrapMode.Normal`（在 play 前设，避免中途改重置 time）；②监听 FINISHED 且 state.name='charge' 后，立即 `state.time=state.duration; state.pause();` 把进度钉在末帧并暂停采样，日志记录 time/current/isPaused；③保持 2s 录屏观察是否稳定无抖动/无复位。
- 切回 idle 防残留：先 `crossFade('idle',0.2)`（候选时长，记录实际）或直接 `play('idle')` 二选一实测对比跳变；切换后确认 charge State 已 stop/权重归零、idle 呼吸恢复、骨骼无压缩残留（对照播放前 idle 姿态）。crossFade 期间两 State 短暂混合属预期，混合结束后不得残留。
- 无法稳定保持时安全停止：若 FINISHED 后姿态自动复位、pause 钉帧抖动或 time 回绕，立即 `stop()` 全部动画、切回 idle Loop，日志记录失败形态（复位/抖动/回绕）与时刻，单项判不通过/无法确认；不改 GLB 补帧、不靠 Loop 硬凑、不影响 sprint 项继续。

## 4. 如何避免影响 B1/B2a

- 独立场景物理隔离：不加载 Level1RingIsland、不挂正式控制器，B1/B2a 代码零接触、零回流；验证结论只写报告。
- 播放前后各采一次 idle 姿态对照（呼吸周期、骨骼无残留），仅隔离场景内自检。

## 5. Root Motion 验证方法

静态层已关闭（§1.1：Root TRS 全恒定、全部 translation 恒定）。E3 层只做复核：原地播放全程记录羊世界坐标（探针日志每秒一条 position），位移应为 0（物理根不动）；画面确认脚底不漂移。任一出现位移即停，报告异常，不靠改标定掩盖。

## 6. 证据收集

- 画面：近景固定机位连续录屏覆盖全序列（sprint Loop≥5 圈、互切、charge 单次+保持+切回），逐段标注时间戳；判定区分明确通过/部分通过/无法确认/不通过，日志不替代画面。
- Console：完整日志保存（`[B2B-PROBE]` 段序列、State 识别、error/warning 全量；既有 3 条 importer Warning 单列）。
- 轨道分析：本方案 §1 为静态证据；E3 后补「静态预测 vs 实际画面」对照表（如 bound 相位、charge 压缩方向、符号翻转插值）。

## 7. E2 / E3 划分

- E2（Node/静态）：本轮轨道解析可固化为脚本断言（Root 恒定、sprint 首尾闭合、charge 首尾差值、通道数/时长）——只证明数据形态，不证明播放姿态。
- E3（Creator 3.8.6 + Bullet 隔离包）：实际播放、循环、切换、末帧保持、坐标零位移、Console。微信真机 E4 不在本阶段。

## 8. 失败与回退

- State 缺失/play 异常/姿态扭曲/腿翻转绕远路：单项记录失败，另一 Clip 继续；不改 GLB/Prefab 修复（资源修复须单独报批）。
- 探针影响 B1 表现：隔离包整体作废，冻结基线不受影响。
- 结论为「不值得接入」同样是合格交付：隔离验证的价值包括提前否决。

## 9. 验收矩阵（隔离验证层，非玩法验收）

| 项目 | 触发 | 画面标准 | 证据 | 失败处置 |
|---|---|---|---|---|
| sprint Loop | 探针自动 | ≥5 圈无突跳/漂移/穿地 | 近景录屏+坐标日志 | 记录，不接入 |
| sprint 步态可读 | 同上 | bound 结构/腿自然/接缝/插值/身腿协调（**不验真实移动滑步**） | 录屏逐段判定 | 记录，待资源裁决 |
| idle↔sprint 互切 | 探针自动 | 跳变可接受、回 idle 无残留 | 录屏+日志时刻 | 记录 crossFade 候选（另行报批） |
| charge 单次 | 探针自动 | 压缩蓄势单调可读、有性格 | 近景录屏 | 记录，不接入 |
| charge 末帧保持/切回 | 探针自动 | 保持稳定、切回跳变已量化 | 录屏+日志 | 记录保持/释放资源缺口 |
| Root Motion 复核 | 全程 | 世界坐标零位移、脚底不漂 | 坐标日志+画面 | 立即停，报告异常 |
| Console | 全程 | 无新增 error | 完整日志 | 记录原文 |

## 10. 是否值得继续（体验价值判断）

- 对照 11 号：冲撞是招牌动作（§3），预备姿态让玩家读懂意图（§3.1），性格靠动作表达（§7.2），但动画不得抢操作权（§7.3）。Charge 的静态形态（低头压身耳后摆）恰是「犟」的预备姿态候选，Sprint 的 bound 步态与羊的蹦跳生命感同源——两者都可能让玩家更喜欢操作这只羊，前提是玩法状态先成立。
- 判断：**值得做隔离验证（成本低、信息量大、零风险污染冻结基线）；不值得现在接入**。Sprint 接入须等爆发/高速成为独立玩法状态并解决速率随速防滑步；Charge 接入须等蓄力触发/释放/取消规则裁决，且现有 Clip 缺保持与释放段，大概率需补资源。先验证「播出来是什么样」，再谈玩法，是避免为动画造玩法的正确顺序。
- 本轮体验改善如实标注：无直接玩家体验改善，属工程证据整理；价值在于为后续玩法裁决提供真实画面依据，避免凭想象冻结规则。

## 11. 下一步（等审查与授权）

ChatGPT 审查本方案 → 若批准，单独授权制作独立场景隔离探针包（§3 最小范围）→ 用户 Creator 近景实测 → 报告对照 §9 矩阵逐项判定 → 停，等玩法裁决。不自宣 B2b 通过，不进入接入。

## 12. 本次修订记录（针对 311a8329…）

- 修改内容：①隔离方案固定独立测试场景，取消 GreyboxMain 钩子；②补 Charge 末帧保持 Creator 3.8.6 API 方案（§3.1）；③修正 Sprint 滑步验收边界（§2、§9）。Gemini 辅助反方审查（用户当次批准），意见处置随交付说明。
- 未修改工程文件：本轮仅改本文档；未写探针代码、未建/改场景，未改 GreyboxMain.ts、SheepAnimController.ts、B1/B2a、GLB/Prefab/Meta、YLJ-001。
- Sprint 本轮不能验证真实移动滑步；Charge 末帧保持为待 E3 实测项，文档未保证引擎行为。
