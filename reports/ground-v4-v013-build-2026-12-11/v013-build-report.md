# v0.1.3 隔离代码实施与构建报告（2026-12-11）

依据：ChatGPT 已审核通过的最终实施方案
（`reports/ground-v4-prefab-subasset-final-plan-2026-12-11/`）、
Mock 测试报告与 67 项正式回归结果；用户 2026-12-11 授权隔离
实施与构建（不含 Creator 实机试跑、不含正式工程修改）。
本报告全部打码，不含完整真实 UUID 与真实 `.meta` 夹具。

## 1. 最小代码差异（逐项）

基线：v0.1.2 安全修订版源码（`main.js` 1097 行，
SHA-256 `af9182a1…`；`scene.js` 261 行 `1009123c…`；
`package.json` v0.1.2 `4ce85852…`；`layout-trial.json`
`0a8f326e…`）。隔离副本目录 `ylgj-scene-trial/`，四处修改：

1. **新增 `SUB_UUID_RE`**（`main.js` L410，`UUID_RE` 之后）：
   `/^[0-9a-f]{8}-…-[0-9a-f]{12}@[0-9a-f]+$/i`，子资源 UUID
   严格格式门。
2. **格式门修正**（`readAndValidateGlbMeta` 子项校验一行）：
   `UUID_RE.test(entry.uuid)` → `SUB_UUID_RE.test(entry.uuid)`。
   原正则不接受 `@<子 id>` 后缀，真实 `.meta` 下必然误判
   “无法判定”；主 uuid 身份核对仍用 `UUID_RE` 不变。
3. **新增 `resolvePrefabSubUuid(name, glbUuid, subMetas)`**
   （`collectPrefabRefs` 之前，含六项识别条件注释）：唯一命中
   `importer === 'gltf-scene'`、且 `imported === true`、
   `id` 有效字符串、键与 `id` 字面严格相等、
   `sub.uuid === glbUuid + '@' + sub.id`、
   `name === 目标名称 + '.prefab'`，全部满足才返回子 uuid；
   缺失/重复/字段异常/不匹配一律失败关闭，禁止回退主 UUID。
4. **步骤 2.5 + 步骤 3 改参**（`createOnePrefabInner`）：
   步骤 2 后新增步骤 2.5 调 `readAndValidateGlbMeta` +
   `resolvePrefabSubUuid`，记录 `result.steps.prefabSubUuid`
   并打日志，任一失败零写入返回；步骤 3
   `callScene('createModelNode', [glbUuid, name])` →
   `[sub.prefabSubUuid, name]`（全文件唯一一处，L757）。

`package.json` 仅版本号 `0.1.2` → `0.1.3`。
`scene.js`、`layout-trial.json` 逐字未改（diff 为空）；
无需修改 `scene.js`，未扩大范围。

与任务 B 候选代码的关系：逻辑逐行一致；差异仅新函数
注释（本版按审核方案带六项条件注释）与缩进（本版与原文件
无缩进风格一致）。本报告全部测试均对本构建副本重跑，
不依赖候选代码的旧结果。

## 2. 完整测试（对构建副本执行）

| # | 测试 | 命令 | 退出码 | 通过/失败 |
|---|---|---|---|---|
| 1 | 子资源识别 A1–A17 全用例 | `node tests/test-resolve-mock.js` | 0 | **43 / 0** |
| 2 | 真实 24 项格式门（真实夹具，本地） | `node tests/test-format-gate-candidate.js` | 0 | **13 / 0** |
| 3 | 67 项安全回归（真实结构假夹具） | `node tests/run-regression-candidate.js` | 0 | **67 / 0** |
| 4a | 语法检查 main.js / scene.js | `node --check` ×2 | 0 / 0 | 通过 |
| 4b | Node 真实加载（无 stub，导出 4 方法） | `node tests/test-load-check.js` | 0 | **4 / 0** |
| 5 | 无主 UUID 回退静态检查 | grep 判定 | — | 无回退路径 |

原始输出：`raw-resolve-mock.txt`、`raw-format-gate.txt`、
`raw-regression.txt`、`raw-load-check.txt`（随本报告提交，
全部打码）。测试脚本由任务 B 脚本复制并仅适配路径指向
构建副本，断言未改。

静态检查：`createModelNode` 调用全文件仅 L757 一处，
参数 `sub.prefabSubUuid`；`loadAny` 仅 `scene.js` L42
以传入 uuid 加载；`glbUuid` 其余使用均为身份核对/校验/
识别锚点；步骤 2.5 与识别函数失败分支直接返回错误，
不存在以主 UUID 重试或兜底的分支。

## 3. v0.1.2 → v0.1.3 差异审查

- `main.js`：1097 → 1153 行，diff 60 行（新增 56 行：
  正则 1 + 函数 41 + 步骤 2.5 14；修改 2 行：格式门、
  步骤 3 参数；其余为注释行）。安全门
  （`projectGuard`、路径白名单、菜单②场景检查、
  `verifyPrefabFile` 六项校验、组装回退、标记文件逻辑）
  一字未动，67 项回归（含菜单②安全门 20 项）全过为证。
- `scene.js` / `layout-trial.json`：逐字一致。
- `package.json`：仅版本号。
- 原始 v0.1.2 源码与原包未修改（基线 SHA 见 §1，
  构建后复核一致）。

## 4. ZIP 构建（本地隔离，未发布）

文件：`ylgj-trial-run-ground-v4-2026-12-11-v013.zip`
（22,656 字节，SHA-256
`a0a0942ecf84555159ff49e8c23089e038cac8d14e15764ea4b96d3b272f2fb4`），
顶层文件夹 `ylgj-scene-trial/`，恰好 4 文件：

| 文件 | 字节 | SHA-256 |
|---|---|---|
| `ylgj-scene-trial/main.js` | 55,634 | `d7add431…` |
| `ylgj-scene-trial/scene.js` | 11,235 | `1009123c…` |
| `ylgj-scene-trial/package.json` | 1,085 | `08aa1642…` |
| `ylgj-scene-trial/layout-trial.json` | 1,064 | `0a8f326e…` |

完整性：`unzip -t` 4 文件 OK 无错误；解压到临时目录逐文件
重算 SHA-256 与构建副本 4/4 一致。ZIP 内无完整真实 UUID、
无真实夹具（全目录扫描确认）。ZIP 未推送公开仓库、
未发 Release。

ZIP 交付方式（待用户选择）：① 聊天中直接发送 ZIP 文件
（仅用户可见，推荐）；② Muse 内置存储链接（任何人凭
链接可下载、链接会过期）；③ GitHub Release（公开，
不推荐，与本轮边界冲突）。

## 5. 风险与回退

- 核心未验证风险不变：`loadAny({uuid: 子资源 UUID})` 在
  Creator 3.8.6 能否成功、`createNode/instantiate` 走哪支、
  `scene:create-prefab` 生效性、独立 Prefab 六项校验，
  均须 Windows 实机验证；Mock/Node 结果不等于实机成功。
- 失败模式已收敛：识别或校验任一不符即失败关闭、零写入，
  不产生半成品 Prefab；组装失败统一回退（回归 T5 覆盖）。
- 回退：v0.1.3 为独立 ZIP 不覆盖 v0.1.2；实机试跑前按
  操作说明整工程备份；试跑失败用菜单②拆除 + 删扩展目录
  恢复，Prefab 文件如已生成须人工删除（扩展从不自动删）。

## 6. 执行 / 未执行清单

实际执行：隔离副本四处最小修改；43+13+67+4 项测试与
语法/加载/静态检查（对构建副本）；差异审查；ZIP 本地
构建与完整性核对；本报告（打码）提交审查仓库。

未执行：修改原始 v0.1.2 源码/原包；触碰正式工程；
操作 Windows/Creator；执行菜单①②③④；重新导入 GLB；
修改 GLB/`.meta`/Library/Prefab/场景；公开 UUID 清理；
删除远端文件/重写历史/强推；ZIP 公开发布。

完成后停止，等待 ChatGPT 审核。
