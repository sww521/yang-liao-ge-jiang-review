# 报告110 C′ Creator E3 重测日志分析与接触事件派发修正

- 任务：YLJ-CPRIME-CREATOR-E3-001（基线 `b64d60ee09e7c51ccf63f5c05c2a4d42d675388d`，报告109 修复包重测）
- 日期：2026-12-21，用户亲测回传自动下载日志
- 结论：**三组全部跑完（660 STEP、3 RUN-END、PREP-DONE aborted=false），但接触事件零派发，M5 爆发被拒、Support 未测到，本轮不通过、不自宣；已最小修正隔离适配层，待用户用新包重测。**

## 一、原始证据

- 日志归档：`reports/YLJ-MOTION-L1/raw/110-CPRIME-E3-PREP-001-log.txt`
- 1148461 字节，668 行，SHA256 `7843cea12d001a58c23601aeb670aafac1bd931ad86bea13b6a7cf969e4a2989`
- payload（EXPORT-SHA256 行之前）1148356 字节，独立重算 SHA256 `74cb25e26f7900b52860ce303fd79d6dce20f18a7fc03f08915b5542ee04e06b`，与日志内 EXPORT-SHA256 一致，自动下载证据链成立（Blob 同进程读回 ≠ 真实持久化独立读回，仍 UNVERIFIED）。
- 构成：PREP-STANDBY 1、RUN-BEGIN 3、STEP 660（A 140 / B 220 / C 300）、RUN-END 3、PREP-DONE 1、EXPORT-SHA256 1。无 CONTACT、无 CONTACT-UNREGISTERED、无 FAIL-SEAL、无 RUN-FAILED。

## 二、逐组判定

### A-m5（140 步）：FAIL（爆发未触发）
- 全程 Move，唯一动作事件 step30 `burst-rejected / air-burst-forbidden`：第30步正向输入与 burst=true 时序正确（FIX-001 H1 成立），但 grounded 取自 supportValid，全程无接触事件 → supportValid 恒 false → 爆发被拒，lockedDir/Recover 无证据，H3 未满足。
- 物理本身在动：x 0.007→1.921，vel.x 峰值约 3.19；y 1.05 缓降至 0.65（离开平台后落地面顶 resting，底面 0.65-0.65=0），证明求解与摩擦真实发生，只是接触回调未派发。

### B-m6（220 步）：生命周期证据成立，物理抵抗未测
- 转移 Move→Brace@10、→Move@90、→Brace@92、→Move@160；pending-create@92、pending-direction-update@93/94、pending-activate@95（旧 Guard 94 终止，严格 T+1 成立）。
- Guard 贡献：step10 起 vec(-4,0)、回中 step40–59 vec(0,0) 零贡献、step60 起 vec(4,0)、淡出权重 4→3→2→1（step90–93）、新 Guard step95 起 vec(0,-4)、step120 起 vec(0,4)、step160 起淡出；guards=2、guardTerminal=2、ledger/contact/supportReplay validate 全 complete。
- 但无外部冲量、output 全程 0、位置恒 (0,1.05,0)：只证明 Guard 生命周期与账本，物理抵抗效果未测，不得扩大结论。

### C-support（300 步）：FAIL（支撑未测到）
- supportValid 0/300、contactState 全 none、supportVel 全零，H5 未满足。
- 角色仍被平台摩擦带动：x 0.002→3.725、vel.x 约 0.77，平台驶离后 y 降至 0.785 下落中——物理接触真实存在，事件未派发。

## 三、根因（已定位，非推测）

适配层手动步进只调 `PhysicsSystem.instance.step(1/60)`，漏了接触事件派发。autoSimulation=false 时，`step()` 只推进求解，onCollisionEnter/Stay/Exit 须随后显式 `emitEvents()` 派发、`syncAfterEvents()` 同步变换——旧夹具 FixtureMain 每步正是 step→emitEvents→syncAfterEvents（其注释明示 manual step 只转发 world、节点同步在 postUpdate 管线 emitEvents→syncAfterEvents，手动步进须复刻）。PREP 适配层漏掉后两步，故三组零 CONTACT、supportValid 恒 false、grounded 恒 false 连带 A 爆发被拒。核心三模块无问题、零改。

E2 未拦住的原因：Node 假 PhysicsPort 的 stepPhysics 直接模拟接触回调，不经过 cc PhysicsSystem 派发管线；静态检查此前未覆盖 emitEvents。本轮补两项静态检查防回归。

## 四、最小修正（仅隔离适配层，核心三模块零改）

- `CocosBulletCPrimeAdapter.ts` stepPhysics 改为 step(1/60) → emitEvents() → syncAfterEvents()（typeof 守卫，与 FixtureMain 先例一致）。
- `tests/static-check-prep.mjs` 新增 `emit-events-after-manual-step`、`sync-after-events`（25→27 项），manual-step 检查同步新写法。
- 未改 ActionManager/MotionCPrime/SupportContactAdapter、参数、冻结规则、正式工程。

## 五、回归（Node 实跑，原始输出 `reports/YLJ-CPRIME-E3-PREP-001/raw/110-e3fix2-e2-raw.txt`，1021 行）

PREP E2 14/14、PREP STATIC 27/27、FIX004 19/19、FIX003 37/37、FIX002 62/62、M5M6 77/77、C′基础 272/272、C′E2 45/45、L1 510/510、Fixture 78/78、Guard Isolation 14/14、Static 58/58，全部 exit=0，无减少。E2 通过 ≠ Creator 实测通过。

## 六、新包与下一步

- 新 ZIP：48260 字节，SHA256 `064788ede56c7734a0ad6b6a00a373867bfb52eb43b3af7e708f305474dc23b9`，已入仓核对：文本段 `6c85db694ade7f67690028ee61cf423128e01e95`、ZIP入仓 `9e9cc34b7da206bbbf6b2cbdef6167bd412df4dc`，远端blob `1fe438f39376306f997e955ede78344a70fae9ad`与本地git hash-object一致、逐字节一致，最终HEAD以状态同步提交为准。
- 用户重测：删旧工程文件夹、新文件夹解压新包、导入、打开 CPrimePrep 场景、编辑器预览、STANDBY 按一次 G、等自动下载日志回传；另请在项目设置确认物理引擎=Bullet 并截图（H1 仍 UNVERIFIED）。
- 未验证不跨级：Bullet 后端、650ms、UUID 跨运行、真实持久化独立读回继续 UNVERIFIED；整体 E3 未验证、胜 B 未裁决、120/120 与 M10 CLOSED 保留；玩家可玩内容无新增。
- 停等 ChatGPT 独立复审与用户重测；不启动 111 轮、不宣称整体 E3/胜 B。
