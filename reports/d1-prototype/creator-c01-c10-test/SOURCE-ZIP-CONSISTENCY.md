# 源码与ZIP一致性
- ZIP 27150字节 SHA256 3c7f07054319ae405d123af2756f2daa7f0f37b5a052766b030a45d5385617ee
- 解压sha256sum -c全OK；与Review目录diff仅本说明及历史证据日志/分析（不在ZIP内，预期）。
- 本轮：C01限位两步前瞻（速度一歩滞后）、接触三阶段判定、诊断日志；CLAMP_GAP=0.02不放宽，Bullet穿透仍UNAVAILABLE/UNVERIFIED，C07最高DATA-ONLY。Creator未实测。
