# YLJ006-PREVIEW-STOP-PROBE-05

## 独立编辑器扩展停止事件验证：探针交付与本机实测报告

- 日期：2026-12-15
- 工程：YLJ-006 第一关隔离灰盒（未修改任何游戏代码）
- 环境：用户 Windows + Cocos Creator 3.8.6（实测待执行）；探针制作与自查在 Linux VM
- 前置：调查 03（Commit `a6de095b`）、03A（`635244b1`）、04（`bc876aac`）
- 当前结论：**本机实测完成，候选验证通过（T3 实际 3 次停止，见第九节次数说明）：本机 Creator 3.8.6 中 `scene:preview-stop` 是可观测的内部停止信号，非官方稳定 API；RUN-END 继续 UNVERIFIED，不得宣布修复。**

## 一、结论先行

1. 独立最小扩展 `ylj006-preview-stop-probe` v1.0.0 已完成：通过官方 `contributions.messages` 声明监听 `scene:preview-stop`、`scene:ready`、`scene:close`，收到后在扩展主进程同步追加 JSONL 到扩展自身 `logs/probe-log.jsonl`。
2. 助理无法访问用户 Windows Creator 安装目录，**没有自行安装、没有启动/停止预览、没有实测结果**。安装与 T1–T7 矩阵须由用户按零基础步骤执行后回传日志，再判定。
3. 探针不广播任何消息、不调用 `scene/editor-preview-set-play` 或 `cce.SceneFacade.changePreviewPlayState()`、不拦截工具栏、不写游戏工程；源码 grep 已核对，命中仅为注释与 description 中的否定声明。
4. 即使实测通过，也只能认定「本机 Creator 3.8.6 中 `scene:preview-stop` 是可观测的内部停止信号」，不是官方稳定 API，不证明 `onDisable/onDestroy` 执行，不等于 RUN-END 修复。

## 二、交付物

| 交付物 | 位置 | 数值 |
|---|---|---|
| 扩展源码 | `reports/preview-stop-probe-05/`（package.json、main.js、README.md、INSTALL-AND-TEST.md、SHA256SUMS.txt、logs/sample-probe-log.jsonl） | main.js SHA256 `cdccaa231b3a6d17e193ca9441614895f063f41fcd5f5f3b7a55c77b379ac9e3`；package.json SHA256 `527ebf66d31cc4314942feb30eb77bd9b35d4df3b675e89cd3a04262ba316e14` |
| 安装 ZIP | `reports/ylj006-preview-stop-probe.zip`（ZIP 根目录直接为 package.json，符合扩展管理器导入格式，不嵌套文件夹） | 4991 字节，6 文件，SHA256 `24a71593f5dee4ccf47d7cfb5986148c29b7ca231b49797f0069bb6657ffb599` |
| 本报告 | `reports/YLJ006-PREVIEW-STOP-PROBE-05.md` | — |
| 日志样例 | 源码包内 `logs/sample-probe-log.jsonl` | 格式样例，非实测数据，已明确标注 |

`package.json` 关键声明：`package_version: 2`、`name: ylj006-preview-stop-probe`、
`main: ./main.js`、`editor: >=3.8.0`，`contributions.messages` 三项分别映射
`onScenePreviewStop` / `onSceneReady` / `onSceneClose`。该声明式广播监听格式
依据 Creator 官方消息系统文档（以 `scene:ready` 为例的接收广播写法）。

## 三、探针行为

- `exports.load` / `exports.unload` 各记一条 `probe:load` / `probe:unload`，
  用于确认扩展确实加载、区分 Creator 重启前后的记录段。
- 每条记录含：`seq`（本会话序号）、`session`（扩展启动标识）、
  `time`（ISO 时间戳）、`epochMs`、`event`（消息名称）、
  `args`（参数摘要，字符串截断 200 字、对象 JSON 截断 500 字，不可序列化时标注类型）。
- 写入为同步 `appendFileSync`，日志目录不存在时自动创建；
  写入失败时在编辑器 Console 打 `[YLJ006-PROBE] WRITE_FAILED ...`，
  并尝试在扩展根目录留 `probe-write-errors.log`，不静默忽略。
- 收到消息时 Console 同步打 `[YLJ006-PROBE] <event> seq=<n>`，便于现场确认；
  判定以落盘 JSONL 为准，Console 只作辅助。

## 四、自查证据（E1 静态 + 本地 Node 模拟，非 Creator 实测）

- `package.json` JSON 解析通过；`node --check main.js` 通过。
- 在临时副本中用 Node 直接调用 load 与三个 handler 及 unload，
  生成 5 条顺序正确的 JSONL（seq 1–5、同一 session、event 与 args 正确）。
  这只证明记录逻辑本身可运行，**不证明 Creator 会发出这些广播**。
- ZIP 全新解压后 `sha256sum -c SHA256SUMS.txt` 5 项全 OK，
  解压目录与源码目录 `diff -r` 干净。
- 游戏工程未改：GreyboxMain.ts SHA256 `50282f41…`、灰盒 ZIP `2ac6f8eb…`，
  与调查 04 时一致。未触碰 YLJ-001/002/003、C11、C12、D1。

## 五、安装与测试（用户操作，零基础）

完整步骤见源码包 `INSTALL-AND-TEST.md`，要点：

1. Creator「扩展 → 扩展管理器 → 全局（Global）」导入
   `ylj006-preview-stop-probe.zip` 并启用；无全局分页时改用
   「开发（Develop）」分页临时导入解压后的文件夹（下次打开工程需重新导入）。
2. 启用后 Console 应出现 `[YLJ006-PROBE] probe:load ...`；
   没出现先停下回传截图，不继续测。
3. 不得把扩展放进游戏工程 `assets`；测试期间不运行其他会广播
   `scene:preview-stop` 的第三方扩展或工具。
4. 按 T1–T7 矩阵逐项操作、每项至少两次，逐项记录编号与开始时间；
   T7（关闭 Creator）放最后。全部完成后回传 `logs/probe-log.jsonl`
   整个文件与时间记录。
5. 卸载：扩展管理器先禁用再卸载，或关 Creator 后删扩展文件夹；
   删前先复制日志留档。

日志位置：全局导入在
`%USERPROFILE%\.CocosCreator\extensions\ylj006-preview-stop-probe\logs\probe-log.jsonl`
（3.8.6 若使用版本目录则在 `.CocosCreator\builtin-extensions\3.8.6\` 下同名路径；
找不到时用扩展管理器打开该扩展文件夹再进 `logs`）；
开发分页临时导入在解压文件夹的 `logs\` 下。

## 六、测试矩阵与判定标准（待实测，结果栏为空）

| 编号 | 操作 | 目的 | 结果 |
|---|---|---|---|
| T1 | 启动预览，再点工具栏停止 | 验证正常停止 | 2/2 收到 |
| T2 | 启动预览，暂停，再点停止 | 验证暂停后停止 | 2/2 收到 |
| T3 | 启动预览，停止，再重新启动 | 验证重复启停 | 实际 3 次停止，3/3 收到（指导口径预期 4 次） |
| T4 | 不启动预览，切换场景 | 排除普通场景切换误报 | 0 误报（实际为重开同一场景） |
| T5 | 不启动预览，关闭场景 | 排除普通场景关闭误报 | 0 误报（实际为新建场景/切回） |
| T6 | 不启动预览，保存场景 | 排除普通保存误报 | 0 误报 |
| T7 | 启动预览，正常关闭 Creator | 观察退出时消息 | 2/2 收到 |

通过候选验证须同时满足：T1/T2/T3 每次工具栏停止都收到
`scene:preview-stop`；T4/T5/T6 不误触发；主进程稳定记录；重复结果一致。
未通过（停止时收不到，或普通操作误触发）如实记录，不手动广播补造，
不改用其他候选宣布成功，提交报告等 ChatGPT 裁决。
`scene:ready` / `scene:close` 只作时序对照，`scene:close` 不得当预览停止事件。

## 七、已证实、推断、未证实

- 已证实：官方声明式广播监听机制与扩展管理器 ZIP 导入方式；
  本机消息列表七个分类无公开预览停止广播（调查 03A/04）；
  探针记录逻辑本地模拟可运行（E1）。
- 推断：扩展主进程在停止预览时仍存活、落盘不依赖游戏日志 IPC，
  因此若广播真实存在，探针应能记录。
- 未证实：Creator 3.8.6 工具栏停止时是否广播 `scene:preview-stop`；
  广播时机与运行环境销毁的先后；`onDisable/onDestroy` 是否执行；
  探针在本机 Creator 的实际加载与记录表现（待 T1–T7）。

## 八、边界声明

本次只制作独立扩展探针与报告：未修改 YLJ-006 任何游戏代码、场景、
Prefab、模型、材质、物理参数与配置；未触碰 YLJ-001、YLJ-002、YLJ-003、
C11、C12、D1；扩展独立存放，未合入游戏工程；未安装扩展、未启动或停止
PreviewInEditor。完成后停止，等待用户实测回传与 ChatGPT 审查，
不自行推进 RUN-END 修复或其他内部接口尝试。

## 九、本机实测结果（2026-12-15 18:23–18:37 CST，用户 Windows Creator 3.8.6）

原始日志由用户从扩展 `logs/probe-log.jsonl` 全文回传，助理转存为
`hidden_files/preview-stop-probe-05/probe-log-2026-12-15.jsonl`
（96 行、15040 字节、SHA256
`852eebfc4c04b3dd1afdc48a7a8b136304161327356ec7428013748efa5d4b23`）；
Review 副本 `reports/YLJ006-PREVIEW-STOP-PROBE-LOG-2026-12-15.jsonl`
仅将场景 UUID 打码（SHA256
`3115db509615936fdd4fef6c94ec5345ed6dd7dbdfcde1c0108df2e5d371adb2`），
其余逐字一致。日志时间字段为 UTC，下表换算为 CST（UTC+8）。

全量计数：`probe:load` 3、`scene:preview-stop` 9、`scene:close` 43、
`scene:ready` 41、`probe:unload` 0。三个 session 分别对应首次打开工程
（18:23:39 加载）、T7 第一次关 Creator 后重开（18:34:06 加载）、
找日志时再次重开（18:37:46 加载）。

| 编号 | 实测窗口（CST） | preview-stop | 判定 |
|---|---|---|---|
| T1 正常停止 ×2 | 18:25:50、18:26:32 | 2/2 收到 | 通过 |
| T2 暂停后停止 ×2 | 18:28:32、18:29:01 | 2/2 收到 | 通过 |
| T3 重复启停 | 18:29:11、18:29:26、18:29:37 | 3/3 收到 | 见下方次数说明 |
| T4 切/重开场景 ×2 | 18:30:05、18:31:09（仅 close/ready） | 0 | 无误报 |
| T5 新建场景/切回 | 18:32:13–18:32:24（仅 close/ready） | 0 | 无误报 |
| T6 保存场景 ×2 | 18:32:46 后至 18:33:46 前无任何事件 | 0 | 无误报 |
| T7 预览中关 Creator ×2 | 18:33:52、18:34:26 | 2/2 收到 | 通过（观察项） |

**T3 次数如实标注**：现场指导口径为「启→停→启→停算一次、重复一遍」，
即预期 4 次停止；日志在 T3 窗口内实际只有 3 次启动与 3 次停止
（18:29:06/11、18:29:22/26、18:29:33/37），少 1 次。
3 次停止全部收到 `scene:preview-stop`，满足矩阵「每项至少两次」与
「每次停止都收到」，但不得写成按指导口径完成了 4 次。

其他观察：

- 每次工具栏停止的事件序均为 `scene:preview-stop` →
  `scene:close` → `scene:ready`（间隔约 15–25ms）；
  T7 关 Creator 时为 `scene:preview-stop` → `scene:close` 后会话结束，
  无 `probe:unload` 记录（扩展 unload 未落盘或进程直接退出，未区分）。
- `scene:close` / `scene:ready` 在预览启动、停止、切场景、新建场景时
  大量出现（43/41 条），不具备停止特异性，再次确认不得替代预览停止事件。
- T4 实际操作为双击同一场景重开（工程只有一个场景），
  T5 实际操作为「新建场景→切回原场景」（文件菜单无关闭场景入口）；
  两者均未误触发，但与矩阵原定义的「切换到另一场景/关闭场景」
  不完全等同，如实标注。
- 测试期间无其他广播 `scene:preview-stop` 的第三方扩展运行
  （用户现场操作，助理未独立核实）。

**判定**：候选验证通过——在本机 Cocos Creator 3.8.6 环境中，
`scene:preview-stop` 是可观测的内部停止信号：工具栏正常停止、暂停后停止、
重复启停共 7 次停止全部收到，普通场景操作与保存未误触发，
预览中关闭 Creator 2 次也收到。它仍不是官方公开稳定 API
（消息列表无此广播，见调查 03A/04），升级版本可能失效；
它只证明编辑器侧发出了停止广播，不证明游戏侧
`onDisable/onDestroy` 执行，RUN-END 继续 UNVERIFIED，
不得宣布修复。下一步如何使用该信号（如编辑器侧记录本轮结束）
须经 ChatGPT 裁决与新的明确授权，本报告不自行实施。
