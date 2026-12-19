# 报告 29：C′ 第一层隔离验证夹具实施（E2，未启动 Creator E3）

基线 Commit：`31afac85412b13e72bd7e6247e35dfa5620aa5a5`。授权：用户 2026-12-19。
范围：仅 `reports/YLJ-MOTION-FIXTURE/`。不实施 C′（无 MotionCPrime、无 C′ 专有字段，
E2 断言核查）、不进第二层、不接 Charge/Sprint、不改 B1/B2a/Q12、
不改 Metrics.ts/L1Core.ts/KinematicPlatform.ts、不碰正式工程。
本轮未启动 Creator/Bullet/微信实测；E2 通过不等于 E3 通过。

## 实施内容（既有 L1 基础 + 本轮补齐）

1. **174 BLOCKED 复验准备**：P8 格 sync 单变量（重置后首步前单次
   `PhysicsSystem.instance.syncSceneToPhysics`，位置预登记写死）+ 不加 sync
   负对照，A/B 分别、每条件 ≥3 轮；classify174 判据：加 sync 各轮恢复且
   负对照仍零位移才成立，任一轮不恢复不宣布解决，不外推 M3/M7。
   Creator 实测未获本轮授权，复验结论仍 UNVERIFIED。
2. **刚体写入与采样**：S0/S1/S2 物理步采样 + S3/A 覆写渲染帧采样
   （overwriteSeq/nextPhysicsStep/FrameMap 关联）；writerId 标记
   （A-overwrite/A-continuous/B-force/C-cmd/impulse/burst/reset）；
   力驱动记合力向量/dt/质量来源，理论 Δv 与未分离合残差分开命名，
   不用 S1−S0 冒充力贡献；massConfig 与 massReadback 分开，读回不一致降级。
   S1 读回验证独立成格 P3，不成立降级 write-target。
3. **碰撞事件**：eventSeq 会话单调、回调步号/renderFrame/other 标识登记；
   VERIFIED_ID_SOURCES 限定 collider.uuid/node.uuid，不假定 UUID 必可用；
   P5 已知撞墙双证据（事件 + 法向速度跌落），单证据 UNVERIFIED；
   contacts 无变化不解释为无碰撞。
4. **Recorder 三组对照**：full 全量 / light 独立 LightSampler（不经 Recorder）/
   off 只记计数；甲乙按 physicsStep 对齐，预登记容差 pos/vel 0.001；
   区分不了影响来源标 UNVERIFIED。light/off 经 Recorder 零收集（隔离断言）。
5. **判定工具**：tools/l1-judge.mjs 读真实 Recorder JSONL，expectation 只从
   cellId 注册表取；已知 PASS/FAIL/UNVERIFIED 三类样本 E2 自检覆盖
   （round-trip PASS、stuck FAIL、empty/gap UNVERIFIED 等）。
6. **M1–M8 预登记矩阵（本轮新增）**：TestDefinitions.ts `L1_MATRIX`
   逐模块主判定指标、阈值类别（甲/乙/丙）、期望行为、架构、轮数；
   含 P1–P8 验证格与 P9 乙类标定格（只验采集工具）。
7. **阈值冻结阶段 1（本轮新增记录）**：
   `YLJ-MOTION-FIXTURE/reports/06-阈值冻结阶段1记录.md`——甲类硬线冻结清单、
   乙/丙定义方法与数值冻结时点、禁止事后放宽规则。乙/丙数值未编造。

## E2 证据（原始输出 raw/29-L1FIXTURE-E2-raw.txt）

- test-l1：234 PASS / 0 FAIL，exit=0
- test-fixture：66 PASS / 0 FAIL（本轮 +4 矩阵断言），exit=0
- static-check：32 PASS / 0 FAIL，exit=0

## 自检（提交前）

- 全夹具 grep MotionCPrime/C′ 专有字段：无。
- 未改 Metrics.ts/L1Core.ts/KinematicPlatform.ts/冻结参数（本轮只改
  TestDefinitions.ts、test-fixture.mjs，新增两份文档与原始输出）。
- 报告数值与原始输出逐项核对一致。

## 未完成 / UNVERIFIED

174 根因复验 Creator 实测、S1 读回真实性、回调求解步归属、乙类数值标定、
丙类数值冻结、Recorder 三组 Creator 对照、正式 M7、六门闭合——全部未因本轮改变。
停等 ChatGPT 独立复审；Creator E3 是否授权由用户另行决定。

## 矩阵两项集中修复（2026-12-19，基线 eaa0c645）

ChatGPT 独立复审两项问题已修复，只改测试定义、E2 断言与本报告，未改
Metrics/L1Core/KinematicPlatform、冻结参数（M7 相对漂移 1.0m、contactGap、
N=2/M=2 不变），未实施 C′、不进第二层、未启动 Creator E3。用户当次点名
Gemini，已实际调用 gemini-3.8-flash（未降级）：采纳验证格独立标记、不伪装
运动格的建议；未采纳其自创指标与枚举命名（与已批准方案 §5 口径冲突）。

### 问题1 逐格拆分

`L1_MATRIX` 由 10 行合并定义改为 20 行逐格定义，一行一个 `cellId`
（字段：cellId/module/kind/expectation/archs/repeats/primaryMetric/
auxMetrics/thresholdClass/note）：

- M5 拆分：`L1-M5-001` 地面 Burst `expectation=move`（主指标：单次触发
  且结束无残余叠加，丙类）；`L1-M5-002` 空中 Burst `expectation=reject`
  （主指标：空中 Burst 拒绝 FL-02，甲类）。两者独立判定。
- P1–P8 逐格按目的定义，不再统一 `move`：P1 `still`（静止基线）、
  P2/P3/P4/P5/P6/P8 `validate`（FrameMap 归属/S1 读回/力驱动采样/
  回调归属/Recorder 三组/174 sync 对照，只验工具与证据能力）、
  P7 `move`（基础运动）；P9 `calibrate`（乙类采集能力）。
- M7 三格分别登记：`L1-M7-001` 承载边缘、`L1-M7-002` 跳跃离台、
  `L1-M7-003` 支撑三阶段，各自独立追溯目的与判定依据。

### 问题2 主指标恢复

- M1 `primaryMetric` 严格等于「急停距离」；尾速移入 `auxMetrics` 仅辅助观察。
- M7 三格 `primaryMetric` 严格等于「离地边沿步误差」；相对漂移移入
  `auxMetrics` 仅辅助观察，1.0m 冻结规则不变。

### E2 断言补强与负向证据

`test-fixture.mjs` 新增 `validateMatrix` 校验器与 13 项矩阵断言
（覆盖 M1–M8、20 格唯一、逐格语义、M5 分离、P 格非统一 move、
M7 三格独立、M1/M7 主指标严格相等、辅助指标不入主字段、无 C′ 字段），
其中 5 项负向测试故意恢复旧错误定义并全部被拦截：
旧 M5 合并 reject、旧 P1–P8 统一 move、旧 M1 双主指标、旧 M7 双主指标、
旧 M7 合并单行。

E2 原始输出 `raw/30-MATRIXFIX-E2-raw.txt`：test-l1 234/234、
test-fixture 76/76（原 66，净增 10）、static 32/32，exit 均为 0。
证据等级 E2；正式 M7 仍未通过、六门未闭合，Creator E3 待用户另行授权。

## 运行时判定一致性修复（2026-12-19，基线 ca5c8271）

ChatGPT 复审三项问题已修复：矩阵、运行时注册表（`L1_CELLS`/`CELL_DEFS`）、
实际判定逻辑（`judgeCell`/`judgeRun`）与运行队列 cellId 现完全一致。
用户当次点名 Gemini，已实际调用（gemini-3.8-flash 不可用，降级
gemini-3.6-flash）：采纳判定路由分离、完整性前置、缺证据不放行；
未采纳把 M1/M7 一律降 UNVERIFIED（主指标可计算且证据完整时记录数值，
丙类阈值未冻结只注明、不编造胜负线，既有独立检查仍决定 FAIL）。

### 正式变更记录：M7 相对漂移 1.0m（用户批准）

- 旧规则：M7-001 相对漂移超过 1.0m 直接 FAIL。
- 新规则：1.0m 数值保留为历史冻结参数与辅助观察参考值
  （`M7_REL_DRIFT_AUX_REF=1.0`）；相对漂移继续采集、记录、报告异常
  （reasons 中 aux 标注），不再单独决定 PASS/FAIL；不新设其他漂移阈值。
- 变更原因：避免未经充分验证的辅助指标独立决定架构成败。
- 影响范围：M7-001 判定逻辑及相关 E2（旧「probe drift FAIL」合成样本
  位移为 0，仍因基础 move 判定 FAIL；新增漂移>1.0 且证据完整样本 PASS）。
- 不影响范围：M7-002/003 独立检查（跳跃/支撑解除/空中注入原样保留）、
  R4 支撑参数、contactGap、N=2/M=2、历史报告与原始数据（未删未改）。
- 批准依据：用户 2026-12-19 本次任务书明确授权，属正式规则变更。

### 问题1 注册表对齐

`Expectation` 新增 `validate|calibrate`；`L1_CELLS`/`CELL_DEFS` 与
`L1_MATRIX` 逐格一致（20 格，含 kind/primaryMetric/auxMetrics）：
P1 `still`、P2–P6/P8 `validate`、P7 `move`、P9 `calibrate`。
`judgeRun` 对 validate/calibrate 只做采样完整性与隧道检查，位移只记录
不判定；每格证据检查在 `judgeCell` 分格执行，缺证据 UNVERIFIED，
不宽松 PASS：P6 单轮无法证明 Recorder 跨轮一致性，判 UNVERIFIED
（跨轮证据由判定工具 `recorderCompare` 承载）；P8 以 sync 执行证据
判定（syncON 须 called、syncOFF 须 negative-control-off），位移为
辅助记录，负对照静止不再误判 move FAIL。未知 cellId 仍 UNVERIFIED。
运行队列 cellId 与注册表逐一对应（20 格全覆盖核查）；M1 队列新增
预登记 `releaseStep=120` 随日志头传递，判定工具透传
releaseStep/sync/syncResult，light/off 模式 expectation 改 `validate`。

### 问题2 M1/M7 唯一主指标判定

- M1：`computeStoppingDistance` 实际计算急停距离（releaseStep 位置→
  终点水平距离）并记录；releaseStep 未登记或样本缺失判 UNVERIFIED；
  尾速只作 aux 记录（>0.5 标 aux-warning），不再单独 FAIL。
- M7：`computeLeaveEdgeError` 实际计算离地边沿步误差（物理离地边沿
  步与支撑信号清除步之差）；001 无离地边沿时如实记录 no-edge，
  字段缺失无法确定判 UNVERIFIED；002/003 跳跃后无物理离地边沿判
  UNVERIFIED。相对漂移只作 aux（见变更记录）。丙类数值线未冻结，
  主指标数值只记录、不编造阈值；既有独立 FAIL 条件（平台驱动失败、
  支撑未建立、空中注入、伪速度守卫等）全部保留。

### 问题3 E2 直接检查运行时层

新增纯函数 `validateRuntimeRegistry(matrix, cells, defs)`，E2 对真实
注册表与故意改错的副本实际执行：矩阵↔L1_CELLS↔CELL_DEFS cellId/
expectation/kind/primaryMetric 一致、P1 非 move、P2–P6/P8 validate、
P9 calibrate、M5 分离、M7 三格独立、M1/M7 主指标严格相等、辅助指标
不入主字段。负向执行 6 项全部拦截：P2 恢复 move、P9 恢复 move、
M1 尾速设为主指标、M7 相对漂移设为主指标、删除 M5-002/M7-003 独立格
（test-l1 5 项 + test-fixture 1 项）。判定行为断言：M1 尾速>0.5 不
FAIL 且急停距离入 reasons、缺 releaseStep UNVERIFIED、M7 漂移>1.0
不 FAIL 且 aux 标注、P6 单轮 UNVERIFIED、P8 负对照/syncON validate
PASS、未知 cellId UNVERIFIED（既有）。

E2 原始输出 `raw/31-RUNTIMEFIX-E2-raw.txt`（17046 字节，SHA256
`36a5f1b121daa7049768af4db843b69277343270c08b1a999f30f04176522c17`）：
test-l1 253/253（原 234，净增 19）、test-fixture 78/78（原 76，净增 2）、
static 32/32，exit 均为 0。未改 Metrics.ts、KinematicPlatform.ts、
L1Core 冻结逻辑（SupportTracker/contactGap/N/M/接触证据/复位隔离未动）、
R4 支撑与冻结参数；未实施 C′、不进第二层、未启动 Creator。
证据等级 E2；正式 M7 仍未通过、六门未闭合，Creator E3 待用户另行授权。

## 独立复审四项修复（2026-12-19，基线 c4d7b740）

用户当次点名 Gemini，已实际调用（gemini-3.8-flash 不可用，降级
gemini-3.6-flash）。采纳：三层等价校验、未冻结阈值门锁、摩擦读回链、
负向清单。未采纳：摩擦读回与静态值偏离判 FAIL（无冻结摩擦值，
缺失按任务书判 UNVERIFIED）、判定入口抛异常（校验由 E2/工具执行）。

### 问题1 三层注册表逐格校验

`L1_CELLS` 由 9 格（P 类）扩为全部 20 格，`CELL_DEFS` 改为由
`L1_CELLS` 映射生成（单一来源）。`validateRuntimeRegistry` 重写：
L1_MATRIX/L1_CELLS/CELL_DEFS 三层 cellId 集合必须完全相同（缺失、
多余、重复均报错），逐格比较 expectation/kind/primaryMetric/
auxMetrics（aux 按集合+长度比较，内容变更与重复均拦截）；硬口径
（P1 still、P2–P6/P8 validate、P9 calibrate、M5 分离、M7 三格主指标
离地边沿步误差+相对漂移 aux、M1 主指标急停距离+尾速 aux、辅助指标
不入主字段）对三层逐层检查。

### 问题2 M1/M7 主指标真判定

- M1/M7 格基础判定改走完整性+隧道检查（位移只记录），通用 move
  位移门槛不再抢先决定；独立 FAIL（隧道、平台驱动失败、支撑未
  建立、空中注入、伪速度超容差等）全部保留。
- M1：急停距离证据缺失 UNVERIFIED；数值已记录但丙类阈值未冻结，
  无其他 FAIL 时保持 UNVERIFIED，不再 PASS。尾速仅 aux。
- M7-001/002/003：物理离地边沿与支撑信号清除边沿必须双全，
  errorSteps 为 null 一律 UNVERIFIED（001 无离地边沿不再只记录
  no-edge 后 PASS）；双边沿齐全时误差步数记录，阈值未冻结保持
  UNVERIFIED。相对漂移 1.0m 仍仅 aux（用户批准变更不变）。
- 既有 12 项旧断言（M7 carried/cold-start/probe-free/timeline/
  full-chain PASS、probe drift 通用门槛 FAIL、M7-002/003 PASS、
  M1 尾速 PASS、M7 漂移 PASS 等）按新口径更新为 UNVERIFIED 并保留
  证据链断言（接触证据、隔离链、errorSteps=0 记录等仍逐项核对）。

### 问题3 P9 摩擦/质量读回链

`StepSample` 新增 `frictionReadback/frictionSource/frictionConfig/
massSource`；`FixtureMain` 每步从角色 CapsuleCollider 实时材料读回
摩擦（sharedMaterial 优先、material 次之，来源标记写明槽位，均缺失
为 null），质量读回加 `rigidbody.mass` 来源标记；Recorder 全样本
JSONL 保存（E2 往返断言）。`judgeCell` P9 独立分支（不再与 P4 共用）：
摩擦与质量运行时读回须逐步齐全且来源非静态/config，任一缺失
UNVERIFIED；质量不代替摩擦、frictionConfig 不代替读回、P4 力检查
不计入。Creator 内材料槽位实际可用性未实测（E3 未授权），读不到
即如实 UNVERIFIED，不编造摩擦值。

### 问题4 E2 负向覆盖

新增真实执行负向：L1_CELLS P2=move、P9=validate、M7 主指标=相对
漂移、删格、重复格、kind 改、auxMetrics 改、多余未知格（8 项经
validateRuntimeRegistry 拦截）；M1 微位移不被通用门槛 FAIL；
M7-001 有物理边沿无支撑清除 UNVERIFIED；M7-002 errorSteps=null
UNVERIFIED；P9 缺摩擦/仅质量/仅静态 config/静态来源/缺质量来源
均 UNVERIFIED，摩擦+质量齐全 PASS，Recorder JSONL 保留摩擦字段；
static 新增 P9 接线检查。

E2 原始输出 `raw/32-REVIEWFIX-E2-raw.txt`（18588 字节，SHA256
`ca061f30ec207373a8ac6cc71c71f4ea3df85cf5f5ae1018eb22b9ace5b49fdd`）：
test-l1 272/272（原 253，净增 19）、test-fixture 78/78、static
33/33（原 32，净增 1），exit 均为 0。修改文件：L1Core.ts、
FixtureMain.ts（仅采样字段）、tests/test-l1.mjs、tests/static-check.mjs、
本报告、CURRENT-STATUS、raw/32。未改 Metrics.ts、KinematicPlatform.ts、
冻结参数（contactGap/N/M/R4/1.0m aux 参考）、历史证据；未实施 C′、
不进第二层、未启动 Creator。证据等级 E2，不代表 Creator E3 通过；
正式 M7 仍未通过、六门未闭合，停等 ChatGPT 独立复审。
