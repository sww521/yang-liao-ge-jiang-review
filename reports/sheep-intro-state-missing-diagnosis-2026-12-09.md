# 羊 intro 动画 State 不存在：诊断报告

> 2026-12-09。只读诊断，不修改任何工程文件。正式工程禁止访问。
> 本报告基于：Linux 测试工程 SheepView.ts（437 行，SHA d2e05e82…）、用户 21:53 版 Prefab 与 GLB .meta（只读）、2026-12-08 Windows [Diag] 运行日志（已记录在 MEMORY.md）、2026-12-08 专项只读排查报告（Review 仓库）。
> **当前 Windows 测试工程的 Prefab 文件不在 Linux 工作区，也不在 Review 仓库，无法直接读文件；根因证据以 Windows 运行时 [Diag] 为准（运行时证据强于文件推断）。**

---

## 一、结论：根因（一句话）

**测试工程 Prefab `fluffy-sheep-runtime.prefab` 的 `SkeletalAnimation._clips[5]`（intro 引用）是 null，导致运行时 `onLoad` 只创建了 5 个 State，没有 intro State。intro 的 `.cconb` 资源本身完好（已正确导入），只是没被 Prefab 引用。**

这不是名字问题（不是 `.animation` 后缀问题）、不是时序问题、不是资源损坏问题，是 **Prefab 里丢了一个引用**。

---

## 二、五项检查的逐项证据

### 检查 1：Prefab `_clips[5]` 是否为空

**结论：是空（null）。**

| 证据 | 内容 |
|---|---|
| Windows [Diag]（2026-12-08，运行时） | `[Diag] clips[5]: NULL`；`[Diag] _nameToState keys = ["idle","charge","sprint","landing","respawn_sheepish"]`（5 个，无 intro） |
| 用户 21:53 版 Prefab（只读核对） | `_clips` 共 6 项，全部有效 UUID：[0]@1f586、[1]@3d705、[2]@74d9e、[3]@f9b45、[4]@a272c、**[5]@c11c5**（intro） |
| 当前测试 Prefab | 不在 Linux 工作区、不在 Review 仓库，无法直接读文件；但 [Diag] 是运行时直接读 `modelAnim.clips` 的结果，比文件推断更可靠 |

- 21:53 版 Prefab 证明：6 个引用**可以**全有效，intro 的 UUID（`c80d0a86…@c11c5`）是存在的、正确的。
- 当前测试 Prefab 的 `_clips[5]` 为 null，说明在创建/编辑独立 Prefab 的过程中，intro 这一项的引用丢了（可能只拖了 5 个剪辑，或后续编辑时丢了）。

### 检查 2：intro `.cconb` 是否正确导入、关联

**结论：资源本身正确导入；关联（Prefab → 资源）断了。**

| 证据 | 内容 |
|---|---|
| GLB .meta（21:53 版，只读核对） | 子资源 `c11c5`：`importer: "gltf-animation"`，`name: "intro.animation"`，`imported: true`，`files: [".cconb"]`，`userData: {gltfIndex: 5, wrapMode: 2, sample: 30, span: {from: 0, to: 1.5}}` |
| 42 个子资源 | GLB 共 42 个 subMetas，6 个动画剪辑全部 `imported: true`，intro 是其中之一（gltfIndex 5，时长 1.5s） |
| 关联 | Prefab `_clips[5]` 应指向 `c80d0a86…@c11c5`，但当前测试 Prefab 该项为 null → **资源在，引用断了** |

- intro `.cconb` 不需要重新导入、不需要重新生成，资源是好的。
- 问题只在 Prefab 的引用栏，不在资源本身。

### 检查 3：动画资源内部名称与运行时 State 名称是否一致

**结论：一致，都是裸名 `intro`。不要改成 `intro.animation`。**

| 证据 | 内容 |
|---|---|
| [Diag]（2026-12-08） | `_nameToState` 的 5 个 key 全是裸名：`idle`、`charge`、`sprint`、`landing`、`respawn_sheepish`；`getState('idle.animation')` 等 6 个带后缀的查询全返回 null |
| 引擎源码（2026-12-08 排查报告已核对，cocos-engine 3.8.6） | `Animation.createState` 用 `clip.name`（`animation-component.ts:284-289`）；`getState` 是 `_nameToState` 的精确字符串键查找（`:265-271`）；无任何改名环节 |
| `.cconb` 内部 `_name` | 6 个剪辑的 `_name` 全是裸名（`idle`、`charge`、`sprint`、`landing`、`respawn_sheepish`、`intro`）；`.meta` 与 Inspector 显示的 `intro.animation` 只是编辑器资产库名，不是运行时 `clip.name` |

- **“intro.animation 即真名”推断已于 2026-12-08 证伪，不要再用。** 当前 SheepView.ts 用的裸名常量（`CLIP_INTRO = 'intro'`）是对的。
- 修复后，`getState('intro')` 会返回 intro State（因为 clip.name 是 `intro`），不需要改代码里的名字。

### 检查 4：SheepView.ts 获取 State 的时机是否早于动画组件初始化

**结论：时机没问题，已排除。**

| 证据 | 内容 |
|---|---|
| 代码顺序（SheepView.ts，`attachModel`） | `inst.parent = this.node`（挂入场景，同步触发 onLoad）→ `getComponent(SkeletalAnimation)` → `[Diag]` 打印 → `setupClipWrapModes()`（调 `getState`） |
| 引擎源码（2026-12-08 排查报告） | `inst.parent = this.node` 同步触发 `onLoad`（`node-activator.ts:158-166`、`node.ts:1489`）；`SkeletalAnimation.onLoad` 按 `_clips` 创建 State（`skeletal-animation.ts:155-156`）；State 在 `attachModel` 调 `getState` 之前就已创建（若 `_clips` 有内容） |
| [Diag] 佐证 | [Diag] 在 `getComponent` 之后立即打印，已看到 5 个 State（`_nameToState` 有 5 个 key）。如果时机有问题，应该是 0 个 State，而不是 5 个 |
| 1 秒延迟复查 | 代码里有 `scheduleOnce` 1 秒后重复打印 `[Diag 1s]`，结果一致（5 个 State，clips[5] 仍 null），排除初始化时序竞态 |

- intro State 缺失不是因为“取早了”，而是因为 `_clips[5]` 本来就是 null，`onLoad` 根本没给它创建 State。
- 5 个已有的 State 能被正常取到，证明时序链路是通的。

### 检查 5：intro 与其他五个动画片段的实际差异

**结论：资源层面没有任何差异；唯一差异在 Prefab 的引用。**

| 维度 | idle / charge / sprint / landing / respawn_sheepish | intro | 差异？ |
|---|---|---|---|
| 导入器 | gltf-animation | gltf-animation | 无 |
| 文件类型 | .cconb | .cconb | 无 |
| imported | true | true | 无 |
| GLB 主 UUID | c80d0a86… | c80d0a86… | 无 |
| 内部 `_name` | 裸名 | 裸名（`intro`） | 无 |
| 时长 | 2.0 / 1.0 / 1.0 / 0.75 / 1.5s | 1.5s | 仅时长不同，正常 |
| Prefab `_clips` 引用 | [0]–[4] 全部有效 UUID | **[5] 为 null** | **唯一差异** |
| 运行时 State | 5 个都存在（[Diag] 证实） | 不存在 | 由引用缺失导致 |

- intro 的资源与其它 5 个在各方面都一样，唯一的区别就是 Prefab 里没挂上它。
- 这也说明修复很简单：把 intro 重新挂进 Prefab 的 `_clips[5]` 即可，不需要动资源、不需要改代码、不需要改名字。

---

## 三、根因链（完整因果）

```
独立 Prefab 创建时（Windows，2026-12-07 前后）
  └─ SkeletalAnimation._clips 只填了 5 项，第 6 项（intro）引用丢失（null）
      └─ 运行时 instantiate + onLoad：clips setter 静默跳过 null（无警告）
          └─ _nameToState 只有 5 个 key，没有 intro
              ├─ setupClipWrapModes() 调 getState('intro') → null
              │    └─ 控制台警告：[SheepView] 动画 State 不存在，循环模式未设置： intro
              └─ attachModel 的 intro 播放守卫：getState('intro') 为 null
                   └─ 回退到 playClip(CLIP_IDLE)（开局播 idle，不报错、不崩）
```

- 当前行为是**优雅降级**：intro 播不出来，但开局能正常播 idle，游戏不崩、其余动画不受影响。
- 控制台的警告是真实的信号（不是误报），它正确地告诉你 intro State 缺失。

---

## 四、最小修改方案

### 方案 A（推荐）：编辑器里重新挂 intro 剪辑（30 秒，用户在 Windows 端操作）

1. 在 Cocos Creator 3.8.6 打开**测试工程**。
2. 在资源管理器找到 `assets/resources/sheep/fluffy-sheep-runtime.prefab`，双击打开。
3. 选中 Prefab 根节点上的 `SkeletalAnimation` 组件。
4. 看 `Clips` 数组：第 6 项（下标 5）应该是空的。
5. 从资源管理器找到 `assets/resources/sheep/fluffy-sheep-v2.glb`，展开它，找到 `intro.animation` 子资源，拖到 `Clips` 数组第 6 项的空槽里。
6. 保存 Prefab（Ctrl+S）。
7. 运行游戏场景预览，看控制台：
   - `[Diag] clips[5]: name="intro" duration=1.5`（不再是 NULL）。
   - `[Diag] _nameToState keys` 包含 `"intro"`。
   - 不再出现“动画 State 不存在，循环模式未设置： intro”。
   - 开局应播一次 intro（1.5s），播完回 idle。

- **只改 Prefab 一个文件的 `_clips[5]` 一个引用。** 不动 GLB、不动代码、不动场景、不动正式工程。
- 这是最标准、最安全的做法（编辑器处理引用，不会有 JSON 手改的风险）。

### 方案 B（备选）：用 21:53 版 Prefab 覆盖测试 Prefab

- 把用户 2026-12-07 21:53 上传的 `fluffy-sheep-runtime_2_t27k.prefab`（6 项 _clips 全有效）覆盖到测试工程的 `assets/resources/sheep/fluffy-sheep-runtime.prefab`。
- **风险**：21:53 版之后测试 Prefab 可能有其他改动（比如节点、组件调整），直接覆盖会丢掉那些改动。覆盖前须先 diff 两个 Prefab（除 `_clips` 外是否一致）。
- 只有在方案 A 因故做不了（比如编辑器里拖不进去）时才用方案 B，且覆盖前必须先备份当前测试 Prefab。

### 方案 C（不接受）：只改代码屏蔽警告

- 比如把 `setupClipWrapModes` 里对 intro 的警告去掉，或者把 intro 从循环列表里删掉。
- **这不修问题，只是把报错藏起来。** intro 依然播不出来。用户已明确要求“不要只通过修改日志或屏蔽报错来假装修复”，所以方案 C 不采用。
- 当前代码的 idle 回退是合理的降级（不是假装修复），保留它；真正的修复是方案 A/B。

### 诊断代码清理（修复验证后，另行批准再做）

- SheepView.ts 里的 `[Diag]` 打印（69 行）是临时的，验证完即删。
- 建议顺序：先做方案 A → 用 [Diag] 验证 intro State 已存在 → 再删 [Diag] 代码（删代码须另行批准，不在本报告里擅自删）。

---

## 五、对其他五个动画的影响

**无影响。** 逐项核对：

| 动画 | 当前状态 | 修复后 | 影响 |
|---|---|---|---|
| idle | State 存在，Windows 已证实正常播放 | 不变 | 无 |
| charge | State 存在（[Diag] 证实） | 不变 | 无 |
| sprint | State 存在（[Diag] 证实） | 不变 | 无 |
| landing | State 存在（[Diag] 证实） | 不变 | 无 |
| respawn_sheepish | State 存在（[Diag] 证实） | 不变 | 无 |
| intro | State 不存在（本报告根因） | **新增 State，恢复播放** | 唯一变化 |

- 修复只给 `_nameToState` 增加一个 `intro` 条目，不碰已有的 5 个 State。
- `setupClipWrapModes` 会给 intro 设置 `WrapMode.Normal`（一次播放，播完由 FINISHED 处理回 idle），与其它一次性动作一致。
- `playClip`、`sampleCharge`、`onLaunch`、`onLand`、`onLose` 等调用点都不需要改（它们查的 State 名本来就是对的）。
- 唯一行为变化：开局会播一次 1.5s 的 intro（以前是直接播 idle）。这是预期行为（intro 就是设计来开局播一次的）。

---

## 六、修改文件清单

| 文件 | 改动 | 是否须批准 |
|---|---|---|
| 测试工程 `assets/resources/sheep/fluffy-sheep-runtime.prefab` | `_clips[5]` 由 null 改为 `c80d0a86…@c11c5`（intro 引用） | **是（方案 A 由用户在编辑器里操作；方案 B 覆盖文件须用户明确批准）** |
| `SheepView.ts` | **本次不改**（名字、时序、回退逻辑都是对的） | — |
| GLB / .meta / 场景 / 正式工程 | **不改** | — |
| SheepView.ts 的 `[Diag]` 清理 | 修复验证后删 69 行诊断代码 | 是（另行批准） |

---

## 七、测试报告（验证方法）

### 本次诊断的验证（已完成，不需要 Windows 实测）

| 检查 | 方法 | 结果 |
|---|---|---|
| Prefab `_clips` | 读 21:53 版 Prefab JSON（只读） | 6 项全有效；[5]@c11c5 = intro |
| intro `.cconb` | 读 GLB .meta subMetas（只读） | c11c5：imported true，.cconb，1.5s |
| 名字一致性 | [Diag] 记录 + 引擎源码（2026-12-08 报告） | 裸名一致；后缀推断已证伪 |
| 时序 | 读 SheepView.ts 代码顺序 + 引擎源码 | onLoad 先于 getState；[Diag] 见 5 个 State |
| 差异对比 | 逐项对比 6 个剪辑的导入器/文件/UUID/名字 | 仅 Prefab 引用一项不同 |

### 修复后的验证（用户在 Windows 端操作，须用户执行）

| 步骤 | 操作 | 预期结果 |
|---|---|---|
| 1 | 按方案 A 在编辑器里把 intro 拖进 Clips 第 6 项，保存 | Prefab `_clips[5]` 不再是 null |
| 2 | 运行游戏场景预览，看控制台 `[Diag]` 行 | `clips[5]: name="intro" duration=1.5`；`_nameToState` 包含 `"intro"` |
| 3 | 看控制台警告 | 不再出现“动画 State 不存在，循环模式未设置： intro” |
| 4 | 看开局动画 | 开局播一次 intro（1.5s，羊亮相），播完自动回 idle |
| 5 | 试一次完整流程（蓄力 → 发射 → 落地 → 重生） | charge / sprint / landing / respawn_sheepish 都正常，intro 不影响它们 |
| 6 | 把控制台 `[Diag]` / `[Diag 1s]` 行原样发回 | 我核对后提请删除 [Diag] 代码 |

---

## 八、证据索引

| 证据 | 位置 |
|---|---|
| 21:53 版 Prefab（6 项 _clips 全有效） | `~/workspace/user/files/fluffy-sheep-runtime_2_t27k.prefab`（只读，未改） |
| 21:53 版 GLB .meta（intro c11c5 已导入） | `~/workspace/user/files/fluffy-sheep-v2.glb_3_kuh1.meta`（只读，未改） |
| 当前 SheepView.ts（437 行，含 [Diag] 与 intro 回退） | Linux 测试工程 `assets/scripts/components/SheepView.ts`，SHA `d2e05e82…`（只读，未改） |
| 2026-12-08 Windows [Diag] 结果 | MEMORY.md：“State 名为裸名（idle、charge、sprint、landing、respawn_sheepish），clips[5] 为 NULL、无 intro State” |
| 2026-12-08 专项只读排查报告 | Review 仓库 `reports/蓬松羊动画State全部不存在-专项只读排查-2026-12-08.md`（引擎源码核对、时序排除、后缀证伪） |
| 诊断 SheepView.ts 与交付说明 | Review 仓库 `reports/蓬松羊动画运行时诊断-SheepView-完整文件-2026-12-08.ts`、`reports/蓬松羊动画运行时诊断-交付说明-2026-12-08.md` |
