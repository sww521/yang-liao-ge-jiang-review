# CHANGELOG（E3-CLOSE-005）

基线 45e14dbf4b9725810bcb4a37104d6512e7b183d8，只解决复审两个问题，不改模型、桥体、美术、正式工程。

- 新增 src/zip_recovery_check.py 1.0.0：独立 ZIP 恢复校验程序，真实执行数量/顺序/合并/ZIP 完整性/SHA256 检查，退出码 0/2/3/4/5/6。
- 新增 src/zip_negative_tests.py 1.0.0：临时副本缺片、错序、内容互换与正向恢复，subprocess.run 真实 returncode 判定，原始分片哈希前后比对，临时副本删除验证。
- 更新 src/negative_tests.py 2.0.0：删除手工制造 exit_code 的 zip_test，L/M/P 走独立校验程序子进程；14 项负面加 1 项正向全部真实执行。
- 更新 src/audit_coastline.py 2.0.0：端点容差聚类、连通分量、外部/内部/异常分类、360 度射线采样有效/缺失/多交点分离记录；外部开链不闭合如实标 UNVERIFIED，不再每度取最大半径。
- 新增报告与证据：PRECHECK-REPORT.md、FINAL-REPORT.md、NEGATIVE-TEST-REPORT.md、ZIP-NEGATIVE-TEST-REPORT.md、COASTLINE-COMPONENT-AUDIT.md/.json、evidence/ 下原始日志与 JSON、MANIFEST.json、SHA256SUMS.txt。
- 历史口径保留：参数化 CV 0.306 与旧每度最大半径 CV 0.240 分离保留，未覆盖旧审计数据。
- 残余原样保留：桥头生根、岸线低面、鹅巢呆板、瀑布硬切。Creator E3 继续 UNVERIFIED。
