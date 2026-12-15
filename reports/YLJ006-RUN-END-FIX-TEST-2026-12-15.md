# YLJ006 RUN-END 修复版实测分析（2026-12-15）

基线：RUN-END 修复版（文本 Commit 52a8030c、ZIP Commit 925fb664、复核记录 d8636f1a）。用户 Windows + Cocos Creator 3.8.6 + Bullet 用最新包实测 1 轮，原始日志 `YLJ006-RUN-END-FIX-LOG-2026-12-15.log`（397 行、58374 字节、SHA256 8ed9a90e1e70f5fd343d4e18d4e6d2ca8e25aee812c18ee635c20e84d9aaa343）。

## 结论（E3 Creator 实测）

- **RUN-END 仍缺失：RUN-BEGIN 1 条、RUN-END 0 条。** 本轮 runId `YLJ006-20261215021942-1c0e`（10:19:42 开始），日志尾部 10:22:17 最后一条 TICK 后，10:22:19 直接 `[PreviewInEditor] 预览环境初始化完毕`，无 RUN-END、无 reason。
- 修复版确认在跑：BUILD 回读 `angularFactor=(0, 0, 0)`、`rotation=visualOnly`、实心平台 `top=1.5 bottom=0.0`；工程路径为最新包解压目录。onDisable/onDestroy 共用 emitRunEnd 的修复未产生可见 RUN-END。
- B-A 无退化：313 条 euler 全部 `(0.0,0.0,0.0)`，刚体恒直立；移动/跳跃正常（JUMP 成功 10、非接地拒绝 1 无二段跳、LAND 24）；平台顶站立有采样（y≈2.31）；error 0，警告仅 importer 版本 1 类。

## 判断与边界

- 已排除：旧包、代码无输出点、Console 筛选（同通道日志完整采集）。
- 未区分：停止预览时 onDisable/onDestroy 未被调用，或已输出但 IPC 日志通道先拆除丢失。证据与调查报告 cf8d2209 的推测一致，本轮仍不能区分。
- 按授权停止条件：RUN-END 仍缺失不擅自扩大修复范围，提交本日志与分析，等待 ChatGPT 审查与进一步授权。可选方向（未实施）：接受以「下一轮 RUN-BEGIN 推定上一轮结束」判读，或另行授权更早的结束信号方案。
- 本次仅分析，未修改任何工程代码，未宣称 Creator 实测全部通过；RUN-END 项标记 UNVERIFIED（未闭合）。
