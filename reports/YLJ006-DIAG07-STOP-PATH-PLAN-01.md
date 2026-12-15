# YLJ006-DIAG07-STOP-PATH-PLAN-01 Preview 停止路径专项调查方案

状态：修订版（轮次归属修正），待 ChatGPT 再次独立审查。未实施、未修改任何代码、未执行 Creator 实测。
推送 Commit 以仓库 HEAD 为准，本文不自记，避免状态行随提交过期。
RUN-END 继续 UNVERIFIED。

基线：Commit `ddade522`（LCPC 四轮报告+日志+汇总）。
工程：YLJ-006 独立灰盒（ZIP 50697 字节，
SHA256 `7a7d639af0e67cb4e5e10fc4ee3b06f8ceb53ecff7922a23ab891d04c1440f4d`）。
环境：用户 Windows + Cocos Creator 3.8.6 PreviewInEditor。

## 一、问题与已知事实

问题：Preview 停止时，游戏侧 `onDisable`/`onDestroy` 是否进入；
若进入，记录链在哪个环节中断；编辑器侧停止事件与游戏侧生命周期
证据之间是什么时间关系。

已知（不重复无价值测试）：

- DIAG06 M0：普通运行手动记录 2/2 `write_ok_readback_ok`，
  记录函数与存储读写链在运行态正常。
- DIAG06 M1/M2：正常停止、暂停后停止各 2 轮，DISABLE/DESTROY
  均为 `no_attempt_evidence`；同会话 Console 未观察到
  CALLBACK_ENTER / RUN-END。M3/M4 只能确认持久化生命周期记录
  缺失，旧会话 Console 不完整，不与 M1/M2 同等级表述。
- DIAG06 M0–M4 期间探针05未在诊断工程运行，链 E（编辑器侧
  `scene:preview-stop`）无逐轮记录，无法做时间关联。
- LCPC A/B 各两轮通过：运行态主动禁用时 onDisable 入口可观测、
  记录链完整；主动销毁时 onDisable、onDestroy 入口均可观测
  （顺序 disable<destroy）、记录链完整。回调本身与
  ATTEMPT→立即读回→RESULT 存储链在运行态均可工作。
- 探针05 T1–T7：本机 Creator 3.8.6 中 `scene:preview-stop`
  可被独立扩展监听（正常停止、暂停后停止、预览中关 Creator
  均有记录；事件序 preview-stop→close→ready 约 15–25ms）。
  它是可观测内部信号，非官方稳定 API，不证明回调执行。
- A-01 停止时（2026-12-15 20:33:02 CST）出现两条
  `[PreviewInEditor] IPC message has been lost` warning，
  只记录现象，IPC 丢失不是唯一可能原因。

判定口径（全程不变）：

- 缺少 RUN-END 不得认定回调未执行。
- 缺少 ATTEMPT 不得认定回调未进入；统一表述为
  「未观测到回调入口及存储尝试证据」。
- 只有实际出现入口标记（CALLBACK_ENTER），才能确认回调至少
  进入入口位置；ATTEMPT 存在可确认执行到存储段。
- Console 丢失、入口标记后异常、ATTEMPT/RESULT 写入失败、
  读回失败、环境已拆除等解释，在证据不足时必须并列保留。

## 二、三方向比较与推荐

| 方向 | 内容 | 价值 | 代价/风险 |
|---|---|---|---|
| A 无代码先行 | 探针05装入当前工程，DIAG06 正常停止重跑 2 轮，三链同轮关联 | 补齐链 E，零代码风险，直接回答「停止事件何时到、游戏侧同轮有何证据」 | 若仍无 ATTEMPT，A 类不可分性仍在 |
| B 独立见证组件 | 新增独立停止见证场景/脚本：多见证组件武装后由用户停止 Preview，下一轮读回；加心跳与停前手动标记 | 区分 GreyboxMain 个案 vs 组件普遍行为；心跳界定环境存活时点；停前标记证明停止前数秒存储可写 | 需新增代码，须审查后实施；仍不能证明「回调必然未进入」 |
| C 编辑器内部机制深挖 | 查 Creator 3.8.6 PreviewInEditor 销毁顺序源码/文档 | 可能解释机制 | 助理无用户 Windows Creator 源码访问；调查 03/04 已确认无官方公开停止广播，深挖收益不确定 |

推荐：A 先行（本方案阶段一），结果出来后由 ChatGPT 裁决是否
进入 B（阶段二，方案已在本文件预先设计，实施仍须单独授权）。
C 不作为主线，仅在 A/B 证据指向具体机制问题时再议。

## 三、证据链与独立采集原则

三条链独立采集、事后按时间与轮次关联，互不通信：

- 链 E（编辑器侧）：探针05扩展主进程同步写
  `logs/probe-log.jsonl`（seq、session、time ISO、epochMs、
  event、args）。只监听 `scene:preview-stop`/`scene:ready`/
  `scene:close`，不向游戏发送任何消息，不调用编辑器停止接口，
  不伪造 RUN-END。
- 链 G（游戏侧存储）：DIAG06 既有独立事件键
  （`YLJ006_DIAG06_RUN_<runId>_<event>`）与双槽索引；
  阶段二为独立前缀 `YLJ006_DIAG07_`，不覆盖 DIAG06/LCPC 数据。
- 链 C（Console）：Creator Console 累积导出（不清除），
  行首为本地时间（CST，秒级）；游戏入口标记为回调第一行、
  先于存储操作。

关联方式（每轮必填操作记录表）：

| 字段 | 来源 |
|---|---|
| 轮次编号（P1/P2 正式轮、R1 READBACK-ONLY、S1…）与停止方式 | 操作者记录 |
| 会话类型（正式测试 / READBACK-ONLY / cleanup） | 操作者记录，R1 与清理事件不计入正式轮次 |
| 游戏 runId | 停止前从 Console START 行抄录/截图 |
| Preview 启动、停止点击的墙钟时间（CST，秒级） | 操作者记录 |
| 探针 session、轮前 seq、轮后 seq | probe-log.jsonl |
| `scene:preview-stop` 的 time/epochMs | probe-log.jsonl |
| 游戏事件 enteredAt（ISO UTC） | 链 G 记录内容 |
| READBACK 所在会话（P2 会话内读 P1、R1 会话内读 P2）及其 runId 与判定 | 链 C/链 G |

时间基准：三链均在同一台 Windows 机器产生。链 E 与链 G 用
ISO UTC / epochMs 直接比较；链 C 行首 CST 秒级时间换算为
UTC 后只作秒级辅助，不做毫秒级结论。操作者墙钟只用于圈定
轮次窗口，不作精确时序证据。

## 四、阶段一（无代码）：探针05 + DIAG06 同轮关联

前置：

1. 在当前对照包工程中确认探针05已全局安装并启用
   （扩展管理器全局分页导入 `ylj006-preview-stop-probe.zip`；
   此前 M0–M4 缺链 E 正因新工程未装探针，本次必须先验证）。
2. 启用后 Console 应出现 `[YLJ006-PROBE] probe:load`；
   打开探针 `logs/probe-log.jsonl`，确认末尾有本次
   `probe:load` 记录。任一不成立先停下回传截图，不开测。
3. 记录探针 session 与当前末尾 seq；不删除、不截断旧日志，
   新记录靠 session/seq 与旧段区分。
4. 不清理 localStorage；DIAG06 索引上限 20 轮，现有轮次
   未达上限（实施时复核，达上限先报告不强行测）。

轮次归属原则：正式停止测试只有 P1、P2 两轮。任何为读回
而启动的 Preview 会话本身也会产生停止事件与可能的
onDisable/onDestroy 记录，必须独立登记、不得混入正式轮次
判定。阶段一共三个 Preview 会话：P1（正式）、P2（正式，
会话内先读回 P1）、R1（READBACK-ONLY，不计入正式轮次）。

P1（正式轮 1）：

1. 选择 `Level1RingIsland` 场景，启动 Preview。
2. 等待 Console 出现 DIAG06 START 与 READBACK 输出；
   抄录 P1 runId 与启动墙钟时间（本次 READBACK 读的是
   历史轮次，照常记录，不归入 P1 判定）。
3. 点击游戏画面聚焦；运行至少 5 秒（不按 M，误按须在
   操作表注明，该轮 MANUAL 段单独说明）。
4. 记录停止点击墙钟时间，正常停止 Preview；等待 3 秒，
   不清 Console；记录探针日志本轮新增段
   （preview-stop/close/ready 的 seq 与时间）。

P2（正式轮 2，会话内读回 P1）：

5. 重新启动 Preview；先等待 READBACK-RAW/JUDGE 输出，
   读取并记录 P1 的 G 链结果（判定归属 P1），同时抄录
   P2 本轮 runId 与启动墙钟时间。
6. 在同一 Preview 会话中继续执行 P2：点击画面聚焦、
   运行至少 5 秒、不按 M；记录停止点击墙钟时间，
   正常停止；等待 3 秒，记录探针日志本轮新增段。

R1（READBACK-ONLY，非正式轮次）：

7. 再次启动 Preview，仅等待 READBACK-RAW/JUDGE 输出，
   读取 P2 的 G 链结果（判定归属 P2）；抄录 R1 会话
   自身 runId 并明确标记 READBACK-ONLY。
8. 导出 Console 全量日志；随后停止 R1，该停止及探针
   日志对应段单独标记 cleanup/readback-only，不纳入
   P1/P2 判定，其可能产生的生命周期记录不计入任何
   正式轮次。
9. 回传：Console 导出文件、`probe-log.jsonl` 全文件、
   操作记录表（分别标明 P1、P2、R1 的 runId、探针
   session 与 seq 范围、墙钟时间、会话类型）。

证据采集清单（阶段一）：Console 全量导出 ×1（累积含
P1/P2/R1，报告须按 runId 分段标明）、probe-log.jsonl
全文件、操作记录表、探针启用截图（仅前置验证用）。

## 五、阶段二（预设计，须单独授权实施）：独立停止见证

目的：在 A 仍无游戏侧证据时，区分「GreyboxMain 个案」与
「停止路径普遍不观测回调」，并界定环境存活时点。

文件变更（仅新增，不改既有文件）：

- `assets/scripts/StopPathProbeTarget.ts`（+meta，imported=false）
- `assets/scripts/StopPathProbeController.ts`（+meta）
- `assets/scenes/StopPathProbe.scene`（+meta，最小场景：
  Main Camera + 控制器节点）
- `evidence/DIAG07-IMPLEMENT.md`、`DIAG07-TEST-GUIDE.md`
- 交付目录树与 SHA256SUMS 重生成

不修改 GreyboxMain.ts、LifecycleProbe 场景与脚本、
Level1RingIsland 场景、Prefab、模型、物理、玩法；
不触碰正式及冻结工程；不连接探针05与游戏运行时。

设计要点：

1. 多见证：控制器运行时按 LCPC 已验证时序（未激活未入层级
   建节点→addComponent→全量注入→武装→挂层级→激活）创建
   两个独立见证组件（不同节点）；控制器自身 onDisable/
   onDestroy 同样记录。三方分别独立事件键，互不判重。
2. 武装方式：Preview 运行中点击画面按 `3` 武装本轮
   （生成唯一 runId，7+ 事件键严格存在性检查
   `getItem(key)!==null`，空字符串亦冲突；写 START、
   TARGET_ENABLE；入口标记带 armed/contextReady）。
   与 LCPC 不同：武装后不解除，`ctx.probeArmed` 保持 true
   直至停止，窗口外标记靠 armed 字段与 runId 区分。
3. 心跳：武装后每 250ms 覆写单一 HEARTBEAT 键
   （seq+epochMs；覆写为例外设计，只保留最后存活时点，
   另有 HEARTBEAT_FIRST 写一次键）。心跳只证明该时点
   游戏 JS 与存储写入尚可执行，不证明回调。
4. 停前手动标记：停止前按 `5` 写一次 MANUAL 段
   （ATTEMPT→读回→RESULT），证明停止前数秒记录链可写；
   随后操作者记录墙钟并点击停止。
5. 读回：下一正式轮 Preview 启动时控制器先按索引原样输出
   上一轮全部事件键 RAW，再逐项判定；不清理、不覆盖。
   索引沿用 DIAG06 双槽+checksum 语义，独立键前缀。
6. 轮次矩阵：S1/S2 正常停止各一轮；S3 暂停后停止一轮；
   S4 预览中关闭 Creator 一轮（放最后，单独授权确认）。
   每轮独立 Preview，探针05全程运行，三链同轮关联
   （关联表同第三节）。末轮读回另启 READBACK-ONLY
   会话，规则同阶段一 R1：独立登记、不计入正式轮次、
   其停止事件标记 cleanup/readback-only 排除判定。
7. 本地验证（E2）：Node mock 覆盖武装、心跳覆写、
   严格存在性、读回判定、状态推导；mock 不证明引擎行为。

## 六、状态判定表

单轮判定按三链组合（E=preview-stop 记录，C=入口标记，
G=ATTEMPT/RESULT 存储记录）：

| E | C | G | 可支持的结论 |
|---|---|---|---|
| 有 | 有 | ATTEMPT+RESULT 完整 | 停止路径回调进入且记录链完成；与 enteredAt、E 时间比较先后 |
| 有 | 有 | 只有 ATTEMPT | 回调进入并执行到存储段；RESULT 写入/读回环节中断 |
| 有 | 无 | ATTEMPT 存在 | 回调至少执行到存储段；Console 入口标记丢失或未达 |
| 有 | 无 | 无 | 未观测到回调入口及存储尝试证据；回调未进入、进入后入口标记与 ATTEMPT 双失败、环境已拆除均不可排除 |
| 无 | 任意 | 任意 | 链 E 本轮失效（探针未运行/事件未发出/落盘失败），本轮不作时序结论，先查探针 |
| 有 | 有 | RESULT writeState 非 ok | 按五态细分：write_error_persisted / mismatch / unavailable 分别指向写入、内容、读回环节 |

补充判定：

- 本表只对正式轮次（P1/P2、S1…）逐轮适用。R1
  READBACK-ONLY 会话及其 cleanup 停止事件不进入本表，
  不得用 R1 的 E/C/G 记录补强或否定 P1/P2 判定；
  R1 仅提供 P2 的 G 链读回内容。
- 归属核对：每条 E/C/G 记录先按 runId、session、seq
  范围归入 P1、P2 或 R1，归属不明的记录单独列出，
  不得默认计入任一正式轮次。

- READBACK 读取异常（read_error/corrupt/undetermined）：
  内容未知，不等于记录缺失，该轮判定降级为无法判定。
- 心跳（阶段二）：最后心跳 epochMs 与 E 时间差
  ≤500ms，说明环境存活至停止事件附近；心跳在 E 后仍有
  记录，说明编辑器事件后游戏环境仍短暂执行；心跳提前
  >1s 中断且停前 MANUAL 正常，指向停止动作前后环境
  执行中断。心跳不单独证明或否定回调。
- IPC lost warning 出现时点与 E、停止点击时间对照记录，
  只作现象关联，不单独归因。

## 七、可能结果与结论边界

- 若阶段一出现 C/G 证据：停止路径回调可进入，
  此前缺失与链 E 缺席期间的工程/探针状态差异有关，
  按 enteredAt 与 E 的先后描述时序，不扩大为所有
  停止方式均如此（M2/M3 口径仍分别保留）。
- 若阶段一 P1/P2 均 E 有、C/G 无（两轮一致，R1 不计）：确认编辑器停止事件
  发生时游戏侧无可观测回调证据；仍不能区分回调未进入、
  进入后双通道失败、环境先拆除。进入阶段二裁决。
- 若阶段二多见证一致无证据且心跳存活至 E 附近：
  说明缺失不是 GreyboxMain 个案，且环境在停止事件附近
  仍可执行 JS/写存储；结论上限为「停止路径未观测到
  生命周期回调证据」，仍不证明引擎未调用回调。
- 若阶段二见证之间不一致（如控制器有、目标无）：
  指向节点/组件层级或销毁顺序差异，单独报告，
  不合并判定。
- R1/cleanup 事件无论出现何种记录，均只作会话清理
  现象记录，不支持关于 P1/P2 停止路径的任何结论。
- 始终无法得出的结论：回调在引擎内部是否被调用但
  在入口标记前被吞；PreviewInEditor 内部销毁顺序的
  官方语义；微信真机/构建环境行为（E4 未测）；
  RUN-END 验收口径本身（属裁决事项，非实验结论）。

## 八、风险与回滚

- 探针为内部信号监听：Creator 版本变化后可能失效，
  结论只对本机 3.8.6 有效；探针不广播、不拦截，
  卸载即回滚（先复制日志留档）。
- 阶段一零代码变更，无工程回滚问题；新增 DIAG06 轮次
  记录留在 localStorage，诊断期不清理，清理须另行授权。
- 阶段二仅新增文件，删除新增文件并恢复 SHA256SUMS
  即回滚；DIAG07 存储键残留不影响游戏。
- 操作风险：误按 M/误选场景/Console 被清/探针未启用，
  均在操作表注明并判定该轮作废重跑，不事后补记。
- 证据风险：Console 累积导出含历史轮次，报告须明示
  本轮 runId 段落位置，不把历史记录冒充本轮。

## 九、验收标准

- 方案验收：本文件经 ChatGPT 审查通过后，阶段一才可执行；
  阶段二实施须另行明确授权，代码审查通过前不实测。
- 阶段一完成标准：P1/P2 两轮三链证据齐全（或明确记录
  哪条链失效及原因），P1/P2/R1 的 runId/session/seq
  范围分别登记且互不混入，R1 与 cleanup 事件已按
  READBACK-ONLY 排除判定，判定严格按第六节口径，
  报告与原始日志一并交付。
- 阶段二完成标准：S1/S2（及获批的 S3/S4）逐轮报告+
  汇总，判定不跨级，RUN-END 状态如实保留。

## 十、附带状态修正（随本方案一并交付）

LCPC 四轮报告与汇总原写「未推送」，实际已于 Commit
`ddade522` 推送（9 文件）。本次修正以下 5 个文件的状态行
（只改状态表述，不改测试结果与判定；修正行注明其自身
推送 Commit 以仓库 HEAD 为准，避免再次过期）：

- `reports/YLJ006-LCPC-A01-TEST-2026-12-15.md`
- `reports/YLJ006-LCPC-A02-TEST-2026-12-15.md`
- `reports/YLJ006-LCPC-B01-TEST-2026-12-15.md`
- `reports/YLJ006-LCPC-B02-TEST-2026-12-15.md`
- `reports/YLJ006-LCPC-SUMMARY-2026-12-15.md`

本次修订位置：第三节关联表（会话类型与读回归属）、
第四节（P1/P2/R1 三会话流程）、第五节第 6 点（阶段二
末轮读回同规则）、第六节补充判定、第七节结论边界、
第九节验收标准。未修改任何代码、脚本、场景或工程文件。

交付后暂停，等待 ChatGPT 再次独立审查。未经审查通过，
不实施 DIAG07 代码修改，不执行阶段一实测。
