# 报告134 C′集成前置收口规格（YLJ-CPRIME-INTEGRATION-PREFLIGHT-001）

- 基线 HEAD：`fc371d18a5572705dad62212d3498677bab97559`
- 性质：规格收口（E0 文档）。未改代码、未启动 Creator、未新增测试、未触正式工程 `D:\桌面文件\yang-liao-ge-jiang-v2`（隔离纪律下未进入读取，正式输入链结构以 PREP 实证 + 详细设计为准，接入时须在授权下核对正式工程现状）。
- 结论：C′ 具备进入「隔离接入验证设计」的规格条件；**不等于正式工程集成批准**，集成须 ChatGPT 复审 + 用户另行明确授权。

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

## 2 650ms 输入层接入方案

- 责任层：**上层输入/动作管理层**（ActionManager.ts:7 明示：真实计时归上层，本模块只收 cooldownReady 布尔）。计时器不进 MotionCPrime、不进核心算法。
- 调用链：输入层单调时钟（performance.now 同类）记录上次 Burst 接受时刻 → 请求时计算 elapsed≥650 → `tryBurst(step,{joystick,facing,grounded,cooldownReady})`（:70-77，false 以 cooldown 拒绝）→ 接受后更新接受时刻。`setCooldownReady`（:107）仅供状态同步，不得绕过 tryBurst 门控。
- 证据边界：PREP 60 事件（3轮×20）已证计时逻辑本身（报告133：拒绝≤615.8ms、放行≥701.9ms）；**不重跑**。新接入只验新链：隔离接入工程中以真实输入事件驱动，验 ①未满650拒绝且不产生 Burst ②满650放行恰一次 ③切后台/暂停恢复后计时口径（单调时钟含后台时长，须预登记预期，防竞态）④日志记录 actualElapsedMs 与拒绝原因。
- 冻结语义不变：650ms 为既有规则，布尔接口不变。

## 3 C′核心接入规格

### 3.1 依赖与调用顺序（每物理步）
1. 接触回调（Bullet enter/stay/exit）→ SupportContactAdapter.contactEvent 路由（按 colliderId 查注册表，:91-133）；
2. pre-step 取 SupportSnapshot（sceneId/sceneVersion/platformId/supportValid/supportVel/physicsStep，:24-26,142-144）；
3. ActionManager.snapshot(step)（生命周期唯一权威，状态转移/Recover 退出下一步生效，:172-180）；
4. MotionCPrime.step（支撑四项判断 supportValid+physicsStep 匹配+supportVel 有限，MotionCPrime.ts:451-452；relativeVel=velReal-supportVel :456；Recover 计数/超时 :468-475）；
5. 输出力经唯一写入点 applyForce 进 Bullet；Recover feedback 回 ActionManager.feedback（步号须匹配，拒绝须判 FAIL，ActionManager.ts:100-104）；
6. 日志 STEP/APPLY-FORCE/接触账本连续记录（沿用 PREP 证据格式）。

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
- E3 已通过范围：M5/M6 核心语义（报告123/126/128/130/133 逐项，历史 FAIL/INVALID 保留：39轮 PASS18/FAIL15/INVALID6、RETEST-009 PASS6/FAIL3、UUID FAIL）。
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
带完整背景实际调用（3.8/3.6/3.5 不可用，降级 3.5-flash-lite）。采纳：逻辑身份复合主键、colliderId 禁落盘、歧义禁止猜测兜底、映射表清理、切后台竞态风险。未采纳：计时归 MotionCPrime 层（与 ActionManager.ts:7 冻结口径冲突）、TEST-ONLY 参数含义猜测（与报告119 不符）。Gemini 只作参谋，不作审批依据。

## 7 停止点
规格收口完成，停等 ChatGPT 一次性复审；复审通过后由用户决定是否授权隔离接入验证设计。正式工程集成另行授权。
