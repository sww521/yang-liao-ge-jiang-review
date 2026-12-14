# 源码与ZIP一致性说明
- ZIP: creator-collision-test.zip（16632 字节）SHA256 fc5eb4d55efb54b06535c93b950e567a27e02b233387aece338e2b4c214729d2
- 解压后与本目录源码逐文件一致（本说明文件与 evidence/ 历史原始日志不在 ZIP 内，避免自引用哈希与覆盖历史证据）；2026-12-14 核对 diff 一致、SHA256SUMS 全 OK。
- 本轮修订：删除已移除 API（useCollisionMatrix/setCollisionGroup）读取/赋值/判定门；C12 同节点双 Collider 淘汰，改 BoxEntity+BoxSense Trigger 子节点结构；C11 行为判定与父子同步保留。上一轮 C11 BLOCKED 不改写，须审查后重跑。
