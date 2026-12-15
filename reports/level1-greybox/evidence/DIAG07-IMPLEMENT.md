# YLJ006 DIAG07 阶段二实施说明（独立停止见证）

任务：YLJ006-DIAG07-IMPLEMENT-01。依据方案
`reports/YLJ006-DIAG07-STOP-PATH-PLAN-01.md`（基线 Commit
`33687bda`）第五节。状态：已实施，E2 mock 逻辑测试通过；
未 Creator 实测，等待 ChatGPT 代码审查后另行批准实测。
RUN-END 继续 UNVERIFIED。

## 新增文件（仅新增，未改既有文件）

- `assets/scripts/StopPathProbeTarget.ts`（+meta，imported=false）
  见证基类与纯逻辑：双槽索引（FNV-1a checksum、generation
  连续性、同代同内容固定槽0/槽1）、20 预定键清单、心跳
  （HB_FIRST hbSeq=0、常规约 500ms、每条 2 setItem+2 getItem）、
  生命周期 ATTEMPT→立即读回→RESULT、状态推导。
- `assets/scripts/StopPathProbeController.ts`（+meta）
  控制器本身为 witness `controller`；运行时创建 witness-a/b；
  按 `4` 读回上一正式轮、按 `3` 武装，严格顺序唯一性检查
  （20 键 + 索引历史）→START→索引追加→ARM→armed=true。
- `assets/scenes/StopPathProbe.scene`（+meta，11 对象：
  Main Camera + 控制器节点，结构同 LifecycleProbe 场景）。
- `evidence/DIAG07-IMPLEMENT.md`（本文件）、
  `DIAG07-TEST-GUIDE.md`（零基础操作指南）。
- SHA256SUMS.txt 重生成。

未修改 GreyboxMain.ts、Level1RingIsland 场景、LifecycleProbe
场景与脚本、Prefab、模型、材质、物理、玩法；不使用
DIAG06/LCPC 存储键；不清 localStorage；不连接探针05；
不调用编辑器停止接口。

## 关键实现口径

- 三见证共享同一 ctx（runId/armed），心跳与生命周期记录
  完全独立（独立键、独立 try/catch、hbSeq/lcSeq 各自递增，
  无共享序号、无裸 seq 字段）。
- 入口标记为每回调第一行，先于存储操作，含 runId、
  witnessId、reason、lcSeq、armed、contextReady、时间戳。
- 回调永不清除 armed；armed 只在四步全成功后最后置 true。
- 中止轮次（outcome=aborted / ARM 缺失）排除判定，读回时
  跳过并列明；索引 corrupt/conflict/read_error 时不武装、
  不猜测、不覆盖任一槽；容量 20 达上限中止不截断。
- 心跳负载设计预期：常规约 24 次存储调用/秒，10 秒约
  240 次 + HB_FIRST 额外 12 次 = 约 252 次（E2 分别断言）。

## 验证

E2：`node test-diag07.js` ALL PASS exit=0（mock cc + mock
localStorage 故障注入：双槽判定矩阵、gen1/gen3 conflict、
同代同内容槽选择与失败保护、S1/S2/R1 全流程、心跳调用量、
runId 冲突/读异常/重试上限、START/ARM 失败中止、容量、
读回异常与 operator-supplied、逐见证故障隔离、静态断言）。
Node mock 只证明诊断逻辑，不证明 Creator 引擎生命周期
行为与运行态性能。E3 未验证。

## 结论边界与回滚

独立场景不含 GreyboxMain：结果只表述该独立见证场景内
观测，不推广普遍结论，不证明 GreyboxMain 一定进入回调。
回滚：删除上述新增文件并恢复 SHA256SUMS 重新打包；
DIAG07 存储键残留不影响游戏，清理须另行授权。
