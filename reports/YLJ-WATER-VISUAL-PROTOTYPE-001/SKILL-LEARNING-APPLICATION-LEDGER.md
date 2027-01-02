# 技能与学习应用账本
基线 HEAD daf638855e6f45f9fa83e4cc3e0fc2e7830de269（施工前远程核对为当前 HEAD）；隔离目录 reports/YLJ-WATER-VISUAL-PROTOTYPE-001/；正式工程/正式资源/冻结羊/玩法水位物理零修改。证据等级：Blender 离线渲染 E2、Creator 工程静态/类型检查 E2、Creator E3 待用户 Windows 实测 UNVERIFIED、微信 E4/E5 UNVERIFIED。执行者不自宣通过，用户审美裁决、ChatGPT 独立复审。
| 技能 | 真实位置 | 实际读取 | 具体使用 | 成果证据 |
|---|---|---|---|---|
| cocos-creator | ~/workspace/custom-skills/cocos-creator/SKILL.md | 入口与路由、版本确认、.meta 约束 | Creator 3.8.6 工程结构、resources 双层路径、脚本组件 | creator-project/ |
| cocos-creator-mobile-game | ~/workspace/custom-skills/cocos-creator-mobile-game/SKILL.md | 全文（492B） | 移动端窄改动、验证口径 | 本报告证据分级 |
| yang-wechat-performance | ~/workspace/custom-skills/yang-wechat-performance/SKILL.md | 硬约束/DrawCall/Overdraw 章节 | 五组对照、池封顶、降档方案 | PERFORMANCE-COMPARISON.md |
| game-visuals | ~/workspace/custom-skills/game-visuals/SKILL.md | 章节目录与 Gotchas | 亮点克制、焦散降强度 | 对照图 |
| ai-visual-director | ~/workspace/custom-skills/ai-visual-director/SKILL.md | 路由与禁止事项 | 技术/美术路线协调（借鉴不照搬） | TECH-DECISION |
| yang-blender-qa-render-check | ~/workspace/custom-skills/yang-blender-qa-render-check/SKILL.md | 同机位对照/光照章节 | 同机位同光照对照渲染、命名可追溯 | renders/ |
| yang-blender-uv-texture | ~/workspace/custom-skills/yang-blender-uv-texture/SKILL.md | UV/贴图/包体章节 | 环带 UV、贴图尺寸账、256 降档 | textures/ 性能表 |
| shader-gen | ~/workspace/custom-skills/shader-gen/SKILL.md | 目录与适用范围 | 明确不适用 Cocos，未硬套，仅对照思路 | 本行记录 |
| code-quality-gate | ~/workspace/custom-skills/code-quality-gate/SKILL.md | AC/生命周期章节 | 施工前 AC 冻结、池生命周期、门禁 | scripts/gate.py |
学习应用：水五层（主体/级联/白水/泡沫/水雾思路用于瀑布分层）、水面深度渐变+边缘泡沫、接触过渡治硬切、克制后期、设备分档 DrawCall<80、透明 Overdraw 控制。LYGIA 为 Prosperity 非商业许可，本轮未使用其代码，仅知悉思路；焦散/湿润/涟漪均为自研实现。Cocos Effect 语法查官方文档（docs.cocos.com Effect Syntax Guide）核实 general-vs 与 unlit 结构。
未使用：魔搭/腾讯云/Kaggle（本机足够）、19 视觉模型（本轮为技术样板非资产生成）、Postprocessing（克制后期）。
