# 技能与学习应用账本
基线 HEAD：8b43141b2144c685e4fdc0a36d66010039d9121c（任务书基线；施工时远程 HEAD 已前进至 05b8c5b059ba3dc3d177448118858194f0210207，本轮只新增独立目录，不覆盖并发提交）。
工具：Blender 4.2.0（Linux 无头，Cycles CPU，Eevee 因缺 libEGL 不可用）、Node v24.22.1、Python3+PIL/numpy。证据等级 E0 文档/E1 离线生成/E2 自动化解析与 Blender 渲染。Creator 3.8.6 实机 E3、微信 E4、玩家 E5 均为 UNVERIFIED（本机 Linux 无 Creator，隔离工程已备好待用户 Windows 实测）。
施工前已读：CURRENT-STATUS.md、AGENTS.md、审查整改纪律、技能与学习调用清单、15 号美术总纲、forest-sea-video 记录、tree002 六份报告（按基线取回，清单 preflight/MANIFEST.json 随全包）。
| 技能 | 路径 | 实际使用 | 产出 |
|---|---|---|---|
| superpowers-using-superpowers | ~/workspace/custom-skills/superpowers-using-superpowers/SKILL.md | 入口查表选技能 | 本账本 |
| cocos-creator | ~/workspace/custom-skills/cocos-creator/SKILL.md | 3.8.6 工程结构、Effect 语法口径 | creator-project、2 份 Effect |
| cocos-creator-mobile-game | ~/workspace/custom-skills/cocos-creator-mobile-game/SKILL.md | 窄改动、不手写场景序列化（复用已验证模板） | 运行时脚本组装 |
| yang-wechat-performance | ~/workspace/custom-skills/yang-wechat-performance/SKILL.md | 预算先行、估算标注、DrawCall 优先 | PERFORMANCE-COMPARISON.md |
| game-visuals | ~/workspace/custom-skills/game-visuals/SKILL.md | 同机位对照、玩家可见差异判断 | 三组对照图 |
| ai-visual-director | ~/workspace/custom-skills/ai-visual-director/SKILL.md | 已打开核查：为视频/故事板路由，与本任务不匹配，未强行使用 | 如实记录 |
| yang-blender-asset-optimization | ~/workspace/custom-skills/yang-blender-asset-optimization/SKILL.md | LOD 预算、审计、隔离候选 | LOD 资产与指标 |
| yang-blender-export-cocos | ~/workspace/custom-skills/yang-blender-export-cocos/SKILL.md | GLB 导出参数、解析对账 | 8 件 LOD GLB+scene-base |
| shader-gen | ~/workspace/custom-skills/shader-gen/SKILL.md | 已打开核查：为 WebGL 视频特效生成器，非 Cocos 技能，未冒充使用；Effect 按 Cocos 官方 unlit 结构手写 | 2 份 Effect |
| code-quality-gate | ~/workspace/custom-skills/code-quality-gate/SKILL.md | 验收先行、红绿测试（FlowMap/LOD 逻辑） | 两份测试日志 |
| superpowers-verification-before-completion | ~/workspace/custom-skills/superpowers-verification-before-completion/SKILL.md | 宣称前跑门禁与取回核对 | gate 日志 |
学习应用：宅男下凡森林配方+距离 LOD（本轮 A）、瀑布分条带（B，16 条经对照降为 12 条推荐，未机械照搬）、小溪 Flow Map（C）；tree002 结论（painterly 候选/远景、烘焙丢包裹光）直接约束本轮结论口径。外部 AI：未调用（用户未点名）。
