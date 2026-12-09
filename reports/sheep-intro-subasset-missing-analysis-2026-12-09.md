> **【已更新】本报告已被最新 .meta 比对报告更新，保留作历史证据。**
> 最新报告：《intro 只读诊断报告（.meta 差异比对）》`sheep-intro-meta-diff-diagnosis-2026-12-09.md`（已推仓库，提交 38ebb74a）。
> 更新点：当前测试工程 .meta 与 21:53 版逐项比对，42 个 subMetas 全部相同，0 处差异，intro（c11c5）在列且 `imported: true`。因此本报告中“当前导入里 intro 子资源不存在 / .meta 丢了 intro”的假设**不成立**，不得再用该假设指导后续操作。
> 本报告其余已证实的部分仍然有效：GLB 文件完好（直接解析，6 个动画都在）、21:53 版 Prefab 6 项 `_clips` 全有效、当前测试 Prefab `_clips[5]` 为 null、名字与时序均已排除。
> 2026-12-09 标注。

# intro.animation 子资源不显示：原因分析与最小修复方案

> 2026-12-09。只读分析，不修改任何工程文件，不重新导入 GLB，不覆盖 GLB，不改游戏代码、场景及其他五个动画。正式工程禁止访问。
> 本报告基于：直接解析 GLB 二进制、用户 21:53 版 Prefab 与 GLB .meta（只读）、Linux 测试工程文件、2026-12-08 专项排查报告与 [Diag] 记录、用户 2026-12-09 20:51 的实测反馈（Prefab 第六项为空、资源管理器看不到 intro.animation）。

---

## 一、结论：GLB 文件是好的，问题在测试工程当前的导入状态

**先说最重要的三句话：**

1. **GLB 文件本身没问题。** 直接解析 GLB 二进制证实：6 个动画都在，intro 是第 6 个（27 通道，数据完整）。
2. **21:53 那次导入也没问题。** 21:53 版 .meta 里 intro 子资源（c11c5）`imported: true`，21:53 版 Prefab 的 6 项 `_clips` 全有效。
3. **问题出在测试工程当前的导入状态（.meta / library），不在 GLB 文件。** 当前 Prefab 第六项为空、资源管理器看不到 intro.animation，这两个症状指向同一个根因：**当前导入里 intro 这个子资源不被识别了**。要确定是 .meta 里没了 intro 这一项，还是 .meta 有但 library 里的 .cconb 丢了，只差一个文件就能定论（见第五节）。

**不在 GLB 上浪费时间了。** 不要重新导出 GLB、不要换 GLB 文件、不要怀疑 GLB 里的 intro 数据——它就在文件里，27 个通道，一个不少。

---

## 二、证据（逐项核对，全部只读）

### 证据 1：GLB 文件直接解析——6 个动画都在，intro 数据完整

直接读 GLB 的 JSON 块（不经过任何导入器，看到的就是文件本身）：

| 文件 | 大小 | SHA-256（前 16 位） | animations |
|---|---|---|---|
| fluffy-sheep-v2.glb（v2 源文件） | 415,784 B | 96e75c594c38ae77… | 6 个：idle、charge、sprint、landing、respawn_sheepish、**intro** |
| fluffy-sheep-v2.glb（Linux 测试工程） | 415,784 B | 96e75c594c38ae77… | 6 个，与源文件字节一致 |
| fluffy-sheep.glb（v1 旧版，仅作对照） | 136,072 B | 509b226e272eeba2… | **0 个**（v1 没有骨骼动画，不是当前文件） |

- intro 在 GLB 里的序号是 5（第 6 个），27 个通道、27 个采样器，与其他 5 个动画完全一样的结构，没有缺通道、没有空数据。
- 测试工程的 GLB 与 v2 源文件 SHA 一致，是同一个文件，不存在“测试工程拿到的是旧版 GLB”的问题（至少 Linux 侧是这样；Windows 侧 GLB 是否一致见第三节）。

### 证据 2：21:53 版 .meta——intro 子资源已正确导入

`~/workspace/user/files/fluffy-sheep-v2.glb_3_kuh1.meta`（只读核对）：

| 子资源 ID | 编辑器名 | gltfIndex | 时长 | imported | 文件 |
|---|---|---|---|---|---|
| 1f586 | idle.animation | 0 | 2.0s | true | .cconb |
| 3d705 | charge.animation | 1 | 1.0s | true | .cconb |
| 74d9e | sprint.animation | 2 | 1.0s | true | .cconb |
| f9b45 | landing.animation | 3 | 0.75s | true | .cconb |
| a272c | respawn_sheepish.animation | 4 | 1.5s | true | .cconb |
| **c11c5** | **intro.animation** | **5** | **1.5s** | **true** | **.cconb** |

- 6 个动画子资源全部 `imported: true`，intro 是其中之一（c11c5）。
- GLB 主 UUID：`c80d0a86-e394-4b33-8186-497ce73575ae`，共 42 个 subMetas。

### 证据 3：21:53 版 Prefab——6 项 `_clips` 全有效

`~/workspace/user/files/fluffy-sheep-runtime_2_t27k.prefab`（只读核对）：

- `_clips[0]` = `…@1f586`（idle）、`[1]` = `…@3d705`（charge）、`[2]` = `…@74d9e`（sprint）、`[3]` = `…@f9b45`（landing）、`[4]` = `…@a272c`（respawn_sheepish）、**`[5]` = `…@c11c5`（intro）**。
- 6 项全部是有效 UUID 引用，与 .meta 的 6 个动画子资源一一对应。

### 证据 4：当前测试 Prefab——只有第六项为空

- 用户 2026-12-09 20:51 实测确认：`fluffy-sheep-runtime.prefab` 的 SkeletalAnimation Clips 第六项确实为空。
- 2026-12-08 Windows [Diag]：`clips[5]: NULL`，`_nameToState` 只有 5 个 key（无 intro）。
- 其余 5 项正常（[Diag] 证实 5 个 State 存在，idle 已能播放）。

### 证据 5：v1.1.4 Windows 实测——当时导入是完整的

- 2026-12-07 v1.1.4 Windows 运行：GLB 导入正常，42 个子资源，6 个剪辑全部识别。
- 这说明在 2026-12-07 的某个时间点，测试工程的导入是完整的（6 个动画都在）。现在 intro 不显示，说明**导入状态在那之后变了**，不是一开始就缺 intro。

### 证据 6：用户 2026-12-09 20:51 实测反馈

- Prefab 第六项为空（与 [Diag] 一致）。
- 资源管理器看不到 `fluffy-sheep-v2.glb` 的 `intro.animation` 子资源。

---

## 三、原因分析：为什么资源管理器看不到 intro.animation

### 已排除的原因

| 原因 | 排除依据 |
|---|---|
| GLB 文件缺 intro | 证据 1：直接解析 GLB，intro 就在文件里（27 通道） |
| GLB 文件是旧版（v1） | 证据 1：测试工程 GLB 与 v2 源文件 SHA 一致；v1 只有 136KB、0 动画，不是当前文件 |
| 导入器不支持 intro | 证据 2：21:53 导入成功，intro `imported: true`；证据 5：v1.1.4 实测 6 个剪辑全部识别 |
| 名字问题（.animation 后缀） | 2026-12-08 已证伪：运行时 State 名是裸名；资源管理器显示名带后缀是正常的，不影响子资源是否存在 |
| 时序问题 | 2026-12-08 已排除：`inst.parent` 同步触发 onLoad，5 个 State 正常建立；只缺 intro 一个 |

### 最可能的根因（按可能性排序）

**根因：测试工程当前的导入状态与 21:53 快照不一致，intro 子资源（c11c5）不再被当前导入识别。**

两个症状（Prefab 第六项为空 + 资源管理器看不到 intro.animation）是同一个根因的两种表现：
- Prefab 的 `_clips[5]` 存的是 UUID 引用（`…@c11c5`）。如果当前导入里没有这个 UUID 的子资源，反序列化时该项就是 null。
- 资源管理器只显示当前导入认出的子资源。如果当前导入里没有 intro，它就不显示。

具体是哪一种，需要看当前 .meta（二选一，见第五节）：

**情况 A：当前 .meta 里还有 intro（c11c5，imported: true），但 library 里的 intro .cconb 丢了。**
- 可能原因：library 文件夹被部分清理、或导入中断、或 .cconb 被误删。
- 表现：.meta 有记录，但 Creator 读不到 .cconb，就不显示该子资源；Prefab 引用解析不到资源，也是 null。

**情况 B：当前 .meta 里已经没有 intro 这一项了。**
- 可能原因：GLB 在 21:53 之后被重新导入过，新生成的 .meta 丢了 intro（或 intro 被赋了新 UUID 但 Prefab 没同步）；或 .meta 被手动改动过。
- 表现：.meta 里根本没有 intro，资源管理器自然不显示；Prefab 的旧 UUID（c11c5）找不到对应子资源，也是 null。
- 注意：如果是整包重新导入，通常 6 个动画会一起变 UUID，不会只丢 intro 一个。所以情况 B 更可能是 .meta 被单独动过、或导入时 intro 这一项出了问题，而不是一次干净的整体重导。

**两种情况都不需要动 GLB 文件。** GLB 是好的，问题在 .meta / library 这一层。

---

## 四、最小修复方案（按情况分流，不重新导入整个 GLB）

### 前提（两种情况都适用）

- 不重新导入、不覆盖 GLB 文件（用户已明确禁止）。
- 不改游戏代码、场景、其他五个动画。
- 不手写、不改 .meta 的 UUID（项目铁律）。
- 只动 Prefab 的 `_clips[5]` 这一项引用，或恢复缺失的导入记录。

### 情况 A 的修复（.meta 里有 intro，缺的是 library .cconb 或显示）

1. 确认 library 里有没有 intro 的 .cconb（路径在测试工程 `library/` 下，按 UUID 分目录；具体位置由 .meta 的 uuid 推导，不用用户翻找——我拿到 .meta 后直接算出路径告诉用户）。
2. 如果 .cconb 在，只是 Creator 没显示：重启 Creator 或刷新资源管理器后，intro.animation 应重新出现；出现后在编辑器里把 intro.animation 拖进 Prefab Clips 第六项，保存 Prefab。即恢复。
3. 如果 .cconb 确实丢了：用 21:53 版 Prefab（6 项全有效）覆盖当前测试 Prefab 不能解决问题（因为 .cconb 丢了，引用依然解析不到）。此时需要恢复 .cconb——这一步需要 Creator 重新生成该子资源的导入产物，但**不是**重新导入整个 GLB。是否可行、如何操作，需看 .meta 和 library 的实际状态后定，不擅自操作。

### 情况 B 的修复（.meta 里没有 intro）

1. 干净的办法是重新导入 GLB（会重建 6 个动画子资源），但用户已明确禁止重新导入整个 GLB。**此路当前不走，需用户另行批准才能走。**
2. 不重新导入的办法是把 21:53 版 .meta 里 intro 这一项（c11c5）恢复进当前 .meta，并确保 library 里有对应的 .cconb。但这属于手动改 .meta，违反项目铁律“禁止手写或修改 .meta UUID”，**不能擅自做**，需用户明确批准并承担风险。
3. 因此，情况 B 没有“既不重新导入、又不改 .meta”的干净修复。必须用户二选一：要么批准重新导入 GLB（推荐，最干净），要么批准手动恢复 .meta（有风险）。

### 不接受的“修复”

- 只改代码屏蔽警告（比如把 intro 从 `setupClipWrapModes` 列表里删掉）：intro 依然播不出来，是假装修复，用户已明确禁止。
- 只覆盖 Prefab（用 21:53 版）：如果当前导入里根本没有 intro 子资源（情况 B），覆盖后引用依然是 dangling，`_clips[5]` 运行时还是 null，修了等于没修。必须先确认 .meta 里有 intro（情况 A），覆盖 Prefab 才有效。

---

## 五、还差一个文件就能定论：当前测试工程的 .meta

**只需要一个文件，不用用户再去资源管理器里找、点、翻。**

请把测试工程里的这个文件发给我（原样发，不用打开、不用改）：

```
D:\桌面文件\yang-liao-ge-jiang-v2-sheep-test-v1.1.4\yang-liao-ge-jiang-v2-sheep-test\assets\resources\sheep\fluffy-sheep-v2.glb.meta
```

我拿到后只做两件事（只读比对）：
1. 与 21:53 版 .meta 逐项比对 42 个 subMetas：intro（c11c5）在不在？`imported` 是 true 还是 false？其他 5 个动画的 UUID 变了没有？
2. 根据比对结果，直接给出情况 A 还是情况 B，以及对应的最小修复步骤（哪一步由用户在编辑器里点、哪一步由我出文件）。

**如果 .meta 里 intro 还在（情况 A）：** 修复就是恢复 Prefab 引用（或恢复 library 文件），不用重新导入 GLB。
**如果 .meta 里 intro 没了（情况 B）：** 我会如实说明，并请用户二选一（批准重新导入 GLB，或批准手动恢复 .meta），不擅自做任何一个。

---

## 六、证据索引

| 证据 | 位置 / 说明 |
|---|---|
| GLB 直接解析（6 动画，intro 27 通道） | 本次执行，Linux 测试工程 GLB，SHA `96e75c59…` |
| v1 GLB 对照（0 动画） | `~/workspace/films/yang-liao-ge-jiang/fluffy-sheep-v1/fluffy-sheep.glb` |
| 21:53 版 .meta（intro c11c5，imported true） | `~/workspace/user/files/fluffy-sheep-v2.glb_3_kuh1.meta`（只读） |
| 21:53 版 Prefab（6 项 _clips 全有效） | `~/workspace/user/files/fluffy-sheep-runtime_2_t27k.prefab`（只读） |
| 当前 Prefab 第六项为空 | 用户 2026-12-09 20:51 实测；2026-12-08 [Diag] `clips[5]: NULL` |
| v1.1.4 实测 42 子资源、6 剪辑 | 2026-12-07 Windows 运行记录 |
| 专项排查报告（后缀证伪、时序排除） | Review 仓库 `reports/蓬松羊动画State全部不存在-专项只读排查-2026-12-08.md` |
| intro State 缺失诊断报告 | `~/workspace/goals/yang-liao-ge-jiang-mini-game/hidden_files/sheep-intro-state-missing-diagnosis-2026-12-09.md` |
