# 源码与ZIP一致性
- ZIP 32599字节 SHA256 2eee9e572bac2bb87ccceb55d6b5c8a029f342aa554b7dc27f15fa0b6171a262
- 解压sha256sum -c 13文件全OK；与Review目录diff仅本说明及历史证据日志/分析（不在ZIP内，预期）。
- 本轮：C01真实物理时序诊断版（只观察不修复，runId=C01-DIAG-2026-12-14-01）；物理参数/限位算法/分组/冲量/判定未改，CLAMP_GAP=0.02不放宽，Bullet穿透仍UNAVAILABLE/UNVERIFIED，C07最高DATA-ONLY。Creator未实测。
