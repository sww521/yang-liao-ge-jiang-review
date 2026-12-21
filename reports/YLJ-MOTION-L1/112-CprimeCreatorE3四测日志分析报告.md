# 报告112 C′ Creator E3 四测日志分析

- 任务：YLJ-CPRIME-CREATOR-E3-001（基线 `e373f8db1111086bdf3ddb8bd10fa4f04c1fd9c1`，报告111 修复包重测）
- 日期：2026-12-21，用户亲测回传自动下载日志
- 结论：**A-m5、B-m6、C-support 三组证据全部成立，场景间物理分离复位修正验证有效；本轮隔离 E3 覆盖范围内无 FAIL。仍不自宣整体 E3 通过，停等 ChatGPT 独立复审。**

## 一、原始证据

- 日志归档：`reports/YLJ-MOTION-L1/raw/112-CPRIME-E3-PREP-001-log.txt`
- 1436538 字节，1328 行（末行无换行），SHA256 `b4a136dcd211e95ae65bc1f0068ef042c49fd48a8eef578850c0a457371d9d4f`
- payload（EXPORT-SHA256 行之前）1436433 字节，独立重算 SHA256 `a17deaa62b9509c13be102140529610a2bec3ecf3c88981a08637ba23c30c3e8`，与日志内 EXPORT-SHA256 一致，自动下载证据链成立（Blob 同进程读回 ≠ 真实持久化独立读回，仍 UNVERIFIED）。
- 构成：PREP-STANDBY 1、RUN-BEGIN 3、STEP 660（A 140 / B 220 / C 300）、CONTACT 564、CONTACT-UNREGISTERED 93、RESET-CONTACT 2、RUN-END 3、PREP-DONE 1（aborted=false）、EXPORT-SHA256 1。无 RUN-FAILED、无 FAIL-SEAL、无 anomaly。
- 三组 RUN-END 的 ledger / contact / supportReplay validate 全部 complete；660 条 entry 全部 complete、唯一 writer `cprime-controller`。

## 二、逐组判定

### A-m5（140 步）：爆发/Recover 证据成立（收敛退出未测到）
- step30 正向触发 Burst、lockedDir=(1,0)；step31 起反向输入，Burst 5 步（30–34）锁定不变；step35 burst-max-steps 进 Recover，step45 recover-exit-timeout 回 Move。
- 接触 enter@1、exit、侧面接触 invalid-contact-normal 3 步正确拒绝；supportValid 39 步，接触解除后 support 清零（no-real-contact）。地面 93 条 CONTACT-UNREGISTERED 如实记录、未喂适配器。
- Recover 收敛出口本轮未触发，记 UNVERIFIED。

### B-m6（220 步）：Guard 生命周期证据成立，物理抵抗未测
- 接触 enter@1、stay 219，supportValid 219/220（step1 pre-step 无接触，时序正确）。
- 转移 Move→Brace@10、→Move@90、→Brace@92、→Move@160；pending-create@92、pending-activate@95 严格 T+1；guards=2、guardTerminal=2、contributions=153。
- 无外部冲量、位置恒定：只证明 Guard 生命周期与账本，物理抵抗效果未测，不得扩大结论。

### C-support（300 步）：支撑证据成立（本轮新闭合）
- 场景间复位生效：RESET-CONTACT 2 条真实 exit（A→B 地面、B→C 平台）只记录未喂 driver；C 组 step1 真实 enter、stay 299，orphan-stay 归零（报告111 为 300 条）。
- supportValid 299/300（step1 pre-step 无接触，时序正确）；supportVel 全程约 (1,0) 与 platformVel 读回一致，平台恒速驱动下角色被摩擦带动 x 0.002→3.725、vel.x 稳定约 0.773。
- C 组结束时仍在接触中（末步 y 下落至 0.785、平台边缘），无自然 exit，C 组接触解除清零未测到，记 UNVERIFIED（A 组已有 exit 后清零证据）。

## 三、与报告111 对照

| 项 | 报告111（三测） | 报告112（四测） |
|---|---|---|
| CONTACT | 564（C 组 300 orphan） | 564（全 ok，orphan 0） |
| C supportValid | 0/300 | 299/300 |
| C contact validate | incomplete | complete |
| RESET-CONTACT | 无（修正未验证） | 2 条真实 exit |
| A/B 证据 | 成立 | 成立（复现） |

## 四、未验证与边界（不跨级）

- Bullet 后端：用户 2026-12-21 回传项目设置截图（归档 `reports/YLJ-MOTION-L1/raw/112-bullet-backend-settings.jpg`，503382 字节，SHA256 `206fbc734526876bc96273772757bb2e2a64624e7f9ad35201d3ad34623c9b32`），功能裁剪 3D「物理系统」勾选且为「基于 Bullet 的物理系统」，H1 Bullet 后端确认闭合（日志内 bulletBackend 字段本身仍为 UNVERIFIED 标记，以截图为环境证据）。
- 650ms 真实计时、UUID 跨运行稳定性、真实持久化独立重启读回、Recover 收敛出口、B 物理抵抗、C 组接触解除清零：UNVERIFIED。
- 本轮无代码修改、无新包；被测包即报告111 ZIP（48624 字节，SHA256 `3789189a45a7c205ff212d43ef87bbacf4a9ec8cbd52c68bd2af8dab0c88f984`）。
- 整体 E3 未验证、胜 B 未裁决、120/120 与 M10 CLOSED 保留；玩家可玩内容无新增（地基验证层）。
- 停等 ChatGPT 独立复审；不启动 111 轮、不宣称整体 E3/胜 B、不接入正式工程。
