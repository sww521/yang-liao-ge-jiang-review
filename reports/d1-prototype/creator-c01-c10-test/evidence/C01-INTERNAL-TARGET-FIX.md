# C01 内部目标 0.015 修复（2026-12-14，待 Creator 复测）

## 依据（实测事实）
- 诊断实测（日志 Commit e9de6b4d）：限位瞄准 CLAMP_GAP=0.02 时
  scriptGeomMaxIntrusion=0.020107，creep 超出 0.000107m，C01 FAIL；
  sustained=true，持续接触已成立。
- A/B 对照 run-02（用户 Windows 实测）：A 组地面接触
  validity=VALID-contact-throughout，步后速度始终约 -0.000028
  （target -0.001 被地面接触/摩擦吞掉）；B 组悬空
  validity=VALID-no-contact-throughout，步后速度 -0.000998
  正常响应 target。位置按写前速度积分。

## 修改（仅 CollisionSettlementScene.ts + 说明文档）
- 新增 `CLAMP_INTERNAL_TARGET = 0.015`；控制限位
  `limitX = boxX - 0.4 - 0.35 + CLAMP_INTERNAL_TARGET`，
  诊断 `diagLimitX` 同步为控制限位。两步前瞻与越限拉回
  （> limitX + 1e-4 拉回跟随）逻辑不变，只是瞄准点内收 5mm。
- 日志新增 `internalTargetFix=true`、`clampInternalTarget=0.015`
  （DIAG-HEADER/PHASE/STEP-C01/DIAG-MAX/VERDICT），便于复测确认
  跑的是修复版；DIAG-EXCEED 仍以 >CLAMP_GAP 触发。
- 顺带修正不准确注释（冲量候选=1，非"lowered 3->1"），参数未变。
- README/WINDOWS-OPEN-GUIDE 同步修复说明与复测步骤。

## 不变项（冻结）
- 判定标准 `scriptGeomMaxIntrusion <= CLAMP_GAP (0.02m)` 不放宽，
  不删任何失败条件；脚本判据全满足仍只标 UNVERIFIED
  （Bullet 真实穿透 UNAVAILABLE），不得判 PASS。
- 羊速2/箱质量1/冲量1/冷却650ms/分组掩码/Trigger 结构未改；
  C07 逻辑未改，最高 DATA-ONLY；正式工程/C11/C12 未触碰。

## 自查证据
- diff 核对：代码改动仅内部目标常量、limitX/diagLimitX 瞄准点、
  日志字段与注释；判定行 `<= CLAMP_GAP` 原样保留。
- TypeScript 转译诊断 4 脚本均 0 错误（非 Creator 编译）。
- Node 重跑 pass=47 fail=0 EXIT=0（仅 NODE-TESTED，
  日志 evidence/node-test-2026-12-14.log）。
- ZIP 41679 字节，SHA256
  0e55ec952e9d70bdb166b6687ae74117f930dc980ee288d8d4ee067e4984fef3；
  15 文件，解压 sha256sum -c 14 文件全 OK。
- CollisionSettlementScene.ts SHA256
  893ffedfcc15ac3ccbf4b306156876ffea61119986c4e979762e3862a7d13d5d。

## 复测（用户 Windows，Creator 3.8.6 + Bullet）
解压新 ZIP 到新文件夹 → Creator 打开 → 确认 Bullet →
Assets 新建 Scene 双击打开 → 空节点 SettlementRoot →
拖 CollisionSettlementScene 到右侧面板 → Console 清空 →
点 ▶ 约25秒等 DONE → 截图 + Console 全日志回传。
预期：日志含 internalTargetFix=true、clampInternalTarget=0.015；
scriptGeomMaxIntrusion 预期约 0.0151（内部目标+creep 量级），
须以实测日志为准，不预先宣布通过。

## 证据状态
已静态检查=是；已 Node 测试=是（NODE-TESTED）；
已 Creator 运行=否；已 Bullet 实测=否（本修复版未实测）。
C01 仍 UNVERIFIED，C07 最高 DATA-ONLY。
