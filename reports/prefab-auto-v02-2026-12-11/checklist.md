# Prefab 自动化扩展 · 验证清单

> 扩展：`ylgj-prefab-auto` v0.2.0（Creator 3.8.6 原型）
> 验证方式分两类：**[设计保证]**（代码审查可证，不依赖编辑器运行），
> **[待 Windows 验证]**（必须在用户 Windows 编辑器上实测通过才算数）。
> 本机无 Creator，**以下没有任何一项是在本机验证过的**。
> v0.2.0 修订（白名单安全门、运行锁、异常兜底、批量前重验、备用路径③禁用）
> 只经过静态检查（`node --check`），同样未在 Windows 验证。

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
      8 个 Prefab 目标路径均为 `db://assets/resources/level1/<名>.prefab`，
      与代码 `resources.load('level1/<名>', Prefab)` 的加载路径一一对应
      （不带扩展名）。
      证据：`main.js` 的 `GLB_NAMES` 与 `prefabUrl()`。
- [x] **[设计保证] 两段式流程（先试跑 1 个，再批量）。**
      菜单 ① 只做 `ground-v4`；通过才写 `trial-passed.json` 标记；
      菜单 ② 无标记直接拒绝；批量中一个失败即停，不继续连错。
      证据：`main.js` 的 `trialRun` / `batchRun` / `runList`。
- [x] **[设计保证] 逐个校验，坏 Prefab 不当通过（仅主路径①②；备用路径③本版本已禁用）。**
      每个 Prefab 查三项：asset-db 能查到 uuid、文件是合法 JSON、
      文件内含模型 uuid 引用；缺一项都算失败。
      已存在但校验失败的 Prefab 会被拒绝并提示人工删除，不会静默跳过。
      证据：`main.js` 的 `verifyPrefabFile` 与 `createOnePrefab` 第 2 步。
      （备用路径③的“已存在跳过时不校验”是上轮发现的缺口，该路径本版本已禁用，
      不适用本条。）
- [x] **[设计保证] 白名单安全门：只允许测试工程，余者一律拒绝（fail-closed）。**
      `Editor.Project.path` 的目录名必须恰好等于 `yang-liao-ge-jiang-v2-sheep-test`；
      目录名不符、路径为空或读取失败时一律拒绝运行。
      原 v0.1.0 黑名单（只拦 `yang-liao-ge-jiang-v2`、路径为空时放行）已废除。
      证据：`main.js` 的 `projectGuard`（`ALLOWED_PROJECT_DIR`）。
- [x] **[设计保证] 模块级运行锁：同时只跑一个菜单方法。**
      任一菜单方法运行中再次点击直接提示“正在运行，请等待本次结束”；
      运行结束（成功/失败/抛错）必释放锁（`finally` 语义）。
      证据：`main.js` 的 `acquireLock` / `releaseLock` / `withLock`，
      覆盖 `trialRun` / `batchRun` / `fromSceneNode` 三个入口。
      （`resetTrial` 是同步瞬时操作、无 `await`，不进锁。）
- [x] **[设计保证] 校验与创建异常兜底，无静默失败。**
      `verifyPrefabFile` 的 `readFileSync` 抛错返回结构化失败对象，不抛错；
      `createOnePrefab` 任何未预期抛错都走“清理临时节点 + 返回失败”，
      再由 `runList` 写进 `last-run.json`；`runList` 本身对每次调用也有兜底。
      证据：`main.js` 的 `verifyPrefabFileSafe`、`createOnePrefab` 外层包装、`runList`。
- [x] **[设计保证] 批量开始前重新验证试跑 Prefab。**
      批量先重查 `asset-db` 确认 `ground-v4` Prefab 存在，且 uuid 与
      `trial-passed.json` 标记内记录的一致，再用文件校验复核一次；
      不一致或不存在时拒绝批量，提示重跑试跑。
      证据：`main.js` 的 `batchRunImpl` 开头。
- [x] **[设计保证] 备用路径③暂时禁用，不得绕过试跑门控。**
      菜单 ③ 点击即提示“已禁用，须另行批准”，不执行任何操作；
      菜单文案已同步改成“已禁用，须另行批准”。代码与文档保留，未删除。
      证据：`main.js` 的 `FROM_SCENE_NODE_DISABLED` 与 `fromSceneNodeImpl` 开头、
      `package.json` 的菜单文案。
- [x] **[设计保证] 语法检查通过。**
      `node --check main.js`、`node --check scene.js` 通过；
      `package.json` 可被 `JSON.parse` 解析。
      （注意：这只是语法检查，不是运行验证。）

## 二、待 Windows 验证（用户在 Windows 编辑器上逐项打勾）

- [ ] **[待 Windows 验证] 扩展加载成功。**
      装进测试工程 `extensions/ylgj-prefab-auto/` 并启用后，
      菜单 **扩展 → YLGJ Prefab Auto** 出现 4 项，Console 无红色报错。
- [ ] **[待 Windows 验证] 场景脚本桥接通。**
      点 ① 试跑后不报 `场景脚本无响应`（即 `contributions.scene` 注册成功，
      `execute-scene-script` 能调通 `scene.js` 的方法）。
- [ ] **[待 Windows 验证] 试跑 1 个通过。**
      `ground-v4` 走完“GLB uuid → 临时节点已创建 → Prefab 已生成 →
      文件校验通过 → 临时节点已删除”全程，日志以“试跑通过”结尾，
      `trial-passed.json` 与 `last-run.json` 已生成。
- [ ] **[待 Windows 验证] 试跑 Prefab 能打开、模型完整（人工复核）。**
      双击 `assets/resources/level1/ground-v4.prefab` 进入 Prefab 编辑模式，
      模型完整显示、无缺失引用报错；Hierarchy 无残留临时节点。
- [ ] **[待 Windows 验证] 批量其余 7 个全部通过。**
      批量开始前扩展先重验试跑 Prefab（`asset-db` 存在 + uuid 与标记一致 +
      文件复核），不符时拒绝批量并提示重跑试跑；通过后
      `floater-a-v4`、`crate-v4`、`floater-140`、`ground-140`、`ground-240`、
      `ground-360`、`ground-thin-240` 逐个生成并校验通过，无中途停下；
      逐个双击人工复核通过。
- [ ] **[待 Windows 验证] 备用路径③已禁用（本版本不验证启用效果）。**
      点菜单 ③ 只在 Console 提示“已禁用，须另行批准”，不执行任何操作、
      不生成 Prefab、不改场景。待另行批准、补齐门控与校验后，才能重新启用
      并验证；全自动成功时此项标注“已禁用，未触发”。
- [ ] **[待 Windows 验证] 关闭重开工程后仍可使用。**
      关闭 Creator 再重开测试工程：8 个 Prefab 仍在
      `assets/resources/level1/` 下，双击能打开；有条件时跑一次
      `resources.load('level1/<名>', Prefab)` 验证加载成功。
      ——这是任务要求的最后一项，未做之前不得声称“已验证可用”。
- [ ] **[待 Windows 验证] 场景恢复原状。**
      试跑与批量结束后，场景里没有残留的临时节点；扩展未自动保存场景
      （场景的未保存提示如出现，须人工确认无残留后再决定）。

## 三、已知未验证 / 明确不承诺

- `scene:create-prefab` 在 3.8.6 上的实际表现（官方 FAQ 有此调用；
  PolicyLayer 称 3.8.8 实测通过；cocos-mcp-kit 称其在 3.8.x 上 brittle）。
  本扩展对此的应对是“发送后轮询 + 文件校验 + 失败即停”，不是“假定成功”。
- 场景脚本异步方法（`createModelNode` 内的 `loadAny` / `createNode`）
  能否被 `execute-scene-script` 桥正确 await，由试跑第 1 次运行揭示；
  若桥不 await，试跑会在该步失败，改走全手动回退（备用路径③本版本已禁用）。
- GLB 主资源在 3.8 下到底走 `createNode` 还是 `instantiate` 分支，
  由试跑日志里的“经 createNode / instantiate”字样揭示；两支都已写好。
- 8 个 Prefab 的包体增量、Draw Call、真机表现不在本扩展验证范围内。
