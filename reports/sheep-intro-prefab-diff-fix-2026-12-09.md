# Prefab 差异核对与 intro 引用修复包报告

日期：2026-12-09
范围：只读核对 + 修复包准备（未覆盖、未修复，等待 ChatGPT 审核）
边界：不修改 GLB、.meta、游戏代码、场景、物理和其他五个动画；不访问正式工程。

## 结论先说

- 21:53 版 Prefab 与当前测试 Prefab **逐项比对，只找到 2 处差异**。
- **真正影响测试的差异只有 1 处**：`_clips[5]`（intro 引用丢失，当前为 null）。
- 另一处是 `cc.PrefabInfo` 的 `"instance": null` 字段（当前版有，21:53 版没有），值是 null、无数据、无行为影响，是编辑器重存时的序列化差异，不影响当前测试。
- 节点、组件、其他五个动画引用、其他序列化字段**全部相同**。
- 修复包已按最小方案准备好：**只改 `_clips[5]` 一个字段**，其余字节与当前版完全一致（`instance: null` 字段保留）。修复文件 SHA-256：`dfe9b7bb365e71a61537636a97c0cef4482c61256a413d933589add19572c844`。
- **未覆盖、未修复**。等 ChatGPT 审核通过 + 用户明确批准后，才按文末步骤覆盖。

## 一、比对的文件

| 文件 | 大小 | SHA-256 | 来源 |
|---|---|---|---|
| 21:53 版 Prefab `fluffy-sheep-runtime_2_t27k.prefab` | 89,746 B | `fbd2223794457e36c8ee3fe2620f75ad26d0fc1094387b00cefb758c3dae3b24` | 用户 2026-12-07 21:53 上传 |
| 当前测试版 Prefab `fluffy-sheep-runtime__1__43_emnc.prefab` | 89,650 B | `f29204bd5ce8b8b2aabd76ffa64bbb66be6aab1e4915e27bcc973b6fa4c96466` | 用户 2026-12-09 主聊发来，测试工程 `assets/resources/sheep/fluffy-sheep-runtime.prefab` |

两文件均为有效 Prefab JSON，根对象 `cc.Prefab`，`_name` 均为 `fluffy-sheep-runtime`，各含 172 个对象。

对象类型分布两边完全相同：`cc.Prefab` 1、`cc.Node` 41、`cc.SkinnedMeshRenderer` 29、`cc.CompPrefabInfo` 30、`cc.ModelBakeSettings` 29、`cc.PrefabInfo` 41、`cc.SkeletalAnimation` 1。

## 二、比对方法

递归逐项比对全部 JSON 结构：字典按键、列表按索引、标量按值；类型不同、键缺失、长度不同、值不同都记为差异。不是只比 `_clips`，是整份文件逐项比对。

## 三、差异清单（共 2 处）

### 差异 1：`[169]/_clips[5]` —— 真正的缺陷

| | 21:53 版 | 当前测试版 |
|---|---|---|
| `_clips[5]` | `{"__uuid__": "c80d0a86-e394-4b33-8186-497ce73575ae@c11c5", "__expectedType__": "cc.AnimationClip"}` | `null` |

- 这是 SkeletalAnimation 组件的第 6 项剪辑引用，对应 intro 动画。
- intro 子资源本身完好：当前 `.meta` 与 21:53 版 42 个 subMetas 全部相同（0 处差异），intro（c11c5）在列且 `imported: true`；GLB 直接解析含 6 个动画，intro 在列。丢的是 Prefab 里的引用，不是导入层的资源。
- 与 Windows 控制台、`[Diag]` 日志的症状一致（State 不存在、Clips 第 6 项为空）。

### 差异 2：`[171]/instance` —— 无害的序列化差异，不影响测试

| | 21:53 版 | 当前测试版 |
|---|---|---|
| 对象 [171]（`cc.PrefabInfo`） | 无 `instance` 键 | `"instance": null` |

- 对象 [171] 其余字段全部相同：`root`（`__id__` 1）、`asset`（`__id__` 0）、`fileId`（`346vwy3dZW65WAqAFzhE/8`）、`targetOverrides`（null）。
- `instance` 值为 null，无数据。Cocos 反序列化时“键缺失”和“显式 null”结果相同（字段均为 null）。不影响节点、组件、动画、渲染、物理或任何游戏行为。
- 最可能来源：编辑器某次重存时补写了显式 null 字段。不是用户改过内容，不是不一致的证据。

## 四、其他逐项核对结果（全部相同）

- **根对象 [0]**：全部字段相同，无差异。
- **节点**：41 个 `cc.Node`，逐项相同。
- **渲染器**：29 个 `cc.SkinnedMeshRenderer`，逐项相同。
- **其他五个动画引用**：`_clips[0]`–`[4]` 两边完全相同，依次为 1f586（idle）、3d705（charge）、74d9e（sprint）、f9b45（landing）、a272c（respawn_sheepish）。
- **SkeletalAnimation 其他字段**：`_defaultClip`（1f586）、`playOnLoad`（false）、`_useBakedAnimation`（true）、`_sockets`（[]）、`node`、`_enabled` 等全部相同。
- **UUID / fileId**：主 UUID、全部子资源 UUID、`fileId`（`346vwy3dZW65WAqAFzhE/8`）两边相同，无 UUID 变化。

## 五、修复包（最小方案，只改 `_clips[5]`）

### 为什么不是直接用 21:53 版覆盖

21:53 版与当前版除 `_clips[5]` 外还有一处差异（`instance: null` 字段）。按用户要求“不得直接覆盖”，修复包改为：**以当前版为底，只把 `_clips[5]` 的 `null` 换成 intro 引用**，其余字节一字不动，`instance: null` 字段保留。这样修复前后只差一个字段，改动最小、可验证性最强。

### 修复文件

- 文件名：`fluffy-sheep-runtime-prefab-intro-fix-2026-12-09.prefab`
- 位置：`~/workspace/goals/yang-liao-ge-jiang-mini-game/files/fluffy-sheep-runtime-prefab-intro-fix-2026-12-09.prefab`
- 大小：89,768 B
- SHA-256：`dfe9b7bb365e71a61537636a97c0cef4482c61256a413d933589add19572c844`
- 制作方法：对当前版做精确文本替换，只替换 `_clips` 数组内第 6 个元素的 `null`，换成 21:53 版同位置的 intro 引用对象（格式与 21:53 版及同数组其他条目一致）；替换片段在文件中只出现 1 次，替换前已断言唯一性。

### 修复文件验证（已做）

- JSON 解析有效；根 `cc.Prefab`，`_name` fluffy-sheep-runtime，172 个对象。
- **修复文件 vs 当前版：差异 1 处**，仅 `[169]/_clips[5]`（null → intro 引用 c11c5）。
- **修复文件 vs 21:53 版：差异 1 处**，仅 `[171]/instance`（修复文件保留 `instance: null`，21:53 版无此键）。
- `_clips[5]` 已确认为 `{"__uuid__": "c80d0a86-e394-4b33-8186-497ce73575ae@c11c5", "__expectedType__": "cc.AnimationClip"}`。

## 六、覆盖步骤（待批准后执行，用户在 Windows 测试工程操作）

1. **备份当前 Prefab**（覆盖前必须做）：
   - 把测试工程 `assets/resources/sheep/fluffy-sheep-runtime.prefab` 复制一份，改名存到工程外，例如桌面 `fluffy-sheep-runtime.prefab.bak-2026-12-09`。
   - 核对备份文件大小为 89,650 B，SHA-256 为 `f29204bd5ce8b8b2aabd76ffa64bbb66be6aab1e4915e27bcc973b6fa4c96466`，与当前版一致后再继续。
2. **覆盖**：把修复文件 `fluffy-sheep-runtime-prefab-intro-fix-2026-12-09.prefab` 复制到测试工程 `assets/resources/sheep/`，改名为 `fluffy-sheep-runtime.prefab`，覆盖原文件。
3. **核对覆盖结果**：覆盖后文件大小应为 89,768 B，SHA-256 应为 `dfe9b7bb365e71a61537636a97c0cef4482c61256a413d933589add19572c844`。
4. **验证**：在 Cocos Creator 3.8.6 中打开测试工程，确认 Prefab 的 SkeletalAnimation Clips 第 6 项显示 intro；运行预览，查看 `[Diag]` / 控制台是否仍报 intro State 不存在，并确认其他五个动画不受影响。
5. **反馈**：把覆盖结果、SHA 和 `[Diag]` 输出告诉助理，由助理更新状态。

## 七、回滚方法

- 若覆盖后出现任何异常（Prefab 打不开、其他动画受影响、编辑器报错等）：**删除当前 `fluffy-sheep-runtime.prefab`，把第 1 步备份的 `fluffy-sheep-runtime.prefab.bak-2026-12-09` 复制回原位置并改回原名**。
- 回滚后核对文件大小 89,650 B、SHA-256 `f29204bd…6466`，与覆盖前一致即回滚完成。
- 回滚不涉及 GLB、`.meta`、代码、场景，改动范围只有这一个 Prefab 文件。

## 八、本次未做的事

- 未覆盖任何 Prefab；未修改 GLB、`.meta`、游戏代码、场景、物理、其他五个动画。
- 未访问正式工程。
- 未修改 `SheepView.ts`；`[Diag]` 诊断代码仍在测试工程内，待 intro 修复验证通过后再讨论移除。
- 未把修复文件推入审查仓库；待 ChatGPT 审核通过、用户批准覆盖后，再按需要处理。
