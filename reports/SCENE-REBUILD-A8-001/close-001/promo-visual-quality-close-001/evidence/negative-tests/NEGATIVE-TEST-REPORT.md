# CLOSE-003 负面测试报告（真实故障注入，gate_check.py 必须非零退出）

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
|9|creator-zip-corrupted-old-ref|1|DETECTED|OK|
|10|delete-skill-ledger|1|DETECTED|OK|

RESULT ALL PASS (10/10 DETECTED)
原始日志：test01..test10-*.log（同目录）。缺文件不 SKIP，gate fail-closed。
