# YLJ-GRASS-ATLAS-E3-EVIDENCE-CLOSE-INTEGRATION-PREP-001 任务结果

基线 HEAD e37127a78101556fac85eca616bc25cbc5578841。前置 YLJ-GRASS-ATLAS-DOC-CLOSE-CREATOR-E3-001。本任务只做证据归档、报告同步与正式集成准备设计，未修改正式工程/场景/Prefab/资源/主角羊/路线/机关/水位/物理/相机/玩法/D1。

## E3 统一数据（Creator 3.8.6 编辑器预览，用户 Windows 实测）
| 指标 | A 合并单网格 | B 独立网格 |
|---|---|---|
| 草簇 | 258 | 258 |
| DrawCall | 3 | 260 |
| Triangle | 1222 | 1222 |
| Renderer | 0.33ms（斜俯视读数） | 1.28ms |
| FPS | 59（编辑器预览上限） | 59（编辑器预览上限） |
| GFX Texture Mem | 28.22M | 28.22M |

- DrawCall 减少 257，约 98.85%；Renderer 读数降低约 74.2%。
- 两组 FPS 均受编辑器预览上限限制，不能声称真机帧率提高。
- Triangle 相同，收益不归因于减少几何面数。
- v1 旧 SceneTour 残留报红与空场景读数（DrawCall 2/Triangle 190）为已识别测试包缺陷，不混入 v2 正式比较；v2 修复后正常出草、Console 无报红，与 evidence/creator-e3/ 四张截图对应。
- E4/E5 UNVERIFIED；本 E3 不构成正式工程集成授权。

## 分项结论
- 证据归档：ZIP 36 条目、SHA256SUMS 22 项逐项对账全 OK；四张原始截图已归档；原始 Console 日志文件不存在（截图内含 Console 行，日志文本未导出），如实登记不补造。
- 报告同步：本目录统一口径；原任务历史报告保留不覆盖；CURRENT-STATUS 顶部追加。
- 集成准备：FORMAL-INTEGRATION-PREP.md + PERFORMANCE-REGRESSION-PLAN.md 已形成，未实施。
