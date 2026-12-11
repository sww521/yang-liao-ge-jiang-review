# ground-v4 Prefab 子资源修复 · 最终实施准备修订

> 日期：2026-12-11
> 依据：核验报告提交 `18758aac`、实施准备方案提交 `dbab9d44`、
> 格式门核验提交 `8eef700a`，均已通过 ChatGPT 审核。
> 本目录是最终实施准备修订：汇总最终最小代码差异、严格识别条件、
> 完整 Mock 清单、实机验收与回退，并处理公开夹具问题。
> **本轮只读检查、修订报告与测试计划：未改扩展源码、未生成或发布
> v0.1.3 ZIP、未操作 Creator、未执行扩展菜单、未触碰任何工程文件、
> 未重写 Git 历史、未删除远端文件、未强制推送。**
> 本目录全部 UUID 均为打码形式；完整夹具只保存在本地。

## 结论先说

- 修复方案不变且已闭环核验：只改试验扩展 `main.js` 三处 +
  `package.json` 版本号，`scene.js` 与 `layout-trial.json` 不动；
  独立版本 v0.1.3、独立 ZIP，不覆盖 v0.1.2。
- 格式门已用完整真实 `.meta` 核验：24 个子项全部兼容
  `SUB_UUID_RE`，0 不符合（证据见 final-code-diff.md，打码呈现）。
- 公开夹具问题：提交 `8eef700a` 把完整 `.meta` 夹具（含完整实际
  UUID）推到了公开审查仓库，超出此前约定的公开范围。
  泄露盘点已补全：共 6 个公开文件含完整 UUID（夹具 52 次、
  核验报告 5 次、补充报告/验收清单/format-gate 各 2 次、
  mock-test-plan 1 次），全部仍在 HEAD，历史提交自 `435bade2`
  起持续暴露。A 方案动作清单（删夹具 + 5 文件打码）已列明，
  效果为“降低当前 HEAD 的持续暴露，保留历史审计链”，
  历史提交仍可公开访问、不能声称彻底清除。
  本轮只报告现状、选项与风险（public-fixture-issue.md），
  **不擅自删除、不重写历史**，等批准后处理。
- 实施仍未授权；Mock/静态核验通过不等于实机成功，
  实机结论以 Windows Creator 3.8.6 验收证据为准。

## 本目录文件

| 文件 | 内容 |
|---|---|
| `README.md` | 总体方案、边界、已核验/未核验划分（本文件） |
| `public-fixture-issue.md` | 公开夹具检查结果、公开状态、处理选项、风险与建议 |
| `final-code-diff.md` | 最终最小代码差异、SUB_UUID_RE 范围与 24 项证据、严格识别条件 |
| `mock-test-checklist.md` | 完整 Mock 测试清单（成功/缺失/重复/类型错误/UUID 不匹配等） |
| `acceptance-and-rollback.md` | Windows 实机验收步骤、预期日志、失败回退 |

## 已核验 vs 必须实测（不得混写）

已通过静态 / Mock 核验（Node 环境，证据在案）：

- `SUB_UUID_RE` 对完整真实 `.meta` 全部 24 子项兼容（0 不符合）；
  全部子项 `key === id` 裸 ID、`uuid === 主 uuid + '@' + id`、
  `imported === true`；顶层无 `redirect` 字段。
- `readAndValidateGlbMeta` 计划版（仅一处换正则）在真实夹具上
  通过（subCount=24）；原版误判无法判定，复现已知问题；
  主 uuid 不一致时计划版仍失败关闭。
- `resolvePrefabSubUuid` 草案在真实夹具上唯一命中 gltf-scene
  子项（子 id `f16a4`）。
- v0.1.2 扩展既有 67 项 Mock 断言、菜单②安全门、失败不污染
  机制（此前轮次已核验，本次修改不触碰）。

必须由用户在 Windows Creator 3.8.6 实测（未验证，不得预设结论）：

- `loadAny({uuid: 子资源 uuid})` 在场景进程内能否成功加载
  Prefab 子资产；`createNode` / `instantiate` 实际走哪一支。
- `scene:create-prefab` 在 3.8.6 是否生效、生成的独立 Prefab
  能否通过六项校验。
- 6 实例摆放显示、保存、关闭重开、菜单③确认的完整链路。
- 试跑通过标准不变：真实环境完成 Prefab 创建、场景显示、
  保存、关闭重开验证，才能报告通过。

## 边界

- 正式工程零访问（含只读）；不改 GLB、`.meta`、Library、Prefab、
  场景；不重新导入 GLB；不改路径白名单；不覆盖 v0.1.2 原包。
- 公开材料只保留 importer 统计、校验结果和打码 UUID；
  完整夹具只保存在本地，不再进入公开仓库。
- 实施（改源码、建 ZIP、发布、安装试跑）与公开夹具处理，
  均须 ChatGPT 审核加用户明确批准后才可进行。
