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
