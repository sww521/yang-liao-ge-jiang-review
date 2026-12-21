# 报告134 C′集成前置收口规格（YLJ-CPRIME-INTEGRATION-PREFLIGHT-001）

- 基线 HEAD：`fc371d18a5572705dad62212d3498677bab97559`
- 性质：规格收口（E0 文档）。未改代码、未启动 Creator、未新增测试、未触正式工程 `D:\桌面文件\yang-liao-ge-jiang-v2`（隔离纪律下未进入读取，正式输入链结构以 PREP 实证 + 详细设计为准，接入时须在授权下核对正式工程现状）。
- 结论：C′ 具备进入「隔离接入验证设计」的规格条件；**不等于正式工程集成批准**，集成须 ChatGPT 复审 + 用户另行明确授权。
- 修订记录（YLJ-CPRIME-INTEGRATION-PREFLIGHT-REVISE-001，基线 `e39604644b3df094061291b472d445e59c86c9b3`）：修正 §3.1 调用时序（与 PREP 实际编排对齐）、§2 后台计时改 OPEN、新增 §1.4 身份命名/版本生命周期（PROPOSED）、§4 E3 范围按架构/场景拆分。历史判定不变，UUID 跨运行 FAIL 保留。隔离接入验证设计见报告135。
- 最终定点修订（YLJ-CPRIME-INTEGRATION-PREFLIGHT-REVISE-002，基线 `87a57f9b6f386cf95c53458d6d5c02be270e4b6f`）：修正 Burst 接地门控实际两步延迟（§3.1）、补场景卸载/旧映射失效/registryVersion 生命周期（§1.5，PROPOSED）；只改报告134/135与 CURRENT-STATUS，未改源码、未启动 Creator、未新增测试、未触正式工程（含只读），历史判定与 UUID FAIL 保留。
- 最终定点修订（YLJ-CPRIME-INTEGRATION-PREFLIGHT-REVISE-003，基线 `315223472046363eaa9ddd5352b50cbbd606dc48`）：补真实物理接触回调的场景代次身份传递、旧回调拒绝、注册表重建与支撑状态隔离闭环（§1.6–§1.9）；只改报告134/135与 CURRENT-STATUS，未改源码、未启动 Creator、未新增测试、未触正式工程，历史判定与 UUID FAIL 保留。本节新增机制均为**设计要求/PROPOSED**，不代表当前源码已实现。
- 定点修订（YLJ-CPRIME-INTEGRATION-PREFLIGHT-REVISE-004，基线 `913354e56909de78754fe4e8aeb8eebf443387ec`）：两层映射查询统一纳入代次身份校验（§1.10）——回调源头 `registered` 与接收端 `colliderMap` 均须在身份验证通过后才可查询，平台速度读取/platformId 归属/状态变更同受约束；只改报告134/135与 CURRENT-STATUS，未改源码、未启动 Creator、未新增测试、未触正式工程，历史判定与 UUID FAIL 保留。

## 1 身份契约收口

### 1.1 历史事实（不改判）
报告133：UUID 跨运行稳定性 **FAIL**（collider.uuid 重启后变化，uuidStable=false）；持久化独立读回 PASS。FAIL 保留，不覆盖。

### 1.2 新旧对照
| 项 | 旧口径（报告133 实测对象） | 收口后契约 |
|---|---|---|
| 逻辑身份 | 曾以 collider.uuid 充当跨运行身份 → FAIL | `sceneId + sceneVersion + platformId` 组合身份（SupportContactAdapter.ts:3,15 已实现） |
| collider.uuid | 持久身份（错误） | 仅当前运行碰撞体引用（colliderId/idSource，:13,19），严禁序列化落盘作跨运行身份 |
| 重启/场景加载 | 期望 uuid 不变 | 从当前 Collider 重新建映射：注册表按 platformId 声明 colliders，运行时以当次 collider.uuid/node.uuid 填 colliderId（:60-76 校验重复/多平台映射） |
| contactId | — | run 内单调分配、永不复用（:111），不跨运行 |
| 多平台歧义 | — | ≥2 不同 platformId → ambiguous-support，supportValid=false、supportVel=(0,0)（:164-165），禁止就近猜测兜底 |

### 1.3 验收要点（接入验证时）
- 注册表 platformId 唯一、colliderId 不得映射多平台（构造期抛错，:69-75）；
- 场景重载后映射重建，旧 colliderId 全部失效、无残留（映射表随场景销毁清理，防膨胀）；
- idSource 仅 `collider.uuid|node.uuid`，node.name 禁作最终身份（:4,73-74）；
- UUID 变化不再误判平台身份：同一 platformId 在重启前后逻辑等同。

### 1.4 命名与版本生命周期（PROPOSED，未批准不得实施）
- `sceneId`：场景逻辑名，kebab-case、关卡内唯一（如 `level1-ring-island`，PREP 实证值 `cprime-prep-scene`）；场景改名须走变更记录，不得静默改。
- `sceneVersion`：字符串版本（如 `v1`，PREP 实证）；平台布局/注册表增删平台或改 platformId 时递增；仅文案/美术不递增。旧版本注册表与新场景混用须构造期报错，禁止自动迁移猜测。
- `platformId`：场景内平台逻辑名（如 `platform-main`），同一 sceneId+sceneVersion 内唯一；是支撑平台身份，**不是**渠道/设备标识。平台删除后 id 不得复用给另一平台（防旧存档/日志误认）。
- 生命周期：注册表随场景加载构建、随场景销毁整体失效；colliderId 映射只活在当次运行，场景重载从当前 Collider 重建，旧映射查询须返回未注册而非残留命中。
- 以上为 PROPOSED，须 ChatGPT 复审 + 用户批准后才冻结；批准前隔离验证只验机制（唯一性/重建/失效/歧义拒绝），不验命名本身。

### 1.5 场景卸载、旧映射失效与 registryVersion 生命周期（PROPOSED，未批准不得冻结）
- 现状证据（源码核实，REVISE-003 纠正旧述）：`SupportContactAdapter` 注册表含 `registryVersion`，但接触事件的 sceneId/sceneVersion/registryVersion 为**可选字段**（SupportContactAdapter.ts:91-93），仅在 `!== undefined` 时才比对（:102-104），且 `colliderMap` 查询在身份检查**之前**（:95）；回调源 `CocosBulletCPrimeAdapter.onContact`（:93-112）更在身份校验之前先查第一层映射 `this.registered.get(other.uuid)`（:97）、读平台刚体速度（:106 `reg.rb.getLinearVelocity`），再调用 `support.contactEvent`（:108）且**根本不传**三字段，只传 colliderId/idSource/physicsStep/normal/contactPoint/platformVel；即两层映射查询（源头 `registered`、接收端 `colliderMap`）当前都不受代次身份约束，统一规则见 §1.10；`record` 还以当前 registry 身份盖章（:85-89）。因此现有可选身份检查**不是**完整的旧回调隔离能力：旧回调迟到且 colliderId 复用时可被新注册表误认。缺口闭环设计见 §1.6–§1.9，均为待实施设计要求。
- 用途：`registryVersion` 标识「某次场景加载所建注册表实例的版本」，与 sceneId+sceneVersion（逻辑场景身份）分工——前者区分同场景多次加载/重载的注册表代次，后者区分场景内容版本；旧代次回调不得污染新代次支撑判定。
- 生成规则（PROPOSED）：每次场景加载构建注册表时生成新值（单调递增序号或加载实例唯一串，二选一待批准时定版）；同一加载周期内不变；禁止跨加载复用旧值，禁止以 collider.uuid 充当 registryVersion。
- 重载更新（PROPOSED）：场景重载→新 registryVersion + 从当前 Collider 重建 colliderId 映射；逻辑身份 sceneId+sceneVersion+platformId 不变（sceneVersion 仅内容变更时递增，§1.4），registryVersion 每次重载必变。
- 卸载顺序：见 §1.7 十一步（PROPOSED，顺序不可交换）。禁止新旧注册表并存期间共享映射表。
- 迟到/旧回调拒绝：事件携带旧 registryVersion（或旧 sceneId/sceneVersion）必须拒绝并记录拒绝原因，不喂适配器、不产生/不清除支撑；同 colliderId 字符串在新场景复用时，只认新注册表映射，旧 platformId 归属不得继承。
- 以上命名与版本规则继续 PROPOSED，须 ChatGPT 复审 + 用户批准后冻结；批准前隔离验证只验拒绝/失效机制（报告135 §2 负例），不验命名与生成格式本身。

### 1.6 回调源头捕获代次身份（设计要求，未实施）
回答「一条物理接触回调属于哪一次场景加载」：只能由回调产生时所属的加载实例回答，不能由接收端事后推断。
- 场景加载时：①创建本次场景加载实例；②为其确定独立 registryVersion（生成格式 PROPOSED，§1.5）；③创建 Adapter 与注册表；④将本次 sceneId+sceneVersion+registryVersion **固定在回调源闭包/等效上下文**中；⑤本次加载周期内回调始终使用这一组身份。
- 物理接触发生时数据流：按 §1.10 唯一顺序——active 检查 → 读闭包捕获身份并验证三字段完整匹配 → 通过后才查源头 `registered` → 找到合法注册项后才读平台刚体速度 → 组装事件（原始三字段 + colliderId + 物理步号 + 法线/接触点/平台速度）→ 接收端再验身份（§1.8）→ 通过后才查 colliderMap → collider 已注册才允许改变接触状态。
- 未来事件三字段为**必填**：缺任一字段必须拒绝并记录原因（identity-missing），不得静默按当前场景身份补齐。
- 严禁：旧回调进入新 Adapter 后才读新注册表身份盖章；只凭 colliderId 或 collider.uuid 判断所属场景；身份缺失自动补当前 registryVersion；把旧回调重新包装成新场景回调；日志以当前注册表身份冒充回调源身份（现状 record 盖章问题须在实施时改为记录事件原始身份）。

### 1.7 场景卸载顺序与旧 Adapter 失效（PROPOSED 设计契约，未实施）
1. 标记旧加载实例 unloading；2. 旧 Adapter 立即进 inactive，禁止新接触事件改变状态；3. 解绑旧物理回调监听；4. 清理旧 Adapter 对 Driver 的引用；5. 清理旧 `registered` 映射；6. 清理旧 active/allContacts（及 colliderMap、record 缓存）；7. 释放旧加载实例；8. 创建新加载实例；9. 生成新 registryVersion；10. 建立新注册表（按新场景 Collider 重建两层映射）；11. 绑定捕获新代次身份的物理回调；12. 完成注册后才允许新 Adapter active。
- 已排队、无法撤回的旧回调到达时，必须靠原始代次身份 + 旧 Adapter inactive 状态按 §1.10 在任何映射查询前拒绝，不能依靠「旧回调应该已经解除绑定」的假设；拒绝事件即收即弃、不入暂存队列（防后台/卸载期孤儿回调堆积）。
- 旧场景接触状态不得被新场景继承；新场景完成注册（步12）前不得接受正常支撑判定。
- registryVersion 生命周期：标识一次具体加载的注册表代次；同周期不变；每次重加载/重建注册表必生成新值；同一 sceneId+sceneVersion 可对应不同 registryVersion；不得以 collider.uuid 代替、不得跨周期复用；旧代次事件不得进新代次注册表；生成格式（单调序号/唯一串）继续 PROPOSED 未冻结。三类身份职责：sceneId=逻辑场景、sceneVersion=内容版本、registryVersion=本次加载代次，不可互替。

### 1.8 接收端校验顺序（设计要求，未实施）
1. Adapter 是否 active（inactive 直接拒绝）；2. 事件身份三字段是否齐全（缺失拒绝）；3. sceneId 匹配；4. sceneVersion 匹配；5. registryVersion 匹配（**不等于当前值一律拒绝**，含旧代次与未来伪造值）；6. 任一不匹配立即拒绝并记录原始身份与原因；7. 身份通过后才查 colliderMap；8. collider 未注册拒绝；9. 接触类型与数据校验；10. 最后才允许改 active/allContacts/supportValid/supportVel。
- 身份拒绝不得产生新接触记录、不得清除当前有效支撑；尤其旧场景迟到 exit 不得清除新场景刚建立的支撑。
- 校验与状态变更须在同一同步调用内完成、中间不 await/不让出事件循环，避免卸载在校验与变更之间插入的竞态（JS 单线程下以同步原子段实现，不引入锁）。

### 1.9 证据分级边界
E2=文档与验证设计完整（本轮）；E3=隔离夹具模拟注入/源码级断言；E4=Creator/微信真实物理回调链；E5=真实玩家。模拟注入只证明接收端处理，不能证明 Cocos 回调源确实捕获传递了正确代次身份；E4 未验证前不得写「旧回调隔离已实测通过」。

### 1.10 两层映射查询统一身份校验（REVISE-004，设计要求，未实施）
现状事实（源码核实）：第一层 `CocosBulletCPrimeAdapter.registered`（:32 定义、:88-89 注册、:97 `onContact` 内查询）在任何身份校验前查询并据此读平台速度（:106）、确认 platformId 归属；第二层 `SupportContactAdapter.colliderMap` 查询（:95）同样在可选身份检查（:102-104）之前。两层不是同一映射表，任一层的校验不能代替另一层；仅「接收端最终拒绝」不等于回调链完成代次隔离——错误映射与速度读取已在拒绝前发生。
唯一允许顺序（任何实现不得调换关键步）：
1. 检查回调所属 Adapter 是否 active（inactive/卸载中在源头入口直接拒绝，不进入后续任何步）；
2. 读取回调源头闭包捕获的原始代次身份，验证 sceneId/sceneVersion/registryVersion 完整且与当前代次匹配；
3. 身份通过后才允许查询源头 `registered`；
4. 找到合法注册项后才允许读取对应平台刚体速度；
5. 组装携带完整原始身份的接触事件；
6. 传入 SupportContactAdapter；
7. 接收端再次执行身份验证（§1.8），通过后才查询 `colliderMap` 并修改接触状态。
特别禁止（身份验证前一律不得）：查询 `registered`、查询 `colliderMap`、读取平台刚体速度、生成/确认 platformId 归属、创建/更新/清除接触状态。
拒绝条件（均须在映射查询前拒绝）：Adapter inactive 或卸载中；三字段任一缺失；任一字段与回调所属代次不一致（含部分匹配、未来伪造值）；旧回调/旧 exit 迟到；试图以新场景身份冒充旧事件；身份无法证明来自当前注册的物理回调代次。身份无法可靠取得时拒绝，不得降级为无身份接收。
拒绝后不得发生：`registered` 查询、`colliderMap` 查询、新平台速度读取、新 platformId 归属确认、active/allContacts/supportValid/supportVel 修改、新场景接触状态清除或重建。诊断日志可记录，但必须记原始回调身份，不得以当前新场景身份覆盖。
伪造边界（如实标注）：三字段值相等本身不能识别「手工抄入新值」的注入事件；防伪造靠源头闭包捕获——旧回调源实际执行时只能读到其注册时捕获的旧身份，日志原始身份即旧值并被拒。手工填新值的注入不属于旧回调源产生，属模拟注入边界（E3 只能验接收端，见 §1.9），真实源头捕获须 E4 验证。
修订前后顺序对照：旧（现状）= 触发回调→读 otherCollider→查 registered→读平台速度→组装无身份事件→接收端先查 colliderMap 后可选校验；新（设计要求）= active 检查→源头身份验证→查 registered→读速度→组装带身份事件→接收端再验→查 colliderMap 改状态。

## 2 650ms 输入层接入方案

- 责任层：**上层输入/动作管理层**（ActionManager.ts:7 明示：真实计时归上层，本模块只收 cooldownReady 布尔）。计时器不进 MotionCPrime、不进核心算法。
- 调用链：输入层单调时钟（performance.now 同类）记录上次 Burst 接受时刻 → 请求时计算 elapsed≥650 → `tryBurst(step,{joystick,facing,grounded,cooldownReady})`（:70-77，false 以 cooldown 拒绝）→ 接受后更新接受时刻。`setCooldownReady`（:107）仅供状态同步，不得绕过 tryBurst 门控。
- 证据边界：PREP 60 事件（3轮×20）已证计时逻辑本身（报告133：拒绝≤615.8ms、放行≥701.9ms）；**不重跑**。新接入只验新链：隔离接入工程中以真实输入事件驱动，验 ①未满650拒绝且不产生 Burst ②满650放行恰一次 ③切后台/暂停恢复后计时口径——**OPEN，未冻结**，见下表，验证前须先裁决并预登记预期 ④日志记录 actualElapsedMs 与拒绝原因。
- 后台计时可选策略（OPEN，禁止擅自选定实施）：A 单调时钟含后台时长（实现最简、与 PREP 133 口径一致；切后台回来大概率已就绪，体验割裂但无刷冷却空间）／B 暂停冻结（后台时长不计、恢复续算；符合休闲游戏直觉，但须处理暂停/恢复事件对齐与微信 onHide/onShow 时序，E4 才能实证）／C 后台直接就绪（实现最简，但可被切后台刷冷却，不推荐）。Gemini 参谋推荐 B，仅作参谋；裁决归 ChatGPT+用户。裁决前隔离验证只验前台链，后台用例标 OPEN 不判 PASS/FAIL。
- 冻结语义不变：650ms 为既有规则，布尔接口不变。

## 3 C′核心接入规格

### 3.1 依赖与调用顺序（每物理步 s，与 PREP 实际编排一致）
依据 `PrepDriver.ts:4-7,94-116,204-220` 与 `CocosBulletCPrimeAdapter.ts:126-130` 实证，**上一物理步接触回调与本步求解回调严格分离**：
1. 读本步输入 → 输入门控：`tryBurst/updateBrace` 在 snapshot 前执行（PrepDriver.ts:97-100）；tryBurst 的 grounded 用 `this.groundedEvidence.grounded`——该字段在**上一步** snapshotFor 之后才被赋值（:110-116），故实际门控延迟为**两步**（见下「接地证据时序」），不是一步；cooldownReady 由上层计时器在请求时刻计算注入；
2. Support pre-step 快照 `snapshotFor(s)`：只读 `callbackStep < s` 的接触回调（即上一物理步及更早求解产生的 enter/stay/exit），本步求解将产生的回调此时不可见；
3. `ActionManager.snapshot(s)` → ActionSnapshot（生命周期唯一权威，Recover 退出下一步生效）；
4. 外部冲量/跳跃注入（真实刚体冲量口，输出计算前）；
5. 读真实速度 velReal → `MotionCPrime.step`（支撑四项判断：快照存在+physicsStep 匹配+supportValid+supportVel 有限，MotionCPrime.ts:451-452；relativeVel=velReal-supportVel）→ Recover feedback 回 `ActionManager.feedback(s)`（步号匹配，返回 false 判 FAIL 不重发）；
6. 唯一写入点 applyForce → 平台驱动 → `stepPhysics(s)` 求解（step→emitEvents→syncAfterEvents）；**本步接触回调 callbackStep=s 在此登记，下一步 s+1 的 pre-step 快照才可见**——接触解除清零、支撑切换均有一物理步可见延迟，验收断言须按此口径写，禁止要求同一步清零；
7. STEP/APPLY-FORCE/CONTACT 日志连续记录。
接地证据时序（REVISE-002 修正，源码 PrepDriver.ts:69-73,97-116,223）：
- `groundedEvidence` 初始为 grounded=false/snapshotStep=null/reason=no-snapshot-yet；每步在 snapshotFor(s) 之后由本步快照 sup 赋值（grounded=supportValid 且 contactNormal.y>0，snapshotStep=s）。
- 接触回调在第 k 步 stepPhysics(k) 期间登记（callbackStep=k）；snapshotFor 只读 callbackStep<s，故该回调最早进入第 k+1 步快照并在 tryBurst(k+1) **之后**写入 groundedEvidence；**tryBurst 实际首次受其影响是第 k+2 步**。落地（enter）与离台（exit）同理：门控看到的接地状态比真实接触变化晚两步。
- STEP 日志记录的 groundedEvidence 是本步 snapshotFor 后更新的新证据（:223 在步末 emit），**不是**本步 tryBurst 实际使用的旧证据；用 STEP.groundedEvidence 复算本步 burstResult 会错位一步，验收不得如此判定。burstResult 与 groundedEvidence 同行出现不代表同源。
- 预登记日志字段（隔离接入验证实施时新增，本轮不改源码）：`gateGrounded`（tryBurst 实际入参）、`gateSnapshotStep`（该证据的 snapshotStep）、`gateSourceCallbackStep`（产生该证据的最新接触回调步号，无则 null）、`burstResult`；四者齐全才可独立判断门控用了哪份证据。
- 恢复一步延迟的方案（如门控前先 snapshotFor 再 tryBurst、或门控直接读上一步快照）只能标 **PROPOSED**：改变门控/快照相对顺序属时序语义变更，须提案+ChatGPT 复审+用户批准后才可实施与冻结，本轮不改源码、不直接冻结。现行两步延迟为既有实证行为，历史判定（99-A2 空中拒绝等）按此行为成立，不回写。
时序要点：输入门控（步1）早于 SupportSnapshot（步2）与 ActionSnapshot（步3）；三者同属本步 pre-step 阶段，接触证据来自上一步求解。正式接入若改此顺序（如先快照后门控、或同一步消费本步回调），属冻结语义变更，须另行提案批准。

### 3.2 数据契约
- SupportSnapshot 无效（缺失/步号不匹配/supportValid=false/supportVel 非有限）→ supportVel=(0,0) 按无支撑，禁止沿用旧支撑速度；
- Recover 目标=supportVel（相对支撑收敛，不清零 velReal，MotionCPrime.ts:462）；
- Guard 方向原地更新、回中暂停贡献、淡出 pending T+1（报告119 冻结）；
- 接触解除后 supportValid=false、supportVel 清零（报告133 接触清零×3 PASS）。

### 3.3 生产参数待标定（TEST-ONLY 不得直接升级）
| 参数 | TEST-ONLY | 标定方式 |
|---|---|---|
| burstMaxSteps | 5 | 第一关手感试玩（E5）+ 爆发距离设计 |
| recoverMaxSteps | 10 | 同上，Recover 体感时长 |
| velocityEpsilon | 0.1 | 真机帧率/物理步长下收敛可达性 |
| recoverConvergeSteps | 3 | 同上 |
| guardStrength | 4 | 犟住对抗强度（犬/猎人/机关外力标定） |
| 另待标定 | 移动速度/加速度、跳跃冲量、Burst 初速、质量/摩擦、相机跟随、触控摇杆死区 | 正式场景依赖，接入后逐项预登记再测 |

## 4 Bullet 证据与验证边界
- Bullet 环境证据：报告112 项目设置截图 `raw/112-bullet-backend-settings.jpg`（503382字节，SHA256 `206fbc73…`），3D 物理系统为「基于 Bullet 的物理系统」，H1 闭合。报告133 日志内 bulletBackend 字段 UNVERIFIED 不冒充当轮确认，以截图为独立环境证据引用。
- E3 已通过范围（按架构×场景拆分，不跨架构、不跨场景扩大）：
  | 场景 | C′ | B | 证据 |
  |---|---|---|---|
  | 99-A1 Burst锁向+Recover | PASS×3（39轮） | 39轮 FAIL×3→夹具修正后 RETEST-009 Recover子项PASS/整体FAIL×3→BURSTFIX PASS×3 | 123/126/128 |
  | 99-A2 空中Burst拒绝 | PASS×3 | PASS×3 | 123 |
  | 99-A3 冷却布尔门控 | 39轮 INVALID×3→修正输入 PASS×3 | 同左 PASS×3 | 123/126 |
  | M6b/c/d 犟住抵抗 | PASS×9 | FAIL×9（+extra FAIL×3，架构语义差异，停新增） | 123 |
  | GAP-M5-01 正常Recover收敛 | PASS（正常3+反向1，正式关闭） | 未测（不适用扩大） | 130 |
  | 真实650ms/移动平台Recover/接触清零 | 各 PASS×3 | 未测 | 133 |
  | UUID跨运行/持久化读回 | FAIL / PASS | — | 133 |
  C′ 通过项不得写成 B 通过，B 的 A1 修正后 PASS 不得回写 39 轮原始 FAIL；未测格不得默认通过。
- 未验证：E4 微信环境（包体/真机帧率/触控多点）、E5 玩家体验（手感/乐趣）、生产参数、正式场景依赖。不得跨级宣称。

## 5 风险清单
1. 身份：注册表 platformId 命名规范未定（场景编辑期人工维护，漏登/重名靠构造期校验拦截）；sceneVersion 变更策略未定。
2. 计时：切后台单调时钟口径、微信环境 performance.now 精度（E4 验证）。
3. 物理：正式场景多平台/斜面/移动机关下支撑歧义频率；Bullet 求解误差对 epsilon=0.1 的影响（生产标定）。
4. 性能：账本/日志全量记录在真机的开销，正式版须降级为开关式诊断。
5. 集成：正式工程现有输入链/角色控制器与 C′ 的冲突面未核（隔离纪律，授权后第一步只读核查）；.meta/脚本引用断链风险（移动脚本须编辑器生成 meta）。
6. 映射表生命周期：场景切换未清理致残留映射/内存增长。
7. 参数：TEST-ONLY 误用为生产值的流程风险（代码标注+评审门禁）。

## 6 Gemini 参谋记录
带完整背景实际调用（3.8/3.6/3.5 不可用，降级 3.5-flash-lite）。采纳：逻辑身份复合主键、colliderId 禁落盘、歧义禁止猜测兜底、映射表清理、切后台竞态风险。未采纳：计时归 MotionCPrime 层（与 ActionManager.ts:7 冻结口径冲突）、TEST-ONLY 参数含义猜测（与报告119 不符）。Gemini 只作参谋，不作审批依据。修订轮再次带完整背景调用（降级 3.5-flash-lite）：采纳后台冻结列为可选策略、歧义抖动/旧映射残留/恰一次幂等反例；未采纳 platformId 作渠道标识（与支撑平台身份定义冲突）、未擅自选定后台策略（保持 OPEN）。REVISE-003 再次带完整背景调用（降级 3.5-flash-lite）：采纳 registryVersion 不等即拒（含未来值）、拒绝事件即收即弃不排队、卸载清理 record 缓存；未采纳原子锁（JS 单线程以同步校验-变更段替代，已写入 §1.8）。REVISE-004 再次带完整背景调用（降级 3.5-flash-lite）：采纳拒绝日志查询/读速标志位、部分匹配反例、inactive 源头入口分层；未采纳 Burst 延迟期/后台临界注入反例（与代次隔离无关、后台策略 OPEN 不得借此冻结）。

## 7 停止点
134/135 定点修订（REVISE-004，两层映射统一身份校验）完成，停等 ChatGPT 独立复审；隔离代码接入、Creator 验证、正式工程集成均未授权，须复审通过后由用户另行决定。
