# YLJ006-PREVIEW-STOP-INVESTIGATION-04

## Creator 3.8.6 本机预览停止机制调查报告

- 日期：2026-12-15
- 工程：YLJ-006 第一关隔离灰盒（仅调查对象，未修改）
- 环境：用户 Windows + Cocos Creator 3.8.6；助理调查环境为 Linux VM
- 前置报告：`reports/YLJ006-PREVIEW-STOP-INVESTIGATION-03.md`（Commit `a6de095b`）、`reports/YLJ006-PREVIEW-STOP-INVESTIGATION-03A.md`（Commit `635244b1`）、`reports/YLJ006-RUN-END-PROBE-02B-TEST-2026-12-15.md`（Commit `99c3e5f5`）
- 当前结论：**RUN-END 继续 UNVERIFIED，不得宣布修复或通过。**

## 一、结论先行

1. **本轮无法访问用户 Windows 文件系统，未能读取本机 Creator 3.8.6 的 `app.asar`、内置扩展源码或工具栏代码。** 助理运行在 Linux VM 中，没有用户 Windows 磁盘的挂载或远程访问通道。因此本报告没有任何一条结论属于“本机源码已证实”；凡涉及停止按钮处理函数、内部消息发送方、IPC 关闭顺序的环节，一律标记 **UNVERIFIED**，不以第三方代码或字符串搜索冒充本机源码结论。
2. **公开层已经闭合：没有公开的 PreviewInEditor 停止广播。** 用户已检查本机 Creator 3.8.6「开发者 → 消息列表」全部七个分类（scene、server、builder、project、preferences、asset-db、reference-image），未发现明确的 PreviewInEditor 停止广播事件。发现的 `scene:close`（场景关闭）、`build-worker:closed`（构建进程关闭）、`asset-db:close`（资源数据库关闭）语义均不等于预览停止，不得替代使用。
3. **三个候选都不是可监听的停止事件。** `scene/editor-preview-set-play` 是第三方使用的未公开普通消息（request），作用是主动控制启停；`cce.SceneFacade.changePreviewPlayState()` 是第三方引用的场景侧类型化控制方法；`scene:preview-stop` 只在第三方代码中以“直接停预览后手动广播以重置工具栏 UI”的形式出现。没有证据证明 Creator 在用户点击工具栏停止时必然广播它，也没有证据证明普通 request 能被其他扩展截获监听。
4. **扩展监听的公开机制是声明式广播监听，不是 `Editor.Message.on()`。** Creator 3.8 官方消息系统文档只列出 `Editor.Message.send`、`Editor.Message.request`、`Editor.Message.broadcast` 三种发送方式；接收广播靠在扩展 `package.json` 的 `contributions.messages` 中声明对应广播名与处理方法。文档没有给出预览停止广播名，也没有给出可订阅任意内部消息的 `Editor.Message.on()` 接口。
5. **停止调用链目前只能确认两端，中间全部未证实。** 已确认的是：用户点击停止后出现“预览环境初始化完毕”，且无 `CALLBACK_ENTER`、无 RUN-END 存储写入，第二轮停止同秒出现 IPC lost，堆栈指向内置 `scene` 扩展的 webview IPC 文件。按钮处理函数、内部停止方法、消息/IPC 顺序、运行实例销毁方式均未由本机源码证实。
6. **推荐下一步是经单独授权的独立最小编辑器扩展实测，而不是继续改游戏生命周期。** 只声明监听 `scene:preview-stop`（候选）并以 `scene:ready`、`scene:close` 作时序对照，在编辑器侧同步落盘，用动作矩阵验证它在工具栏停止时到底发不发。本轮未实施、未安装任何扩展。

## 二、本机 Creator 版本及源码可访问性

### 2.1 版本与安装位置线索

- 用户实测环境为 Windows + Cocos Creator 3.8.6，多轮日志与消息列表检查均在此版本完成。
- 安装位置仅有日志堆栈提供的路径线索：第二轮方案 B 停止时 IPC lost 堆栈指向 `C:\ProgramData\cocos\editors\Creator\3.8.6\resources\app.asar\builtin\scene\dist\script\3d\manager\ipc\web\webview.ccc:1:1495`。这证明日志产生时该路径在用户机器上存在，且 PreviewInEditor 至少有一条位于内置 `scene` 扩展内的 webview IPC 路径；它不等于助理能读取该文件。

### 2.2 源码可访问性（明确声明）

- 助理当前运行于 Linux VM（`uname` 为 Linux x86_64），与用户 Windows 电脑之间没有文件系统挂载、远程桌面或命令执行通道。
- 因此本轮**没有**读取 `C:\ProgramData\cocos\editors\Creator\3.8.6\resources\` 下的任何文件，没有解包或搜索 `app.asar`，没有检查内置 preview/scene 扩展的 `package.json`、`contributions.messages` 定义或工具栏按钮处理代码。
- 本报告中所有“内部机制”描述均来自官方 3.8 文档、用户本机消息列表检查结果、既有实测日志与公开第三方代码，并逐项标注证据等级。不得把本报告读成“已检查本机源码”。

## 三、调查过的目录和文件

本轮实际读取的材料如下；未列出的本机 Creator 文件均未读取。

| 材料 | 性质 | 用途 |
|---|---|---|
| `reports/YLJ006-PREVIEW-STOP-INVESTIGATION-03.md` | 既有调查报告 | 官方接口、候选信号、IPC 堆栈证据 |
| `reports/YLJ006-PREVIEW-STOP-INVESTIGATION-03A.md` | 既有补充报告 | `scene` 分类本机检查、工具栏状态第三方证据 |
| `reports/YLJ006-RUN-END-PROBE-02B-TEST-2026-12-15.md` | 实测报告（E3） | 两轮 runId、READ_EMPTY、IPC lost 事实 |
| Creator 3.8 官方文档《基础结构》 | 官方文档 | Electron 多进程、扩展 main 在主进程、消息列表入口 |
| Creator 3.8 官方文档《消息系统》 | 官方文档 | 普通消息/广播消息区别、声明式监听、发送 API |
| 第三方提交（harady/cocos-creator-mcp） | 第三方代码 | 工具栏停止优先、`editor-preview-set-play` 回退、手动广播 `scene:preview-stop` |
| 第三方提交（arnie1128/cocos-mcp-server） | 第三方代码 | `cce.SceneFacade.changePreviewPlayState` 类型化控制方法、未公开通道说明 |
| 第三方说明（funplay-cocos-mcp） | 第三方文档 | 直接调用 `scene.editor-preview-set-play` 绕过工具栏同步 |

未调查（因无法访问）：用户 Windows 安装目录、`app.asar` 全部内容、内置扩展源码与 `package.json`、工具栏 UI 代码、Creator 主进程/渲染进程内部 IPC 实现。

## 四、搜索关键词及关键结果

关键词在上述可达材料（既有报告、官方 3.8 文档、公开第三方代码）中检索；**没有在 `app.asar` 中检索**，下表结果不能替代本机源码搜索。

| 关键词 | 关键结果 | 证据等级 |
|---|---|---|
| `preview` | 官方文档只描述 PreviewInEditor 的使用方式（播放/暂停/停止按钮），未给出停止事件 API | 官方文档 |
| `preview-stop` | 仅第三方手动 `Editor.Message.broadcast("scene:preview-stop")` 重置工具栏 UI；本机七个公开分类中无此广播 | 第三方代码 + 本机检查 |
| `preview-start` | 仅作为候选名出现在既有调查中，无发送方证据 | 未证实 |
| `preview-play` | 可达材料中无命中 | 无证据 |
| `set-play` | 第三方以 `Editor.Message.request("scene", "editor-preview-set-play", true/false)` 主动启停，并标注为未公开通道、绕过工具栏同步、回包不可靠需 fire-and-forget | 第三方代码 |
| `changePreviewPlayState` | 第三方称场景侧可调用类型声明中的 `cce.SceneFacade.changePreviewPlayState(state)`，等价于点击工具栏播放按钮；本轮未在 3.8.6 类型声明原文逐字核实 | 第三方代码 |
| `SceneFacade` | 同上，仅控制方法线索，无事件/回调接口证据 | 第三方代码 |
| `scene:` | 公开广播有 `scene:ready`（场景打开/就绪）、`scene:close`（场景关闭）；无预览停止广播 | 官方文档 + 本机检查 |
| `Editor.Message.broadcast` | 官方发送广播 API；接收方须在 `contributions.messages` 声明监听 | 官方文档 |
| `Editor.Message.request` | 官方普通消息 RPC API，点对点调用目标扩展功能；无截获监听机制说明 | 官方文档 |
| `onBeforeClose` / `onClose` | 可达材料中无与预览停止相关的命中 | 无证据 |
| `onDestroy` | 游戏组件生命周期回调；方案 B 两轮停止均无 `CALLBACK_ENTER` 与结束写入，不能证明其执行或未执行 | 实测（E3） |
| `stop` | 工具栏停止为 UI 操作；第三方优先“经工具栏停止”以保持 UI 同步，说明工具栏维护独立播放状态 | 第三方代码 |

字符串命中只用于定位候选，不作为调用链结论；每个候选的性质在第六节单独辨析。

## 五、停止预览的实际调用链（如能证实）

目标链条逐环标注如下。中间环节因无法读取本机源码，全部 UNVERIFIED，不猜测补全。

| 环节 | 内容 | 状态 |
|---|---|---|
| 1. 用户点击停止按钮 | 用户在 Creator 3.8.6 工具栏点击停止，预览结束、编辑场景恢复 | 已观察（用户操作 + 日志） |
| 2. 工具栏/UI 处理函数 | 函数名、所在文件、是否先更新工具栏播放状态 | **UNVERIFIED**（未读本机源码；第三方行为提示工具栏有独立状态） |
| 3. 编辑器内部停止预览方法 | 是否调用 `editor-preview-set-play`、`changePreviewPlayState` 或其他内部方法 | **UNVERIFIED** |
| 4. 消息广播 / IPC | 是否广播 `scene:preview-stop` 或其他内部消息；与日志 IPC 关闭的先后 | **UNVERIFIED**（公开列表无此广播；内部广播不能排除也不能证实） |
| 5. 运行实例销毁 | 直接重置 webview/运行环境，还是先走 `onDisable -> onDestroy` 再拆除 | **UNVERIFIED**（无回调记录与 IPC lost 两种解释都相容） |
| 6. 扩展可监听位置 | 若内部广播真实存在，扩展主进程声明监听后落盘；若不存在，则无公开可监听位置 | 条件性推断，待实测 |
| 7. 停止后可观测结果 | “预览环境初始化完毕”出现；RUN-END 记录缺失；第二轮同秒 IPC lost，堆栈指向 `app.asar/builtin/scene/dist/script/3d/manager/ipc/web/webview.ccc:1:1495` | 已证实（E3 日志） |

与现有证据的交叉核对：第一轮 runId `YLJ006-20261215025727-3f11`、第二轮 `YLJ006-20261215025940-f81f`；普通 `sys.localStorage` 跨轮读写成功，证明存储本身可用；两轮均未留下 RUN-END 记录、未观察到 `CALLBACK_ENTER`。这只能证明“停止时没有产生可观测的同步结束写入”，不能区分回调未执行与回调执行时通道/存储已不可用。

## 六、消息、事件、方法的性质辨析

| 名称 | 性质 | 能否监听用户点击停止 | 依据 |
|---|---|---|---|
| `scene:ready` | 公开广播，场景打开/就绪通知 | 否。普通开/切场景也会触发，只能作时序对照 | 官方 3.8 消息系统文档示例 + 本机检查 |
| `scene:close` | 公开广播，场景关闭 | 否。停止预览后编辑场景通常继续打开会漏报；真正关/切场景会误报 | 本机检查 + 语义 |
| `build-worker:closed` | 公开广播，构建进程关闭 | 否。与预览无关 | 本机检查 |
| `asset-db:close` | 公开广播，资源数据库关闭 | 否。与预览无关 | 本机检查 |
| `scene:preview-stop` | 候选内部广播名；公开列表七个分类均无 | 未证实。仅知第三方手动广播它可重置工具栏 UI，不知 Creator 正常停止时是否发出 | 第三方代码 + 本机检查 |
| `scene/editor-preview-set-play` | 未公开普通消息（request），参数布尔值主动启停 | 否。普通消息是点对点 RPC，没有证据表明其他扩展能截获发给 `scene` 包的 request；且直接调用绕过工具栏同步 | 第三方代码 + 官方消息类型定义 |
| `cce.SceneFacade.changePreviewPlayState()` | 场景侧类型化控制方法（第三方引用） | 否。能主动改变播放状态，不通知“用户刚点了停止” | 第三方代码 |
| `Editor.Message.on()` | 官方 3.8 消息系统文档未列出此 API | 不能作为方案依据。公开监听方式是 `contributions.messages` 声明 | 官方 3.8 文档 |

要点：主动控制接口（request、Facade 方法）与停止事件监听是两类完全不同的能力；前者存在不证明后者存在。把控制入口当事件监听，是本调查明确排除的误判。

## 七、扩展监听可行性

按证据等级逐项回答：

- **A. 官方文档明确支持**：编辑器基于 Electron 多进程，扩展 `main` 在主进程启动、面板在渲染进程；消息系统是 IPC 的封装，分普通消息与广播消息；广播接收靠 `package.json` 的 `contributions.messages` 声明；公开消息可在「开发者 → 消息列表」查看。停止预览不关闭编辑器，扩展主进程在停止时通常仍然存活（用户停止后可继续操作编辑器），因此“编辑器侧落盘”在进程存活层面可行。
- **B. 本机源码已证实**：无。本轮无法访问 Windows 安装目录，此栏为空，不得用其他等级证据填充。
- **C. 第三方代码推断**：工具栏维护独立播放状态并可能监听 `scene:preview-stop`；直接消息停预览会绕过工具栏同步，第三方需手动广播补同步，反过来提示 Creator 没有对外可靠的“预览已停止”广播自动同步所有监听者。`editor-preview-set-play` 与 `changePreviewPlayState` 可主动启停预览。
- **D. 尚未证实**：Creator 3.8.6 内部是否真实广播 `scene:preview-stop`；停止按钮的准确消息名、处理函数与调用顺序；广播（如有）与运行环境销毁、日志 IPC 关闭的先后；`onDisable/onDestroy` 是否执行；候选接口在 3.8.6 的准确签名与升级兼容性。

因此扩展监听的可行性结论是条件性的：**机制可行（主进程声明监听 + 同步落盘不依赖游戏日志 IPC），信号是否存在未证实。** 在实测证明 `scene:preview-stop` 于工具栏停止时可靠出现之前，不能把它写成可靠停止信号；即使实测成立，也只能记为编辑器侧停止观察（内部接口，升级需复测），不能证明游戏生命周期回调执行，不能宣布 RUN-END 通过。

## 八、已证实、推断、未证实分栏

### 已证实

- 本机 Creator 3.8.6 消息列表全部七个分类（scene、server、builder、project、preferences、asset-db、reference-image）中，未发现明确的 PreviewInEditor 停止广播；`scene:close`、`build-worker:closed`、`asset-db:close` 均不等于预览停止。（用户本机检查报告）
- 方案 B 两轮：RUN-BEGIN 2、`CALLBACK_ENTER` 0、实际 `[RUN-END]` 0、结束记录 READ_EMPTY 2；普通 `sys.localStorage` 跨轮读写成功；停止后出现“预览环境初始化完毕”，第二轮同秒 IPC lost 且堆栈指向内置 `scene` 的 webview IPC 文件。（E3）
- Creator 3.8 官方文档证实 Electron 多进程、扩展 main 在主进程、消息系统分普通/广播、广播靠 `contributions.messages` 声明监听、公开消息可在消息列表查看；文档未给出预览停止事件或 `Editor.Message.on()`。
- 第三方公开代码中，`scene:preview-stop` 是手动广播用于重置工具栏 UI，`scene/editor-preview-set-play` 是未公开控制消息且绕过工具栏同步——这是第三方代码事实，不是 Creator 官方承诺。

### 推断

- 工具栏维护独立播放状态并可能监听 `scene:preview-stop`；正常点击停止时由按钮逻辑直接更新状态，未必对外广播。
- Creator 没有对外可靠的预览停止广播，否则第三方直接停预览后无需手动广播补同步工具栏。
- PreviewInEditor 停止可能直接重置 webview/运行环境，而不是完整走游戏场景禁用/销毁流程；与无结束写入、IPC lost、环境初始化日志相容，但未由源码证实。
- 扩展主进程监听并同步写文件有机会避开游戏日志 IPC 关闭，因为记录路径不在游戏运行环境内；前提是候选广播确实送达。

### 未证实（UNVERIFIED）

- 本机 `app.asar` 内停止按钮处理函数、内部停止方法、消息发送方与调用顺序（未读取源码）。
- Creator 3.8.6 内部是否真实广播 `scene:preview-stop`，及其触发时机与覆盖范围（主动停止、暂停后停止、重启、关编辑器是否都发）。
- `editor-preview-set-play`、`cce.SceneFacade.changePreviewPlayState` 在 3.8.6 的准确签名、返回值与兼容性。
- `onDisable/onDestroy` 是否执行；日志 IPC 关闭、存储不可用、环境重置与生命周期回调的准确先后。
- 是否存在其他未公开的编辑器生命周期钩子可作停止检测位置。

## 九、推荐的下一步技术方案及风险

以下均为提案，本轮未实施；任何一步都需要新的明确授权。

1. **首选：独立最小编辑器扩展实测（须单独授权）。** 扩展只在 `contributions.messages` 声明监听 `scene:preview-stop`，并以 `scene:ready`、`scene:close` 作时序对照；主进程收到后立即同步落盘 JSONL（时间、消息名、参数摘要）。不改游戏工程、不调用停止接口、不手动广播伪造信号、不拦截工具栏。动作矩阵至少含：预览后点击停止、暂停后停止、停止后重启、不预览时切换场景、不预览时关闭场景、不预览时保存、预览中关闭编辑器；每项重复 2 次，与游戏 Console 时间对照。
   - 判定：若 `scene:preview-stop` 每次工具栏停止恰好出现一次且普通关/切场景不出现，可认定它在本机 3.8.6 是可观测的内部停止信号，仍标注未公开接口、升级复测；若工具栏停止时不出现，则否定该候选，公开层与候选层同时闭合，后续应转向验收口径裁决而不是继续堆生命周期回调。
   - 风险：安装扩展会改变编辑器状态，须用户知情授权；内部广播名升级可能改名或消失；第三方扩展手动广播同名消息可能造成误报，实测期间应避免同时运行此类工具。
2. **备选：只读检查本机安装包（须用户提供访问方式）。** 若审查方要求源码级调用链，只能在 Windows 本机只读搜索 `app.asar` 解包内容中的 `preview-stop`、`editor-preview-set-play`、`changePreviewPlayState`、`PreviewInEditor`、`IPC message has been lost`、`预览环境初始化完毕`，记录文件路径与上下文。助理当前无此访问通道，不要求用户自行阅读源码或执行复杂命令；如需推进，由审查方裁决提供方式。
3. **不推荐**：用 `scene:close`、`build-worker:closed`、`asset-db:close` 替代停止事件；用扩展自有停止按钮加控制入口作为唯一验收信号（用户点工具栏会漏报）；继续在游戏侧叠加更早的生命周期回调（停止瞬间通道问题不因回调提前而解决，已有实测否定）。

无论采用哪条，RUN-END 在获得可靠停止证据前保持 **UNVERIFIED**；“预览环境初始化完毕”只能记为 PREVIEW-RESET-OBSERVED，不得替代 RUN-END。

## 十、声明

本次调查只读取既有报告、官方文档与公开第三方代码并编写本报告。没有修改任何游戏代码，没有修改 `GreyboxMain.ts`、场景、Prefab、模型、材质、物理参数或工程配置；没有新增、安装或启用编辑器扩展；没有启动或停止 PreviewInEditor；没有触碰 YLJ-001、YLJ-002、YLJ-003、C11、C12、D1；没有将任何内容迁入或迁出 YLJ-006；没有推送。

工程哈希复算未变：`GreyboxMain.ts` SHA256 `50282f4100611e1fdeca2ed76a4181a4c7e06980b84375004f6acd41ea94a675`，ZIP 33926 字节、SHA256 `2ac6f8eb5fbfdbf47938c0db984a16eb19d97a4699dfba933d9dd44eece97ccb`。

完成后停止，等待 ChatGPT 审查裁决；未经新的明确授权，不实施代码修复或扩展开发。

## 十一、来源

- 用户本机检查报告：Creator 3.8.6「开发者 → 消息列表」全部七个分类（2026-12-15）。
- 基线报告：`reports/YLJ006-PREVIEW-STOP-INVESTIGATION-03.md`（Commit `a6de095b`）、`reports/YLJ006-PREVIEW-STOP-INVESTIGATION-03A.md`（Commit `635244b1`）、`reports/YLJ006-RUN-END-PROBE-02B-TEST-2026-12-15.md`（Commit `99c3e5f5`）。
- [Creator 3.8 官方文档：扩展基础结构](https://docs.cocos.com/creator/3.8/manual/zh/editor/extension/package.html)
- [Creator 3.8 官方文档：消息系统](https://docs.cocos.com/creator/3.8/manual/zh/editor/extension/messages.html)
- [第三方：工具栏停止优先、editor-preview-set-play 回退、手动广播 scene:preview-stop](https://github.com/harady/cocos-creator-mcp/commit/178a2d906c9021d28f2be6d078f53981bf839683)
- [第三方：cce.SceneFacade.changePreviewPlayState 与未公开通道说明](https://github.com/arnie1128/cocos-mcp-server/commit/ddb6c77cdf3515dd8ddd0181e7abd0e695a25ff0)
- [第三方：直接调用 scene.editor-preview-set-play 绕过工具栏同步](https://npm.io/package/funplay-cocos-mcp)
