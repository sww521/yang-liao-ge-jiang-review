# 源码与ZIP一致性
- ZIP 40631字节 SHA256 e07d4632901d3641f083c4f1e27c3236f9917cd1f4a989ff15e197ad16cefb49
- 解压sha256sum -c 14文件全OK（ZIP内共15文件含SHA256SUMS.txt）；与Review目录diff仅本说明及历史证据日志/分析（不在ZIP内，预期）。
- 本轮：C01 A/B地面接触对照诊断（只观察，runId=C01-AB-2026-12-14-01，新增ABContactDiagnosticScene.ts）；原C01/C07脚本哈希未变，物理参数/限位/分组/冲量/判定未改，CLAMP_GAP=0.02不放宽，Bullet穿透仍UNAVAILABLE/UNVERIFIED，C07最高DATA-ONLY。Creator未实测。
