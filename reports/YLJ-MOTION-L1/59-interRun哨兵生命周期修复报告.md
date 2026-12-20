# 报告59：interRun哨兵生命周期与退出事件泄漏修复

- 日期：2026-12-20。依据报告58（H键6轮 0 PASS/0 FAIL/6 UNVERIFIED）。
- 本轮只修哨兵泄漏；不启动Creator、不要求亲测；正式M7仍FAIL、六门未闭合，第二层/C′未授权，玩家可玩内容无新增。停等ChatGPT复审。

## 根因（报告58实证）

旧实现每轮 toggle `sentinelOverlapping`，只做一次手动步+两次emit：重叠轮enter在inter-run收到后，动态探头整轮保持重叠，Bullet去穿透在formal step20分离，exit泄漏formal（orphan/attribution invalid）；下一轮toggle到已分离状态，无事件、边界未证。隔轮交替即此。

## 修复

- `L1Core.runSentinelLifecycle(driver)`（E2与夹具共用同一编排）：确定分离初态（cleanup步，残留事件记录并判不收敛）→重叠（有界4次step+emit等真实enter）→分离（有界4次等真实exit）→最终排空（一步+emit、再emit，均须0新增）。有限序列，无无限循环。
- `judgeInterRunBoundary`新口径：enter/exit各恰1、同runId、同otherId、phase=inter-run、身份来源collider.uuid/node.uuid、eventSeq>水位且exit>enter、cleanup/final均0、全部emit/step=called；任一不满足不收敛（UNVERIFIED）。
- `FixtureMain.drainInterRun`以真实PhysicsSystem为driver：teleport+syncSceneToPhysics+手动step+emitEvents，事件只来自真实分发，无手工构造；删除跨轮toggle状态，每轮结束探头分离。记录lifecycle seqs/emits/steps/attempts。
- 未改：报告53冻结六数值、B容差0.02不写运行时（PSEUDO_VEL_TOLERANCE仍null）、报告40公式、物理参数/材质、历史报告与判定、正式工程。

## E2（原始输出 raw/59-E2-raw.txt）

- test-l1 467/467、test-fixture 78/78、static-check 54/54、test-guard-isolation 14/14，exit均0。
- 新增R59正例：配对闭合、结束分离、最终排空0、连续5轮可重复、延迟exit在上限内闭合。
- 新增R59负例：缺enter、缺exit、emit no-op、延迟超上限、残留旧runId、name fallback身份、enter/exit身份不一致、最终排空多事件、错runId、exit泄漏formal——全部不收敛/UNVERIFIED。
- E2为调度队列替身验证编排与判定；真实Bullet enter/exit时序仍须Creator E3亲测验证，不跨级宣称。

## 测试包（待父代理浏览器上传入仓核对后才是最终HEAD）

- `reports/yang-liao-ge-jiang-L1-M7GAP59-TEST-PACK.zip`：106428字节，SHA256 `795160e8d28baacac28e499e9953364d386cec12f967b49250a01ca4969ea2b9`，53条目顶层文件夹，H键6轮不变。指南 `59-实测指南-M7间隙定向E3-6轮.md`。
- 复审通过后另行申请定向E3授权；若真实事件在有限步内不产生/不排空，保持UNVERIFIED停报，不换手工事件。
