# 技能与学习账本（本轮实际打开并使用，借鉴不照搬）
施工前已读：审查仓库 CURRENT-STATUS.md、AGENTS.md、reports/review-discipline/审查整改纪律V1.0.md、reports/技能与学习调用清单.md（最新版，含 16 项经验与 X 帖借鉴清单）。
## 做资产
- yang-blender-vegetation：红色只留弹簧/终点旗→三棵混元树去红改奶油黄；植被配角、草色克制。产出 assets/trees/。
- yang-blender-procedural-family：补齐橡树/松/柳与岩石家族，每种独立轮廓重心疏密。产出程序化 3 树 5 岩+悬崖。
- create-game-assets：资产管线与授权核查→MODEL-LICENSE-AND-COST-LEDGER.md。
- blender-image-to-3d + image-to-3d：混元图生 3D 资产同机位对照、减面归一化流程。
- yang-blender-uv-texture：瀑布 UV 沿流向排布、贴图 1024 预算。
- game-visuals + ai-visual-director：暖光冷影、水五层（级联/次流/白水/泡沫/水雾）。
- generated_video_reference_fidelity：对照宣传片感觉逐项核（明亮通透/蓝天春绿清水），不照搬物件。
- yang-level-design + level-design：资产尺度与地标作用核对（不改路线/机关）。
- game-feel + yang-game-feel：落水泡沫扩散/水雾反馈分级，克制不抢焦点。
## 优化导出
- yang-blender-asset-optimization：减面审计，贴图 17-18MB→1024 JPEG，总包 70MB 级→4.0MB。
- yang-wechat-performance：主包 4MB/分包账、DrawCall 估算、透明 Overdraw 登记。
- yang-blender-export-cocos + cocos-creator + cocos-creator-mobile-game + wechat-mini-game-delivery：GLB 导出规范、Creator 隔离工程、resources 双层路径。
- yang-camera：巡游相机斜俯视原则（隔离工程 SceneTour）。
- shader-gen：只借水流滚动思路，Creator 内 UV 滚动实现，未硬套视频着色器。
## 查问题
- defect-discovery + defect-fixing-verification-loop + root_cause_debugging + myths/superpowers-systematic-debugging：查出贴图同名串扰、顶点色合并丢失、父级缩放烘焙错位、贴图缩放冲掉改色四个根因并逐个修复验证。
- still-qa + yang-blender-qa-render-check：逐图判（正面/侧面/三分之四/近景），近景全方位。
- video-qa：动态帧序列查泡沫扩散/水雾上升连续性。
- continuity-check：与第一/二轮已认可方向一致性（阴影改善、树冠球簇方向、岩石层理不推倒）。
## 交付把关
- myths/superpowers-verification-before-completion + proof_of_work + evidence_before_completion_claim：审计脚本实跑、故障注入变红、证据入仓后才报完成。
- acceptance_prerequisite_inventory：Creator 测试包预置+README-E3 运行卡逐步点击。
- code-quality-gate + code-review-and-quality + evidence_code_review：施工/审计脚本验收先行、自审。
- myths/superpowers-writing-plans + executing-plans + TDD：先定 AC 再施工，审计门禁先红（删树 exit1）后绿。
- myths-security-review + myths-git-security-guard：混元日志签名链接不入仓、推送前敏感信息扫描。
- gemini-second-opinion：任务书原文+实际图发 Gemini 独立审，意见核对后采用，不作通过证据。
- muse-active-learning：贴图串扰卡住时先查根因不降标准。
## 16 项经验使用对照
用：1 色板先行、2 暖光冷影、3 接触 AO（树冠/岩石底部阴影）、6 云影（未用，样板无地面着色器）、7 水五层、8 透光边缘（水体自发光近似）、13 设备分档（DrawCall/包体账）。不用：4 天空雾（样板背景）、5 风场（待正式接入）、9 后期、10 机关反馈、11 相机手感（正式相机冻结）、12 UI、14 前30秒、15 变现、16 合规——本轮为资产样板，不适用，写明原因不硬凑。
## 未使用技能及原因
asset-import/relighting/camera-control/camera-lens-lut（视频剪辑向）、yang-blender-character-face/rigging-animation/blender-hair-grooming（主角羊冻结不碰）、yang-enemy-ai/jump-feel/momentum-physics/touch-input/audio-feedback（玩法冻结不碰）。其余视频镜头配方技能与本轮无关。
