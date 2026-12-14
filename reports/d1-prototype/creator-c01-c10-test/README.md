# creator-c01-c10-test（第一阶段：骨架 + Node 逻辑 + C01/C07 准备）

独立隔离工程，与 A—E 已通过包（creator-physics-test）、C11/C12 已通过
探针包（creator-collision-test）并列，互不覆盖。正式工程、v1.1.4、
旧沙盒未触碰。不扩展 C13—C18。

依据：`C01-C10-ISOLATED-TEST-IMPLEMENTATION-PLAN.md`（Commit b0bd0293
审查通过版）。

## 本阶段范围与证据等级

- 工程骨架：手动固定步（pre-step → syncSceneToPhysics →
  step(FIXED,FIXED,1) → emitEvents → post-step）、DiagLog、
  BoxEntity(Dynamic)+BoxSense(Trigger 子节点) 结构、分组沿用
  C11/C12 已实测值 ground=1/sheep=2/box=4/sense=8、掩码 6/9/5/2。
- `SettlementLedger.ts` 纯逻辑（无 cc 依赖）：650ms 模拟时间全局冷却、
  Q12 首次 8/第二次 7.5（之后数列未裁决，代码拒绝编造）、持续接触
  只结算一次、C05 候选仲裁（收集窗口 2 步+targetId 字典序，
  **待验证候选，非正式产品规则**，不用事件 seq）、C08 Reset 按模拟
  时间连续递减保留、C09 归位保留账本、C07 三点采样数学、
  C10 独立预期接触推导。
- Node 测试 `tests/settlement-ledger-test.mjs`：pass=27 fail=0 EXIT=0，
  日志 `evidence/node-test-2026-12-14.log`。**仅 NODE-TESTED，
  不冒充 Creator/Bullet 实测，不翻转任何 C 项判定。**
- C01 夹具已准备：羊速/质量/冲量/钳制间隙均为**夹具候选（待标定）**，
  trigger enter 入队、下一 pre-step 复查结算+一次脚本冲量、
  最小 Motor 钳制候选、穿透采样。状态 **UNVERIFIED**。
- C07 夹具已准备：轻/重质量×低/中/高羊速 6 组（夹具候选），
  applyImpulse 前/后即时/下一物理步结束三点采样，脚本增量与
  重力摩擦增量分开报告。容差未批准，判定只能 **DATA-ONLY**，
  不得判 PASS。状态 **UNVERIFIED**（未实跑）。
- C02—C06、C08—C10 本阶段未实施，全部 **UNVERIFIED**。
- 本机无 Creator，未编译未运行。**未经 ChatGPT 审查本阶段，
  不要求用户运行 Creator。**

## 判定口径（实跑后才生效）

- C01 PASS：恰一次冲量、收益 8、冷却置 650ms、羊—箱实体
  collision-enter=0、最大穿透 ≤ 钳制间隙候选。否则 FAIL；
  日志缺字段 UNVERIFIED。
- C07：6 组三点采样齐全标 DATA-ONLY 只报偏差；缺组 UNVERIFIED。
- 通用日志含 simStep/simTimeMs/seq/targetId/冷却剩余/羊速/
  箱速/冲量/质量/理论与实际 Δv/犟气前后/isAwake（读不到记 unknown）。

操作见 WINDOWS-OPEN-GUIDE.md（审查批准实跑后才用），
预期对照见 docs/EXPECTED-VS-ACTUAL.md。
