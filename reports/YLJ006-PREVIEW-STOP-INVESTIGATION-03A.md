# YLJ006-PREVIEW-STOP-INVESTIGATION-03A

## 本机消息列表结果补充与内部停止信号调查

- 日期：2026-12-15
- 基线报告：`reports/YLJ006-PREVIEW-STOP-INVESTIGATION-03.md`，Commit `a6de095b`
- 环境：Windows + Cocos Creator 3.8.6 + PreviewInEditor（用户本机检查与实测日志）
- 任务性质：只读调查。未修改任何游戏源码、场景、Prefab、配置、ZIP；未新增编辑器扩展或测试代码；未触碰 YLJ-001、YLJ-002、YLJ-003、C11、C12、D1；未迁移到正式工程；未推送。
- 当前结论：**RUN-END 继续 UNVERIFIED，不得宣布修复或通过。`scene:close` 不得当成预览停止事件。**

## 一、结论先行

1. **本机公开消息列表已经否定 `scene:preview-stop` 是 Creator 3.8.6 `scene` 分类下的公开广播。** 用户在本机 Creator 3.8.6 检查「开发者 → 消息列表 → scene」分类，结果为：存在 `scene:ready`（场景打开）、存在 `scene:close`（场景关闭）、没有发现 `scene:preview-stop`，其他列出的消息均与光照探针或场景编辑操作有关。此结果补充进 03 调查结论后，03 中“先查 Message Manager”的前置核查对 `scene` 分类已经完成，答案是否定的。
2. **这不等于内部绝对不存在同名广播。** 消息列表只展示对外公开（public）的消息；未公开的内部广播、其他分类（如 toolbar/preview/editor 相关内置包）下的消息，本次检查没有覆盖。`scene:preview-stop` 仍只能列为内部候选，且证据等级比 03 时更弱：它没有公开定义，第三方手动广播它重置工具栏，更像是借用工具栏内部监听名，而不是 Creator 正常停止时必然发出的公开事件。
3. **`scene:close` 的语义是场景关闭，不是预览停止，禁止替代。** 停止 PreviewInEditor 后通常回到编辑场景，场景本身并未关闭；把 `scene:close` 当停止信号会出现漏报（停止时不触发）与误报（真正关闭/切换场景时触发）两类错误。它最多只能作为后续探针中的时序对照信号，用来实测它在停止时到底发不发，不能预设语义。
4. **停止按钮的内部路径目前只能拼出候选链，不能证实。** 公开第三方证据显示：工具栏持有自己的播放状态；直接调用未公开消息 `scene/editor-preview-set-play=false` 可以停预览，但会绕过工具栏同步；第三方因此优先模拟工具栏停止，失败才走直接消息，并手动广播 `scene:preview-stop` 重置工具栏 UI。这说明“工具栏状态”和“scene 预览运行状态”是两套需要同步的状态，停止信号很可能只在工具栏内部流转，没有对外广播。但工具栏按钮在 3.8.6 的准确处理函数、消息名与调用顺序，未经本机 `app.asar` 源码核实，一律标未证实。
5. **运行实例销毁流程仍是推断。** 现有日志只证实停止后出现“预览环境初始化完毕”、第二轮同秒出现 IPC lost、且无 `CALLBACK_ENTER` 与结束存储写入。停止时是直接重置 webview/运行环境，还是先走生命周期再拆除，仍不能区分。
6. **推荐下一步不变，但范围收窄：** 不再查 `scene` 公开分类；经单独授权后做独立最小编辑器扩展，同时监听 `scene:ready`、`scene:close`、`scene:preview-stop` 三个名字并在编辑器侧落盘，用动作矩阵实测各自在停止时发不发。即使 `scene:preview-stop` 未公开列出，只要 Creator 内部真的广播该名字，声明监听的扩展仍可能收到；若工具栏停止时三者都不发或只有 `scene:ready` 发，则进一步证明没有可用的编辑器侧停止广播。

## 二、本机消息列表实测结果（补充证据）

### 2.1 结果原文

用户报告的本机检查结果：

- 检查入口：Cocos Creator 3.8.6「开发者 → 消息列表 → scene」分类。
- 存在 `scene:ready`，说明为场景打开。
- 存在 `scene:close`，说明为场景关闭。
- 没有发现 `scene:preview-stop`。
- 其他列出的消息均与光照探针或场景编辑操作有关。

证据等级说明：这是用户在本机 3.8.6 的直接检查结果转述，本轮没有附截图或导出文本，助理无法独立复核列表全貌。因此报告将其记为“本机实测（用户报告）”，结论强度为：`scene` 公开分类无 `scene:preview-stop`——可信但待截图/导出留档；其他分类与未公开消息——未覆盖。

### 2.2 对 03 结论的修正

| 03 中的表述 | 03A 修正后 |
|---|---|
| 候选广播 `scene:preview-stop`，先查 Message Manager 核实是否公开 | `scene` 公开分类已查：不存在。它不是公开广播；仅剩“未公开内部广播”一种可能，证据等级下调 |
| `scene:ready`/`scene:reloading` 作时序对照 | 本机 `scene` 分类确认有 `scene:ready` 与 `scene:close`；`scene:reloading` 本次未报告存在，不再预设。对照信号改为 `scene:ready` + `scene:close` |
| 推荐先查 Message Manager，再做最小扩展 | `scene` 分类核查已完成；若继续，先补查其他分类（toolbar/preview/editor）或直接进入最小扩展实测，二选一由审查裁决 |

### 2.3 `scene:close` 为什么不能替代停止事件

- 语义不同：`scene:close` 表示场景关闭；PreviewInEditor 停止表示运行实例结束、回到编辑状态。两者不是同一件事。
- 漏报风险：正常点击停止后编辑场景继续打开，`scene:close` 很可能根本不发，用它判停止会漏。
- 误报风险：用户真正关闭场景、切换场景时它会发，但那时未必在预览，用它判停止会误报。
- 时序未知：即使实测发现停止时它偶尔出现，也必须先用动作矩阵证明它只在停止时出现、普通关场景时能区分，才能讨论用途；在此之前只能记为对照信号。

同理，`scene:ready` 表示场景打开/就绪。停止预览后若编辑场景重载，它可能出现；但普通打开场景、切换场景也会出现，单独不能区分预览停止。

## 三、内部停止信号调查

### 3.1 停止按钮与工具栏状态（第三方证据）

公开第三方代码给出了目前最具体的内部路径线索：

- 第三方停止预览时优先“经工具栏停止（UI 同步）”，即模拟/调用工具栏自己的停止逻辑；失败后才回退到直接消息 `Editor.Message.request("scene", "editor-preview-set-play", false)`，随后手动 `Editor.Message.broadcast("scene:preview-stop")`，注释写明目的是重置工具栏 UI 状态。[第三方提交](https://github.com/harady/cocos-creator-mcp/commit/178a2d906c9021d28f2be6d078f53981bf839683)
- 另一第三方明确提醒：直接调用 `scene.editor-preview-set-play` 会绕过工具栏同步，应优先走原生预览工具栏；其 GameView 预览启停都经工具栏完成。[Funplay MCP 说明](https://npm.io/package/funplay-cocos-mcp)
- 还有第三方改用场景侧类型化方法 `cce.SceneFacade.changePreviewPlayState(state)` 启停 PreviewInEditor，称其等价于点击工具栏播放按钮，并指出 `scene/editor-preview-set-play` 是未公开的 Editor.Message 通道。[第三方提交](https://github.com/arnie1128/cocos-mcp-server/commit/ddb6c77cdf3515dd8ddd0181e7abd0e695a25ff0)

由此可推断（推断，未证实）：

- 工具栏自己维护播放/停止 UI 状态，并监听某个内部信号来重置状态；第三方手动广播 `scene:preview-stop` 能重置它，说明工具栏大概率监听这个名字，或至少该广播被工具栏当作停止通知处理。
- 正常点击工具栏停止时，工具栏状态由按钮处理逻辑直接更新，未必需要再广播 `scene:preview-stop` 给自己；这与本机公开列表里没有该消息相容。
- 直接消息停预览时工具栏不知道状态变了，所以才需要手动广播补同步。这一现象反过来说明：Creator 内部没有一条可靠的、对外可见的“预览已停止”广播来自动同步所有监听者，否则第三方不需要手动补发。

不能证实的是：工具栏按钮在 3.8.6 的准确消息名、处理函数、是否调用 `editor-preview-set-play`、是否广播任何内部消息。本机 `app.asar` 未读，不得伪造。

### 3.2 `editor-preview-set-play` 是控制请求，不是可监听事件

- 它是发给 `scene` 包的普通消息（request），参数为布尔值，`true` 启动、`false` 停止；第三方将其标为未公开通道，且本机 `scene` 公开列表中用户未报告它的存在，与“未公开”相容。
- 第三方把启停调用改成 fire-and-forget，原因是等待该 request 返回会超时——预览启停过程不及时回包。这与“停止时运行环境被重置、回包通道随之失效”的图景相容，但不能单独证明销毁顺序。
- 普通消息是点对点调用：扩展在 `package.json` 里声明的是自己处理的消息与要监听的广播，没有证据表明第三方扩展能截获发给 `scene` 包的 request。因此即使停止按钮最终走这条消息，外部扩展也听不到它，不能把它当停止信号监听。
- `cce.SceneFacade.changePreviewPlayState` 同理是场景侧控制方法，不是事件；它能主动停预览，但不能通知“用户刚点了停止”。

### 3.3 IPC 通信与运行实例销毁

已有日志证据（03 已记录，本轮复核不变）：

- 方案 B 两轮停止后均出现“预览环境初始化完毕”，无 `CALLBACK_ENTER`、无 `[RUN-END]`、第二轮未读到第一轮结束记录；普通存储探针同轮跨轮读写成功。
- 第二轮停止同秒出现 `IPC message has been lost`，堆栈指向 `C:\ProgramData\cocos\editors\Creator\3.8.6\resources\app.asar\builtin\scene\dist\script\3d\manager\ipc\web\webview.ccc:1:1495`，证明 PreviewInEditor 运行环境与内置 `scene` 扩展的 webview IPC 路径有关，停止瞬间确有 IPC 消息丢失。
- “预览环境初始化完毕”在首轮开始前也出现，只能记 `PREVIEW-RESET-OBSERVED`，不能当停止事件。

当前最相容的流程推断（推断，未证实）：点击停止 → 工具栏更新自身状态并通知 `scene` 包停止预览 → `scene` 包重置/销毁 webview 中的运行实例 → 编辑场景恢复 → 打印“预览环境初始化完毕”。游戏组件的 `onDisable/onDestroy` 要么没有在 JS 上下文拆除前被调用，要么被调用时日志 IPC 与 `sys.localStorage` 写入已不可用。现有证据不能区分这两种情况，也不能证明丢失的 IPC 消息就是 RUN-END。

官方生命周期文档只承诺正常禁用/销毁路径的回调语义，没有承诺 PreviewInEditor 停止时完整走完 `onDisable -> onDestroy` 并保持日志/存储通道可用；与实测不矛盾。

### 3.4 其他分类与未公开消息的覆盖缺口

本次只查了 `scene` 分类。以下仍未覆盖：

- 消息列表其他分类中是否有 preview/play/stop 相关公开消息（toolbar、preview、editor 等内置包）；
- 未公开（public=false）的内部广播是否存在，包括 `scene:preview-stop` 是否被 Creator 内部真实广播；
- `app.asar` 内置 `scene`、工具栏相关包的 `package.json` 中 `contributions.messages` 定义与发送/监听代码。

补齐方法只有两条：继续在本机消息列表逐分类只读查看并截图留档；或经授权在 Windows 本机只读搜索 `app.asar` 解包内容中的 `preview-stop`、`editor-preview-set-play`、`changePreviewPlayState`、`PreviewInEditor`、`IPC message has been lost`、`预览环境初始化完毕`，记录文件路径与上下文。当前调查环境为 Linux，无法访问用户 Windows C 盘，未伪造源码结论。

## 四、已证实、推断、未证实清单

### 已证实

- 本机 Creator 3.8.6「开发者 → 消息列表 → scene」分类存在 `scene:ready`（场景打开）、`scene:close`（场景关闭），没有 `scene:preview-stop`，其余为光照探针或场景编辑操作消息。（用户本机检查报告，待截图/导出留档）
- `scene:preview-stop` 不是 `scene` 分类下的公开广播；03 中“公开候选广播”的可能性已排除。
- 方案 B 两轮停止时无 `CALLBACK_ENTER`、无 `[RUN-END]`、无结束存储写入；普通 `sys.localStorage` 跨轮读写成功；停止后出现“预览环境初始化完毕”，第二轮同秒 IPC lost，堆栈指向内置 `scene` 的 webview IPC 文件。
- 第三方公开代码中，`scene:preview-stop` 是手动广播用于重置工具栏 UI，`scene/editor-preview-set-play` 是未公开控制消息且绕过工具栏同步——这是第三方代码事实，不是 Creator 官方承诺。

### 推断

- 工具栏维护独立播放状态并可能监听 `scene:preview-stop`；正常点击停止时由按钮逻辑直接更新状态，未必对外广播。
- Creator 没有对外可靠的预览停止广播，否则第三方直接停预览后无需手动广播补同步工具栏。
- 停止流程可能直接重置 webview 运行实例，而不是先完整走游戏生命周期再拆除。

### 未证实

- Creator 3.8.6 内部是否真实广播 `scene:preview-stop`（未公开广播仍可能存在）。
- 停止按钮的准确消息名、处理函数与调用顺序；`editor-preview-set-play` 在 3.8.6 的准确签名与回包行为。
- `scene:ready`、`scene:close` 在点击停止时是否发出、时序如何。
- `onDisable/onDestroy` 是否执行；日志 IPC 关闭、存储不可用、环境重置与生命周期回调的先后。
- 其他消息分类中是否存在 preview 停止相关公开消息。
- 微信真机或正式构建的生命周期行为；本调查只涉及 Creator PreviewInEditor。

## 五、推荐下一步（仅提案，未实施）

1. **先补留档（零代码）：** 本机消息列表 `scene` 分类截图或导出，并顺手逐分类搜索 `preview`、`play`、`stop`，记录其他分类是否有相关公开消息。完成后公开层调查即闭合。
2. **再做最小扩展实测（须单独授权）：** 独立编辑器扩展只声明监听 `scene:ready`、`scene:close`、`scene:preview-stop`，在编辑器主进程收到后立即同步落盘 JSONL（时间、消息名、参数摘要）；不改游戏工程、不调用停止接口、不手动广播伪造信号。动作矩阵至少含：预览后点击停止、暂停后停止、停止后重启、不预览时切换场景、不预览时关闭场景、不预览时保存、预览中关闭编辑器；每项重复 2 次，与游戏 Console 时间对照。
3. **判定标准：**
   - 若 `scene:preview-stop` 每次工具栏停止恰好出现一次、普通关/切场景不出现，可认定它在本机 3.8.6 是可观测的内部停止信号，仍须标注未公开接口、升级复测。
   - 若只有 `scene:ready` 在停止后出现，只能记时序相关，不能替代 RUN-END。
   - 若 `scene:close` 在停止时出现，必须先证明它与普通关场景可区分，否则按误报处理，禁止用作停止判据。
   - 若三者停止时都不发，则证明编辑器侧无现成停止广播，后续只能评估扩展自有停止入口（记录意图再调用内部停止）或接受 `PREVIEW-RESET-OBSERVED` 观察标记，并由 ChatGPT/用户重新裁决 RUN-END 定义。
4. 即使编辑器侧信号成立，也只能证明编辑器观察到预览停止，不能证明 `onDisable/onDestroy` 执行，不能宣布 RUN-END 通过。

## 六、声明

本次补充调查没有修改任何工程文件，没有新增编辑器扩展或测试代码，没有触碰 YLJ-001、YLJ-002、YLJ-003、C11、C12、D1，没有推送。工程哈希复算未变：`GreyboxMain.ts` SHA256 `50282f4100611e1fdeca2ed76a4181a4c7e06980b84375004f6acd41ea94a675`，ZIP 33926 字节、SHA256 `2ac6f8eb5fbfdbf47938c0db984a16eb19d97a4699dfba933d9dd44eece97ccb`。RUN-END 保持 **UNVERIFIED**，等待 ChatGPT 审查裁决。

## 七、来源

- 用户本机检查报告：Creator 3.8.6「开发者 → 消息列表 → scene」分类（2026-12-15）。
- 基线报告：`reports/YLJ006-PREVIEW-STOP-INVESTIGATION-03.md`（Commit `a6de095b`）及其所引官方文档与日志证据。
- [第三方：工具栏停止优先、editor-preview-set-play 回退、手动广播 scene:preview-stop](https://github.com/harady/cocos-creator-mcp/commit/178a2d906c9021d28f2be6d078f53981bf839683)
- [第三方：cce.SceneFacade.changePreviewPlayState 与未公开通道说明](https://github.com/arnie1128/cocos-mcp-server/commit/ddb6c77cdf3515dd8ddd0181e7abd0e695a25ff0)
- [第三方：直接调用 scene.editor-preview-set-play 绕过工具栏同步](https://npm.io/package/funplay-cocos-mcp)
