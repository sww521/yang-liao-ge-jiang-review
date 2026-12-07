# 《羊了个犟》AI 游戏开发工具适配性调查报告 v2

- **调查日期：** 2026-12-07
- **调查范围：** 辅助线 B（AI 游戏开发工具全面适配调查），共 12 项
- **调查方式：** Web 搜索 + 官方页面原文读取（GitHub README、官方文档、定价页、许可证）；其中 9 项做了原文级核实（见“核实方法”）
- **本轮边界：** 只调查、不安装任何新工具、不增加工程依赖、不修改正式工程；所有“能用”结论以官方资料为准，未经实际验证的功能一律标注“未验证”，不得写成已经支持

## v2 修订记录（2026-12-07，按 ChatGPT 第一次审核意见修订）

1. **第 12 项（Cocos Creator 3.8.6 性能工具）全文重写：** ① 删除 `cc.sys.getMemoryInfo()`——经 cocos-engine 3.8.6 源码整树核查，该接口不存在（TypeScript/JavaScript 源码全树 grep 0 处），未用未经核实的 API 代替；② 删除 `cc.macro.SHOW_FPS` 的错误写法（3.8.6 源码整树 grep 0 处），改为经源码核实的 `profiler.showStats()`；③ 删除“构建发布面板带渲染统计（Draw Call）”（无法从官方文档核实）与“预览中按 Ctrl/Cmd + F1 调出”（3.8.6 源码与官方手册中未找到依据）；④ 四种性能查看途径分开写清（编辑器浏览器预览 + 旧版 Profiler、原生平台 Native Performance Profiler、微信开发者工具 Performance/Memory 面板、真机测试），明确 Native Performance Profiler 仅原生平台、微信小游戏不可用；⑤ 7 个性能指标逐个写清查看工具、运行环境与操作方法，标明微信小游戏环境下的可用性。A 级推荐保留。
2. **第 11 项（Blender GLB 动画导出）补充 4.2.0 专属注意事项：** 修正“Bake All Actions”的笼统写法，改为 4.2.0 的准确选项名（Animation Mode 下拉 5 个枚举值、Bake Animation 复选框默认关）；补充 4.2.0 与 4.4+ 的三处行为差异（Action Slots、总是烘焙场景动画、插值回退选项），明确本规范以 4.2.0 为准。A 级建议保留。
3. **其他工具（第 1–10 项）：分类与结论一律未动**（无明确证据证明原结论错误）；只同步修正了两处与第 12 项直接相关的引用（§七来源、§六第 11 项）。
4. **§六“未能核实项清单”更新：** 第 11 项改为部分核实状态（官方文档的操作步骤已核实，编辑器内实际操作仍未实测）；新增第 13–15 项（旧版 Profiler 在微信小游戏运行时的实际表现、微信开发者工具面板的具体操作细节、iOS 真机性能数据的获取方式）。
5. **小修正：** “核实方法”一节原写“其中 4 项”，但 v1 正文实际列出 5 项，v2 补正为 8 项（新增第 6–8 项核查）。
6. **v3 修订记录（2026-12-07，按 B 线实际验证结论修订）：** ① §1 OhMyGame：纠正 v2“插件说法仅见于第三方”的错误——官方仓库预装清单含 cocos-creator 0.1.1，实物 zip SHA-256 与清单一致，插件真实存在（目标 Creator 3.8 LTS）；但无 Linux 安装包、与本工程目录形态不匹配，仍为 D（暂缓）；② §3 Omni：仓库已改名（omni-game-studio-codex → omni-game-studio），许可证三重核实均为“无”，两个 skill 全文 0 处 3.8.6 API 内容，评级 D→C（放弃）；③ §4 Context7：版本锁定实测未兑现（点名 3.8.6 查 SkeletalAnimation 回退到 4.0 文档或只给 native 片段），仅手册库可用且须人工复核，仍为 D（暂缓）；④ §六未实测清单更新为 15 项（第 1–6 项按实测结果改写，其中第 2、3 项已闭合）；⑤ 分类统计改为 A 2、B 2、C 6、D 2。A 线 API 核实未证明 v2 有事实或版本错误（3.8.6 API 结论与 v2 §12 一致），故 A 线不产生修订。

## 一、评估基准（本项目实际情况）

- **引擎：** Cocos Creator 3.8.6 + TypeScript；**目标平台：** 微信小游戏
- **第一关《第一次犟起来》：** 自定义物理（重力 1400、固定步进 dt=1/60），19 个 TS、3,410 行，843 项 Node 自动化测试全过；角色为 Blender 程序化建模的蓬松羊 GLB（5,872 面、5 材质、9 骨骼、6 动画，V2.0 已完成、等 ChatGPT 审核）
- **工作流：** Muse（阿九）负责工程与代码，ChatGPT 负责架构审查与测试标准，用户负责 Windows 端 Creator 实测；每步须经 ChatGPT 审核 + 用户批准才能进正式工程；本机无 Linux 版 Creator 编辑器，Creator 实测与真机测试只能在用户 Windows 端做
- **已有能力：** AI 视频/图片生成、Blender 程序化建模、Node sweep 测试；**尚无：** 音效系统（14 条音效只定了方案）、广告/存档/排行榜接入、自动化 UI 测试
- **评估原则：** 优先免费或低成本方案；不重复引入功能相同的工具；不为了使用工具而迁移引擎；不以工具数量作为开发效率指标；优先选择能让 Muse 直接节省开发时间的工具

## 二、核实方法（本次实际做的核查）

除常规搜索外，以下 9 项做了原文级核实，结论以实查为准：

1. **Context7 索引：** 2026-12-07 实调 Context7 搜索 API（`context7.com/api/v2/libs/search?query=cocos creator`），确认 Cocos Creator 3.8.6 文档在索引内（见 §4）。
2. **OhMyGame README：** 2026-12-07 实读 GitHub README 全文并站内检索 "Cocos"，结果为 **0 处**（见 §1）。
3. **OpenGame README：** 2026-12-07 实读 GitHub README 全文并站内检索 "Cocos"，全文仅 1 处（L802 开源致谢表），不是开发目标（见 §2）。
4. **Serena 许可证：** 2026-12-07 实读 GitHub 仓库页，README 徽章为 GPL-3.0-or-later，仓库用 LICENSES/ 目录管理多许可证（见 §5）。
5. **Omni Game Studio README：** 2026-12-07 实读 GitHub README 全文（见 §3）。
6. **Cocos Creator 3.8.6 引擎源码整树核查（v2 新增，2026-12-07）：** 下载 cocos-engine 3.8.6 源码整包（tag `3.8.6`），对 TypeScript/JavaScript 源码 grep `getMemoryInfo` 全树 0 处、`SHOW_FPS` 全树 0 处；`cocos/core/platform/sys.ts`（405 行）方法表无任何内存相关方法；`cocos/profiler/profiler.ts` 核实旧版 Profiler 的 11 项显示内容与 `showStats()` / `stats` 公开接口（`profiler` 单例，`cocos/profiler/profiler.ts:478`）；`cocos/core/platform/debug.ts` 核实 `setDisplayStats()` 自 v3.6 起已废弃（见 §12）。
7. **Cocos Creator 3.8 官方手册（v2 新增，2026-12-07）：** 实读《Native Performance Profiler》（仅原生平台、开启条件、默认统计四类）、《Project Preview & Debugging》（浏览器预览 Show FPS 开关）、《小游戏分包》（主包 ≤ 4MB、分包总和 ≤ 30MB）（见 §12）。
8. **Blender 4.2.0 本地实查（v2 新增，2026-12-07）：** 本地 Blender 4.2.0 headless bpy 实查 `export_scene.gltf` 的动画相关选项与默认值（`export_animation_mode` 5 个枚举值、`export_nla_strips` 默认 True 等）；实读 Blender 4.2 官方手册 glTF 2.0 导出章节与 Blender 4.4 发行说明（Action Slots、总是烘焙场景动画、插值回退选项）（见 §11）。
9. **三个开发工具实际小任务验证（v3 新增，2026-12-07）：** 对 OhMyGame、Context7、Omni Game Studio for Codex 各做真实小任务——OhMyGame 拉取官方预装清单并下载插件实物校验 SHA-256、Context7 自写 Node JSON-RPC 客户端直连 MCP 服务器做 9 次真实调用、Omni 只读两个 skill 原文全文并做人工核查；结论见《三个开发工具实际验证报告-2026-12-07.md》。

其余价格、免费额度、许可证均以官方来源为准并在文中注明来源；凡未实际跑过的功能均标注“未验证”。

---

## 第一组 AI 游戏开发工作流

### 1. OhMyGame（WhiteTowerAI/ohmygame）—— 推荐等级：D（需要实际试验才能确定）

- **① 实际用途：** 开源 AI 游戏工作室桌面应用（Electron）。描述一个游戏，内置 agent（Pi，可换 Claude Code、Codex、OpenCode）起草设计文档、写代码、在实时预览里运行并试玩、发现问题尝试修复；同一画布上生成图片、视频、3D 模型、动画、语音、音效、音乐；发布到链接供浏览器游玩，自带多人房间、登录、存档、排行榜。
- **② 与 Cocos Creator 3.8.6 的兼容情况：插件真实存在，但深度与可用性仍待 Windows 端验证。** 2026-12-07 实读官方 README 全文并站内检索 "Cocos"，结果为 0 处（README 列出的预装插件是 Godot、Unity、Unreal Engine、Blender、Aseprite、Tiled，以及 WeChat、Douyin Mini Games 等发布平台）。**纠正 v2 的错误：** “Cocos Creator 插件”的说法并非仅见于第三方——官方仓库 `config/preinstalled-plugins.json`（预装清单，共 17 个插件）含 `cocos-creator` 0.1.1，插件实物 zip 已下载并校验 SHA-256 `e3ca3b4e…` 与清单记载逐字节一致；skill 原文（约 30 行）目标为 Creator 3.8 LTS，要求从 `package.json` 的 `creator.version` 读工程版本、不迁移工程，只贡献 1 条只读命令 `play-in-cocos`（打开工程、预览、汇报画面与报错，不改文件）。但 skill 全文无任何 3.8.6 专属 API 细节，不含编辑器自动化；插件能操作已有 Cocos 项目到什么程度（角色/动画/场景/代码/测试各到哪一步），**仍未验证**，须用户 Windows 端实测。另有两个与本工程直接相关的硬不匹配：插件读版本依赖 `package.json` 的 `creator.version` 字段，本工程没有该字段；插件激活条件是 `settings/v2/packages/project.json` 存在，本工程目录无 `settings/`、无 `.scene` 文件。
- **③ 是否能用于现有工程：未验证。** 理论上 agent 可读取现有工程文件并改代码，但本项目已有 Muse+ChatGPT 分工和 843 项测试，OhMyGame 的 agent 是另一套工作流，两者如何分工、会不会互相覆盖代码，**未验证**。直接把现有工程交给它重构风险高；只做新素材（图片/3D/音效）生成画布使用，相对安全，但这与已有 AI 生成能力重叠。
- **④ 能节省哪些具体工作：** 若 Cocos 插件真实可用，可省：美术素材生成与整理、简单代码生成、试玩自检；微信小游戏发布流程若插件覆盖，可省打包发布的手工步骤。以上均以“插件真实可用”为前提，**目前一项都未证实**。
- **⑤ 安装、配置和学习成本：** 桌面应用，macOS（Apple silicon）与 Windows x64 安装包；Windows 安装包尚未代码签名，首次安装会弹 SmartScreen 警告；Intel Mac 与 Linux 在路线图上（本机 Linux 无法直接用，只能用户 Windows 端装）。源码运行需 Bun 1.4.5+ 与 Node.js 22.19+。当前 beta.5.14（v0.0.0-beta.5.14，2026-12-04），安装包只有 mac-arm64 与 Windows x64，无 Linux 安装包，README 明确写着 “OhMyGame is in beta. Expect rough edges”。
- **⑥ 免费额度及可能产生的费用：** 应用本身免费；BYOK（自带模型与媒体生成 key，无按次积分、无加价），模型与媒体生成费用按各自供应商账单另付。来源：GitHub README（2026-12-07 查）。
- **⑦ 商业授权和许可证：** Apache-2.0（仓库 License 字段与 README 均标明）；OhMyGame 名称与 Logo 不在许可证覆盖范围内。来源：GitHub 仓库页（2026-12-07 查，5,600 stars、641 forks、34 个 release、创建于 2026-08-11）。
- **⑧ 安全性及维护风险：** 开源、项目与 key 留在本地，提示词直发所选供应商；Release 构建会发送使用数据与崩溃报告（可在设置里关闭）。风险点：① beta 状态，功能不稳定；② Windows 包未签名；③ 2026-08 才创建的项目，历史短；④ 与现有 Muse+ChatGPT 分工重叠，引入后要重新划定谁改代码，否则会出现两个 agent 改同一份工程的冲突；⑤ 审查流程要求每步经 ChatGPT 审核，OhMyGame 自带的 agent 产出同样要过审，不会绕过这道门。
- **⑨ 实际推荐等级：D。** 判定理由：Cocos 插件真实存在已证实（官方预装清单 + SHA 校验过的实物），但无 Linux 安装包、本机跑不了；skill 只是提示词 + 1 条只读预览命令，功能深度未证实；与本工程目录形态不匹配（无 `creator.version`、无 `settings/`）；与现有工作流重叠；beta 状态。试验方案（须用户 Windows 端）：装 beta.5.14，先只做两件事——① 用真实工程跑一次 `play-in-cocos`（只读预览）；② 用它生成一个小道具并导出 GLB。两件事都通过再谈是否接入；任一失败即降为 C。

### 2. OpenGame（nexu-io/opengame）—— 推荐等级：C（不值得引入）

- **① 实际用途：** “Super Game Agent”——把本地编码 agent（Claude Code、Codex、DeepSeek 等 22 个）变成游戏工作室的 harness：12 个 `openmotion_game_*` MCP 工具 + skill + 本地 Game Studio + 25 个可玩模板；发布到 TapTap、微信、抖音、Telegram、itch.io 及 9 个广告网络的可玩广告；带自动化 QA、平衡模拟、自动预告片。
- **② 与 Cocos Creator 3.8.6 的兼容情况：无。** 2026-12-07 实读官方 README 全文并站内检索 "Cocos"，全文仅 1 处（L802 开源致谢表）：“Cocos Creator / Cocos Engine | MIT | Open-source game engine runtime powering offline-playable mini-game templates”——即 Cocos 只是某些离线可玩小游戏模板底层的运行时依赖，不是开发目标。README 定位是 “Unity & Unreal for 20+ coding agents”，25 个模板全部是 HTML5/Three.js 源码（`templates/games/`），仓库 topics 只有 unity、unreal-engine、threejs、wechat-minigame，没有 cocos。**结论：OpenGame 没有 Cocos Creator 支持，这是 README 原文核实的，不是推测。**
- **③ 是否能用于现有工程：不能。** 要用它的模板与工作流，等于把《羊了个犟》从 Cocos Creator 迁移到 Unity/Unreal 或 HTML5/Three.js 重写。第一关 3,410 行代码、843 项测试、自定义物理、已完成的蓬松羊 GLB 全部作废。任务书明确要求“不推倒重建现有工程、不重复开发已有成果”，迁移引擎直接违反这条。
- **④ 能节省哪些具体工作：** 对本项目为零。可独立复用的部分只有思路层面的东西（模板里“可玩广告 9:16 竖屏循环”的设计、自动化 QA 与平衡模拟的检查清单），这些可以读文档学走，不用装工具。
- **⑤ 安装、配置和学习成本：** 需 Git、Git LFS、npm、Node.js 22.18+（CI 锁定 Node.js 26.11.1）；从源码运行 Game Studio（`npm ci`、`npm run build:studio`、`npm start`）。成本本身不高，但对本项目是纯沉没成本。
- **⑥ 免费额度及可能产生的费用：** 开源免费；BYOA + BYOK（无自带模型），模型费用另付。来源：GitHub README（2026-12-07 查）。
- **⑦ 商业授权和许可证：** Apache-2.0。来源：GitHub 仓库页（2026-12-07 查，5,783 stars、884 forks、创建于 2026-11-25，至今无 release）。
- **⑧ 安全性及维护风险：** 开源、本地运行、BYOK，数据风险低。主要风险是方向性风险：2026-11-25 才创建的项目，25 个模板的质量与长期维护均未经时间检验；更重要的是，引入它会把团队注意力从“把第一关做完”引向“换引擎重做”，这是本项目当前最大的隐性成本。
- **⑨ 实际推荐等级：C。** 判定理由：无 Cocos 支持是原文核实的事实；用它等于迁移引擎，与“不推倒重建”直接冲突。唯一可取的是读它的模板设计与 QA 检查清单当参考，不装、不接。

### 3. Omni Game Studio for Codex（NextAgentX/omni-game-studio，原 omni-game-studio-codex，2026-12-07 已改名）—— 推荐等级：C（放弃）

- **① 实际用途：** 面向 AI 编码 agent 的全流程游戏制作插件：33 个 Codex skill（28 个游戏生产 + 5 个中国软著申报）、25 个专家角色 TOML 配置、16 个 Python 工具、27 份文档模板、3 个引擎 starter（Godot 4、Unity、Cocos Creator 3.x）+ 1 个浏览器 Three.js/Vite starter；覆盖策划、美术、动画、音频、工程、QA、发布、运营；另有一条软著申报线（名字锁定、源程序文档、风险审计、申报材料包）。
- **② 与 Cocos Creator 3.8.6 的兼容情况：名义支持，内容无 3.8.6 专属物。** 2026-12-07 实读 README 全文：skill 清单里有 `cocos-engineering`（引擎工程）、`wechat-minigame-operations`（微信小游戏运营）等；starter 里有 Cocos Creator 3.x，模板 `package.json` 钉死 `creator.version: 3.8.6`。但两个 skill 原文已全文读过（`cocos-engineering` 52 行、`wechat-minigame-operations` 44 行）：grep “3.8 / SkeletalAnimation / GLB / crossFade” **0 处**，全文无任何 3.8.6 API 细节、无 SkeletalAnimation/GLB 导入/微信构建的具体做法；验收指标是占位符（“首包 ≤ X MB”，X 未填）。skill 自身要求一切结论“以 X.Y.Z 官方文档核实为准”，即它不提供版本事实。
- **③ 是否能用于现有工程：理论上能，实际未验证。** README 明确写着 “For an existing project, start with its current engine and codebase instead of replacing them with a template”，以及 “Use it for one focused task in an existing game”——即不强制从头搭，支持在已有工程上做单点任务，这一点与本项目的工作方式契合。角色接入、动画、代码、测试分别对应 `cocos-engineering`、`game-animation-production`、`game-qa-testing` 三个 skill。但 skill 是提示词文本；Muse 适配器只是文件复制清单（`adapters/muse/adapter.json` 18 行），README 自认没有任何目标经过行为验证，**未在 Muse 里加载执行过**（放弃结论下不再测）。
- **④ 能节省哪些具体工作：** 若可用，可省：① 微信小游戏运营流程（提审、软著、发布检查清单）；② 动画/音频生产流程文档；③ QA 检查清单。注意：这些省的是“流程文档”类工作，不是直接写代码；本项目已有 ChatGPT 做架构审查，skill 里的工程指导与现有审查流程可能重叠甚至冲突，以 ChatGPT 的裁决为准。
- **⑤ 安装、配置和学习成本：** 需要 Codex CLI（带 Git plugin-marketplace 支持）、Python 3.9+、Pillow；媒体直连 API 时才需要 OPENAI_API_KEY 或 ELEVENLABS_API_KEY。适配器注册表有 19 个安装目标，包括 Claude Code、Codex、Cursor、Gemini CLI 等，以及 “Muse (Muse Code)”——但 README 自己写明：“18 个目标仅为 packaged（适配文件能打包出来），OpenCode 一个是 install-verified（装完能发现并加载 skill），**没有任何一个目标是 behavior-verified（行为验证过）**”。即 Muse 适配器存在，但没人验证过它在 Muse 里真能工作。完整装插件依赖 Codex，Muse 环境下只能考虑“只抄 skill 文本文件复用”，这条路**未验证**。
- **⑥ 免费额度及可能产生的费用：** 仓库本身免费开源；费用只来自可选的媒体生成 API（OpenAI/ElevenLabs，按供应商账单）。来源：GitHub README（2026-12-07 查）。
- **⑦ 商业授权和许可证：无许可证，复用无授权依据。** 三重核实均为“无”：GitHub API `license: None`；全树 768 条路径无 LICENSE 文件；README 全文无许可证声明。无许可证意味着默认保留全部权利，复用其 skill 文本、脚本、模板前须向作者确认授权，不能默认“开源即随便用”。来源：GitHub API 与仓库全树核查（2026-12-07 查；7 stars、0 forks、创建于 2026-11-08，最后推送 2026-12-04）。
- **⑧ 安全性及维护风险：** 风险点：① 项目极新（2026-11-08 创建）、极小（7 stars、0 forks），长期维护无保障；② 无 LICENSE，复用有授权风险；③ 适配器未经行为验证；④ 33 个 skill 一次性引入会淹没现有工作流，Muse 已有自己的 skill 库，重叠部分以哪个为准需要人工裁决；⑤ 软著申报线涉及法律文件，脚本输出须人工核对，不能直接当申报材料交。
- **⑨ 实际推荐等级：C（放弃）。** 否决理由（任一成立都够）：① 法律前置条件不满足——无 LICENSE（三重核实），复用 skill 文本/脚本/模板无授权依据；② 内容价值为零（对本项目）——两个 skill 全文无 3.8.6 API、无具体检查数字、无 GLB/骨骼动画/微信构建做法；人工核查证实它走不完自己的“量化现状”流程，给不出本项目已有的验收体系（843 项测试、GLB 验收、阶段 5 验收）之外的任何东西；starter 模板因禁重建而用不上。重评条件（两者同时满足才重评）：① 作者补上明确的开源许可证；② skill 内容出现 3.8.6 专属、可执行的检查清单，且比现有 ChatGPT 审查 + 阶段 5 验收更具体。缺任一条件，不再复议。

---

## 第二组 AI 代码开发效率工具

### 4. Context7（upstash/context7）—— 推荐等级：D（需要实际试验才能确定）

- **① 实际用途：** 给编码 agent 提供最新、版本特定的官方文档与代码示例的 MCP 服务器。两个工具：`resolve-library-id`（把库名解析为 Context7 库 ID）与 `query-docs`（按库 ID + 主题查文档，只读）。解决的是“模型训练数据过时、凭记忆编 API”的问题——本项目已真实踩过这个坑（此前 ChatGPT 复审发现并纠正过真实的 Cocos 3.8.6 API 不兼容问题）。
- **② 与 Cocos Creator 3.8.6 的兼容情况：已验证，覆盖在。** 2026-12-07 实调 Context7 搜索 API（`context7.com/api/v2/libs/search?query=cocos creator`），返回结果包括：`/cocos/cocos-engine`（Cocos Engine，分支 v3.8.9，**versions 字段含 3.8.6**，6,391 个片段，trustScore 9.6）、`/websites/cocos_creator_manual_en`（Cocos Creator 手册，versions 含 3.8，5,785 个片段，trustScore 9.9）、`/cocos/cocos-docs`（6,060 个片段）。即 SkeletalAnimation、GLB 导入、Prefab、Tween、微信小游戏构建这几类文档，理论上都能按 3.8.6 版本查到。但“查得到”不等于“查得准”——**2026-12-07 已实际验证，版本锁定未兑现**：MCP 服务器 v4.9.6 在本机经 `npx` 走 stdio 直连全通（initialize / tools/list / tools/call，9 次真实调用），但点名 3.8.6 查 `SkeletalAnimation` 时，`/cocos/cocos-docs` 库回退到 **4.0** 文档并明示无 3.8.6 索引，`/cocos/cocos-engine` 库或无匹配、或只给 native C++ CMakeLists 片段；仅 `/websites/cocos_creator_manual_en` 手册库两次返回可用的 3.8 内容（通用 Animation 组件 + 入门教程，非 `SkeletalAnimation` 类 API 全貌）。
- **③ 是否能用于现有工程：取决于 Muse 能否接入，未验证。** Context7 的 MCP 服务器是标准 MCP 协议（本地 stdio：`npx -y @upstash/context7-mcp`，需 Node ≥ 20.18.1；或托管端点 `https://mcp.context7.com/mcp`），支持 Claude Code、Cursor、VS Code、Codex 等 30+ 客户端。**Muse 当前开发环境未找到原生 MCP 客户端配置入口**（家目录 maxdepth 3 未见 MCP 配置文件），本次是自写 Node JSON-RPC 客户端驱动的，不等于原生接入——这是决定性问题：能接上，它就是现成的 3.8.6 文档源；接不上，它对本项目等于不存在。即可用的形态是“命令行/脚本调用”，不是“agent 内置工具”。
- **④ 能节省哪些具体工作：** 若能接上，可省：① 写 Cocos API 前先查官方文档的人工往返；② 因 API 记错导致的返工与 ChatGPT 复审回合（本项目已有真实返工案例）；③ GLB 导入、SkeletalAnimation 状态机等不常用 API 的查阅时间。省的是 Muse 的开发时间，符合“优先选择能让 Muse 直接节省开发时间的工具”。
- **⑤ 安装、配置和学习成本：** 极低。MCP 服务器代码开源，本地一行命令启动；API key 可选（有 key 限速更高、可查私有仓库）。学习成本几乎为零（两个工具、只读）。
- **⑥ 免费额度及可能产生的费用：** 免费版 $0/月：公开仓库、每月 1,000 次 API 调用（含搜索与上下文调用，用完即被阻止，每日补 20 次直至月度重置）；Pro $10/席/月：每席每月 2,000 次调用，超出按 $5/1,000 次计费，私有仓库解析 $5/1M tokens；企业版定制。来源：Context7 定价页 context7.com/plans（2026-12-07 查）。按本项目用量（每天查几次 API 文档），免费 1,000 次/月足够，大概率零费用。
- **⑦ 商业授权和许可证：** MCP 服务器代码 MIT 开源；后端 API、解析与爬取引擎私有（不在开源范围内）。来源：GitHub README（upstash/context7，2026-12-07 查，v4.4.4，2026-10-19 发布）。查文档本身不产生代码授权问题。
- **⑧ 安全性及维护风险：** 隐私：官方 FAQ 写明“只有文档查询语句与库名发往服务器，不发代码、对话历史或敏感数据”。风险点：① 后端私有，服务可用性依赖 Upstash；② 免费版每月 1,000 次调用有上限，重度使用会触发 блокировка；③ 文档片段可能滞后（索引更新日期以 API 返回的 lastUpdateDate 为准，本次查到的 Cocos Engine 为 2026-11-19，Cocos 手册为 2026-11-27，尚新鲜）；④ 只读工具，不改代码，误操作风险低。
- **⑨ 实际推荐等级：D。** 判定理由：机械层面全通（MCP 服务器可跑、REST 可调、索引覆盖 3.8.6），但**核心承诺没兑现**：点名要 3.8.6 的 `SkeletalAnimation` TS API，拿到的却是 4.0 通用文档、native C++ 片段或无匹配；唯一可用的路是走手册库（manual_en）+ 人工复核。本项目此前已真实踩过“凭记忆编 API”的坑，查文档工具本身再给错版本是不可接受的。**可用形态（降级使用，不算正式采用）：** 把它当手工查文档的辅助——固定走 `/websites/cocos_creator_manual_en` 库查 3.8 手册，每次结果再以官方文档为准复核；不作为写 Cocos 代码前的权威查文档步骤。**升 B 的条件：** 任一满足即可重评——① 出现 Muse 原生 MCP 接入方式并实测打通；② 对 `/cocos/cocos-engine` 或 `/cocos/cocos-docs` 的 3.8.6 版本锁定实测兑现（返回 3.8.6 分支的 TS API 文档而非 4.0/ native 内容）。

### 5. Serena（oraios/serena）—— 推荐等级：C（不值得引入）

- **① 实际用途：** 开源 MCP 编码 agent 工具包，给 agent 提供 IDE 级语义代码检索与编辑：符号级查找（`find_symbol`、`find_referencing_symbols`）、重命名、符号级编辑（替换符号体、前后插入、安全删除），基于语言服务器（LSP）后端；另有记忆系统与 REPL 式 agent 界面（v2 新功能）。
- **② 与 Cocos Creator 3.8.6 的兼容情况：间接兼容。** Serena 不认识 Cocos 引擎，它认识的是代码语言：支持 40+ 语言，含 TypeScript/JavaScript 直接支持。GameFlow、SheepView、GameBootstrap 都是 TS 类，Serena 能做符号级检索与跨文件引用查找，技术上可行。但 Cocos 特有的东西（装饰器 @property、组件生命周期、场景序列化字段）它不理解，语义检索到的是 TS 符号层面，不是 Cocos 语义层面。
- **③ 是否能用于现有工程：能用，但收益存疑。** 能做的事：查 GameFlow 里某个方法被哪些文件调用、跨文件重命名、符号级改代码而不整文件重写。对本项目（19 个 TS、3,410 行）而言，现有 grep 搜索 + 整文件读取已经够用：文件少、类名唯一、调用链短，语义检索省下的步骤有限。Serena 自己的用户评价也集中在“大型复杂代码库”（其官网引用的 Opus 4.6、GPT 5.4 评价均以大型 Python/Java 代码库、monorepo 为背景）。**小代码库下收益有限，这是按项目规模判定的，不是工具不好。**
- **④ 能节省哪些具体工作：** 跨文件重命名与引用查找从“多次 grep + 人工核对”变成“一次符号调用”；大重构时减少漏改。但本项目当前阶段（第一关收尾、改动以小修小补为主）几乎没有大重构，重命名需求极少，省下的时间可忽略。
- **⑤ 安装、配置和学习成本：** 需装 uv（Python 包管理器），`uv tool install serena-agent`（Python 3.13），再 `serena init` 初始化；TypeScript 语言服务器需另装依赖。维护成本：LSP 后端要随语言版本更新；MCP 配置要接进 Muse 环境（接入方式未验证）。另有付费 Serena JetBrains 插件后端（更深重构能力，免费试用），本项目用不上。
- **⑥ 免费额度及可能产生的费用：** LSP 后端免费开源；JetBrains 插件后端付费（价格未查，本项目不需要）。来源：GitHub README（2026-12-07 查，约 32,001 stars，v2.1.0，2026-10-19 发布）。
- **⑦ 商业授权和许可证：** 2026-12-07 实读仓库页核实：README 徽章为 **GPL-3.0-or-later**，SolidLSP 组件为 MIT，仓库用 LICENSES/ 目录（REUSE 规范）管理多许可证；GitHub 元数据 License 字段标为 NOASSERTION。注意：此前有第三方页面称其为 MIT，**以仓库原文为准，MIT 的说法不准确**。补充说明：GPL 约束的是分发 Serena 本身，把它当开发工具用不改变游戏代码的许可证，这点不构成采用障碍；但许可证表述混乱本身是维护信号之一。
- **⑧ 安全性及维护风险：** 开源、本地运行，代码不外发，数据风险低。风险点：① 引入一个 MCP 服务 + LSP 后端是新增的运维负担；② 与 Muse 现有搜索/编辑能力重叠，收益/成本比低；③ README 明确警告“不要从 MCP 或插件市场安装 Serena，那里的安装命令过时”——须按官方 Quick Start 走 uv 安装。
- **⑨ 实际推荐等级：C。** 判定理由：工具本身是好的，但本项目 19 个文件的小代码库用不上它的核心优势，Muse 接入也未验证，引入属于“为用工具而用工具”。重评条件：代码量增长到数万行、或跨文件重构变多时，可重评为 D（先试验再定）。

---

## 第三组 自动化测试工具

### 6. Playwright（microsoft/playwright）—— 推荐等级：B（值得以后采用）

- **① 实际用途：** 微软开源浏览器自动化框架：自带 Chromium、Firefox、WebKit 三个引擎、自动等待、追踪、测试运行器、录屏截图、codegen（录制操作生成代码）、可视化 HTML 测试报告。对本项目的作用是补上现有 843 项 Node 测试覆盖不到的一层——**渲染与 UI 层**：Node 测试只能验证逻辑（物理步进、检查点、失败判定），看不见画面；Playwright 可以打开 Cocos Creator Web 构建/预览，截图、点按钮、断言画面上的 Label 文本与节点状态。
- **② 与 Cocos Creator 3.8.6 的兼容情况：兼容，有社区实证。** 社区项目 cocos-mcp 已用 Playwright 对运行中的 Cocos 预览做截图；另有社区 “Cocos Preview Automated Testing” skill（基于 browser-skill），对 localhost:7456 预览做截图式 UI 遍历、模拟真实鼠标事件点击 canvas 内按钮、断言节点树与 Label 文本、生成可视化 HTML 报告。**关键坑已核实（来自 cocos-mcp README）：** Cocos 在 canvas 上注册的是 `mousedown`/`mouseup`，合成 PointerEvent 会被忽略，须派发真实 MouseEvent，并用 `worldToScreen` 换算坐标、每次重测 `getBoundingClientRect()`。这个坑是别人踩过并写进文档的，本项目直接避开。
- **③ 是否能用于现有工程：能，分两步走。** 第一步（立即可做、无需改工程）：对 Creator Web 预览/构建做截图回归——开局画面、HUD、失败飘字、结算画面、RetryButton 显隐，与 843 项 Node 测试互补。第二步（须试验）：模拟蓄力拖动、冲刺、落地、失败、重试等操作。蓄力是“按住拖动”类输入，能否用真实鼠标事件序列稳定模拟，**未实际验证**，须先跑一个最小试验。若模拟不稳定，Playwright 仍可保留第一步的截图回归价值。
- **④ 能节省哪些具体工作：** ① 每次改 UI/飘字/HUD 后的人工开预览核对，改为自动截图对比；② 阶段 5 验收里“开局无按钮、结算后有按钮”这类检查，从用户 Windows 端人工截图改为自动断言；③ 回归范围从逻辑层扩展到渲染层，提前发现“逻辑对了、画面没出”的问题（A1 飘字事件就是典型：逻辑全过、画面上看不见）。省的是用户 Windows 端的人工验证时间，这是当前最大的瓶颈之一。
- **⑤ 安装、配置和学习成本：** `npm i -D @playwright/test` + `npx playwright install chromium`（只需 Chromium 一个引擎）；测试脚本用 TypeScript，与工程语言一致；codegen 可录制生成初版脚本。学习成本中等偏低，有官方文档与社区 skill 可抄。注意：Playwright 跑在 Node 环境，不进 Cocos 工程依赖，不污染游戏包体。
- **⑥ 免费额度及可能产生的费用：** 完全免费开源，无额度、无付费项。来源：GitHub（microsoft/playwright，2026-12-07 查）。
- **⑦ 商业授权和许可证：** Apache 2.0。来源：GitHub 仓库（2026-12-07 查）。
- **⑧ 安全性及维护风险：** 开源、本地运行，不上传代码，风险低。风险点：① 浏览器自动化有 flakiness（时序、动画帧），测试脚本要写等待与重试，不能写死 sleep；② Cocos 预览须在用户 Windows 端跑（本机无 Creator 编辑器），Playwright 脚本本身可在本机写，但执行环境在 Windows，路径与端口（localhost:7456）要按 Windows 端实际情况配；③ **明确说明：Playwright 不能代替微信开发者工具和手机真机测试。** 它测的是 Web 构建/预览，微信小游戏运行环境（微信客户端、真机性能、包体、微信 API）一概测不到，阶段 5 的 D/E 门仍须 Windows 端 + 真机完成。
- **⑨ 实际推荐等级：B。** 判定理由：免费、成熟、与现有 843 项测试互补而不重复、社区已有 Cocos 实证与已知坑文档；唯一未验证点（蓄力拖动模拟）不影响第一步的截图回归价值。采用顺序：先做最小试验（截图 + 点 RetryButton + 断言 Label），通过后再扩展到蓄力拖动模拟；试验失败则退回只做截图回归，不硬上。

### 7. WebdriverIO（webdriver.io）—— 推荐等级：C（不值得引入）

- **① 实际用途：** 开源自动化框架，同一框架覆盖 Web + 原生 iOS/Android（经 Appium），插件生态大；v9 已默认走 WebDriver BiDi 协议。
- **② 与 Cocos Creator 3.8.6 的兼容情况：** 原则上能测 Web 构建（与 Playwright 同类），但本项目没有已验证的 Cocos + WebdriverIO 实证，社区资料远少于 Playwright + Cocos 的组合。
- **③ 是否能用于现有工程：能用，但没必要。** 它的独特优势是“同一框架测 Web 又测原生 App（Appium 驱动 iOS/Android 原生应用）”。本项目目标产物是微信小游戏——跑在微信客户端内，不是原生 App，Appium 驱动原生应用的能力**不适用**。只为 Web 构建测试引入它，与 Playwright 属于功能重复。
- **④ 能节省哪些具体工作：** 相对 Playwright 无新增节省。纯 Web 测试上 Playwright 更快、开箱即用（一家来源的同 300 测试用例实测：Playwright 约 7 分钟，WebdriverIO 约 18 分钟）。
- **⑤ 安装、配置和学习成本：** 需 Node.js 与浏览器驱动配置，学习成本与 Playwright 相当；但团队要同时维护两套测试框架的心智成本是净增加。
- **⑥ 免费额度及可能产生的费用：** 完全免费开源。来源：webdriver.io 官网（2026-12-07 查）。
- **⑦ 商业授权和许可证：** MIT。来源：webdriver.io 官网与 GitHub（2026-12-07 查）。
- **⑧ 安全性及维护风险：** 开源、本地运行，风险低。主要风险是重复引入：两套框架、两套配置、两套 flakiness 要修，收益为零。
- **⑨ 实际推荐等级：C。** 判定理由：与 Playwright 功能重复，原生移动端优势对微信小游戏不适用。**不要为了功能重复而同时引入两个测试框架**——测试框架只留 Playwright 一个。

---

## 第四组 AI 美术和 3D 资源生产

> **本组统一边界：不要重新生成已经完成的蓬松羊 V2.0。** V2.0（5,872 面、5 材质、9 骨骼、6 动画、GLB 约 0.41MB）已完成并等 ChatGPT 审核，是第一只正式角色。本组三项工具只评估后续道具/石头/树木/场景装饰物的生产，不碰角色。

### 8. Meshy（meshy.ai）—— 推荐等级：B（值得以后采用）

- **① 实际用途：** 文生/图生 3D 托管服务：输入文字或图片，生成带纹理的 3D 模型；另有贴图生成、自动绑定（humanoid）、500+ 动画库（Pro）。适合快速生产游戏道具、石头、树木、场景装饰物这类“量大、单个要求不高”的资产。
- **② 与 Cocos Creator 3.8.6 的兼容情况：兼容。** 导出 GLB、FBX、OBJ、USDZ、STL、BLEND、3MF、DXF 共 8 种格式，GLB 可直接进 Cocos；有 Blender、Unity、Unreal、Godot 插件，可走 Blender 中转做减面与材质整理。**拓扑与面数注意：** Smart Topology 模型最高 30,000 三角面，对本项目偏高（整只羊才 5,872 面），道具导出后须在 Blender 里减面再进 Cocos；**面数与材质质量须以实际生成结果为准，未验证。**
- **③ 是否能用于现有工程：能，用于后续关卡。** 第一关是灰盒验证阶段，不需要装饰道具；第 2–10 关需要石头、树木、装饰物时可用。角色、动画、核心玩法不依赖它。
- **④ 能节省哪些具体工作：** 单个道具从“Blender 程序化建模半天”变成“一段提示词 + 减面整理”，第 2–10 关的场景装饰量上来后节省明显。当前第一关用不上，价值在后面。
- **⑤ 安装、配置和学习成本：** 网页服务，无需安装；Blender 插件可选装。学习成本低（写提示词 + 选模型）。
- **⑥ 免费额度及可能产生的费用：** 免费计划：每月 100 credits（约 3 个完整带纹理模型：mesh 20 credits + texture 10 credits），每月最多下载 10 个（仅限无纹理 Meshy 6 Lite 模型）。付费：Pro $20/月（1,000 credits、约 100 资产、无限下载、私有许可证）；Premium $40/月、Studio $70/月、Ultra $100/月。来源：Meshy 定价页 meshy.ai/pricing 与 FAQ（2026-12-07 查）。
- **⑦ 商业授权和许可证：免费计划产物许可证为 CC BY 4.0，商业可用，须署名 “Model created with Meshy – CC BY 4.0 License”。** Pro 及以上为私有许可证，无须署名。来源：Meshy 定价页 FAQ（2026-12-07 查）。这是 Meshy 与 Tripo 的关键区别：Meshy 免费额度即可商用（加署名），Tripo 免费不可商用。
- **⑧ 安全性及维护风险：** 托管服务，提示词与图片要上传到 Meshy 服务器；免费计划生成的模型默认公开（他人可见），不要把未公开的角色设计图传上去。风险点：① 免费额度每月重置、不累计，3 个模型/月要省着用；② 生成质量不稳定，同一提示词多次结果差异大，要预留筛选时间；③ 30,000 面上限意味着导出后必须减面，多一道工序；④ 服务商调价与免费政策变化不受我方控制。
- **⑨ 实际推荐等级：B。** 判定理由：免费额度可商用（加署名）是三家里最划算的；GLB 导出 + Blender 插件与现有管线合得上；第一关暂不需要，等第 2 关起道具需求出现时再用。采用时先拿免费额度做 1–2 个石头/树木试效果，质量达标再考虑是否付费 Pro；不要为它提前付费。

### 9. Tripo（tripo3d.ai，VAST）—— 推荐等级：C（不值得引入）

- **① 实际用途：** 文生/图生/草图生 3D 托管服务；带自动绑定（角色与生物）、Smart Mesh。定位与 Meshy 同类，都是快速生产 3D 资产。
- **② 与 Cocos Creator 3.8.6 的兼容情况：兼容。** 导出 GLB、FBX、OBJ、USD、STL、3MF，GLB 可直接进 Cocos。拓扑、材质、面数、动画质量以官方页面为准，**未实际生成验证**。
- **③ 是否能用于现有工程：能，但没必要。** 与 Meshy 同一用途，功能重叠。道具生产只留一个服务即可，二选一。
- **④ 能节省哪些具体工作：** 与 Meshy 相同（单个道具快速生成），无新增节省。
- **⑤ 安装、配置和学习成本：** 网页服务，无需安装；有 Blender 插件。学习成本低。
- **⑥ 免费额度及可能产生的费用：** 免费计划：每月 200 credits（约 13 个模型），导出限 15 次且仅限 H2.5 旧模型。付费：Pro $20/月（3,000 credits、约 200 模型、10 并行任务、Smart Mesh）；Max $90/月、Team $55/席/月。来源：Tripo 定价页 tripo3d.ai/pricing（2026-12-07 查）。免费额度数量上比 Meshy 大方（13 个 vs 3 个），但见第⑦条。
- **⑦ 商业授权和许可证：免费计划模型公开、不可商用。** Pro 及以上私有模型、商业可用。来源：Tripo 官方定价页（2026-12-07 查，2026-11-06 读取版本）。注意：个别第三方页面称免费模型为 CC BY 4.0，**以官方定价页“公开、不可商用”为准**。这是与 Meshy 的决定性区别：Tripo 免费额度多，但不能用在要上线的商业游戏里；要商用就得付 $20/月 Pro，与 Meshy Pro 同价。
- **⑧ 安全性及维护风险：** 托管服务，提示词与图片上传至服务器；免费模型公开。风险点：① API 下载链接 5 分钟过期，下载要及时；② 免费不可商用，误用有侵权风险；③ 与 Meshy 功能重复。
- **⑨ 实际推荐等级：C。** 判定理由：同类服务二选一，Meshy 免费即可商用（加署名）胜出；Tripo 免费不可商用，付费又与 Meshy Pro 同价，没有胜出的理由。重评条件：若 Meshy 在某类道具（例如特定风格的树木/石头）上质量持续不达标，可拿 Tripo 免费额度做对比测试，但那时再议。

### 10. Rodin（hyper3d.ai，Deemos）—— 推荐等级：C（不值得引入）

- **① 实际用途：** 文生/图生 3D 托管服务，旗舰模型 Gen-2.5（Gen-2 为 10B 参数模型，2025-11-06 发布）；带 PBR 材质、部件分割、自动绑定。三家里模型参数规模最大，定位偏高质量单体资产。
- **② 与 Cocos Creator 3.8.6 的兼容情况：兼容。** 导出 GLB、FBX、OBJ、glTF、USDZ、STL，GLB 可直接进 Cocos；有 Blender、Unity、Unreal、Godot、Maya、3ds Max、ComfyUI 插件。拓扑、材质、面数、动画质量以官方页面为准，**未实际生成验证**。
- **③ 是否能用于现有工程：能，但没必要。** 与 Meshy/Tripo 同一用途，三选一。Rodin 的差异化是 Gen-2.5 的单体质量，但本项目道具需求是“量大、单个要求不高”，高质量单体不是当前瓶颈。
- **④ 能节省哪些具体工作：** 与 Meshy 相同，无新增节省；单体质量可能更高，但要以实际生成对比为准。
- **⑤ 安装、配置和学习成本：** 网页服务，无需安装；有 Blender 插件。学习成本低。
- **⑥ 免费额度及可能产生的费用：** 免费计划：“先生成预览、确认才扣费”（直接购买 credits 为 $1.50/个；确认一个 Gen-2.5 结果实测约 0.5 credits），10 个私有资产。付费：Creator $30/月（约 60 模型；按年付 $24/月；无限导出与 any use 权利）；Business $120/月（约 416 模型，API 访问；按年付 $96/月）。来源：Rodin 定价页 hyper3d.ai/pricing（2026-12-07 查）。注意：不同来源的 Creator 档价格有出入（有 $15/月的旧档说法），**以本次读取的定价页 $30/月为准**。
- **⑦ 商业授权和许可证：免费计划不含 unlimited export 与 any use 权利，免费模型是否可商用不明确（存疑，未验证）。** Creator 及以上含 any use 权利。来源：Rodin 定价页（2026-12-07 查）。免费商用不明确是采用障碍：不能把授权状态不明的资产放进要上线的游戏。
- **⑧ 安全性及维护风险：** 托管服务，提示词与图片上传至服务器。风险点：① 免费商用授权不明；② Creator $30/月比 Meshy Pro $20/月贵 50%，性价比低；③ 与 Meshy/Tripo 功能重复；④ 定价档位在不同来源中有出入，付费前须以定价页实时价格为准。
- **⑨ 实际推荐等级：C。** 判定理由：同类服务三选一，Meshy 已胜出；Rodin 更贵、免费商用不明，没有胜出的理由。重评条件：若 Meshy 在某类高要求单体资产上质量持续不达标，可用 Rodin 免费预览做一次对比生成（先确认授权再用），但那时再议。

---

## 第五组 现有引擎和工作流优化

### 11. Blender 与 GLB 动画导出（流程规范）—— 推荐等级：A（可以立即采用）

- **① 实际用途：** 把“Blender 里多个独立动画片段 → 一个 GLB → Cocos Creator 3.8.6 里逐个播放”的导出流程固定下来，让每次 Blender 到 Cocos 的资源交付都稳定可复现，不再靠运气。
- **② 与 Cocos Creator 3.8.6 的兼容情况：兼容，流程以 Blender 4.2 官方手册 glTF 2.0 导出章节为准。** 正确做法：以 NLA Editor 为核心——每个 Action（idle、charge、sprint、landing、respawn_sheepish、intro）用 Push Down/Stash 压成 NLA strip，每条 strip 单独命名（即导出后的动画名），每条 strip 各占独立 track、不重叠；给所有要保留的 Action 开 Fake User（否则会被清理）；导出用 glTF 2.0，Animation Mode（动画模式）下拉默认 **Actions**（导出 active action 与 NLA track 上的 action，各自成为独立动画；Action 须为 active 或已 stash 到 NLA track，否则不导出；两个对象上同名 track 会合并为同一个 glTF 动画）；也可选用 **NLA Tracks**（每条 track 独立导出为一个动画）、**Scene**（烘焙整个场景为单个动画）等模式（本地 Blender 4.2.0 实查，`export_animation_mode` 共 5 个枚举值：ACTIONS / ACTIVE_ACTIONS / BROADCAST / NLA_TRACKS / SCENE）。**Blender 4.2.0 专属注意事项（v2 新增，4.4+ 已变化，本规范以 4.2.0 为准）：** ① 4.2.0 没有 Action Slots（4.4 引入，单个 Action 可承载多个数据块的动画），本规范的 NLA 组织方式是 4.2.0 的非槽位行为，升级到 4.4+ 后须按 4.4 发行说明重新复核；② 4.2.0 不会“总是烘焙场景动画”（4.4 新增行为，默认总是烘焙），4.2.0 下 Bake Animation（`export_bake_animation`，默认关）须手动勾选才对约束/驱动动画强制逐对象导出，不勾选可能丢驱动动画；③ 4.2.0 没有插值回退（interpolation fallback）选项（4.4 新增），本地实查无此选项；④ 本地 4.2.0 实查的关键默认值：`export_animations`=True、`export_nla_strips`=True（即手册所说的 Group by NLA Track 默认开）、`export_force_sampling`=True、`export_optimize_animation_size`=True、`export_skins`=True、`export_current_frame`=False（关时以第 0 帧为静置姿态）、`export_frame_range`=False。本项目 V2.0 的 6 个动画已按此流程导出并通过 Blender 干净场景重导入验证（29 网格/5,872 面/5 材质/9 骨骼/6 动画与 .blend 逐项一致）。
- **③ 是否能用于现有工程：能，立即能用。** 这是流程改进，不改工程、不装工具、不产生依赖；下一次改模型或做新角色直接按此流程走。
- **④ 能节省哪些具体工作：** 省的是返工。以下两个是本项目 V2.0 制作中真实踩过的坑（已验证、非理论），规范直接堵住它们：**① join 共享网格陷阱：** `bpy.ops.object.join()` 会把几何追加进 active 对象的共享 mesh 数据块；卷毛共享网格时，第一次 join 后第二次 join 的卷毛每只贡献整份大几何，CurlsHead 一度冲到 42,600 面。修复：join 前给每个卷毛做独立拷贝（`o.data = o.data.copy()`）。**② NLA 污染包围盒：** 6 个动作全挂 NLA 后，evaluated 包围盒会在第 1 帧叠加所有动作，量出的尺寸是错的。修复：量包围盒前关 NLA、清动作、复位姿态。把这两条写进固定流程，后续每个模型都不再重踩。
- **⑤ 安装、配置和学习成本：** 零安装、零费用；成本是一次把流程写成检查清单（本报告即清单来源），后续每次导出照单勾选。
- **⑥ 免费额度及可能产生的费用：** 零。Blender 开源免费，流程是知识。
- **⑦ 商业授权和许可证：** Blender GPL，流程本身无授权问题；导出的 GLB 是用户自己的资产。
- **⑧ 安全性及维护风险：** 风险低。唯一注意点：流程须随 Blender 版本更新复核（当前为 Blender 4.2.0 实测环境）；**升级到 4.4+ 后导出行为会变（Action Slots、总是烘焙场景动画、插值回退选项），不得直接沿用本规范，须按 4.4 发行说明重新复核**；Cocos 端导入结果仍须 Windows 端实测（GLB 验收报告已列为未测量项，流程规范替代不了导入实测）。
- **⑨ 实际推荐等级：A。** 判定理由：零成本、零依赖、堵住两个已验证的真实坑、立即能用。这是 12 项里确定性最高的采用项。

### 12. Cocos Creator 自带性能工具—— 推荐等级：A（可以立即采用）

- **① 实际用途：** 不装任何第三方工具，用 Creator 自带能力回答三类问题：① 画面性能（Draw Call、三角面数、FPS）；② 内存（纹理内存、总内存）；③ 包体与加载（构建统计、Asset Bundle、微信小游戏主包大小）。
- **② 与 Cocos Creator 3.8.6 的兼容情况：原生兼容，但 v1 的工具清单有三处错误，v2 已按 3.8.6 官方文档与引擎源码逐项修正。** 先写清三处删除与替换：① `cc.sys.getMemoryInfo()` **在 Creator 3.8.6 中不存在**——2026-12-07 对 cocos-engine 3.8.6 源码整树核查，TypeScript/JavaScript 源码中 `getMemoryInfo` 出现 0 次；`cocos/core/platform/sys.ts`（405 行）的方法表为 hasFeature、getNetworkType、getBatteryLevel、garbageCollect、isObjectValid、dump、openURL、now、restartVM、getSafeAreaRect，无任何内存相关方法。**已从报告中删除，未用任何未经核实的 API 代替。** ② `cc.macro.SHOW_FPS` **在 3.8.6 源码中也不存在**（整树 grep 0 次），v1 的“`cc.macro.SHOW_FPS = true` 显示 FPS”是错误写法，已改为经源码核实的 `profiler.showStats()`（见途径 A）。③ “构建发布面板带渲染统计（Draw Call）”无法从官方文档核实，**已删除**；包体改为按官方手册核实的方式检查（见指标表“包体大小”）。

  **四种性能查看途径（不得混淆）：**
  - **途径 A——编辑器浏览器预览 + 旧版 Profiler（Web 预览，开发期参考）：** 预览页工具栏有 **Show FPS** 开关（官方手册《Project Preview & Debugging》：可选择是否在左下角显示帧率与 Draw Call 等调试信息）；或代码调用 `profiler.showStats()`（`cocos/profiler/profiler.ts` 公开方法，`profiler` 单例见该文件第 478 行；初始状态由 `settings` 的 `showFPS` 开关控制；`debug.setDisplayStats()` 自 v3.6 起已废弃，内部转调 `showStats()`）。显示项（源码实测，`_profileInfo`）：Framerate (FPS)、Draw call、Frame time (ms)、Instance Count、Triangle、Game Logic (ms)、Physics (ms)、Renderer (ms)、Present (ms)、GFX Texture Mem (M)、GFX Buffer Mem (M)。运行环境：编辑器浏览器预览（桌面 Chrome）。**数据不是真机数据，只能参考。** v1 写的“预览中按 Ctrl/Cmd + F1 调出”在 3.8.6 源码与官方手册中均未找到依据，已删除，改按上述两种经核实的方式写。
  - **途径 B——原生平台 Native Performance Profiler（仅原生平台，微信小游戏不可用）：** 官方手册《Native Performance Profiler》首句即写“currently only available on native platforms”。开启条件：编辑器主菜单 Project → Project Settings → Feature cropping，勾选 Debug Renderer（默认关闭）；再把 `native/cocos/base/Config.h` 中 `CC_USE_PROFILER` 改为 1，用完改回 0。默认统计四类：CoreStats（帧率、每帧渲染时间、GFX 后端、多线程、遮挡查询、阴影贴图、屏幕分辨率）、ObjectStats（渲染调用数、实例化数、三角面数、2D 渲染批次、已渲染模型数、相机数）、MemoryStats（DebugRenderer 顶点缓冲、原生字体内存、纹理显存、Buffer 显存、GeometryRenderer 顶点缓冲）、PerformanceStats（逻辑线程调用栈逐段耗时）。**本项目目标平台是微信小游戏，此工具不可用；v1 把它与预览 Profiler 混写在一起是错误的，v2 已分开。**
  - **途径 C——微信开发者工具 Performance / Memory 面板（Chrome DevTools 内置，模拟器环境）：** 开发者工具内打开 Performance 面板，勾选 Screenshots 与 Memory 后录制，可看 FPS、CPU、NET、HEAP 概览与 JS Heap 曲线、Main 火焰图；Memory 面板做 Heap snapshot，看当前时刻的 JS 对象与 DOM 节点内存（微信开放社区文章）。运行环境是开发者工具模拟器（桌面浏览器渲染引擎），**与真机渲染管线不同，数据只能参考，不能代替真机结论**。注意口径：这里的内存是 JS Heap 与浏览器 GPU Memory，不是引擎的 GFX 纹理显存，不可直接等同。
  - **途径 D——真机测试（唯一可信的微信小游戏性能结论来源）：** 微信 Android 7.0.7+ 为小游戏开发版/体验版提供**性能监控面板**（胶囊按钮 → 开发调试 → 打开性能监控面板），实时监控 summary.native-heap（native 内存）、summary.system（系统内存）、summary.total-pss（总内存）、summary.graphics（显存）、summary.java-heap 等指标；另有 Heap Snapshot 与 V8-CPU-Profile（微信开放社区文章）。iOS 真机性能数据的获取方式本次未核实（见 §六第 15 项）。低端机帧率与内存以真机实测为准。

  **每个性能指标在微信小游戏环境下的查看方式（工具 / 运行环境 / 操作方法）：**

  | 指标 | 查看工具与操作 | 运行环境 | 微信小游戏可用性 |
  |---|---|---|---|
  | Draw Call | 途径 A 旧版 Profiler（`draws` 项），或代码读 `profiler.stats`；途径 B 仅原生，不可用；微信开发者工具内无直接的 Draw Call 读数 | 编辑器浏览器预览 | 预览可用；真机无官方直接读数，须用 `profiler.stats` 代码读取后上报/打印（**未实测**，见 §六第 13 项） |
  | 三角面数 | 途径 A 旧版 Profiler（`tricount` 项）；途径 B 仅原生，不可用 | 编辑器浏览器预览 | 同上 |
  | FPS | 途径 A Show FPS 开关 / `profiler.stats` 的 `fps`；途径 C 微信开发者工具 Performance 概览 FPS（模拟器）；途径 D Android 真机性能监控面板 / 真机调试 | 预览、模拟器、真机 | 三处都可用；验收以真机为准 |
  | 纹理内存 | 途径 A 旧版 Profiler（`textureMemory`，GFX Texture Mem）；途径 B 仅原生，不可用；途径 C 看 GPU Memory 曲线（浏览器口径，与引擎 GFX 纹理显存口径不同，不可等同） | 编辑器浏览器预览、模拟器 | 预览可用；模拟器口径不同，只作参考 |
  | 总内存 | 引擎层面无“总内存”一站式读数（`getMemoryInfo` 不存在，见上）；途径 C 看 JS Heap；途径 D Android 真机 summary.total-pss | 模拟器、真机 | **编辑器预览给不出总内存**；以真机 total-pss 为准 |
  | 脚本执行时间 | 途径 A 旧版 Profiler（`logic` Game Logic ms、`physics`、`render`、`present`）；途径 B 仅原生，不可用；途径 C 微信开发者工具 Performance 的 Main 火焰图（主线程调用栈耗时）；途径 D Android 真机 V8-CPU-Profile | 预览、模拟器、真机 | 三处都可用；真机 V8-CPU-Profile 最准 |
  | 包体大小 | Creator 构建发布面板（项目 → 构建，选微信小游戏平台）产出 build 目录；主包 ≤ 4MB、分包总和 ≤ 30MB（Cocos 3.8 官方手册《小游戏分包》）；Asset Bundle 配置自动写入发布包 game.json；构建后检查 build/wechatgame-*/ 目录大小与 game.json 分包配置；另可在项目设置 → 功能裁剪中取消勾选未用模块以减包体；项目目标 ≤ 3.2MB | 编辑器构建 + 微信开发者工具上传前检查 | 可用；主包超 4MB 无法上传（平台限制） |
- **③ 是否能用于现有工程：能，立即能用。** 零安装、零依赖；且这些工具直接对应当前卡住的验收项：蓬松羊 GLB 验收报告（等级 B）里“未测量”的 21 项中，Creator 导入后的 MeshRenderer 数、实际 Draw Call、合批情况、内存、手机帧率，全部要靠这套工具在 Windows 端实测；GLB 验收附录 A 的 Windows 实测脚本就是按这套工具写的。**注意：GLB 验收报告附录 A 的实测脚本沿用了 v1 的工具清单，其中 `cc.sys.getMemoryInfo()` 一项同样不成立，须在该报告修订时同步修正；本次只改本报告，不动验收报告。**
- **④ 能节省哪些具体工作：** ① 不用为“看 Draw Call、看内存”另找第三方工具；② 把“GLB 能不能用”的争论变成可测量的数字（Draw Call 几个、内存多少、帧率多少），验收有据可依；③ 包体超限时可裁剪模块、有据可查。省的是“找工具、学工具、验证工具”的全部时间。
- **⑤ 安装、配置和学习成本：** 零安装；学习成本是一次读官方文档（Profiler 与构建面板），半小时量级。
- **⑥ 免费额度及可能产生的费用：** 零。Creator 与微信开发者工具均免费使用本功能。
- **⑦ 商业授权和许可证：** Cocos Creator 引擎 MIT 协议（开源部分）；微信开发者工具按微信官方条款使用。无新增授权问题。
- **⑧ 安全性及维护风险：** 风险低。注意点：① **原生平台 Native Performance Profiler 与微信小游戏无关**，不得把它的统计项写成微信小游戏可直接查看的功能（v1 的混淆已在 ② 中纠正）；② 旧版 Profiler 与 Show FPS 的数据只在预览运行时有效，Node 测试给不出这些数字，不要把两者混为一谈；③ 微信开发者工具模拟器的数据与真机数据口径不同（渲染引擎不同、内存统计口径不同），模拟器结论不能代替真机结论；④ 低端机帧率与内存须真机实测，编辑器预览数据只能参考；⑤ Draw Call 与三角面数在微信小游戏真机上无官方直接读数，`profiler.stats` 代码读取方案尚未实测（见 §六第 13 项），实测前不得写成已验证的流程。
- **⑨ 实际推荐等级：A。** 判定理由：已在手、零成本、直接对应当前未闭合的 GLB 验收与阶段 5 验收，是“不用就亏”的项。下一步不是“采用”，而是“在 Windows 端按 GLB 验收附录 A 的脚本实际跑一次，把未测量项变成实测数字”。

---

## 三、推荐等级总表

| # | 工具 | 等级 | 一句话判定 |
|---|------|------|-----------|
| 1 | OhMyGame | **D** | Cocos 插件真实存在已证实（官方预装清单 + SHA 校验），但无 Linux 版、本机跑不了，功能深度未证实；须用户 Windows 端实测 `play-in-cocos` 后再定 |
| 2 | OpenGame | **C** | 无 Cocos 支持（README 原文核实）；用它等于迁移引擎，与“不推倒重建”冲突 |
| 3 | Omni Game Studio for Codex | **C** | 放弃：无许可证（三重核实）+ skill 全文无 3.8.6 API 内容；人工核查给不出已有验收体系之外的东西 |
| 4 | Context7 | **D** | MCP 直连全通，但点名 3.8.6 的查询回退到 4.0 文档或只给 native 片段；仅手册库可用且须人工复核 |
| 5 | Serena | **C** | 工具好，但 19 个文件的小代码库用不上语义检索；Muse 接入未验证 |
| 6 | Playwright | **B** | 免费成熟，补渲染/UI 测试层，与 843 项 Node 测试互补；社区已有 Cocos 实证与已知坑文档 |
| 7 | WebdriverIO | **C** | 与 Playwright 功能重复；原生移动端优势对微信小游戏不适用 |
| 8 | Meshy | **B** | 免费额度可商用（CC BY 4.0 加署名），三家里最划算；等第 2 关起道具需求出现时用 |
| 9 | Tripo | **C** | 免费不可商用；付费与 Meshy Pro 同价，无胜出理由 |
| 10 | Rodin | **C** | 更贵（$30/月）、免费商用不明；同类三选一已被 Meshy 胜出 |
| 11 | Blender GLB 动画导出规范 | **A** | 零成本，堵住两个已验证的真实坑，立即能用 |
| 12 | Cocos Creator 自带性能工具 | **A** | 已在手、零成本，直接对应未闭合的 GLB 验收与阶段 5 验收 |

**分类统计：A 2 项（11、12）；B 2 项（6、8）；C 6 项（2、3、5、7、9、10）；D 2 项（1、4）。**

- **A 可以立即采用：** Blender GLB 动画导出规范、Cocos Creator 自带性能工具
- **B 值得以后采用：** Playwright、Meshy
- **C 不值得引入：** OpenGame、Omni Game Studio for Codex、Serena、WebdriverIO、Tripo、Rodin
- **D 需要实际试验才能确定：** OhMyGame、Context7

## 四、最值得采用的前 3 名

### 第 1 名：Cocos Creator 自带性能工具（A）
零成本、已在手，不用就亏。它直接回答当前卡住的问题：蓬松羊 GLB 验收报告里 21 项“未测量”（MeshRenderer 数、实际 Draw Call、合批、内存、手机帧率）全靠它在 Windows 端实测；阶段 5 验收与微信构建包体（目标 ≤3.2MB）也靠它。下一步不是“采用”，而是按 GLB 验收附录 A 的脚本在 Windows 端实际跑一次，把未测量变成实测数字。

### 第 2 名：Blender GLB 动画导出规范（A）
零成本、零依赖、立即能用。堵住 V2.0 制作中真实踩过的两个坑（join 共享网格导致 42,600 面、NLA 叠加导致包围盒量错），后续每个模型、每次导出都按同一张检查清单走，不再重踩。这是 12 项里确定性最高的采用项。

### 第 3 名：Playwright（B）
唯一能补上渲染/UI 测试层的工具：843 项 Node 测试看不见画面，Playwright 能对 Cocos Web 预览截图、点按钮、断言 Label 文本与节点状态，把“逻辑对了、画面没出”的问题（A1 飘字事件就是典型）提前抓住。免费、Apache 2.0、社区已有 Cocos 实证与已知坑文档（真实鼠标事件 + worldToScreen 换算）。采用顺序：先跑最小试验（截图 + 点 RetryButton + 断言 Label），通过后再扩展到蓄力拖动模拟。**明确说明：Playwright 不能代替微信开发者工具和手机真机测试**，阶段 5 的 D/E 门仍须 Windows 端 + 真机完成。

## 五、本轮不做的事（重申边界）

- 未安装任何新工具，未增加工程依赖，未修改正式工程任何文件。
- 未把任何 D 级工具的“试验”付诸执行；D 级的三项试验方案已写在各节内，是否执行由用户决定，执行前仍须按流程审批。
- 未重新生成蓬松羊 V2.0；Meshy/Tripo/Rodin 只评估后续道具生产。
- 未因工具调查改变任何已批准的保护范围（物理参数、检查点、GameFlow、相机、输入逻辑、UUID/Meta）。

## 六、未能核实项清单（须后续试验或实测才能闭合）

1. **OhMyGame Cocos 插件的功能深度与 Windows 端表现**——插件存在已证实（官方预装清单含 cocos-creator 0.1.1，实物 SHA-256 与清单一致，目标 Creator 3.8 LTS）；功能深度（能否打开现有 v2 工程读代码、能否改 TS 代码）与 Windows 端 `play-in-cocos` 表现仍未验证，须用户 Windows 端装 beta.5.14 实测；插件 CDN 分发不一致的原因（wechat-minigame 清单 SHA 与 GitHub 产物不符）未查明。
2. **Omni Game Studio 的许可证**——已闭合（三重核实均为“无”：GitHub API `license: None`、全树 768 条路径无 LICENSE 文件、README 全文无许可证声明）；复用前须向作者确认授权。放弃结论下不再推进；若将来重评，确认许可证是第一步。
3. **Omni Game Studio 的 `cocos-engineering` 与 `wechat-minigame-operations` 两个 skill 的具体内容深度**——已闭合（全文读过，52/44 行）：grep “3.8 / SkeletalAnimation / GLB / crossFade” 0 处，无 3.8.6 API 细节、无具体检查数字，验收指标为占位符；人工核查证实给不出已有验收体系之外的东西。
4. **Omni Game Studio 的 Muse 适配器能否在 Muse 环境里工作**——适配器只是文件复制清单（`adapters/muse/adapter.json` 18 行），README 自认没有任何目标经过行为验证；放弃结论下不测。
5. **Context7 能否接入 Muse 当前开发环境**——Muse 原生 MCP 客户端接入仍未验证（本环境无配置入口；B 线是自写 Node JSON-RPC 客户端驱动 MCP 服务器，不等于原生接入）；REST 搜索 API 已证实直连可用。
6. **Context7 返回的 Cocos 文档片段与具体问题的匹配质量**——已实际验证（2026-12-07，9 次真实调用）：点名 3.8.6 查 `SkeletalAnimation` 时版本锁定未兑现（`cocos-docs` 回退到 4.0 文档并明示，`cocos-engine` 或无匹配或只给 native C++ 片段）；仅 `/websites/cocos_creator_manual_en` 手册库两次返回可用的 3.8 内容，须人工复核；其他主题（GLB 导入、Prefab、Tween、微信构建）的匹配质量未测。
7. **Serena 能否接入 Muse 当前开发环境**——未验证（但本项目暂不引入，优先级低）。
8. **Playwright 能否稳定模拟本项目的蓄力拖动操作**——Cocos 的 mousedown/mouseup 真实事件坑已知，但蓄力拖动序列未实际跑过；须最小试验闭合。
9. **Meshy/Tripo/Rodin 的实际生成质量（拓扑、材质、面数、动画）**——均以官方页面为准，未实际生成过本项目道具；须各做 1 个道具实测才能定。
10. **Rodin 免费模型是否可商用**——定价页未明确写清，存疑；付费前须以定价页实时说明为准。
11. **Cocos Creator 自带性能工具在 3.8.6 编辑器内的具体菜单位置与行为**——官方手册的操作步骤已在 v2 按官方文档核实并写入 §12（Native Profiler 开启条件、预览 Show FPS 开关、微信开发者工具面板），但**未在真实编辑器内操作验证**（本机无 Linux 版编辑器），须用户 Windows 端确认。
12. **OhMyGame、OpenGame、Omni Game Studio 三者的长期维护与版本更新**——三者均创建于 2026 年 8–11 月，历史短，维护持续性未经时间检验。
13. **旧版 Profiler（`profiler.showStats()` / `profiler.stats`）在微信小游戏运行时的实际表现**——引擎源码中无平台限制，但未在微信开发者工具或真机上实测；Draw Call / 三角面数在真机上的代码读取与上报方式待验证。
14. **微信开发者工具 Performance/Memory 面板在微信小游戏项目上的具体操作细节**（录制设置、结果判读）——大类功能已按微信开放社区文章核实，但未在真实项目上操作验证。
15. **iOS 真机性能数据的获取方式**——Android 真机性能监控面板已核实；iOS 侧未核实。

## 七、主要来源（查询日期均为 2026-12-07）

- OhMyGame：GitHub 仓库 WhiteTowerAI/ohmygame（README 全文实读 + 站内检索 "Cocos" 0 处；Apache-2.0；5,600 stars；beta.5.14，v0.0.0-beta.5.14，2026-12-04）；官方预装清单 `config/preinstalled-plugins.json`（17 个插件，含 cocos-creator 0.1.1），插件实物 zip SHA-256 与清单一致（见《三个开发工具实际验证报告》）
- OpenGame：GitHub 仓库 nexu-io/opengame（README 全文实读 + 站内检索 "Cocos" 仅 L802 致谢表 1 处；Apache-2.0；5,783 stars；创建于 2026-11-25）
- Omni Game Studio for Codex：GitHub 仓库 NextAgentX/omni-game-studio（原 omni-game-studio-codex，2026-12-07 已改名；7 stars；创建于 2026-11-08；GitHub API `license: None`，全树 768 条路径无 LICENSE 文件；两个 skill 原文全文已读，grep “3.8 / SkeletalAnimation / GLB / crossFade” 0 处）
- Context7：GitHub 仓库 upstash/context7（MCP 服务器 MIT；v4.4.4，2026-10-19）；Context7 搜索 API 实调（`context7.com/api/v2/libs/search?query=cocos creator`，返回含 3.8.6 的 `/cocos/cocos-engine` 等 5 条结果）；MCP 服务器 v4.9.6 stdio 实测（2026-12-07，9 次真实调用：版本锁定未兑现，见《三个开发工具实际验证报告》）；定价页 context7.com/plans（免费 1,000 次调用/月；Pro $10/席/月）
- 三个开发工具实际验证（2026-12-07）：《三个开发工具实际验证报告-2026-12-07.md》（OhMyGame 插件实物 SHA 校验、Context7 MCP 9 次真实调用、Omni skill 原文全文核查与人工核查）
- Serena：GitHub 仓库 oraios/serena（README 全文实读；约 32,001 stars；v2.1.0，2026-10-19；README 徽章 GPL-3.0-or-later，LICENSES/ 目录，SolidLSP MIT）
- Playwright：GitHub 仓库 microsoft/playwright（Apache 2.0）；cocos-mcp README（真实 MouseEvent 坑）；社区 “Cocos Preview Automated Testing” skill（localhost:7456 预览截图式 UI 遍历）
- WebdriverIO：webdriver.io 官网（MIT；v9 默认 WebDriver BiDi）；Playwright vs WebdriverIO 速度对比（同 300 用例约 7 分钟 vs 约 18 分钟，一家来源数据）
- Meshy：定价页 meshy.ai/pricing 与 FAQ（免费 100 credits/月；CC BY 4.0 商业可用须署名；Pro $20/月）
- Tripo：定价页 tripo3d.ai/pricing（免费 200 credits/月、公开、不可商用；Pro $20/月）
- Rodin：定价页 hyper3d.ai/pricing（免费预览确认才扣费；Creator $30/月；Business $120/月；免费计划不含 unlimited export 与 any use 权利）
- Blender GLB 动画导出：Blender 4.2 官方手册 glTF 2.0 导出章节（NLA Track 分组、Fake User、Group by NLA Track、Animation Mode）；本地 Blender 4.2.0 headless bpy 实查 `export_scene.gltf` 动画相关选项与默认值（`export_animation_mode` 5 个枚举值、`export_nla_strips` 默认 True、`export_bake_animation` 默认 False 等）；Blender 4.4 发行说明（Action Slots、总是烘焙场景动画、插值回退选项）；本项目 V2.0 制作实测教训两条（join 共享网格、CurlsHead 42,600 面；NLA 叠加污染包围盒）
- Cocos Creator 自带性能工具：Cocos Creator 3.8 官方手册《Native Performance Profiler》（仅原生平台、开启条件、默认统计四类）、《Project Preview & Debugging》（浏览器预览 Show FPS 开关）、《小游戏分包》（主包 ≤ 4MB、分包总和 ≤ 30MB）；cocos-engine 3.8.6 源码整树核查（tag `3.8.6`：`getMemoryInfo` 与 `SHOW_FPS` 全树 0 处；`cocos/core/platform/sys.ts` 方法表；`cocos/profiler/profiler.ts` 旧版 Profiler 显示项与 `showStats()` / `stats` 接口；`cocos/core/platform/debug.ts` 的 `setDisplayStats()` 自 v3.6 起废弃）；微信开放社区文章（微信开发者工具 Performance 与 Memory、Android 真机性能监控面板）；本项目 GLB 验收报告附录 A（Windows 实测脚本——注：其中 `getMemoryInfo` 一项待同步修正）

---

*报告版本 v3，2026-12-07（按 B 线实际验证结论修订；v2 按 ChatGPT 第一次审核意见修订）。价格、免费额度、许可证均以官方来源为准并注明查询日期；未经实际验证的功能已在文中标注“未验证”，不得写成已经支持。*
