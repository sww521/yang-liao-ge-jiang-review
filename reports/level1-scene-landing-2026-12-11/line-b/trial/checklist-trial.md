# 单资产试验包 · 检查清单

> 试验扩展：`ylgj-scene-trial` v0.1.0（Creator 3.8.6）
> 验证方式分两类：**[设计保证]**（代码审查可证，不依赖编辑器运行），
> **[待 Windows 验证]**（必须在用户 Windows 编辑器上实测通过才算数）。
> 本机无 Creator，**以下没有任何一项是在本机验证过的**。
> 本试验包只经过静态检查（`node --check`），同样未在 Windows 验证。

## 一、设计保证（代码审查可证）

- [x] **[设计保证] 只做 ground-v4 一个资产。**
      资产表只有 `ground-v4`；布局表只有 6 个实例（G1×4、G5、G6）。
      证据：`main.js` 的 `GLB_NAMES`、`layout-trial.json`（6 实例）。
- [x] **[设计保证] 编辑器合法创建资源。**
      创建动作只调编辑器自身接口（`scene:create-prefab`）；不手写
      `.prefab` / `.scene` / `.meta` 文件，不拼 JSON。
      证据：`main.js`（`sendCreatePrefab`）、`scene.js` 全文无 JSON 拼接。
- [x] **[设计保证] UUID 由编辑器生成。**
      代码里不写任何 UUID 常量；GLB / 节点 / Prefab 的 uuid 全部来自
      运行时查询返回值。
- [x] **[设计保证] 试跑全流程（建 Prefab → 摆 6 实例 → 核对 → 回退演练）。**
      菜单 ① 走完 Prefab 创建、6 实例摆放、数量核对（应摆 6 个）、
      回退演练（拆除并核对无残留）全程；任一步失败即停，不写待确认记录。
      证据：`main.js` 的 `trialRunImpl`。
- [x] **[设计保证] 逐个校验，坏 Prefab 不当通过。**
      六项校验（asset-db uuid、cc.Prefab 数组、GLB 文件头、`.meta` 可读且
      主 uuid 一致、`_mesh` 引用指向该 GLB 且 `@sub` 是真实子资产、
      `__expectedType__` 含 Mesh）；缺一项都算失败，结构不符算“无法判定”
      同样失败即停。
      证据：`main.js` 的 `verifyPrefabFile` 等函数（与正式扩展 v0.4.0 同一份代码）。
- [x] **[设计保证] 登记路径安全门与排除检查。**
      只允许登记的测试工程完整路径；`level1/` 里出现 FX 预览件 / 羊 V2.1
      即拒绝运行；均为 fail-closed。
      证据：`main.js` 的 `projectGuard`、`preflightExcludedCheck`。
- [x] **[设计保证] 模块级运行锁。**
      同一时间只跑一个菜单方法；运行中再次点击直接提示等待；结束必释放锁。
      证据：`main.js` 的 `acquireLock` / `releaseLock` / `withLock`。
- [x] **[设计保证] 试跑标记两段式：脚本永不自动写通过标记。**
      脚本校验通过只写 `trial-pending.json`；人工检查后点菜单 ③ 才写
      `trial-passed.json`。
      证据：`main.js` 的 `writeTrialPending` / `writeTrialMarkerFromPending` /
      `confirmTrialImpl`。
- [x] **[设计保证] 预览组装只在专用预览场景里进行，游戏场景不动。**
      组装前核对当前场景名必须是 `level1-assembly-preview`，否则拒绝；
      组装根节点单一，重跑先删旧根节点再重摆；拆除时删整个根节点并核对无残留。
      证据：`main.js` 的 `assemblePreview`；`scene.js` 的 `placeAssembly` /
      `removeAssembly` / `verifyAssembly`。
- [x] **[设计保证] 语法检查通过。**
      `node --check main.js`、`node --check scene.js` 通过；
      `package.json`、`layout-trial.json` 可被 `JSON.parse` 解析。
      （注意：这只是语法检查，不是运行验证。）

## 二、待 Windows 验证（用户在 Windows 编辑器上逐项打勾）

- [ ] **[待 Windows 验证] 试验包加载成功。**
      装进测试工程 `extensions/ylgj-scene-trial/` 并启用后，
      菜单 **扩展 → YLGJ Scene Trial** 出现 4 项，Console 无红色报错。
- [ ] **[待 Windows 验证] 场景脚本桥接通。**
      点 ① 试跑后不报 `场景脚本无响应`（即 `contributions.scene` 对象形
      注册成功，`execute-scene-script` 能调通 `scene.js` 的方法）。
- [ ] **[待 Windows 验证] 试跑全流程通过。**
      ground-v4 走完“GLB uuid → 临时节点已创建 → Prefab 已生成 →
      文件校验通过 → 临时节点已删除 → 摆 6 实例 → 核对通过 → 回退演练通过”
      全程，日志以“试跑全流程通过”结尾，`trial-pending.json` 与
      `last-run.json` 已生成，`trial-passed.json` 尚未生成。
- [ ] **[待 Windows 验证] 6 实例核对通过。**
      试跑中途 Hierarchy 里 `Level1_Assembly_Preview` / `L2_Terrain` 下有
      6 个子节点；位置 G1×4 中心 x=200/600/1000/1400、G5 2200、G6 3320，
      底面 y=-60；四块 G1 平铺无重叠、无大缝；对照样板图 1/图 2 确认地面
      三层结构与配色一致；接缝是否明显如实记录。
- [ ] **[待 Windows 验证] 回退演练通过。**
      试跑结束时 `Level1_Assembly_Preview` 已消失、Hierarchy 无残留；
      Prefab 仍在 Assets 里；场景未被要求保存。
- [ ] **[待 Windows 验证] 试跑 Prefab 强制人工检查通过，并点菜单 ③ 确认。**
      双击 `assets/resources/level1/ground-v4.prefab` 进入 Prefab 编辑模式，
      模型完整显示、无缺失引用报错；确认引用网格正确；两张截图已留证。
      做完后点菜单 ③，Console 出现“人工确认已记录”，`trial-passed.json`
      已生成且内含 `humanConfirmed: true`，`trial-pending.json` 已删除。
- [ ] **[待 Windows 验证] 登记路径安全门在 Windows 真实路径下表现正确。**
      用登记的完整路径打开测试工程可运行；打开其他路径的工程时拒绝运行。
- [ ] **[待 Windows 验证] 关闭重开工程后仍可使用。**
      关闭 Creator 再重开测试工程：`ground-v4.prefab` 仍在，双击能打开。
      ——未做之前不得声称“已验证可用”。
- [ ] **[待 Windows 验证] 场景恢复原状。**
      试跑结束后，预览场景里没有残留的临时节点与组装根节点；
      游戏场景（Level1）未被改动。

## 三、已知未验证 / 明确不承诺

- `scene:create-prefab` 在 3.8.6 上的实际表现（官方 FAQ 有此调用；
  PolicyLayer 称 3.8.8 实测通过；cocos-mcp-kit 称其在 3.8.x 上 brittle）。
  本试验包对此的应对是“发送后轮询 + 文件校验 + 失败即停”，不是“假定成功”。
- 场景脚本异步方法能否被 `execute-scene-script` 桥正确 await，由试跑第 1 次
  运行揭示；若桥不 await，试跑会在该步失败，改走全手动回退。
- GLB 主资源在 3.8 下到底走 `createNode` 还是 `instantiate` 分支，
  由试跑日志里的“经 createNode / instantiate”字样揭示；两支都已写好。
- `.meta` 结构假设未经真实文件核对：Linux 端测试工程与目标工作区内一个
  `.glb.meta` 都没有，结构不符即返回“无法判定”并停止。首次 Windows 试跑
  须把真实 `.meta` 内容留证，核对假设后再决定是否修订。
- 试验包通过只证明 ground-v4 一个资产的全流程，不证明其余 28 个资产、
  不证明完整组装（88 实例）、不证明运行时接线；其余资产须用正式扩展
  v0.4.0 跑批量与完整组装。
- 样板图对照只及地面三层结构与配色；图 3–图 7 不在本试验包考核范围，
  图 7 羊脸可读性未证明，不得写成已证明。
