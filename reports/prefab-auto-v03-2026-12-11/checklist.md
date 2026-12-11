# Prefab 自动化扩展 · 验证清单

> 扩展：`ylgj-prefab-auto` v0.3.0（Creator 3.8.6 原型）
> 验证方式分两类：**[设计保证]**（代码审查可证，不依赖编辑器运行），
> **[待 Windows 验证]**（必须在用户 Windows 编辑器上实测通过才算数）。
> 本机无 Creator，**以下没有任何一项是在本机验证过的**。
> v0.3.0 修订（完整规范化绝对路径登记、Prefab 校验加强、试跑标记两段式）
> 只经过静态检查（`node --check`）与 Mock 冒烟测试，同样未在 Windows 验证。
> v0.2.0 的六项修订全部保留，其中目录名白名单已升级为完整路径登记。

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
      （备用路径③的“已存在跳过时不校验”是上轮发现的缺口，该路径本版本已禁用，
      不适用本条。）
- [x] **[设计保证] 登记路径安全门：只允许登记的测试工程完整路径，余者一律拒绝（fail-closed）。**
      `Editor.Project.path` 经规范化（`path.normalize`、统一分隔符、折叠连续
      分隔符、去尾部斜杠、转小写后比较）必须等于登记值
      `D:\桌面文件\yang-liao-ge-jiang-v2-sheep-test-v1.1.4\yang-liao-ge-jiang-v2-sheep-test`；
      路径为空、读取失败、规范化失败、不是 Windows 绝对路径、与登记值不匹配时
      一律拒绝运行。v0.2.0 的目录名白名单已删除，无残留。
      证据：`main.js` 的 `projectGuard` 与 `normalizeProjectPathForCompare`
      （`ALLOWED_PROJECT_PATHS`）。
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
- [x] **[设计保证] 试跑标记两段式：脚本永不自动写试跑通过标记。**
      试跑脚本校验通过只写 `trial-pending.json`（待确认记录，含
      `humanConfirmed: false`）；人工在 Creator 内打开 Prefab 检查通过后，
      点菜单 ⑤ 才写 `trial-passed.json`（含 `humanConfirmed: true` 与确认时间）；
      批量先查标记存在，再查 `humanConfirmed` 为真，否则拒绝。
      菜单 ④ 同时清除标记与待确认记录。
      证据：`main.js` 的 `writeTrialPending` / `writeTrialMarkerFromPending` /
      `confirmTrialImpl` / `batchRunImpl` 开头 / `resetTrial`。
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
- [ ] **[待 Windows 验证] 试跑 1 个脚本校验通过。**
      `ground-v4` 走完“GLB uuid → 临时节点已创建 → Prefab 已生成 →
      文件校验通过 → 临时节点已删除”全程，日志以“试跑脚本校验通过”结尾，
      `trial-pending.json` 与 `last-run.json` 已生成，`trial-passed.json`
      尚未生成（脚本永不自动写标记）。
- [ ] **[待 Windows 验证] 试跑 Prefab 强制人工检查通过，并点菜单 ⑤ 确认。**
      双击 `assets/resources/level1/ground-v4.prefab` 进入 Prefab 编辑模式，
      模型完整显示、无缺失引用报错；确认引用网格正确（对照日志与
      `last-run.json` 里的网格所属节点名）；Hierarchy 无残留临时节点；
      两张截图已留证（Prefab 编辑模式画面、Console 试跑通过日志）。
      做完后点菜单 ⑤，Console 出现“人工确认已记录”，`trial-passed.json`
      已生成且内含 `humanConfirmed: true`，`trial-pending.json` 已删除。
- [ ] **[待 Windows 验证] 登记路径安全门在 Windows 真实路径下表现正确。**
      用登记的完整路径打开测试工程可运行；用不同大小写、斜杠方向、尾部
      斜杠打开同一工程仍可运行；打开其他路径的工程（正式工程、改名后的
      测试工程、UNC 路径、8.3 短文件名路径）时扩展拒绝运行。
- [ ] **[待 Windows 验证] 批量其余 7 个全部通过。**
      批量开始前扩展先查人工确认的试跑标记（无标记或未经人工确认时拒绝），
      再重验试跑 Prefab（`asset-db` 存在 + uuid 与标记一致 + 文件复核），
      不符时拒绝批量并提示重跑试跑；通过后
      `floater-a-v4`、`crate-v4`、`floater-140`、`ground-140`、`ground-240`、
      `ground-360`、`ground-thin-240` 逐个生成并校验通过，无中途停下；
      逐个双击人工复核通过（含确认引用网格正确，截图留证）。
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
- `.meta` 结构假设未经真实文件核对：Linux 端测试工程与目标工作区内一个
  `.glb.meta` 都没有，扩展按“顶层 uuid、subMetas 对象、子资产键为 @<5位> 形、
  每项含字符串 uuid”假设写校验，结构不符即返回“无法判定”并停止。首次
  Windows 试跑须把真实 `.meta` 内容留证，核对假设后再决定是否修订扩展。
- 名称核对只作报告项：子资产键是 @hash 形式、GLB 内部节点名与文件名未必相同，
  脚本不凭名称放行、也不凭名称否决；引用网格是否正确最终由人工确认步骤核对。
- 校验只认 `_mesh` 字段下的网格引用；Prefab 若以其他字段挂网格，校验会报
  “找不到网格引用”或“无法判定”，须人工核对后修订扩展。
