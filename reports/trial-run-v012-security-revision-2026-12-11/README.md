# 试验扩展 ylgj-scene-trial v0.1.2 · 菜单②场景安全门最小安全修订

> 日期：2026-12-11
> 基线：提交 `cf3b06a2` 的 v0.1.2 代码复核材料。
> 本轮只封住菜单②可能误操作游戏场景的入口，不代表已经批准安装或实机试跑。
> 不安装、不运行 Creator、不进行 Windows 实机试跑；不改正式扩展 v0.4.0；
> 不改路径白名单；不访问或修改正式工程、测试工程；不创建其他 Prefab；
> 不组装 88 个实例；不改 Bug1/Bug2/Bug3、羊模型、动画、玩法或物理碰撞；
> 不推送试验 ZIP，不发布 Release。只提交代码复核材料，完成后停下等 ChatGPT 审核。

## 修了什么（最小修订，共两处）

**问题：** `disassembleRunImpl()` 只检查工程路径，没有检查当前场景名称，
直接调用 `removeAssembly()` 删除当前场景中名为 `Level1_Assembly_Preview`
的节点——菜单②在错误场景中也可能执行删除，违反游戏场景禁止操作的边界。

1. **主进程第一层（main.js `disassembleRunImpl`，+22 行）：** 调用删除前
   先 `callScene('ping')` 获取当前场景信息；只有
   `sceneName === 'level1-assembly-preview'` 才继续。场景不存在、场景脚本
   无响应、返回信息不完整、场景名不匹配时一律失败关闭：输出明确错误日志，
   不调用 `removeAssembly()`，不修改任何场景节点。
2. **场景脚本第二层（scene.js `removeAssembly`，+6 行）：** 增加独立场景名
   检查（新增 `PREVIEW_SCENE_NAME` 常量）；不是预览场景时直接返回失败，
   不得删除任何节点。主进程的检查不能代替本层防护。

**版本号未变（仍为 v0.1.2）：** 本轮不改版本号；`package.json` 与
`layout-trial.json` 未动。是否升版由 ChatGPT 裁决。

## 文件一览

| 文件 | 内容 | SHA-256 |
|---|---|---|
| `main.js` | 安全修订后完整主进程代码（1097 行） | `af9182a1246b828acc2b1beb87f4d0768d98f50efc7a0f75985ea309c5b2090c` |
| `scene.js` | 安全修订后完整场景脚本（261 行） | `1009123c922c0709227a0a595107260744f06cf72ae0dae751e0a3328ec4a1ff` |
| `package.json` | v0.1.2，未动 | `4ce858524df564afc2cb089b8d2e10601e8f83d09cbbdbc179ffa3d9ffbb3813` |
| `layout-trial.json` | 未动 | `0a8f326e1da7c944fbb6c637f6ba807f5f2fa4be685bfa3d0d6f60f80d88b635` |
| `code-diff-v012-security-revision.md` | 本次完整 diff（main.js / scene.js；package.json / layout 无 diff） | — |
| `menu2-scene-gate-functions.md` | 菜单②场景安全门关键函数全文（disassembleRun / disassembleRunImpl / callScene / projectGuard / ping / removeAssembly） | — |
| `node-tests-v012-security.md` | 新增测试代码、执行命令、原始输出、总断言数（67 项全部通过） | — |
| `trial-steps-0-10-v012-revised.md` | 修订后的完整操作说明（第 0–10 步；仅统一 2 处版本号为 v0.1.2） | — |
| `zip-manifest-and-sha256.md` | 更新后的 manifest 与 SHA-256（本轮未重建 ZIP） | — |

## 测试结论（Node Mock 测试，不是 Creator 实测）

- `node --check` 通过；模块加载测试通过（4 个菜单方法齐全）。
- Mock 测试 **67 项断言全部通过，0 失败**：旧测试 T2–T7 的 47 项一字未动
  全部保留；新增 T8 菜单②场景安全门 20 项全部通过（预览场景允许拆除；
  游戏场景、无场景、ping 抛错、ping 不完整、ping 空场景名全部拒绝且
  `removeAssembly` 调用次数为 0；直接调 `scene.js removeAssembly` 在
  游戏场景中也拒绝删除，预览场景中允许删除）。
- 不证明真实 Creator 行为、真实 `director.getScene()` 返回值、真实编辑器
  场景树。详见 `node-tests-v012-security.md` 第六节。

## 操作文档版本号修正

`trial-steps-0-10-v012-revised.md` 中所有版本信息已统一为 v0.1.2：
文件头试验扩展版本、与第 4/5 步预期 Console 加载日志两处误写的旧版本号
已改；无残留把本包称为旧版本的说明；其他操作步骤不扩大、
不改动试跑范围。
