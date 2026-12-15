# YLJ006-PREVIEW-STOP-PROBE-05

## 独立编辑器扩展停止事件验证：探针交付报告（待本机实测）

- 日期：2026-12-15
- 工程：YLJ-006 第一关隔离灰盒（未修改任何游戏代码）
- 环境：用户 Windows + Cocos Creator 3.8.6（实测待执行）；探针制作与自查在 Linux VM
- 前置：调查 03（Commit `a6de095b`）、03A（`635244b1`）、04（`bc876aac`）
- 当前结论：**探针已制作打包，尚未安装、尚未实测。`scene:preview-stop` 是否真实到达 UNVERIFIED；RUN-END 继续 UNVERIFIED，不得宣布修复或通过。**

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
| T1 | 启动预览，再点工具栏停止 | 验证正常停止 | 待测 |
| T2 | 启动预览，暂停，再点停止 | 验证暂停后停止 | 待测 |
| T3 | 启动预览，停止，再重新启动 | 验证重复启停 | 待测 |
| T4 | 不启动预览，切换场景 | 排除普通场景切换误报 | 待测 |
| T5 | 不启动预览，关闭场景 | 排除普通场景关闭误报 | 待测 |
| T6 | 不启动预览，保存场景 | 排除普通保存误报 | 待测 |
| T7 | 启动预览，正常关闭 Creator | 观察退出时消息 | 待测 |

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
