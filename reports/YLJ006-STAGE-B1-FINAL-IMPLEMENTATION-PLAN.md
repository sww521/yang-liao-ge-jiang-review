# YLJ-006 阶段 B1 最终实施方案（只交方案，未获编码授权）

状态：阶段 B 方案已通过（Commit `5d76817eee664332a7b971e2b7de5b2d52ac0209`），动画播放预验证 V3 已取得有效 E3 证据。本文件是 B1 正式实施前的最终方案审查准备，**只提交方案，不修改任何工程代码、场景、Prefab、GLB、Meta 或物理参数，不提前编码**。完成后等待 ChatGPT 审查；没有新的明确编码授权，不得开工。执行者不自宣通过。

## 0. 依据声明（实际读取）

- 仓库根 `AGENTS.md`（2486 字节）：11 号为长期必读研究文件、不是冻结/授权/验收结论；每次设计自问“有没有让游戏更好玩、有没有让玩家更喜欢操作这只羊”。
- 11 号《爆款机制与玩家喜爱因素深度研究补充纲领》`reports/design-bible-v1.1/11_爆款机制与玩家喜爱因素深度研究补充纲领.md`（53991 字节，归档 Commit `97d0028d`），重点对照 §3.1 动作手感链路（输入响应不得因动画锁迟滞、恢复不拖长）、§7.2 动作人格、§7.3 动画不能抢走操作权、§10.A 主角与动作审查清单。11 号只作研究对照，不把建议转为冻结参数。
- 已通过的阶段 B 实施方案（Commit `5d76817e…`，文件 `reports/YLJ006-STAGE-B-IMPLEMENTATION-PLAN.md`，18262 字节）全文。
- 动画播放预验证 V3 最终结果：E3 报告 `reports/YLJ006-STAGE-B-ANIM-PRECHECK-V3-E3-REPORT.md` 与完整日志 `reports/YLJ006-STAGE-B-ANIM-PRECHECK-V3-LOG-2026-12-16.txt`（194381 字节）。**采用已通过的 V3 日志证据，不重复动画 State 识别和预验证。**
- 当前镜像工程 `reports/level1-greybox/assets/scripts/GreyboxMain.ts` 状态机与程序化表现段（只读核对，未修改）。

基线区分（见 §14.4）：阶段 A 工程代码/测试包基线 `b6038a671795844e23e3a78ee618b7bd655b2716`；后续验收证据 Commit `4419d1049d4bdd14a03737cbf956e40f956d9e68`；实际回滚 ZIP 为 `reports/yang-liao-ge-jiang-level1-greybox.zip`（197496 字节，SHA256 `5616c63ac7453fca99be70e2cb90efaa430dc8d936923f0780a923b0d1987c4c`）。三者不得混为一个概念，方案 Commit 更不是工程代码基线。

本次未调用其他 AI。

## 1. 预验证已确认的事实（不再重复验证）

V3 E3（用户 Creator 3.8.6 编辑器预览，2026-12-16 19:18，Level1RingIsland，未按方向键）：

- SkeletalAnimation 挂在 Prefab 实例根节点 `fluffy-sheep-runtime` 自身：`found=true foundAt=root-self`，enabled=true，playOnLoad=false。B1 控制器查找顺序据此定为先根节点自身、再子节点回退。
- 六个 State 裸名全部运行时识别成功：idle 2.0s、charge 1.0s、sprint 1.0s、landing 约 0.767s、respawn_sheepish 1.5s、intro 1.5s；defaultClip=idle。名称不凭 `.animation` 后缀推断，此项已实测关闭。
- idle Loop 播放 5 秒后 `IDLE-CHECK isPlaying=true time≈4.999`；landing 单次播放后 `LANDING-DONE returned=idle`，`RESULT idlePlaying=true landingPlaying=false`，无 LANDING-TIMEOUT 误报、无新增 Console error。
- 站立物理静止：grounded=true、euler 全 `(0.0,0.0,0.0)`、位置不漂移。

仍未验证（B1 要验的）：idle/landing 与真实移动、跳跃、落地状态联动；移动中 idle+bob 是否重复摆动；landing 被起跳打断；总开关回退；物理回归。idle 呼吸与 landing 挤压的视觉幅度最终判定结合录屏，不以日志冒充视觉结论。

## 2. B1 范围（严格执行，不扩大）

只实施两件事：

1. idle 骨骼待机动画（待机与移动时）。
2. landing 骨骼落地动画（真实落地时单次播放）。

charge、sprint、respawn_sheepish、intro 暂不播放、不映射、不触发；对应玩法事件尚不存在，不为播动画造事件。不得增加 walk/trot 资源，不得自行制作或引入步态动画；普通移动继续用现有程序化 bob 作为**临时移动反馈**，不得称为完整步态动画。

不得修改：玩法、物理参数（胶囊 r=0.35/cylH=0.6、mass=5、angularFactor=(0,0,0) 等）、移动/跳跃/grounded 判定、碰撞结构、关卡布局与平台结构、相机跟随逻辑与偏移、阶段 A 已验收内容、YLJ-001、C11/C12 冻结内容。

产品目标（对照 11 号 §7 与用户原话“不跳不跑像个死物”）：让羊待机时活着、落地时身体有回应，玩家更喜欢操作这只羊；同时动画永不抢操作权（§7.3）——输入即时生效，动画只跟随状态。只增加动画数量不算进步，本方案的体验改善点就是这两处。

## 3. 现有程序化表现实况（只读核对，实施时以此为准）

GreyboxMain 当前状态机：`idle / move / jump-up / fall`，状态切换处已有 LAND 记录点（由空中转入地面状态时 `landSquash=1` 并打 LAND 日志）。程序化表现全部作用于 `sheep-visual` 节点：

- bob：move 时 `|sin(stateTime*10)|*0.08` 上下起伏；idle 时 `sin(stateTime*2.2)*0.02` 呼吸式起伏；空中为 0。
- jump stretch：jump-up 时 visual Y 缩放 1.12，fall 时 0.96。
- landing squash：`squash=1-landSquash*0.25`，visual Y 压扁、X 按 `1/sqrt(squash)`（上限 1.25）变宽，随 landSquash 衰减恢复。
- 朝向：visual 独占 yaw；模型实例 scale=1、y=-0.65、yaw=180 标定不变。

B1 的职责划分据此逐项落位（§4、§5），不凭印象改数值；bob/stretch/squash 的既有数值不在 B1 调参范围内，如实测证明必须调整视觉幅度，只调视觉、单独记录，不动物理根。

## 4. idle 骨骼动画：待机与移动时如何工作，避免与 bob 重复

- 待机（state=idle）：idle 骨骼动画 Loop 循环播放（时长 2.0s，已实测），负责呼吸、耳尾微动等生命感主体。此时**关闭程序化 idle bob**（现有 `sin(stateTime*2.2)*0.02` 一侧），避免骨骼呼吸与程序化起伏同频叠加、双重摆动。关闭方式：在 bob 计算处按动画总开关与控制器可用状态门控，动画开且 idle 正常播放时 idle bob 取 0；动画关或 idle 失败回退时恢复原值（见 §8、§9）。
- 移动（state=move）：按已裁决策略，**idle 骨骼动画继续播放不中断**，程序化 bob 只负责移动整体起伏（保留现有 move bob 数值）。bob 是整体上下位移、idle 是骨骼内部微动，两者职责不同；验收时专门观察是否出现重复摆动/脚底滑动感（§11 第 3 项）。如出现冲突，只调整视觉表现（如 bob 幅度候选），不得修改物理根节点，调整须记录并经审查，不擅自冻结新数值。
- 空中（jump-up/fall）：idle 骨骼动画继续作为底层播放，jump stretch 程序化拉伸保留；B1 无跳跃骨骼动画，不新增。landing 打断后回到这一组合（§6）。
- idle 只在以下情况被替换：landing 播放期间（播完或被打断后立即恢复 idle Loop）。不做 crossFade 预设：先直接 play 切换，实测如出现明显跳变，再把 crossFade 时长作为候选参数单独报批，不预先冻结。

## 5. landing 骨骼动画：接管落地反馈，避免与 squash 重复

- 触发点：复用现有状态机 LAND 记录点——由 jump-up/fall 转入地面状态（idle 或 move）且 grounded 的那一帧，GreyboxMain 向控制器发一次只读 landed 通知。触发条件不新增物理判定、不改 grounded 逻辑；动画事件层单次保护见 §14.3，一次空中过程最多触发一次。
- 播放：landing 单次播放（WrapMode Normal，时长约 0.767s，已实测），播完自动回到 idle Loop。完成判定在控制器 update 内轮询 AnimationState（isPlaying/time 与 duration），**不使用 setTimeout**（吸取预验证定时器误报教训，杜绝孤儿定时器）；如需超时保护，用控制器内累计计时且在正常完成时清零，不产生误报日志。
- 接管与防重复：动画开且 landing 可用时，**程序化 landing squash 关闭**（应用处 squash 因子取 1，visual 缩放只剩 stretch 分量），由骨骼 landing 独占落地身体反馈，防双重挤压。landSquash 的既有计时逻辑不删，只在应用处门控，保证总开关关闭/回退时原样恢复。
- landing 播放期间移动：移动输入立即生效、不锁操作（已裁决）；玩家继续移动时 landing 正常播完回 idle。期间 move bob 暂停（取 0），避免整体起伏与骨骼挤压叠加；播完恢复 bob。朝向继续由 visual yaw 跟随移动方向，动画不写朝向。

## 6. landing 被再次起跳打断

- 玩家在 landing 播放期间再次起跳（state 转入 jump-up）：landing **立即让位**，同帧停止 landing、恢复 idle Loop 底层播放，jump stretch 正常接管空中表现。不等待 landing 播完、不延迟起跳、不吞输入——起跳仍由现有物理逻辑即时执行，动画只是跟随。
- 打断后不补播、不排队；下一次真实落地重新触发一次 landing。
- 日志记录打断事件（`[STAGE-B1] LANDING-INTERRUPTED by=jump` 候选格式），验收第 2/4 项据此核对。
- 同理，landing 期间任何状态异常（如模型被摘除、控制器禁用）直接走回退（§9），不卡在 landing 末帧。

## 7. 动画控制器架构：只读状态，绝不写物理

新增独立组件 `SheepAnimController`，设计约束逐条可审查：

- 挂载：模型加载成功后，由 GreyboxMain 在运行时 `addComponent` 挂到 Prefab 实例节点 `fluffy-sheep-runtime`（SkeletalAnimation 所在根节点，已实测），不改 Prefab 内部、不改场景文件。模型加载失败走既有盒体回退，控制器不创建。
- 查找：先 `getComponent(SkeletalAnimation)` 查根节点自身，未找到再 `getComponentInChildren` 回退（与 V3 探针一致）；记录 foundAt、enabled、Clip 名称到日志。
- 只读接口：GreyboxMain 向控制器提供只读状态快照（state、grounded、stateTime）与 landed 通知；控制器据此决定播 idle 还是 landing。状态判定仍只在 GreyboxMain，控制器不复制、不改判定。
- **绝不写入**：控制器代码中不得出现对物理根节点（Sheep）transform、RigidBody（速度/力/质量/angularFactor）、Collider、相机节点的任何写入；不得修改模型实例的 scale/y/yaw 标定；不得修改 sheep-visual 的 bob/stretch/squash/朝向（那仍归 GreyboxMain 程序化表现）。代码审查逐行核对此清单，出现任一写入即不通过。
- Root motion：见 §14.2，位移唯一来源是物理根，动画根运动禁用或忽略且须实测验证，不叠加位移。
- 异常隔离：控制器初始化与每次 play 调用包 try/catch；异常只禁用动画并告警，绝不向 GreyboxMain update 抛错、绝不阻断移动/跳跃。
- 日志：统一 `[STAGE-B1]` 前缀，记录初始化结果、idle/landing 播放与完成、打断、回退等级、总开关状态；日志只作判定证据，不冒充视觉结论。

## 8. 动画总开关：关闭后完整恢复阶段 A

- 总开关默认开启。关闭后按 §15/§16 强制快照规则：同一帧内停止 SkeletalAnimation、写回全部骨骼快照恢复阶段 A 静态姿态（不得以 idle 第0帧代替）、再恢复程序化 idle bob 与 landing squash 原数值；move bob 与 jump stretch 不变。快照无效时不得宣称完整恢复，须按二级回退告警。
- 开关只影响视觉表现，**不能影响物理和玩法**：移动、跳跃、grounded、碰撞、相机在开关两种状态下逐项一致，验收第 6 项专门核对。
- 切换方式（测试期）：B1 测试包内提供运行时键盘切换（候选键位 V，日志记录每次切换），仅作 A/B 对照与回退验收的测试手段，不定义为正式玩法按键；正式整合前移除或另行裁决。用户不需改代码即可切换。不采用双包对照，避免版本混淆。
- 再次开启：仅当有效快照存在时恢复 idle Loop、关闭程序化 idle bob 与 squash；无有效快照禁止启动骨骼动画，保持阶段 A 静态+程序化。切换不重置物理状态、不重载模型。

## 9. 三级回退机制

| 级别 | 触发 | 处置 | 玩家感知 |
|---|---|---|---|
| 一级：单 Clip 失败 | idle 或 landing 的 State 缺失/play 异常 | 只禁用该 Clip 并告警。idle 失败：停骨骼、写回快照、恢复程序化 idle bob。landing 失败/异常：按 §16 顺序停异常、清程序化 squash 状态、写回快照或切回已验证 idle、再恢复程序化 squash；另一可用 Clip 继续。严禁残留 landing 中间帧与 squash 叠加 | 移动/跳跃不受影响，表现降级一档 |
| 二级：控制器异常 | 快照采集失败、初始化失败、SkeletalAnimation 未找到、播放反复异常 | 同一帧内禁用/摘除控制器并禁用 SkeletalAnimation；有有效快照则写回全部骨骼，无快照则禁止骨骼动画启动；恢复阶段 A 静态模型+程序化反馈（含 idle bob、squash） | 与阶段 A 一致 |
| 三级：模型加载失败 | resources.load 失败（既有 A4 路径） | 既有盒体回退，控制器不创建，物理照常 | 盒体羊，可移动跳跃 |

每级有明确日志（`[STAGE-B1] FALLBACK level=1/2/3 reason=...` 候选格式）。回退不重试风暴：同一 Clip 失败后本次运行内不再反复尝试播放。整包回滚：B1 包与阶段 A 基线 ZIP 并存，验收失败直接回用基线包，不在失败包上叠补丁。

## 10. 文件清单、风险清单与回归清单

### 10.1 实施文件清单（授权后才动，本次不动）

| 文件 | 动作 | 必要性 |
|---|---|---|
| `assets/scripts/SheepAnimController.ts` | 新增 | 动画控制与物理解耦，失败可整组摘除回阶段 A |
| `assets/scripts/SheepAnimController.ts.meta` | 新增（imported=false） | 强制 Creator 导入编译注册，防 Missing class |
| `assets/scripts/GreyboxMain.ts` | 最小改 | 挂载成功后创建控制器；只读状态快照+landed 通知；idle bob/landing squash/move bob(landing 期间) 应用处门控；总开关与测试切换键；其余逐字不动，Diff 逐行审查 |
| `evidence/STAGE-B1-*.md` | 新增 | 零基础实测指南、预期画面/日志、失败判定 |
| `SHA256SUMS.txt` / `README.md` | 更新 | 包一致性与状态说明 |
| 场景 / Prefab / GLB / Meta / 物理参数 / 相机 | **不改** | 保护阶段 A 验收成果；实测证明必须改则停下单独报批 |

实施顺序（授权后）：① 写控制器与 GreyboxMain 最小改动，静态自查只读清单；② 打独立测试包（带顶层文件夹 ZIP），全新解压 SHA256SUMS 全 OK，与基线 Diff 只含清单文件；③ 文本与 ZIP 两段都落地、取回核对字节/SHA 后只给最终 HEAD 转交审查；④ 审查通过后用户 Creator 实测七项；⑤ 报告+日志+录屏推仓等独立验收。预验证包与 B1 包分开，不合并宣称。

### 10.2 风险清单

- Root motion 位移叠加→双倍移动/穿墙：禁用/忽略根运动，贴墙与台阶回归核对。
- idle+bob 重复摆动、脚底滑动感：idle bob 关闭、move bob 只做整体起伏，验收第 1/3 项目测+录屏判定，冲突只调视觉。
- landing 与 squash 双重挤压：squash 应用处门控关闭，总开关可对照；landing 异常恢复须先清 squash 状态量、恢复快照/idle 后才重新启用 squash（§16），防中间帧残留叠加。
- 快照缺失/采集失败：强制前置条件，失败即禁用 SkeletalAnimation、退回阶段 A 静态+程序化，禁止无快照启动骨骼动画（§16）。
- 回退跨帧闪烁：总开关/一级/二级回退的停播、姿态恢复、程序化恢复须同一帧完成。
- grounded 边缘反复触发 landing：§14.3 动画事件层单次保护（武装/消耗），不改物理判定、不擅自加冷却数值。
- landing 期间 bob 叠加：期间 bob 暂停（§5）。
- 状态切换跳变（idle↔landing 无过渡）：先直接切换实测，跳变明显再报批 crossFade 候选参数。
- 脚底悬空/穿地：标定不变，idle/landing 逐个查脚底，异常停下不靠改标定掩盖。
- 输入迟滞感（11 号 §7.3）：动画不锁操作、起跳即时打断，验收第 4 项专门核对。
- 性能：微信真机帧率未验证（E4），B1 只做 Creator E3，结论不外推。

### 10.3 回归测试清单（阶段 A 项，B1 验收时复测）

移动四向、跳跃/落地、Step1/Step2/Platform 顶面站立、贴 Platform 四面一圈（穿墙/卡住/翻滚/异常弹起/相机丢失）、euler 全零、相机跟随、模型挂载日志、盒体回退（A4 路径不回归破坏）、Console 无新增 error。

## 11. B1 七项 E3 验收标准（Creator 3.8.6 实测）

Creator 3.8.6 实测为 E3，自动化/Node 只作 E2 逻辑证据，不能代替。任一失败即停、报告、等裁决，不扩大修改。

| # | 验收项 | 操作与通过标准 | 失败条件 |
|---|---|---|---|
| 1 | idle 生命感 | 站立 10 秒：呼吸/耳尾微动可见、不僵硬，脚底不滑不穿地不悬空，无程序化呼吸叠加的双重起伏 | 僵硬无变化/抖动/脚底滑动穿地/双重摆动 |
| 2 | landing 单次播放及结束返回 | 跳跃落地：只播一次、结束自动回 idle、不重复触发；播放期间移动输入立即生效；再次起跳立即让位；站立/移动时播完回 idle；无 squash 双重挤压 | 连播/卡末帧/无反馈/锁操作/起跳不让位/双重挤压 |
| 3 | 四方向移动与朝向 | WASD 四向移动：状态正确提供给控制器（日志可核对）、朝向正确、idle 继续播放+bob 临时反馈无重复摆动、响应无迟滞；不宣称步态动画 | 朝向反转/状态错报/动画锁移动/贴墙穿透/明显重复摆动 |
| 4 | 跳跃期间输入响应 | 空中按方向键：即时响应，动画不延迟不锁操作，落地后操作不被吞 | 输入迟滞/空中失控感/落地后操作被吞 |
| 5 | 物理回归 | §10.3 清单逐项复测通过，euler 全零 | 任一阶段 A 项退化 |
| 6 | 动画关闭后阶段 A 完整回退 | 总开关默认开；关后同帧停播+快照写回静态姿态+程序化反馈（含 idle bob、squash）完整恢复，与阶段 A 静态对照无扭曲/挤压残留；移动/跳跃/相机正常；有有效快照才可再开恢复 B1；开关不影响物理玩法。另验快照采集失败时骨骼动画不启动、自动退回静态+程序化 | 回退残缺/姿态残留/无快照仍播骨骼/无法移动/红字/开关影响物理 |
| 7 | Console 无新增错误 | 无新增 error，`[STAGE-B1]` 日志齐全可判定，完整日志回传 | 新增红字或日志缺失无法判定 |

证据要求：连续录屏（覆盖七项操作）+ 完整 Console 日志 + 逐项判定记录；视觉幅度（生命感、landing 是否清楚）结合录屏判定，不以日志冒充。

停止条件：须改物理根/胶囊/场景布局、须改 Prefab/GLB/Meta 内部、动画与物理位移叠加无法消除、阶段 A 回归退化、控制器被迫写物理才能实现。出现即停、报告、等裁决。

## 12. 与已通过阶段 B 方案（5d76817e）的差异说明

本方案不改变阶段 B 方案的范围、裁决与验收口径，差异只在“预验证已完成”带来的收敛：

1. 预验证门槛 P1–P5 已由 V3 E3 关闭：State 裸名、时长、root-self 挂载、idle 循环、landing 单次返回均已实测，本方案直接采用，不再设预验证步骤、不重复识别。
2. 控制器查找顺序由“候选”定为实测结论：先根节点自身、再子节点回退；挂载点定为 Prefab 实例根节点运行时 addComponent。
3. 程序化表现职责从原则落到现有代码实况：idle bob（0.02/2.2）、move bob（0.08/10）、stretch（1.12/0.96）、squash（0.25）逐项给出门控方式；新增明确一条：landing 播放期间 move bob 暂停。
4. landing 完成判定明确不用 setTimeout，改控制器 update 轮询，源于预验证定时器误报的实测教训。
5. 总开关切换方式明确为测试期运行时键盘切换（候选键 V），使用户无需改代码即可做回退验收；正式按键不预设。
6. 文件清单、实施顺序、七项验收的操作与证据要求细化到可直接执行；范围、回退三级、停止条件与原方案一致，未扩大。

未定/待裁决（不阻塞本方案审查）：普通移动临时 idle+bob 的可接受期限与 walk/trot 资源方案是否另行提出；crossFade 是否需要（实测后定）；生命感视觉判定标准结合录屏由审查方确认；B2 启动条件等玩法事件存在后另行授权。

## 13. 交付十问（简答）

目标让羊活起来不抢操作；B1 只做 idle+landing；预验证已关闭 State 风险；改动限新增控制器+GreyboxMain 最小门控；物理唯一位移源、控制器只读状态绝不写物理；程序化与骨骼职责逐项分开、重复表现关闭；landing 不锁操作、起跳即让位；总开关默认开、关后完整回阶段 A；三级回退且不阻断移动；七项 E3 独立验收、失败即停；11 号对照且不冻结参数。

变更清单：仅新增本方案文件 `reports/YLJ006-STAGE-B1-FINAL-IMPLEMENTATION-PLAN.md`，未改任何代码/场景/Prefab/GLB/Meta/物理参数，未调用其他 AI。本次没有 B1 编码授权，提交后等待 ChatGPT 审查。


## 14. ChatGPT 审查四项修订（本次只改方案文档）

### 14.1 静态姿态恢复（不假定 stop 自动复位）

问题：Creator 3.8.6 中 `AnimationState.stop()` / 组件 `stop()` 只停止播放，骨骼可能停在当前帧姿态，**不能假定自动回到默认（bind/初始）姿态**。以下五种情况都必须显式恢复正确默认骨骼姿态：SkeletalAnimation 停止、landing 中途被起跳打断、动画总开关关闭、一级回退（单 Clip 禁用）、二级回退（控制器摘除/禁用）。

实际处理方法（以 §15 强制快照为唯一标准，§16 收口细则优先）：

1. **唯一静态姿态标准**：模型挂载成功后、任何动画播放之前采集全部骨骼 local position/rotation/scale 快照。阶段 A 静态姿态只以该快照为准，**idle 第0帧不得作为等价物、备选或优先路径**。
2. **landing 被起跳打断**：立即切回 idle Loop，不停留在 landing 中间帧，不写快照打断空中表现。
3. **总开关关闭 / 二级回退 / 控制器异常**：同一帧内停止 SkeletalAnimation、写回全部骨骼快照、再恢复程序化表现；只写模型内部骨骼节点，不写物理根/RigidBody/Collider/标定节点/相机。
4. **一级回退**：idle 失败时停骨骼、写回快照、恢复程序化 idle bob；landing 失败/异常按 §16 完整恢复流程，严禁中间帧与 squash 叠加。
5. **快照采集失败**：禁止启动骨骼动画，禁用 SkeletalAnimation，安全退回阶段 A 静态+程序化；不得无快照继续运行。

验证方式（E3，验收第 1/2/6 项内逐项核对）：① 总开关开→关→开各录一段：关后羊姿态与阶段 A 静态截图同角度对照，头/耳/腿/尾无扭曲、无停在挤压帧；② landing 播放中途起跳打断，空中姿态正常、无残留挤压；③ 一级/二级回退用测试手段触发后同样对照静态姿态。日志记录每次恢复路径（`[STAGE-B1] POSE-RESTORE via=snapshot|idle-loop reason=...` 候选格式；不得出现 idle-frame0 路径）。任一情况姿态残留/扭曲即验收失败，停下报告，不靠改标定掩盖。

### 14.2 Root Motion 禁用/忽略与验证标准

现状与方法：当前 GLB（fluffy-sheep-v2）经 Prefab 以 SkeletalAnimation 播放，B1 不改 GLB/Prefab/Meta。Creator 3.8.6 中 SkeletalAnimation 的根运动由组件的根骨骼/动画曲线驱动模型内部节点；B1 明确：① 不启用任何把动画位移写到物理根的通道——控制器代码禁止读取动画位移再写 Sheep 根节点（§7 只读清单）；② 若组件存在 root motion 相关开关/根骨骼设置，实施时只读核查其当前值并记录，默认保持关闭/不绑定到物理根，如需改 Prefab 内部才能关闭则停下单独报批，不擅自改；③ 模型实例节点（fluffy-sheep-runtime）的 local position/scale/rotation 标定在播放全程由既有逻辑独占，动画不得改写，控制器每帧不写、也不纠正（纠正即写入，同样禁止）。

验证标准（全部满足才算 Root Motion 已忽略）：① 站立播 idle 10 秒，物理根 pos 日志静止、视觉根不漂移、脚底不悬空/穿地；② landing 播放全程 pos 只随物理变化，无额外前冲/回退；③ 四方向移动速度与阶段 A 一致（同距离耗时对照），无双倍移动；④ 贴 Platform 四面一圈无穿墙、台阶/Platform 站立不滑移；⑤ euler 全 `(0,0,0)`。任一出现视觉漂移、脚底悬空/穿地或位移叠加，即失败停下，不以改物理参数补偿。

### 14.3 Landing 单次保护（只在动画事件层）

规则：一次空中过程最多触发一次 landing；必须经历真实 jump-up/fall 后才允许触发；Grounded 短暂抖动（贴地弹跳、台阶边缘、贴墙）不能重复播放。只在动画事件层做保护，**不修改既有物理判定、grounded 逻辑与状态机**。

机制（控制器内武装/消耗标志，不加时间冷却数值）：

- 武装：控制器观察到只读状态进入 jump-up 或 fall（真实空中过程开始）时置 `landingArmed=true`。
- 触发：收到 landed 通知且 `landingArmed=true` 时才播放 landing，并立即消耗 `landingArmed=false`；`landingArmed=false` 时的 landed 通知一律忽略并记日志（`[STAGE-B1] LANDING-SKIP reason=not-armed` 候选格式）。
- 重新武装：只能由下一次真实 jump-up/fall 重新置 true；地面状态内 grounded 如何抖动都不武装。
- landing 被起跳打断后，该次空中过程重新武装，下一次真实落地可再触发一次（与 §6 一致）。
- 出生/初始站立不武装，不会误播 landing。

验证（验收第 2 项）：单次跳跃落地只播一次；连续小跳每次各播一次；贴墙/台阶边缘蹭地不连播；日志中每次 PLAY landing 前必有对应空中状态记录，SKIP 有记录可核对。

### 14.4 基线区分（三个概念，不得混用）

| 概念 | 标识 | 含义 |
|---|---|---|
| 阶段 A 工程代码/测试包基线 | Commit `b6038a671795844e23e3a78ee618b7bd655b2716` | B1 实施的唯一代码出发点；与基线 Diff 以此为准 |
| 后续验收证据 Commit | `4419d1049d4bdd14a03737cbf956e40f956d9e68` | A4/A5 贴墙补测报告+日志+录屏的证据落地与阶段 A 正式验收依据；不是代码基线，B1 不从它取代码 |
| 实际回滚 ZIP | `reports/yang-liao-ge-jiang-level1-greybox.zip`，197496 字节，SHA256 `5616c63ac7453fca99be70e2cb90efaa430dc8d936923f0780a923b0d1987c4c` | 验收失败时直接回用的阶段 A 工程包实物；回滚以该 ZIP 字节/SHA 核对为准 |

方案类 Commit（如阶段 B 方案 `5d76817e…`、本方案）只是文档，不是工程基线、不是回滚实物。

本次修订变更清单：仅修改本方案文档 `reports/YLJ006-STAGE-B1-FINAL-IMPLEMENTATION-PLAN.md`（补 §14 四项并同步 §0/§5/§7/§10.2 对应表述），保留原有 B1 范围、三级回退、七项 E3 验收与全部工程保护边界。**本次仍然没有修改任何工程代码**，未改场景/Prefab/GLB/Meta/物理参数，未调用其他 AI。完成后等待 ChatGPT 最终审查，不得自行开始 B1 编码。

## §15 最终修订：强制快照、Root Motion实测、Landing消耗
### 静态姿态强制快照
- 挂载成功后、任何动画播放之前（playOnLoad=false且控制器未play时）遍历模型内部全部骨骼节点，保存local position/rotation/scale快照；不受Prefab默认动画影响，采集后才允许首播idle。
- 总开关关/二级回退/控制器异常：stop后用快照写回全部骨骼节点恢复阶段A静态姿态；只写模型内部骨骼，绝不写物理根/RigidBody/Collider/标定节点/相机。
- landing起跳打断切回idle Loop不停中间帧；单Clip失败对应表现回退（idle失败关骨骼用快照+程序化，landing失败用程序化squash）。
- 不再以idle第0帧等价阶段A静态姿态。
### Root Motion（GLB只读实测，详见轨道报告）
- 层级 FluffySheep>SheepArmature>Root>Body/四腿，Root为骨骼根，SheepArmature/FluffySheep无动画轨道。
- idle/landing的Root translation全程(0,0,0)、rotation恒等、scale(1,1,1)；全部translation轨道恒定（landing仅浮点微差<6e-8m）。
- 结论：无根骨骼位移，不产生视觉相对胶囊漂移；Body scale/rotation为内部挤压。物理根唯一运动来源，E3仍验站立不漂移/脚底贴地。
### Landing消耗补充
- 有效landed被控制器接收即消耗landingArmed，即使Clip缺失/异常/禁用也不再触发；不改物理/Grounded。

## §16 文档收口：快照唯一标准、landing异常恢复、采集失败门槛

本节为最终收口规则，与 §14.1/§15 冲突时以本节为准；本次只改方案文档，未改代码/场景/Prefab/GLB/Meta/物理，未生成 B1 工程包、未开始编码。Gemini 已作第二意见辅助（用户批准），其建议经独立核对后采纳：恢复前清程序化 squash 状态、回退同帧完成、快照失败彻底禁用 SkeletalAnimation；Gemini 意见不作审批依据。

### 16.1 姿态恢复统一
- §15 强制快照为唯一静态姿态标准；删除 idle 第0帧优先/备选规则。
- landing 被起跳打断：切回 idle Loop，不停中间帧。
- 总开关关、一级 idle 失败、二级回退、控制器异常：同帧停播并写回快照（landing 异常见 16.2）。

### 16.2 landing Clip 播放异常完整恢复
顺序强制：① 立即停止异常 landing 播放并禁用该 Clip（本次运行不重试）；② 清除/归零程序化 squash 全部状态量与 visual 残留缩放（只归 GreyboxMain 程序化层，不写物理）；③ 写回有效骨骼快照，或切回经验证可用的 idle 姿态；④ 确认无 landing 中间帧残留后，才恢复程序化 landing squash。严禁残留 landing 中间帧与程序化 squash 叠加。若快照与 idle 均不可用，升级二级回退并告警，不得宣称恢复完成。有效 landed 已消耗 landingArmed 的规则不变，同次空中过程不重触发。

### 16.3 快照采集强制前置
- 采集时机：模型挂载成功后、控制器启用与任何 play 之前；playOnLoad=false，采集完成并校验（骨骼数>0、每节点 TRS 完整）后才允许首播 idle。
- 采集失败/校验失败：不得启动骨骼动画；禁用 SkeletalAnimation 与控制器骨骼路径，退回阶段 A 静态模型+程序化反馈，记 `[STAGE-B1] SNAPSHOT-FAIL fallback=stageA` 候选日志。不得在无有效快照时继续运行或靠 stop/idle 第0帧补救。

### 16.4 同步一致性
§8 总开关、§9 一级/二级回退、§10.2 风险、§11 验收第6项已同步本节：同帧完成、快照唯一标准、异常恢复顺序、采集失败禁用骨骼。验收补充：landing 中间帧强行异常后姿态与静态对照一致且 squash 不叠加；模拟快照失败时骨骼不启动、程序化仍工作、Console 只有告警无新增 error。
