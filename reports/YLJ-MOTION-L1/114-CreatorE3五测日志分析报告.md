# 报告114 C′ Creator E3 五测日志分析（FIX-002 新包亲测）

- 任务：YLJ-CPRIME-CREATOR-E3-001-FIX-002（基线 `54fe1134406a27b4366bb212f5e6d04da8a72d32`，报告113 新包重测；被测 ZIP 49368 字节，SHA256 `20f690011a208ac00a5e4928267ffb2c2635ffb47bcf21d026ad67a711bedc28`）
- 日期：2026-12-21，用户亲测回传自动下载日志
- 结论：**真实 applyForce 逐歩账本成立（H6 缺口闭合），A/B/C 三组证据复现成立；本轮隔离 E3 覆盖范围内无 FAIL。仍不自宣整体 E3 通过，停等 ChatGPT 独立复审。**

## 一、原始证据

- 日志归档：`reports/YLJ-MOTION-L1/raw/114-CPRIME-E3-PREP-001-log.txt`
- 1535773 字节，1988 行，SHA256 `992704b3a04aa60d03fced515406a850f0b21d709f2ea9e0a2b2acbf730f9560`
- payload（EXPORT-SHA256 行之前各行以 `\n` 连接）独立重算 SHA256 `a646ab3419d61298412a0f1ef382260d4c952536e56f5448b2e16feef0fb962a`，与日志内 EXPORT-SHA256 一致，自动下载证据链成立（Blob 同进程读回 ≠ 真实持久化独立读回，仍 UNVERIFIED）。
- 构成：PREP-STANDBY 1、RUN-BEGIN 3、APPLY-FORCE 660、STEP 660（A 140 / B 220 / C 300）、CONTACT 564（enter 4 / stay 558 / exit 2，全 ok，orphan 0）、CONTACT-UNREGISTERED 93（地面 enter 1 + stay 92，如实记录未喂适配器）、RESET-CONTACT 2、RUN-END 3、PREP-DONE 1（aborted=false）、EXPORT-SHA256 1。无 RUN-FAILED、无 FAIL-SEAL、无 anomaly。
- 三组 RUN-END 的 ledger / contact / supportReplay validate 全部 complete；660 条 entry 全部 complete、唯一 writer `cprime-controller`。

## 二、真实 applyForce 逐歩账本（FIX-002 问题一验收）

独立复算（不采信汇总自报）：

| 组 | APPLY-FORCE 条数 | seq 范围 | physicsStep 唯一数 | seq=physicsStep | RUN-END applyForceSummary |
|---|---|---|---|---|---|
| A-m5 | 140 | 1–140 | 140（1–140） | 全等 | total=140, duplicate=[], missing=[], ok=true |
| B-m6 | 220 | 1–220 | 220（1–220） | 全等 | total=220, duplicate=[], missing=[], ok=true |
| C-support | 300 | 1–300 | 300（1–300） | 全等 | total=300, duplicate=[], missing=[], ok=true |

- 每条记录含 runId、scenario、physicsStep、seq、force，逐步账本与汇总独立复算一致，重复 0、漏调用 0。
- A 组 force.x 与同歩 entry.output.x 之比恒为 5.0（140/140），真实 API 调用值与唯一控制输出对应，无第二写入点迹象。
- H6 真实 applyForce 调用证据缺口本轮闭合（真实 Creator/Bullet 运行时记录，非 PrepDriver 入口计数、writerId、静态搜索或 Node E2 代替）。

## 三、逐组判定（与报告112 复现对照）

### A-m5（140 步）：爆发/Recover 证据成立（收敛退出未测到）
- step30 正向触发 Burst、lockedDir=(1,0)；step31 起反向输入，Burst 5 步（30–34）锁定不变；step35 burst-max-steps 进 Recover，step45 recover-exit-timeout 回 Move。supportValid 39/140。
- Recover 收敛出口本轮未触发，记 UNVERIFIED。

### B-m6（220 步）：Guard 生命周期证据成立，物理抵抗未测
- supportValid 219/220（step1 pre-step 无接触，时序正确）。
- 转移 Move→Brace@10、→Move@90、→Brace@92、→Move@160；pending-create@92、pending-activate@95 严格 T+1；guards=2、guardTerminal=2、contributions=153。
- 无外部冲量、位置恒定（末步 pos=(0,1.05,0)）：只证明 Guard 生命周期与账本，物理抵抗效果未测，不得扩大结论。

### C-support（300 步）：支撑证据成立
- RESET-CONTACT 2 条真实 exit（A→B 地面、B→C 平台）只记录未喂 driver；C 组 step1 真实 enter，orphan 0。
- supportValid 299/300（step1 pre-step 无接触，时序正确）；supportVel 约 (1,0) 与 platformVel 读回一致，角色被摩擦带动 x→3.725。
- C 组结束时仍在接触中，无自然 exit，C 组接触解除清零未测到，记 UNVERIFIED。

## 四、未验证与边界（不跨级）

- Bullet 后端已由报告112 项目设置截图确认 H1 闭合（日志内 bulletBackend 字段本身仍为 UNVERIFIED 标记，以截图为环境证据）。
- 650ms 真实计时、UUID 跨运行稳定性、真实持久化独立重启读回、Recover 收敛出口、B 物理抵抗、C 组接触解除清零：UNVERIFIED。
- 本轮无代码修改、无新包；核心三模块未触碰。
- 整体 E3 未验证、胜 B 未裁决、120/120 与 M10 CLOSED 保留；玩家可玩内容无新增（地基验证层）。
- 停等 ChatGPT 独立复审；不启动 111 轮、不宣称整体 E3/胜 B、不接入正式工程。
