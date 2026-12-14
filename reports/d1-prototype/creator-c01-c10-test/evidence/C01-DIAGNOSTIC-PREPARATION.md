# C01 真实物理时序诊断版准备报告（只观察，不修复）

runId=`C01-DIAG-2026-12-14-01`。未推送；未运行 Creator；
未触碰正式工程 YLJ-001、C11/C12、旧沙盒。C01 仍 UNVERIFIED，
C07 最高 DATA-ONLY，Bullet 真实穿透 UNAVAILABLE，
scriptGeomIntrusion 不是 Bullet 穿透。

## 修改文件清单及原因

| 文件 | 修改 | 原因 |
|---|---|---|
| assets/scripts/CollisionSettlementScene.ts | 新增 DIAG-* 只读采样/缓冲日志 | 唯一代码修改；回答 A—E |
| DIAGNOSTIC-GUIDE.md | 新增 | 运行步骤、编号约定、关键日志格式、A—E 判读 |
| README.md | 追加诊断版一节 | 状态口径 |
| WINDOWS-OPEN-GUIDE.md | 追加第 11 条 | 诊断行自检、全日志回传 |
| SHA256SUMS.txt | 重算（13 项） | ZIP 内校验 |
| evidence/node-test-2026-12-14.log | Node 重跑刷新 | pass=47 fail=0 EXIT=0 |
| evidence/C01-DIAGNOSTIC-PREPARATION.md | 本报告 | 不在 ZIP 内 |

DiagLog.ts、SettlementLedger.ts、测试与配置未改（哈希与上一版一致：
DiagLog `7bb81e3d…`、SettlementLedger `c2faec15…`）。

## 诊断内容（一次运行回答 A—E）

- A 速度延迟：每 C01 步一条 DIAG-VEL-TIMING，含 velBeforeSet、
  targetVel、velImmediateReadBack、velAfterAngularSet、
  velBeforeStepAfterSync（同步后步前）、velAfterStepBeforeEmit、
  velAfterEmit、nextPreVel（下一步任何写入前）、dxSheepPostClamp、
  impliedVx、dxMinusTargetDt、dxMinusOldVelDt、
  dxMinusBeforeStepVelDt。回读≠积分速度，以位移反推为准；
  地面摩擦/接触为混杂因素，须结合步后速度判断，不预设延迟。
- B 覆盖者：DIAG-WRITERS 静态清单（grep assets/scripts 全部
  setLinearVelocity/setAngularVelocity/applyImpulse/setPosition）：
  仅 CollisionSettlementScene 写速度——resetFixture（阶段前清零）、
  processPending（箱 applyImpulse）、runSimStep（羊钳制传送→
  setLinearVelocity→setAngularVelocity，该顺序）；DiagLog/
  SettlementLedger 不写。实际写入以 writeSeq 编号记录
  （冲量/传送有 before/after 行，羊线/角速度记在 VEL-TIMING 行）；
  overwriteSuspect 标记步间无写入的速度/位置突变。
- C 相对位置：每步 sheepPos/boxPos/sheepVel/boxVel/limitX/
  distToLimit/scriptGeomIntrusion/penPre/predPenIfOldVel/
  predPenIfTargetVel/actualPen/dxBox/impliedBoxVx，同 diagStep 编号。
- D Trigger/重叠：DIAG-TRIGGER（enter/首次 stay/exit，带坐标、
  overlapNow、stayCountBeforeThisEvent）对 DIAG-OVERLAP
  （几何重叠建立/中断）与每步 overlap/contactStage/stayCount。
  编号：事件在 emitEvents 内触发时 simStep=diagStep，步末行
  simStep=diagStep+1。
- E 最大侵入：DIAG-MAX-NEW（pen>0 新最大值）、DIAG-EXCEED
  （首次 >0.02）、DIAG-MAX 汇总，含 diagStep、clampBranch
  （none/two-step-lookahead-cap/past-limit-pullback）、设置前后
  速度、impliedVx、箱位移、两种预测侵入。
- 日志缓冲：C01 期间 DIAG 行缓冲、判定前统一刷出，避免每步
  控制台开销改变帧时序；行内 diagStep 为事件步。

## 不改变物理行为的证据

与上一版 CollisionSettlementScene.ts（SHA256 `4da58235…`）diff：
删除行仅 4 行，均为等价改写——2 行 clampCount 赋值加分支标签、
setLinearVelocity 改传同值 diagTarget=Vec3(driveVx,sv.y,0)、
sync/step/emit 一行拆三行（顺序不变，中间只读采样）。
常量未改：FIXED=1/60、分组 1/2/4/8、羊速 2、箱质量 1、冲量 1、
CLAMP_GAP=0.02、羊质量 5、angularDamping 0.9、冷却 650ms；
限位公式、判定 scriptOk、VERDICT 逻辑未改。新增代码只读
getLinearVelocity/worldPosition 并写日志数组。

## 自查结果

- TypeScript transpileModule 语法诊断 0（EXIT=0；非 Creator 编译，
  cc 类型未验）。
- Node tests/settlement-ledger-test.mjs 重跑 pass=47 fail=0
  EXIT=0（仅 NODE-TESTED，不验证 Bullet 时序）。
- ZIP 解压 sha256sum -c 13 文件全 OK（EXIT=0）；解压目录与
  工程目录 ZIP 内文件逐一一致（diff 仅工程内历史 evidence 报告，
  不在 ZIP 内，预期）。
- 自查修正：钳制传送位移单列 clampTeleportDx/dxSheepTotalFromEntry；
  DIAG-STEP 与 VEL-TIMING 合并减日志量；Trigger 只记羊侧单向
  防双份；stayCount 标注为事件前计数。

## ZIP 与哈希

- creator-c01-c10-test.zip：32599 字节，
  SHA256 `2eee9e572bac2bb87ccceb55d6b5c8a029f342aa554b7dc27f15fa0b6171a262`，
  内含 14 文件（13 清单文件 + SHA256SUMS.txt），清单见 ZIP 内
  SHA256SUMS.txt（逐文件哈希）。
- CollisionSettlementScene.ts SHA256
  `4b57774294cec585466faf2cf01213b1eaf028b2ddd3da6a7a64030e72c70028`；
  DIAGNOSTIC-GUIDE.md `a2eea9c9…`。

## 证据状态

| 项 | 状态 |
|---|---|
| 已静态检查 | 是（转译诊断 0、写入者审计、diff 核对） |
| 已 Node 测试 | 是（47/47，NODE-TESTED） |
| 已 Creator 运行 | 否（须用户 Windows 执行） |
| 已 Bullet 实测 | 否（同上） |

待批准推送后停等 ChatGPT 审查；审查批准后用户按
DIAGNOSTIC-GUIDE.md 运行一次并回传 Console 全日志+截图，
再据实测回答 A—E，未经授权不进入正式修复。
