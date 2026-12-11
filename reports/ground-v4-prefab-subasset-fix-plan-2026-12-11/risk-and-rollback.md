# 独立修复包设计、风险、隔离与回退

> 本文件是设计方案。**本轮不生成、不发布任何 ZIP**；
> 打包须实施获批后按本设计执行。

## 一、独立修复包设计

### 版本与命名

- 新版本号：**v0.1.3**（试验扩展 `ylgj-scene-trial` 的补丁版；
  与 v0.1.2 明确区分，`package.json` 的 `version` 同步改为 `0.1.3`）。
- ZIP 文件名：`ylgj-trial-run-ground-v4-2026-12-11-v013.zip`。
- 不覆盖原包：v0.1.2 安全修订版 ZIP
  （`ylgj-trial-run-ground-v4-2026-12-11-v012-sec.zip`，
  SHA-256 `322ae63c…`）与 Release
  `trial-run-v012-security-revision-2026-12-11` 原样保留，
  不重建、不替换、不删除。

### 修改文件清单（相对 v0.1.2 安全修订版）

| 文件 | 变化 |
|---|---|
| `ylgj-scene-trial/main.js` | 三处修改：新增 `SUB_UUID_RE`；L481 子 uuid 校验改用新正则；新增 `resolvePrefabSubUuid()` + 步骤 2.5 + 步骤 3 改传子 uuid（完整差异见 code-diff-review.md） |
| `ylgj-scene-trial/package.json` | 仅 `version` `0.1.2` → `0.1.3` |
| `ylgj-scene-trial/scene.js` | **不变**（SHA-256 应仍为 `1009123c…`） |
| `ylgj-scene-trial/layout-trial.json` | **不变**（SHA-256 应仍为 `0a8f326e…`） |

### ZIP 文件清单（与 v0.1.2-sec 同结构，恰好 4 个文件）

```
ylgj-scene-trial/main.js
ylgj-scene-trial/scene.js
ylgj-scene-trial/package.json
ylgj-scene-trial/layout-trial.json
```

操作文档、测试报告等不混进 ZIP（与 v0.1.2-sec 同规矩），
随交付消息或审查仓库单独提供。

### SHA-256（构建时生成，本轮不预造）

- ZIP 本体 SHA-256 与逐文件 SHA-256 在实施轮打包时计算并随包交付；
  本轮禁止生成 ZIP，故此处不预写哈希值，避免伪造。
- 构建后验证程序（与 v0.1.2-sec 同规矩）：解压到临时目录 →
  逐文件重算 SHA-256 与清单比对 → `unzip -t` 完整性测试 →
  确认 ZIP 内恰好 4 个文件、顶层为 `ylgj-scene-trial/` 文件夹。
- 若发布 Release：独立新标签（如
  `trial-run-v013-prefab-subasset-2026-12-11`），
  发布后从公开下载链接重下载并验 SHA-256 与大小，
  不覆盖旧 Release。是否发布 Release 由实施轮授权决定。

### 安装与回退（用户 Windows 侧）

安装：

1. 关闭 Creator；备份整个测试工程文件夹（唯一真正恢复手段，
   与 v0.1.2 操作说明第 1 步一致）。
2. 把测试工程 `extensions/` 下现有 `ylgj-scene-trial` 文件夹
   改名备份为 `ylgj-scene-trial-v012-backup`（不删除）。
3. 解压 v0.1.3 ZIP，把 `ylgj-scene-trial` 文件夹放入
   `extensions/`；核对 `package.json` 版本为 `0.1.3`。
4. 打开 Creator 与测试工程，按 acceptance-checklist.md 验收。

回退（任一步失败或验收不通过时）：

1. 关闭 Creator，不保存场景修改（若弹出保存提示选不保存）。
2. 删除 `extensions/ylgj-scene-trial`（v0.1.3），
   把 `ylgj-scene-trial-v012-backup` 改名回 `ylgj-scene-trial`。
3. 若试跑已生成 `ground-v4.prefab` 且需撤销：按操作说明回退步骤
   人工删除该 Prefab 文件及其 `.meta`（扩展从不自动删 Prefab 文件）；
   场景残留节点用菜单②拆除（仅预览场景）或整工程备份恢复。
4. 回退后工程状态应与安装 v0.1.3 前一致；v0.1.2 原包与
   Release 全程未动，可随时重装。

## 二、失败不污染工程的保证

按失败发生阶段逐项核对（扩展既有机制 + 本次新增逻辑）：

| 失败阶段 | 工程影响 | 依据 |
|---|---|---|
| 步骤 2.5 识别失败（新增） | **零写入**：只读 `.meta` 并返回错误；不建节点、不写标记、不碰资产 | 识别为纯函数 + 只读校验；失败路径直接 return |
| 步骤 3 加载子 uuid 失败 | 临时节点未建；无场景残留；不写待确认记录 | 与 v0.1.2 失败形态相同，`cleanupSceneNode` 兜底 |
| 步骤 4 `create-prefab` 失败/超时 | 临时节点经清理并复查；Prefab 文件可能已被编辑器生成但校验未过时留磁盘，须人工删除（扩展从不自动删） | 既有机制不变 |
| 步骤 6 六项校验失败 | 同上，文件留磁盘待人工处理；不写通过标记 | 既有机制不变 |
| 组装/回退演练失败 | 统一回退拆除组装根节点并复查；未确认时明确报告可能残留 | 既有机制不变 |
| 全程 | 扩展只写自身目录 3 个 JSON 标记；不直接写 `.prefab`/`.scene`/`.meta`，不写 UUID，不删用户资源；场景保存由用户手动 Ctrl+S | 安全扫描基线不变，本次修改不新增写操作 |

新增逻辑不引入新的写操作、网络、子进程或动态代码；
路径白名单、项目守卫、菜单②场景安全门全部原样保留。

## 三、风险清单

| 风险 | 等级 | 说明与缓解 |
|---|---|---|
| `loadAny` 子 uuid 在 3.8.6 场景进程加载失败 | 中 | 下载目标存在是强旁证但非实测；失败形态与 v0.1.2 相同（报错停下、零污染），证据回传后另行诊断，不盲目重试 |
| `createNodeFromAsset` 分支行为与预期不同 | 低 | 两分支均已实现且返回 `via` 记录；验收清单要求回传 `via` 值 |
| `scene:create-prefab` 在 3.8.6 不生效 | 中 | 本次试跑首次真正到达该步；轮询 + 六项校验兜底，失败不写通过标记；属既有未验证项，非本次引入 |
| 识别规则过严误杀健康资产 | 低 | 六项条件已按真实 `.meta` 原文核对（裸 ID、严格等式）；误杀时失败关闭并报明哪项不符，可据日志修正，不产生错误 Prefab |
| 识别规则过松误认子资源 | 低 | 唯一性 + importer 精确等式 + uuid 锚定主 uuid + 名称等式四重约束；gltf-mesh/material 不进候选集 |
| 格式门放宽引入误放行 | 低 | `SUB_UUID_RE` 只放宽到 `<uuid>@<hex>` 形状；主 uuid 校验不变；结构不符仍 indeterminate 失败关闭 |
| 版本混淆（装错包） | 低 | 独立版本号 + 独立 ZIP 名 + 逐文件 SHA-256 + 安装时核对 `package.json` 版本 |
| 批量组装被误触发 | 无 | 本包仍只做 ground-v4 单资产试跑；批量 28 Prefab / 88 实例未批准，代码与菜单均不提供该入口 |

## 四、隔离原则

- 修复只进试验扩展 v0.1.3，不进正式扩展 v0.4.0、不进测试工程源码、
  不进正式工程；正式工程继续零访问（含只读）。
- 试跑仍只在独立预览场景 `level1-assembly-preview` 进行，
  登记路径白名单不变；路径不符即停，不自行改白名单。
- 本方案获批前不实施；实施后实机证据经 ChatGPT 审核前，
  不扩大到其他资产、不进入批量组装。
