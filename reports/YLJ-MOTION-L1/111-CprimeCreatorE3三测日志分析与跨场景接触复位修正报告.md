# 报告111 C′ Creator E3 三测日志分析与跨场景接触复位修正

- 任务：YLJ-CPRIME-CREATOR-E3-001（基线 `bb29cc73be5b9e95483933634d0d2071bebaead7`，报告110 修复包重测）
- 日期：2026-12-21，用户亲测回传自动下载日志
- 结论：**接触事件派发已成立，A-m5 爆发/Recover、B-m6 Guard 生命周期证据成立；C-support 因跨场景残留接触 orphan-stay 全程、支撑未测到，本轮仍不通过、不自宣；已最小修正隔离适配层场景间复位，待用户用新包重测。**

## 一、原始证据

- 日志归档：`reports/YLJ-MOTION-L1/raw/111-CPRIME-E3-PREP-001-log.txt`
- 1389798 字节，1327 行（末行无换行），SHA256 `6efff3efda26f0f866f9e13c216f0f7e18cd30c558ad16f3a87c0c6ee110fb99`
- payload（EXPORT-SHA256 行之前）1389693 字节，独立重算 SHA256 `5b9165cc46f3e86711f3b277ec483fe0472e3bc986f7ad3fb1f9cd0a9c3bf687`，与日志内 EXPORT-SHA256 一致，自动下载证据链成立（Blob 同进程读回 ≠ 真实持久化独立读回，仍 UNVERIFIED）。
- 构成：PREP-STANDBY 1、RUN-BEGIN 3、STEP 660（A 140 / B 220 / C 300）、CONTACT 564、CONTACT-UNREGISTERED 94、RUN-END 3、PREP-DONE 1（aborted=false）、EXPORT-SHA256 1。无 RUN-FAILED、无 FAIL-SEAL。

## 二、逐组判定

### A-m5（140 步）：爆发/Recover 证据成立（收敛退出未测到）
- 接触真实派发：enter@1（法线约 [0,1,0]）、stay 40、exit@39、侧面 enter@59（法线约 [1,0,0]，support 正确判 invalid-contact-normal 3 步）、exit@63；supportValid 39 步。地面接触 93 条 CONTACT-UNREGISTERED 如实记录、未喂适配器。
- step30 正向输入触发 Burst、lockedDir=(1,0)；step31 起反向输入，Burst 5 步（30–34）lockedDir 恒 (1,0)、target (9,0)，vel.x 3.18→4.47；step35 burst-max-steps 进 Recover、target (0,0) 减速；角色已越过平台边缘（x≈1.61，平台半宽 1.5）、step40 起 support 解除清零（no-real-contact）、下落中 Recover 于 step45 以 timeout 退出回 Move（recover-exit-timeout，vel.x 仍约 2.25）。
- 即：方向锁定、反向输入不改锁定、Recover 双出口中的超时出口均有 Creator 真实证据；收敛出口本轮未触发，记 UNVERIFIED，不得冒充。ledger/contact/supportReplay validate 全 complete，entry 140/140 complete、唯一 writer cprime-controller。

### B-m6（220 步）：Guard 生命周期证据成立，物理抵抗未测
- 接触 enter@1、stay 219，supportValid 219/220（step1 为 pre-step 无接触，时序正确）。
- 转移 Move→Brace@10、→Move@90、→Brace@92、→Move@160；pending-create@92、pending-activate@95 严格 T+1；贡献 step10 vec(-4,0)、回中 step40–59 vec(0,0) 零贡献、step60 vec(4,0)、淡出、step95 新 Guard vec(0,-4)、step120 vec(0,4)、step160 起淡出；guards=2、guardTerminal=2，ledger/contact/supportReplay validate 全 complete。
- 但无外部冲量、位置恒 (0,1.05,0)：只证明 Guard 生命周期与账本，物理抵抗效果未测，不得扩大结论。B 结束时角色仍站平台接触中——正是 C 组 orphan 的来源。

### C-support（300 步）：FAIL（支撑未测到）
- CONTACT 300 条全为 stay 且 result ok=false / orphan-stay，无 enter；supportValid 0/300、supportVel 全零；contact validate incomplete（300 条 anomaly）、supportReplay incomplete。
- 物理本身真实：平台恒速驱动下角色被摩擦带动 x 0.002→3.725、vel.x 约 0.773 平台随行段稳定，orphan stay 中 platformVel 读回约 (1,0)——平台速度读取成立，只是接触身份链断裂，H5 未满足。

## 三、根因（已定位，非推测）

场景间只做了位置/速度复位（setPosition+syncSceneToPhysics），没有物理分离。B 结束时角色与平台的接触对仍存续；C 新建 PrepDriver/SupportContactAdapter 后，Bullet 对既有接触对只派发 stay、不补 enter，新适配器无 enter 记录 → 每条 stay 判 orphan-stay、support 永不成立。A→B 未中招是因为 A 结束时平台接触早已 exit（@63）、角色在地面上，B 起始 placement 产生新 enter。核心三模块无问题、零改；orphan 拒绝本身是既定防毒化规则正确工作，不得放宽。

E2 未拦住的原因：Node 假 PhysicsPort 每场景独立模拟 enter，不存在跨场景接触对残留；静态检查此前未覆盖场景间复位。本轮补两项静态检查防回归。

## 四、最小修正（仅隔离适配层，核心三模块零改）

- `CocosBulletCPrimeAdapter.ts` 新增 `resetContacts()`：每场景开始先 driver=null、resetting=true，把角色抬到 y=3 并手动步进两步（step→emitEvents→syncAfterEvents，抽为 `rawStep()` 共用）让旧接触真实 exit，再放回 (0,1.05,0) 同步，resetting=false 后才建新 driver，使 step1 产生真实 enter。复位期接触事件只记 `RESET-CONTACT`、不喂任何 driver，证据不隐藏。
- `tests/static-check-prep.mjs` 新增 `reset-separation`、`reset-events-not-fed`（27→29 项）。
- 未改 ActionManager/MotionCPrime/SupportContactAdapter、参数、冻结规则、正式工程；未放宽 orphan 判定。

## 五、回归（Node 实跑，原始输出 `reports/YLJ-CPRIME-E3-PREP-001/raw/111-e3fix3-e2-raw.txt`，1023 行）

PREP E2 14/14、PREP STATIC 29/29、FIX004 19/19、FIX003 37/37、FIX002 62/62、M5M6 77/77、C′基础 272/272、C′E2 45/45、L1 510/510、Fixture 78/78、Guard Isolation 14/14、Static 58/58，全部 exit=0，无减少。E2 通过 ≠ Creator 实测通过，复位逻辑本身待 Creator 重测验证。

## 六、新包与下一步

- 新 ZIP：48624 字节，SHA256 `3789189a45a7c205ff212d43ef87bbacf4a9ec8cbd52c68bd2af8dab0c88f984`，25 条目顶层文件夹；ZIP 已入仓核对（文本段 `a6c8072583dbff70efe005ede86d9c43370f1570`、ZIP入仓 `b69276c799e705ab73d6e35f694b589d93f299ea`，远端blob `091255c5a4e51ef9452b32161ea5bf29ae5d45ab`与本地git hash-object一致、逐字节一致，最终HEAD以状态同步提交为准）。
- 用户重测：删旧工程文件夹、新文件夹解压新包、导入、打开 CPrimePrep 场景、编辑器预览、STANDBY 按一次 G、等自动下载日志回传；另请在项目设置确认物理引擎=Bullet 并截图（H1 仍 UNVERIFIED，本轮日志 bulletBackend 仍为 UNVERIFIED 标记）。
- 未验证不跨级：Bullet 后端、650ms、UUID 跨运行、真实持久化独立读回、Recover 收敛出口、B 物理抵抗继续 UNVERIFIED；整体 E3 未验证、胜 B 未裁决、120/120 与 M10 CLOSED 保留；玩家可玩内容无新增。
- 停等 ChatGPT 独立复审与用户重测；不启动 111 轮、不宣称整体 E3/胜 B。
