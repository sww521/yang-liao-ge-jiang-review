# CLOSE-003 施工前置检查报告
时间 2027-01-01T01:30:04+08:00。基线 HEAD 4a73f60697c56bf5940fba5468bf84c56ceda582，实际 HEAD 经 GitHub list_commits 核对一致，未换基线。

## 实际读取文件（仓库 Blob SHA，本地副本 git hash-object 逐个对位一致）
|文件|Blob SHA|
|---|---|
|CURRENT-STATUS.md|84baf921c192057d5fb513e560bd5ed123f57abc|
|AGENTS.md|ae0e7cfe3c958cfab202410eb9d705028b889ee1|
|reports/review-discipline/审查整改纪律V1.0.md|4a3b79ba409c1022c69655292d938c242bb9bf83|
|reports/技能与学习调用清单.md|a64f5818c7d6d3ebf84997ac0831539289546f4c|
|promo-visual-quality-close-001/reports/技能使用账本-A8.md|af59d34c537723e2856b1839761e062c2be5d4ed|
|reports/TASK-RESULT-FINAL.md|cd0070255c9ceac3e49418494ee172a3ece259e6|
|reports/ART-DIRECTION-REPORT.md|d406635267f0eef1cf590ea5c9d381befc119513|
|reports/DEFECT-ROOT-CAUSE.md|43ae8716b4b238b8587c414c6892e36c5eb1bb20|
|reports/RESIDUAL-ISSUES.md|44fac0db22c088ba8ca61345f7a5ea045eca623a|
|FINAL-ASSET-MANIFEST.json|445dddc9c3cf1684eb538cca62a61a783729829c|
|SHA256SUMS.txt|074892331ab3bdabcf32b39edbbd9e13c2e6a9d3|
|src/build_scene.py|45f765d0b17bf8422533f5e50a410e865c66d167|
|src/audit_normals.py|46e8a438be8ed0377e82af7ed18f4dbf2fc241aa|
|src/verify_scene.py|326587b76fbeb87d1aee4b426567d55f7749fcac|
|src/negative_tests.py|4e3eb2127f906f38982761088f14c0ae4d073cce|
|evidence/normals/audit-before.log|063c6521e1110bbde4361f4a5a03abbcb5944724|
|evidence/normals/audit-after.log|215fe7a5ef45eb39b7c146896229b148571e9700|
|evidence/logs/verify.log|2fe2ef34f69c6003a937a21c2cd93acc8ce3d796|
|evidence/negative-tests/negative.log|6ab446d658e1fa20cd964c007540c0cc237ef241|
|evidence/preflight/START-PREFLIGHT-REPORT.md|90355e6d46cb8db963e8ea64a6ecc09c0db9588e|
注：任务书写的 技能使用账本-A8.md 在任务目录根不存在（取回失败），实际在 reports/ 下，已按实际路径读取并在本轮按 §14 放到任务目录根。
长期必读：仓库 AGENTS.md 已读（11号纲领/FL冻结/详细设计入口/证据不跨级）；本轮为证据补正，不改设计，冲突项无。
CURRENT-STATUS.md 当时无 PROMO 条目（缺口10属实），本轮同步。

## 已完成（上一轮）/缺失（本轮补）
已完成：黑面根因修复、最终GLB本地原件、同机位图、Creator工程本地包。
缺失：route_data/props入仓、GLB原件入仓、双口径法线、十项真负测、视觉图入任务目录、Creator ZIP原件哈希、技能账本对齐、预检完整、状态同步。

## 允许/禁止
允许：仅 reports/SCENE-REBUILD-A8-001/close-001/promo-visual-quality-close-001/ 内补证与脚本整改 + CURRENT-STATUS.md 同步。
禁止：正式工程/D盘/拓扑/路线/机关/玩法/碰撞/正式相机/主角羊模型/擅自重做视觉残余。

## 适用技能
核心7项+uv-texture/vegetation/game-visuals/ai-visual-director/yang-wechat-performance/code-quality-gate，见技能使用账本-A8.md。
still-qa 无VLM端点未用；generated_video_reference_fidelity 本轮无生成任务未用（报告已修正）。

## 停止条件
任务书§16十一条；本轮未触发（原件/依赖/图片/ZIP均可取得，干净构建可复现至统计一致）。
