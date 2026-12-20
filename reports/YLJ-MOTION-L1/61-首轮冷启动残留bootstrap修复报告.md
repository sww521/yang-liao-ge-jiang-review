# 报告61：首轮冷启动碰撞残留定向修复（bootstrap/preflight）

- 日期：2026-12-20。依据报告60正式批第1轮 cleanupSeqs=[1,2,3,4,5]（Ground/Wall/StepBlock/TestBox/Platform 非哨兵 enter，哨兵 seq6/7 配对、final 排空0，reset exit seq8..12）。
- 本轮只修冷启动残留；不启动 Creator、不要求亲测；正式 M7 仍 FAIL、六门未闭合，第二层/C′ 未授权，玩家可玩内容无新增。停等 ChatGPT 复审。

## 根因（源码+报告60实证）

`FixtureMain.onLoad` 设 `PhysicsSystem.autoSimulation=false`，待机期间不跑任何物理步；`buildScene` 把角色建在原点，与 Ground/Wall/StepBlock/TestBox/Platform 初始重叠，碰撞监听在建体后注册。初始接触 enter 无步可分发，一直积压到全会话第一次手动步——旧实现那一步正是首轮 inter-run cleanup 步，于是 5 条初始 enter 被归属首轮 inter-run，cleanup 非零判不收敛。其后轮次初始接触已分发，cleanup 为空（报告60其余 11/12 converged）。

## 修复（独立 bootstrap 阶段，不放宽报告59标准）

- `L1Core.runBootstrapDrain(driver)` + `judgeBootstrap`（E2 与夹具共用）：有界 4 次真实 step+emit，直到一步新增 0，再 emitOnly 须新增 0（drained）。判定：初始事件必须存在（缺失=冷启动分发未证，拒绝）、全部 phase='bootstrap'、runId='bootstrap-session'（跨 run 拒绝）、身份来源 collider.uuid/node.uuid（name fallback 拒绝）、eventSeq 严格大于水位且递增、emit/step 全 called、必须 drained；任一不满足 proven=false。
- `FixtureMain.runBootstrap()`：每会话一次，在首个 isolation 轮的正式 inter-run 之前执行，eventCtx 切 phase='bootstrap' 独立 id，真实 PhysicsSystem step+emitEvents；事件原样记录进 `resetIsolation.interRun.bootstrap`（eventSeqs/eventNames/events/attempts/drained/reasons），不丢弃、不伪造、不手动删除、不重新归类。后续轮次带同一 bootstrap 证明摘要（thisRun='already-bootstrapped'）。bootstrap 未 proven 时 interRun converged 强制 false（reasons 前缀 bootstrap:），不静默放行。
- 正式 inter-run 仍执行报告59原判定（cleanup 非零即不收敛、哨兵 enter/exit 配对、final 排空0），未削弱。bootstrap 多走的物理步与旧 cleanup 步同类（角色/箱体微动），随后 reset 分离与正式 setup 重新配置，不改物理参数/材质/质量/重力。
- 未改：报告53冻结六数值、PSEUDO_VEL_TOLERANCE 仍 null、报告40公式、报告60历史日志与判定、正式工程 YLJ-001；不重跑 C、D。

## E2（原始输出 raw/61-E2-raw.txt）

- test-l1 478/478、test-fixture 78/78、static-check 56/56、test-guard-isolation 14/14，exit 均 0。
- 新增 R61 正例：冷启动 5 条初始 enter 在 bootstrap 分发+排空 proven；bootstrap 后 inter-run cleanup 空且 converged；bootstrap 一次+连续 5 轮哨兵不受影响。
- 新增 R61 负例：bootstrap 事件缺失、永不排空、final emit 多事件、emit no-op、name fallback 身份、跨 runId、错 phase、残留进 inter-run cleanup（报告59标准仍拒绝）——全部不 proven/不收敛。
- E2 为调度队列替身验证编排与判定；真实 Bullet 初始分发时序仍须 Creator E3 冷启动亲测，不跨级宣称。若 E3 bootstrap 事件缺失/未排空，保持 UNVERIFIED 停报，不用过滤规避。

## 测试包（待父代理浏览器上传入仓核对后才是最终 HEAD）

- `reports/yang-liao-ge-jiang-L1-M7GAP61-TEST-PACK.zip`：107964 字节，SHA256 `ed85a6392ce95dca3cb86b876bb5bf54d6cc6a94e3f462184fc284bcbf873f66`，53 条目顶层文件夹，H 键 6 轮不变。指南 `61-实测指南-冷启动首轮E3-6轮.md`（须全新预览、第一下就按 H，验证冷启动首轮 cleanupSeqs 为空+bootstrap 记录）。
- 复审通过后另行申请定向 E3 授权；只验证冷启动首轮及后续边界，不重跑 C、D。
