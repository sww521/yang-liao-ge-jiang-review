# 分类（V1.1 纠偏版，2027-01-02）

盘点基准：仓库远程 HEAD `3d2b59bf5a130075cc49bf50adebdb5f75011a4e`（本轮 list_commits 实查）。原分类错误：A 类标题写 5 项、正文列 6 项，视觉能力考核误列 A 类待复审，总数口径写"14 项未结"与分类合计矛盾。本版统一如下，每项只归一类，与 TASK-INVENTORY.md 逐项对应。

| 类别 | 数量 | 含义 |
|---|---|---|
| A | 5 | 已提交、等待 ChatGPT 独立复审 |
| B | 0 | 已批准且当前可以继续施工 |
| C | 3 | 独立复杂场景美术暂停 |
| D | 1 | 尚未获得用户批准，不得施工 |
| E | 5 | 已完成或已关闭，保留既有结论 |
| 合计 | 14 | 全部登记任务（未结 9 项 = A+B+C+D；已完成或关闭 5 项 = E） |

## A 类：5 项待复审（只登记待复审，不代表通过；E2/E3/E4/E5 分别记录）

1. YLJ-FOREST-LOD-WATER-FLOW-REFINE-001（清单 1）— `reports/YLJ-FOREST-LOD-WATER-FLOW-REFINE-001/`；Creator E3 复测已完成（用户实测），视觉残留问题保留登记；E4/E5 UNVERIFIED。
2. YLJ-WATER-VISUAL-E3-DEFECT-CLOSE-001（清单 2）— `reports/YLJ-WATER-VISUAL-E3-DEFECT-CLOSE-001/`；原型阶段 E3 已实测，修复后新包 Creator 复测待用户执行，不得套用原型 E3；E4/E5 UNVERIFIED。
3. YLJ-GRASS-ATLAS-E3-EVIDENCE-CLOSE-INTEGRATION-PREP-001（清单 5）— `reports/YLJ-GRASS-ATLAS-E3-EVIDENCE-CLOSE-INTEGRATION-PREP-001/`；258 簇单网格 DrawCall 3 与独立网格基线 DrawCall 260 已区分；性能原型结果不等于正式集成批准；E4/E5 UNVERIFIED。
4. YLJ-A8-HUNYUAN-ASSET-FINAL-CLOSE-001（清单 10）— 实际目录 `reports/YLJ-A8-HUNYUAN-AI-ASSET-PROTOTYPE-001/final-close-001/`（原盘点路径 `reports/YLJ-A8-HUNYUAN-ASSET-FINAL-CLOSE-001/` 不存在，本轮实查纠正）；隔离工程已准备，Linux 无 Creator 未真实运行，E3 UNVERIFIED，E4/E5 UNVERIFIED。
5. YLJ-TREEJS-GRASS-VISUAL-PROTOTYPE-002（清单 4）— `reports/YLJ-TREEJS-GRASS-VISUAL-PROTOTYPE-002/`；制作能力与技术路线验证，E2 已完成，E3/E4/E5 UNVERIFIED，不等于正式场景美术通过。

## B 类：0 项

当前没有任何一项可以直接开工的新施工任务。已批准且已完成提交的任务已进入 A 类待复审，不留在 B 类。

## C 类：3 项独立复杂场景美术暂停

1. YLJ-GRASS-VISUAL-QUALITY-REFINE-001 美术部分（清单 3）— 现场保留，不删除不覆盖不重做，不继续美术训练，不得自行恢复，等用户未来单独授权；其当前 HEAD 无法核实（旁聊现场）。
2. YLJ-A8-VISUAL-VERTICAL-SLICE-001（清单 8）— 同上。
3. YLJ-A8-VISUAL-AI-ART-DIRECTION-REFINE-001（清单 9）— 同上；当前 HEAD 无法核实（旁聊现场）。

## D 类：1 项未批准

1. 草地/森林/水体正式集成（清单 14）— 未获用户批准，不得施工；方案讨论与外部 AI 建议不构成授权。

## E 类：5 项已完成或已关闭

1. YLJ-FOREST-LOD-WATER-FLOW-PROTOTYPE-001（清单 6）— 已完成，被 REFINE-001 接续，封存。
2. YLJ-WATER-VISUAL-PROTOTYPE-001（清单 7）— 已完成，被 DEFECT-CLOSE-001 接续，封存。
3. YLJ-VISUAL-COGNITION-TRAINING-001（清单 11）— 能力考核任务已完成并经独立审查：阿九独立复杂场景美术能力考核**不通过**，已使用一次针对性整改机会，不追加训练，不再独立承担复杂场景美术，转工程实现/资源整理/技术验证/证据收口。进入 E 类表示考核任务完成，**不代表考核通过**。
4. 主角羊 V10 冻结（清单 12）— 定稿冻结，封存不改；未进正式工程，集成另行授权。
5. 正式工程 formal-merged-001 基线（清单 13）— 基线已完成；本轮未进入正式工程，其当前 HEAD 无法核实；后续正式接入须 ChatGPT 审核加用户批准。

核算：A5/B0/C3/D1/E5，合计 14；未结 9 项，完成或关闭 5 项。无重复、无遗漏。
