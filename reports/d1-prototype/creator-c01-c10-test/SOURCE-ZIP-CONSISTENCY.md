# 源码与ZIP一致性
- ZIP 41679字节 SHA256 0e55ec952e9d70bdb166b6687ae74117f930dc980ee288d8d4ee067e4984fef3
- 解压sha256sum -c 14文件全OK（ZIP内共15文件含SHA256SUMS.txt）；与Review目录diff仅本说明及历史证据日志/分析（不在ZIP内，预期）。
- 本轮：C01内部目标修复（控制限位瞄准CLAMP_INTERNAL_TARGET=0.015，判定CLAMP_GAP=0.02不变不放宽）；物理参数/分组/冲量/判定未改，Bullet穿透仍UNAVAILABLE/UNVERIFIED，C07最高DATA-ONLY。Creator未实测（修复版待用户Windows复测）。
