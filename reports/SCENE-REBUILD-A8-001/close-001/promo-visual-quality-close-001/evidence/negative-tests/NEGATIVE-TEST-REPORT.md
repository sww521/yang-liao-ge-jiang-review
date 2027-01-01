# CLOSE-004 负面测试报告（真实故障注入，gate_check.py 必须非零退出）

第5项：隔离副本内破坏gate使负测真失败，套件子进程非零退出，总门禁 --run-negative-suite 读取实际退出码并失败（无环境变量伪造）。
第9项：结构完整可读ZIP内把一份scene GLB替换为修复前旧GLB，门禁因该条目哈希不一致失败（非截断ZIP）。

|#|测试|gate退出码|检出|恢复哈希|
|---|---|---|---|---|
|1|delete-final-glb|1|DETECTED|OK|
|2|flip-one-byte-final-glb|1|DETECTED|OK|
|3|delete-audit-log|1|DETECTED|OK|
|4|audit-script-fails|1|DETECTED|OK|
|5|negative-suite-fails|1|DETECTED|OK|
|6|delete-creator-zip|1|DETECTED|OK|
|7|manifest-hash-tampered|1|DETECTED|OK|
|8|report-bytes-tampered|1|DETECTED|OK|
|9|creator-zip-old-glb-reference|1|DETECTED|OK|
|10|delete-skill-ledger|1|DETECTED|OK|

RESULT ALL PASS (10/10 DETECTED)
原始日志：test01..test10-*.log（同目录）；恢复哈希 recovery-hashes.txt。
