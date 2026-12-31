# 脚本版本信息（E3-CLOSE-005）

| 脚本 | 版本 | 说明 |
|---|---|---|
| src/zip_recovery_check.py | 1.0.0 | 新增独立 ZIP 恢复校验程序：数量、顺序、合并、ZIP 完整性、SHA256，真实退出码 0/2/3/4/5/6 |
| src/zip_negative_tests.py | 1.0.0 | 新增 ZIP 专项测试外壳：临时副本注入缺片/错序/内容互换，subprocess.run 取真实 returncode |
| src/negative_tests.py | 2.0.0 | 更新：删除旧版手工写 exit_code 的 zip_test，L/M/P 改走独立校验程序子进程；其余 A-K、N 逻辑不变，新增 --root/--parts-dir/--temp-root 参数 |
| src/audit_coastline.py | 2.0.0 | 更新：端点聚类加连通分量识别外部/内部边界，360 度射线采样记录有效/缺失/多交点；旧版每度最大半径法废弃，旧结果作历史口径保留在 e3-close-004 不覆盖 |

每个脚本均支持 --version 与 --help。复跑入口见 FINAL-REPORT.md 与各专项报告。GLB 输入为 e3-close-004 包内 assets/scene-a8-high.glb（仓库 e3-close-004 zip 分片合并解压取得），ZIP 七分片为仓库 e3-close-003 目录内 e3-close-003.zip.part-00..06。
