# YLJ006 RUN-END 方案B两轮实测（2026-12-15）

证据等级 E3（Creator 3.8.6 PreviewInEditor 用户实测日志）。未改工程。

## 事实
- 两文件累积导出：文件1为文件2逐字节前缀，共两轮。
- 第一轮 runId YLJ006-20261215025727-3f11（10:57:27）：RUN-END-PROBE READ_EMPTY（预期，首次无记录）；RUN-BEGIN 1；存储探针 READ_SUCCESS 读到上一探针轮编号、WRITE_SUCCESS；BUILD angularFactor=(0,0,0)、rotation=visualOnly、实心平台。
- 第一轮停止：10:58:20 预览环境初始化完毕（仅 PREVIEW-RESET-OBSERVED）；无 RUN-END、无 CALLBACK_ENTER 日志。
- 第二轮 runId YLJ006-20261215025940-f81f（10:59:40）：RUN-END-PROBE 仍 READ_EMPTY raw=null——未读到第一轮结束记录；存储探针 READ_SUCCESS raw=第一轮编号，证明 sys.localStorage 本身跨轮正常、键值未被清空。
- 计数：RUN-BEGIN 2、RUN-END 0、CALLBACK 0、READ_EMPTY 2、READ_SUCCESS（探针）2、WRITE_SUCCESS 2、FAILED 0；euler 51 条全 (0.0,0.0,0.0)，B-A 无退化；error 0。第二轮停止 11:00:27 IPC message lost + 预览环境初始化完毕。

## 结论与边界
- 停止预览时 onDisable/onDestroy 未产生可观测的同步存储写入：要么回调未执行，要么执行在存储不可用/环境已拆除之后；现有证据不能区分，不得断言回调一定未执行。
- 已排除：存储本身跨轮失效（探针同轮证明可读可写）、旧包（新探针日志在）、筛选遗漏。
- RUN-END 继续 UNVERIFIED；不宣称修复。下一步方案待 ChatGPT 审查裁决（如编辑器侧判读规则或更早信号），不自行扩大。
