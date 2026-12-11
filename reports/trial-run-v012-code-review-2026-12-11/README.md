# 试验扩展 ylgj-scene-trial v0.1.2 · 代码复核材料

> 日期：2026-12-11
> 来源：ChatGPT 审核提交 `83211ea5` 后要求最小修订升 v0.1.2；本目录只提供
> 代码复核材料，不安装、不运行 Creator、不修改任何工程。
> 本轮只推送本目录，不推送试验 ZIP，不发布 Release。
> 正式扩展 v0.4.0 未动；工程路径白名单未动；不访问正式工程。

## 文件一览

| 文件 | 内容 | SHA-256 |
|---|---|---|
| `main.js` | v0.1.2 完整主进程代码（1075 行） | `e313950a2098fb2de07a6da54c3bf5ddee41975a1b521b1bff3b050fb5d8b94f` |
| `scene.js` | v0.1.2 完整场景脚本（255 行） | `03f26507a083ad4768c845c7609928b5946b30a88c18405e6270d42bd14bf41c` |
| `package.json` | v0.1.2 扩展描述（version 0.1.2） | `4ce858524df564afc2cb089b8d2e10601e8f83d09cbbdbc179ffa3d9ffbb3813` |
| `layout-trial.json` | 试验布局（6 个 ground-v4 实例，未动） | `0a8f326e1da7c944fbb6c637f6ba807f5f2fa4be685bfa3d0d6f60f80d88b635` |
| `code-diff-v011-v012.md` | v0.1.1 → v0.1.2 完整代码 diff（main.js / scene.js / package.json） | — |
| `key-functions-v012.md` | 6 个关键函数完整代码 + 必要上下文（行号与 `main.js` / `scene.js` 对照） | — |
| `node-tests-v012.md` | 47 项 Mock 测试完整代码、执行命令、原始输出 | — |
| `trial-steps-0-10-v012.md` | 试跑操作说明第 0–10 步（v0.1.2 修订版全文，与 ZIP 内 `01-试跑操作步骤.md` 逐字一致） | — |
| `zip-manifest-and-sha256.md` | ZIP manifest 与 SHA-256 | — |
| `code-verification-notes-v012.md` | 6 个代码核查问题逐项回答（清理失败 UUID 保留、回退失败与待确认记录、报告写入失败、自动保存、残留确认、正式游戏场景确认） | — |

## 4 项代码修复（v0.1.1 → v0.1.2）

1. `cleanupSceneNode()` 返回明确的清理结果；`createOnePrefabInner()` 清理
   未确认时不设置 `result.ok = true`；外层兜底不清空仍可能残留的
   `nodeUuid`；`scene.js` `removeNode` 删除后复查。
2. `withLock()` 增加异常捕获，`[PrefabAuto]` 错误日志，锁总能释放。
3. `trialRunImpl()` 组装失败统一回退（`rollbackAssembly`），回退未确认
   时明确报告可能残留，不写待确认记录。
4. `runList()` 的 `last-run.json` 写入失败必须失败关闭，不写
   `trial-pending.json`，不输出通过。

逐项 diff 见 ZIP 包内 `trial-fix-v012-2026-12-11.md`。

## 测试结论（Node Mock 测试，不是 Creator 实测）

- `node --check` 通过；模块加载测试通过（4 个菜单方法齐全）。
- 异常路径 / 清理失败测试 47 项断言全部通过。
- 不证明真实 Creator 行为、真实 `scene:create-prefab`、真实 asset-db、
  真实 `.meta` 结构、真实编辑器场景树、Windows 文件系统与权限。
  详见 `node-tests-v012.md` 第六节。

## ZIP（本轮不推送，仅留核对信息）

- 文件名：`ylgj-trial-run-ground-v4-2026-12-11-v012.zip`
- 大小：64658 字节
- SHA-256：`4a7bcba7b6555d0c6a0adbef7a5b056656b02e9af706cc0ede5cddb2da1cf37a`
