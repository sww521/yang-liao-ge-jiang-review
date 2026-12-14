# C01 真实物理时序诊断指南（只观察，不修复）

运行 ID：`C01-DIAG-2026-12-14-01`。本版只在
`CollisionSettlementScene.ts` 增加只读采样与缓冲日志；冲量、质量、
摩擦/阻尼、速度、限位算法、羊箱分组、Trigger 结构、判定逻辑
均未改。`scriptGeomIntrusion` 是 Node 坐标几何量（脚本限位下），
**不是 Bullet 真实穿透**；Bullet 穿透证据仍 UNAVAILABLE，
C01 仍 UNVERIFIED，C07 最高 DATA-ONLY。

## 运行步骤（Creator 3.8.6 + Bullet，用户 Windows 执行）

1. 解压 `creator-c01-c10-test.zip`，Creator 打开
   `creator-c01-c10-test` 文件夹（不要打开正式工程）。
2. 「项目 → 项目设置 → 功能裁剪」确认物理后端 Bullet。
3. Assets 右键 scenes → 新建 → Scene，双击打开；层级面板右键
   创建空节点改名 `SettlementRoot`；选中它，把
   `CollisionSettlementScene` 拖到右侧属性面板下方空白处。
4. 打开底部 Console，点顶部 ▶ 预览，什么都别点，自动跑
   C01（360 步）再跑 C07 六组，约 25 秒。
5. Console 出现 `[DONE]` 后：截预览画面图；Console 全选复制，
   粘贴存成 `.txt` 文件，截图+日志一起回传。红字报错原样截图，
   不要改代码。

## 编号约定（重要）

- `diagStep=k`：正在执行的物理步。事件在 `emitEvents()` 内触发，
  此时 `simStep` 尚未自增，事件行 `simStep=k`。
- 步末行（STEP-C01 / DIAG-VEL-TIMING）`simStep=k+1`。
- DIAG 行在 C01 期间缓冲、C01 判定前统一刷出（避免每步控制台
  开销影响时序）；行内 `diagStep` 是事件步，行首时间戳是刷出
  时间，不要用时间戳对步。

## 关键日志（格式示例，非实测结果）

```
[DIAG-HEADER] runId=C01-DIAG-2026-12-14-01 diagStep=0 ... observeOnly=true clampGap=0.02 ...
[DIAG-WRITERS] ... writers=[resetFixture...|processPending:box.applyImpulse|runSimStep:sheep.setPosition-clamp... + setLinearVelocity + setAngularVelocity|PhysicsSystem.step...] otherScriptsWritingVelocity=none-found
[DIAG-VEL-TIMING] runId=... diagStep=79 simStep=80 event=velocity-timing-chain+step-end sheepPos=... boxPos=... sheepVel=... boxVel=... limitX=... distToLimit=... scriptGeomIntrusion=... clampBranch=two-step-lookahead-cap penPre=... predPenIfOldVel=... predPenIfTargetVel=... actualPen=... overlap=... writeSeqLinear=... sheepPosEntry=... clampTeleportDx=... nextPreVel=... overwriteSuspect=false velBeforeSet=... targetVel=... velImmediateReadBack=... velAfterAngularSet=... velBeforeStepAfterSync=... velAfterStepBeforeEmit=... velAfterEmit=... dxSheepPostClamp=... impliedVx=... dxMinusTargetDt=... dxMinusOldVelDt=...
[DIAG-TRIGGER] ... event=trigger-enter ... overlapNow=false ... note=trigger-enter-is-not-geometric-overlap
[DIAG-OVERLAP] ... event=geometric-overlap-first-true ...
[DIAG-EXCEED] ... event=first-exceed-clamp-gap clampGap=0.02 diagStep=... pen=...
[DIAG-MAX] runId=... maxPen=... firstExceedDiagStep=... diagStep=... clampBranch=... impliedVx=...
[VERDICT] C01 = FAIL/UNVERIFIED (...)   <- 原判定逻辑不变
[DONE] C01:... C07:DATA-ONLY/UNVERIFIED ...
```

## 一次运行回答什么

- A 速度是否延迟：比 `velBeforeSet/targetVel/velImmediateReadBack/
  velBeforeStepAfterSync` 与 `impliedVx=dxSheepPostClamp/dt`、
  `dxMinusTargetDt/dxMinusOldVelDt`。回读值≠实际积分速度，
  以实际位移反推为准。注意地面摩擦/接触也可能改变步内速度，
  须结合 `velAfterStepBeforeEmit` 判断，不能只看一处。
- B 谁覆盖速度：`DIAG-WRITERS` 静态清单 + `writeSeq*` 实际写入
  顺序 + `overwriteSuspect`（步间无写入却速度/位置突变）。
  静态审计：只有 CollisionSettlementScene 写速度
  （resetFixture 阶段前、processPending 箱冲量、runSimStep 羊
  线/角速度与钳制传送）；DiagLog/SettlementLedger 不写。
- C 箱运动与预测：每步 `boxPos/boxVel/dxBox/impliedBoxVx` 与
  `predPenIfOldVel/predPenIfTargetVel/actualPen` 对照。
- D Trigger 与重叠时差：`DIAG-TRIGGER`（enter/首次 stay/exit，
  带坐标与 overlapNow）对 `DIAG-OVERLAP`（几何重叠建立/中断）
  与每步 `overlap/contactStage/stayCount`。
- E 最大侵入步与机制：`DIAG-MAX-NEW`（pen>0 的新最大值）、
  `DIAG-EXCEED`（首次 >0.02）、`DIAG-MAX` 汇总，含该步
  clampBranch、设置前后速度、impliedVx、箱位移与两种预测。

## 证据状态

- 已静态检查：是（转译语法诊断 0；写入者 grep 审计；diff 核对
  常量/判定未改）。
- 已 Node 测试：是（SettlementLedger 47/47，仅 NODE-TESTED，
  不验证 Bullet 时序）。
- 已 Creator 运行：否（须用户 Windows 执行）。
- 已 Bullet 实测：否（同上；本指南不声称已实测）。
