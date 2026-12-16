# 《羊了个犟》P1 审查仓库（给 ChatGPT 的说明）

## 必读入口（长期）

- **Agent 必读规则**：根目录 `AGENTS.md`——任何新聊天、新任务开始《羊了个犟》工作前先读。
- **11 号长期必读研究文件**：`reports/design-bible-v1.1/11_爆款机制与玩家喜爱因素深度研究补充纲领.md`（归档 Commit `97d0028d82e92ac6e2efb26e751fa0f424b3b1d9`）——产品设计、玩法设计、第一关设计、动作手感与玩家体验研究的重要依据；是研究补充纲领，不是玩法冻结文件或工程实施授权。执行要求见 `AGENTS.md`。
- **设计总纲索引**：`reports/design-bible-v1.1/README.md`。
- **唯一现行设计入口（2026-12-17 第五阶段）**：`reports/FIRST-LEVEL-DETAILED-DESIGN/00-第一关详细设计总索引.md`。第一关产品总方案 V1.0 见 `reports/FIRST-LEVEL-PRODUCT-V1/FIRST-LEVEL-PRODUCT-V1.0.md`（整合结项不等于全部细节冻结）；FL-01～FL-04 为冻结决策（12 号记录）；11 号纲领为长期研究依据（RESEARCH）；PROPOSED/OPEN 不得直接实施；后续关卡储备见 `reports/FUTURE-LEVEL-DESIGN-RESERVE/`，整合记录见 `reports/DESIGN-CLEANUP-INTEGRATION/`。本 README 下文历史记录（P1/v7/v8 等）为 HISTORICAL 追溯，不再作为现行设计依据，与现行入口冲突时以现行入口为准。

## 这是什么项目

《羊了个犟》是一款微信小游戏（Cocos Creator 3.8.6 + TypeScript）。第一关《第一次犟起来》正在做灰盒地图与物理路线验证，代号 P1。

本仓库只放**计划与设计文档**，不放游戏工程代码，不含微信 AppID、密钥与账号信息。仓库公开，仅供 ChatGPT 审阅计划用。

## 三方分工（定死的）

- **Muse（阿九）**：负责工程文件与代码，按计划实施。
- **ChatGPT（你）**：负责架构审查与测试标准，审计划、给结论。
- **用户**：负责 Windows 端 Cocos Creator 实测与真机验收。

## 当前状态（2026-12-05）

- P1 步骤 0–3 已完成并通过 ChatGPT 验收：步骤 0 备份、步骤 1 可见宽测量、步骤 2 地面接口、步骤 3 V2 数据层（FIRST_LEVEL_V2）。
- P1 步骤 4 的实施计划 **v7 已获你批准实施**（审查提交 64a74e1b）。v7 §0.7 记录了 `core/fixed-timestep.ts` 的范围例外已获你明确认可，不需要再次提交审批。
- **阶段 1 已通过你的复审**（通过提交 7e1b582d）：391 项实施态 → 按你的两项裁决修复弹跳（`airborne` 加 `|| this.vel.y > 0`）并重调 L3 后，**406 项全过**（旧 176 + sweep-v2-stepper 108 + ground 42 + data 80），tsc 0、构建 0。阶段 1 的弹跳修复原样保留。
- **阶段 2 已通过你的复审**（第七提交 6b70a304）：7 个纯函数全部落实，新测试 45 项全过，合计 **451 项全过**，tsc 0、构建 0。阶段 1 的弹跳修复原样保留。
- **阶段 3 已通过你的复审**（第八提交 2cee70c8）：8 个文件符合 v7，31 项新测试符合要求，3 处判断均获接受，合计 **482 项全过**，tsc 0、构建 0，无必须修改项。
- **阶段 4 已通过你的复审**（第九提交 46751bdd）：只改 3 个文件，201 项新测试全过，合计 **687 项全过**，tsc 0、构建 0；7 处与计划不符的裁决项与 3 处判断均已处理（见阶段 4 报告第 5 节与第 3 节末）；约 10 万组合穷举证明羊在真实玩法里从不停在浮岛 B 上、plan/charge 承载在实机上可能永远触发不了的设计风险已记入报告第 8 节。
- **阶段 5 验收计划已修订，等你复审**：`reports/P1-步骤4-阶段5验收计划-2026-12-05.md`（第十一提交，见下）。按你的四处修订要求改了文档内容：① 第 13 项补了真实可执行的 timeout 触发操作（45°、七成力斜拉触发 S1，等满 6 秒，附超时与掉沟的区分）；② 第 14 项改写为必须实际落在静止浮岛 D 顶面并接地，左右半区分别验证，空中飞过对照组验证不激活；③ 第 15 项写死工具与步骤（Creator 预览 + Chrome/Edge DevTools CPU 6x slowdown），无法执行则标记「未执行」；④ 第 5 节删除了浮岛 B 停稳与检查点 C 的错误关联（C 在静止浮岛 D 上，与 B 无关，单独验收）。**只改了验收计划文档，未改代码、资源、场景、v7、v8；同步尚未开始，等你批准修订版后再由用户操作。**
- **同步包说明（2026-12-05 23:04 补充，23:15 已上传并核实）**：`yang-liao-ge-jiang-v2-stage5-scripts-2026-12-05.zip`（`assets/scripts/` **19 个** TS 文件 + `assets/resources/white.png`，无场景文件；已用 SHA-256 逐个核实与工作区一致）。SHA-256：`099b638ede0f59adccc6d59d22cfdf80158babb8695f59481802e6d23d2cd610`。仓库路径：`releases/yang-liao-ge-jiang-v2-stage5-scripts-2026-12-05.zip`；下载链接：https://github.com/sww521/yang-liao-ge-jiang-review/raw/main/releases/yang-liao-ge-jiang-v2-stage5-scripts-2026-12-05.zip 。**已于 2026-12-05 23:15 通过网页端上传入库**（阿九的推送通道只传 UTF-8 文本，无法原样传二进制，故由用户在手机上批准设备验证后、阿九用浏览器走网页 Upload files 流程上传；提交 79ccd449156343539af9e666cd8521eb7d5afa3c，1 file changed，仅此 zip，63.3 KB；阿九下载回文件核对 SHA-256 与上述值一致，字节数 64806 与原始文件一致）。同步仍须等你批准本计划后再由用户操作。
- **场景结构核查（2026-12-06，已裁决并已执行修订）**：`reports/P1-步骤4-阶段5-场景结构核查-2026-12-06.md`。你已于 2026-12-06 正式接受核查结论并裁决：① CameraRig 由 `GameBootstrap.onLoad` 运行时添加到 MainCamera，正确；② 编辑器静止状态下 Inspector 看不到 CameraRig，符合设计；③ 禁止用户手动补挂 CameraRig；④ 阶段 5 验收计划第 1 项原检查方式与实际结构不符，批准改为运行态相机跟随验证。修订已按裁决执行，见下条。
- **第 1 项修订（2026-12-06，已提交，等你复审）**：v7 §10 第 1 项与阶段 5 验收计划第 1 项已同步修订为运行态相机默认跟随模式验证；“场景文件里存有 overview=true，必须在 Inspector 取消勾选并保存”的错误描述已删除（v7 中 §0.1、§2、§4、§8、§9、§13 的同类描述一并修正）；明确 CameraRig 运行时由 GameBootstrap 添加、用户不得手动挂载；第 12 项相机全程跟随及边界验证保留不变——第 1 项检查默认模式，第 12 项检查从出生点到终点的完整跟随和边界，两项职责不同。修订 Diff：`reports/P1-步骤4-阶段5-第1项修订-diff.txt`。只改文档，未改代码、场景、资源。
- **第 1 项数值修正（2026-12-06，第二次修订，等你复审）**：你复审第十五提交后指出出生点相机 X 数值矛盾——197 是竖屏值，不能用于 V2 横屏验收。已修正：出生点相机 X 的标准改为可计算表达式 `cameraBounds(3960, view.getVisibleSize()).minX`，预览窗口 1280×720 时预期 **623.7**（容差 ±1）。数值依据已用编译产物实算核对（`cameraBounds(3960, 1280×720) = {minX: 623.678, maxX: 3336.322}`；`cameraBounds(3960, 720×1280).minX = 197.3` 即 197 的来源）。Diff 文件已更新为第二次修订后完整版，含数值依据全文。第 12 项职责不变；只改文档，未改代码、场景、资源。**在你复审通过前，用户不要开始第 1 项预览测试。**
- **A1 失败飘字 D1–D5 诊断检查单已备好（2026-12-06，等用户操作、等 ChatGPT 复审）**：复审意见：排查思路基本通过，暂不批准任何代码修改；补正：① 24 组模拟只证明所列输入参数下会触发 too-weak，不能直接证明用户此前那次实际操作必然触发，须 D3 观察确认；② D2 只能作辅助证据，不能单独认定整个世界飘字系统不可渲染；③ 诊断顺序 D1（文件版本）→ D3（确认分支）→ D4（确认节点）→ D5（节点存在但不可见时再查），D2 辅助。排查报告已按三条补正修订（§7）。检查单见 `reports/P1-步骤4-阶段5-A1失败飘字D1-D5诊断检查单-2026-12-06.md`（含 D1 的 PowerShell 核对命令与期望 SHA-256、D3/D4/D5 操作步骤与回传表）。**只读诊断，不改代码；D1–D5 须用户在 Windows 端操作并回传结果。**
- **A1 失败飘字第二轮只读排查完成（2026-12-06，等 ChatGPT 审核）**：用户已跑 D1–D5：三文件 SHA-256 全对；约 1 毫米拖动羊原地停住、无飘字；暂停后搜不到 `fx-fail-weak`；Game 节点在 (0,0,0)；搜不到 MainCamera、相机节点无 Visibility 字段。排查结论：调用链逐行审计无缺陷，D1 排除文件旧版；约 1 毫米拖动大概率被发射守卫取消（pullLength < 24）、根本没发射；480ms 寿命 + 手动暂停抓不住节点（setTimeout 暂停也不停）；UITransform、Overflow 截断、Layer/相机可见性、颜色字号、坐标系逐项排除；唯一已证实的缺陷是 spawnText 的 480ms 寿命与地面锚点（文字前半段大半被羊身/地面遮住）。最小修复只动 `EffectsView.spawnText`（寿命 480→1500ms、锚点 y+80），**本次严禁实施**；修复前还需 E1–E5（D2 其他飘字、合格 D3、录屏逐帧、场景截图、暂停时机）。报告见 `reports/P1-步骤4-阶段5-A1失败飘字未显示第二轮排查-2026-12-06.md`。
- **A1 失败飘字补充排查（RenderRoot2D）完成（2026-12-06，等 ChatGPT 复审）**：第二轮报告**暂不通过**。ChatGPT 指出关键遗漏：RenderRoot2D / Canvas 2D 渲染树。补充排查结论：① 官方文档明确“全部 2D 渲染元素必须在 RenderRoot2D 子树下”，Canvas 继承 RenderRoot2D、也是收集入口；② 按建场景的蓝本（EDITOR-SETUP.md），Game 为顶层节点、祖先只有场景根节点，Canvas 是兄弟节点、不是祖先，RenderRoot2D 在全工程 0 处提及——fx 节点不在任何 RenderRoot2D 子树中，2D 批处理收不到它；③ 实际场景文件只在用户 Windows 端，本机无法核查祖先路径，须 W1–W3（Hierarchy 祖先检查、场景文件只读 grep、Canvas 节点确认）；④ 第二轮报告两处结论撤回：“挂在 Game 下就进入渲染流程”与“羊能显示所以 Label 一定能显示”（3D MeshRenderer 与 2D UIRenderer 是两条路径）；⑤ 遮挡推断撤回——官方文档称非 Canvas 的 2D 节点须自定义材质才开启深度检测，默认 Label 材质不做深度检测，y+80 的依据随之撤回；⑥ UITransform 的 mock 注释证据作废，引擎源码本轮未取到，列为未证实、次要；⑦ 停稳 y=60 经核实成立（stepper 落地钉到 hit.top + 24 组模拟）。A–E：渲染条件不完整（缺收集入口）；RenderRoot2D 缺失是最可能的新根因；480ms 延长改为后续改进，y+80 撤回；最小修复为编辑器里给 Game 加一个 RenderRoot2D 组件（零代码改动，备选 GameBootstrap 运行时添加），**本次严禁实施**。报告见 `reports/P1-步骤4-阶段5-A1失败飘字未显示补充排查-RenderRoot2D-2026-12-06.md`。
- **A1 失败飘字 RenderRoot2D 最小修复实施计划完成（2026-12-06，等 ChatGPT 独立审核）**：用户已在 Windows 端确认 6 项：Game 本身与上方最近节点均无 Canvas/RenderRoot2D；Canvas 存在且挂 Canvas 组件、与 Game 是兄弟节点；Canvas 本身无单独 RenderRoot2D；全工程 .scene/.prefab 只读搜索 RenderRoot2D 为 0 处——**RenderRoot2D 缺失已由实际场景证实**。计划结论：推荐 **A+B 一起做**——A 为编辑器里给 Game 加 RenderRoot2D 组件，B 为 spawnText 里守卫式添加 UITransform（3 行：1 行 import + 2 行守卫添加）；官方文档要求 2D 渲染对象须同时满足“本身有 UITransform”与“是 RenderRoot 子节点”两条，当前代码两条都不满足，只做 A 不完整；Game 的运行时子节点只有 fx 飘字节点，3D 羊/地形/机关在兄弟节点下，模型节点须另加 UIMeshRenderer 才会进 UI 管线，故不影响 3D；方案 C（独立容器）为备选但更侵入（须改 GameBootstrap 接线 fxRoot），不推荐。变更：1 个场景组件 + EffectsView.ts 3 行 + EDITOR-SETUP.md 补注 + 新测试 sweep-v2-fxroot.mjs；effects.ts、GameFlow.ts、HudView.ts、RetryButton、物理、检查点、480ms、锚点均不动。验收以录屏连续多帧 + 前后对照 + 位置对照 + 种类对照证明飘字真实显示；回滚为删组件 + 单文件恢复。**只写计划，未实施，等 ChatGPT 明确批准。** 报告见 `reports/P1-步骤4-阶段5-A1失败飘字RenderRoot2D最小修复实施计划-2026-12-06.md`。
- **A1 失败飘字方案 B 实施完成（2026-12-06，第一阶段：代码；等 ChatGPT 独立审核）**：ChatGPT 已正式批准计划 v3（第三十二提交 6447e73d）的 A+B 方案；本次只实施第一阶段方案 B。改动仅 4 处：EffectsView.ts（import 加 UITransform + spawnText 守卫式添加 1 行，105 → 106 行；计划写的 import“第 8 行”实为第 7 行，已在报告中记录）、cc-mock.cjs（RenderRoot2D 桩类、addComponent 调用记录、`Node.autoUITransform` 开关、layer/scale 字段、注释修正）、新建 sweep-v2-fxroot.mjs（4 组 35 项）、EDITOR-SETUP.md（Game 节点补注 2 行，标注为第二阶段目标）。验证（阿九独立复跑）：typecheck 0、build 0、npm test 180 通过、全部 sweep-v2 共 663 通过（data 80 + failfloat 109 + flow-logic 45 + flow 202 + ground 42 + hud 11 + levelview 31 + stepper 108 + fxroot 35），**总计 843 通过、0 失败**。**引擎源码核查结果（已核实）**：Cocos Creator 3.8.6 源码证实 `addComponent(Label)` 会自动给同一节点添加 UITransform（Label 继承的 UIRenderer 带 `@requireComponent(UITransform)`；`renderable-2d.ts` 在 v3.8.6 中不存在，正确文件是 `ui-renderer.ts`）——因此 fx 节点的 UITransform 条件在运行时本来就是满足的，飘字不渲染的唯一已证实拦截点是 RenderRoot2D 祖先缺失；方案 B 不改变最终结果，但把要求写成显式保证、保证“UITransform 在 Label 之前”的顺序，保留。未改 effects.ts、GameFlow.ts、HudView.ts、RetryButton、任何 scene/prefab、Layer、相机、检查点、物理参数、480ms；未给 Game 加 RenderRoot2D；未生成同步 ZIP；未进入第二阶段。报告见 `reports/P1-步骤4-阶段5-A1失败飘字方案B实施报告-2026-12-06.md`，完整 Diff 见 `reports/P1-步骤4-阶段5-A1失败飘字方案B实施-diff.txt`，新测试源码见 `reports/P1-步骤4-阶段5-sweep-v2-fxroot.mjs`。
- **B 单文件同步包已准备并上传（2026-12-06，等 ChatGPT 审核同步包）**：ZIP `releases/yang-liao-ge-jiang-v2-stage5-b-effectsview-2026-12-06.zip`（2,291 字节，SHA-256 `ed698320fcddfe8ecd57d9f912895eb6b1896e82902ae85b9fbe44734c1ba50a`），内只含 `assets/scripts/components/EffectsView.ts`（4,818 字节，SHA-256 `9a163ae0f1904a3e375fe9a8b9354fb75a80cdc08b2df7ba545534d69b63a10f`，与源文件一致）；用 before-copy + Diff 重建比对逐字节一致，diff 恰好 2 个 hunk（import 第 7 行、守卫行第 93 行），106 行。上传提交 `e01bbe989b410f8dd0aacd9c09403cdd9789b600`（浏览器网页端上传，1 file changed，父提交为第三十三提交 e9f43b79）；阿九独立下载核对，SHA-256 与本地一致。准备说明见 `reports/P1-步骤4-阶段5-B同步包准备说明-2026-12-06.md`。**审核通过前不要覆盖 Windows 工程。**
- **第二阶段 A 实施前只读核查完成（2026-12-06，等 ChatGPT 审核）**：Windows 工程已完成方案 B 同步（仅覆盖 EffectsView.ts，Creator 3.8.6 打开正常、无红色报错）。核查结论：可按计划 v3 §4.1 → §4.3 实施第二阶段 A，前提是先完成添加前记录。Game 的父节点为场景根节点，同级节点为 MainCamera、UICamera、MainLight、Sheep、LevelRoot、Canvas（蓝本），编辑时无子节点、运行时子节点只有 fx 飘字节点；全工程 grep 确认无 removeComponent、.layer、setParent，无运行时重建 Game、替换组件、改 Layer 的逻辑；GameBootstrap.onLoad 只加 5 个组件（SheepView、LevelView、HudView、EffectsView→Game、CameraRig），不建不毁不替换节点。**旗标**：旧场景里 Sheep、LevelRoot 是 Game 的子节点，蓝本要求它们与 Game 同级，用户本次确认未含二者的父节点，v2 场景实际结构须在 Hierarchy 里看一眼再动手；安全结论在两种结构下都成立（模型节点须另加 UIMeshRenderer 才进 UI 管线；全工程无 UIMeshRenderer）。MainCamera Visibility 实际为 Default、UI_2D、UI_3D、SELECT_ALL、IGNORE_RAYCAST（与蓝本“只含 DEFAULT”不符），对修复无影响，改动超出本阶段范围、不得改。操作路径：Hierarchy 选 Game → Inspector 底部 Add Component → 2D → RenderRoot2D。报告见 `reports/P1-步骤4-阶段5-第二阶段A实施前只读核查-2026-12-06.md`。
- **第二阶段 A 实施前第二次核查完成（2026-12-06，等 ChatGPT 审核）**：对照 ChatGPT 的 Creator 实测 10 项确认。35th 报告的旗标已解除——Game、Sheep、LevelRoot、Canvas 均为同级节点，蓝本结构证实；UICamera 存在（Priority 1、DEPTH_ONLY、UI_2D 已勾）；Game Transform (0,0,0)/(0,0,0)/(1,1,1)；Sheep (120,60,0)、LevelRoot (0,0,0)；MainCamera Priority 0、SOLID_COLOR；HUD 是 Canvas 的子节点。§4.1 五门：#2、#3、#4 已闭合；#1（备份）与 #5（代码复核）仍须在同一次会话中完成。**#5 期望值须修正**：EffectsView.ts 应为 B 版 `9a163ae0…`，不是计划原文的 A1 版 `c71d3ca9…`，按旧值核会误判。仍开放：Canvas Design Resolution、UICamera 精确 Visibility 掩码（SELECT_ALL 横杠）、Hierarchy 完整列表/MainLight。备注：Canvas 多一个 cc.Widget（蓝本未写，无影响）；Sheep/LevelRoot 无 MeshRenderer 是预期的（空容器节点）。回滚有一处必要改编：不执行计划 §9.2 第 2 步（不把 EffectsView.ts 恢复为 A1 版，B 版保持不变）。报告见 `reports/P1-步骤4-阶段5-第二阶段A实施前第二次核查-2026-12-06.md`。
- **第二阶段 A Hierarchy 截图节点清单（2026-12-06，等 ChatGPT 审核）**：用户发来 Creator Hierarchy 截图的转录。顶层共 9 个节点，顺序为 Main Light、Main Camera、Game、Sheep、LevelRoot、Camera、UICamera、MainLight、Canvas；Canvas → HUD → 8 个子节点齐全。36th 报告的剩余检查“Hierarchy 完整列表与顺序 + MainLight 是否存在”已回答，但截图暴露与蓝本不符的三点：顶层多了 Main Light、Main Camera、Camera 三个节点；两个灯（Main Light、MainLight）；三个相机（Main Camera、Camera、UICamera）。此前确认的 MainCamera 对应 “Main Camera” 还是 “Camera”，截图看不出来，须以 GameBootstrap 的 mainCamera @property 引用为准。多余节点是否影响第二阶段 A 由 ChatGPT 定夺，本次不建议删除任何节点。截图原文件只存本地 files/（审查仓库只传文本）。报告见 `reports/P1-步骤4-阶段5-第二阶段A-Hierarchy截图节点清单-2026-12-06.md`。
- **第一关蓬松羊角色表现设计与技术实施计划（2026-12-06，v7 修订，等 ChatGPT 第七次审核）**：只改计划文档、修订 Diff 与本说明，未改任何代码、场景、模型、动画、音效、Prefab、Meta；未导入 GLB，未开始第一批实施。v2 按 ChatGPT 第一次审核意见修订（设计方向基本认可、当前版本不批准实施）：§1 新增四个工作区的区别与每问核查方式标注，修正 plate-missed 在第一关 V2 不可达；§9 路线 A 改为仅临时动画技术原型，路线 D 顺序提前（先 GLB 验收再定路线），GLB 数据按同日验证更新（三角面 5,864、材质 6 个超预算、GLB 136,072 字节、3 个遗留问题未修、尚未通过采用门、重导入成功 ≠ Creator 导入成功）；§10 正式采用方案一（纯表现层）+ 六条约束，方案二不采用；新增 F6 plate-missed 表现设计（代码精确触发条件，V2 不可达已标注），核实 fell / 重生调用顺序、不得为播空中翻滚延迟重生；§4 音效补齐 4 条（共 14 条），蓄力音“循环/只播一次”矛盾已统一为背景层/前景层分层规则；§5.5 删除“不超过 2 个 tween”限制，改为时间轴协调 + 低端机实测验收；§7 保护清单扩至 P1–P14；实施顺序改为 GLB 验收 → 定路线 → 第一批提案，各批独立审批。报告见 `reports/蓬松羊角色表现设计与技术实施计划-2026-12-06.md`，v1→v2 修订 Diff 见 `reports/蓬松羊角色表现设计与技术实施计划-修订-diff.txt`。v3 按 ChatGPT 第二次审核意见做最后一轮文档修订：§9 路线 D 采用门新增第 6–8 项（Creator 导入后 MeshRenderer 数量、实际 Draw Call、合批情况、目标手机帧率、内存检查；明确 212 个网格对象是待查性能风险、不得直接认定为 212 个 Draw Call；未经验证不得合并模型；帧率/内存通过阈值由门评审时按首次实测结果定）；§10 方案一明确归属第一批（新增项 1-8），补充场景重加载与 Retry 防重复播放机制（表现层标志位），明确首次触摸打断后同一次触摸正常进入蓄力；§4 第 14 条触发规则统一（第 2 次连续失败出基础不服气动作、第 3 次及以后追加短促咩叫，§3.5 F5、§4、§5.4 一致）；§7 P14 完善（禁止人工手写/改/删 `.meta`，允许 Creator 正常导入自动生成，导入后检查 UUID、引用与关联稳定性）；新增失败基础表现与完整表现区分（球体阶段只做 angle/scale，头部/耳朵/四肢动作须等身体结构路线落地，不得用临时拼接零件冒充正式角色模型）；§12.2 门 4、门 5、门 6 均明确为 ChatGPT 技术审核通过 + 用户明确批准实施，任一方未批准不得动手；新增附录 C（15 个源码文件的 SHA-256 + 字节数 + 修改时间，v2 工程无 git 仓库、文件哈希即版本标识，计划 v1 提交 2093aea1、v2 提交 66873c30）。本次修订 Diff 见 `reports/蓬松羊角色表现设计与技术实施计划-修订-diff-v2v3.txt`。v4 按 ChatGPT 第三次审核意见只修正三项：§10 亮相标志位生命周期明确为关卡会话级表现状态（跨场景重加载仍有效，不得依赖可能随场景销毁的 SheepView / GameFlow 实例变量；首次播放置位，loadLevel / Retry / 重生 / 场景重加载均不得清除，仅离开第一关或进入其他关卡时清除；只属于表现层，不参与胜负、星级、检查点；具体代码存取位置留到实施提案确定）；§5.4 loseStreak 计数范围明确为“连续重生失败次数”（fell +1、timeout +1、too-weak 中性不加不清零、plate-missed 不加、胜利清零、激活新检查点清零、关卡重试/重开清零；F5 只能在 fell / timeout 重生表现路径播放，too-weak 之后不播 F5；新增计数仍须单独变更提案）；§3.5 F1–F3 逐项拆分基础版（球体阶段，只允许整节点 angle / scale 变换）与完整版（身体结构落地后，才允许头部、耳朵、前蹄、后腿等子节点动作），修正 F3 头部歪头与前蹄挠地为完整版动作；附录 C v4 复核三文件哈希一致未变。本次修订 Diff 见 `reports/蓬松羊角色表现设计与技术实施计划-修订-diff-v3v4.txt`。v5 按 ChatGPT 第四次审核意见只修正一处批次安排矛盾：§6 第一批 1-4 明确无论身体结构是否已经具备肢体，都只做 F1–F3 基础版（F1 空中翻滚仍归第二批 2-1，不得提前；F2、F3 完整版不纳入第一批，标记为后续另行确定批次、单独提案和审批；身体结构完成不自动扩大第一批实施范围），§3.5 表后注同步澄清；§6 第二批 2-2“四脚朝天”区分两种触发方式（连续失败分支仅 fell / timeout 重生后触发、遵守 §5.4 计数规则；大力撞击分支由 onCollide 独立触发，不要求先发生 fell / timeout 重生；不改变现有碰撞判定和物理逻辑，调用链已按代码核实）；全文一致性扫查（修正第二批验收标准中 2-2 的两支验收口径，其余引用无冲突）；保留 v4 的三项修订。本次修订 Diff 见 `reports/蓬松羊角色表现设计与技术实施计划-修订-diff-v4v5.txt`。v6 按 ChatGPT 第五次审核意见只补充第二批 2-2 的两处技术描述：撞击动作统一改名为“撞石柱反应（由现有 stone 事件触发）”（stone 事件无撞击力度阈值，只按距离 `radius + 30` 与 `vel.x > 0` 发出，不得描述为已经具备力度判定）；明确四脚朝天与现有 onCollide 动作的表现层协调规则（四脚朝天优先并替代通用倾斜动作，不等待、不并行；`collision-stars` 特效照常播放；结束后恢复正常姿态、不残留；不影响蓄力、冲刺、物理、碰撞判定与现有失败流程；只定表现层协调规则，不改物理与碰撞逻辑）；保留 v5 的全部修订。本次修订 Diff 见 `reports/蓬松羊角色表现设计与技术实施计划-修订-diff-v5v6.txt`。v7 按 ChatGPT 第六次审核意见只做最后一处文字澄清：§6 第二批 2-2“两条触发路径，二选一，不可混淆”改为“两条独立触发路径，分别触发、互不依赖，不得混淆；每次事件只执行对应路径，不得重复触发同一表现。”；明确两条路径都属于第二批 2-2 的实施范围，都必须分别测试和验收（连续失败路径：fell / timeout 重生后，遵守 loseStreak 规则；撞石柱路径：由现有 stone 事件触发，不依赖连续失败次数或重生）；同步检查第二批验收标准及全文相关引用，清除“只选一种实现”的歧义；保留 v6 的全部内容（动作优先级、Tween 协调规则、collision-stars 特效、姿态复位规则、物理与碰撞保护范围均未改）。本次修订 Diff 见 `reports/蓬松羊角色表现设计与技术实施计划-修订-diff-v6v7.txt`。
- **第一只高品质蓬松羊 V2.0 已完成（2026-12-06，等 ChatGPT 审核）**：在 v1 副本上制作（v1 原件未动，哈希已核对一致：.blend `8e436f27…`、.glb `509b226e…`），未碰正式工程。修复：材质 6→5（EyeWhite 并入 WoolCream，眼白略暖、可接受）、Mouth 封口（边界边 12→0）、185 卷毛按区域合并为 CurlsBody/CurlsHead（网格对象 212→29，几何未变，包围盒与 v1 一致）；新增骨架 SheepArmature（9 根骨骼，29 个网格全部挂 Armature 修改器，静置零变形）；6 个骨骼动画（idle 待机呼吸 2.0s、charge 蓄力压低后仰 1.0s、sprint 冲刺步态可循环 1.0s、landing 落地压扁回弹 0.75s、respawn_sheepish 蔫→不服气抬头 1.5s、intro 开局亮相蜷缩弹起 1.5s，根节点无 position 动画；未做第二批动画）。实测：三角面 5,872（≤10,000）、材质 5 个、GLB 415,784 字节（约 0.41MB，≤1MB）、BLEND 1,362,296 字节、贴图 0；GLB 干净场景重导入验证通过（29 网格/5,872 面/5 材质/9 骨骼/6 动画与 .blend 逐项一致，动画逐帧采样与蒙皮实证通过，焊合后边界边 0）。预览图 10 张（正面/侧面/背面/游戏斜俯视约 −42° + 6 张动作关键帧，Cycles CPU 渲染；正面与斜俯视已由阿九亲自看过，造型合格：奶油白卷毛、粉色内耳、憨笑脸、短腿黑蹄齐全，斜俯视下脸部仍可辨）。Cocos 接入方案见 `reports/蓬松羊V2/COCOS-INTEGRATION.md`（替换 SheepView.ensure3DBody 白球的步骤、缩放换算视觉半径 0.56 → 节点 scale 60.71、物理半径 34 不变；只写方案，未实施）。**未实测**：Creator 3.8.6 实际导入、MeshRenderer 数、实际 Draw Call、合批、内存、手机帧率均未测量，须 Windows 端按接入方案第五节实测；GLB 在 Blender 侧验证通过不等于 Creator 导入成功。文件见 `reports/蓬松羊V2/`（现存 5 份文档 + 2 份原始数据；历史记录中的 .blend/.glb/10 张预览图原资源路径已不在当前仓库，见文末历史索引注记）。
- **蓬松羊 V2.0 接入第一关独立测试版本完成（2026-12-07，等 ChatGPT 审核）**：主线 A（双线并行总指令），独立测试工作区（正式工程完整复制，`diff -r` 核对一致；GLB 在 `assets/resources/sheep/`，SHA-256 与原始一致；工作区内 0 个 `.meta`）。API 核实修正接入文档 3 处错误写法（`sample('charge')` 不存在→状态级 `getState` + `setTime` + `sample()`；`setCurrentTime` 是 2.x 旧 API；`tween.stopAllByTarget` 不存在→`Tween.stopAllByTarget`），两份接入文档副本一致。5 个基础动作 + intro 全部接线（idle/charge 蓄力比采样/sprint/landing/respawn_sheepish；intro 只播一次，首次 `applyCharge` 打断；未新增 GamePhase 'intro'，未改 GameFlow）。Tween 冲突已落地处理（模型分支停用对应根节点 tween，防乘法叠加翻倍；`onWin` 加切 `idle` 是对文档表格的一处有记录的偏离）。测试：tsc 0 错、build 0 错、**891 项全过**（npm test 180 + sweep-v2 711，含新增 48 项）；同输入下模型版与白球版落点一致（1e-9 容差），物理未动。正式工程 51 个文件 SHA-256 前后对照全部一致，零改动。**未实测**：Creator 导入、MeshRenderer 数、Draw Call、合批、内存、手机帧率、骨骼动画实际播放效果、FINISHED 回切、charge 采样跟手程度全部未测量，须 Windows 端按报告 §10 验证后才能说“能跑”。报告见 `reports/蓬松羊V2.0接入第一关-独立测试版本报告-2026-12-07.md`。
- **蓬松羊 V2.0 接入验收完成（2026-12-07，等 ChatGPT 审核）**：A 线（下一阶段任务指令）。API 全部按 cocos-engine tag v3.8.6 源码逐行重核（不再用 3.8.5/develop）：组件方法与状态方法已区分，`sample()` 返回值是 `WrappedInfo` 不是 `void`；`WrapMode` 真实值 Default 0、Normal 1、Reverse 36、Loop 2、LoopReverse 38、PingPong 22、PingPongReverse 54——测试桩写的 0/1/2/3/4/5/6 其中 5 项错误，游戏代码只用符号名、无行为影响，未改代码、留后续提案；GLB 导入自动加组件（U1）与暂停态采样真机表现（U2）未核实。intro 打断基本符合已批准方案，窄缺口：纯按下不动超 1.5s 时 intro 会播完才回 idle，影响极小，未改 GameFlow。Windows 验收包已备好（独立测试工程压缩包，GLB SHA-256 与原始一致，0 个 `.meta`、0 个符号链接、不含 node_modules，干净目录复跑 891 项全过）。未实测 17 项，须 Windows 端按操作说明验证。报告见 `reports/蓬松羊V2.0接入-API核实报告-2026-12-07.md`、`reports/蓬松羊V2.0接入-动画状态与触发说明-2026-12-07.md`、`reports/蓬松羊V2.0接入-Windows验收操作说明-2026-12-07.md`。
- **三个开发工具实际验证完成（2026-12-07，等 ChatGPT 审核）**：B 线（下一阶段任务指令），每工具都用实际小任务验证。OhMyGame：**暂缓**——Cocos 插件真实存在（官方预装清单含 cocos-creator 0.1.1，实物 SHA-256 与清单一致），但无 Linux 安装包、本机跑不了，且插件读版本依赖 `creator.version`、本工程目录两者皆无。Context7：**暂缓**——MCP 服务器在本机直连全通（9 次真实调用），但点名 3.8.6 查 `SkeletalAnimation` 时回退到 4.0 文档或只给 native 片段，版本锁定承诺未兑现；且本环境无 Muse 原生 MCP 接入入口。Omni Game Studio：**放弃**——三重核实无许可证（GitHub API `license: None`、全树无 LICENSE 文件、README 无声明），两个 skill 全文 0 处 3.8.6 API 内容，验收指标是占位符；仓库已改名（`omni-game-studio-codex` → `omni-game-studio`）。报告见 `reports/三个开发工具实际验证报告-2026-12-07.md`。
- **浮岛 B 停稳机制专项诊断完成（2026-12-07，等 ChatGPT 审核）**：只读诊断（2026-12-06 23:05 下达、23:14 暂停后恢复）。完整枚举 6,289,920 发：接触浮岛 B 647,408 次，停稳在 B 上 789 发。**结论：极少数可触发**——789 发全部来自从检查点 C / 浮岛 D 向左回拉（T3）；正向玩法（出生点、检查点 A、检查点 B 出发，T1，4,717,440 发）停稳 0 次。此前“羊从不停在 B 上”的说法不成立（789 个反例），但“正向玩法里从不停在 B 上”成立。根因：正向到达 B 时水平速度恒 ≥98（检查点 B 出发）/ ≥227（检查点 A 出发），在 160 宽且以最高 167.6/s 移动的浮岛上滑不到 <20 就滑出去了；唯一停稳路径是从检查点 C/浮岛 D 近乎垂直回拉、借小初速水平分量在 B/C/D 三座浮岛间多次弹跳磨掉速度后恰好落在 B 上。**不建议现在修改**（承载通路已被证实可达、代码无 bug、正向通关不依赖停上 B）；建议方案四（设计澄清）：确认 B 的角色是“弹跳通过平台”而非“停站乘载平台”，把阶段 5 相关实机项改为“已知极罕见”。报告见 `reports/浮岛B停稳机制专项诊断报告-v1.md`。
- **浮岛 B 停稳机制专项诊断第二轮完成（2026-12-07，等 ChatGPT 审核）**：只读验证。A：检查点 B 出发局部精细搜索（角度 78–90° 步进 0.1° × 蓄力 0.50–0.90 步进 0.01 × 相位 1/120 秒，共 1,785,960 发），接触 B 23,636 次，**停稳 0 次**；最小站立 |vx| 24.31（85°/0.84/t0=2.5583，连续 137 帧），仍高于阈值 20，差距 4.31，<22 的发数为 0——**无可重复停稳窗口**。84°/0.70/t0=2.7 精确复现（timeout、min |vx| 25.18、连续 136 帧/累计 142 帧已区分）。B：补充 3 个地面停稳出发点（高台 max/min、中段地面 median）× 786,240 发 = 2,358,720 发，接触 B 350,890 次，**停稳 0 次**，三点最小 |vx| 分别为 44.85/50.63/201.8——**无正向停稳路线**；A 与 B2 均为抽样网格，不宣称连续输入空间已被完全证明；B0 停稳位置记录有 20,000/出发点的截断上限，未记录的 418,300 发停稳位置未经分段统计。C：真实 GameFlow 驱动，停稳后 90 帧 plan 阶段逐帧核对——首个 plan 帧承载即接通、90 帧始终站在 B 上、偏移量恒为 −44.25246、每帧 dx 误差为 0、y 恒 220、节点每帧同步、累计位移与浮岛位移一致（差 2e-6）——**承载逐帧正确，无延迟/跳变/脱离**；停稳点 2862.07 与第一轮算例 2861.86 差 0.21 已查清（触摸反推蓄力精度 4.5e-5，物理与承载本身无差异）。**设计不需要调整，维持方案四**。正向累计 10,434,600 发网格发射、838,741 次接触，停稳 0 次。报告见 `reports/浮岛B停稳机制专项诊断报告-第二轮-2026-12-07.md`。
- **蓬松羊 V2.0 一键自动验收工具完成（2026-12-07，等 ChatGPT 审核）**：sheep-acceptance v1.0.0。技术方案先行：Creator 3.8.6 自动化限制 12 条（L1 扩展无法以编程方式启动/停止预览、L6 Draw Call/FPS/内存无编辑器消息接口、L12 编辑器内 `sample()` 跳过事件采样不触发 FINISHED 等），结论是没有“一个按钮全自动验完”的方案，采用四级混合方案（A Node 静态 → B 编辑器扩展 → C 扩展采样 + 预览人工 → D 真机人工）。Node 检查器真实运行（2026-12-07 10:03:30 CST，退出码 0）：33 项中通过 13 项、失败 0 项、警告 1 项（S12 无场景文件，预期状态）、尚未验证 19 项；**A 级通过，B/C/D 级尚未验证**（须 Windows 端扩展/预览/真机，未伪造成已验证）。模型基准全部一致：415,784 字节、SHA-256 `96e75c59…`、5,872 tris、29 网格、9 骨骼、5 材质、6 动画；动画时长与 V2.0 报告一致（idle 2.000s、charge/sprint 1.000s、landing 0.750s、respawn/intro 1.500s）；**Mouth 边界边实测 0**（位置焊接后；直接按索引计数 5,232 条是 glTF 导出器拆分顶点的假象，首次运行误判后已修正方法并如实记录）。扩展（菜单一键）覆盖 B 级 E1–E6 与 C 级 R1–R2，只读检查，不改被测对象；扩展本身未实测（本机无 Creator），标【待 Windows 端验证】。加工具后测试重跑 **891 通过、0 失败**（阿九独立复跑：本机工作区与干净目录解压 ZIP 均通过）。- **蓬松羊 V2.0 一键验收工具 v1.1.1 修正完成（2026-12-07，等 ChatGPT 再次复审）**：按 ChatGPT 对 v1.1.0 的复审意见修了两处——① E6a：`evaluateE6` 新增显式输入 `sceneState`（只认 `loaded`/`not-loaded`/`unknown`，缺失或非法值按 `unknown` 处理并写明），容器不存在 + 场景已加载且要求 Sheep 时判**失败**，场景未加载/无法确定时标**尚未验证**，旧的“无节点直接判通过”已删除；② 动画采样由 3 点（0%/50%/100%）改为 5 点（0%/25%/50%/75%/100%），六个动画分别检查、九根骨骼分别记录 position/rotation/scale、每个采样点保留原始数据；“抽样不能替代完整动画视觉验收”写在 scene.js 注释、main.js 报告模板、技术方案 §五与检测报告 §二。新增专项测试 20 项（E6a 三态 7 项、5 点采样 11 项、版本号同步 2 项；含“25% 偏转 30°、50% 恢复”动画的新旧采样对照：新版检出、旧版漏检）。重跑：node --check 5 文件通过、tsc 0、build 0、npm test 180 通过、sweep-v2 790 通过，**总计 970 通过、0 失败**；A 级静态验收 36 项（14 通过、0 失败、1 警告、21 尚未验证），A 级通过；B/C/D 级仍全部尚未验证（须 Windows 端扩展/预览/真机）。报告见 `reports/蓬松羊V2.0一键验收工具-检测报告-v1.1.1-2026-12-07.md`。
- **蓬松羊 V2.0 一键验收工具 v1.1.1 统计一致性核查完成（2026-12-07，等 ChatGPT 复审）**：用户复审发现检测报告 §一“A 级 16 项全部通过”与 §三“总计 36 项：通过 14、失败 0、警告 1、尚未验证 21”矛盾。核查结论为 **(a) 报告文字错误**：原始 JSON（accept-20261207-104703.json）summary 为 total 36、pass 14、fail 0、warn 1、notYet 21，.md 与 .log 三者一致；accept.mjs 第 293–301 行按状态计数、级别结论为 `A: aFail === 0 ? '通过' : '未通过'`，代码的“A 级通过”定义是“16 项中失败 0 项”，不是“16 项全部通过”；A 级 16 项实际为通过 14 项（S1–S11、S14、S15、S16）、警告 1 项（S12，无场景文件，预期状态）、尚未验证 1 项（S13）、失败 0 项。只修正报告：§一第 10 行改为“A 级 16 项中失败 0 项，结论通过；其中通过 14 项、警告 1 项（S12）、尚未验证 1 项（S13）”，新增 §九核查修正说明与附录 36 项逐项表；技术方案与用户操作说明无此表述，未改；工具代码、检测结果、原始 JSON 均未动。重跑 accept.mjs 新运行汇总与 104703 运行完全一致；970 项测试仍全过。报告见 `reports/蓬松羊V2.0一键验收工具-检测报告-v1.1.1-2026-12-07.md`。
- **蓬松羊 V2.0 一键验收工具 v1.1.2 修正完成（2026-12-07，等 ChatGPT 复审）**：用户在 Windows 端用 v1.1.1 实测复现两处缺陷后下达修复。① E3 动画名识别错误：旧版取子资源字典键的最后一段当动画名，但 3.8.6 实测键是 UUID（如 1f586、3d705），6 个剪辑全判缺失；新版 `resolveClipNames` 按顺序读真实名——子资源值 AssetInfo 的 `name` 字段，次取 query-asset-meta 对应 uuid 的 subMeta 的 `name`（全等或 uuid 后缀匹配），两处无名则列入未解析、标**尚未验证**，绝不编造名字、不判通过；`matchClipNames` 改为对真实名精确全等比较（v1.1.0 规则保留），报告逐条写出 uuid→真实名映射与来源；判定顺序改为重复 → 失败、有未解析 → 尚未验证、缺失 → 失败、仅多余 → 警告。② E5 场景树查询报错：`query-node-tree` 在 3.8.6 返回根节点对象（带 uuid/children）不是数组，旧代码 `(tree || []).map` 抛错；新版 `normalizeNodeTree` 兼容数组 / `{children}` / `{result}` 包裹 / 节点字典 / 空返回，无法解析时 E5 标**尚未验证**并写明实测形状，绝不判失败；`query-node-tree` 抛错同样标尚未验证（接口错误不是场景失败，v1.1.1 在此判失败是错的，已改掉）。另核实 `tools/acceptance/accept.mjs` 无同类 bug（它直接读 GLB JSON 的 `animations[i].name`），不用修。新增专项测试 33 项（⑦ E3 真实名解析 18 项、⑧ E5 归一化 13 项、① E3 旧测试新增 mapping 证据 1 项、⑤ 版本同步新增 WINDOWS-README 核对 1 项；专项由 79 项增至 112 项）。重跑：node --check 5 文件通过、tsc 0、build 0、npm test 180 通过、sweep-v2 823 通过，**总计 1,003 通过、0 失败**；A 级静态验收 36 项（14 通过、0 失败、1 警告、21 尚未验证），A 级通过；扩展加载与菜单保留只做了 Linux 端结构核对（package.json 合法、菜单与 `runAcceptance` 导出在），记为“Linux 未实测，须 Windows 端验证”；B/C/D 级仍全部尚未验证（须 Windows 端扩展/预览/真机）。报告见 `reports/蓬松羊V2.0一键验收工具-检测报告-v1.1.2-2026-12-07.md`。
- **蓬松羊 V2.0 一键验收工具 v1.1.3 修正完成（2026-12-07，等 ChatGPT 复审）**：用户在 Windows 端用 v1.1.2 实测复现三处失败（B-E3、B-E5、B-E6a）后下达修复，v1.1.2 全部文件与旧 ZIP 保留。① E3 动画名后缀识别：旧版直接比对真实名，但 3.8.6 实测子资源名带 `.animation` 类型后缀（`idle.animation` 等 6 个），全等比较必然不等；新版 `normalizeClipName` 仅去掉末尾一个小写 `.animation` 得逻辑名（无后缀原样保留；恰好 `.animation`、中间含、其他任何后缀一律判未知后缀、不猜测），`matchClipNames` 改为对逻辑名精确全等比较（大小写敏感），判定顺序改为重复/歧义 → 失败、未知后缀 → 失败、有未解析 → 尚未验证、缺失 → 失败、仅多余 → 警告；`.animation` 是类型后缀的依据是官方文档《Model Assets》列出的子资源类型后缀（`.material` / `.mesh` / `.texture` / `.animation` / `.skeleton` / `.prefab`）。② E5/E6a 场景身份守卫：v1.1.2 实测场景顶层只有 Main Light、Main Camera——新建空白场景的默认内容，旧版把它当第一关场景核对判失败；新版 `sceneGuard` 以顶层节点内容为准绳（缺 Game → E5/E6a/E6b/E6c 一律标尚未验证并写明实测顶层清单与“疑似空白新建场景”，Game 在场才按原规则核对）、query-node-tree 根 dump 的 name/uuid 记为场景身份；官方文档未确认有 scene 身份查询消息，不编造消息名。③ E6a 逻辑本身不变（正确场景下容器 Sheep 无 SkeletalAnimation 是预期状态仍判通过），只在错误场景下不再连带判失败。另核实 `tools/acceptance/accept.mjs` 无同类 bug（直接读 GLB JSON 的 `animations[i].name`），不用修。新增专项测试 33 项（⑨ E3 规范化 20 项、⑩ 场景守卫 13 项；专项由 112 项增至 145 项），另有一次自我纠错：新 `normalizeClipName` 曾用 `indexOf` 触发 E6-h 源码守卫，已改为正则判断、守卫不动。重跑：node --check 5 文件通过、tsc 0、build 0、npm test 180 通过、sweep-v2 856 通过，**总计 1,036 通过、0 失败**；A 级静态验收 36 项（14 通过、0 失败、1 警告、21 尚未验证），A 级通过；端到端模拟 8/8（用户 v1.1.2 真实数据形状：带 `.animation` 后缀的 6 个名归一后通过、空白场景判尚未验证）；扩展加载与菜单保留只做了 Linux 端结构核对（package.json 合法、菜单与 `runAcceptance` 导出在），记为“Linux 未实测，须 Windows 端验证”；B/C/D 级仍全部尚未验证（须 Windows 端扩展/预览/真机）。报告见 `reports/蓬松羊V2.0一键验收工具-检测报告-v1.1.3-2026-12-07.md`。
- **蓬松羊 V2.0 一键验收工具 v1.1.4 修正完成（2026-12-07，等 ChatGPT 复审）**：用户在 Windows 端用 v1.1.3 实测复现唯一失败项 B-E5 后下达修复，v1.1.3 全部文件与旧 ZIP 保留。E5/S13 期望顶层节点名写错：工具写 `MainCamera`，正式场景实际节点名是 `Main Camera`（带空格，Creator 新建场景默认相机节点名；v1.1.3 实测 9 节点顶层清单与 v8 设计文档 §65 一致）；指南 EDITOR-SETUP.md:35 的 `MainCamera` 只是建议名（“名字只是建议，不靠名字”），GameBootstrap 只认拖进 `@property` 的引用，不认名字。只改验收规则两处常量（main.js 与 accept.mjs 的 `EXPECTED_TOP_NODES`）与两处说明文字，不改场景、不改 GameBootstrap.ts、不改 CameraRig.ts；多余节点 Camera、MainLight 仍不判失败，清理等 ChatGPT 裁决；E6b、E6c 与 C/D 级判定逻辑不动，仍标尚未验证。新增专项测试 13 项（⑪ E5/S13 节点名：两处常量解析比对、实测 9 节点清单通过、旧名冒充判失败、空白场景缺 6 项、源码守卫、E6b/E6c 未动回归守卫；专项由 145 项增至 158 项）。重跑：node --check 5 文件通过、tsc 0、build 0、npm test 180 通过、sweep-v2 869 通过，**总计 1,049 通过、0 失败**；A 级静态验收 36 项（14 通过、0 失败、1 警告、21 尚未验证），A 级通过；S13 直接模拟阳性通过、阴性对照（MainCamera）失败，证明精确比对；E5 的 Linux 证据边界已在报告 §四写明（最终成立须 Windows Creator 实测）；扩展加载与菜单保留只做了 Linux 端结构核对，记为“Linux 未实测，须 Windows 端验证”；B/C/D 级仍全部尚未验证（须 Windows 端扩展/预览/真机）。另有一项待用户在编辑器里确认：GameBootstrap 的 `mainCamera` 一栏拖的是 `Main Camera` 还是多余的 `Camera`（工具不代判）。报告见 `reports/蓬松羊V2.0一键验收工具-检测报告-v1.1.4-2026-12-07.md`。
- **蓬松羊 V2.0 运行时加载故障只读诊断完成（2026-12-07，等用户鉴别确认）**：用户在 Windows 端用 v1.1.4 预览第一关，游戏能启动但画面只有白色圆圈、无蓬松羊模型，Console 无报错、无任何 SheepView 相关日志。只读排查结论：最可能的原因是预览实际运行的正式版 SheepView.ts（168 行 / 6,999 字节，根本没有 loadModel），不是测试版（341 行 / 16,375 字节）；白球、零日志、无模型三项观测与正式版行为逐项吻合，与测试版逐项矛盾（测试版 onLoad 无条件调用 loadModel，失败必打 warn、成功必见模型并销毁白球）。resources.load 路径、类型、目录三项核实无误；GameBootstrap.onLoad、GameFlow.start/loadLevel 的启动链无门控；白球已排除为 Sheep3DBody（第一关无 salt 机关，星星为金色）。用户需在 Windows 端做 10 秒鉴别：确认 Creator 打开的工程路径、测试工程 SheepView.ts 的字节数/是否含 loadModel；若文件已是测试版，再查 Console 的 Warn 过滤与预览窗口 DevTools。未修改任何文件，未提交代码。报告见 `reports/蓬松羊V2.0运行时加载故障-只读诊断-2026-12-07.md`。
- **蓬松羊 V2.0 正式接入准备只读分析完成（2026-12-07，等 ChatGPT 审核）**：只读分析，未改任何文件、未复制模型、未提交代码。结论：测试版 SheepView.ts 相对正式版净增 173 行（168→341 行），12 个公开方法签名未变；正式工程 19 个 TS 脚本中仅 SheepView.ts 不同，GameFlow、SprintStepper、first-level、level-ground 四个核心文件 SHA 与正式版逐个一致；模型加载 9 组 API 全部合规（沿用 A 线 v3.8.6 源码核实结论，本机无引擎源码副本未重复下载）；GLB 导入即 Prefab 资产，不需要人工创建 Prefab，`resources.load('sheep/fluffy-sheep-v2', Prefab, cb)` 类型与路径写法均正确；6 个动画名与 GLB 直读逐项一致；最小接入方案 3 个文件（新增 GLB、SheepView.ts 采用测试版、cc.d.ts 同步 +54 行），**其中 5 个 WrapMode 数值须先改成 3.8.6 真实值**（Reverse 36、Loop 2、LoopReverse 38、PingPong 22、PingPongReverse 54；测试版 cc.d.ts 第 170 行现为 2/3/4/5/6 是错的，已实测确认；正式版 cc.d.ts 无 SkeletalAnimation/WrapMode，167 行 vs 测试版 221 行）；逐项风险 R1–R10；未核实清单 U1–U9 全部须 Windows 端验证。报告见 `reports/蓬松羊V2.0正式接入准备-只读分析报告-2026-12-07.md`，SheepView Diff 见 `reports/蓬松羊V2.0正式接入-SheepView-Diff-2026-12-07.txt`。**ChatGPT 审核通过之前，禁止合入正式工程。**
- **蓬松羊 V2.0 正式接入准备第二轮只读核查完成（2026-12-07，等 ChatGPT 再次审核）**：按 ChatGPT 对 fa26b0b6 的复审意见（方向合理、暂不批准合入）核查 6 个问题，全部以 cocos-engine tag v3.8.6 源码为准核实。结论：① SkeletalAnimation 改为根节点优先 + 递归子节点（`getComponentInChildren` 真实存在，只查子节点、深度优先、首个匹配；组件实际挂在哪仍须 Windows 实测 U1）；② 白球回退改为先实例化、查组件与 6 个剪辑、全部合格再挂载、白球最后摘，任一步失败白球完整保留（挂载前不能用 `getState` 查剪辑，state 是 onLoad 时才创建，须查 `anim.clips`）；③ intro 最小打断是 GameFlow.onTouchStart 内 +1 行调 `sheep.interruptIntro()` + SheepView 新增公开方法，不改蓄力输入、胜负流程与物理逻辑；④ FINISHED 回调参数是 `(type='finished', state=结束的 AnimationState)`、延迟事件帧末派发，修正为用回调参数识别结束动画 + 双守卫；⑤ 异步加载竞态真实存在（首次发射最快 0.2–0.3 秒，白球 tween 目标是 Sheep 根节点、挂载后仍会作用于模型），最小处理是挂载时 `Tween.stopAllByTarget(this.node)` + 复位根节点变换 + `airborne` 标志；⑥ WrapMode 五个数值已按源码修正（Reverse 36、Loop 2、LoopReverse 38、PingPong 22、PingPongReverse 54；依据 `cocos/core/geometry/curve.ts:361-369`）。提案版 SheepView.ts 未过 `tsc`（本轮只读约束不跑构建，实施轮必须跑）；正式接入预计修改文件 6 项（新增 GLB、SheepView.ts、正式 cc.d.ts、GameFlow.ts +3 行、测试 cc.d.ts、测试 cc-mock.cjs）；未验证清单 U1–U9。其他文件 Diff 原合版因两段共用同一路径头无法一次 `patch` 通过，已按原内容拆为测试工程与正式工程两份（内容一字未改）。报告见 `reports/蓬松羊V2.0正式接入准备-只读分析报告v2-2026-12-07.md`，SheepView 最小接入 Diff 见 `reports/蓬松羊V2.0正式接入-SheepView-最小接入Diff-v2-2026-12-07.txt`，其他文件 Diff 见 `reports/蓬松羊V2.0正式接入-其他文件Diff-v2-测试工程-2026-12-07.txt` 与 `reports/蓬松羊V2.0正式接入-其他文件Diff-v2-正式工程-2026-12-07.txt`。**ChatGPT 再次审核通过、用户明确批准之前，禁止正式合入。**
- **蓬松羊 V2.0 正式接入准备第三轮 Q5 矛盾修正完成（2026-12-07，等 ChatGPT 再次审核）**：按 ChatGPT 对 d04e0fec 的复审意见（Q1/Q2/Q3/Q4/Q6 认可，Q5 代码与报告不一致、暂不批准合入）修订。矛盾已复现：v2 提案代码在 onLand 后挂载时实际首播 sprint（`airborne` 仍为 true），但 v2 报告 §5.4 误写 idle，以代码为准、报告错；另发现 v2 代码在 onLose 后挂载会误播 idle、跳过 1.5s 的 respawn_sheepish 蔫动作。新方案删掉 `airborne` 单布尔，改为 `inSprint`（是否仍在当前冲刺流程）+ `pendingClip`（最近一次应播动画）+ `lastChargePower`（最近一次蓄力比）三件事分开记，挂载首播由三者联合决议；A–G 七场景与蓄力中、intro 三边界均已逐项定死（B 落地后首播 sprint 不是 idle，E 失败重生前首播 respawn_sheepish 不是 idle）。新增 Q1/Q4/Q5 专项测试 46 项（Q1 三态 12、Q4 延迟 FINISHED 6 含对照与 Q4-c 已知残留、Q5 27 + 收尾 1），/tmp 副本内 1016 项全过、0 失败（46 + 48 + 180 + 742），负对照同一套测试跑 v2 代码 35 通过、11 失败；另纠正 3 处 v2 沿用的错误源码引用（`stopAllByTarget` 为 tween.ts:814-816、`resources.load` 依据为 asset-manager.ts:363-369 + bundle.ts:227-260、`resources.ts` 在 3.8.6 不存在），补测试工程 cc.d.ts 漏的 Node +3 行（v2 提案版在测试工程内 tsc 报 TS2339，已实测复现）。未验证清单 U1–U14。报告见 `reports/蓬松羊V2.0正式接入准备-只读分析报告v3-2026-12-07.md`，SheepView 最小接入 Diff v3 见 `reports/蓬松羊V2.0正式接入-SheepView-最小接入Diff-v3-2026-12-07.txt`，Q1/Q4/Q5 专项测试 Diff 见 `reports/蓬松羊V2.0正式接入-Q1Q4Q5专项测试Diff-v3-2026-12-07.txt`，测试 Mock 扩展 Diff 见 `reports/蓬松羊V2.0正式接入-测试Mock扩展Diff-v3-2026-12-07.txt`（before 是 v2 提案版 mock，须先应用 v2 Diff C-测试工程 §2）。**ChatGPT 再次审核通过、用户明确批准之前，禁止正式合入。**
- **蓬松羊 V2.0 Windows 正式接入实施包 v2.1 最终文档修订完成（2026-12-07，等 ChatGPT 复审）**：按 ChatGPT 对 v2 的复审意见修订，v1/v2 原件保留。① 统一文档版本引用：四份文档交叉引用全部指向 v2.1 文件名（旧版实施文档引用 0 残留）；② 补齐第四份文档 SHA-256：前三份 v2.1 文档的值（手册 `28fb4fd0…`、清单 `50f895a2…`、回滚方案 `2b836b85…`）已写入文件清单 v2.1，文件清单 v2.1 自己的完整 SHA-256 为 `4261df2673ffbdc4f92b7d09d4e77c9e9c335e67228e54f041fc0b8873ea846c`（见本轮交付记录，不自引用）；③ 降低用户命令行操作要求：删掉要求用户运行 `certutil` / `node` / `npm` 的步骤，GLB 核验保留 7-Zip 图形界面方法（没装就跳过，另加文件资源管理器核对大小 415,784 字节），Node/tsc/npm test 改由阿九在 Linux 独立测试工程运行，原始日志见 `reports/蓬松羊V2.0-独立测试工程自动化验证原始日志-v2.1.txt`（1016 通过、0 失败，模拟层与类型检查层结果，不是 Creator/真机验证）。实施手册 v2.1 见 `reports/蓬松羊V2.0-Windows正式接入实施手册-v2.1.md`，导入验收清单 v2.1 见 `reports/蓬松羊V2.0-Windows模型导入验收清单-v2.1.md`，代码接入顺序与回滚方案 v2.1 见 `reports/蓬松羊V2.0-Windows代码接入顺序与回滚方案-v2.1.md`，文件清单与 SHA-256 v2.1 见 `reports/蓬松羊V2.0-正式接入文件清单与SHA256-v2.1.md`。**文档修订完成不等于正式接入获批，最终是否可以开始 Windows 操作，由 ChatGPT 复审后决定。**
- **TypeScript 类型检查证据补充完成（2026-12-07，等 ChatGPT 复审）**：在 `/tmp` 独立测试工程副本内实际运行 `npm run typecheck`，退出码 0、0 错；被检查文件含 v3 版 SheepView.ts（`71c3a784…`）、测试工程 cc.d.ts（`cfec1c5f…`，手写桩声明）与补齐 interruptIntro() 调用的 GameFlow.ts（`1883e683…`，只在 `/tmp` 副本内按已批准 Diff 补 +3 行，真实工程未动）；原始日志见 `reports/蓬松羊V2.0-独立测试工程TypeScript类型检查原始日志-v2.1.txt`；tsc 通过不等于 Creator API 已验证，U1–U14 + W1–W4 仍待 Windows 端验证。**不代表正式接入获批，等 ChatGPT 复审。**
- **蓬松羊 V2.0 Windows 正式接入实施包 v1 完成（2026-12-07，等 ChatGPT 复审）**：按第三轮方案 v3 起草的实施准备材料，只准备、不改工程。阶段 A 备份（图形界面复制整个工程到新备份文件夹，不覆盖 2026-12-05 备份）、B 模型准备（GLB 从审查仓库 `reports/蓬松羊V2/` 下载，已核实 raw 链接下载件与原始文件逐字节一致，SHA-256 `96e75c59…`，415,784 字节；只复制不移动，不手写 .meta）、C 模型导入检查（C0–C8 清单，只要求一张关键截图：Prefab 里挂 SkeletalAnimation 的节点 + Inspector 的 Clips 列表；多组件时记录并暂停）、D 代码接入顺序（SheepView.ts v3 → 正式 cc.d.ts → GameFlow.ts `interruptIntro` +3 行 → 测试工程 Mock 与 Q1/Q4/Q5 测试；批准后由阿九提供同步包，用户只做文件资源管理器复制粘贴）、E 自动化验证（Node 模拟 / tsc / Creator 预览 / 微信开发者工具 / 真机五层，前一层结果不得代替后一层）、F 回滚（恢复原始白球版本、清理新增资源、原始 GLB/BLEND 不动）。七项技术风险逐项写入（Q4-c 残留、charge 采样、挂载位置、Tween 冲突、`introPlayed` 未决、缩放 60.71 为候选值、原始文件保护）。未验证事项 18 项（U1–U14 + W1–W4）。用户在 Windows 端完成的操作共 25 项，全部图形界面。实施手册见 `reports/蓬松羊V2.0-Windows正式接入实施手册-v1.md`，导入验收清单见 `reports/蓬松羊V2.0-Windows模型导入验收清单-v1.md`，代码接入顺序与回滚方案见 `reports/蓬松羊V2.0-Windows代码接入顺序与回滚方案-v1.md`，文件清单与 SHA-256 见 `reports/蓬松羊V2.0-正式接入文件清单与SHA256-v1.md`。**ChatGPT 审查实施包通过、用户确认备份、模型导入检查完成之前，禁止修改正式工程。**
- **蓬松羊 V2.0 Windows 正式接入实施包两项安全修订 v2 完成（2026-12-07，等 ChatGPT 复审）**：按 ChatGPT 对实施包 v1 的复审意见修订，v1 四份文档原件保留。修订 A——备份与回滚安全：备份前须完全关闭 Cocos Creator 3.8.6，确认退出后再复制整个工程文件夹，备份保留完整目录结构、资源与 `.meta`，完成后核对关键文件并记录备份时间（`备份记录.txt`）；回滚禁止“先删原工程再复制备份”，改为先把当前工程重命名为 `yang-liao-ge-jiang-v2-failed`、再把备份复制回来改回原名，确认成功后暂留 `-failed` 文件夹，恢复后仍异常就停下、保留现场、发截图等 ChatGPT 裁决；备份/恢复步骤全部图形界面。修订 B——模型下载固定版本：不再用 main 分支链接，固定到提交 `766b17ab87e52a1edafcaf47d470c36835f59fb3`（已实测核实：该提交 raw 下载件 415,784 字节、SHA-256 `96e75c59…`，与原始文件逐字节一致），下载后 SHA-256 校验保留，校验不一致禁止导入。实施手册 v2 见 `reports/蓬松羊V2.0-Windows正式接入实施手册-v2.md`，导入验收清单 v2 见 `reports/蓬松羊V2.0-Windows模型导入验收清单-v2.md`，代码接入顺序与回滚方案 v2 见 `reports/蓬松羊V2.0-Windows代码接入顺序与回滚方案-v2.md`，文件清单与 SHA-256 v2 见 `reports/蓬松羊V2.0-正式接入文件清单与SHA256-v2.md`。**文档修订完成不等于正式接入获批，最终是否可以开始 Windows 操作，由 ChatGPT 独立复审后决定。**
报告见 `reports/蓬松羊V2.0一键验收工具-检测报告-2026-12-07.md`。
- **蓬松羊 V2.0 一键验收工具 v1.1.0 修正完成（2026-12-07，等 ChatGPT 复审）**：按 ChatGPT 对 v1.0.0 代码 Diff 的审查意见修了三处——① scene.js 废弃只比位置的 `collectPositions()`，改为按 GLB `skin.joints` 的 9 根骨骼逐根采样 position/rotation/scale（位置欧氏距离、旋转四元数夹角、缩放分量最大差），非骨骼节点不计入骨骼结论，采样异常标失败/尚未验证不判通过，逐骨骼原始数据写进报告 JSON；② main.js E6 拆为三层（E6a 容器 Sheep 节点无组件是预期状态判通过、E6b SheepView 静态缺失标尚未验证、E6c 运行时实例可取时查实例子树、取不到标尚未验证并说明原因），代码无任何 `addComponent` 调用；③ main.js E3 取消 indexOf 包含匹配，改为精确匹配，输出实际/缺失/重复/多余四类清单。新增专项测试 `tools/verify/sweep-v2-acceptance.mjs` 59 项。重跑：node --check 5 文件通过、tsc 0、build 0、npm test 180 通过、sweep-v2 770 通过，**总计 950 通过、0 失败**；A 级静态验收 36 项（14 通过、0 失败、1 警告、21 尚未验证），A 级通过；B/C/D 级仍全部尚未验证（须 Windows 端扩展/预览/真机）。报告见 `reports/蓬松羊V2.0一键验收工具-检测报告-v1.1.0-2026-12-07.md`。
- **AI 游戏开发工具适配性调查完成（2026-12-07，等 ChatGPT 第二次审核）**：辅助线 B（双线并行总指令），12 项工具逐项调查，每项 9 项评估，原文级核实 8 项（OhMyGame README 全文检索 "Cocos" 为 0 处、OpenGame README 全文仅致谢表 1 处 Cocos、Context7 搜索 API 实调确认 3.8.6 在索引内、Serena 许可证以仓库原文 GPL-3.0-or-later 为准、Omni README 全文实读且根目录未见 LICENSE 文件、Cocos 3.8.6 引擎源码整树核查、Cocos 3.8 官方手册实读、Blender 4.2.0 本地实查）。结论（v2 时）：A 2 项（Blender GLB 动画导出规范、Cocos Creator 自带性能工具）、B 2 项（Playwright、Meshy）、C 5 项（OpenGame、Serena、WebdriverIO、Tripo、Rodin）、D 3 项（OhMyGame、Omni Game Studio for Codex、Context7）；最值得采用的前 3 名：Cocos 自带性能工具、Blender 导出规范、Playwright。**v2 修订（2026-12-07，按 ChatGPT 第一次审核意见）**：第 12 项全文重写——删除不存在的 `cc.sys.getMemoryInfo()`（3.8.6 源码整树 grep 0 处）与 `cc.macro.SHOW_FPS`（整树 0 处），改为经源码核实的 `profiler.showStats()`；删除无法核实的“构建发布面板带渲染统计”与“预览中按 Ctrl/Cmd + F1 调出”；四种性能查看途径分开写清（编辑器浏览器预览 + 旧版 Profiler、原生平台 Native Performance Profiler、微信开发者工具 Performance/Memory 面板、真机测试），明确 Native Performance Profiler 仅原生平台、微信小游戏不可用；7 个性能指标逐个写清查看工具、运行环境与操作方法；第 11 项补充 Blender 4.2.0 专属注意事项（Action Slots、总是烘焙场景动画、插值回退选项三处 4.4+ 行为差异，本规范以 4.2.0 为准）；其他工具分类未动；§六未实测清单更新为 15 项。**v3 修订（2026-12-07，按 B 线实际验证结论）**：纠正 v2“插件说法仅见于第三方”的错误（OhMyGame 插件官方预装清单含 cocos-creator 0.1.1，实物 SHA-256 与清单一致）；Omni 仓库已改名、许可证三重核实均为“无”、skill 全文 0 处 3.8.6 API 内容，评级 D→C（放弃）；Context7 版本锁定实测未兑现，仅手册库可用；分类统计改为 A 2、B 2、C 6、D 2。**只调查，未安装任何新工具、未增加工程依赖、未修改正式工程、未重新生成蓬松羊 V2.0。** 报告见 `reports/羊了个犟-AI游戏开发工具适配性调查报告-v1.md`（文件名未改，内容为 v3），v1→v2 与 v2→v3 修订 Diff 见 `reports/` 下同名 Diff 文件。

## 请你做什么

### A. 阶段 5 验收计划修订版复审（仍待结论）

1. 先读本 README，再读 `reports/P1-步骤4-阶段5验收计划-2026-12-05.md` 全文（重点是修订后的第 13、14、15 项与第 5 节）。
2. 对照 `plans/P1-步骤4实施计划-v7.md` §4 阶段 5、§10、§10.1、§13 与 `design/第一关重设计方案-v8-2026-12-05.md`，核对四处修订是否落实：① 第 13 项的 timeout 触发操作是否真实可执行（45°、七成力、等满 6 秒，附超时与掉沟的区分）；② 第 14 项是否明确必须实际落在静止浮岛 D 顶面并接地、左右半区分别验证、空中飞过对照组；③ 第 15 项的工具与步骤是否可执行、无法执行时「未执行」标记是否明确；④ 第 5 节是否已删除浮岛 B 停稳与检查点 C 的错误关联。
3. 给出明确结论，二选一：
   - **阶段 5 验收计划批准**：用户按计划在 Windows Creator 上逐项操作；或
   - **暂不批准**：列出必须修改的具体项（逐条写清问题、位置、改法），不要只给方向。

### B. 场景结构核查裁决（已裁决，2026-12-06）

你已正式接受第十四提交核查结论并裁决：① CameraRig 由 `GameBootstrap.onLoad` 运行时添加到 MainCamera，正确；② 编辑器静止状态下 Inspector 看不到 CameraRig，符合设计；③ 禁止用户手动补挂 CameraRig；④ 阶段 5 验收计划第 1 项原检查方式与实际结构不符，批准改为运行态相机跟随验证。修订已按裁决执行，见 C。

### C. 第 1 项修订复审（第二次修订，新增）

1. 先读本 README，再读 `reports/P1-步骤4-阶段5-第1项修订-diff.txt` 全文（第二次修订后完整版，含数值依据），并对照 `plans/P1-步骤4实施计划-v7.md` §10 第 1 项与 `reports/P1-步骤4-阶段5验收计划-2026-12-05.md` 第 1 项的修订后全文。
2. 核对六点：① 出生点相机 X 是否已修正为可计算表达式 `cameraBounds(3960, view.getVisibleSize()).minX`，1280×720 时预期 623.7（容差 ±1）；② 数值依据是否成立（调用链、visibleWidth 1247.4、minX = visibleWidth/2、羊 x=120 夹取后为 623.7、197 是竖屏值的说明）；③ 两处第 1 项是否同步为相同标准；④ “场景文件里存有 overview=true”的错误描述是否已删除；⑤ 是否已明确 CameraRig 运行时由 GameBootstrap 添加、用户不得手动挂载；⑥ 第 12 项相机全程跟随及边界验证是否保留不变，且第 1 项（默认模式）与第 12 项（完整跟随与边界）职责是否区分清楚。
3. 给出明确结论，二选一：
   - **第 1 项修订通过**：用户按修订后的第 1 项执行；或
   - **暂不通过**：列出必须修改的具体项（逐条写清问题、位置、改法），不要只给方向。

### D. 预览问题排查审核（新增）

1. 先读本 README，再读 `reports/P1-步骤4-阶段5-预览问题排查-再试按钮常显-2026-12-06.md` 全文。
2. 核对四点：① “不操作时 `fell` / `timeout` / `too-weak` 全部不可达”的结论是否成立（调用链是否完整）；② 根因“全工程无任何代码控制 `RetryButton` 显隐、按钮只因场景默认激活而显示”是否成立；③ “与 19 个同步文件有关但不是同步改坏的”判断是否准确；④ 最小修复方案（`HudView` 增加 `setRetryVisible`、开局隐藏、结算后显示）是否正确、改动面是否最小、有无更好的方案。
3. 给出明确结论，二选一：
   - **排查结论与修复方案通过**：按方案实施（实施前另行批准）；或
   - **暂不通过**：指出哪一点不对、正确的根因与修复方案是什么（逐条写清，不要只给方向）。

### E. RetryButton 显隐修复实施审核（新增）

1. 先读本 README，再读 `reports/P1-步骤4-阶段5-RetryButton显隐修复实施报告-2026-12-06.md` 全文与 `reports/P1-步骤4-阶段5-sweep-v2-hud.mjs` 测试源码。
2. 核对四点：① Diff 与批准方案是否逐项一致（新增 `setRetryVisible`、`showLevel` 调 `false`、`showWin` / `showLose` 调 `true`、未在 `onLoad` 隐藏、未改其他文件）；② 新测试 11 项是否真正覆盖了批准方案的行为（开局隐藏、结算显示、重试后再次隐藏、showSprint / clearResult 不改变显隐、缺节点不抛错）；③ 687 项回归全过 + tsc / 构建 0 错是否可信；④ 是否还有遗漏的显隐路径（例如 `showSprint` 期间按钮是否应隐藏——本次实现保持结算前隐藏，是否正确）。
3. 给出明确结论，二选一：
   - **修复通过**：可进入 Windows 端 Creator 预览复验（开局无按钮、结算后有按钮、点按钮重建）；或
   - **暂不通过**：指出哪一点不对、应如何改（逐条写清，不要只给方向）。

### F. 失败结算无 HUD 反馈排查审核（新增）

1. 先读本 README，再读 `reports/P1-步骤4-阶段5-失败结算无HUD反馈排查-2026-12-06.md` 全文。
2. 核对四点：① “`fell` / `timeout` 被正确检测、正确触发、终点是检查点重生而非失败结算画面”的结论是否成立（调用链是否完整、行号是否准确）；② “`showLose` 在真实玩法里唯一可达的入口是 `plate-missed`”是否成立；③ 设计依据（v8 C.7、v7 §7、阶段 5 第 13 项）是否确实批准过“掉沟/超时回检查点、HUD 零改动”；④ 最小修复方案 A（A1 世界飘字 / A2 HUD 临时文字）与 B（改设计）的取舍是否正确，有无更好的方案。
3. 给出明确结论，三选一：
   - **排查结论通过，采用方案 A1**：在 `respawnAfterFall` 里补世界飘字反馈；或
   - **排查结论通过，采用方案 A2**：给 `HudView` 加只显示文字、不显示按钮的临时提示方法；或
   - **暂不通过**：指出哪一点不对、正确的根因与修复方案是什么（逐条写清，不要只给方向）。

### G. 失败飘字反馈（A1）实施计划审核（新增）

1. 先读本 README，再读 `reports/P1-步骤4-阶段5-失败飘字反馈A1实施计划-2026-12-06.md` 全文。
2. 核对五点：① 接口设计是否最小且符合现有架构（5 种 kind + `failFloat` 薄封装，`GameFlow` 不调私有 `spawnText`）；② 调用位置与显示时机是否满足“重生完成后才飘字”（`respawnAfterFall` 末尾、too-weak 分支末尾，锚点取重生/停稳坐标）；③ 检查点推进规则与 A→B→C→D 测试是否正确（L3 失败后必须回 C `(3050,160)`，文案按实际重生目标区分）；④ 精确修改文件清单是否完整、回归范围是否足够（698 项 + 新测试，含第 ⑰c 组断言更新）；⑤ 不做事项是否守住了边界（不改 `HudView`、不显示失败按钮、不改检查点机制与物理参数）。
3. 给出明确结论，四选一：
   - **计划通过，按 §11 实施**；或
   - **计划通过，但 §2.3 选（b）**：重生路径保留 '✓ 检查点'，失败飘字锚在 `respawn.y + 60`，第 ⑰c 组不用改；或
   - **计划通过，但改接口形式**：不用 5 种 kind，改用参数化文案方法，并说明 §3.1 与 §8 相应改哪里；或
   - **暂不通过**：指出哪一点不对、正确的方案是什么（逐条写清，不要只给方向）。

### H. 检查点与留存设计分析审核（新增）

1. 先读本 README，再读 `reports/P1-步骤4-阶段5-检查点与留存设计分析-2026-12-06.md` 全文。
2. 核对四点：① §1 的 7 问现状审查是否与代码一致（检查点定义、两分支激活、只前进 guard、最新检查点重生、立即可拖、连续失败同一检查点）；② §2 的检查点 D 建议是否成立（区域四无检查点是否为真问题，D1 与 D2 哪个位置更合适，或两个都不必加）；③ §4 的 8 个留存议题分析是否站得住（尤其“第一关不加生命值/失败次数/硬惩罚”的结论与“失败惩罚只用 1 次发射”的理由）；④ §9 的影响判断是否准确（v8 C.7 文档滞后是否属实、阶段 5 验收内容是否确实不受影响）。
3. 给出明确结论，三选一：
   - **分析通过，A1 按第二十提交计划实施**（本报告 §5、§6.1、§7、§8 与 A1 计划一致，不另立实施范围）；或
   - **分析通过，但检查点 D 不必加**（说明理由，§2 的 C1 建议作废）；或
   - **暂不通过**：指出哪一点不对、正确的方案是什么（逐条写清，不要只给方向）。

### I. 失败飘字反馈（A1）实施复审（新增）

1. 先读本 README，再读 `reports/P1-步骤4-阶段5-失败飘字反馈A1实施报告-2026-12-06.md` 全文（附 `reports/P1-步骤4-阶段5-失败飘字反馈A1-diff.txt`）。
2. 核对六点：① 五项裁决是否逐项落实（§1 对照表：方案（a）替换、重生完成后立即飘字、5 种 kind + `failFloat`、验收计划第 13 项更新、发射参数实算写入源码与报告）；② 修改范围是否最小（3 个源码文件 + 新测试 + flow 测试第 ⑰c 组 + fx 桩补 1 个方法 + 5 份文档副本；检查点 D 未加、检查点机制与物理参数未动）；③ 新测试的发射参数是否真实算出而非编造（§6 参数表与源码中的数值是否一致）；④ 第 ⑦ 组 A→B→C→D 推进测试是否通过（L3 失败后回 C `(3050,160)`）；⑤ v8 C.7 修订是否准确（三份副本是否一致）；⑥ 报告 §12 的遗留说明：v8 C.7 的 too-weak 行“只用羊动作”表述在 A1 后已略不完整（too-weak 也多了一句世界飘字，HUD 仍不动）——补一句还是保持原样，请定。
3. 给出明确结论，三选一：
   - **实施通过**：A1 完成，用户可按报告 §10 的文件清单同步到 Windows 工程；或
   - **实施通过，但 §12 须先改**：too-weak 行按你的意见修订后再同步；或
   - **暂不通过**：指出哪一点不对、正确的改法是什么（逐条写清，不要只给方向）。

注：§12 第 1 项已按本次复审意见修正——v8 C.7 too-weak 行改为“羊动作 + 蓄力条归零 + 世界飘字「力度不够，再试一次！」（A1，2026-12-06）；HUD 不动。”，三份 v8 副本同步、内容逐字一致，不再作为待裁决项；报告 §7 的过时描述亦已修正（“too-weak 行在 A1 初始实施时未动；第二十三提交已按复审意见补充世界飘字说明，最终内容以 v8 C.7 当前版本为准。”），§12 第 1 项保持不变。本次提交只含文档修订，未改代码。文档修订 Diff：`reports/P1-步骤4-阶段5-失败飘字反馈A1-文档修订-diff.txt`。

### J. 蓬松羊 V2.0 审核（新增）

1. 先读本 README，再读 `reports/蓬松羊V2/SUMMARY.md`、`reports/蓬松羊V2/VERIFICATION-REPORT.md`、`reports/蓬松羊V2/PERFORMANCE.md`、`reports/蓬松羊V2/COCOS-INTEGRATION.md`、`reports/蓬松羊V2/ANIMATION-LIST.md` 全文。
2. 核对六点：① 材质 6→5 与 Mouth 封口是否达到验收要求（眼白略暖是否可接受，或须放宽回 6 个）；② 卷毛合并（185→2 个区域对象）与骨架方案是否合理，几何是否确实未变；③ 6 个动画是否覆盖第一批范围（待机/蓄力/冲刺/落地/重生狼狈反应/开局亮相），是否未越界到第二批；④ 性能数据是否达标（5,872 面、5 材质、GLB 0.41MB）；⑤ GLB 重导入验证是否可信（动画逐帧采样、蒙皮实证、边界边 0）；⑥ Cocos 接入方案是否正确（缩放换算、替换白球步骤、严禁双重变换、需改文件清单、Windows 端验收清单是否完整）。
3. 给出明确结论，三选一：
   - **V2.0 通过，可进入 Windows 端 Creator 导入实测**：按接入方案第五节实测后，再定是否采用；或
   - **V2.0 通过，但须先改**：列出必须修改的具体项（逐条写清问题、位置、改法）；或
   - **暂不通过**：指出哪一点不对、正确的方案是什么（逐条写清，不要只给方向）。

### K. AI 游戏开发工具适配性调查报告审核（新增）

1. 先读本 README，再读 `reports/羊了个犟-AI游戏开发工具适配性调查报告-v1.md` 全文。
2. 核对五点：① 12 个工具的推荐等级（A 2 项：Blender GLB 动画导出规范、Cocos Creator 自带性能工具；B 2 项：Playwright、Meshy；C 5 项：OpenGame、Serena、WebdriverIO、Tripo、Rodin；D 3 项：OhMyGame、Omni Game Studio for Codex、Context7）是否与报告中的证据一致；② 关键核实结论是否成立（OhMyGame README 全文无 Cocos、OpenGame README 全文仅致谢表 1 处 Cocos、Context7 索引含 3.8.6、Serena 许可证以仓库原文 GPL-3.0-or-later 为准、Omni 根目录未见 LICENSE 文件）；③ 前 3 名（Cocos 自带性能工具、Blender GLB 动画导出规范、Playwright）的排序与理由是否成立；④ 未验证项是否都已明确标注、未写成已经支持；⑤ 报告是否守住了边界（只调查、未安装、未改工程、未重新生成蓬松羊 V2.0）。
3. 给出明确结论，三选一：
   - **调查通过，A 级两项可直接采用**（Blender 导出规范、Cocos 自带性能工具按报告执行）；或
   - **调查通过，但有等级须调整**：列出须调整的工具与理由（逐条写清）；或
   - **暂不通过**：指出哪一点不对、正确的结论是什么（逐条写清，不要只给方向）。

注：报告已按 B 线实际验证结论修订为 v3（本次提交）：① §1 OhMyGame 纠正 v2“插件说法仅见于第三方”的错误——官方预装清单含 cocos-creator 0.1.1，实物 SHA-256 与清单一致，插件真实存在，但无 Linux 安装包、与本工程目录形态不匹配，仍为 D（暂缓）；② §3 Omni 仓库已改名，许可证三重核实均为“无”，两个 skill 全文 0 处 3.8.6 API 内容，评级 D→C（放弃）；③ §4 Context7 版本锁定实测未兑现，仅手册库可用且须人工复核，仍为 D（暂缓）；④ §六第 1–6 项按实测结果改写（其中第 2、3 项已闭合）；⑤ 分类统计改为 A 2、B 2、C 6、D 2；v1→v3 修订 Diff 见 `reports/羊了个犟-AI游戏开发工具适配性调查报告-修订-diff-v1v2.txt` 与 `reports/羊了个犟-AI游戏开发工具适配性调查报告-修订-diff-v2v3.txt`。A 线 API 核实未证明 v2 有事实或版本错误，故 A 线不产生修订。另注：GLB 验收报告附录 A 的实测脚本沿用了 v1 的工具清单，其中 `getMemoryInfo` 一项同样不成立，须在该报告修订时同步修正，本次未动验收报告。

### L. 蓬松羊 V2.0 接入第一关独立测试版本审核（新增）

1. 先读本 README，再读 `reports/蓬松羊V2.0接入第一关-独立测试版本报告-2026-12-07.md` 全文，另读 `reports/蓬松羊V2/COCOS-INTEGRATION.md`（2026-12-07 修订版，3 处错误 API 写法已修正）。
2. 核对六点：① 接入文档的 3 处错误 API 写法修正是否正确（`sample('charge')`、`setCurrentTime`、`tween.stopAllByTarget`）；② 5 个基础动作 + intro 的接线是否完整、调用点与状态对应表是否与代码一致；③ 骨骼动画与现有 Tween 的冲突处理是否成立（模型分支停用对应根节点 tween 的取舍、`onWin` 加切 `idle` 的偏离是否可接受）；④ 测试结果是否可信（891 项全过、模型版与白球版同输入落点一致、物理未动）；⑤ 正式工程是否确实零改动（51 个文件 SHA-256 前后对照）；⑥ 风险清单与回退方案是否完整（Creator 实测全部未测量，须 Windows 端按报告 §10 验证）。
3. 给出明确结论，三选一：
   - **接入通过，可进入 Windows 端 Creator 实测**：按报告 §10 在 Windows Creator 3.8.6 上验证后，再定是否接入正式工程；或
   - **接入通过，但须先改**：列出必须修改的具体项（逐条写清问题、位置、改法）；或
   - **暂不通过**：指出哪一点不对、正确的方案是什么（逐条写清，不要只给方向）。

注：本报告只做独立测试工作区，不接入正式工程；正式工程仍为白球占位，测试版本不得直接覆盖 Windows 工程。

### M. 蓬松羊 V2.0 接入验收审核（新增）

1. 先读本 README，再读 `reports/蓬松羊V2.0接入-API核实报告-2026-12-07.md`、`reports/蓬松羊V2.0接入-动画状态与触发说明-2026-12-07.md`、`reports/蓬松羊V2.0接入-Windows验收操作说明-2026-12-07.md` 全文，并核对 `reports/蓬松羊V2.0接入验收-代码-diff.txt`。
2. 核对六点：① 3.8.6 API 核实结论是否成立（组件方法与状态方法区分、`sample()` 返回值、`WrapMode` 真实值、U1/U2 未核实项标注是否清楚）；② 动画接入逻辑复核是否完整（5 个基础动作 + intro、胜利→idle、落地→sprint、重生→idle、切换残留、是否影响物理碰撞体与发射逻辑）；③ intro 打断窄缺口（纯按下不动超 1.5s 播完）的分析与“未改 GameFlow、留后续提案”的处理是否可接受；④ Windows 验收包是否完整可用（GLB 哈希、0 个 `.meta`、0 个符号链接、干净目录 891 项全过、Windows 打开与测试步骤是否清楚）；⑤ 未实测 17 项是否都已明确标注、未写成已经支持；⑥ 回退方案是否完整可行。
3. 给出明确结论，三选一：
   - **验收通过，可进入 Windows 端 Creator 实测**：用户按操作说明在 Windows Creator 3.8.6 上验证；或
   - **验收通过，但须先改**：列出必须修改的具体项（逐条写清问题、位置、改法）；或
   - **暂不通过**：指出哪一点不对、正确的方案是什么（逐条写清，不要只给方向）。

注：Windows 测试工程压缩包在 `releases/`（浏览器上传），不在 push-files 清单内；正式工程仍为白球占位，测试版本不得直接覆盖 Windows 工程。

### N. 三个开发工具实际验证报告审核（新增）

1. 先读本 README，再读 `reports/三个开发工具实际验证报告-2026-12-07.md` 全文。
2. 核对五点：① 三个工具是否都经过实际小任务验证（不是只读 README）；② OhMyGame“插件真实存在但暂缓”的结论与证据是否成立（预装清单、实物 SHA-256、无 Linux 包、工程目录形态不匹配）；③ Context7“版本锁定未兑现但暂缓”的结论与证据是否成立（点名 3.8.6 回退 4.0、MCP 直连 9 次调用、Muse 原生入口未验证）；④ Omni“放弃”的结论与证据是否成立（三重无许可证、skill 全文 0 处 3.8.6 API、仓库改名）；⑤ 未验证项是否都已明确标注、未写成已经支持。
3. 给出明确结论，三选一：
   - **验证通过，结论可采用**（OhMyGame 与 Context7 暂缓、Omni 放弃）；或
   - **验证通过，但有结论须调整**：列出须调整的工具与理由（逐条写清）；或
   - **暂不通过**：指出哪一点不对、正确的结论是什么（逐条写清，不要只给方向）。

### O. 浮岛 B 停稳机制专项诊断审核（新增）

1. 先读本 README，再读 `reports/浮岛B停稳机制专项诊断报告-v1.md` 全文。
2. 核对六点：① 枚举方法是否完整可复现（T1/T2/T3 分层、网格步长、停稳判定与源码第 7 步一致、探针脚本在目标工作区 `hidden_files/probeB1.mjs`）；② “极少数可触发”的四选一判断与数字是否成立（6,289,920 发、647,408 次接触、789 发停稳、T1 0 次）；③ “此前说法不成立但正向说法成立”的修正是否准确；④ 根因分析是否成立（正向到达速度、摩擦算数、唯一停稳路径的逐帧复现）；⑤ “不建议现在修改”+ 方案四（设计澄清）的建议是否合理，方案一（浮岛 B 160→200）作为备选是否写清触发条件；⑥ 未核实项是否都已明确标注。
3. 给出明确结论，三选一：
   - **诊断通过，接受“不建议现在修改”与方案四**：阶段 5 相关实机项按“已知极罕见”处理；或
   - **诊断通过，但须先改**：列出必须修改的具体项（逐条写清问题、位置、改法）；或
   - **暂不通过**：指出哪一点不对、正确的结论是什么（逐条写清，不要只给方向）。

注：探针脚本与结果文件在目标工作区 `hidden_files/`（`probeB1.mjs`、`probeB1-result.json`），不在本仓库清单内；本轮只读诊断，未改正式工程任何代码、参数与地图。

### P. 浮岛 B 停稳机制专项诊断第二轮审核（新增）

1. 先读本 README，再读 `reports/浮岛B停稳机制专项诊断报告-第二轮-2026-12-07.md` 全文。
2. 核对六点：① A 轮局部精细搜索的方法与数字是否成立（范围、步长、样本数、最小 |vx| 24.31、<22 为 0、连续帧与累计帧区分）；② B 轮补充出发点的选取方法与覆盖声明是否诚实（3 个出发点来源、B0 截断上限 20,000/出发点、未记录 418,300 发的局限是否写清、不宣称连续空间已证明）；③ C 轮承载验证是否真实驱动 GameFlow（buildScene harness、90 帧逐帧记录、偏移恒定、dx 误差为 0、停稳点 0.21 偏差的根因解释）；④ 与第一轮报告的差异是否写清（结论是否一致、数字是否衔接）；⑤ 尚未覆盖的情况是否都已明确标注；⑥ “设计不需要调整，维持方案四”的结论是否合理。
3. 给出明确结论，三选一：
   - **诊断通过，接受“设计不需要调整，维持方案四”**；或
   - **诊断通过，但须先改**：列出必须修改的具体项（逐条写清问题、位置、改法）；或
   - **暂不通过**：指出哪一点不对、正确的结论是什么（逐条写清，不要只给方向）。

注：探针脚本与结果文件在目标工作区 `hidden_files/`（`probeB2.mjs`、`probeB2-result.json`、`probeB2-carry.mjs`、`probeB2-carry-result.json`），不在本仓库清单内；本轮只读验证，未改正式工程任何代码、参数与地图。

### Q. 蓬松羊 V2.0 一键自动验收工具审核（新增）

1. 先读本 README，再读 `reports/蓬松羊V2.0一键验收工具-技术方案-2026-12-07.md`、`reports/蓬松羊V2.0一键验收工具-检测报告-2026-12-07.md`、`reports/蓬松羊V2.0一键验收工具-检测覆盖范围与无法自动检测项说明-2026-12-07.md`、`reports/蓬松羊V2.0一键验收工具-用户操作说明-2026-12-07.md`、`reports/蓬松羊V2.0一键验收工具-代码Diff-2026-12-07.txt` 全文。工具完整源码在 `releases/羊了个犟-蓬松羊V2.0-一键验收工具-Windows测试工程-2026-12-07.zip` 内（`tools/acceptance/` 与 `extensions/sheep-acceptance/`）。
2. 核对七点：① 技术方案的 Creator 3.8.6 自动化限制清单（L1–L12）是否以 3.8.6 官方文档与源码为准、是否把“不能自动”说清楚了；② Node 检查器 33 项的每一项判定是否有据（通过 13、失败 0、警告 1、尚未验证 19；S9 Mouth 边界边的焊接计数方法是否正确，5,232 条索引计数的解释是否成立）；③ 四级结论是否各自独立、A 级通过是否被正确表述为不代表 B/C/D 级通过；④ 编辑器扩展是否只读（不得修改被测对象、不得添加组件）、未实测部分是否都标了【待 Windows 端验证】；⑤ 用户操作说明是否只要求必要的简单操作；⑥ 检测覆盖范围与无法自动检测项是否逐项写清；⑦ 正式工程是否零改动（本轮只动独立测试工程）。
3. 给出明确结论，三选一：
   - **工具通过，可进 Windows 端验证**；或
   - **工具通过，但须先改**：列出必须修改的具体项（逐条写清问题、位置、改法）；或
   - **暂不通过**：指出哪一点不对、正确的结论是什么（逐条写清，不要只给方向）。

### R. 蓬松羊 V2.0 一键验收工具 v1.1.0 修正复审（新增）

1. 先读本 README，再读 `reports/蓬松羊V2.0一键验收工具-检测报告-v1.1.0-2026-12-07.md`、`reports/蓬松羊V2.0一键验收工具v1.1.0-修改Diff-2026-12-07.txt` 全文，并对照 `reports/蓬松羊V2.0一键验收工具-技术方案-2026-12-07.md` 与 `reports/蓬松羊V2.0一键验收工具-用户操作说明-2026-12-07.md` 的 v1.1.0 修订。工具完整源码在 `releases/羊了个犟-蓬松羊V2.0-一键验收工具v1.1.0-Windows测试工程-2026-12-07.zip` 内。
2. 核对六点：① scene.js 是否真的废弃了只比位置的做法，逐骨骼 position/rotation/scale 采样是否以 GLB `skin.joints` 为准绳，非骨骼节点是否不计入结论，采样异常是否标失败/尚未验证而不判通过，逐骨骼原始数据是否保留；② E6 三层区分是否与 SheepView 动态加载架构一致，容器无组件是否不再判失败，运行时实例取不到时是否标尚未验证并说明原因，代码里是否确实没有任何 `addComponent` 调用；③ E3 是否取消了 indexOf 包含匹配，是否精确匹配，实际/缺失/重复/多余四类清单是否齐全；④ 新增专项测试 59 项是否真实覆盖三处缺陷（含“只有 rotation 变化、position 不变时旧做法漏检、新做法检出”的对比证明）；⑤ 950 项测试与 A 级验收重跑结果是否真实；⑥ 正式工程是否零改动。
3. 给出明确结论，三选一：
   - **修正通过，可进 Windows 端验证**；或
   - **修正通过，但须先改**：列出必须修改的具体项（逐条写清问题、位置、改法）；或
   - **暂不通过**：指出哪一点不对、正确的结论是什么（逐条写清，不要只给方向）。

### S. 蓬松羊 V2.0 一键验收工具 v1.1.1 修正复审（新增）

1. 先读本 README，再读 `reports/蓬松羊V2.0一键验收工具-检测报告-v1.1.1-2026-12-07.md`、`reports/蓬松羊V2.0一键验收工具v1.1.1-修改Diff-2026-12-07.txt` 全文，并对照 `reports/蓬松羊V2.0一键验收工具-技术方案-2026-12-07.md` 与 `reports/蓬松羊V2.0一键验收工具-用户操作说明-2026-12-07.md` 的 v1.1.1 修订。工具完整源码在 `releases/羊了个犟-蓬松羊V2.0-一键验收工具v1.1.1-Windows测试工程-2026-12-07.zip` 内。
2. 核对四点：① E6a 三态判定是否正确：容器存在无组件判通过、容器不存在 + 场景已加载且要求 Sheep 时判失败、场景未加载/无法确定时标尚未验证；旧的“无节点直接判通过”是否确实已删除；`sceneState` 的取值与缺失处理是否写清、不得猜测；② 动画采样是否确实为 0%/25%/50%/75%/100% 五点，六个动画是否分别检查，九根骨骼是否分别记录 position/rotation/scale，每个采样点是否保留原始数据，采样异常是否不判通过；③ “25% 偏转 30°、50% 恢复”动画的新旧采样对照测试是否真实证明新版检出、旧版漏检；④ 970 项测试与 A 级验收重跑结果是否真实；正式工程是否零改动。
3. 给出明确结论，三选一：
   - **修正通过，可进 Windows 端验证**；或
   - **修正通过，但须先改**：列出必须修改的具体项（逐条写清问题、位置、改法）；或
   - **暂不通过**：指出哪一点不对、正确的结论是什么（逐条写清，不要只给方向）。

### T. 蓬松羊 V2.0 一键验收工具 v1.1.1 统计一致性核查复审（新增）

1. 先读本 README，再读 `reports/蓬松羊V2.0一键验收工具-检测报告-v1.1.1-2026-12-07.md` 的 §九核查修正说明与附录 36 项逐项表、`reports/蓬松羊V2.0一键验收工具v1.1.1-36项逐项清单-2026-12-07.md`、`reports/蓬松羊V2.0一键验收工具v1.1.1-统计修正Diff-2026-12-07.txt` 全文。
2. 核对四点：① 原始结果 accept-20261207-104703.json 的 summary 是否确为 total 36、pass 14、fail 0、warn 1、notYet 21，36 项逐项表是否逐项照录、无省略、无合并、无改写；② A 级 16 项是否确为通过 14 项（S1–S11、S14、S15、S16）、警告 1 项（S12）、尚未验证 1 项（S13）、失败 0 项；③ accept.mjs 的统计逻辑是否正确，级别结论“A 级通过”是否确指“16 项中失败 0 项”而非“16 项全部通过”，定性为 (a) 报告文字错误是否成立；④ 本轮是否只改了报告文字，工具代码、检测结果、原始 JSON、正式工程是否未动。
3. 给出明确结论，三选一：
   - **核查通过，修正接受**；或
   - **核查通过，但须先改**：列出必须修改的具体项（逐条写清问题、位置、改法）；或
   - **暂不通过**：指出哪一点不对、正确的结论是什么（逐条写清，不要只给方向）。

### U. 蓬松羊 V2.0 正式接入准备只读分析审核（新增）

1. 先读本 README，再读 `reports/蓬松羊V2.0正式接入准备-只读分析报告-2026-12-07.md`、`reports/蓬松羊V2.0正式接入-SheepView-Diff-2026-12-07.txt` 全文，并对照 `reports/蓬松羊V2.0接入第一关-独立测试版本报告-2026-12-07.md` 与 `reports/蓬松羊V2.0接入-API核实报告-2026-12-07.md`。
2. 核对五点：① 两份 SheepView.ts 的差异是否完整、是否全在表现层，12 个公开方法签名是否确实未变；② 9 组 API 合规结论是否成立，`resources.load('sheep/fluffy-sheep-v2', Prefab, cb)` 的资源类型与路径写法是否正确，GLB 导入后是否确实不需要人工创建 Prefab；③ 6 个动画名是否与 GLB 实际逐项一致，播放与切换逻辑（charge 蓄力采样、landing 回 sprint、respawn/intro 回 idle、intro 只播一次与首次 applyCharge 打断）是否正确，3 处缺口/偏离（introPlayed 清零点未定、纯按下不动 1.5s 窄缺口、onWin 切 idle 偏离）是否如实记录；④ 影响面结论是否成立（GameFlow 等核心文件是否确实未变）；⑤ 最小接入方案是否确实最小：3 个文件是否够用，**5 个 WrapMode 数值是否必须先改成 3.8.6 真实值**（Reverse 36、Loop 2、LoopReverse 38、PingPong 22、PingPongReverse 54），逐项风险 R1–R10 是否完整，未核实清单 U1–U9 是否齐全。
3. 给出明确结论，三选一：
   - **分析通过，可按最小方案准备合入**；或
   - **分析通过，但须先改**：列出必须修改的具体项（逐条写清问题、位置、改法）；或
   - **暂不通过**：指出哪一点不对、正确的结论是什么（逐条写清，不要只给方向）。
4. 注意：本次只提交分析报告与 Diff，**未改正式工程、未复制模型、未提交代码**；正式合入仍须你明确批准后才可进行。

### V. 蓬松羊 V2.0 正式接入准备第二轮核查复审（新增）

1. 先读本 README，再读 `reports/蓬松羊V2.0正式接入准备-只读分析报告v2-2026-12-07.md`、`reports/蓬松羊V2.0正式接入-SheepView-最小接入Diff-v2-2026-12-07.txt`、`reports/蓬松羊V2.0正式接入-其他文件Diff-v2-测试工程-2026-12-07.txt`、`reports/蓬松羊V2.0正式接入-其他文件Diff-v2-正式工程-2026-12-07.txt` 全文，并对照第一轮报告与 Diff。
2. 核对六点：① `getComponentInChildren` 是否真实存在、是否只查子节点、递归查找策略是否正确，U1 是否仍未核实；② 白球回退顺序是否正确：先实例化、查组件与 6 个剪辑、全部合格再挂载，失败时白球是否完整保留，`getState` 挂载前不可用、须查 `anim.clips` 的依据是否成立；③ intro 首次触摸打断的最小位置是否正确（GameFlow.onTouchStart +1 行 + SheepView `interruptIntro()`），是否确实不改蓄力输入、胜负流程与物理逻辑；④ FINISHED 回调参数与延迟派发是否核实准确，旧动画 FINISHED 误切新动画的修正方案（回调参数识别 + 双守卫）是否成立，烘焙/非烘焙模式下旧 state 的行为是否区分正确；⑤ 异步加载竞态分析是否成立，最小处理（挂载时停根节点 tween + 复位 + `airborne` 标志）是否足够、是否确实不改物理与游戏流程；⑥ WrapMode 五个数值是否正确（Reverse 36、Loop 2、LoopReverse 38、PingPong 22、PingPongReverse 54），测试工程与正式工程 cc.d.ts 的 Diff 是否正确。
3. 给出明确结论，三选一：
   - **核查通过，可按最小接入方案 v2 准备合入**；或
   - **核查通过，但须先改**：列出必须修改的具体项（逐条写清问题、位置、改法）；或
   - **暂不通过**：指出哪一点不对、正确的结论是什么（逐条写清，不要只给方向）。
4. 注意：本次只提交修订报告与 Diff，**未改正式工程、未复制模型、未提交代码**；提案版 SheepView.ts 未过 `tsc`，实施轮须先跑 typecheck/build/npm test + 全部 sweep-v2；正式合入仍须你明确批准后才可进行。

### W. 蓬松羊 V2.0 正式接入准备第三轮 Q5 矛盾修正复审（新增）

1. 先读本 README，再读 `reports/蓬松羊V2.0正式接入准备-只读分析报告v3-2026-12-07.md`、`reports/蓬松羊V2.0正式接入-SheepView-最小接入Diff-v3-2026-12-07.txt`、`reports/蓬松羊V2.0正式接入-Q1Q4Q5专项测试Diff-v3-2026-12-07.txt`、`reports/蓬松羊V2.0正式接入-测试Mock扩展Diff-v3-2026-12-07.txt` 全文，并对照第二轮报告 v2 与 Diff。
2. 核对五点：① 矛盾复现是否正确：v2 代码在 onLand 后挂载是否确实首播 sprint、v2 报告 §5.4 的“首播 idle”是否确实是错的、onLose 后挂载误播 idle 是否确实存在；② 新状态方案（`inSprint` + `pendingClip` + `lastChargePower`）是否最小、是否正确区分“仍在冲刺流程 / 最近一次应播动画 / 加载完成时应播什么”，A–G 七场景与蓄力中、intro 三边界的首播结论是否逐项成立；③ Q1/Q4/Q5 专项测试是否覆盖到位（Q1 三态、Q4 旧 FINISHED 延迟到达不误切、Q5 A–G 全覆盖），Q4-c 同剪辑两次落地的已知残留标注是否诚实；④ 证据分类是否可信：源码证实 / Node 测试模拟 / 只能 Windows 验证三类是否分清，纠正的 3 处 v2 引用错误是否正确，TS2339 缺口与补 Node +3 行是否正确；⑤ 一致性：报告文字、Diff B v3 代码、测试断言三者是否逐项一致，v2 旧文字是否已全部修正、无残留。
3. 给出明确结论，三选一：
   - **核查通过，可按最小接入方案 v3 准备合入**；或
   - **核查通过，但须先改**：列出必须修改的具体项（逐条写清问题、位置、改法）；或
   - **暂不通过**：指出哪一点不对、正确的结论是什么（逐条写清，不要只给方向）。
4. 注意：本次只提交修订报告、Diff 与测试方案，**未改正式工程、未复制模型、未提交代码**；新测试在 `/tmp` 副本内跑过（1016 项全过），正式工程内尚未跑；正式合入仍须你明确批准后才可进行。

### X. 蓬松羊 V2.0 Windows 正式接入实施包 v1 复审（新增）

1. 先读本 README，再读 `reports/蓬松羊V2.0-Windows正式接入实施手册-v1.md`、`reports/蓬松羊V2.0-Windows模型导入验收清单-v1.md`、`reports/蓬松羊V2.0-Windows代码接入顺序与回滚方案-v1.md`、`reports/蓬松羊V2.0-正式接入文件清单与SHA256-v1.md` 全文，并对照第三轮报告 v3 与各 Diff。
2. 核对六点：① 实施包是否只做准备、有无任何一处要求在复审前修改正式工程；② 阶段 A–F 的顺序与通过条件是否正确、是否可执行（用户不懂代码，全部图形界面；SHA 核验的 `certutil` 是否为可直接复制粘贴的单条命令）；③ 模型导入清单 C0–C8 是否覆盖六个动画、SkeletalAnimation 挂载位置、多组件暂停、Meta/UUID 与引用检查，截图要求是否只剩最关键的一张；④ 代码接入顺序与回滚是否与 Diff 一致（文件、顺序、每步验收与回滚、恢复白球版本、清理新增资源），有无在 Diff 之外增加修改；⑤ 七项技术风险是否逐项写清、Q4-c 残留与 `introPlayed` 未决项是否如实标注、缩放 60.71 是否写为候选值；⑥ 文件清单的 SHA-256 与行数是否与实际文件一致，已验证 / 未验证是否分清。
3. 给出明确结论，三选一：
   - **核查通过，可按实施包准备执行**；或
   - **核查通过，但须先改**：列出必须修改的具体项（逐条写清问题、位置、改法）；或
   - **暂不通过**：指出哪一点不对、正确的结论是什么（逐条写清，不要只给方向）。
4. 注意：本次只提交实施准备材料，**未改正式工程、未复制模型、未提交代码**；正式合入仍须你审查实施包通过、用户确认备份、模型导入检查完成，三者缺一不可。

### Y. 蓬松羊 V2.0 Windows 正式接入实施包两项安全修订 v2 复审（新增）

1. 先读本 README，再读 `reports/蓬松羊V2.0-Windows正式接入实施手册-v2.md`、`reports/蓬松羊V2.0-Windows模型导入验收清单-v2.md`、`reports/蓬松羊V2.0-Windows代码接入顺序与回滚方案-v2.md`、`reports/蓬松羊V2.0-正式接入文件清单与SHA256-v2.md` 全文，并对照 v1 四份文档（原件保留，未改）。
2. 核对六点：① 修订 A 是否落实：备份前须完全关闭 Creator、确认退出后再复制、备份保留完整目录结构与 `.meta`、完成后核对关键文件并记录备份时间；回滚是否已改为“先把当前工程重命名为 `yang-liao-ge-jiang-v2-failed`、再把备份复制回来改回原名”，旧写法“先删原工程再复制备份”是否已删干净、备份/恢复步骤是否全部图形界面；② 修订 B 是否落实：模型下载是否已固定到提交 `766b17ab87e52a1edafcaf47d470c36835f59fb3`、main 分支链接是否已全部替换、文件名/大小/SHA-256 是否与实测一致、下载后 SHA-256 校验与“校验不一致禁止导入”是否保留；③ 四份 v2 文档是否相互一致（备份路径、固定提交 SHA、GLB 文件名/大小/SHA-256、操作顺序、回滚步骤）；④ v1 文档是否未被覆盖或删除；⑤ 有无在两项修订之外擅自增加修改；⑥ 未验证事项（U1–U14 + W1–W4）与“文档修订完成不等于正式接入获批”是否写清。
3. 给出明确结论，三选一：
   - **核查通过，可按实施包 v2 准备执行**；或
   - **核查通过，但须先改**：列出必须修改的具体项（逐条写清问题、位置、改法）；或
   - **暂不通过**：指出哪一点不对、正确的结论是什么（逐条写清，不要只给方向）。
4. 注意：本次只提交四份 v2 文档修订，**未改正式工程、未复制模型、未提交代码**；最终是否可以开始 Windows 操作，由你独立复审后决定。

### Z. 蓬松羊 V2.0 Windows 正式接入实施包 v2.1 最终文档修订复审（新增）

1. 先读本 README，再读 `reports/蓬松羊V2.0-Windows正式接入实施手册-v2.1.md`、`reports/蓬松羊V2.0-Windows模型导入验收清单-v2.1.md`、`reports/蓬松羊V2.0-Windows代码接入顺序与回滚方案-v2.1.md`、`reports/蓬松羊V2.0-正式接入文件清单与SHA256-v2.1.md` 与 `reports/蓬松羊V2.0-独立测试工程自动化验证原始日志-v2.1.txt` 全文，并对照 v2 四份文档（原件保留，未改）。
2. 核对六点：① 统一文档版本引用是否落实：四份 v2.1 文档交叉引用是否全部指向 v2.1 文件名，旧版实施文档引用是否 0 残留；② 第四份文档 SHA-256 是否补齐：前三份的值是否写入文件清单 v2.1、是否与实测一致，文件清单 v2.1 自己的完整 SHA-256（`4261df2673ffbdc4f92b7d09d4e77c9e9c335e67228e54f041fc0b8873ea846c`，见本轮交付记录）是否未用 Git blob SHA 代替；③ 降低用户命令行操作要求是否落实：实施手册中要求用户运行 `certutil` / `node` / `npm` 的步骤是否已删干净，GLB 核验是否保留 7-Zip 图形界面方法与文件大小核对，Node/tsc/npm test 是否已改由阿九在独立测试工程运行；④ 测试原始日志是否真实：命令、合计（1016 通过、0 失败）、覆盖范围是否与日志内容一致，模拟层结果是否写明不是 Creator/真机验证；⑤ v1/v2 文档是否未被覆盖或删除，备份路径、回滚步骤、固定提交 SHA、GLB 文件名/大小/SHA-256 是否与 v2 一致；⑥ 未验证事项（U1–U14 + W1–W4）与“文档修订完成不等于正式接入获批”是否写清。
3. 给出明确结论，三选一：
   - **核查通过，可按实施包 v2.1 准备执行**；或
   - **核查通过，但须先改**：列出必须修改的具体项（逐条写清问题、位置、改法）；或
   - **暂不通过**：指出哪一点不对、正确的结论是什么（逐条写清，不要只给方向）。
4. 注意：本次只提交四份 v2.1 文档修订与一份测试原始日志，**未改正式工程、未复制模型、未提交代码**；最终是否可以开始 Windows 操作，由你独立复审后决定。

### AA. TypeScript 类型检查证据补充复审（新增）

1. 先读本 README，再读 `reports/蓬松羊V2.0-独立测试工程TypeScript类型检查原始日志-v2.1.txt` 全文，并对照上次提交 `108e38b2` 的四份 v2.1 文档（原件未改）与测试原始日志（未改）。
2. 核对六点：① tsc 是否实际运行：命令、运行时间、运行目录、退出码、完整原始输出是否与日志内容一致，是否为单独一次 `npm run typecheck` 运行（不是 `npm test` 的一部分）；② 被检查文件是否齐全：v3 版 SheepView.ts（`71c3a784…`）、测试工程 cc.d.ts（`cfec1c5f…`）、补齐 interruptIntro() 调用的 GameFlow.ts（`1883e683…`）的 SHA 是否与实测一致；③ GameFlow 补齐是否合规：补齐是否只在 `/tmp` 副本里做、改动是否恰好 +3 行、真实工程与正式工程是否未动；④ 模拟类型声明是否说清：cc.d.ts 是手写桩声明、tsc 通过只证明代码与桩自洽，桩覆盖清单是否与文件内容一致，RenderRoot2D 等未声明 API 是否如实记录；⑤ 未验证事项是否完整：U1–U14 + W1–W4 是否逐项列出，tsc 通过是否写明不等于 Creator 预览或真机验证；⑥ 与上次提交相比的 Diff 是否完整：新增文件是否只有本日志一件，四份 v2.1 文档与测试原始日志是否未改。
3. 给出明确结论，三选一：
   - **核查通过，tsc 证据完整**；或
   - **核查通过，但须先改**：列出必须修改的具体项（逐条写清问题、位置、改法）；或
   - **暂不通过**：指出哪一点不对、正确的结论是什么（逐条写清，不要只给方向）。
4. 注意：本次只提交一份 tsc 原始日志，**未改正式工程、未改四份 v2.1 文档、未改测试逻辑、未改动 Q4-c 残留问题**；tsc 通过不代表正式接入获批，最终是否可以开始 Windows 操作，由你独立复审后决定。

### AB. 蓬松羊 V2.0 一键验收工具 v1.1.2 修正复审（新增）

1. 先读本 README，再读 `reports/蓬松羊V2.0一键验收工具-检测报告-v1.1.2-2026-12-07.md`、`reports/蓬松羊V2.0一键验收工具v1.1.2-修改Diff-2026-12-07.txt` 全文，并对照 `reports/蓬松羊V2.0一键验收工具-技术方案-2026-12-07.md` 与 `reports/蓬松羊V2.0一键验收工具-用户操作说明-2026-12-07.md` 的 v1.1.2 修订。工具完整源码在 `releases/羊了个犟-蓬松羊V2.0-一键验收工具v1.1.2-Windows测试工程-2026-12-07.zip` 内。
2. 核对五点：① E3 真实名解析是否正确：子资源值 AssetInfo 的 `name` 字段优先、次取 subMeta 的 `name`（全等或 uuid 后缀匹配）、两处无名列入未解析标尚未验证，旧的“键最后一段当名”是否确实已删除；判定顺序（重复 → 失败、有未解析 → 尚未验证、缺失 → 失败、仅多余 → 警告）是否合理；只发现 6 个 AnimationClip 但名字对不上时是否不判通过；② E5 归一化是否正确：`query-node-tree` 返回根节点对象时是否取 children 作顶层节点，数组 / `{result}` 包裹 / 节点字典 / 空返回是否各有处理，无法解析与接口抛错时是否标尚未验证而不判失败，是否伪造空数组或跳过检查；③ 新增专项测试是否真实覆盖两处缺陷（含 v1.1.1 原始故障回归：UUID 键、值无名、无 subMeta 时 actual 里无 UUID 且判定为尚未验证）；④ 1,003 项测试与 A 级验收重跑结果是否真实；⑤ 正式工程与 GLB 模型是否零改动。
3. 给出明确结论，三选一：
   - **修正通过，可进 Windows 端验证**；或
   - **修正通过，但须先改**：列出必须修改的具体项（逐条写清问题、位置、改法）；或
   - **暂不通过**：指出哪一点不对、正确的结论是什么（逐条写清，不要只给方向）。

### AC. 蓬松羊 V2.0 一键验收工具 v1.1.3 修正复审（新增）

1. 先读本 README，再读 `reports/蓬松羊V2.0一键验收工具-检测报告-v1.1.3-2026-12-07.md`、`reports/蓬松羊V2.0一键验收工具v1.1.3-修改Diff-2026-12-07.txt` 全文，并对照 `reports/蓬松羊V2.0一键验收工具-技术方案-2026-12-07.md` 与 `reports/蓬松羊V2.0一键验收工具-用户操作说明-2026-12-07.md`。工具完整源码在 `releases/羊了个犟-蓬松羊V2.0-一键验收工具v1.1.3-Windows测试工程-2026-12-07.zip` 内。
2. 核对六点：① E3 规范化是否正确：`normalizeClipName` 是否只去掉末尾一个小写 `.animation`、是否对恰好 `.animation`、中间含 `.animation`、`.anim` / `.clip` / `.animation.v2` 等未知后缀一律不猜测、是否对逻辑名精确全等比较（大小写敏感）、判定顺序（重复/歧义 → 失败、未知后缀 → 失败、有未解析 → 尚未验证、缺失 → 失败、仅多余 → 警告）是否合理、只发现 6 个 AnimationClip 但名字对不上时是否不判通过；② E5/E6a 场景守卫是否正确：`sceneGuard` 是否以顶层节点内容为准绳（缺 Game → 尚未验证并写明实测顶层清单与“疑似空白新建场景”，Game 在场才按原规则核对）、空白场景下 E5/E6a/E6b/E6c 是否一律不再判失败、是否编造了 scene 身份查询消息名、报告是否记录本次实际打开的场景身份（根名/uuid/顶层清单）；③ E6a 逻辑本身是否未变（正确场景下容器 Sheep 无 SkeletalAnimation 仍判通过）；④ 新增专项测试是否真实覆盖三处缺陷（含 v1.1.2 原始故障回归：带 `.animation` 后缀的 6 个真实名归一后通过、空白场景判尚未验证、歧义/未知后缀判失败），`indexOf` 改为正则的自我纠错是否确实不改变规范化语义；⑤ 1,036 项测试与 A 级验收重跑结果是否真实；⑥ 正式工程与 GLB 模型是否零改动、v1.1.3 测试包是否仍不含场景文件（无手写/伪造场景）。
3. 给出明确结论，三选一：
   - **修正通过，可进 Windows 端验证**；或
   - **修正通过，但须先改**：列出必须修改的具体项（逐条写清问题、位置、改法）；或
   - **暂不通过**：指出哪一点不对、正确的结论是什么（逐条写清，不要只给方向）。

### AD. 蓬松羊 V2.0 一键验收工具 v1.1.4 修正复审（新增）

1. 先读本 README，再读 `reports/蓬松羊V2.0一键验收工具-检测报告-v1.1.4-2026-12-07.md`、`reports/蓬松羊V2.0一键验收工具v1.1.4-修改Diff-2026-12-07.txt` 全文，并对照 `reports/蓬松羊V2.0一键验收工具-技术方案-2026-12-07.md` 与 `reports/蓬松羊V2.0一键验收工具-用户操作说明-2026-12-07.md`。工具完整源码在 `releases/羊了个犟-蓬松羊V2.0-一键验收工具v1.1.4-Windows测试工程-2026-12-07.zip` 内。
2. 核对五点：① 期望节点名是否正确：正式场景实际主相机节点名是不是 `Main Camera`（带空格），指南的 `MainCamera` 是不是只是建议名（EDITOR-SETUP.md:35）、GameBootstrap 是不是只认 `@property` 引用不认名字、CameraRig 是不是运行时挂载的组件不是独立节点；② 只改验收规则是否成立：改动是不是只限两处 `EXPECTED_TOP_NODES` 常量与两处说明文字、正式工程/场景/GameBootstrap.ts/CameraRig.ts/E6b/E6c/C/D 判定逻辑是不是零改动、多余节点 Camera/MainLight 是不是仍不判失败；③ 新增专项测试是否真实覆盖本次缺陷（含 v1.1.3 原始故障回归：实测 9 节点清单通过、旧名 `MainCamera` 冒充判失败、空白场景缺 6 项、两处常量解析比对、E6b/E6c 未动回归守卫）；④ 1,049 项测试、A 级验收重跑、S13 阳性/阴性模拟结果是否真实，E5 的 Linux 证据边界（同一常量同一逻辑、最终成立须 Windows Creator 实测）是否写清、有无把 Linux 测试说成 Creator 实测；⑤ 正式工程与 GLB 模型是否零改动、v1.1.4 测试包是否仍不含场景文件（无手写/伪造场景）。
3. 给出明确结论，三选一：
   - **修正通过，可进 Windows 端验证**；或
   - **修正通过，但须先改**：列出必须修改的具体项（逐条写清问题、位置、改法）；或
   - **暂不通过**：指出哪一点不对、正确的结论是什么（逐条写清，不要只给方向）。

### AE. 蓬松羊动画 State 全部不存在专项排查复审（新增）

1. 先读本 README，再读 `reports/蓬松羊动画State全部不存在-专项只读排查-2026-12-08.md` 全文，并对照 `reports/蓬松羊V2.0运行时加载故障-只读诊断-2026-12-07.md` 与 `reports/蓬松羊V2.0一键验收工具-检测报告-v1.1.4-2026-12-07.md`。
2. 核对六点：① “`.animation` 后缀”推断作废的结论是否成立：Inspector 显示、`.meta` subMetas 名、E3 验收读的是否确实都只是编辑器资产库名、没有一条读运行时 `clip.name`；② State 名 = `clip.name` 的源码链是否正确：`createState` 用 `clip.name`、`getState` 精确键查找、`SkeletalAnimation` 是否确实不改名、`clip.name` 的值是否确实由导入器写入 `.cconb`、引擎仓库是否确实没有导入器代码；③ 根因排序是否合理：运行时 `_clips` 为空或全 null 是不是最可能、第三种名字与“纯名 + 烘焙无动作”两候选的排序与证据强度是否恰当、时序与取错组件的排除是否成立；④ 诊断方案是否最小且只读：编辑器检查 5 步是否不改文件、临时打印代码是否只读打印（打 `clips.length`、每项 `clip.name`、`_nameToState` 全部 key、12 个名字的 `getState` 结果、`defaultClip`）、是否写清须用户确认才贴入、验证完即删；⑤ 修复建议是否与诊断结果一一对应、是否明确本轮不执行；⑥ 只读边界是否守住：未改正式工程、测试工程、GLB、Prefab、meta、scene、脚本，未清 Library/Temp，未提交代码。
3. 给出明确结论，三选一：
   - **排查通过，可按诊断方案执行**；或
   - **排查通过，但须先改**：列出必须修改的具体项（逐条写清问题、位置、改法）；或
   - **暂不通过**：指出哪一点不对、正确的结论是什么（逐条写清，不要只给方向）。
4. 注意：本次只提交排查报告，**未改任何工程文件**；诊断代码须用户确认后才贴入测试工程，验证完即删；`SheepView.ts:30-33` 的注释把后缀推断写成事实，现已证伪，修复时须改掉。

### AF. 蓬松羊动画运行时诊断实施复审（新增）

1. 先读本 README，再读 `reports/蓬松羊动画运行时诊断-实施Diff-2026-12-08.txt` 全文，并对照 `reports/蓬松羊动画State全部不存在-专项只读排查-2026-12-08.md`（AE 节）。
2. 核对六点：① 诊断代码是否与任务指定的一致：`[Diag]` 打印是否原样（modelAnim 状态、clips.length、每项 clip.name 与 duration、`_nameToState` 全部 key、12 个名字纯名/带后缀的 getState 结果、defaultClip），插入位置是否正确（`attachModel` 内 `getComponent(SkeletalAnimation)` 之后、`setupClipWrapModes()` 调用之前）；② 延迟打印是否恰当：1 秒延迟重复打印是否只读、是否未引入复杂逻辑、`typeof` 守卫是否合理（桩声明与 mock 里没有 `scheduleOnce`，直接调用会破 tsc 与静态测试）；③ 是否只读：是否未改动画播放逻辑、未改动画名称/循环模式/默认动画/Play on Load；④ 范围是否守住：是否只改测试工程 SheepView.ts 一个文件（355 行 → 424 行、+69 行、0 删），正式工程、Prefab、GLB、meta、Library、Temp 是否未动；⑤ 静态测试影响是否如实说明：sweep-v2-sheep 57/1 的唯一失败是否为 ⑧-f“无裸纯名 string 字面量（防回归）”、是否确实因诊断探针清单本身含 6 个裸名、是否为临时的（诊断删掉即恢复）、npm test 180/0 与 sweep-v2-acceptance 158/0 是否真实；⑥ Windows 下一步是否写清：替换文件、运行游戏场景预览、回传 `[Diag]` / `[Diag 1s]` 日志。
3. 给出明确结论，三选一：
   - **诊断实施通过，可进 Windows 端验证**；或
   - **诊断实施通过，但须先改**：列出必须修改的具体项（逐条写清问题、位置、改法）；或
   - **暂不通过**：指出哪一点不对、正确的结论是什么（逐条写清，不要只给方向）。
4. 注意：本次只提交实施 Diff，**诊断版 SheepView.ts 完整文件未进仓库**（临时代码，验证完即删）；Windows Creator 实测尚未进行，不得把静态测试通过说成 Creator 通过。

以上二十八项均不推翻 v7 的整体方向，不重新设计玩法，不增加本轮功能，不改动已批准的 V2 地形、机关、物理参数。

## 仓库文件

- `README.md` — 本说明（先读这个）。
- `plans/P1-步骤4实施计划-v7.md` — **本次审查对象**（全文，§0–§16）。
- `plans/P1-步骤4实施计划-v6.md` — 历史版本，已于第六阶段清理删除（Git 历史可追溯；v7 保留）。
- `plans/P1-步骤4实施计划-v5.md` — 历史版本，已于第六阶段清理删除（Git 历史可追溯；v7 保留）。
- `plans/P1-步骤4实施计划-v4.md` — 历史版本，已于第六阶段清理删除（Git 历史可追溯；v7 保留）。
- `plans/P1-实施计划-v1.2.md` — 已批准的 P1 总计划（2026-12-05，ChatGPT 已批准实施；HISTORICAL 批准事实登记）。原件已于第六阶段清理删除，批准记录以本登记与 Git 历史为准，不构成当前工程授权。
- `design/第一关重设计方案-v8-2026-12-05.md` — 已批准的第一关设计 v8（唯一设计依据）。
- `reports/P1-步骤4-阶段1实施报告-2026-12-05.md` — **阶段 1 实施报告**（391 项全过，tsc 0、构建 0；含 2 处须裁决事项，见报告第 5 节）。
- `reports/P1-步骤4-阶段1-diff.txt` — 阶段 1 完整 Diff（586 行，对阶段 1 前快照）。
- `reports/P1-步骤4-阶段1修复说明-2026-12-05.md` — **阶段 1 修复说明**（ChatGPT 阶段 1 审核两项裁决的落实：修弹跳 + L3 重调、T1–T4 标注；406 项全过）。
- `reports/P1-步骤4-阶段1-修复后-diff.txt` — 修复后完整新 Diff（1185 行，对阶段 1 前快照；含 sweep-v2-stepper.mjs 完整源码）。
- `reports/P1-步骤4-阶段1-sweep-v2-stepper.mjs` — 新测试完整源码（108 项，与工程内文件逐字节一致）。
- `reports/P1-步骤4-阶段2实施报告-2026-12-05.md` — **阶段 2 实施报告（最终版）**：7 个纯函数全部完成，45 项新测试全过，合计 451 项全过；两处冲突已按 ChatGPT 裁决补齐，无尚未解决的问题。
- `reports/P1-步骤4-阶段2-diff.txt` — 阶段 2 完整 Diff（340 行，对阶段 2 前快照；含新测试完整源码）。
- `reports/P1-步骤4-阶段2-sweep-v2-flow-logic.mjs` — 阶段 2 新测试完整源码（45 项，与工程内文件逐字节一致）。
- `reports/P1-步骤4-阶段3实施报告-2026-12-05.md` — **阶段 3 实施报告**：8 个文件按计划改动，31 项新测试全过，合计 482 项全过；对照 v7 逐项说明；第 4 节有 3 处判断；无尚未解决的问题。
- `reports/P1-步骤4-阶段3-diff.txt` — 阶段 3 完整 Diff（376 行，对阶段 3 前快照；含新测试完整源码）。
- `reports/P1-步骤4-阶段3-sweep-v2-levelview.mjs` — 阶段 3 新测试完整源码（31 项，与工程内文件逐字节一致）。
- `reports/P1-步骤4-阶段4实施报告-2026-12-05.md` — **阶段 4 实施报告**：只改 3 个文件，201 项新测试全过，合计 687 项全过；**第 5 节有 7 处与计划不符须裁决**，第 3 节末有 3 处判断，第 8 节有设计风险与未验证声明。
- `reports/P1-步骤4-阶段4-diff.txt` — 阶段 4 完整 Diff（1492 行，对阶段 4 前快照；含新测试完整源码）。
- `reports/P1-步骤4-阶段4-sweep-v2-flow.mjs` — 阶段 4 新测试完整源码（201 项，与工程内文件逐字节一致）。
- `reports/P1-步骤4-阶段5验收计划-2026-12-05.md` — **阶段 5 验收计划**：按 v7 §4 阶段 5、§10（17 项）、§10.1 制定，步骤 0 同步代码（只覆盖 scripts 与 white.png，不含场景文件），17 项逐项写清操作、预期、失败记录，浮岛 B 停稳承载单列专项（只许正常操作测试，停不稳即暂停、不擅自改参数）；等 ChatGPT 批准后用户再在 Windows Creator 上操作。
- `reports/P1-步骤4-阶段5-场景结构核查-2026-12-06.md` — **场景结构核查分析**：CameraRig 应挂 MainCamera 节点、运行时由 `GameBootstrap.onLoad` 挂上；Inspector 看不到它符合设计；编辑器手动补挂应禁止；阶段 5 验收计划第 1 项与实际结构不一致（不存在“场景序列化的 overview 值”），须改写为运行态行为验证；ChatGPT 已于 2026-12-06 正式接受结论并批准改写。
- `reports/P1-步骤4-阶段5-第1项修订-diff.txt` — **第 1 项修订 Diff（第二次修订后完整版）**：v7（§0.1、§2、§4、§5、§8、§9、§10 第 1 项、§13）与阶段 5 验收计划（第 1 项 + 文件头）的修订对照，8 + 2 个 hunks；文件头含数值依据全文（调用链、实算结果、197 的来源）；只改文档，未改代码、场景、资源。
- `reports/P1-步骤4-阶段5-预览问题排查-再试按钮常显-2026-12-06.md` — **预览问题排查**：未操作即显示「再试」按钮的根因分析——不是游戏失败，是 `HudView` 从未控制过 `RetryButton` 显隐（全工程无任何一行相关代码），按钮只因场景默认激活而显示；附最小修复方案（未实施），等 ChatGPT 审核。
- `reports/P1-步骤4-阶段5-RetryButton显隐修复实施报告-2026-12-06.md` — **RetryButton 显隐修复实施报告**：按 ChatGPT 批准方案只改 `HudView.ts`（+9/−0 行），新增 `setRetryVisible`、`showLevel` 调 `false`、`showWin` / `showLose` 调 `true`；含完整 Diff、修改前后完整源码、687 项回归与 11 项新测试结果、tsc / 构建 0 错；只改 2 个文件。
- `reports/P1-步骤4-阶段5-sweep-v2-hud.mjs` — **新测试源码**：RetryButton 显隐生命周期扫测，11 项全过。
- `reports/P1-步骤4-阶段5-失败结算无HUD反馈排查-2026-12-06.md` — **失败结算无 HUD 反馈排查**：失败翻车后无「再试」按钮、无「翻车啦！」文字的根因分析——不是检测失效或事件丢失，是 `fell` / `timeout` 按批准设计走检查点重生、根本不进失败结算画面；附最小修复方案 A（补瞬时反馈）与 B（改设计，不推荐），等 ChatGPT 审核；只读，未改代码。
- `reports/P1-步骤4-阶段5-失败飘字反馈A1实施计划-2026-12-06.md` — **失败飘字反馈（A1）实施计划**：掉沟 / 超时 / 拉太轻补世界飘字（5 种文案按原因 × 重生目标区分）；复用 `EffectsView` 飘字能力，新增 5 种 kind + 公开方法 `failFloat`；调用点在重生完成之后；含 A→B→C→D 检查点推进测试；精确修改文件与回归范围；只制定计划，未改代码，等 ChatGPT 审核。
- `reports/P1-步骤4-阶段5-检查点与留存设计分析-2026-12-06.md` — **检查点与留存设计分析**：第一关检查点、失败惩罚与玩家留存机制的设计分析 + 实施计划；7 问现状审查（带代码依据）、检查点分布建议（区域四增设检查点 D 的建议）、失败规则（不改，只补 A1 飘字）、留存与难度曲线 8 议题分析（结论：第一关不加生命值/失败次数/硬惩罚）、A/B/C 三类区分、测试方案与回归范围、对 v8 与阶段 5 验收内容的影响；只分析，未改代码，等 ChatGPT 审核。
- `reports/P1-步骤4-阶段5-失败飘字反馈A1实施报告-2026-12-06.md` — **失败飘字反馈（A1）实施报告**：按第二十提交计划 + 五项裁决实施；含完整 Diff、3 个源码文件修改前后全文、新测试全文、发射参数表、v8 C.7 改前改后对照、Windows 同步清单（标注未批准同步）；阿九独立复跑核实 808 项 0 失败，typecheck/build 0；附 `reports/P1-步骤4-阶段5-失败飘字反馈A1-diff.txt`；§12 第 1 项已按第二十二提交复审意见修正（v8 C.7 too-weak 行，三份副本同步一致），§7 过时描述已按第二十三提交最终复审意见修正，文档修订 Diff 见 `reports/P1-步骤4-阶段5-失败飘字反馈A1-文档修订-diff.txt`；等 ChatGPT 最终复审。
- `reports/蓬松羊V2/SUMMARY.md` — **蓬松羊 V2.0 完成情况总结**：模型修复、骨架、6 个动画、预览图、性能数据、接入方案、验证结论、未解决问题清单、交付物清单、制作中的两个技术发现；等 ChatGPT 审核。
- `reports/蓬松羊V2/VERIFICATION-REPORT.md` — **蓬松羊 V2.0 验证报告**：GLB 干净场景重导入验证（29 网格/5,872 面/5 材质/9 骨骼/6 动画与 .blend 逐项一致、动画逐帧采样、蒙皮实证、导入器伪影说明、v1 哈希前后对照、v2 文件哈希）；等 ChatGPT 审核。
- `reports/蓬松羊V2/PERFORMANCE.md` — **蓬松羊 V2.0 性能数据**：三角面 5,872、材质 5 个、网格对象 29、骨骼 9、动画 6、GLB 415,784 字节、三角面分布、与 v1 对照表；等 ChatGPT 审核。
- `reports/蓬松羊V2/COCOS-INTEGRATION.md` — **蓬松羊 V2.0 Cocos 接入方案**（2026-12-07 修订版：3 处错误 API 写法已修正，见主线 A 报告 §2）：替换 `SheepView.ensure3DBody()` 白球的步骤、缩放换算（视觉半径 0.56 → 节点 scale 60.71，物理半径 34 不变）、SkeletalAnimation 调用点对照、严禁双重变换、需改文件清单、Windows 端接入验收清单；只写方案，未实施；等 ChatGPT 审核。
- `reports/蓬松羊V2/ANIMATION-LIST.md` — **蓬松羊 V2.0 动作资源清单**：6 个动作的帧范围/时长/说明/游戏事件对应；等 ChatGPT 审核。
- `reports/蓬松羊V2/build_v2_stats.json` / `reports/蓬松羊V2/verify_v2.json` — V2.0 构建与验证原始数据。
- 历史资源说明（R1 修正）：V2.0 源文件（.blend）、GLB 交付文件与 10 张预览图（PNG）曾记录为浏览器网页端上传，但原资源路径已不在当前仓库，故不再列为可点击文件引用；历史记录正文保留，不编造新路径。
- `reports/羊了个犟-AI游戏开发工具适配性调查报告-v1.md` — **AI 游戏开发工具适配性调查报告 v3**（文件名未改，内容为 v3）：12 项工具（OhMyGame、OpenGame、Omni Game Studio for Codex、Context7、Serena、Playwright、WebdriverIO、Meshy、Tripo、Rodin、Blender GLB 动画导出、Cocos Creator 自带性能工具），每项 9 项评估，A/B/C/D 四类归纳（A 2、B 2、C 6、D 2），前 3 名推荐，15 项未核实清单；第 12 项按 ChatGPT 第一次审核意见全文重写（删除不存在的 `getMemoryInfo` 与 `SHOW_FPS`，四种性能查看途径分开，7 个指标逐个写清工具/环境/操作），第 11 项补充 Blender 4.2.0 专属注意事项；v3 按 B 线实际验证结论修订（OhMyGame 插件存在纠正、Omni D→C 放弃、Context7 版本锁定未兑现）；只调查，未安装、未改工程；等 ChatGPT 第二次审核。
- `reports/羊了个犟-AI游戏开发工具适配性调查报告-修订-diff-v1v2.txt` — **调查报告 v1→v2 修订 Diff**（真实 diff 生成，5 个 hunks；只动了标题/修订记录/核实方法/§11/§12/§六/§七/结尾版本行，其余章节一字未动）。
- `reports/羊了个犟-AI游戏开发工具适配性调查报告-修订-diff-v2v3.txt` — **调查报告 v2→v3 修订 Diff**（真实 diff 生成，12 个 hunks；只动了标题/修订记录/核实方法/§1/§3/§4/§三/§六/§七/结尾版本行，其余章节一字未动）。
- `reports/三个开发工具实际验证报告-2026-12-07.md` — **三个开发工具实际验证报告**：OhMyGame（暂缓）、Context7（暂缓）、Omni Game Studio for Codex（放弃），每工具一节（实际小任务、命令与输出摘要、结论与证据、未验证项）；等 ChatGPT 审核。
- `reports/蓬松羊V2.0接入第一关-独立测试版本报告-2026-12-07.md` — **蓬松羊 V2.0 接入第一关独立测试版本报告**：独立测试工作区、API 核实与接入文档修正（3 处错误写法）、5 个动作对应表、尺寸对照、891 项测试结果、风险清单（Creator 实测全部未测量）、回退方案、完整 Diff 附录；正式工程零改动；等 ChatGPT 审核。
- `reports/蓬松羊V2.0接入-API核实报告-2026-12-07.md` — **蓬松羊 V2.0 接入 API 核实报告**：全部按 cocos-engine tag v3.8.6 源码逐行重核（组件方法与状态方法区分、`sample()` 返回值、`WrapMode` 真实值、U1/U2 未核实项）；等 ChatGPT 审核。
- `reports/蓬松羊V2.0接入-动画状态与触发说明-2026-12-07.md` — **蓬松羊 V2.0 接入动画状态与触发说明**：5 个基础动作 + intro 的状态机、调用点、与根节点 Tween 的优先级及冲突、胜利/落地/重生回切、intro 打断窄缺口分析；等 ChatGPT 审核。
- `reports/蓬松羊V2.0接入-Windows验收操作说明-2026-12-07.md` — **蓬松羊 V2.0 接入 Windows 验收操作说明**：Windows 打开与测试步骤、干净目录验证结果（891 项全过）、未实测 17 项、回退方案；等 ChatGPT 审核。
- `reports/蓬松羊V2.0接入验收-代码-diff.txt` — **蓬松羊 V2.0 接入验收代码 Diff**（真实 `diff -r` 生成；差异仅 SheepView.ts、cc.d.ts、cc-mock.cjs、新增 GLB 与 sweep-v2-sheep.mjs；正式工程零改动）。
- `reports/浮岛B停稳机制专项诊断报告-v1.md` — **浮岛 B 停稳机制专项诊断报告**：完整枚举 6,289,920 发（T1 4,717,440 发正向 0 次停稳、T3 789 发全部来自检查点 C/浮岛 D 向左回拉），结论“极少数可触发”，根因分析、摩擦算数、最小修复建议（不建议现在修改，方案四设计澄清；备选方案一浮岛 B 160→200）；只读诊断，未改工程；等 ChatGPT 审核。
- `reports/浮岛B停稳机制专项诊断报告-第二轮-2026-12-07.md` — **浮岛 B 停稳机制专项诊断报告第二轮**：A 局部精细搜索 1,785,960 发 0 停稳（最小 |vx| 24.31）、B 补充出发点 2,358,720 发 0 停稳、C 真实 GameFlow 承载 90 帧逐帧正确，结论“设计不需要调整，维持方案四”；只读验证，未改工程；等 ChatGPT 审核。
- `reports/蓬松羊V2.0一键验收工具-技术方案-2026-12-07.md` — **蓬松羊 V2.0 一键验收工具技术方案**：Creator 3.8.6 自动化限制 L1–L12（以 3.8.6 官方文档与源码为准），四级混合方案（A Node 静态 → B 编辑器扩展 → C 扩展采样 + 预览人工 → D 真机人工），无“一个按钮全自动验完”的方案；等 ChatGPT 审核。
- `reports/蓬松羊V2.0一键验收工具-检测报告-2026-12-07.md` — **蓬松羊 V2.0 一键验收工具检测报告**：Node 检查器真实运行（2026-12-07 10:03:30 CST，退出码 0），33 项通过 13、失败 0、警告 1、尚未验证 19；A 级通过，B/C/D 级尚未验证；含文件路径与 SHA-256、工具版本、测试时间、原始日志引用、真实与推测区分；等 ChatGPT 审核。
- `reports/蓬松羊V2.0一键验收工具-检测覆盖范围与无法自动检测项说明-2026-12-07.md` — **验收工具检测覆盖范围与无法自动检测项说明**：逐项列出已覆盖内容、方法、自动检测不了的项、原因与人工做法；等 ChatGPT 审核。
- `reports/蓬松羊V2.0一键验收工具-用户操作说明-2026-12-07.md` — **验收工具用户操作说明**：只要求必要的简单操作（打开工程 → 点菜单/双击脚本 → 看报告）；等 ChatGPT 审核。
- `reports/蓬松羊V2.0一键验收工具v1.1.1-修改Diff-2026-12-07.txt` — **验收工具 v1.1.1 修改 Diff**：v1.1.0 → v1.1.1 真实 diff（7 个文件，409 行、21 hunks），before-copy 在目标工作区 `hidden_files/sheep-acceptance-v1.1.0/`；等 ChatGPT 再次复审。
- `reports/蓬松羊V2.0一键验收工具v1.1.1-36项逐项清单-2026-12-07.md` — **验收工具 v1.1.1 36 项逐项清单**：由原始结果 accept-20261207-104703.json 程序生成，36 项的 ID、级别、状态、detail 全文照录；A 级 16 项（通过 14、警告 1、尚未验证 1）、B 级 8 项、C 级 8 项、D 级 4 项；等 ChatGPT 复审。
- `reports/蓬松羊V2.0一键验收工具v1.1.1-统计修正Diff-2026-12-07.txt` — **验收工具 v1.1.1 统计修正 Diff**：仅修正检测报告 §一第 10 行一句话 + 新增 §九核查修正说明与附录 36 项逐项表（133 行），before-copy 在目标工作区 `hidden_files/sheep-acceptance-v1.1.1/检测报告-v1.1.1-orig.md`；等 ChatGPT 复审。
- `reports/蓬松羊V2.0一键验收工具-检测报告-v1.1.1-2026-12-07.md` — **蓬松羊 V2.0 一键验收工具检测报告 v1.1.1**：两处修正说明、新运行结果（970 项全过、A 级 36 项 14 通过 0 失败）、修改文件 SHA-256 清单、明确列出仍未通过/未验证的内容（B/C/D 级全部尚未验证）；等 ChatGPT 再次复审。
- `reports/蓬松羊V2.0一键验收工具v1.1.2-修改Diff-2026-12-07.txt` — **验收工具 v1.1.2 修改 Diff**：v1.1.1 → v1.1.2 真实 diff（7 个文件，706 行），before-copy 为 `releases/` 内 v1.1.1 ZIP 中的对应文件；等 ChatGPT 复审。
- `reports/蓬松羊V2.0一键验收工具-检测报告-v1.1.2-2026-12-07.md` — **蓬松羊 V2.0 一键验收工具检测报告 v1.1.2**：两处修正说明（E3 真实名解析、E5 场景树归一化）、新运行结果（1,003 项全过、A 级 36 项 14 通过 0 失败）、修改文件 SHA-256 清单、明确列出仍未通过/未验证的内容（扩展加载与菜单保留只做了 Linux 端结构核对，B/C/D 级全部尚未验证）；等 ChatGPT 复审。
- `reports/蓬松羊V2.0一键验收工具v1.1.3-修改Diff-2026-12-07.txt` — **验收工具 v1.1.3 修改 Diff**：v1.1.2 → v1.1.3 真实 diff（7 个文件，753 行），before-copy 为 `releases/` 内 v1.1.2 ZIP 中的对应文件；等 ChatGPT 复审。
- `reports/蓬松羊V2.0一键验收工具-检测报告-v1.1.3-2026-12-07.md` — **蓬松羊 V2.0 一键验收工具检测报告 v1.1.3**：三处修正说明（E3 动画名后缀规范化、E5/E6a 场景身份守卫、E6a 逻辑不变）、新运行结果（1,036 项全过、A 级 36 项 14 通过 0 失败、真实数据端到端模拟 8/8）、修改文件 SHA-256 清单、明确列出仍未通过/未验证的内容（扩展加载与菜单保留只做了 Linux 端结构核对，B/C/D 级全部尚未验证；测试包仍不含场景文件）；等 ChatGPT 复审。
- `reports/蓬松羊V2.0一键验收工具v1.1.4-修改Diff-2026-12-07.txt` — **验收工具 v1.1.4 修改 Diff**：v1.1.3 → v1.1.4 真实 diff（7 个文件，258 行），before-copy 为 `releases/` 内 v1.1.3 ZIP 中的对应文件；等 ChatGPT 复审。
- `reports/蓬松羊V2.0一键验收工具-检测报告-v1.1.4-2026-12-07.md` — **蓬松羊 V2.0 一键验收工具检测报告 v1.1.4**：一处修正说明（E5/S13 期望节点名 MainCamera 改为正式场景实际名 Main Camera）、新运行结果（1,049 项全过、A 级 36 项 14 通过 0 失败、S13 阳性通过/阴性失败模拟）、修改文件 SHA-256 清单、明确列出仍未通过/未验证的内容（扩展加载与菜单保留只做了 Linux 端结构核对，B/C/D 级全部尚未验证；测试包仍不含场景文件；主相机接线待用户编辑器确认）；等 ChatGPT 复审。
- `reports/蓬松羊V2.0运行时加载故障-只读诊断-2026-12-07.md` — **蓬松羊 V2.0 运行时加载故障只读诊断**：Windows 端预览只见白球、无模型的只读排查（启动链逐段核对、A–G 逐项回答、六种情景对照、最可能根因为预览运行了正式版 SheepView、10 秒鉴别检查与最小修复方案）；未修改任何文件，等用户鉴别确认。
- `reports/蓬松羊V2.0一键验收工具-代码Diff-2026-12-07.txt` — **验收工具代码 Diff**：6 个新增工具文件全量内容（`tools/acceptance/` 3 个 + `extensions/sheep-acceptance/` 3 个），正式工程零改动；完整工具在 `releases/` 的 Windows 测试工程 ZIP 内；等 ChatGPT 审核。
- `reports/蓬松羊V2.0一键验收工具-检测报告-v1.1.0-2026-12-07.md` — **蓬松羊 V2.0 一键验收工具检测报告 v1.1.0**：三处修正说明、新运行结果（950 项全过、A 级 36 项 14 通过 0 失败）、修改文件 SHA-256 清单、明确列出仍未通过/未验证的内容（B/C/D 级全部尚未验证）；等 ChatGPT 复审。
- `reports/蓬松羊V2.0一键验收工具v1.1.0-修改Diff-2026-12-07.txt` — **验收工具 v1.1.0 修改 Diff**：v1.0.0 → v1.1.0 真实 diff（6 个工具文件，1,099 行），before-copy 在目标工作区 `hidden_files/sheep-acceptance-v1.0.0/`；等 ChatGPT 复审。
- `reports/蓬松羊V2.0正式接入准备-只读分析报告-2026-12-07.md` — **蓬松羊 V2.0 正式接入准备只读分析报告**：只读分析，8 节（两份 SheepView.ts 对比、全部文件差异、9 组 API 合规核对、Prefab 与 resources.load、六个动画名与切换逻辑、影响面、最小接入方案 + R1–R10 逐项风险、Windows 导入确认三步法）+ 附录（SHA 清单、未核实清单 U1–U9）；最小接入 3 个文件，5 个 WrapMode 数值须先改成 3.8.6 真实值；正式工程零改动；等 ChatGPT 审核。
- `reports/蓬松羊V2.0正式接入-SheepView-Diff-2026-12-07.txt` — **蓬松羊 V2.0 正式接入 SheepView Diff**：正式版 vs 测试版真实 `diff -u`（263 行，相对路径头），只作分析依据，未合入正式工程；等 ChatGPT 审核。
- `reports/蓬松羊V2.0正式接入准备-只读分析报告v2-2026-12-07.md` — **蓬松羊 V2.0 正式接入准备只读分析报告 v2**：第二轮核查修订，6 个问题逐项核查（源码证据、结论、修正方案、Diff 位置、风险、Windows 验证方法）+ 最小接入方案 v2（6 个文件）+ 未验证清单 U1–U9；只读分析，未改工程、未提交代码；等 ChatGPT 再次审核。
- `reports/蓬松羊V2.0正式接入-SheepView-最小接入Diff-v2-2026-12-07.txt` — **蓬松羊 V2.0 正式接入 SheepView 最小接入 Diff v2**：正式版 SheepView.ts（168 行）→ 提案版（414 行），真实 `diff -u` 生成（336 行，11 个 hunk，+238/−2），含 Q1–Q5 全部修正；只作复审材料，未合入正式工程；提案版未过 `tsc`，实施轮须先跑构建与测试；等 ChatGPT 再次审核。
- `reports/蓬松羊V2.0正式接入-其他文件Diff-v2-测试工程-2026-12-07.txt` — **其他文件 Diff v2（测试工程部分）**：测试工程 cc.d.ts WrapMode 修正（1 hunk）+ 测试工程 cc-mock.cjs 修正与测试桩补充（3 hunks）；只作复审材料；等 ChatGPT 再次审核。
- `reports/蓬松羊V2.0正式接入-其他文件Diff-v2-正式工程-2026-12-07.txt` — **其他文件 Diff v2（正式工程部分）**：正式工程 cc.d.ts 追加接入声明（2 hunks，167→225 行，WrapMode 用修正后的正确值）+ GameFlow.ts onTouchStart +3 行（1 hunk）+ 不改文件清单；只作复审材料，未合入正式工程；等 ChatGPT 再次审核。
- `reports/蓬松羊V2.0正式接入准备-只读分析报告v3-2026-12-07.md` — **蓬松羊 V2.0 正式接入准备只读分析报告 v3**：第三轮 Q5 矛盾修正，矛盾复现、新状态方案（`inSprint` + `pendingClip` + `lastChargePower`）、Q1/Q4/Q5 专项测试方案、最小接入方案 v3、证据分类、未验证清单 U1–U14、一致性核对附录；只读分析，未改工程、未提交代码；等 ChatGPT 再次审核。
- `reports/蓬松羊V2.0正式接入-SheepView-最小接入Diff-v3-2026-12-07.txt` — **蓬松羊 V2.0 正式接入 SheepView 最小接入 Diff v3**：正式版 SheepView.ts（168 行）→ v3 提案版（454 行），真实 `diff -u` 生成（376 行，11 个 hunk，+288/−2），累计 Diff，含 Q1–Q5 全部修正；只作复审材料，未合入正式工程；提案版在 `/tmp` 副本内 tsc 通过，正式工程内尚未跑；等 ChatGPT 再次审核。
- `reports/蓬松羊V2.0正式接入-Q1Q4Q5专项测试Diff-v3-2026-12-07.txt` — **Q1/Q4/Q5 专项测试 Diff v3**：新测试文件 `sweep-v2-q1q4q5.mjs` 全文（46 项）+ `sweep-v2-sheep.mjs` 维护（3 hunks）+ 测试工程 cc.d.ts Node +3 行（1 hunk）；只作复审材料；新测试在 `/tmp` 副本内跑过（46 通过、0 失败），正式工程内尚未跑；等 ChatGPT 再次审核。
- `reports/蓬松羊V2.0正式接入-测试Mock扩展Diff-v3-2026-12-07.txt` — **测试 Mock 扩展 Diff v3**：cc-mock.cjs 可控异步加载扩展（`_deferLoads`/`_pendingLoads`/`_flushLoads`，1 hunk，+15/−2；before 是 v2 提案版 mock，须先应用 v2 Diff C-测试工程 §2）；只作复审材料；等 ChatGPT 再次审核。
- `reports/蓬松羊V2.0-Windows正式接入实施手册-v1.md` — **蓬松羊 V2.0 Windows 正式接入实施手册 v1**：阶段 A–F 总览与每阶段通过条件（备份、模型准备、导入检查、代码接入、自动化验证、回滚）+ 七项技术风险 + 现在不能做的事；只做准备，不改工程；等 ChatGPT 复审实施包。
- `reports/蓬松羊V2.0-Windows模型导入验收清单-v1.md` — **Windows 模型导入验收清单 v1**：阶段 C 专用清单 C0–C8（找 GLB、展开 Prefab、六个动画、SkeletalAnimation 挂载位置、四种东西区分、单组件检查、Meta/UUID/引用），只要求一张关键截图；只做检查，不改文件；等 ChatGPT 复审实施包。
- `reports/蓬松羊V2.0-Windows代码接入顺序与回滚方案-v1.md` — **Windows 代码接入顺序与回滚方案 v1**：阶段 D 文件修改顺序（SheepView.ts v3 → 正式 cc.d.ts → GameFlow.ts `interruptIntro` +3 行 → 测试工程 Mock 与 Q1/Q4/Q5 测试）与每步验收、回滚 + 阶段 F 最终回滚（恢复白球版本、清理新增资源、保护原始 GLB/BLEND）；只写顺序与回滚，不改代码；等 ChatGPT 复审实施包。
- `reports/蓬松羊V2.0-正式接入文件清单与SHA256-v1.md` — **正式接入文件清单与 SHA-256 v1**：四份实施文档 + 全部候选 Diff 的文件名、行数、SHA-256 实测值，GLB 实测 SHA 与大小，六个动画与首播决议表，已验证事项与未验证事项（U1–U14 + W1–W4），Windows 端操作清单与每阶段通过条件；等 ChatGPT 复审实施包。
- `reports/蓬松羊V2.0-Windows正式接入实施手册-v2.md` — **蓬松羊 V2.0 Windows 正式接入实施手册 v2**：v1 修订版。修订 A：备份前须完全关闭 Creator、备份保留完整结构与 `.meta`、核对关键文件并记录备份时间；回滚改用“先把原工程重命名为 `-failed`、再把备份复制回来”的安全步骤，禁止先删原工程；修订 B：模型下载固定到提交 `766b17ab…`，不再用 main 分支链接；其余与 v1 一致；v1 原件保留；等 ChatGPT 复审实施包。
- `reports/蓬松羊V2.0-Windows模型导入验收清单-v2.md` — **Windows 模型导入验收清单 v2**：v1 修订版。修订 B：模型下载固定到提交 `766b17ab…`，下载后须核对 SHA-256，对不上禁止导入；其余与 v1 一致（C0–C8、只要求一张关键截图）；v1 原件保留；等 ChatGPT 复审实施包。
- `reports/蓬松羊V2.0-Windows代码接入顺序与回滚方案-v2.md` — **Windows 代码接入顺序与回滚方案 v2**：v1 修订版。修订 A：F4 新增“整工程恢复”安全步骤（先重命名为 `-failed`、再复制备份回来，禁止先删原工程），备份前须完全关闭 Creator 写入前置条件；其余与 v1 一致；v1 原件保留；等 ChatGPT 复审实施包。
- `reports/蓬松羊V2.0-正式接入文件清单与SHA256-v2.md` — **正式接入文件清单与 SHA-256 v2**：v1 修订版。新增固定 GLB 来源提交表（提交 SHA、文件路径、下载链接、核验方法、文件名/大小/SHA-256）、四份 v2 文档的 SHA-256、本轮修改清单、一致性核对结果；其余与 v1 一致；v1 原件保留；等 ChatGPT 复审实施包。
- `reports/蓬松羊V2.0-Windows正式接入实施手册-v2.1.md` — **蓬松羊 V2.0 Windows 正式接入实施手册 v2.1**：v2 修订版。统一交叉引用指向 v2.1 文件名；删掉要求用户运行 `certutil` / `node` / `npm` 的步骤，GLB 核验保留 7-Zip 图形界面方法与文件大小核对，Node/tsc/npm test 改由阿九在独立测试工程运行；其余与 v2 一致；v1/v2 原件保留；等 ChatGPT 复审实施包。
- `reports/蓬松羊V2.0-Windows模型导入验收清单-v2.1.md` — **Windows 模型导入验收清单 v2.1**：v2 修订版。统一交叉引用指向 v2.1 文件名；其余与 v2 一致（C0–C8、只要求一张关键截图）；v1/v2 原件保留；等 ChatGPT 复审实施包。
- `reports/蓬松羊V2.0-Windows代码接入顺序与回滚方案-v2.1.md` — **Windows 代码接入顺序与回滚方案 v2.1**：v2 修订版。统一交叉引用指向 v2.1 文件名；阶段 D 验收条件改为阿九跑 `tsc` 并引用原始日志；其余与 v2 一致；v1/v2 原件保留；等 ChatGPT 复审实施包。
- `reports/蓬松羊V2.0-正式接入文件清单与SHA256-v2.1.md` — **正式接入文件清单与 SHA-256 v2.1**：v2 修订版。前三份 v2.1 文档的 SHA-256 已写入（手册 `28fb4fd0…`、清单 `50f895a2…`、回滚方案 `2b836b85…`）；本文件自己的完整 SHA-256 为 `4261df2673ffbdc4f92b7d09d4e77c9e9c335e67228e54f041fc0b8873ea846c`（见本轮交付记录，不自引用）；统一交叉引用指向 v2.1 文件名；其余与 v2 一致；v1/v2 原件保留；等 ChatGPT 复审实施包。
- `reports/蓬松羊V2.0-独立测试工程自动化验证原始日志-v2.1.txt` — **独立测试工程自动化验证原始日志 v2.1**：阿九在 `/tmp` 副本内实际运行的完整原始输出（`npm test` 180 项 + sweep-v2 836 项，合计 1016 通过、0 失败；被测代码为 v3 提案版 SheepView.ts `71c3a784…`），模拟层与类型检查层结果，不是 Creator/真机验证；等 ChatGPT 复审实施包。
- `reports/蓬松羊V2.0-独立测试工程TypeScript类型检查原始日志-v2.1.txt` — **独立测试工程 TypeScript 类型检查原始日志 v2.1**：阿九在 `/tmp` 副本内实际运行 `npm run typecheck` 的完整原始输出（退出码 0、0 错；被检查文件含 v3 版 SheepView.ts `71c3a784…`、测试工程 cc.d.ts `cfec1c5f…`、补齐 interruptIntro() 调用的 GameFlow.ts `1883e683…`；含手写桩声明说明与未验证 Creator API 清单 U1–U14 + W1–W4）；等 ChatGPT 复审。
- `reports/蓬松羊动画State全部不存在-专项只读排查-2026-12-08.md` — **蓬松羊动画 State 全部不存在专项只读排查**：Windows 预览 8 条警告（6 个剪辑全“State 不存在，循环模式未设置”、intro 与 idle 全“State 不存在，无法播放”）的只读排查——后缀推断作废的证据链审计、State 名 = `clip.name` 的引擎源码链（cocos-engine tag 3.8.6）、根因排序（运行时 `_clips` 为空或全 null 最可能、第三种名字次之、纯名 + 烘焙无动作再次之）、时序与取错组件排除、最小诊断方案（编辑器检查 5 步 + 临时打印代码，须用户确认才贴入，验证完即删）、后续修复建议（本轮不执行）；只读，未改任何文件；等 ChatGPT 复审。
- `reports/蓬松羊动画运行时诊断-实施Diff-2026-12-08.txt` — **蓬松羊动画运行时诊断实施 Diff**：测试工程 SheepView.ts 355 行 → 424 行的真实 `diff -u`（+69 行、0 删）：`attachModel` 内 `getComponent(SkeletalAnimation)` 之后、`setupClipWrapModes()` 之前插入临时只读 `[Diag]` 打印（用户原样指定）与一段 `typeof` 守卫的 1 秒延迟重复打印；只改测试工程 SheepView.ts 一个文件，正式工程、Prefab、GLB、meta、Library、Temp 未动；静态测试：npm test 180/0、sweep-v2-acceptance 158/0、sweep-v2-sheep 57/1（唯一失败 ⑧-f 为诊断探针清单本身含裸名，临时、可恢复）；Windows Creator 实测尚未进行；等 ChatGPT 复审。
- `releases/yang-liao-ge-jiang-v2-sheep-test-diag-sheepview-2026-12-08.zip` — **蓬松羊动画运行时诊断同步包**：诊断版 SheepView.ts（424 行、20,055 字节、SHA-256 `658cbfcf…`）的独立同步包，包内唯一文件为 `assets/scripts/components/SheepView.ts`，Windows 端解压到测试工程根目录即可覆盖对应文件；同步包本身 7,122 字节、SHA-256 `f6bea67a…`；包内文件与源文件逐字节一致；未改任何工程文件。
- `reports/蓬松羊动画运行时诊断-SheepView-完整文件-2026-12-08.ts` — **诊断版 SheepView.ts 完整文件**：与同步包内文件、与 Linux 测试工程源文件逐字节一致的完整文件（424 行、20,055 字节、SHA-256 `658cbfcf…`）；临时诊断代码在位，验证完即删。
- `reports/蓬松羊动画运行时诊断-交付说明-2026-12-08.md` — **蓬松羊动画运行时诊断交付说明**：源文件路径、同步包路径与 SHA、完整文件路径与 SHA、逐字节一致核实结果、本次是否修改工程文件（未改）的简短交付记录。

## 关键事实（审查时以这些为准）

- 引擎：Cocos Creator 3.8.6 + TypeScript；目标平台微信小游戏；工程路径（用户 Windows）：`D:\桌面文件\yang-liao-ge-jiang-v2`。
- 第一关 V2：地图 3960×640，分四区；7 段地形、8 机关、3 检查点、4 浮岛、星星 (1670,180) r60；parLaunches=9（≤9 三星、10 二星、≥11 一星）。
- 测试基线（阶段 4 完成态，已验证）：旧 180 项（sweep 99 + sweep-level1 46 + bootstrap-check 35）+ sweep-v2-stepper 108 项 + sweep-v2-ground 42 项 + sweep-v2-data 80 项 + sweep-v2-flow-logic 45 项 + sweep-v2-levelview 31 项 + sweep-v2-flow 201 项 = **687 项全过**；tsc 0；构建 0。阶段 3 通过复审时为 482 项（见上）。
- 回归红线：阶段 1–3 保持 176 项通过；阶段 4 后变为 180 项（bootstrap-check 31→35）。
- 物理：重力 1400；固定步进 dt=1/60；单帧最多 5 步（MAX_STEPS_PER_FRAME=5）；帧 dt 钳制 0.1 秒。
- 质量分级：A TypeScript 检查、B Node 测试、C Creator 编辑器打开、D Creator 实际运行、E 微信开发者工具；A/B 通过 ≠ C/D/E 通过；不得把 Node 测试通过说成 Creator/真机通过。
- 审查历史：v2（12 项技术问题 + 3 项决定）→ v3（5 项必须处理 + 3 项统一）→ v4（5 项修正 + 3 项测试与验收要求）→ v5（7 项补充修改，见 v5 §0.5 与 §14）→ v6（3 项补充修改，见 v6 §0.6 与 §15）→ v7（2 项补充修改，见 v7 §0.7 与 §16）。

## 反馈方式

把审核结论直接发给用户（由用户转交）。Muse 会按你的意见修订计划（只改计划文档），再送你复审，直到你明确批准。
