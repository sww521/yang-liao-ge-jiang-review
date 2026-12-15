# YLJ006-PREVIEW-STOP-INVESTIGATION-03

## 编辑器预览停止信号调查报告

- 日期：2026-12-15
- 环境基线：Windows + Cocos Creator 3.8.6 + PreviewInEditor + Bullet（用户实测日志）
- 任务性质：只读调查。未修改任何游戏源码、场景、Prefab、配置、ZIP；未新增编辑器扩展或测试代码；未触碰 YLJ-001、YLJ-002、YLJ-003、C11、C12、D1；未迁移到正式工程；未推送。
- 当前结论：**RUN-END 继续 UNVERIFIED，不得宣布修复或通过。**

## 一、结论先行

1. **本次调查未找到 Creator 3.8.6 官方公开文档明确承诺的 PreviewInEditor 停止广播事件。** 官方 3.8 扩展文档证实编辑器基于 Electron 多进程，扩展 `main` 在主进程、面板在渲染进程，跨进程交互走 Creator 封装的消息系统，公开消息可在“开发者 -> 消息列表”查看；但该文档没有给出预览停止事件名、触发时机或时序保证。[官方 3.8 扩展基础结构](https://docs.cocos.com/creator/3.8/manual/zh/editor/extension/package.html)
2. **存在值得验证的内部候选信号 `scene:preview-stop`，但目前不能认定它就是 Creator 在用户点击停止时必然发出的公开事件。** 公开第三方代码是在自己用内部接口停止预览后，手动 `Editor.Message.broadcast("scene:preview-stop")` 以重置工具栏 UI。这至少说明该名字可能被工具栏监听；它不证明 Creator 正常停止流程一定广播该消息，也不证明广播发生在运行环境销毁前。[第三方提交](https://github.com/harady/cocos-creator-mcp/commit/178a2d906c9021d28f2be6d078f53981bf839683)
3. **存在内部预览控制入口候选，但控制入口不等于停止事件。** 第三方代码使用未公开的 `Editor.Message.request("scene", "editor-preview-set-play", true/false)`；另一第三方称场景脚本可调用类型声明中的 `cce.SceneFacade.changePreviewPlayState`。两者都只能说明“扩展可能主动启动/停止预览”，不能监听用户点击工具栏停止，且本次未在 3.8.6 安装包或 3.8.6 类型声明原文中逐字核实。[第三方提交 A](https://github.com/harady/cocos-creator-mcp/commit/178a2d906c9021d28f2be6d078f53981bf839683) [第三方提交 B](https://github.com/arnie1128/cocos-mcp-server/commit/ddb6c77cdf3515dd8ddd0181e7abd0e695a25ff0)
4. **现有实测已经把问题从“日志可能丢失”推进到“停止时没有可观测的同步结束写入”。** 方案 B 第二轮未读到第一轮结束记录，而同一轮普通存储探针成功读到第一轮编号。因此不能再只靠继续堆 `onDisable/onDestroy` 日志解决；但仍不能区分回调未执行与回调执行时运行环境/存储已不可用。
5. **推荐下一步不是改游戏代码，而是先做两步只读/最小验证：** 先在用户 Creator 3.8.6 的 Message Manager 中核查 `scene` 的公开 Message/Broadcast 是否含 preview 相关项；若仍无公开事件，再经单独授权制作独立最小编辑器扩展，只监听候选广播并在编辑器主进程落盘记录，不接入游戏工程、不改 `GreyboxMain.ts`。

## 二、现有证据交叉核对

### 2.1 代码证据

当前 `GreyboxMain.ts` SHA256 为 `50282f4100611e1fdeca2ed76a4181a4c7e06980b84375004f6acd41ea94a675`，ZIP 为 33926 字节、SHA256 `2ac6f8eb5fbfdbf47938c0db984a16eb19d97a4699dfba933d9dd44eece97ccb`。调查前后复算未变。

关键行号：

- L57-L63：`onLoad()` 先读上一轮 RUN-END 记录，再输出 RUN-BEGIN。
- L83-L99：普通存储探针先读后写独立键 `YLJ006_STORAGE_PROBE`，异常隔离。
- L108-L138：下一轮读取独立键 `YLJ006_RUN_END_RECORD`，校验 marker/runId/reason 后清理。
- L139-L155：`emitRunEnd(reason)` 第一行输出 `CALLBACK_ENTER`；判重后同步 `sys.localStorage.setItem`，再输出原 RUN-END。
- L157-L166：`onDisable()` 与 `onDestroy()` 共用 `emitRunEnd`，六条 `input.off` 保留。
- L268、L291：B-A `angularFactor=(0,0,0)`、`rotation=visualOnly` 完整保留。

因此，代码不存在“结束写入被定时器延迟”“只挂在 onDestroy”“写入前被判重挡住”等已知的静态缺陷。第一次回调只要进入 `emitRunEnd`，就会先尝试同步写存储；第二次回调才会被判重跳过且不覆盖第一次 reason。

### 2.2 两轮实测证据（E3）

原始日志：`reports/YLJ006-RUN-END-PROBE-LOG2-2026-12-15.log`（文件 1 为其累积前缀）。

第一轮：

- 10:57:25 出现 `[PreviewInEditor] 预览环境初始化完毕`。
- 10:57:27 runId `YLJ006-20261215025727-3f11`：`[RUN-END-PROBE] READ_EMPTY`，随后 RUN-BEGIN。
- 同一秒普通探针 `READ_SUCCESS raw=YLJ006-20261215024344-4667`、`WRITE_SUCCESS raw=YLJ006-20261215025727-3f11`。
- 10:58:18 最后一条 TICK；10:58:20 出现“预览环境初始化完毕”。中间无 `CALLBACK_ENTER`、无 `[RUN-END]`。

第二轮：

- 10:59:40 runId `YLJ006-20261215025940-f81f`：`[RUN-END-PROBE] READ_EMPTY raw=null`，未读到第一轮结束记录。
- 同一秒普通探针 `READ_SUCCESS raw=YLJ006-20261215025727-3f11`，证明普通键跨轮保存且未被整体清空；随后 `WRITE_SUCCESS` 写第二轮编号。
- 11:00:25 最后一条 TICK；11:00:27 出现 `IPC message has been lost`，同秒出现“预览环境初始化完毕”。无 `CALLBACK_ENTER`、无 `[RUN-END]`。

计数复核：RUN-BEGIN 2、`CALLBACK_ENTER` 0、实际 `[RUN-END]` 0、RUN-END-PROBE READ_EMPTY 2、普通探针 READ_SUCCESS 2、WRITE_SUCCESS 2、IPC lost 1、“预览环境初始化完毕”3 次（首轮开始前 1 次、两轮停止后各 1 次）。

### 2.3 IPC 堆栈提供的内部结构证据

第二轮停止时堆栈为：

```text
at IpcRenderer.<anonymous> (C:\ProgramData\cocos\editors\Creator\3.8.6\resources\app.asar\builtin\scene\dist\script\3d\manager\ipc\web\webview.ccc:1:1495)
at IpcRenderer.emit (node:events:519:28)
at Object.onMessage (node:electron/js2c/renderer_init:2:8837)
```

这能证实：

- 用户机器的 Creator 3.8.6 位于 `C:\ProgramData\cocos\editors\Creator\3.8.6\resources\`，核心代码在 `app.asar`。
- PreviewInEditor 至少有一条位于内置 `scene` 扩展内的 webview IPC 路径：`builtin/scene/dist/script/3d/manager/ipc/web/webview.ccc`。
- 停止瞬间确有 IPC 消息丢失警告，且与“预览环境初始化完毕”同秒出现。

这不能证实：

- 丢失的 IPC 消息就是 RUN-END 或 CALLBACK_ENTER。
- 日志通道关闭一定早于生命周期回调。
- `onDisable/onDestroy` 一定未执行。
- “预览环境初始化完毕”是停止事件；它在首轮开始前也出现，只能记为 `PREVIEW-RESET-OBSERVED`。

同类 IPC lost 与 webview 堆栈在 2026-12-14、2026-12-15 早些轮次也出现过，说明它不是方案 B 新增代码独有现象。

### 2.4 A/B/C 三种解释的当前状态

| 解释 | 当前状态 | 依据 |
|---|---|---|
| A. 生命周期回调没有执行 | **可能，未证实** | 无 CALLBACK_ENTER、无结束记录；但日志本身可能丢失，存储写入也可能在环境拆除后失败 |
| B. 回调执行了，但日志/存储通道已不可用 | **可能，未证实** | 停止时有 IPC lost；普通存储在启动时可用，不等于停止瞬间仍可用 |
| C. 编辑器存在独立停止信号，可在运行环境销毁前捕获 | **候选存在，未证实** | `scene:preview-stop` 名字出现在第三方手动广播中；未证明 Creator 正常停止时发出、未证明时序 |

可以确定的是：**依赖停止瞬间游戏组件回调 + PreviewInEditor 日志/存储通道的方案，在本机 3.8.6 两轮实测中没有产生可观测记录。** 继续在同一位置增加更早的游戏侧回调，证据价值很低。

## 三、官方接口调查

### 3.1 已证实的官方机制

Creator 3.8 官方扩展文档说明：

- 编辑器基于 Electron，主进程与渲染进程隔离，跨进程需要 IPC。
- 扩展 `main` 在主进程启动，`panels` 在渲染进程启动。
- Creator 在 Electron IPC 之上封装了消息系统。
- 与其他编辑器功能交互，需要对方开放操作消息。
- 已开放消息可在“开发者 -> 消息列表”查看。

来源：[Cocos Creator 3.8 扩展基础结构](https://docs.cocos.com/creator/3.8/manual/zh/editor/extension/package.html)。

这意味着编辑器扩展主进程理论上可以独立于游戏运行环境记录事件：只要 Creator 发出可监听广播，扩展可在主进程同步写文件或输出编辑器日志，不依赖 PreviewInEditor 的游戏日志通道。但“理论上可监听”不等于“停止广播确实存在”。

### 3.2 消息系统与广播监听方式

官方消息系统文档（本次检索到的公开页面为其他 3.x/4.0 版本，只用于理解机制，不作为 3.8.6 事件存在性的证据）说明普通消息与广播消息的区别：普通消息是主动调用某功能，广播是某功能完成操作后通知所有监听者；扩展需在 `package.json` 的 `contributions.messages` 中声明监听，公开消息可在 Message Manager 中查看。文档示例只有 `scene:ready`，没有 PreviewInEditor 停止事件。

因此，判断 3.8.6 是否有公开停止事件的权威方法不是继续猜名字，而是查看用户本机 3.8.6 Message Manager 中 `scene`（以及 toolbar/preview 相关内置包）的 Broadcast 列表，或只读检查安装包内各内置扩展 `package.json` 的 `contributions.messages`。

### 3.3 生命周期官方语义

Creator 3.8 API 对 `Component.onDisable` 的定义是组件禁用或节点 inactive 时调用；`onDestroy` 是组件将被销毁时调用。[Creator 3.8 Component API](https://docs.cocos.com/creator/3.8/api/en/class/Component?id=getComponentInChildren)

官方生命周期语义描述的是正常组件禁用/销毁路径，没有承诺 PreviewInEditor 点击停止时一定先完整走完游戏场景的 `onDisable -> onDestroy`，也没有承诺此时日志 IPC 与 `sys.localStorage` 仍可用。现有实测与“停止预览直接重置 webview/运行环境”相容，但该机制仍属推断，未由 3.8.6 源码证实。

### 3.4 未找到的公开接口

本次检索官方文档与公开代码后，未找到以下任一接口的 3.8.6 官方承诺：

- `scene:preview-stop` 作为 Creator 主动发出的公开广播；
- `scene:preview-start` 或等价的预览开始广播；
- 查询 PreviewInEditor 当前 play/stop 状态的公开消息；
- 区分用户主动停止、预览重启、编辑器关闭的公开事件参数；
- 保证停止事件在游戏运行环境销毁或 IPC 关闭之前送达的时序契约。

这只能表述为“未找到公开承诺”，不能表述为“3.8.6 内部绝对不存在”。内部消息可能未公开、未标记 public，或只在 Message Manager 的本机列表中可见。

## 四、本机 Creator 源码调查边界

任务要求检查 `C:\ProgramData\cocos\editors\Creator\3.8.6\resources\`。当前调查环境是 Linux，无法访问用户 Windows 的 C 盘；已验证该路径在本环境不可达。因此：

- 未读取 `app.asar`。
- 未检查内置 `scene`、toolbar 或 preview 扩展的 `package.json`。
- 未确认 `scene:preview-stop` 的发送方、监听方与调用顺序。
- 未确认 `editor-preview-set-play` 在 3.8.6 的参数与返回值。
- 未确认日志 IPC 关闭与生命周期回调的源码级先后关系。

日志堆栈只提供了内部文件路径线索：`app.asar/builtin/scene/dist/script/3d/manager/ipc/web/webview.ccc:1:1495`。后续若经授权在 Windows 本机只读检查，应优先搜索以下字符串，并记录文件路径与上下文：`preview-stop`、`editor-preview-set-play`、`changePreviewPlayState`、`PreviewInEditor`、`IPC message has been lost`、`预览环境初始化完毕`。不得修改安装目录文件。

## 五、候选信号与替代方案比较

| 方案 | 信号/入口 | 触发时机 | 是否依赖游戏日志 IPC | 漏报/重复风险 | 区分能力 | 风险与证据等级 |
|---|---|---|---|---|---|---|
| 1. 官方公开广播 | 尚未找到 | 未知 | 若存在且扩展主进程监听，则不依赖 | 未知 | 未知 | 不能实施；先查 Message Manager |
| 2. 内部候选广播 `scene:preview-stop` | 第三方手动广播以重置工具栏 | 未知；可能在停止后，也可能根本不由 Creator 发出 | 扩展主进程监听时不依赖游戏日志 IPC；仍依赖编辑器消息系统 | 可能漏报；第三方扩展手动广播可能造成重复/误报 | 名字本身只表示 stop；重启/关编辑器是否也发未知 | 内部接口，升级可能失效；必须最小扩展实测 |
| 3. `scene:ready` / `scene:reloading` 等场景广播 | 官方示例/旧版 IPC 参考中出现 | 场景就绪/重载时 | 不依赖游戏日志 IPC | 普通场景切换、保存、重载都可能触发，误报高 | 不能单独区分预览停止与场景切换 | 只能作状态机辅助信号，不能替代 RUN-END |
| 4. 扩展自有停止按钮 + 内部控制入口 | `scene/editor-preview-set-play=false` 或 `cce.SceneFacade.changePreviewPlayState` 候选 | 扩展先记录意图，再主动停止 | 记录在编辑器侧，不依赖游戏日志 IPC | 用户点工具栏停止会漏报；控制入口失败需单独记录 | 能区分“扩展主动停止”，不能覆盖全部停止路径 | 内部接口；改变用户操作习惯；不适合作为唯一验收信号 |
| 5. 编辑器侧判读 `PREVIEW-RESET-OBSERVED` | “预览环境初始化完毕”或下一轮 RUN-BEGIN | 环境已重置后 | 依赖现有 Console 日志可见性 | 停止后不重启时只能事后判读；不能证明正常结束 | 不能区分主动停止/重启/异常重置 | 零代码，但只能作观察标记，不得替代 RUN-END |
| 6. 游戏侧心跳/周期落盘 | 运行中周期写时间戳，停止后看最后心跳 | 停止前最后一次心跳 | 不依赖停止瞬间通道，但依赖运行中存储 | 只能证明最后存活时间，不能证明停止原因；写频率与性能需控制 | 不能区分停止/崩溃/关编辑器 | 需改游戏代码，本轮禁止；且不解决生命周期证明 |

### 对八个问题的直接回答

1. **Creator 3.8.6 是否存在公开、可靠的 PreviewInEditor 停止事件？**  
   本次未找到官方公开承诺。不能宣称存在，也不能仅凭检索宣称内部绝对不存在。

2. **如果存在，准确事件名称、API、触发时机是什么？**  
   尚无已证实答案。候选名只有 `scene:preview-stop`，但发送方与时机未证实。

3. **如果不存在公开事件，是否有编辑器扩展层面的可行替代方案？**  
   有两条可验证路线：监听内部候选广播；或扩展提供自有停止入口并在调用内部停止接口前记录。前者覆盖工具栏停止的可能性更高，后者记录确定性更高但覆盖不全。

4. **该方案是否依赖 Creator 内部接口？升级后是否可能失效？**  
   `scene:preview-stop`、`editor-preview-set-play`、`cce.SceneFacade.changePreviewPlayState` 在本报告证据下均按内部/未公开接口处理，升级后可能改名、改参数或消失。即使类型声明中存在，也不能自动等同于长期公开兼容承诺。

5. **是否能在 IPC 日志通道关闭之前完成记录？**  
   扩展主进程监听广播并同步写文件时，记录不走游戏日志 IPC，因此有机会避开该通道关闭；但广播本身是否在环境销毁前发出未知。若广播在重置后才发，仍可记录“编辑器观察到停止”，但不能证明游戏生命周期正常执行。

6. **是否能可靠区分预览停止和普通场景切换？**  
   单独 `scene:ready/reloading` 不能。`scene:preview-stop` 若实测只在停止时出现，区分能力较好，但必须用普通场景切换、保存、重载、预览重启、关闭编辑器等反例场景验证。

7. **推荐采用哪种方案？为什么？**  
   推荐先查 Message Manager，再做独立最小扩展监听候选广播并同步落盘。它不改游戏代码、记录位于编辑器主进程、能直接验证候选信号是否存在及覆盖范围。若候选广播不存在或不可靠，再评估扩展自有停止入口；不要继续修改游戏生命周期回调。

8. **是否需要实际制作独立最小验证扩展？**  
   需要，但本轮只提出方案，不实施。须经 ChatGPT 审查与用户下一轮明确授权。

## 六、推荐的最小验证扩展方案（仅提案）

### 6.1 前置只读核查（零代码）

在用户 Windows Creator 3.8.6 中打开“开发者 -> 消息列表/消息管理”，查看 `scene` 及 toolbar/preview 相关内置包的 Message 与 Broadcast，搜索 `preview`、`play`、`stop`。记录：

- 是否存在 `scene:preview-stop`；
- 是否存在 preview start/stop/play 状态查询；
- 每项的 public 标记、说明、参数；
- 截图或导出文本作为证据。

若 Message Manager 已明确给出公开停止广播，后续扩展只监听该公开广播，不再依赖猜测。

### 6.2 最小扩展范围

若前置核查无公开事件，经授权后制作独立扩展，建议范围严格限定为：

- 独立目录，不放入 YLJ-006 游戏 `assets`，不改 `GreyboxMain.ts`、场景、Prefab、物理或玩法。
- `package.json` 在 `contributions.messages` 声明监听候选广播：优先 `scene:preview-stop`；为建立时序对照，可同时监听已知的 `scene:ready`、`scene:reloading`。是否监听其他候选名必须以 Message Manager/本机只读搜索结果为准，不盲目堆名字。
- 扩展 `main` 在编辑器主进程收到消息后，立即同步追加一行 JSONL 到扩展自己的日志文件，字段至少含本机时间、消息名、参数摘要、扩展版本、Creator 版本（若可可靠取得）。
- 不调用停止接口，不广播伪造的 `scene:preview-stop`，不拦截工具栏，不修改编辑器安装目录。
- 日志写入失败必须在扩展 Console 明确报错，不能静默吞掉。

### 6.3 实测矩阵

每种动作至少重复 2 次，并与游戏 Console 时间对照：

1. PreviewInEditor 启动后点击停止；
2. PreviewInEditor 启动、暂停、单步、再停止；
3. 停止后立即重新启动；
4. 不预览时普通切换场景；
5. 不预览时保存场景；
6. 预览中保存/重载场景（若编辑器允许）；
7. 预览中关闭编辑器窗口；
8. 不预览时关闭编辑器窗口。

验收时逐项记录候选广播是否出现、出现时间、与最后 TICK/IPC lost/“预览环境初始化完毕”的先后、是否重复。

### 6.4 判定标准

- 若 `scene:preview-stop` 在每次工具栏停止时恰好出现一次，且普通场景切换/保存不出现，可认定它在**本机 Creator 3.8.6** 是可观测的编辑器侧停止信号；仍须标注内部接口、升级需复测。
- 若只在扩展或第三方工具手动广播时出现、工具栏停止时不出现，则否定该候选。
- 若停止、重启、关编辑器都出现同一信号且无参数区分，只能记为 `PREVIEW-STOP-OBSERVED`，不能进一步断言停止原因。
- 即使编辑器侧信号成立，也只能证明编辑器观察到预览停止，不能证明 `onDisable/onDestroy` 执行，更不能把 RUN-END 宣布为通过。RUN-END 的定义若要改为编辑器侧观察标记，必须由 ChatGPT/用户重新裁决。

## 七、已证实、推断、未证实清单

### 已证实

- 方案 B 两轮均无 `CALLBACK_ENTER`、无实际 `[RUN-END]`、第二轮未读到第一轮结束记录。
- 普通 `sys.localStorage` 探针在同一两轮启动时跨轮读写成功。
- 第二轮停止时出现 IPC lost，堆栈指向 3.8.6 `app.asar/builtin/scene/.../ipc/web/webview.ccc`。
- “预览环境初始化完毕”在开始前与停止后都出现，只能记为 `PREVIEW-RESET-OBSERVED`。
- Creator 3.8 官方文档证实 Electron 多进程、扩展主进程/渲染进程划分、消息系统与 Message Manager 入口。
- 当前工程代码与 ZIP 哈希在调查前后未变；本轮未改工程、未推送。

### 推断

- PreviewInEditor 停止可能直接重置 webview/运行环境，而不是完整走游戏场景禁用/销毁流程。该推断与无结束写入、IPC lost、环境初始化日志相容，但未由源码证实。
- `scene:preview-stop` 可能被工具栏监听，因为第三方在直接停止后手动广播它来重置工具栏 UI；但发送方与正常停止时序仍是推断。
- 编辑器扩展主进程落盘有机会避开游戏日志 IPC 关闭，因为记录路径不在游戏运行环境内；前提是候选广播确实送达。

### 未证实

- `onDisable/onDestroy` 是否实际执行。
- 日志 IPC 关闭、存储不可用、环境重置与生命周期回调的准确先后。
- Creator 3.8.6 是否主动广播 `scene:preview-stop`。
- `editor-preview-set-play` 与 `cce.SceneFacade.changePreviewPlayState` 在 3.8.6 的准确签名、返回值与兼容性。
- 候选信号能否区分主动停止、预览重启、编辑器关闭与普通场景切换。
- 微信真机或正式构建中的生命周期行为；本调查只涉及 Creator PreviewInEditor。

## 八、风险与停止条件

- 内部接口风险：候选广播/控制入口可能只适用于特定 3.8.x 小版本，升级后必须重新验证。
- 误报风险：其他扩展若手动广播同名消息，监听扩展可能把伪造广播误记为真实停止；实测时应关闭无关扩展或记录来源限制。
- 语义风险：编辑器观察到停止不等于游戏组件正常销毁；不得用编辑器侧标记冒充 RUN-END 生命周期证明。
- 操作风险：扩展自有停止按钮会改变用户习惯，且漏掉工具栏停止，不应作为唯一方案。
- 本轮停止条件已满足：只提交调查报告，不写代码、不制作扩展、不要求用户操作 Creator，等待 ChatGPT 审查裁决。

## 九、来源

- [Cocos Creator 3.8 扩展基础结构（官方）](https://docs.cocos.com/creator/3.8/manual/zh/editor/extension/package.html)
- [Cocos Creator 3.8 Component API（官方）](https://docs.cocos.com/creator/3.8/api/en/class/Component?id=getComponentInChildren)
- [第三方：手动广播 scene:preview-stop 与 editor-preview-set-play](https://github.com/harady/cocos-creator-mcp/commit/178a2d906c9021d28f2be6d078f53981bf839683)
- [第三方：cce.SceneFacade.changePreviewPlayState 线索](https://github.com/arnie1128/cocos-mcp-server/commit/ddb6c77cdf3515dd8ddd0181e7abd0e695a25ff0)
- 本地证据：`reports/YLJ006-RUN-END-PROBE-02B-TEST-2026-12-15.md`、`reports/YLJ006-RUN-END-PROBE-LOG2-2026-12-15.log`、`assets/scripts/GreyboxMain.ts`。

## 十、声明

本次调查没有修改任何工程文件，没有新增编辑器扩展或测试代码，没有触碰冻结工程，没有推送。RUN-END 保持 **UNVERIFIED**。
