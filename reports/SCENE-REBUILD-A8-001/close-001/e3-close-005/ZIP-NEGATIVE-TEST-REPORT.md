# ZIP 缺片与错序负面测试真实性报告（E3-CLOSE-005 问题 A）

## 被测程序

独立 ZIP 恢复校验程序 src/zip_recovery_check.py 1.0.0，实际接收分片文件为位置参数，依次真实执行：分片数量检查 → 分片顺序检查（文件名须为 e3-close-003.zip.part-00..06 且与参数顺序一致）→ 流式合并 → ZIP 完整性检查（zipfile testzip 逐成员读 CRC）→ 合并文件 SHA256 校验。退出码：0 全部通过；2 数量不符；3 顺序不符；4 合并/IO 失败；5 ZIP 完整性失败；6 SHA256 不符。

测试外壳 src/zip_negative_tests.py 1.0.0 把原始七分片复制到临时目录，在临时副本上注入故障，用 subprocess.run 启动被测程序，判定只取真实 returncode。外壳不制造任何退出码。旧 e3-close-004/src/negative_tests.py 第 80 行手工写 exit_code 的 zip_test 已在新版 src/negative_tests.py 2.0.0 中删除，L/M/P 三项同样走独立校验程序子进程。

## 真实执行结果

原始证据：evidence/zip-negative-tests.json、evidence/zip-negative-tests.log（含每项实际命令、临时副本位置、注入故障、stdout、stderr、真实 returncode、最终判定、临时副本删除确认）。完整 14 项负面测试加正向恢复：evidence/negative-tests-full.json、evidence/negative-tests-full.log。

| 用例 | 注入故障（临时副本） | 真实 returncode | 判定 |
|---|---|---|---|
| positive_recovery | 无，七分片齐全顺序正确 | 0 | PASS：合并 51043605 字节，ZIP 成员 70 个 testzip=None，SHA256 478138e18596a200b0a32d3e4cfc0256dc81671173d9bdbda3e4feebed3620b9 与预期一致 |
| missing_part | 缺少 part-06，只喂六个分片 | 2 | PASS：数量检查真实拦截 expected 7 shards, got 6 |
| wrong_order | 前两个分片交换顺序喂入（part-01 在 part-00 前） | 3 | PASS：顺序检查真实拦截 |
| content_swapped_supplementary | 补充项：part-00 与 part-01 内容互换，文件名与参数顺序不变 | 5 | PASS：合并后 ZIP 完整性 CRC 失败真实拦截，证明不只查文件名 |

完整负面测试中 L_zip_part_missing returncode=2、M_zip_order_wrong returncode=3、P_zip_positive_recovery returncode=0，与上表一致；其余 A-K、N 共 12 项真实故障注入全部非零检出。

## 原始分片未改变

原始七分片施工前后逐片 SHA256 记录在 evidence/zip-negative-tests.json（original_shard_sha256_before/after），比对一致，original_shards_unchanged=true。全部临时副本测试后删除并逐项验证 temp_copy_deleted=true。原始 ZIP 完整包未修改。

## 复跑方式

python3 src/zip_negative_tests.py --parts-dir <七分片目录>（/tmp 为小 tmpfs 时加 --temp-root <磁盘目录>，本轮实测 /tmp 仅 512M 且已用 434M，首次正向合并因此真实报 OSError exit 4，改磁盘临时目录后正向 exit 0；该失败如实记录，不掩盖）。仓库内七分片位于 reports/SCENE-REBUILD-A8-001/close-001/e3-close-003/。
