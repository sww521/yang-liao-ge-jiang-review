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
