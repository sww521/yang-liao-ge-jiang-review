# intro 子资源丢失：只读诊断报告（任务一第一步）

> 2026-12-09。只读诊断，未修改任何文件。正式工程禁止访问。诊断完成后停止，等待 ChatGPT 审核，不得自行修复。
> 本报告基于：用户提供的当前测试工程 `.meta` 文件（`~/workspace/user/files/fluffy-sheep-v2.glb__1__42_ahcx.meta`，21,748 字节）、21:53 版 `.meta`（只读）、直接解析 GLB 二进制、2026-12-08 专项排查报告与 [Diag] 记录、用户 2026-12-09 20:51 实测反馈。

---

## 一、结论：.meta 完全没问题，导入记录 intact

**先说最重要的结论：当前测试工程的 `.meta` 与 21:53 版逐项比对，42 个 subMetas 全部相同，0 处差异。intro 子资源（c11c5）在 .meta 里，`imported: true`，UUID、gltfIndex、时长全部正确。**

这意味着：
- **.meta 不是问题。** 导入记录没有丢失、没有变 UUID、没有异常。
- **GLB 文件不是问题。** 此前已直接解析 GLB 二进制证实 6 个动画都在（intro 27 通道）。
- **问题不在导入层。** Prefab 第六项为空，是 Prefab 文件本身丢了引用，不是导入丢了资源。

---

## 二、.meta 差异报告（当前 vs 21:53，逐项比对）

### 顶层字段：全部相同

| 字段 | 当前 | 21:53 | 结论 |
|---|---|---|---|
| ver | 2.3.13 | 2.3.13 | 相同 |
| importer | gltf | gltf | 相同 |
| imported | true | true | 相同 |
| uuid | c80d0a86-e394-4b33-8186-497ce73575ae | c80d0a86-e394-4b33-8186-497ce73575ae | 相同 |
| files | 6 个 .cconb（见下） | 6 个 .cconb | 相同 |
| userData | animationImportSettings 6 条 | 相同 | 相同 |

### subMetas：42 个，全部相同，0 处差异

- 当前 42 个，21:53 42 个。
- 只在当前有的键：无。只在 21:53 有的键：无。
- 内容不同的项：**0 个**。全部 42 项逐项比对，完全相同。

### 6 个动画剪辑逐项核对：全部相同

| 子资源 ID | 编辑器名 | imported | UUID | gltfIndex | 时长 | 与 21:53 相同 |
|---|---|---|---|---|---|---|
| 1f586 | idle.animation | true | …@1f586 | 0 | 2.0s | 是 |
| 3d705 | charge.animation | true | …@3d705 | 1 | 1.0s | 是 |
| 74d9e | sprint.animation | true | …@74d9e | 2 | 1.0s | 是 |
| f9b45 | landing.animation | true | …@f9b45 | 3 | 0.75s | 是 |
| a272c | respawn_sheepish.animation | true | …@a272c | 4 | 1.5s | 是 |
| **c11c5** | **intro.animation** | **true** | **…@c11c5** | **5** | **1.5s** | **是** |

### 导入设置与产物文件：全部相同

- `userData.animationImportSettings`：6 条，intro 在列（name "intro"，duration 1.5，fps 30，splits previousId "c11c5"）。
- `files`：6 个，`__original-animation-0.cconb` 至 `__original-animation-5.cconb`。intro（gltfIndex 5）对应 `__original-animation-5.cconb`。
- `userData.imageMetas`：空（无贴图，与 21:53 一致）。

**结论：当前 .meta 与 21:53 版在内容上完全一致。没有 UUID 变化、没有子资源记录丢失、没有任何异常。**

---

## 三、Library 对应资源检查（第二步，Linux 侧无法直接验证）

### 能确定的部分（从 .meta 推导）

- intro 对应的导入产物文件名：`__original-animation-5.cconb`（gltfIndex 5）。
- 该文件应在测试工程 `library/` 目录下，按主 UUID `c80d0a86…` 分目录存放（具体子路径由 Creator 的 library 布局决定）。
- 21:53 时该产物存在（当时 6 个剪辑全部识别，Prefab 6 项引用全部有效，说明 6 个 .cconb 都能加载）。

### 无法从 Linux 验证的部分

- Windows 测试工程 `library/` 里 `__original-animation-5.cconb` 当前是否存在、大小是否正常、能否解析——**Linux 侧无法访问 Windows 的 library 目录，无法直接验证。**
- 本报告不要求用户自己翻找 library 目录（任务已明确禁止）。

### 如何验证（不翻目录的办法）

- **修复后用 [Diag] 验证。** 修复方案（第四节）实施后，运行游戏场景预览，看控制台 `[Diag]` 行：
  - 若 `clips[5]: name="intro" duration=1.5`，且 `_nameToState` 包含 `"intro"`，说明 library .cconb 存在且可加载，修复成功。
  - 若 `clips[5]` 仍为 NULL，说明 library .cconb 缺失或损坏，此时才需要讨论重新导入（需用户另行批准）。
- 这样验证不需要用户翻找任何目录，只看控制台一行输出。

---

## 四、根因结论及证据

### 根因

**测试工程 Prefab `fluffy-sheep-runtime.prefab` 的 `_clips[5]` 引用丢失，是 Prefab 文件本身的引用缺失，不是导入层丢失了 intro 资源。**

### 证据链

| 环节 | 证据 | 结论 |
|---|---|---|
| GLB 文件 | 直接解析 GLB 二进制：6 个动画都在，intro 27 通道完整；测试工程 GLB 与 v2 源文件 SHA 一致 | GLB 没问题 |
| .meta 导入记录 | 本次逐项比对：42 个 subMetas 全部相同，intro（c11c5）`imported: true`，UUID、gltfIndex、时长全部正确 | .meta 没问题 |
| 21:53 导入状态 | 21:53 版 Prefab 6 项 `_clips` 全有效；v1.1.4 Windows 实测 42 子资源、6 剪辑全部识别 | 21:53 时导入与 Prefab 都好 |
| 当前 Prefab | 用户 2026-12-09 20:51 实测：Clips 第六项为空；2026-12-08 [Diag]：`clips[5]: NULL` | 当前 Prefab 丢了第六项引用 |
| 资源管理器不显示 intro.animation | 用户 2026-12-09 20:51 反馈 | 见下文分析 |

### 为什么 Prefab 会丢引用（最可能的机制）

- 测试工程的 Prefab（“测试包 Prefab”）是在 21:53 之后创建/同步的独立 Prefab（为修复“Prefab 是 GLB 子资源”问题而建）。创建或复制过程中，第六项 clip 引用没有带过来，留空了。
- 这与 .meta / 导入无关：.meta 从 21:53 到现在一个字节都没变（本次比对证实），但 Prefab 文件是另一个文件，它的 `_clips[5]` 在创建时就是 null。
- 其余 5 项正常（[Diag] 证实 5 个 State 存在），说明只有第六项在 Prefab 创建时丢了，不是整体损坏。

### 关于“资源管理器看不到 intro.animation”的说明

- .meta 里 intro 记录完整，按理资源管理器应显示 `intro.animation`。用户反馈看不到，最可能的原因有两个：
  1. **Assets 面板视图未刷新**（Creator 缓存），重启 Creator 或刷新后可能重新出现。此为显示问题，不影响 .meta 与 library 的实际状态。
  2. **library 里的 `__original-animation-5.cconb` 缺失**，Creator 读不到产物就不显示该子资源。此为 library 问题，需按第三节的 [Diag] 方法验证。
- 两种原因都不改变本报告的核心结论（.meta 没问题），也不改变最小修复方案（第四节）。修复后用 [Diag] 验证即可区分是哪一种：若修复后 `clips[5]` 恢复为 intro，说明 library 完好，是第 1 种；若仍为 NULL，说明是第 2 种，需进一步处理（重新导入，需另行批准）。

### 已排除的原因（重申）

| 原因 | 排除依据 |
|---|---|
| GLB 文件缺 intro | 直接解析 GLB，intro 在文件里 |
| .meta 丢了 intro | 本次逐项比对，42 项全部相同，intro 在列 |
| UUID 变了 | 本次比对，主 UUID 与 6 个动画 UUID 全部与 21:53 相同 |
| 名字问题（.animation 后缀） | 2026-12-08 已证伪；运行时 State 名是裸名 |
| 时序问题 | 2026-12-08 已排除；5 个 State 正常建立 |
| 重新导入导致 | .meta 一个字节没变，不存在重新导入 |

---

## 五、最小修复方案

### 方案：用 21:53 版 Prefab 覆盖当前测试 Prefab（只改 Prefab 一个文件）

**操作：** 把用户 2026-12-07 21:53 上传的 `fluffy-sheep-runtime_2_t27k.prefab`（6 项 `_clips` 全有效）覆盖到测试工程的 `assets/resources/sheep/fluffy-sheep-runtime.prefab`。

**为什么这个方案现在是安全的（此前不敢定的原因已消除）：**
- 此前不敢用 21:53 版覆盖，是因为不确定当前导入的 UUID 是否还是 c11c5（若导入变过，旧 UUID 会成 dangling 引用）。
- 本次比对证实：当前 .meta 与 21:53 版完全一致，intro 的 UUID 仍是 `c80d0a86…@c11c5`。因此 21:53 版 Prefab 的 `_clips[5]`（`…@c11c5`）在当前导入下**可以解析**，不是 dangling 引用。
- 只改 Prefab 一个文件，不动 GLB、不动 .meta、不动代码、不动场景、不动其他五个动画。

**验证步骤（覆盖后，用户在 Windows 端操作）：**
1. 覆盖前备份当前测试 Prefab（复制一份到别处，以备回滚）。
2. 覆盖后在 Creator 运行游戏场景预览，看控制台 `[Diag]` 行。
3. 预期：`clips[5]: name="intro" duration=1.5`；`_nameToState` 包含 `"intro"`；不再出现“动画 State 不存在，循环模式未设置： intro”。
4. 开局应播一次 intro（1.5s），播完回 idle。

### 备选方案（若上述方案因故不可行）

- **编辑器内拖拽：** 在 Creator 编辑器打开测试 Prefab，把 `intro.animation` 拖进 SkeletalAnimation 的 Clips 第六项空槽，保存。但此方案要求 intro.animation 在资源管理器可见，而用户反馈目前看不到，因此**当前不可行**，需先解决显示问题（重启 Creator 刷新，或确认 library 完好）。

### 不接受的方案

- **重新导入 GLB：** 用户已明确禁止，且 .meta 证实导入记录完好，重新导入没有必要。
- **手动改 .meta / UUID：** 项目铁律禁止，且 .meta 没有任何问题，不需要改。
- **只改代码屏蔽警告：** intro 依然播不出来，是假装修复，用户已明确禁止。
- **只改 SheepView.ts：** 代码的名字、时序、回退逻辑都是对的，问题在 Prefab 引用，不在代码。

---

## 六、修改文件清单、风险和回滚方案

### 修改文件清单（仅 1 个文件）

| 文件 | 改动 | 说明 |
|---|---|---|
| 测试工程 `assets/resources/sheep/fluffy-sheep-runtime.prefab` | 用 21:53 版覆盖（`_clips[5]` 由 null 恢复为 `…@c11c5`） | 只改 Prefab，不动 GLB、.meta、代码、场景 |
| 其他文件 | **不改** | GLB、.meta、SheepView.ts、场景、物理、其他五个动画全部不动 |

### 风险

| 风险 | 可能性 | 说明 |
|---|---|---|
| 21:53 版 Prefab 与当前测试 Prefab 在 `_clips` 之外有其他差异，覆盖会丢改动 | 低 | 需覆盖前 diff 两个 Prefab（除 `_clips` 外是否一致）。若有其他差异，先报告，不擅自覆盖。 |
| library 里的 `__original-animation-5.cconb` 缺失，覆盖后引用仍解析不到 | 低 | 21:53 时产物存在，.meta 未变，无证据表明 library 被动过。若覆盖后 [Diag] 仍显示 `clips[5]: NULL`，即证实此风险，需另行批准重新导入。 |
| 覆盖后其他五个动画受影响 | 极低 | 21:53 版 Prefab 的 `_clips[0..4]` 与当前测试 Prefab 的有效项 UUID 相同（本次 .meta 比对证实 6 个动画 UUID 全部未变），覆盖不改变其他五项。 |

### 回滚方案

- 覆盖前备份当前测试 Prefab（复制一份，文件名加 `-backup-2026-12-09` 后缀，放在同一目录外或用户指定位置）。
- 若覆盖后出现任何异常（其他动画不播、模型不显示、控制台新增报错），立即用备份文件恢复，恢复后即回到覆盖前状态（`_clips[5]` 为 null，intro 不播，但其余功能不受影响）。
- 回滚操作：用备份文件覆盖回去即可，不涉及 GLB、.meta、代码。

---

## 七、诊断完成，等待 ChatGPT 审核

- 本报告为只读诊断，未修改任何文件。
- 最小修复方案（用 21:53 版 Prefab 覆盖）**尚未执行**，等待 ChatGPT 审核通过 + 用户明确批准后执行。
- 执行前需先 diff 21:53 版 Prefab 与当前测试 Prefab（除 `_clips` 外是否一致），diff 结果须在执行前报告。

---

## 八、证据索引

| 证据 | 位置 / 说明 |
|---|---|
| 当前测试工程 .meta（本次比对对象） | `~/workspace/user/files/fluffy-sheep-v2.glb__1__42_ahcx.meta`，21,748 字节（用户提供，只读） |
| 21:53 版 .meta（比对基准） | `~/workspace/user/files/fluffy-sheep-v2.glb_3_kuh1.meta`，21,748 字节（只读） |
| 21:53 版 Prefab（修复用文件，6 项 _clips 全有效） | `~/workspace/user/files/fluffy-sheep-runtime_2_t27k.prefab`（只读） |
| GLB 直接解析（6 动画，intro 27 通道） | 本次执行，Linux 测试工程 GLB，SHA `96e75c59…` |
| 当前 Prefab 第六项为空 | 用户 2026-12-09 20:51 实测；2026-12-08 [Diag] `clips[5]: NULL` |
| 专项排查报告（后缀证伪、时序排除） | Review 仓库 `reports/蓬松羊动画State全部不存在-专项只读排查-2026-12-08.md` |
| intro State 缺失诊断报告 | `~/workspace/goals/yang-liao-ge-jiang-mini-game/hidden_files/sheep-intro-state-missing-diagnosis-2026-12-09.md` |
| intro 子资源不显示分析报告 | `~/workspace/goals/yang-liao-ge-jiang-mini-game/hidden_files/sheep-intro-subasset-missing-analysis-2026-12-09.md` |
