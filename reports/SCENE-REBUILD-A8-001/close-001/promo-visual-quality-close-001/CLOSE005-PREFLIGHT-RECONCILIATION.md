# CLOSE-005 预检对账（问题4）

与 `evidence/preflight/CLOSE004-PREFLIGHT-REPORT.md` 并存，不改写历史。基线 HEAD `88273ee1022b81a4b65be3ccf919ebd0848b0178`，施工前实查 main 头与基线一致。

## AGENTS.md 必读清单核验（根 AGENTS.md 第42行）

①根 AGENTS.md ②11号纲领 ③第一关总方案 V1.0 ④决策与约束 ⑤待裁决清单 ⑥详细设计 01–10 正文及变更记录。

## CLOSE-004 施工前实际读取（如实）

- 已读：CURRENT-STATUS.md、根 AGENTS.md、审查整改纪律V1.0、技能与学习调用清单（Blob a64f5818）、11号纲领、总方案、决策与约束、待裁决、详细设计 README 与 00 总索引、本目录 CLOSE-003 报告/账本/Manifest/脚本/证据。
- **未读：详细设计 01–10 正文与 10 变更记录。** CLOSE-004 预检只登记了 README 与 00 索引，此为真实缺口，不补写成已读取。

## CLOSE-005 施工前实际读取（2027-01-01 10:16 +08:00 前完成）

- 技能与学习调用清单当前版 Blob `a64f5818c7d6d3ebf84997ac0831539289546f4c`（与 CLOSE-004 时相同，未变化）。
- 详细设计目录 `reports/FIRST-LEVEL-DETAILED-DESIGN/` 按基线取回 00–10、README、角色动作方案，逐文件核 Blob SHA 与仓库一致，并读取 01–10 标题结构与冻结/OPEN 标注：

| 文件 | 字节 | Blob SHA |
|---|---|---|
| 00-第一关详细设计总索引.md | 10685 | `7c532015948d6bb8f2b1cd5b44ce20dcccd05e60` |
| 01-总体玩法与完整流程.md | 18675 | `141056c39dff94450b2de36db4482834c06aedab` |
| 02-总体地图与路线.md | 10710 | `a2ded97dcd5883dafe78e815aa145dd981323487` |
| 03-木箱与基础机关.md | 22702 | `ca390ef535109e686795faa6e4489b4c7f944cc8` |
| 04-水闸晨钟与水系系统.md | 24706 | `580225fe045a9c773b47a585ff25a667077495fa` |
| 05-大鹅领地与行为系统.md | 13590 | `5b2c193a29af71af28c9fe182eb4f38c626d38ef` |
| 06-救援终点与小羊羔系统.md | 11554 | `37c278f2d6862704788aadf04bf801d8c7cc7552` |
| 07-回程护送与全关进度系统.md | 18702 | `21f2765ca8b2d74216763628caf3bbe4e595fb22` |
| 08-相机视觉UI音频与新手引导.md | 18666 | `9da07229f8fed6f47fa3c14ac22b001565a03437` |
| 09-动画资源性能与微信包体.md | 28044 | `f6fcf23fe46fcd2902bf9dcbe989a3f3d30fa268` |
| 10-设计变更记录与研发验收索引.md | 8294 | `8c9ad9e13d7e9fc93fd0ddfda777aad48df4ac3f` |
| README.md | 7446 | `ad5a782079f7c77020b9c40aa41095576b67f48c` |
| 角色动作与动画验收方案V1.1.md | 4624 | `fad827d96476efca4e5b832b798b52357c76eb5b` |

01–10 要点与本轮关系：01 流程/FL-02 冻结、02 拓扑 PROPOSED、03 木箱机关、04 水闸晨钟因果 OPEN、05 大鹅、06 救援小羊羔、07 回程与 Reset 三分、08 相机视觉 UI、09 动画资源性能包体、10 变更记录。本轮为证据补正，不改设计正文、冻结规则、拓扑、机关、相机与玩法，与上述文件无冲突。

## 技能选择（打开说明后选用）

- yang-blender-export-cocos / yang-blender-asset-optimization / yang-blender-uv-texture：GLB 资源引用、贴图材质追踪（问题1）。
- myths-systematic-debugging：before 数值差异根因（问题3）；defect-discovery：审计算法缺口（问题2）。
- myths-tdd-workflow + code-quality-gate：几何哈希先红后绿（问题2）；code-review-and-quality：脚本与门禁自审。
- myths-verification-before-completion + proof_of_work：完整验证与原始日志/哈希/退出码。
- 未用：yang-wechat-performance（不涉及微信性能）、game-visuals（不改视觉设计）、视频镜头类技能（不适用）。

## 16 项学习取舍

本轮为证据审计，不涉及画面施工：16 项（色板、暖光冷影、接触AO、风场、云影、水五层、透光、后期、机关反馈、相机、UI、设备分档、前30秒、变现、合规等）均不直接使用，不硬套；仅第13项设备分档的包体意识与「最终 GLB 不无意义重导」一致。
