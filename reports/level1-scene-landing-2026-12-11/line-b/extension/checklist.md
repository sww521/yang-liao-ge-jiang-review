# 第一关完整 3D 场景自动组装扩展 · 验证清单

> 扩展：`ylgj-prefab-auto` v0.4.0（Creator 3.8.6）
> 验证方式分两类：**[设计保证]**（代码审查可证，不依赖编辑器运行），
> **[待 Windows 验证]**（必须在用户 Windows 编辑器上实测通过才算数）。
> 本机无 Creator，**以下没有任何一项是在本机验证过的**。
> v0.4.0 修订（29 资产 4 批门控、预览组装、试跑全流程、scene 对象形、
> 排除检查、备用路径③删除）只经过静态检查（`node --check`）与 Mock 冒烟测试，
> 同样未在 Windows 验证。
> v0.3.0 的全部安全机制原样保留（完整规范化绝对路径登记、六项 Prefab 校验、
> 试跑标记两段式、批量前重验、运行锁、异常兜底）。

## 一、设计保证（代码审查可证）

- [x] **[设计保证] 编辑器合法创建资源。**
      创建动作只调编辑器自身接口（官方 FAQ：`scene:create-prefab`；
      3.8 下 `Editor.Ipc` 不可用时走等价的 `Editor.Message.send('scene', 'create-prefab', …)`）。
      扩展不手写 `.prefab` / `.scene` / `.meta` 序列化文件，不拼 JSON。
      证据：`ylgj-prefab-auto/main.js`（`sendCreatePrefab`）、`scene.js` 全文无 JSON 拼接。
- [x] **[设计保证] UUID 由编辑器生成。**
      代码里不写任何 UUID 常量。GLB uuid 取自 `asset-db` 查询结果；
      场景节点 uuid 由场景脚本返回；Prefab uuid 取自创建后的 `asset-db` 查询结果。
      证据：`main.js` 中 `glbUuid` / `nodeUuid` / `prefabUuid` 全部来自运行时查询返回值。
- [x] **[设计保证] 资源路径正确。**
      29 个 Prefab 目标路径均为 `db://assets/resources/level1/<名>.prefab`，
      与代码 `resources.load('level1/<名>', Prefab)` 的加载路径一一对应
      （不带扩展名）。
      证据：`main.js` 的 `GLB_NAMES` 与 `prefabUrl()`。
- [x] **[设计保证] 两段式流程（先试跑全流程，再分批；一批一确认）。**
      菜单 ① 只做 `ground-v4` 全流程（建 Prefab → 摆 6 实例 → 核对 → 回退演练）；
      通过才写 `trial-pending.json`，人工确认（菜单 ⑧）后才写 `trial-passed.json`；
      每批无上一批的人工确认标记直接拒绝；批量中一个失败即停，不继续连错。
      证据：`main.js` 的 `trialRun` / `batchNRun` / `batchGate` / `runList`。
- [x] **[设计保证] 逐个校验，坏 Prefab 不当通过。**
      每个 Prefab 查六项：asset-db 能查到 uuid、文件是合法 JSON 且为 cc.Prefab
      数组、GLB 文件头合法（glTF 2.0）、`.meta` 可读且主 uuid 与 asset-db 一致、
      Prefab 内 `_mesh` 引用指向该 GLB 且 `@sub` 后缀是 `.meta` subMetas 的
      真实子资产、`__expectedType__` 含 Mesh；缺一项都算失败，结构不符算
      “无法判定”同样失败即停，不留通过标记。
      已存在但校验失败的 Prefab 会被拒绝并提示人工删除，不会静默跳过。
      网格所属节点名只作报告项（命中记 `nameMatch: true`，未命中记 `false`
      并写明实际节点名），最终由人工确认步骤核对；脚本不凭名称放行、
      也不凭名称否决。
      证据：`main.js` 的 `verifyPrefabFile` / `readAndValidateGlbMeta` /
      `collectPrefabRefs` / `checkGlbFile` 与 `createOnePrefab` 第 2 步。
- [x] **[设计保证] 登记路径安全门：只允许登记的测试工程完整路径，余者一律拒绝（fail-closed）。**
      `Editor.Project.path` 经规范化（`path.normalize`、统一分隔符、折叠连续
      分隔符、去尾部斜杠、转小写后比较）必须等于登记值
      `D:\桌面文件\yang-liao-ge-jiang-v2-sheep-test-v1.1.4\yang-liao-ge-jiang-v2-sheep-test`；
      路径为空、读取失败、规范化失败、不是 Windows 绝对路径、与登记值不匹配时
      一律拒绝运行。v0.2.0 的目录名白名单已删除，无残留。
      证据：`main.js` 的 `projectGuard` 与 `normalizeProjectPathForCompare`
      （`ALLOWED_PROJECT_PATHS`）。
- [x] **[设计保证] 排除检查：FX 预览件 / 羊 V2.1 出现即拒绝运行。**
      每批开始前扫 `assets/resources/level1/` 目录名，命中
      `blob-shadow-preview` / `parabola-preview` / `dust-puff-preview` /
      `sheep-v21` / `fluffy-sheep-v21` 任一即拒绝运行（fail-closed）；
      只比文件名，不读、不删文件。
      证据：`main.js` 的 `EXCLUDED_GLB_NAMES` 与 `preflightExcludedCheck`。
- [x] **[设计保证] 模块级运行锁：同时只跑一个菜单方法。**
      任一菜单方法运行中再次点击直接提示“正在运行，请等待本次结束”；
      运行结束（成功/失败/抛错）必释放锁（`finally` 语义）。
      证据：`main.js` 的 `acquireLock` / `releaseLock` / `withLock`，
      覆盖 8 个异步菜单入口。
      （`resetAll` 是同步瞬时操作、无 `await`，不进锁。）
- [x] **[设计保证] 校验与创建异常兜底，无静默失败。**
      `verifyPrefabFile` 的 `readFileSync` 抛错返回结构化失败对象，不抛错；
      `createOnePrefab` 任何未预期抛错都走“清理临时节点 + 返回失败”，
      再由 `runList` 写进 `last-run.json`；`runList` 本身对每次调用也有兜底。
      证据：`main.js` 的 `verifyPrefabFileSafe`、`createOnePrefab` 外层包装、`runList`。
- [x] **[设计保证] 批量开始前重新验证上一批 Prefab。**
      批量先重查 `asset-db` 确认上一批 Prefab 存在，且 uuid 与
      `batch<N>-passed.json` 标记内记录的一致；
      不一致或不存在时拒绝批量，提示重跑上一批。
      证据：`main.js` 的 `batchNRun` 开头、`recheckBatchPrefabs`。
- [x] **[设计保证] 试跑与每批的标记都是两段式：脚本永不自动写通过标记。**
      试跑 / 每批脚本校验通过只写 `*-pending.json`（待确认记录，含
      `humanConfirmed: false`）；人工在 Creator 内打开 Prefab 检查通过后，
      点菜单 ⑧ 才写 `*-passed.json`（含 `humanConfirmed: true` 与确认时间）；
      下一批先查标记存在，再查 `humanConfirmed` 为真，否则拒绝。
      菜单 ⑧ 一次只确认一批（试跑优先于第 1 批，依批号顺序），不得跳批。
      菜单 ⑨ 同时清除全部试跑与批次标记。
      证据：`main.js` 的 `writeTrialPending` / `writeTrialMarkerFromPending` /
      `writeBatchPending` / `writeBatchPassedFromPending` / `confirmBatch` /
      `batchGate` / `resetAll`。
- [x] **[设计保证] 预览组装只在专用预览场景里进行，游戏场景不动。**
      组装前核对当前场景名必须是 `level1-assembly-preview`，否则拒绝；
      组装根节点单一（`Level1_Assembly_Preview`），重跑先删旧根节点再重摆，
      不叠加；缺 Prefab 的实例留空并记入 `assemble-last-run.json`，只算
      部分组装，不得冒充完整组装；拆除时删整个根节点并核对无残留。
      证据：`main.js` 的 `assemblePreview`、`assembleRunImpl`、
      `disassembleRunImpl`；`scene.js` 的 `placeAssembly` / `removeAssembly` /
      `verifyAssembly`。
- [x] **[设计保证] 布局数据与源文件一致。**
      内置 `layout.json` 由脚本从 `level1-layout-v2-corrected.json` 生成（88 个运行时实例，
      源文件 SHA `31a543c9613f156152f4f3ed07c3e7591532faaaa7bf6a9fef8681ac22cedc65`
      已记入文件内 `meta.source_sha256`）；浮岛 B 灰盒占位、羊 V2.1、3 件 FX
      预览件已排除在外；星星按中心点 (1670,180) 对齐。
      证据：`layout.json` 的 `meta` 与实例数（88）、资产数（29）、分层计数
      （L0=13、L1=9、L2=10、L3=3、L4=13、L6=40）。
- [x] **[设计保证] 语法检查通过。**
      `node --check main.js`、`node --check scene.js` 通过；
      `package.json`、`layout.json` 可被 `JSON.parse` 解析。
      （注意：这只是语法检查，不是运行验证。）

## 二、待 Windows 验证（用户在 Windows 编辑器上逐项打勾）

- [ ] **[待 Windows 验证] 扩展加载成功。**
      装进测试工程 `extensions/ylgj-prefab-auto/` 并启用后，
      菜单 **扩展 → YLGJ Prefab Auto** 出现 9 项，Console 无红色报错。
- [ ] **[待 Windows 验证] 场景脚本桥接通。**
      点 ① 试跑后不报 `场景脚本无响应`（即 `contributions.scene` 对象形
      注册成功，`execute-scene-script` 能调通 `scene.js` 的方法）。
- [ ] **[待 Windows 验证] 试跑全流程通过。**
      `ground-v4` 走完“GLB uuid → 临时节点已创建 → Prefab 已生成 →
      文件校验通过 → 临时节点已删除 → 摆 6 实例 → 核对通过 → 回退演练通过”
      全程，日志以“试跑全流程通过”结尾，`trial-pending.json` 与
      `last-run.json` 已生成，`trial-passed.json` 尚未生成（脚本永不自动写标记）。
- [ ] **[待 Windows 验证] 试跑 Prefab 强制人工检查通过，并点菜单 ⑧ 确认。**
      双击 `assets/resources/level1/ground-v4.prefab` 进入 Prefab 编辑模式，
      模型完整显示、无缺失引用报错；确认引用网格正确（对照日志与
      `last-run.json` 里的网格所属节点名）；Hierarchy 无残留临时节点与组装根节点；
      两张截图已留证（Prefab 编辑模式画面、Console 试跑通过日志）。
      做完后点菜单 ⑧，Console 出现“人工确认已记录”，`trial-passed.json`
      已生成且内含 `humanConfirmed: true`，`trial-pending.json` 已删除。
- [ ] **[待 Windows 验证] 登记路径安全门在 Windows 真实路径下表现正确。**
      用登记的完整路径打开测试工程可运行；用不同大小写、斜杠方向、尾部
      斜杠打开同一工程仍可运行；打开其他路径的工程（正式工程、改名后的
      测试工程、UNC 路径、8.3 短文件名路径）时扩展拒绝运行。
- [ ] **[待 Windows 验证] 排除检查在 Windows 真实目录下表现正确。**
      `level1/` 里故意放一个 `blob-shadow-preview.glb`（试后删除）时扩展
      拒绝运行；移出后恢复运行。
- [ ] **[待 Windows 验证] 第 1–4 批逐批通过。**
      每批开始前扩展先查上一批的人工确认标记（无标记或未经人工确认时拒绝），
      再重验上一批 Prefab（`asset-db` 存在 + uuid 与标记一致），
      不符时拒绝批量并提示重跑上一批；通过后本批逐个生成并校验通过，无中途停下；
      逐个双击人工复核通过（含确认引用网格正确，第 2 批另核对星星原点在中心，
      截图留证）；点菜单 ⑧ 确认后下一批才放行。
- [ ] **[待 Windows 验证] 预览组装完整通过。**
      菜单 ⑥ 摆出 88 个实例（`assemble-last-run.json` 显示 placed=88、
      missing=[]；分层计数 L0=13、L1=9、L2=10、L3=3、L4=13、L6=40）；
      逐层目视核对通过，逐张对照 7 张样板图（对照表见自动组装方案文档 §11），
      差距逐项记入组装报告；总览 + 四区 + 分层计数截图已留证。
- [ ] **[待 Windows 验证] 拆除回退通过。**
      点菜单 ⑦ 后 `Level1_Assembly_Preview` 已删除、Hierarchy 无残留；
      Prefab 与 GLB 不受影响；重跑菜单 ⑥ 能重新摆出（不叠加）。
- [ ] **[待 Windows 验证] 关闭重开工程后仍可使用。**
      关闭 Creator 再重开测试工程：29 个 Prefab 仍在
      `assets/resources/level1/` 下，双击能打开；有条件时跑一次
      `resources.load('level1/<名>', Prefab)` 验证加载成功。
      ——这是任务要求的最后一项，未做之前不得声称“已验证可用”。
- [ ] **[待 Windows 验证] 场景恢复原状。**
      试跑、批量、组装、拆除结束后，预览场景里没有残留的临时节点与组装根节点；
      扩展未自动保存场景（场景的未保存提示如出现，须人工确认无残留后再决定）；
      游戏场景（Level1）未被改动。

## 三、已知未验证 / 明确不承诺

- `scene:create-prefab` 在 3.8.6 上的实际表现（官方 FAQ 有此调用；
  PolicyLayer 称 3.8.8 实测通过；cocos-mcp-kit 称其在 3.8.x 上 brittle；
  funplay MCP 建议改用场景进程序列化）。本扩展对此的应对是“发送后轮询 +
  文件校验 + 失败即停”，不是“假定成功”。
- 场景脚本异步方法（`createModelNode` 内的 `loadAny` / `createNode`）
  能否被 `execute-scene-script` 桥正确 await，由试跑第 1 次运行揭示；
  若桥不 await，试跑会在该步失败，改走全手动回退。
- GLB 主资源在 3.8 下到底走 `createNode` 还是 `instantiate` 分支，
  由试跑日志里的“经 createNode / instantiate”字样揭示；两支都已写好。
- 29 个 Prefab 的包体增量、Draw Call、真机表现不在本扩展验证范围内。
- `.meta` 结构假设未经真实文件核对：Linux 端测试工程与目标工作区内一个
  `.glb.meta` 都没有，扩展按“顶层 uuid、subMetas 对象、子资产键为 @<5位> 形、
  每项含字符串 uuid”假设写校验，结构不符即返回“无法判定”并停止。首次
  Windows 试跑须把真实 `.meta` 内容留证，核对假设后再决定是否修订扩展。
- 名称核对只作报告项：子资产键是 @hash 形式、GLB 内部节点名与文件名未必相同，
  脚本不凭名称放行、也不凭名称否决；引用网格是否正确最终由人工确认步骤核对。
- 校验只认 `_mesh` 字段下的网格引用；Prefab 若以其他字段挂网格，校验会报
  “找不到网格引用”或“无法判定”，须人工核对后修订扩展。
- 预览组装不是游戏接线：预览场景摆得对 ≠ 游戏里已换上模型；运行时接线
  另见 `runtime-wiring/`，须 ChatGPT 审核通过 + 用户明确批准后才实施。
- 样板图对照的差距（浮岛 B/C 交叠、弹簧底座埋入、终点旗已由线 A 修正为 v2 三角旗（待 ChatGPT 审核）、下方空天、远山裁切、G1 接缝、星星无光晕、羊脸不可读）原样保留，
  不得写成已达到；终点旗形状与弹簧底座的修正属线 A，不在本扩展改动范围。
