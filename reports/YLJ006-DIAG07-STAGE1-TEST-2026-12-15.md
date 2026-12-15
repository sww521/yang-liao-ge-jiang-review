# YLJ006 DIAG07 阶段一实测报告（2026-12-15）

状态：阶段一 P1/P2/R1 三会话已执行，报告与原始日志已同步 Review，未推送；等待 ChatGPT 独立审查。RUN-END 继续 UNVERIFIED。阶段二未授权、未实施。

基线：DIAG07 方案 Commit `38b49c74`；无代码变更，使用现有 Probe05 + DIAG06，场景 `Level1RingIsland`，未按 M，未清 localStorage。

## 原始证据

- Console 累积日志：`reports/YLJ006-DIAG07-STAGE1-CONSOLE-LOG-2026-12-15.txt`，332577 字节、887 行，SHA256 `45a0033c4f0c1593766182aeff5ee8c8e2f1b8f429d85b802f709046bea21804`。日志自 20:30 累积（含 LCPC 四轮与 20:51–20:53 跑错场景的三轮，后者不计入本阶段判定），DIAG07 正式窗口为 20:55:21–20:56:18。
- Probe05 日志：`reports/YLJ006-DIAG07-STAGE1-PROBE-LOG-2026-12-15.txt`，8677 字节、55 行，SHA256 `ab0db4b80182f63082a9b04f93e143d15043d1c5044f937dfbeb72bf87f5e398`。session `probe-20261215125008-c2f2`，`probe:load` 于 20:50:08（seq=1），证明探针已安装启用并落盘；seq 2–28 为跑错场景时段，不计入判定。

## 三会话关联表（Asia/Shanghai）

| 会话 | 类型 | runId | 启动（START 写入） | 探针 preview-stop | Console IPC lost | 读回归属 |
|---|---|---|---|---|---|---|
| P1 | 正式轮 | `YLJ006-20261215125521-0c97` | 20:55:21，索引 gen=16 | seq=35，20:55:42.169 | 20:55:42 | P2 会话内读回 |
| P2 | 正式轮 | `YLJ006-20261215125553-29a6` | 20:55:53，索引 gen=17 | seq=44，20:56:01.486 | 20:56:01 | R1 会话内读回 |
| R1 | READBACK-ONLY | `YLJ006-20261215125609-875f` | 20:56:09，索引 gen=18 | seq=53，20:56:17.603（cleanup） | 20:56:18 | 仅读 P2，不计入判定 |

探针每轮事件序均为 preview-stop→close→ready（间隔约 10–15ms），与下午 T 测试一致。P1 运行约 21 秒、P2 约 8 秒，均 ≥5 秒。

## 逐轮结果（链 G / 链 C）

- P1（P2 会话 20:55:53 读回判定）：START present；manual / disable / destroy 均为 `no_attempt_evidence`，ATTEMPT 与 RESULT 全部 missing。P1 会话 Console 无 CALLBACK_ENTER、无 RUN-END。
- P2（R1 会话 20:56:09 读回判定）：START present；manual / disable / destroy 均为 `no_attempt_evidence`，ATTEMPT 与 RESULT 全部 missing。P2 会话 Console 无 CALLBACK_ENTER、无 RUN-END。R1 会话内对 P1 的复读判定与 P2 会话内一致。
- R1：只读回 P2；其自身停止事件（seq=53）标记 cleanup/readback-only，未纳入 P1/P2 判定，不支持任何停止路径结论。
- 索引：三会话写入前 state=ok（gen=15），依次追加 gen=16/17/18 成功，未达 20 轮上限；但索引 runIds 已累积 19 条，后续 DIAG06 会话余量仅约 1 条，阶段二如需继续使用 DIAG06 索引须先裁决，不得擅自清理。

## 判定与边界

- 三链同轮关联成立：链 E（编辑器侧 preview-stop）在 P1/P2 两轮均被独立观测并与 runId 按时间窗对应；链 G 两轮 START 正常写入并跨会话读回，DISABLE/DESTROY 持久化记录缺失；链 C 两轮同会话 Console 完整，未观察到 CALLBACK_ENTER 与 RUN-END。
- 统一口径：P1/P2 均为「未观测到回调入口及存储尝试证据」。缺 RUN-END 不认定回调未执行，缺 ATTEMPT 不认定回调未进入；回调未执行、已执行但 ATTEMPT 写入失败、环境已拆除、Console 丢失等解释仍不可区分（A 类不可分性不变）。
- 每轮停止同秒均出现一条 `[PreviewInEditor] IPC message has been lost` warning，只记录现象，不据此判定停止路径回调行为，IPC 丢失非唯一原因。
- 与 LCPC 对照：同一记录机制在运行态主动禁用/销毁时完整可用（A/B 各两轮），缺失集中在 Preview 停止路径一侧；本阶段不证明停止时回调是否进入。
- RUN-END 继续 UNVERIFIED。下一步（阶段二见证组件或验收口径裁决）留 ChatGPT 裁决，未经授权不实施、不再重复本阶段测试。
