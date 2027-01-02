# 全量任务清单（V1.1 纠偏版，2027-01-02）

盘点基准：仓库远程 HEAD `3d2b59bf5a130075cc49bf50adebdb5f75011a4e`（本轮 list_commits 实查）；依据 CURRENT-STATUS.md、AGENTS.md、审查整改纪律 V1.0、技能与学习调用清单、本任务目录全部文件及五项 A 类任务实际目录逐项核对。分类统一 A5/B0/C3/D1/E5，总登记 14 项、未结 9 项、完成或关闭 5 项。无法核实项如实标注，不标完成、不标施工中冒充待复审、不把暂停标关闭。

## 1. YLJ-FOREST-LOD-WATER-FLOW-REFINE-001【A】
- 目录: reports/YLJ-FOREST-LOD-WATER-FLOW-REFINE-001/（实查存在，含 TASK-RESULT-FINAL.md、CREATOR-E3-RETEST-REPORT.md、KNOWN-ISSUES.md、evidence/）
- 授权: 已批准（一次性针对性整改，不预设第二轮） | 基线: eb112971e73db3db9b83b624b633354fe0b14b38 | 最终: 4817d60b52c53d8a5f95e9293270aa2126be7d7a（E3 复测截图入仓）
- 状态: 已提交待 ChatGPT 复审 | E2 已完成；E3 复测已完成（用户 Windows Creator 实测：叶色绿色灰白消除、瀑布绿线消除、全景 DrawCall 182->88、瀑布 109->28、小溪 167->41）；E4/E5 UNVERIFIED
- 已知问题（保留登记，不因技术指标下降而抹除）: 小溪水色仍偏淡、岩石棱面明显、池面圆盘感、个别远树偏黑、近景叶团块碎；视觉过不过待用户审美裁决
- 等待: ChatGPT 复审 + 用户审美裁决 | 风险: 无正式工程风险

## 2. YLJ-WATER-VISUAL-E3-DEFECT-CLOSE-001【A】
- 目录: reports/YLJ-WATER-VISUAL-E3-DEFECT-CLOSE-001/（实查存在，含 TASK-RESULT-FINAL.md、CREATOR-E3-RETEST-REPORT.md、KNOWN-ISSUES.md、全包 zip）
- 授权: 已批准 | 基线: 8895c18dbc9a795e9a8e9d82f253c9b2d236a7ad | 最终: 3c932f9e76bfeb69ef71833b8f7a2dfef1359e2d
- 状态: 已提交待 ChatGPT 复审 | E2 已完成；原型阶段 E3 已实测（上一轮），本轮四缺陷修复后的新包 Creator 复测仍待用户执行，不得把原型 E3 套用到新修复包；E4/E5 UNVERIFIED
- 等待: 用户 Creator 复测 + ChatGPT 复审 | 风险: 无正式工程风险

## 3. YLJ-GRASS-VISUAL-QUALITY-REFINE-001【C】
- 目录: 草地旁聊施工现场（仓库内无独立目录，本轮未进入其工作区）
- 授权: 原已批准 | 基线: 94877f97f2f27c79c12c8e0e92c948fc200da5cb | 当前: 无法核实（旁聊现场）
- 状态: 独立复杂场景美术部分岗位调整暂停；源文件/工程/截图/渲染原地保留，不删除不覆盖不重做，不继续训练，不得自行恢复，等用户未来单独授权
- 风险: 无正式工程风险

## 4. YLJ-TREEJS-GRASS-VISUAL-PROTOTYPE-002【A】
- 目录: reports/YLJ-TREEJS-GRASS-VISUAL-PROTOTYPE-002/（实查存在，含 TASK-RESULT-FINAL.md、VISUAL-SELF-CRITIQUE.md、images/、creator/）
- 授权: 已批准 | 基线: 28d8d094a96bbb85926938d2ebbddb2c8c49972a（任务书基线，见其最终报告；原盘点所记 8b43141b 为森林样板基线，本轮纠正） | 最终: 05b8c5b059ba3dc3d177448118858194f0210207
- 状态: 已提交待 ChatGPT 复审 | E2 已完成（离线生成/Blender 渲染）；E3/E4/E5 UNVERIFIED
- 性质: 制作能力与技术路线验证，不等于正式场景美术通过；已知问题: 七画风仅 painterly 接近、烘焙贴图丢失须 Blender 补、精修树仍团块分离裸枝，不建议作主要树木生产路线量产
- 等待: ChatGPT 裁决树木路线 | 风险: 无正式工程风险

## 5. YLJ-GRASS-ATLAS-E3-EVIDENCE-CLOSE-INTEGRATION-PREP-001【A】
- 目录: reports/YLJ-GRASS-ATLAS-E3-EVIDENCE-CLOSE-INTEGRATION-PREP-001/（实查存在，含 TASK-RESULT-FINAL.md、E3-EVIDENCE-RECONCILIATION.md、FORMAL-INTEGRATION-PREP.md、evidence/）
- 授权: 已批准（证据收口与集成准备设计） | 基线: e37127a78101556fac85eca616bc25cbc5578841（见其最终报告；原盘点记"无法核实"，本轮纠正） | 最终: 97211212a84b7953bdcec329c5cb560c16e70856
- 状态: 已提交待 ChatGPT 复审 | E3 数据已统一（用户 Windows Creator 实测）：258 簇单网格方案 DrawCall 3 / Renderer 0.33ms，独立网格基线 258 簇 DrawCall 260 / Renderer 1.28ms，两口径已区分；E4/E5 UNVERIFIED
- 注意: 性能原型结果不等于正式集成批准；正式集成未授权（见清单 14）
- 等待: ChatGPT 复审 | 风险: 集成涉及正式工程，未实施

## 6. YLJ-FOREST-LOD-WATER-FLOW-PROTOTYPE-001【E】
- 目录: reports/YLJ-FOREST-LOD-WATER-FLOW-PROTOTYPE-001/
- 授权: 已批准 | 基线: 8b43141b2144c685e4fdc0a36d66010039d9121c | 最终: eb112971e73db3db9b83b624b633354fe0b14b38
- 状态: 已完成（被 REFINE-001 接续），封存；LOD/条带/FlowMap 技术结论与 E3 已登记，视觉不通过结论保留

## 7. YLJ-WATER-VISUAL-PROTOTYPE-001【E】
- 目录: reports/YLJ-WATER-VISUAL-PROTOTYPE-001/
- 授权: 已批准 | 基线: daf638855e6f45f9fa83e4cc3e0fc2e7830de269 | 最终: 8895c18dbc9a795e9a8e9d82f253c9b2d236a7ad
- 状态: 已完成（被 DEFECT-CLOSE-001 接续），封存；焦散/湿润水线/入水反馈与 E3 已登记

## 8. YLJ-A8-VISUAL-VERTICAL-SLICE-001【C】
- 目录: reports/YLJ-A8-VISUAL-VERTICAL-SLICE-001/
- 授权: 原已批准 | 基线: aeb7a833733f0ff31958846edaa3088b55d71734 | 当前: 34c0a4b7e6f0a74eb7f7b6437289c67913f55912
- 状态: 独立复杂场景美术暂停；需修改结论与 Gemini"必须先改"判定保留；现场保留，不删除不扩展，等用户未来单独授权

## 9. YLJ-A8-VISUAL-AI-ART-DIRECTION-REFINE-001【C】
- 目录: A8 旁聊现场（仓库内无独立目录）
- 授权: 原已批准 | 基线: 34c0a4b7e6f0a74eb7f7b6437289c67913f55912 | 当前: 无法核实（旁聊现场）
- 状态: 独立复杂场景美术暂停；现场保留，不删除不覆盖，不得自行恢复，等用户未来单独授权

## 10. YLJ-A8-HUNYUAN-ASSET-FINAL-CLOSE-001【A】
- 目录: reports/YLJ-A8-HUNYUAN-AI-ASSET-PROTOTYPE-001/final-close-001/（本轮实查的实际目录，含 TASK-RESULT-FINAL.md、CREATOR-E3-REPORT.md、creator/、evidence/、renders/、全包分片；原盘点路径 reports/YLJ-A8-HUNYUAN-ASSET-FINAL-CLOSE-001/ 实查不存在，本轮纠正；仓库内无其他同名目录）
- 授权: 已批准 | 基线: 4156fa3c（原盘点记录，完整值无法核实） | 最终: 8d30bd494674cb3a9f8fb3d53ea5c5e98e089293
- 状态: 已提交待 ChatGPT 复审 | E2 已完成；E3 UNVERIFIED——隔离工程 creator/isolated-project/ 已准备，Linux 无 Creator 未真实运行，GLB 导入、材质贴图、树叶透明排序、阴影、岩石接地、瀑布厚度/动态、泡沫水雾、Overdraw、DrawCall、Triangle、纹理内存、FPS、Console 错误全部待用户 Windows 实测；E4/E5 UNVERIFIED。不得写成 Creator 已通过
- 等待: ChatGPT 复审 + 用户 Windows Creator 实测与裁决 | 风险: 无正式工程风险

## 11. YLJ-VISUAL-COGNITION-TRAINING-001【E】
- 目录: reports/YLJ-VISUAL-COGNITION-TRAINING-001/（实查存在，含 TASK-RESULT-FINAL.md、三考试报告、SELF-CRITIQUE-REPORT.md）
- 授权: 已批准 | 基线: 8d30bd49（原盘点记录） | 最终: 6b74ed41bf399288033397a118e718b6ff7222c3
- 状态: 已完成并经独立审查，移入 E 类。既有结论保留：阿九独立复杂场景美术能力考核不通过；已使用一次针对性整改机会；不追加训练；不再独立承担复杂场景美术；转工程实现、资源整理、技术验证、证据收口。E 类表示考核任务完成，不代表考核通过

## 12. 主角羊 V10 冻结【E】
- 目录: 羊定稿记录（台账 2027-01-01 条目）
- 授权: 已批准 | 最终: c3cb250c4b878b21e5c1aeb83580ea230c7b1f63
- 状态: 已完成冻结，封存不改；V10 定稿与代码动作 E2 过审；未进正式工程，集成另行授权；冻结资产本轮零修改

## 13. 正式工程 formal-merged-001 基线【E】
- 目录: 正式工程（用户 Windows，本轮未进入）
- 状态: 基线已完成（D1 操作、顶撞收益/爆发经济、暂停主动重开经用户亲测与 ChatGPT 复审）；当前 HEAD 无法核实（本轮未进入正式工程）；后续正式接入须 ChatGPT 审核加用户明确批准；本轮零修改

## 14. 草地/森林/水体正式集成【D】
- 目录: 无目录
- 授权: 未批准 | 状态: 待授权，不得施工；仅有隔离样板与集成准备方案；方案讨论与外部 AI 建议不构成用户授权
- 风险: 涉及正式工程，未批准前零触碰

核算：A（1、2、4、5、10）=5，B=0，C（3、8、9）=3，D（14）=1，E（6、7、11、12、13）=5，合计 14 项，未结 9 项，完成或关闭 5 项。无重复、无遗漏、无虚构。
