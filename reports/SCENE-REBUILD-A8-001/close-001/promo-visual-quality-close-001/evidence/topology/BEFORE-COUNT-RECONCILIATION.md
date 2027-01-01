# 非流形 before 数值对账（CLOSE-005 问题3）

原始日志 `before-count-reconciliation.log`。

## 已知数值

| 对象 | 原任务书 before | CLOSE-004 同脚本复算 | 仓库内 CLOSE-003 审计 |
|---|---|---|---|
| trees | 2 | 1 | 1 |
| rocks | 3 | 0 | 0 |
| bushes | 0 | 0 | 0 |
| far | 0 | 0 | 0 |

CLOSE-003 最终 trees=10/rocks=1/far=1 与复算一致；CLOSE-004 最终全场景 0。

## 回查结果

- before GLB：`assets/before/scene-a8-opt.glb`，SHA256 `fc25d5f06eadf8f886e651246ba2236f92536f0ee837c1a3e19f7d0f8a19198c`（原件未覆盖）。
- 仓库内原始审计：`evidence/normals/audit-before.log` 在 CLOSE-003 包提交 50b9e1fb 与 CLOSE-004 基线 4316191b 的 Blob SHA 同为 `4afb7b222fae57ba0ffcb55215b252c5ca1ec3df`，其中 trees_merged nonmanifold_edges=1、rocks_merged=0；`normals-comparison.csv` before 行同为 1/0。即仓库证据从 CLOSE-003 起就是 1/0，不是 CLOSE-004 改出来的。
- 审计脚本 `src/audit_normals.py` SHA256 `b5319a1e19a60dd6c08518e40601a0ae3ed56bf83bc2e43fcf480ec7a883ef6d`，`src/audit_topology.py` SHA256 `15556f53fed09d25fb2f1b30fb9a8049975d944e8fe599af2283206d47830945`；边定义：单 primitive 内排序顶点索引对，相邻面 >2 为非流形。
- 同一 before GLB 多口径复算（日志原文）：索引口径 trees=1/rocks=0；坐标焊接（精确、1e-6、1e-4、1e-3、1e-2）trees=1/rocks=0，剔除焊接退化面后不变；重复面额外数 trees=1/rocks=0。任何已试口径都得不到 2/3。
- 仓库文本检索：CLOSE-003 报告与证据中不存在 trees=2/rocks=3 的非流形记录。

## 结论：原任务书历史数值无法复现（未验证，待裁决）

2/3 的原始文件、脚本版本与统计口径在审查仓库中无留痕，无法恢复；不擅自改写原任务书，不修改审计脚本/GLB/统计凑数。现行可复核口径为 1/0（before）→ 10/1（CLOSE-003 最终，simplify 产生）→ 0（CLOSE-004 修复后）。2/3 保留为历史数值并标记**无法复现**，请 ChatGPT/用户裁决是否以 1/0 为准关闭此项；在此之前本项状态为未验证，不宣称口径问题已解决。
