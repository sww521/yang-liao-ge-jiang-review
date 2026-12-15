# YLJ006-DIAG07-IMPLEMENT-01 阶段二实施报告

状态：已实施，已推送（基线最终 Commit `567b0482`），核心代码静态审查通过；交付修订 DELIVERY-REVISION-01 已补 E2 测试源文件与实际运行日志、指南 Probe05 检查与 READBACK-JUDGE 口径，未 Creator 实测。等待 ChatGPT 独立
审查代码、自动化测试与交付包；未经另行批准不进入实测。
RUN-END 继续 UNVERIFIED。

基线 Commit：`33687bda`。依据方案
`reports/YLJ006-DIAG07-STOP-PATH-PLAN-01.md` 第五节。

## 新增文件（仅新增，未改既有文件）

- `assets/scripts/StopPathProbeTarget.ts`（+meta imported=false，
  uuid `779e81fe-ab90-4606-9b8f-97df2a617ca7`，
  SHA256 `368fbbcb8623f4586cb901eb65cccfeea8fb940edb8a9e898a397b3f4550c0fa`）
  见证基类与纯逻辑：双槽索引、20 预定键、心跳、生命周期段。
- `assets/scripts/StopPathProbeController.ts`（+meta，
  uuid `0f3743aa-ba0d-4902-9e91-63b8688b7790`，压缩形
  `0f374Oqug1JAp6RY7hoi3eQ` 与场景组件 `__type__` 一致，
  压缩算法以 GreyboxMain/LCPC 已知对验证；
  SHA256 `e0c9428520cc23e889b2decd6d84b32ff4aede014cef85002c42abb71a4da4f1`）
- `assets/scenes/StopPathProbe.scene`（+meta，11 对象，
  SHA256 `8cedf9a52aceea8611c673ce986932e3eff3faabff9c9dcc0adbd550eaa1793d`）
- `evidence/DIAG07-IMPLEMENT.md`、`DIAG07-TEST-GUIDE.md`
  （零基础 Windows + Creator 3.8.6 操作指南，含停止条件）。
- `SHA256SUMS.txt` 重生成（32 文件）。

未修改：GreyboxMain.ts（SHA256 `a8e24592…` 与基线一致）、
Level1RingIsland.scene（`1ee4f331…` 一致）、LifecycleProbe
场景与脚本、Prefab、模型、材质、物理、玩法、正式及冻结
工程。不使用 DIAG06/LCPC 存储键，不清 localStorage，
不连接探针05，不调用编辑器停止接口，不增加暂停后停止/
关闭 Creator 测试矩阵。注：`evidence/PACKAGE-DELIVERY-CHECK.md`
不在本轮白名单内，其目录树/E2 表述尚未包含 DIAG07，
待后续文档轮次更新，已如实标明不冒充最新。

## 实现要点（对照方案第五节）

- 三见证 controller/witness-a/witness-b 共享同一 ctx，
  心跳与生命周期记录完全独立：独立键、独立 try/catch、
  hbSeq（HB_FIRST=0）/lcSeq 各自递增，无共享序号、无裸 seq。
- 入口标记每回调第一行先于存储，含 runId/witnessId/reason/
  lcSeq/armed/contextReady/时间戳；回调永不清除 armed。
- 武装严格顺序：唯一性检查（20 键严格存在性 + 索引全部
  历史 runIds，empty 放行，corrupt/conflict/read_error 写入
  前中止，容量 20 达上限中止）→START→索引追加（目标槽
  单次写入、读回重算 checksum 核验）→ARM(outcome)→四者
  全成功才 armed=true。中止轮排除判定，读回跳过并列明。
- 双槽索引：FNV-1a 规范串 checksum、gen 连续性（高 gen
  恰等于低 gen+1 且 entries 前缀）、同代同内容固定槽0为
  当前槽/槽1为追加目标、任一槽损坏禁止追加保护证据。
- 心跳：各自 update 累计约 500ms、无定时器；每条 2 setItem
  +2 getItem；10 秒预期常规约 240 次 + HB_FIRST 额外
  12 次 = 约 252 次，E2 分别断言。
- 按 `4` 读回：索引 ok 时向前找最近 outcome=armed 轮次，
  empty 明示无上一轮，异常时输出两槽 RAW 不猜测；
  READBACK 键已存在不覆盖；operator-supplied 直查函数
  存在并标记（按键流程不绑定，属辅助路径）。
- S1/S2 正式轮 + R1 只读回流程见 DIAG07-TEST-GUIDE.md；
  R1/cleanup 不纳入判定。

## E2 验证

`node test-diag07.js` ALL PASS exit=0（mock cc + mock
localStorage 故障注入，15 组断言：转译、20 键与 FNV-1a
向量、双槽判定矩阵、gen1/gen3 conflict 两槽不变、同代
同内容槽选择与失败保护、心跳调用量 240+12=252、S1 六段
生命周期与 lcSeq、S1/S2/R1 全流程与 R1 只读、runId 冲突/
空字符串/读异常/重试上限、START 失败中止顺序、ARM 失败
与 aborted 跳过、容量上限、读回 empty/corrupt/
operator-supplied、逐见证故障隔离、状态推导与静态断言）。
Node mock 只证明诊断逻辑，不证明 Creator 引擎生命周期
行为与运行态性能。E3 未验证。

## 交付包

- ZIP `yang-liao-ge-jiang-level1-greybox.zip`：67627 字节，
  SHA256 `6a62df4153c13ab5da043bfec7dc45183acd47a555de73fdbdddbf93e64c5b20`，
  39 条目顶层文件夹，Git Blob SHA
  `37ce37666ba3972d6564295fff8e850ab0c52cdc`。
- 解压复核：SHA256SUMS 32/32 全部通过，解压目录与工程
  diff IDENTICAL；Review 副本（工程+ZIP+本报告）同步
  diff/cmp IDENTICAL。

## 边界、回滚、停止条件

独立场景不含 GreyboxMain，结果不推广普遍结论、不证明
GreyboxMain 一定进入回调。回滚：删除新增文件、恢复
SHA256SUMS 重打包；DIAG07 键残留清理须另行授权。
实测停止条件见指南（前置失败、ARM_ABORT、心跳缺失、
误操作任一出现即停）。
