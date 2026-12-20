# API 核对与时序说明（YLJ-CPRIME-E3-PREP-001）

## 真实接口依据（既有实证，非猜测）
- 接触回调：角色 CapsuleCollider 上 `cap.on('onCollisionEnter'/'onCollisionStay'/'onCollisionExit')`，旧工程 CPrimeE3Main 已用三回调跑通 M7-platform 六轮。
- 法线：`e.contacts[0].getWorldNormalOnA(out)` / 接触点 `getWorldPointOnA(out)`；IContactEquation 无 `.normal` 属性（报告92根因、报告93实证，self=角色时 rawOnA 为平台→角色方向，站顶面 y>0）。
- 物理配置：`PhysicsSystem.instance.autoSimulation=false` + 显式 `PhysicsSystem.instance.step(1/60)` 手动步进（旧 FixtureMain manual 路径先例）；`syncSceneToPhysics()` 平台摆位后同步（M7 六轮先例）。
- 写入：`rb.applyForce(Vec3)` 唯一控制写入点（旧工程先例）；平台 `setLinearVelocity`+`setPosition`+sync 恒速驱动（M7 先例）。
- 日志：Blob 自动下载 + 真实 SHA256 + 同进程读回（旧工程先例，用户立规标配）。
- Bullet 后端：包内无 settings 声明，文件层 UNVERIFIED；指南要求打开后在项目设置人工确认并记录，RUN 日志含 physicsReadback。
- 核心三模块 import 带 `.ts` 后缀（Node 风格，type-only）：Creator 能否解析 UNVERIFIED；核心文件逐字节未改，导入报错须停下报告，不得默默改核心。

## 每步时序（PrepDriver.step）
读输入 → tryBurst/updateBrace（同一步 snapshot 前，ActionManager 唯一权威）→
SupportContactAdapter.snapshotFor(s) pre-step（只读 callbackStep<s）→ am.snapshot(s) →
读 Rigidbody 世界系真实速度 → MotionCPrime.step → Recover 反馈 am.feedback →
唯一 applyForce(output×mass) → 平台驱动 → PhysicsSystem.step(1/60) 求解（接触回调登记 callbackStep=s）→ emit STEP。
velReal 传世界系，C′内部算 relativeVel，不预减 supportVel（防双减）。
grounded 取上一步 supportValid（真实接触，滞后一步，口径已记录），不用几何 hack。
650ms：不实施，cooldownReady 布尔恒真并在 RUN-BEGIN 标注 UNVERIFIED。
