# YLJ-SCENE-REBUILD-A8-E3-CLOSE-005 预检报告

## 基线与必读文件

- 仓库：sww521/yang-liao-ge-jiang-review
- 唯一基线 HEAD：45e14dbf4b9725810bcb4a37104d6512e7b183d8，施工前用 GitHub list_commits 核对为远程当前 HEAD，一致。
- 上一轮设计基线：efc406f7150572d48cd17a6a5826aa60671c9043。
- 施工前已按任务书从仓库基线取回并阅读：CURRENT-STATUS.md、AGENTS.md、reports/review-discipline/审查整改纪律V1.0.md、e3-close-004/FINAL-REPORT.md、e3-close-004/NEGATIVE-TEST-REPORT.md、e3-close-004/COASTLINE-INTERSECTION-AUDIT.md、e3-close-004/COASTLINE-INTERSECTION-AUDIT.json、e3-close-004/src/negative_tests.py、e3-close-004/src/audit_coastline.py、e3-close-004/evidence/negative-tests.json、e3-close-004/evidence/negative-tests.log。
- 人设说明书 SOUL.md 已打开并按其约束施工：先复现再修、反向故障注入、检察官自查、证据分级不跨级、机器门禁、台账、Gemini 复审与阿九都认可才提交、不自宣通过。监督技能 code-quality-gate、code-review-and-quality、myths-verification-before-completion、proof_of_work 已打开原文按流程执行。

## 验收标准（施工前冻结）

A. ZIP 缺片真实子进程非零退出；B. ZIP 错序真实子进程非零退出；C. ZIP 正常恢复真实子进程 exit 0；D. 原始七分片哈希不变；E. 外部海岸线识别有连通性证据；F. 内部边界与外边界分离；G. 360 度缺失角度如实记录；H. CV 口径明确可复现；I. 参数化 CV 与实际水线 CV 分离；J. 高质量 GLB、优化 GLB、Blend 哈希不变；K. 桥体冻结参数不变；L. 正向 verify 重新执行 exit 0；M. 原始日志、命令、退出码可追溯。外部边界不能可靠闭合时标 UNVERIFIED，不强行认定。

## 问题复现（红）

原始复现日志：evidence/reproduction.log。

- 问题 A：e3-close-004/src/negative_tests.py 第 69 行 def zip_test()，第 80 行 `"exit_code":1 if detected else 0`，退出码由测试脚本自行写入，不是被测程序的真实 returncode。属实。
- 问题 B：e3-close-004/src/audit_coastline.py 第 30 行注释 "outer boundary: per degree, farthest intersection point"，第 35-38 行每度取最大半径并把普通端点覆盖次数累加为 interior，第 39 行 `vals=[r for r in radii if r>15]`。不能证明外部连续边界，内部水域数量也不是实际分量数。属实。

## 冻结资产预检（施工前实测 SHA256）

- 高质量 GLB：58540b00a08eece25bce2cdd33c09227275449c6ae9acaf374d81aea34c6d4c7，与任务书一致。
- 优化 GLB：a8335164b2ebc18bccf82416fc9eaaadd32db6a2cf3927e29d579d7f455278f7，与任务书一致。
- Blend：6f344d89d1a8210dd17a430bf22d17de6af1a9f3e07841ab6dd48eb068e2e9dd，与任务书一致。
- ZIP 七分片（e3-close-003.zip.part-00..06）齐全，逐片 SHA256 记录在 evidence/zip-negative-tests.json 的 original_shard_sha256_before，施工后复算比对。
- 桥体：桥板 22、桥端 5.8/6.6、sag=0.85，施工前 BRIDGE-GEOMETRY-AUDIT.json 最大净空隙 0.07683181493372526 m、最大坡度 0.2579237336738343；本轮不改桥体，正向复跑见 evidence/positive-test.log。

## 范围

只在 reports/SCENE-REBUILD-A8-001/close-001/e3-close-005/ 隔离目录内新增审计脚本、测试与证据报告。不修改场景模型、美术、桥体几何与参数、正式工程、正式资源。不覆盖 e3-close-004 旧审计数据。Creator E3 继续 UNVERIFIED。
