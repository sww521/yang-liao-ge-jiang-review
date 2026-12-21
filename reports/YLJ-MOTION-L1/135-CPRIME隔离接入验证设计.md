# 报告135 C′隔离接入验证设计（YLJ-CPRIME-INTEGRATION-PREFLIGHT-REVISE-001 B部分）

- 基线 HEAD：`e39604644b3df094061291b472d445e59c86c9b3`；配套报告134修订版。最终定点修订 REVISE-002（基线 `87a57f9b6f386cf95c53458d6d5c02be270e4b6f`）：补 Burst 门控两步延迟边界用例与预登记字段（§1.1）、身份生命周期负例（§2）；只改文档，未改源码、未启动 Creator、未新增实测。最终定点修订 REVISE-003（基线 `315223472046363eaa9ddd5352b50cbbd606dc48`）：补回调代次身份正反对照与不污染状态证据（§2.1）、模拟注入与真实回调链分级（§6）；身份规则对应报告134 §1.6–§1.9。定点修订 REVISE-004（基线 `913354e56909de78754fe4e8aeb8eebf443387ec`）：两层映射（源头 registered/接收端 colliderMap）统一验收 A–H 与拒绝不污染日志字段（§2.2），对应报告134 §1.10；只改文档，未改源码、未启动 Creator、未新增实测。
- 性质：验证设计（E0 文档）。未改代码、未启动 Creator、未新增测试、未触正式工程（含只读）。实施须另行授权；本设计不构成接入批准。
- 目标：在隔离工程内证明「按报告134 §3.1 时序把 C′ 核心接上真实输入链/场景注册」成立，不重跑已通过的 99-A1/A2/A3、M6、GAP-M5-01、REMAINING 9轮。

## 1 依赖与每物理步调用流程

依赖方向（单向，禁止反向 import）：
上层输入层（摇杆/按钮/650ms计时器）→ ActionManager（生命周期权威）→ MotionCPrime（力计算）→ 唯一 applyForce 写入点 → Bullet；Bullet 接触回调 → SupportContactAdapter → SupportSnapshot → MotionCPrime；Recover feedback → ActionManager。

每物理步 s（与 PREP 实证一致，报告134 §3.1）：
读输入+门控 tryBurst/updateBrace（grounded=两步前接触回调经上一步快照写入的 groundedEvidence，见 §1.1；cooldownReady=计时器请求时刻计算）
→ snapshotFor(s)（只读 callbackStep<s）→ ActionManager.snapshot(s)
→ 冲量注入 → 读 velReal → MotionCPrime.step → feedback(s)
→ applyForce → 平台驱动 → stepPhysics(s)（本步回调 callbackStep=s，下一步可见）→ 日志。

### 1.1 Burst 接地门控边界用例（两步延迟，报告134 §3.1）
预登记字段（每步 STEP 新增，实施时）：`gateGrounded`、`gateSnapshotStep`、`gateSourceCallbackStep`、`burstResult`。判定只认 gate* 字段复算门控，禁止用同行 groundedEvidence（本步新证据）复算本步 burstResult。
| 用例 | 刺激 | 预期（现行两步延迟口径） | 验收证据 |
|---|---|---|---|
| 落地边界 | 空中下落，第 k 步求解产生 enter 回调；k、k+1、k+2 步各请求 Burst（冷却就绪） | k 与 k+1 步 gateGrounded=false 以 air-burst-forbidden 拒绝；k+2 步 gateGrounded=true 放行（其余条件满足时） | 逐歩 gateGrounded/gateSnapshotStep=k+1/gateSourceCallbackStep=k/burstResult 对照 |
| 离台边界 | 站立接地，第 k 步求解产生 exit 回调（跳跃/走离）；k、k+1、k+2 步各请求 Burst | k 与 k+1 步 gateGrounded 仍为旧 true（门控尚未感知离台，如实记录不判机制 FAIL）；k+2 步 gateGrounded=false 拒绝 | 同上字段序列；明确标注两步延迟为现行行为，是否接受/改一步延迟（PROPOSED）交复审裁决 |
两用例只验门控证据时序，不重跑 99-A2 历史矩阵；若复审批准一步延迟方案，预期表须在实施前按新口径重新预登记，不得事后改判本表结果。

## 2 身份注册与映射验证方案

| 用例 | 输入/操作 | 预期 | 验收证据 |
|---|---|---|---|
| 注册唯一性 | 注册表含重复 platformId / 同 colliderId 映射两平台 | 构造期抛错，禁止启动 | 异常记录+注册表原文 |
| 正常注册 | 两平台各一 collider，角色站平台A | supportValid=true、platformId=A、supportVel 与平台刚体速度一致 | STEP.support + CONTACT 平台速度复算 |
| 映射重建 | 停预览→重启预览（collider.uuid 预期变化）→同场景重注册 | 逻辑身份 sceneId+sceneVersion+platformId 不变，支撑判定恢复；不要求 uuid 不变（历史 FAIL 保留） | 重启前后 registry 对照、uuid 变化如实记录 |
| 旧映射失效 | 重载后用旧 colliderId 注入接触事件（隔离夹具模拟注入，仅验证拒绝路径） | 未注册拒绝、不喂适配器、不产生支撑 | CONTACT-UNREGISTERED 记录，supportValid 不被污染 |
| 歧义支撑拒绝 | 角色同时接触两不同 platformId | ambiguous-support、supportValid=false、supportVel=(0,0)，禁止就近猜测；脱离其一后下一步快照恢复单支撑 | STEP.support.reason 序列 |
| 歧义抖动 | 边界反复进出双接触 | 每步判定确定、无同一步翻转（一步可见延迟口径） | 逐歩 reason 序列可复算 |
| 迟到回调 | 场景卸载后注入旧场景接触事件（隔离夹具模拟） | 拒绝、不喂适配器、支撑不被污染；拒绝原因入日志 | CONTACT 拒绝记录+supportValid 序列 |
| 旧映射查询 | 重载后以旧 colliderId 查询/注入 | 返回未注册，不残留命中旧 platformId | 未注册记录 |
| 旧 registryVersion | 事件携带上一加载代次 registryVersion（sceneId/sceneVersion 相同） | 必须拒绝（报告134 §1.5），不产生/不清除支撑 | 拒绝记录含新旧 registryVersion 对照 |
| 同 colliderId 跨场景复用 | 新场景 colliderId 字符串与旧场景相同但 platformId 不同 | 只认新注册表映射，旧归属不继承 | STEP.support.platformId=新值 |
| 卸载顺序 | 按报告134 §1.5 顺序卸载后立即重载 | 旧回调无接收者、旧映射失效、新注册表 registryVersion 已更新 | 卸载/重载事件日志顺序可复算 |

命名/版本按报告134 §1.4/§1.5 PROPOSED 执行验证机制；命名与 registryVersion 生成格式未批准前不冻结，只验拒绝/失效机制。

### 2.1 同 colliderId 跨场景复用正反对照（对应报告134 §1.6–§1.8）
前提：新旧场景 colliderId 字符串相同；旧映射 platformId=A、新映射 platformId=B；registryVersion 不同。以下均为隔离夹具**模拟注入**（E3 接收端证据），不证明真实 Cocos 回调源捕获身份（E4）。
| 用例 | 注入 | 预期 |
|---|---|---|
| A 旧代次回调 | 旧场景 enter/stay，携带旧 registryVersion | 新 Adapter 拒绝；不映射到 B；不新增/延续/清除新支撑；日志含原始身份与 rejectReason |
| B 新代次回调 | 新场景 enter，携带新 registryVersion | 正常接受；映射 platformId=B；支撑按正常规则变化 |
| C 身份缺失 | 缺 sceneId/sceneVersion/registryVersion 任一字段（逐字段各一例） | 拒绝（identity-missing）；不得自动补当前身份 |
| D 旧 exit 迟到 | 新场景已建立有效支撑后注入旧场景 exit | 拒绝；新 supportValid/supportVel 不被清除或改变 |
| E 未来 registryVersion | 携带不等于当前值的伪造未来代次 | 拒绝（不等即拒） |
| F inactive 接收 | 卸载步2后、解绑前注入旧回调 | 拒绝且即收即弃不排队；新场景注册完成前不接受支撑判定 |
不污染验收（不能只看拒绝日志）：每例注入前后采集完整状态快照——active、allContacts、supportValid、supportVel、当前 platformId、当前 registryVersion、物理步号；断言旧回调前后新场景状态符合预期（A/C/D/E/F 不变、B 按规则变），且其后新代次正常回调仍能建立支撑。日志必填：callbackSceneId/callbackSceneVersion/callbackRegistryVersion、currentSceneId/currentSceneVersion/currentRegistryVersion、colliderId、mappedPlatformId（若有）、rejectReason、状态变更前后快照；禁止以当前注册表身份冒充回调源身份。

### 2.2 两层映射统一隔离验收（对应报告134 §1.10）
前提同 §2.1（同 colliderId、旧 A→新 B、registryVersion 不同）。每例必须同时覆盖源头 `registered` 与接收端 `colliderMap` 两层顺序；模拟注入（E3）只能验接收端与注入点之后逻辑，源头捕获/查询顺序须 E4 真实回调链验证（§6），不得以 E3 结果宣称源头已隔离。
| 场景 | 刺激 | 预期 |
|---|---|---|
| A 旧回调+同 colliderId | 新场景已注册相同 colliderId 后旧 enter/stay 到达（携带旧身份） | 源头身份验证即拒绝；不查 registered、不读新平台速度、不映射新 platformId B、不查 colliderMap、状态不变 |
| B 新合法回调 | 新代次 enter（携带新身份） | 通过两层身份验证；registered 命中后才读速度；正确映射 B；支撑按规则变化 |
| C 身份缺失 | 缺三字段任一（逐字段各一例） | 拒绝；两层映射均不查询、不读速度 |
| D 旧 enter 迟到 | 新场景无该接触时旧 enter 到达 | 拒绝；不得创建新接触 |
| E 旧 exit 迟到 | 新场景有效支撑建立后旧 exit 到达 | 拒绝；不得清除/改变新 supportValid/supportVel |
| F inactive 到达 | 旧 Adapter 已 inactive（卸载步2后）回调仍到达 | 源头入口直接拒绝；后续各步均不执行 |
| G 伪造新身份 | 旧回调源试图以新场景身份发出 | 旧源闭包只能携带旧身份，日志原始身份为旧值并被拒；手工注入新值不属旧源产生，标模拟注入边界、E4 验源头（报告134 §1.10 伪造边界） |
| H 部分匹配 | sceneId/sceneVersion 正确、registryVersion 旧/畸形 | 拒绝；两层均不查询 |
不污染证据（不能只用 rejected=true）：每例记录拒绝前后状态——active、allContacts、supportValid、supportVel、platformId、registryVersion、physicsStep——并断言 A/C/D/E/F/G/H 前后不变、B 按规则变。日志必填：回调源原始 sceneId/sceneVersion/registryVersion、当前 Adapter 三字段身份、colliderId、是否执行 registered 查询、是否执行 colliderMap 查询、是否读取平台速度、是否产生 platformId 映射、rejectReason、状态变更前后快照；拒绝例四标志位必须为 false，任一为 true 即该例 FAIL（证明查询/读取已在拒绝前发生）。

## 3 650ms 真实输入链验证方案

- 链路：真实按钮/键盘事件 → 上层计时器（单调时钟）→ cooldownReady 布尔 → tryBurst。PREP 60 事件已证计时逻辑，不重跑；本验证只验新接入链。
- 用例：①接受后 <650ms 再请求：拒绝、原因 cooldown、无 Burst、无冲量；②≥650ms 请求：放行恰一次（连按/重入不产生第二次 Burst，幂等）；③拒绝不刷新接受时刻（拒绝后到点仍可放行）；④日志 actualElapsedMs、cooldownReady、拒绝/放行原因齐全可复算。
- 后台暂停：策略 OPEN（报告134 §2 A/B/C），裁决前不实施、不判 PASS/FAIL；裁决后按预登记预期补 1 用例（E4 微信 onHide/onShow 另行）。
- 轮次建议：隔离 Creator 3 轮（每轮含①②③序列），失败停该项归因、不追加凑数。

## 4 ActionManager × MotionCPrime 契约验证

- ActionSnapshot 为唯一生命周期输入；MotionCPrime 不得自建状态机。验：Burst 锁向、Recover 计数/超时、feedback 步号匹配且返回 false 判 FAIL、退出下一步生效、Guard 回中/淡出 pending T+1——均为已冻结语义，本验证只验接入后调用顺序不破坏之（各 1 条冒烟序列，不重跑历史矩阵）。
- SupportSnapshot 四项判断任一无效 → 无支撑处理，禁止沿用旧 supportVel（接触清零已 PASS，本验只查接入层不缓存旧快照）。

## 5 TEST-ONLY 与生产参数隔离

- TEST-ONLY 5/10/0.1/3/4 在隔离验证中继续使用并显式标注 testOnly；生产标定门槛：正式场景+真机帧率（E4）+手感试玩（E5）逐项预登记后才可改值，改值须重跑受影响冒烟序列。代码/配置中 TEST-ONLY 命名不得去掉，评审门禁拦截误升生产。

## 6 Bullet 证据与 E3/E4/E5 状态表

- Bullet 环境证据引用报告112截图（独立环境证据）；新验证日志 bulletBackend 字段如仍 UNVERIFIED 如实标注，不冒充当轮确认，须另附当轮项目设置截图才可升级。
- E2：文档与验证设计完整（本轮交付）。E3：隔离夹具模拟注入/源码级断言（§2.1/§2.2 接收端部分）可验证 SupportContactAdapter 接收端逻辑，不能证明 Cocos 真实回调源头的身份捕获与 registered 查询顺序；E4 必须验证 Creator 3.8.6 + Bullet 真实物理回调链（源头闭包捕获、两层查询顺序、解绑、迟到事件），E5 玩家体验独立实测+ C′ 核心语义已通过范围（报告134 §4 表，分架构/场景）；模拟注入只证明接收端处理，**不等于**真实 Cocos 回调链通过。E4：Creator/微信真实物理回调链（回调源闭包捕获身份、解绑、迟到事件）未验证，未验证前不得写「旧回调隔离已实测通过」。
- E4 微信环境：未验证（包体、真机帧率、触控多点、onHide/onShow 计时）。
- E5 玩家体验：未验证（手感、乐趣、生产参数）。不得跨级宣称。

## 7 日志与验收条件

每轮：独立 runId、STEP/APPLY-FORCE 步号连续无重复漏步、CONTACT 账本、原始日志 SHA256 与 payload 校验、自动下载日志（标配）。判定只用 PASS/FAIL/INVALID/UNVERIFIED，失败保留不覆盖、不追加凑数。

## 8 停止点

REVISE-004 两层映射统一隔离设计修订完成停等 ChatGPT 独立复审；隔离代码接入、Creator 验证、正式工程集成均未授权，须复审通过后由用户另行决定。
