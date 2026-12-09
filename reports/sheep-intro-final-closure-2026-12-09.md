# intro 动画引用丢失：最终诊断闭环报告

日期：2026-12-09
状态：**测试工程故障已闭环**（用户 Windows 实测验证通过）
范围：仅测试工程。正式工程未修改，后续须另行授权。
边界：未访问正式工程；未修改测试工程任何文件；未生成新的 Prefab 替换包；未修改羊模型、GLB、动画资源、`.meta` 或场景。

## 结论先说

- 根因：**测试工程 `fluffy-sheep-runtime.prefab` 的 `_clips[5]` 为 null**，intro 动画引用丢失。GLB 和 `.meta` 均完好，导入层没有丢 intro。
- 修复：只恢复 `_clips[5]` 的 intro 引用，其余内容不变。修复文件 SHA-256 `dfe9b7bb…2c844`，与修复前当前版**只差 1 处**（`[169]/_clips[5]`）。
- 验证（用户 Windows 实测，非助理实测）：已备份（SHA 一致）、已覆盖（SHA 一致）、Creator 3.8.6 中 Prefab 第 6 个 Clips 槽位显示 "intro"、真实第一关场景运行、羊已经有动作、Console 不再出现 intro State 不存在错误。
- 正式工程仍未修改。正式接入仍须 ChatGPT 审核 + 用户明确批准，不得绕过审批门。

## 一、故障现象

1. **控制台报错**（Windows 测试工程）：`[SheepView] 动画 State 不存在，循环模式未设置： intro`。该警告是真实信号，不是误报。
2. **运行时诊断**：测试工程 `SheepView.ts` 内临时 `[Diag]` 代码在 `getComponent(SkeletalAnimation)` 后只看到 5 个 State，1 秒延迟复查结果一致；intro 的 State 不存在。
3. **编辑器表现**：`fluffy-sheep-runtime.prefab` 的 SkeletalAnimation Clips 第 6 项为空；资源管理器中看不到 `fluffy-sheep-v2.glb` 的 `intro.animation` 子资源。
4. **游戏表现**：开局 intro 播不出来，回退播 idle（优雅降级，不崩，其他动画不受影响）。

## 二、根因与证据链

### 2.1 已排除的假设

| 假设 | 排除证据 |
|---|---|
| 名字错误（State 名应带 `.animation` 后缀） | 引擎源码证明运行时 State 名是 `clip.name`（裸名），`_nameToState` 精确查找；`.animation` 只是编辑器资产库显示名。纯裸名版本在 Windows 上同样失败，该推断已证伪。不得把代码改成带后缀名。 |
| 时序问题（`inst.parent` 在 `setupClipWrapModes()` 之前未触发 onLoad） | `[Diag]` 在 `getComponent` 后已看到 5 个 State，1 秒延迟复查一致。若时序有问题应为 0 个 State，而不是 5 个。 |
| GLB 文件损坏或缺 intro | 直接解析 GLB 二进制：Linux 测试工程 GLB 与 v2 源文件同为 415,784 B、SHA 前缀 `96e75c59…`，含 6 个动画 idle、charge、sprint、landing、respawn_sheepish、intro；intro 为第 6 个，27 通道、27 采样器。GLB 完好。 |
| `.meta` 丢了 intro 记录 | 当前测试工程 `.meta` 与 21:53 版逐项比对：顶层字段全部相同，42 个 subMetas 键集合无增减、内容全部相同，**0 处差异**。intro（c11c5）在列，`imported: true`，gltfIndex 5，span 0–1.5，wrapMode 2。导入记录完整。 |

### 2.2 根因：Prefab 文件本身丢了引用

- 21:53 版 Prefab 的 `_clips[5]` 是 intro 引用；当前测试版 Prefab 的 `_clips[5]` 是 null。
- `.meta` 与 GLB 均完好，导入记录完整。**丢的是 Prefab 文件里的引用，不是导入层丢失 intro。**
- 资源管理器不显示 `intro.animation` 的具体原因未由 Windows Library 证据定论（可能为 Assets 面板视图未刷新，或 Library 中 `__original-animation-5.cconb` 缺失）；Linux 侧无法访问 Windows `library/`，该点未完全定论，但不影响本次修复——修复针对的是已证实的 Prefab 引用丢失。

### 2.3 早期报告的修订说明

- 《intro 动画 State 不存在诊断报告》`sheep-intro-state-missing-diagnosis-2026-12-09.md`：当时推荐“用户在编辑器把 intro.animation 拖进 Clips 第 6 项空槽保存”。该路线已被用户“资源管理器看不到 intro.animation”的实测取代，不再作为修复方案。报告保留作历史证据。
- 《intro 子资源不显示分析》`sheep-intro-subasset-missing-analysis-2026-12-09.md`：其中“当前导入里 intro 子资源不存在 / .meta 丢了 intro”的假设已被最新 `.meta` 比对报告证伪。文件开头已标注更新，保留作历史证据，不得再用该假设指导后续操作。
- 《intro 只读诊断报告（.meta 差异比对）》`sheep-intro-meta-diff-diagnosis-2026-12-09.md`：结论（`.meta` 42 项全部相同、intro 完整、根因是 Prefab 引用丢失）仍然成立，是本次闭环的直接依据。
- 《Prefab 差异核对与 intro 引用修复包报告》`sheep-intro-prefab-diff-fix-2026-12-09.md`：修复包的制作与验证依据，结论仍然成立。

## 三、关键 UUID

| 项目 | UUID |
|---|---|
| GLB 主 UUID | `c80d0a86-e394-4b33-8186-497ce73575ae` |
| intro 子资源 | `c80d0a86-e394-4b33-8186-497ce73575ae@c11c5`（gltfIndex 5，时长 1.5s，wrapMode 2） |
| idle 子资源 | `c80d0a86-e394-4b33-8186-497ce73575ae@1f586` |
| charge 子资源 | `c80d0a86-e394-4b33-8186-497ce73575ae@3d705` |
| sprint 子资源 | `c80d0a86-e394-4b33-8186-497ce73575ae@74d9e` |
| landing 子资源 | `c80d0a86-e394-4b33-8186-497ce73575ae@f9b45` |
| respawn_sheepish 子资源 | `c80d0a86-e394-4b33-8186-497ce73575ae@a272c` |
| Prefab fileId | `346vwy3dZW65WAqAFzhE/8` |

## 四、修复前后差异（实质变化只有 `_clips[5]`）

### 4.1 三个文件

| 文件 | 大小 | SHA-256 |
|---|---|---|
| 21:53 版 Prefab `fluffy-sheep-runtime_2_t27k.prefab` | 89,746 B | `fbd2223794457e36c8ee3fe2620f75ad26d0fc1094387b00cefb758c3dae3b24` |
| 修复前当前版 Prefab `fluffy-sheep-runtime__1__43_emnc.prefab` | 89,650 B | `f29204bd5ce8b8b2aabd76ffa64bbb66be6aab1e4915e27bcc973b6fa4c96466` |
| 修复文件 `fluffy-sheep-runtime-prefab-intro-fix-2026-12-09.prefab` | 89,768 B | `dfe9b7bb365e71a61537636a97c0cef4482c61256a413d933589add19572c844` |

三文件均为有效 Prefab JSON，根 `cc.Prefab`，`_name` fluffy-sheep-runtime，各含 172 个对象。对象类型分布三边完全相同：`cc.Prefab` 1、`cc.Node` 41、`cc.SkinnedMeshRenderer` 29、`cc.CompPrefabInfo` 30、`cc.ModelBakeSettings` 29、`cc.PrefabInfo` 41、`cc.SkeletalAnimation` 1。

### 4.2 逐项比对结果（递归全量比对，字典按键、列表按索引、标量按值）

| 对比 | 差异数 | 差异位置 |
|---|---|---|
| 修复文件 vs 修复前当前版 | **1 处** | `[169]/_clips[5]`：null → intro 引用（c11c5） |
| 修复文件 vs 21:53 版 | 1 处 | `[171]/instance`：修复文件保留 `"instance": null`，21:53 版无此键 |
| 修复前当前版 vs 21:53 版 | 2 处 | `[169]/_clips[5]`、`[171]/instance` |

### 4.3 证明“只有 `_clips[5]` 发生实质变化”

- 修复文件与修复前当前版只差 `[169]/_clips[5]` 一个字段；`_clips[0]`–`[4]` 与修复前完全相同；根对象、41 个节点、29 个渲染器、SkeletalAnimation 其他字段（`_defaultClip` 1f586、`playOnLoad` false、`_useBakedAnimation` true、`_sockets` [] 等）、全部 UUID 与 fileId 均无变化。
- 修复文件与 21:53 版只差 `[171]/instance` 一个字段：修复文件保留当前版的 `"instance": null`，21:53 版无此键。该字段值为 null、无数据；Cocos 反序列化时“键缺失”与“显式 null”结果相同，不影响节点、组件、动画、渲染、物理或任何游戏行为。修复时未直接用 21:53 版覆盖，正是为了保留该字段、做到只改 `_clips[5]`。
- 修复方法：对修复前当前版做精确文本替换，只替换 `_clips` 数组内第 6 个元素的 null，换成 21:53 版同位置的 intro 引用对象（格式与 21:53 版及同数组其他条目一致）；替换片段在文件中只出现 1 次，替换前已断言唯一性。

## 五、文件 SHA-256 汇总

| 文件 | SHA-256 |
|---|---|
| 21:53 版 Prefab | `fbd2223794457e36c8ee3fe2620f75ad26d0fc1094387b00cefb758c3dae3b24` |
| 修复前当前版 Prefab（用户备份） | `f29204bd5ce8b8b2aabd76ffa64bbb66be6aab1e4915e27bcc973b6fa4c96466` |
| 修复文件 | `dfe9b7bb365e71a61537636a97c0cef4482c61256a413d933589add19572c844` |
| GLB `fluffy-sheep-v2.glb`（415,784 B） | `96e75c594c38ae778f6a0aae687806dcdea12fda029620681d0ae64e868a316d` |

## 六、用户实际完成的 Cocos 验证结果

以下 7 项均为**用户在 Windows 测试工程完成的操作与验证**，不是助理的 Windows 实测（助理无 Windows 桌面控制权，本机无 Cocos Creator）。

测试工程：`D:\桌面文件\yang-liao-ge-jiang-v2-sheep-test-v1.1.4\yang-liao-ge-jiang-v2-sheep-test`

1. **已备份原 Prefab**，备份 SHA-256 与预期一致（`f29204bd…6466`）。
2. **已将修复 Prefab 覆盖到测试工程指定路径**（`assets/resources/sheep/fluffy-sheep-runtime.prefab`）。
3. **覆盖后 SHA-256 与修复文件完全一致**（`dfe9b7bb…2c844`）。
4. **在 Cocos Creator 3.8.6 中打开 Prefab，确认第六个 Clips 槽位显示 "intro"**。
5. **打开真实第一关场景 `assets/level1-first-stubborn.scene`**，不是临时场景。
6. **运行真实第一关，用户确认羊已经有动作**。
7. **用户确认 Console 不再出现 intro 动画 State 不存在的错误**。

结论：intro 引用恢复，State 存在，报错消失，羊在真实第一关有动作。测试工程故障闭环。

## 七、尚未验证的内容

- **intro 是否在开局单独播放**：用户确认羊有动作且报错消失，但未单独确认开局 1.5 秒 intro 动画是否完整播放（与回退播 idle 的视觉区别）。如需确认，可在开局观察羊是否有 intro 专属动作，或看 `[Diag]` 输出的当前 State 名。
- **其余五个动画在真实第一关的逐个播放**：charge、sprint、landing、respawn_sheepish 未逐个单独确认；此前仅 idle 播放已在 Windows 确认。
- **`[Diag]` 诊断代码移除**：临时诊断代码仍在测试工程 `SheepView.ts` 内（437 行）。intro 已修复验证通过，是否移除、由谁移除，待用户决定；移除后须重新验证。
- **Draw Call、内存、手机帧率**：不在本次闭环范围内，仍待验证。
- **正式工程**：未修改、未验证（见第八节）。

## 八、后续正式工程修复建议及风险说明

### 现状

正式工程仍运行运行时白球（半径 34）+ Tween 动画，蓬松羊 GLB 尚未正式接入；正式工程内没有这份 Prefab。因此正式工程目前不存在本次故障，**本次修复不适用于正式工程**，也不得直接把测试 Prefab 套用到正式工程。

### 建议（须另行授权后实施）

1. **正式接入仍走审批门**：蓬松羊正式接入须 ChatGPT 技术审核 + 用户明确批准，不得绕过。正式接入时，使用的 Prefab 须保证 `_clips[5]` 引用 intro（c11c5），可直接采用本次修复文件（SHA `dfe9b7bb…2c844`）作为基准，或按同样最小方案制作。
2. **正式接入后验证**：在正式工程内确认 Prefab Clips 第 6 项显示 intro、Console 无 State 不存在错误、真实第一关羊有动作，并与测试工程结果对照。
3. **`[Diag]` 代码**：正式工程的 `SheepView.ts`（168 行）不含诊断代码；测试工程的诊断代码移除前，须确认正式工程不受影响。

### 风险说明

- **直接把测试 Prefab 覆盖到正式工程是禁止的**：正式工程冻结，任何改动须审批；测试 Prefab 的 `instance` 字段、节点引用与正式工程场景的对应关系未经核对，直接覆盖可能破坏正式工程已验证状态。
- **回滚**：测试工程回滚方法为用备份（SHA `f29204bd…6466`）覆盖回原位置并核对 SHA。正式工程如未来接入后出问题，回滚须按正式工程的备份方案执行，不得用测试工程备份代替。
- **本报告不授权任何正式工程操作**：正式工程的接入、覆盖、验证均须用户另行明确批准。
