# C01 重复实测汇总（2026-12-14）

Creator 3.8.6 + Bullet，用户 Windows 独立重启预览运行。日志文件为累积导出（后一份包含前一份内容），按时间戳去重后共 **5 次**独立运行（用户自述 4 次，日志实际 5 次 DONE）。

ZIP：creator-c01-c10-test.zip 41679 字节 SHA256 0e55ec952e9d70bdb166b6687ae74117f930dc980ee288d8d4ee067e4984fef3（修复 Commit 805b6e8d / ZIP Commit de34ae5f）。
原始日志最大一份 9030682 字节 SHA256 ade4c830c2f4cc3e2120818863a3bbe2998a8b7b5620b9729352a6e2bb553d3b，因体积过大只提交本摘要，原始日志用户本地留存可按需提供。

| # | DONE时间 | internalTargetFix | clampInternalTarget | clampGap | scriptGeomMaxIntrusion | firstExceed | overlapEstablished | overlapBroken | sustained | clampCount | C01 | C07 | simSteps | droppedMs | truncatedMs |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
|1|20:34:02|true|0.015|0.02|0.0151|-1|69|-1|true|282|UNVERIFIED|DATA-ONLY|1440|169.8|0.0|
|2|20:43:32|true|0.015|0.02|0.0151|-1|69|-1|true|282|UNVERIFIED|DATA-ONLY|1440|181.1|0.0|
|3|20:44:31|true|0.015|0.02|0.0151|-1|68|-1|true|283|UNVERIFIED|DATA-ONLY|1440|183.3|8.8|
|4|20:45:20|true|0.015|0.02|0.0151|-1|68|-1|true|283|UNVERIFIED|DATA-ONLY|1440|183.3|2.7|
|5|20:46:45|true|0.015|0.02|0.0151|-1|68|-1|true|283|UNVERIFIED|DATA-ONLY|1440|171.7|0.0|

结论：5/5 次 scriptGeomMaxIntrusion=0.0151 ≤ 0.020，无超阈值（firstExceed=-1），持续重叠未中断（sustained=true、overlapBroken=-1），其余冻结条件（质量回读1、冲量1、收益8、冷却650、实体enter=0）5/5 一致。重复稳定性满足。
scriptGeomMaxIntrusion 为脚本几何侵入量，非 Bullet 真实穿透深度；Bullet 穿透证据 UNAVAILABLE，C01 继续 UNVERIFIED 不宣称 PASS；C07 继续 DATA-ONLY。
