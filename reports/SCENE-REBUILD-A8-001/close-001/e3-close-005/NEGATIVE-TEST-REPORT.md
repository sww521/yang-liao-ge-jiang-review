# 负面测试报告（E3-CLOSE-005）

新版 src/negative_tests.py 2.0.0：14 项负面测试 A-N 全部在临时副本注入真实故障、subprocess.run 启动真实被测脚本、判定只取真实 returncode；另加 P 项 ZIP 正向恢复。原始证据 evidence/negative-tests-full.json、evidence/negative-tests-full.log；ZIP 专项证据 evidence/zip-negative-tests.json、evidence/zip-negative-tests.log，详见 ZIP-NEGATIVE-TEST-REPORT.md。

真实 returncode：A_glb_missing=2、B_glb_hash_wrong=1、C_route_data_missing=2、D_texture_missing=1、E_props_missing=1、F_creator_scene_missing=1、G_creator_sheep_missing=1、H_plank_count_mismatch=1、I_delete_plank=1、J_net_gap_expand=1、K_plank_height=1、L_zip_part_missing=2、M_zip_order_wrong=3、N_manifest_ref_missing=1，14 项全部检出；P_zip_positive_recovery=0。原始七分片哈希施工前后一致，全部临时副本已删除并验证。

与旧版区别：旧版 L/M 由外壳自行合并算哈希并手工写 exit_code=1，新版 L/M/P 启动独立程序 src/zip_recovery_check.py 1.0.0，退出码为该进程真实 returncode；补充内容互换用例 returncode=5（ZIP 完整性 CRC 失败），证明顺序校验不只看文件名。

正向恢复：evidence/positive-test.log，verify_scene.py 重新执行 RESULT ALL PASS、VERIFY_EXIT=0；audit_bridge.py BRIDGE AUDIT PASS、BRIDGE_EXIT=0（桥板 22、最大净空隙 0.07683181493372526 m、最大坡度 0.2579237336738343、桥端 5.8/6.6、sag=0.85 不变）。

证据等级 E2 自动化，不冒充 Creator E3；Creator E3 继续 UNVERIFIED。
