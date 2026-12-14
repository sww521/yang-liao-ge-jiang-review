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
5. Console 出现 `[DONE]`/`[RUN-END]` 后：截预览画面图；只复制本次
   `[RUN-BEGIN]`..`[RUN-END]`（每行带唯一 runId）存成
   `creator-run-<runId>.log`，截图+日志一起回传。运行前先清空
   Console；不要全选累积日志、不要多次运行拼一个文件。红字报错原样截图，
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

## A/B 地面接触对照诊断（2026-12-14，runId=C01-AB-2026-12-14-01）

只观察，不修复限位，不宣布 C01 通过。单变量=地面接触：
A 组羊静置地面（先沉降 120 步，再实验 60 步）；B 组羊悬空
（保留重力，实验 60 步内若触地该组数据作废，日志标
INVALID-B-touched-ground-data-void）。两组相同：初速
vx0=+0.0006 m/s、每步 targetVx=-0.001 m/s、FIXED=1/60、羊
胶囊/质量 5/angularDamping 0.9、地面、分组掩码（ground 1/6、
sheep 2/9）、调用顺序（写线速度→写角速度→sync→step→emit）。
未设物理材质（与 C01 夹具同为引擎默认），摩擦/阻尼数值两组
一致。本场景无箱子（与接触问题无关），掩码保持 C01 原值。

### 运行步骤（与上相同，只换挂载脚本）

1. 解压新 ZIP 到新文件夹，Creator 3.8.6 打开该文件夹，
   确认物理后端 Bullet（不要打开正式工程）。
2. Assets 右键 scenes → 新建 → Scene，双击打开；层级面板右键
   创建空节点改名 `ABRoot`；选中它，把
   `ABContactDiagnosticScene`（不是 CollisionSettlementScene）
   拖到右侧属性面板下方空白处。
3. 打开底部 Console 并清空，点顶部 ▶ 预览，什么都别点。
   自动跑 A 沉降+实验、B 实验，共 240 步，约 5 秒。
4. Console 出现 `[AB-DONE]`/`[RUN-END]` 后：截预览画面图；只复制
   本次 `[RUN-BEGIN]`..`[RUN-END]` 存成 `creator-run-<runId>.log`
   回传，不要全选累积日志。红字报错原样截图，
   不要改代码。

### 预期日志字段（格式示例，非实测）

```
[C01AB][AB-HEADER] runId=C01-AB-2026-12-14-01 vx0=0.0006 targetVx=-0.001 expSteps=60 ... sheepMassReadBack=5 ...
[C01AB][AB-STEP] runId=... group=A diagStep=... expStep=0 velBeforeSet=(0.000600,...) targetVx=-0.001000 velImmediateReadBack=... velBeforeStepAfterSync=... velAfterStepBeforeEmit=... dxSheep=... impliedVx=... impliedMinusOldVx=... impliedMinusTargetVx=... gapYAfter=... contact=true contactEnter=... contactStay=... writeSeqLinear=... overwriteSuspect=false ...
[C01AB][AB-GROUP-SUMMARY] group=A validity=VALID-contact-throughout meanImpliedMinusOldVx=... meanAfterStepMinusTargetVx=...
[C01AB][AB-GROUP-SUMMARY] group=B validity=VALID-no-contact-throughout ...
[C01AB][AB-DONE] ... c01Verdict=NOT-DECLARED-HERE observationOnly=true
```

判读：B 组步后速度被拉向 target 而 A 组不被拉 → 支持地面
接触/摩擦假设；两组都不被拉 → 指向写入/步进时序；两组
impliedVx 都等于设置前旧速度 → 位置积分使用写前速度，
与摩擦无关。回读值≠实际积分速度，以 impliedVx 为准。
证据状态：已静态检查/Node 测试见准备报告；Creator/Bullet
未实测，须用户 Windows 运行回传。
