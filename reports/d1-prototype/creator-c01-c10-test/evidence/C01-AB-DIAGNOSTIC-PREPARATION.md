# C01 A/B 地面接触对照诊断准备（2026-12-14）

依据 e9de6b4d 实测日志、0bad22d5 根因分析、540ba80f A/B 实验
设计。只观察：不修复限位、不宣布 C01 通过、不改正式工程/
C11/C12、不改 C01 阈值/质量/冲量/摩擦/阻尼/分组。

## 新增/修改文件
- 新增 assets/scripts/ABContactDiagnosticScene.ts
  （runId=C01-AB-2026-12-14-01，独立组件，挂载它代替
  CollisionSettlementScene 运行；原脚本一字未改，哈希与上版
  SHA256SUMS 一致 4b577742...）。
- DIAGNOSTIC-GUIDE.md 增 A/B 运行步骤与预期日志字段；
  README.md 增 A/B 节。SHA256SUMS.txt 随更新。

## 实验设计（单变量=地面接触）
- A 组：羊静置地面，沉降 120 步后实验 60 步，接触须全程
  （事件或几何 gapY<=0.002），否则 INVALID-A。
- B 组：羊悬空 y=6.65（底面高 6.0m），保留重力，实验 60 步
  自由下落约 4.9m 仍不触地；若触地 INVALID-B 数据作废。
- 两组相同：初速 vx0=+0.0006、每步 targetVx=-0.001（保留 vy）、
  FIXED=1/60、羊胶囊 r0.35/cylH0.6/质量5/angularDamping0.9、
  地面 30x1x12 STATIC、分组掩码 ground1/6 sheep2/9、调用顺序
  写线速度→写角速度→sync→step(FIXED,FIXED,1)→emit。未设物理
  材质（与 C01 同为引擎默认），摩擦/阻尼两组一致；无箱子，
  掩码保持 C01 原值。
- 每步记录：velBeforeSet、targetVx、velImmediateReadBack、
  velBeforeStepAfterSync、velAfterStepBeforeEmit、velAfterEmit、
  dxSheep、impliedVx、implied 与旧速/target 差、gapY、接触
  事件计数（enter/stay/exit）与几何接触、writeSeqLinear/Angular、
  overwriteSuspect。组汇总 AB-GROUP-SUMMARY 含有效性与均值差。

## 自查证据
- TypeScript 转译语法诊断：AB 与原脚本均 0（EXIT=0，
  非 Creator 编译）。
- Node 重跑 pass=47 fail=0 EXIT=0（仅 NODE-TESTED，
  不验证 Bullet 时序），日志 evidence/node-test-2026-12-14.log。
- 原 CollisionSettlementScene/SettlementLedger/DiagLog 哈希与
  上版一致，证明 C01/C07 逻辑与参数未动；CLAMP_GAP=0.02。
- ZIP 解压 sha256sum -c 全 OK（见一致性说明新 SHA）。

## 证据状态
已静态检查=是；已 Node 测试=是；已 Creator 运行=否；
已 Bullet 实测=否。C01 仍 UNVERIFIED（Bullet 穿透
UNAVAILABLE），C07 最高 DATA-ONLY。待审查后用户 Windows
运行 A/B 一次，回传 Console 全日志+截图再判读甲/乙机制。
