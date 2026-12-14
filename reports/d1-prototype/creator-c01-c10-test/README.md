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
- Node 测试 `tests/settlement-ledger-test.mjs`：pass=47 fail=0 EXIT=0，
  日志 `evidence/node-test-2026-12-14.log`。**仅 NODE-TESTED，
  不冒充 Creator/Bullet 实测，不翻转任何 C 项判定。**
- C01 夹具已准备：羊速/质量/冲量/钳制间隙均为**夹具候选（待标定）**，
  trigger enter 入队、下一 pre-step 复查结算+一次脚本冲量。
  第一阶段审查六项修订（2026-12-14）：①Motor 改预测钳制（预测跨限
  即限速落到移动限界、已越限才拉回跟随，不再边界反复穿入拉回），
  逐固定步 STEP-C01 记录位置/速度/限界/穿透/重叠；②冲量候选
  3→1（Δv=1<羊速2，羊能追上并持续接触至冷却到期），Trigger Stay
  计数+独立几何重叠采样，记录 enter/exit/settle/冷却到期 simStep；
  ③配置门槛参与 PASS（Group/Mask 精确回读、Collider 尺寸、Trigger
  属性、BoxSense 父子关系与刚体归属，构建后与判定前各验一次）；
  ④dt>0.25s 截断 truncatedMs 与 MAX_SUB 丢弃 droppedMs 分开统计；
  ⑤Node 补 C05 相邻步/窗口关闭/仲裁时机/冷却交叠边界（47 项）；
  ⑥C07 每组记录质量候选与回读、三点速度，质量回读不符不标
  DATA-ONLY。状态 **UNVERIFIED**。
- C07 夹具已准备：轻/重质量×低/中/高羊速 6 组（夹具候选），
  applyImpulse 前/后即时/下一物理步结束三点采样，脚本增量与
  重力摩擦增量分开报告。容差未批准，判定只能 **DATA-ONLY**，
  不得判 PASS。状态 **UNVERIFIED**（未实跑）。
- C02—C06、C08—C10 本阶段未实施，全部 **UNVERIFIED**。
- 本机无 Creator，未编译未运行。**未经 ChatGPT 审查本阶段，
  不要求用户运行 Creator。**

## 判定口径（实跑后才生效）

- C01：脚本限位几何标准保留 scriptGeomMaxIntrusion <= CLAMP_GAP
  (0.02m)，但该值由 Node 坐标+脚本 Motor 限位算得，只证明脚本
  限位行为，**不是 Bullet 实际穿透证据**（羊—箱分组分离无 Bullet
  接触流形，Creator 3.8.6 无可靠接触深度 API）。脚本判据（配置
  门槛、恰一次冲量、收益8、冷却650ms、实体enter=0、trigger≥1、
  持续接触、几何标准）任一不满足 FAIL；全满足也只能标
  **UNVERIFIED**（Bullet 穿透项未验证），不得判 PASS。
- C07：6 组三点采样齐全且质量回读一致标 DATA-ONLY 只报偏差；
  缺组/质量不符 UNVERIFIED。容差未批准不得 PASS。
- 通用日志含 simStep/simTimeMs/seq/targetId/冷却剩余/羊速/
  箱速/冲量/质量/理论与实际 Δv/犟气前后/isAwake（读不到记 unknown）。

操作见 WINDOWS-OPEN-GUIDE.md（审查批准实跑后才用），
预期对照见 docs/EXPECTED-VS-ACTUAL.md。

## 三项退回修复（2026-12-14）
- 穿透几何标准 scriptGeomMaxIntrusion<=CLAMP_GAP(0.02)，删容差放宽；脚本几何与Bullet穿透证据区分，后者UNAVAILABLE标UNVERIFIED不判PASS。
- awakeBefore在applyImpulse前采样。
- C01质量boxMassExpected进配置门槛/PASS。
- Node pass=47 fail=0（NODE-TESTED）；Creator未实测UNVERIFIED，C07 DATA-ONLY。

## C01 诊断版（2026-12-14，只观察不修复）
- 新增 DIAG-* 缓冲只读日志（runId=C01-DIAG-2026-12-14-01）：速度
  设置前/目标/即时回读/同步后步前/步后/emit 后/下一步步前全链、
  实际位移反推 impliedVx、写入者清单与 writeSeq、Trigger 与几何
  重叠同编号对照、最大侵入步 DIAG-MAX。物理参数/限位算法/分组/
  冲量/判定均未改；CLAMP_GAP=0.02 不放宽，scriptGeomIntrusion
  不是 Bullet 穿透，C01 仍 UNVERIFIED、C07 最高 DATA-ONLY。
- 操作与判读见 DIAGNOSTIC-GUIDE.md。Creator/Bullet 未实测，
  须用户 Windows 运行后回传 Console 全日志+截图。

## C01 A/B 地面接触对照诊断（2026-12-14，只观察）
- 新增 `assets/scripts/ABContactDiagnosticScene.ts`
  （runId=C01-AB-2026-12-14-01）：A 组地面接触、B 组悬空无接触
  （触地作废），同初速 +0.0006、同 target -0.001×60 步、同
  FIXED/质量/分组/调用顺序，逐步记录五点速度链、impliedVx、
  dxSheep、接触状态、writeSeq。原 C01/C07 脚本与判定未改，
  CLAMP_GAP=0.02 不变，不宣布 C01 通过。运行见
  DIAGNOSTIC-GUIDE.md A/B 节；Creator/Bullet 未实测 UNVERIFIED。

## C01 内部目标修复（2026-12-14，待 Creator 复测）
- 依据：诊断实测 maxIntrusion=0.020107（限位瞄准 0.02 时 creep
  超出 0.000107）；A/B run-02 实锤地面接触吞小负速度指令、
  位置按写前速度积分。修复只改控制限位瞄准点：
  `CLAMP_INTERNAL_TARGET=0.015m`（`limitX` 与诊断 `diagLimitX`
  同步），两步前瞻/越限拉回逻辑不变。
- 判定标准不变：`scriptGeomMaxIntrusion <= CLAMP_GAP (0.02m)`，
  不放宽、不删失败条件；脚本判据全满足仍只标 UNVERIFIED
  （Bullet 穿透 UNAVAILABLE），C07 最高 DATA-ONLY。
- 物理参数/分组/冲量/质量/冷却未改。Node 仅 NODE-TESTED；
  Creator/Bullet 须用户 Windows 复测（SettlementRoot 挂
  CollisionSettlementScene，约25秒，日志应含
  `clampInternalTarget=0.015` 与 `internalTargetFix=true`）。
