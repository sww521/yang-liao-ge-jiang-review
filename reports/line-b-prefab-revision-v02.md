# 线 B · Prefab 自动化扩展修订 v0.2.0

> 任务：Prefab 扩展修订 v0.2.0（ChatGPT 复审跟进 · 线 B）
> 日期：2026-12-11
> 基线：v0.1.0（`hidden_files/v21-prototype-2026-12-11/prefab-auto/`）
> 修订版：v0.2.0（`hidden_files/prefab-auto-v02-2026-12-11/`）
> 状态：**只经过静态检查，未在 Cocos Creator 3.8.6 上验证**（见 §5）

## 证据分级

- **[已确认]**：`node --check` 通过、SHA-256 核对、grep 核对、Mock 冒烟测试 10/10 通过（见 §2、§3）。
- **[静态推断]**：代码审查得出的结论（如“无静默失败”“锁必释放”），未经编辑器运行证实。
- **[待验证]**：一切须在 Cocos Creator 3.8.6 上验证的事项（见 §5），须 ChatGPT 审核同意后由用户在 Windows 上试跑。

## 0. 交付物与布局说明

| 文件 | v0.1.0 | v0.2.0 |
|---|---|---|
| `ylgj-prefab-auto/main.js` | 442 行 | 563 行（修订） |
| `ylgj-prefab-auto/scene.js` | 138 行 | 138 行（**未动**，SHA 与 v0.1.0 逐字节一致） |
| `ylgj-prefab-auto/package.json` | `version 0.1.0` | `version 0.2.0`（菜单 ③ 文案同步改） |
| `README-windows.md` | 180 行 | 203 行（修订） |
| `checklist.md` | 83 行 | 112 行（修订） |

布局说明（与任务描述有一处出入，特此记录）：任务称五份原件都在
`prefab-auto/ylgj-prefab-auto/` 内，实际核查发现 `README-windows.md` 与
`checklist.md` 在 v0.1.0 中位于 `prefab-auto/`（扩展目录的上一级），扩展目录内
只有 `main.js` / `scene.js` / `package.json` 三个文件。v0.2.0 **沿用 v0.1.0 的
实际布局**，未擅自把文档挪进扩展目录：

```
hidden_files/prefab-auto-v02-2026-12-11/
├── README-windows.md            # 修订版操作说明
├── checklist.md                 # 修订版验证清单
└── ylgj-prefab-auto/            # 扩展本体（拷进工程 extensions/ 的文件夹）
    ├── package.json             # version 0.2.0
    ├── main.js                  # 修订版主进程
    └── scene.js                 # 与 v0.1.0 逐字节一致
```

边界遵守：只复制并修订了上述目录，未访问正式工程、未修改测试工程、
未覆盖 V2.0/V2.1、未创建 Prefab、未运行 Creator、未执行 Windows 操作、未推送仓库。

## 1. 逐项差异

### 修订 1 — 正式工程保护改为严格白名单（fail-closed）

- **文件**：`ylgj-prefab-auto/main.js`
- **位置**：常量 `main.js:42`；`projectGuard()` `main.js:87-106`；头注释 `main.js:13-16`
- **改前**（v0.1.0）：
  - `const FORMAL_PROJECT_DIR = 'yang-liao-ge-jiang-v2';`（黑名单常量）
  - `projectGuard()` 只拦目录名恰好等于 `yang-liao-ge-jiang-v2` 的工程；
    `Editor.Project.path` 为空时 `path.basename('')` 得 `''`，不命中黑名单，
    **直接放行**。
- **改后**（v0.2.0）：
  - `const ALLOWED_PROJECT_DIR = 'yang-liao-ge-jiang-v2-sheep-test';`（白名单常量）
  - `projectGuard()` 改为三段 fail-closed：
    1. 读 `Editor.Project.path` 抛错 → 拒绝（“读取当前工程路径失败……拒绝运行”）；
    2. 路径为空 → 拒绝（“当前工程路径为空，无法确认工程身份（fail-closed）”）；
    3. `path.basename()` 与白名单不精确相等 → 拒绝（报错写明实际目录名与白名单名）。
  - 仅目录名恰好等于 `yang-liao-ge-jiang-v2-sheep-test` 时放行，日志为
    `当前工程：<路径>（白名单校验通过）`。
- **调用点覆盖**：`projectGuard()` 的全部三个调用点都在白名单函数内，无需逐点改——
  `trialRunImpl`（`main.js:387`）、`batchRunImpl`（`main.js:422`）、
  `fromSceneNodeImpl`（`main.js:478`，在禁用检查之后，见修订 5）。
  `resetTrial`（只删扩展目录内的标记文件，不碰工程）未加守门，见 §4 风险说明。
- **影响**：正式工程、任意其他工程、未打开工程、路径读取异常时一律拒绝运行；
  测试工程改名/复制后目录名变化会被误拒（见 §4）。

### 修订 2 — 模块级运行锁

- **文件**：`ylgj-prefab-auto/main.js`
- **位置**：锁实现 `main.js:58-75`（`runningMethod` / `acquireLock` / `releaseLock` /
  `withLock`）；包装入口 `trialRun` `main.js:385`、`batchRun` `main.js:420`、
  `fromSceneNode` `main.js:472`
- **改前**（v0.1.0）：无锁。运行中重复点击菜单会并发跑两份流程。
- **改后**（v0.2.0）：
  - 模块级变量 `runningMethod`（`null` = 空闲，否则为正在运行的方法名）。
  - `acquireLock(methodName)`：已在运行则记 `error('正在运行，请等待本次结束
    （当前运行：X，新请求：Y 已拒绝）。')` 并返回 `false`；否则置锁返回 `true`。
  - `withLock(methodName, fn)`：`try { await fn(); } finally { releaseLock(); }`——
    成功/失败/抛错都释放锁。
  - 三个菜单方法改为薄包装（原实现改名为 `*Impl`，逻辑未动）：
    `trialRun() { await withLock('trialRun', trialRunImpl); }` 等。
- **影响**：重复点击直接提示等待，不再并发；`finally` 保证锁必释放。
  `resetTrial` 是同步瞬时操作（只删一个标记文件，无 `await`），不进锁，
  代码注释已说明原因。

### 修订 3 — `verifyPrefabFile` 异常兜底，杜绝无报告的静默失败

- **文件**：`ylgj-prefab-auto/main.js`
- **位置**：
  - `readFileSync` 兜底：`main.js:161-168`
  - `verifyPrefabFileSafe()`：`main.js:195-201`
  - `createOnePrefab` 外层包装：`main.js:207-220`；内层改名
    `createOnePrefabInner(name, ctx)`：`main.js:221`
  - 临时节点登记：`main.js:265`（`ctx.nodeUuid = nodeUuid`）、
    `main.js:323`（清理后 `ctx.nodeUuid = null`）
  - `runList` 第二道网：`main.js:334-344`
  - 三处调用点改用 Safe 版：`main.js:240`（步骤 2）、`main.js:311`（步骤 6）、
    `main.js:524`（备用路径③，已禁用但代码保留）
- **改前**（v0.1.0 的三处缺口）：
  1. `main.js:122` 的 `readFileSync` 不在 `try/catch` 内（只有 `JSON.parse` 被包住），
     读失败会抛错；
  2. `createOnePrefab` 步骤 2 与步骤 6 的两次 `verifyPrefabFile` 调用均无 `try/catch`；
  3. `runList` 对 `createOnePrefab` 调用无 `try/catch`，抛错会跳过清理与
     `last-run.json` 写入。
- **改后**（v0.2.0，三层兜底）：
  1. `verifyPrefabFile` 内 `readFileSync` 包进 `try/catch`，抛错返回
     `{ ok: false, reason: '读取 Prefab 文件失败：…' }`；
  2. 新增 `verifyPrefabFileSafe()`：任何未预期抛错都转为结构化失败对象，绝不向外抛；
     全部三个调用点改用 Safe 版，直接调 `verifyPrefabFile` 的只剩 Safe 内部一处
     （`main.js:197`）；
  3. `createOnePrefab` 改为外层包装 + 内层实现：内层任何未预期抛错都走
     “记 `error` → 尽力 `cleanupSceneNode(ctx.nodeUuid)` → 返回结构化失败”，
     再由 `runList` 写进 `last-run.json`；
  4. `runList` 对每次 `createOnePrefab` 调用加 `try/catch`（第二道网）：万一仍有
     抛错漏网，合成一条失败记录、记日志、继续写报告，绝不静默跳过。
- **影响**：任何单点异常都以“失败记录 + 运行报告”的形式可见；临时节点在抛错路径上
  也会被尽力清理（`ctx.nodeUuid` 登记制）。残留边界见 §4。

### 修订 4 — 批量开始前重新验证 ground-v4 Prefab

- **文件**：`ylgj-prefab-auto/main.js`
- **位置**：`batchRunImpl` 开头，`main.js:428-454`
- **改前**（v0.1.0）：批量只查 `trial-passed.json` 标记存在与否，不验证标记对应的
  Prefab 是否还在、是否被替换过。
- **改后**（v0.2.0）：标记存在后、跑批量前依次做四项检查，任一不符都拒绝批量并提示
  重跑试跑 ①：
  1. 标记内必须有 `prefabUuid`（无则报“标记损坏或为旧版”）；
  2. 重查 `asset-db`，`db://assets/resources/level1/ground-v4.prefab` 必须存在且有 uuid
     （无则报“可能已被删除或工程已更换”）；
  3. 当前 uuid 必须与标记内记录的 uuid 一致（不一致报“可能已被重新生成或替换”，
     并同时打印标记值与当前值）；
  4. 再用 `verifyPrefabFileSafe` 对磁盘文件复核一次（失败报具体原因）。
  - 全部通过才记 `批量前复核通过……` 并开始批量。
- **影响**：试跑后 Prefab 被删、被重建、被替换、文件损坏时，批量会被挡下而不是
  带着失效的前提继续跑；用户须重跑试跑重建标记。

### 修订 5 — 备用路径③（从场景节点生成）暂时禁用

- **文件**：`ylgj-prefab-auto/main.js`（`main.js:43`、`main.js:472-478`）、
  `ylgj-prefab-auto/package.json`（菜单 ③ 文案）、`README-windows.md` §4、
  `checklist.md`（设计保证新增项 + 待验证项改写）
- **改前**（v0.1.0）：菜单 ③ 可直接运行，且存在四项已知缺口——无试跑门控、
  无失败即停、已存在 Prefab 跳过时不校验、无运行报告。
- **改后**（v0.2.0）：
  - `main.js:43`：`const FROM_SCENE_NODE_DISABLED = true;`
  - `fromSceneNodeImpl`（`main.js:473`）首行即检查该常量：为 `true` 时记
    `error('备用路径③（从场景节点生成）已禁用，须另行批准后才可启用。
    本版本请走主路径①试跑 + ②批量，或走 README-windows.md §6 全手动创建。')`
    并直接返回，**不执行任何操作**（不调场景脚本、不调 `scene:create-prefab`、
    不写报告；Mock 测试证实零 `Editor.Message` 调用，见 §2）。
  - 仍经 `withLock` 加锁（与主路径同一把锁），禁用检查在 `projectGuard()` 之前——
    点 ③ 时先报“已禁用”，不报工程拒绝（两种提示都不执行操作，无安全差别）。
  - 菜单文案改为 `③ 从场景节点生成 Prefab（已禁用，须另行批准）`。
    说明：Creator 扩展菜单 contribution 没有“置灰”字段，故采用“点击即提示”方案，
    菜单项本身仍可见、可点。
  - 功能实现代码与 `findNodesByNames`（`scene.js`）全部保留，未删除；其中唯一的
    `verifyPrefabFile` 调用已同步换成 Safe 版（`main.js:524`）。
  - 文档：README §4 整节改写为禁用说明（含四项缺口清单与“须另行批准、补齐后才能
    启用”）；README §5 两处“改走备用路径③”改为全手动回退；checklist 备用路径待验证项
    改写为“本版本已禁用，不验证启用效果”。
- **影响**：备用路径彻底不可用，全自动失败时只剩全手动回退（README §6）；
  重新启用须另行批准并补齐四项缺口（见 §4）。

### 修订 6 — 修正文档过度承诺

- **文件**：`README-windows.md`（180 → 203 行）、`checklist.md`（83 → 112 行）
- **逐处对照**：

| 位置 | 改前（v0.1.0 过度承诺 / 无效表述） | 改后（v0.2.0） |
|---|---|---|
| README 铁律 1（`:14-17`） | “检测到正式工程目录名会直接拒绝运行” | 白名单语义：只允许目录名恰好等于 `yang-liao-ge-jiang-v2-sheep-test`；目录名不符、路径为空或读取失败时一律拒绝（fail-closed） |
| README §1 菜单（`:48`） | ③“从场景节点生成 Prefab（手动拖入备用）” | ③“（已禁用，须另行批准——点它只会提示，不执行任何操作，见 §4）” |
| README §2 预期日志（`:62`） | `当前工程：<测试工程路径>` | 增加 `（白名单校验通过）`，与代码 `main.js:104` 一致 |
| README §3（`:94-96`） | 未说明批量前会重验 | 增加：批量开始前重验试跑 Prefab（asset-db 存在 + uuid 与标记一致 + 文件复核），不符拒绝批量 |
| README §4（整节） | 备用路径③操作步骤（可用） | 整节改写为“本版本已暂时禁用”，列四项缺口，注明代码保留、须另行批准 |
| README §5“场景脚本创建模型节点失败”行 | “改走备用路径③（手动拖入）” | “备用路径③本版本已禁用，改走全手动回退（§6）” |
| README §5 超时行 | “若已生成且双击能打开，属查询时序问题，删除试跑标记重跑一次即可；若确实没生成，改走备用路径③” | “直接重跑试跑即可（注意：超时失败时试跑标记根本还没写入，不存在‘删除试跑标记重跑’的操作，不要删标记）；若确实没生成，改走全手动回退（§6）。备用路径③本版本已禁用。” |
| README §5（新增 3 行） | 无 | 批量重验三类拒绝、运行锁提示、备用路径③禁用提示的说明与处理 |
| README §7 审计 | “锁：试跑……”“不做的事：……不碰正式工程” | 增加运行锁、批量前重验、异常兜底无静默失败、备用路径③禁用四条；“不碰正式工程”改为“不在白名单外工程运行”；安全门改为白名单表述 |
| README 头注（`:7-9`） | v0.1.0 | v0.2.0 + 改动清单 + “只经过静态检查，未在 Creator 3.8.6 上验证” |
| checklist 头注 | v0.1.0 | v0.2.0 + “修订只经过静态检查，同样未在 Windows 验证” |
| checklist“逐个校验”项 | “逐个校验，坏 Prefab 不当通过” | 增加限定“（仅主路径①②；备用路径③本版本已禁用）”及缺口说明 |
| checklist“正式工程拒绝运行”项 | 黑名单表述 | 改写为“白名单安全门”项（fail-closed 三段 + 证据 `projectGuard`） |
| checklist 设计保证（新增 4 项） | 无 | 运行锁、异常兜底无静默失败、批量前重验试跑 Prefab、备用路径③禁用 |
| checklist“批量其余 7 个”待验证项 | 只写逐个生成校验 | 增加批量前重验的前提说明 |
| checklist“备用路径可用”待验证项 | “手动把 GLB 拖进场景后，菜单 ③ 能按名找到节点并生成 Prefab” | 改写为“备用路径③已禁用（本版本不验证启用效果）”：点 ③ 只提示、不执行 |
| checklist §三 | “若桥不 await……改走备用路径 ③” | “改走全手动回退（备用路径③本版本已禁用）” |

## 2. 静态检查结果

### 2.1 `node --check` 与 JSON 解析（通过）

在 v0.2.0 交付目录执行：

```
$ cd hidden_files/prefab-auto-v02-2026-12-11/ylgj-prefab-auto
$ node --check main.js && echo "main.js: OK"
main.js: OK
$ node --check scene.js && echo "scene.js: OK"
scene.js: OK
$ node -e "const p=JSON.parse(require('fs').readFileSync('package.json','utf8')); console.log('package.json: JSON OK, version=' + p.version + ', name=' + p.name)"
package.json: JSON OK, version=0.2.0, name=ylgj-prefab-auto
```

### 2.2 全文件 grep 核对（通过，含两处假阳性说明）

```
$ grep -rEn "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}" main.js scene.js package.json
无匹配（通过）——无硬编码 UUID；全部 uuid 均来自运行时 asset-db / 场景脚本返回值。

$ grep -n "writeFileSync\|unlinkSync" main.js
349: fs.writeFileSync(path.join(__dirname, REPORT_FILE), ...)   # 只写 last-run.json
364: fs.writeFileSync(path.join(__dirname, MARKER_FILE), ...)   # 只写 trial-passed.json
540: fs.unlinkSync(file);                                       # resetTrial 删标记文件
——无手写 .prefab / .meta：写文件调用只写扩展目录内的运行报告与试跑标记，
   不往 assets/ 写任何文件；.prefab 内容一律由编辑器生成。

$ grep -n "FORMAL_PROJECT_DIR" main.js scene.js package.json
无 FORMAL_PROJECT_DIR（通过）——黑名单常量已删除，无代码层残留。
$ grep -n "yang-liao-ge-jiang-v2" main.js scene.js package.json
main.js:14:  yang-liao-ge-jiang-v2-sheep-test，...（白名单，头注释）
main.js:42:  const ALLOWED_PROJECT_DIR = 'yang-liao-ge-jiang-v2-sheep-test';（白名单常量）
main.js:85:  // ...原 v0.1.0 黑名单（只拦 yang-liao-ge-jiang-v2、...
——裸串 `yang-liao-ge-jiang-v2`（正式工程名）仅出现在 `main.js:85` 的注释里，
   说明被废除的 v0.1.0 行为，不是可执行的黑名单逻辑。

$ grep -n "replaceAll\|\.at(\|node:" main.js scene.js
main.js:20-21: 注释（声明“不用 node: 前缀、不用 replaceAll / Array.at”）
scene.js:47,55: `resolve({ node: node, via: 'createNode' })` 中的对象键 `node:`
——两处均为假阳性：无 `node:` 模块前缀、无 `replaceAll`、无 `Array.at` 调用。
   兼容编辑器内置 Node 14～20 的约束未破。

$ grep -n "verifyPrefabFile(" main.js
156: function verifyPrefabFile(name, glbUuid) {   # 定义
197: return verifyPrefabFile(name, glbUuid);      # 仅在 verifyPrefabFileSafe 内部调用
——全部三个业务调用点（240 / 311 / 524）与批量重验点（447）均已改用 Safe 版。

$ grep -n "projectGuard()" main.js
387: trialRunImpl / 422: batchRunImpl / 478: fromSceneNodeImpl
——三个菜单入口全部覆盖白名单守门（定义见 87 行）。
```

### 2.3 Mock 冒烟测试（补充证据，非 Creator 验证）

为验证新增分支的逻辑，在 `/tmp/prefab-v02-mock/`（v0.2.0 扩展目录的副本，
交付目录未动）上用桩 `Editor` 跑了 10 项冒烟测试，**10/10 通过**：

| 编号 | 场景 | 结果 |
|---|---|---|
| T1 | 白名单放行测试工程（`yang-liao-ge-jiang-v2-sheep-test`） | 通过 |
| T2 | 正式工程名（`yang-liao-ge-jiang-v2`）拒绝 | 通过 |
| T3 | 空路径拒绝（v0.1.0 会放行的缺口） | 通过 |
| T4 | 读取路径抛错拒绝 | 通过 |
| T5 | 运行锁：并发第二次点击被拒，结束后锁释放、可再次进入 | 通过 |
| T6 | 备用路径③禁用：只提示，零 `Editor.Message` 调用 | 通过 |
| T7 | 批量重验通过（uuid 一致 + 文件复核）→ 进入批量，失败即停且写 `last-run.json` | 通过 |
| T8 | 批量重验 uuid 不一致 → 拒绝批量 | 通过 |
| T9 | 批量重验 asset-db 里找不到试跑 Prefab → 拒绝批量 | 通过 |
| T10 | 标记内无 uuid → 拒绝批量 | 通过 |

说明：Mock 只能证明新增分支的控制流按预期走，**不能证明** `scene:create-prefab`
在 3.8.6 上生效、`execute-scene-script` 能 await 异步方法、Windows 路径下的
白名单表现等——这些仍属待验证（§5）。Mock 副本与交付目录的 `diff -r` 仅差
Mock 运行自身生成的 `last-run.json` / `trial-passed.json`（在 `/tmp` 副本内），
交付目录干净、无运行残留文件。

## 3. SHA-256 对照表

复制前记录的 v0.1.0 SHA，修订完成后重新计算核对：**五份原件 SHA 与复制前记录
逐字节一致，v0.1.0 未变**（另用 `cmp` 核对 `scene.js`，v0.2.0 与 v0.1.0 逐字节一致；
v0.1.0 目录 mtime 仍为 2026-12-10，未被写入）。

| 文件 | v0.1.0 SHA-256 | v0.2.0 SHA-256 | 是否变化 |
|---|---|---|---|
| `README-windows.md` | `a3ec6704…9b138` | `3615e9bc…d8db` | 变化（修订） |
| `checklist.md` | `31b9f938…fbecb13` | `28a9df1c…5c8c9` | 变化（修订） |
| `ylgj-prefab-auto/main.js` | `96565a93…3fb0` | `9a420068…71f1` | 变化（修订） |
| `ylgj-prefab-auto/scene.js` | `85587b1f…3f5a1b` | `85587b1f…3f5a1b` | **未变** |
| `ylgj-prefab-auto/package.json` | `d6dd295a…5afe` | `1a4fb5ac…6c9` | 变化（版本 + 菜单文案） |

完整 SHA-256：

```
v0.1.0（hidden_files/v21-prototype-2026-12-11/prefab-auto/）
a3ec67046dae6916701090d99be7be903b851f0e02a403e1595ef96c02b9b138  README-windows.md
31b9f938d59a8bed4023a847092e44955c7d9094f357528fc177d4ce0fbecb13  checklist.md
96565a9367745240a246331da063f987faaf1d1b345f4d432914a584999b3fb0  ylgj-prefab-auto/main.js
85587b1f1e238444f29bae50ac6ed7ace0c8561d60c24f1015324e9d1c3f5a1b  ylgj-prefab-auto/scene.js
d6dd295a6086327ede1b7ffbfd393b4bc339dc908d6f9ef4155521a54cce5afe  ylgj-prefab-auto/package.json

v0.2.0（hidden_files/prefab-auto-v02-2026-12-11/）
3615e9bc4eef135e028d7726518aefe5a568e0c2a1fac9d536f623bd3270d8db  README-windows.md
28a9df1c66af2458f99d8aa24decba3807664a799cc15b6f3cab40be6675c8c9  checklist.md
9a420068da7d02f19979f572b3559bdd042e524beaa29968aa268a8f33b371f1  ylgj-prefab-auto/main.js
85587b1f1e238444f29bae50ac6ed7ace0c8561d60c24f1015324e9d1c3f5a1b  ylgj-prefab-auto/scene.js
1a4fb5ac2f6589dd7c6784466ebca27ab240f120093bd79cfba39db88617fcb9  ylgj-prefab-auto/package.json
```

核对命令：`sha256sum`（复制前、修订后各一次）+ `diff -r`（v0.1.0 与 v0.2.0
目录，仅上述 4 个文件不同）+ `cmp`（`scene.js` 逐字节一致）。

## 4. 风险说明（修订本身引入的新风险）

1. **白名单误拒——测试工程改名/复制后会被拒绝。** 白名单是目录名精确相等匹配：
   测试工程文件夹一旦改名（如加后缀 `-2`、复制后改名）、或在另一台机器上用了
   不同目录名，扩展会拒绝运行并报“不是白名单测试工程”。处理：把目录名改回
   `yang-liao-ge-jiang-v2-sheep-test`，或改 `ALLOWED_PROJECT_DIR` 常量——
   **改常量须重新审核**，不得自行改了就用。另：若某 Creator 版本的
   `Editor.Project.path` 读不到/字段变化，fail-closed 会导致扩展在所有工程都
   拒绝运行（这是 fail-closed 的代价，属预期行为，需人工确认字段可用）。
2. **批量重验可能挡住正常批量。** 试跑通过后，若人工删除/重建了 `ground-v4.prefab`
   （uuid 变化）、或 `asset-db` 查询偶发失败（`queryAssetInfo` 返回 `null` 会被
   当作“不存在”），批量会被拒绝，须重跑试跑重建标记。提示文案已写明原因与处理，
   但用户初次遇到时可能困惑——试跑时请按 README §5 对照日志处理，不要手动改
   `trial-passed.json` 里的 uuid。
3. **运行锁是内存态。** 锁存在模块变量里，编辑器重启/扩展重载即清零，无持久化残留，
   不会“锁死”。反之：若编辑器进程在运行中崩溃，锁随进程消失，也无残留问题。
4. **备用路径禁用后只剩全手动回退。** 全自动（①②）失败时，本版本没有可用的
   半自动备用路，只能走 README §6 全手动创建 8 个 Prefab。重新启用 ③ 须另行批准，
   且启用前必须先补齐四项缺口（试跑门控、失败即停、已存在跳过时校验、运行报告）——
   当前保留的代码仍带有这些缺口，**改 `FROM_SCENE_NODE_DISABLED = false` 即启用是
   不安全的**，不得只改常量就用。
5. **异常兜底的残留边界（静态推断，未验证）。**
   - 外层兜底清理依赖 `ctx.nodeUuid`：抛错发生在节点创建前则无节点可清；
     抛错发生在步骤 7 清理后则 `ctx.nodeUuid` 已置 `null`，不再重复清理。
   - 若兜底清理本身失败（`cleanupSceneNode` 内部已 `try/catch`，只记 `warn`），
     临时节点可能残留，需按 README 回退步骤人工删除（warn 文案已说明）。
   - `runList` 写 `last-run.json` 本身失败时只记 `warn`（v0.1.0 既有行为，未改）；
     若磁盘不可写，报告缺失，失败仍可见于 Console 日志。
6. **`resetTrial` 未加白名单守门与运行锁。** 它只删扩展目录内的 `trial-passed.json`，
   不读工程路径、不调编辑器接口、不碰 `assets/`，且是同步瞬时操作，故未加。
   影响：即使在白名单外工程点 ④，也只会删掉该扩展安装目录下的标记文件——
   该操作本身不产生 Prefab、不改工程，风险可接受；如审核方要求一律守门，
   可在 `resetTrial` 开头补 `projectGuard()`（一行改动）。
7. **禁用检查在守门之前。** 点菜单 ③ 时先报“已禁用”，不报工程拒绝；两种提示都
   不执行任何操作，无安全差别，仅提示文案不同。

## 5. 未验证事项（必须标注）

**本修订只经过静态检查（`node --check`、grep 核对、Mock 冒烟测试），
未在 Cocos Creator 3.8.6 上验证。** 以下事项须 ChatGPT 审核同意后，
由用户在 Windows 上按 `checklist.md` 逐项试跑验证，通过前不得声称“已验证可用”：

- 白名单守门在 Windows 真实工程路径下的表现（路径分隔符、大小写、尾部斜杠）；
- 运行锁在编辑器菜单重复点击下的实际表现；
- `verifyPrefabFile` 兜底路径在真实磁盘错误下的表现；
- 批量前重验四项检查在真实 `asset-db` 下的表现；
- 菜单 ③ 点击提示的实际表现（菜单文案、Console 提示）；
- 以及 v0.1.0 遗留的全部待验证项（`scene:create-prefab` 在 3.8.6 上是否生效、
  `execute-scene-script` 是否 await 异步方法、GLB 走 `createNode` 还是
  `instantiate` 分支等，见 `checklist.md` §二、§三）。

## 6. 回退方案（回到 v0.1.0）

v0.1.0 原件未动，回退不需要修复，只需弃用 v0.2.0 目录：

1. 删除 v0.2.0 目录：
   `rm -rf hidden_files/prefab-auto-v02-2026-12-11/`
   （如已把 v0.2.0 拷进工程 `extensions/`，一并删除
   `<测试工程>/extensions/ylgj-prefab-auto/` 内的 v0.2.0 副本；注意不要误删
   已生成的 Prefab——Prefab 在 `assets/resources/level1/` 下，与扩展目录无关。）
2. 用 v0.1.0 目录恢复（如需继续用 v0.1.0）：
   `cp -a hidden_files/v21-prototype-2026-12-11/prefab-auto/ylgj-prefab-auto/ <测试工程>/extensions/ylgj-prefab-auto/`
   并把 `hidden_files/v21-prototype-2026-12-11/prefab-auto/README-windows.md` /
   `checklist.md` 作为配套文档使用。
3. SHA 核对（确认恢复的是原件）：
   ```
   sha256sum <测试工程>/extensions/ylgj-prefab-auto/main.js
   # 应为 96565a9367745240a246331da063f987faaf1d1b345f4d432914a584999b3fb0
   sha256sum <测试工程>/extensions/ylgj-prefab-auto/package.json
   # 应为 d6dd295a6086327ede1b7ffbfd393b4bc339dc908d6f9ef4155521a54cce5afe
   # 且 package.json 内 version 应为 0.1.0
   ```
   任一 SHA 不符即停止，不要使用该副本。
4. 已生成的 Prefab 不受回退影响：回退只换扩展代码，不删 `assets/` 内的 Prefab；
   但 v0.2.0 的试跑标记/运行报告（`trial-passed.json` / `last-run.json`）在
   v0.2.0 扩展目录内，随目录删除而消失——回退后如需批量，须用 v0.1.0 重跑试跑
   重建标记（v0.1.0 无批量前重验，标记存在即放行）。

## 7. 阻塞 / 未完成项

- 无阻塞。六项修订全部完成，静态检查与 Mock 冒烟测试通过，v0.1.0 未变。
- 未完成（按任务边界，不在本轮做）：Windows Creator 实测（须 ChatGPT 审核同意后
  由用户试跑）；备用路径③四项缺口的补齐与重新启用（须另行批准）。
