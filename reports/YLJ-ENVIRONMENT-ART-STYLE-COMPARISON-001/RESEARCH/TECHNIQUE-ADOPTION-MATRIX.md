# 技术采用矩阵 YLJ-ENVIRONMENT-ART-STYLE-COMPARISON-001
| 方法 | 来源 | 采用 | 理由/边界 |
|---|---|---|---|
| 地表低频色+实体草簇+少量面片混合 | Alba官方文/Cocos官方批处理 | 采用 | 避全透明卡纸片/排序/Overdraw；本轮三风格均用不透明实体簇合并单网格 |
| 法线转移(外凸法线) | Alba | 待试 | 改善团块树冠光照，需Creator验证 |
| 程序化树离线烘焙GLB | ez-tree(MIT)/Casmo tree.js(MIT) | 采用试 | 生成器非美术师，品质靠轮廓/枝叶/材质/组合；本轮B/C用tree.js烘焙橡树 |
| Geometry Nodes草簇散布 | Blender官方/GN仓稀缺 | 自建 | 现成仓少/空仓，不押单一仓 |
| 远景impostor/LOD分层 | Kena HLOD/Farcard | 采用 | 远山双层+LOD候选，阈值待Creator实测 |
| 概念先行+组合层 | Kena/既有失败记录 | 采用 | 单件好≠场景好 |
| 透明草卡大面积 | - | 淘汰 | 纸片/排序/Overdraw，任务书红线 |
| AI整场景/地形/草簇直出 | 既有实证沙盘/尖刺 | 淘汰 | 只做单件候选 |
| Quaternius正式植被母版 | 路线D实证风格割裂 | 淘汰 | 仅A组对比/灰盒占位 |
| meshopt/Draco/KTX2 | 许可清晰 | 待Creator验证 | 解码支持未验证，不凭静帧 |
