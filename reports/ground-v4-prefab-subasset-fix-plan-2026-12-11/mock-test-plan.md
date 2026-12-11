# Mock 测试设计：resolvePrefabSubUuid 与格式门

> 定位：Node 环境分支逻辑测试。**Mock 通过不等于 Creator 实机通过**：
> Mock 只能证明识别函数的判定逻辑与失败关闭行为，
> 不能证明 `loadAny` 子 uuid 在 Creator 3.8.6 场景进程内可加载、
> 不能证明 `createNode` / `instantiate` 分支行为、
> 不能证明 `scene:create-prefab` 在 3.8.6 生效。
> 实机结论一律以 acceptance-checklist.md 的验收证据为准。

## 测试方式（实施轮执行，本轮只设计）

- `resolvePrefabSubUuid` 是纯函数：测试脚本从修改后的 `main.js`
  提取该函数源码在 Node 中求值，或以测试副本 require；
  不启动 Creator、不读真实工程文件。
- 每个用例构造 `subMetas` 对象字面量，调用
  `resolvePrefabSubUuid('ground-v4', GLB_UUID, subMetas)`，
  断言返回 `ok` 值与 `prefabSubUuid` / `reason` 关键片段。
- 基线常量：`GLB_UUID = 'e8630a52-fdd9-49e5-8a1a-e661776d4b9f'`；
  合法子项：键 `f16a4`，值
  `{ importer:'gltf-scene', imported:true, id:'f16a4',
     uuid: GLB_UUID + '@f16a4', name:'ground-v4.prefab' }`。
- 全部用例另加一条通用断言：返回对象中不存在主 uuid 作为
  `prefabSubUuid` 的情况（无回退路径，见用例 9）。

## 用例表

| # | 用例 | subMetas 构造（与合法子项的差异） | 预期 |
|---|---|---|---|
| 1 | 当前真实 `.meta`：唯一 `f16a4` | 合法子项 + 若干 gltf-mesh / gltf-material 子项（importer 不同） | `ok:true`，`prefabSubUuid === GLB_UUID + '@f16a4'`。**已执行**（2026-12-11，完整真实 `.meta` 夹具）：唯一命中 `f16a4`，见 format-gate-verification.md |
| 2 | 没有 gltf-scene | 只有 gltf-mesh / gltf-material 子项 | `ok:false`，reason 含“有 0 个”与“不回退” |
| 3 | 存在两个 gltf-scene | 合法子项 + 另一个 gltf-scene 子项（键/id `aaaa1`，其余自洽） | `ok:false`，reason 含“有 2 个” |
| 4a | `imported === false` | 合法子项改 `imported:false` | `ok:false`，reason 含“imported 不是 true” |
| 4b | `imported` 为字符串 `'true'` | 合法子项改 `imported:'true'` | `ok:false`（严格等式，不做真值放行） |
| 4c | `imported` 字段缺失 | 合法子项删 `imported` | `ok:false` |
| 5a | 缺少 id | 合法子项删 `id` | `ok:false`，reason 含“id 不是有效字符串” |
| 5b | id 为空字符串 | `id:''` | `ok:false` |
| 5c | id 非字符串 | `id:12345` | `ok:false` |
| 6a | `key !== sub.id` | 键 `f16a4`，`id:'f16a5'`，uuid 改为 `GLB_UUID + '@f16a5'`（其余自洽） | `ok:false`，reason 含“不一致” |
| 6b | 键带 `@` 前缀 | 键 `'@f16a4'`，`id:'f16a4'`，其余合法 | `ok:false`（字面严格比较，不归一化） |
| 6c | id 带 `@` 前缀 | 键 `f16a4`，`id:'@f16a4'`，uuid `GLB_UUID + '@f16a4'` | `ok:false`（键与 id 不一致先触发） |
| 7a | 子 UUID 不匹配（id 段不同） | `uuid: GLB_UUID + '@fffff'`，键/id `f16a4` | `ok:false`，reason 含“uuid 不是” |
| 7b | 子 UUID 属另一资产 | `uuid: '11111111-2222-3333-4444-555555555555@f16a4'` | `ok:false` |
| 7c | 子 UUID 为裸主 uuid | `uuid: GLB_UUID` | `ok:false` |
| 8a | 名称不匹配 | `name:'ground-v4-copy.prefab'` | `ok:false`，reason 含“名称不是” |
| 8b | 名称缺失 | 删 `name` | `ok:false` |
| 9 | 无回退主 UUID 路径 | 对用例 2–8 的全部失败返回做通用断言；另对源码做静态检查：`resolvePrefabSubUuid` 与步骤 2.5/3 代码中不存在把 `glbUuid` 作为加载参数或失败兜底的分支 | 全部失败返回无 `prefabSubUuid` 字段或其值不等于 `GLB_UUID`；静态检查无回退分支 |
| 10 | subMetas 为空对象 | `{}` | `ok:false`，reason 含“有 0 个” |
| 11 | 子项为 null / 非对象 | `{ f16a4: null }` | `ok:false`（不进候选集，按 0 个处理，不抛错） |
| 12 | 两个 gltf-scene 且其一字段损坏 | 合法子项 + 损坏 gltf-scene 子项 | `ok:false`（唯一性先判定，不挑“好的那个”） |

## 格式门与回归测试

| # | 用例 | 预期 |
|---|---|---|
| F1 | `SUB_UUID_RE` 接受 `GLB_UUID + '@f16a4'` | 通过 |
| F2 | `SUB_UUID_RE` 拒绝裸 `GLB_UUID`、拒绝 `'@f16a4'`、拒绝含非 hex 后缀 | 全部拒绝 |
| F3 | `UUID_RE` 行为不变：接受裸主 uuid、拒绝带 `@` 后缀 | 与基线一致 |
| F4 | `readAndValidateGlbMeta` 以真实结构 `.meta` 样本（含 `@f16a4` 子 uuid）运行 | `ok:true`，返回 subMetas / subKeys / subCount。**已执行**（2026-12-11，完整真实 `.meta` 夹具 24 子项）：计划版 `ok:true, subCount=24`；原版误判无法判定，见 format-gate-verification.md |
| F5 | 同上但子 uuid 改裸 UUID | `indeterminate:true` 失败关闭 |
| R1 | 原有 67 项 Mock 断言全量回归（v0.1.2 安全修订测试集） | 全部通过，旧断言一字不改 |
| R2 | Node 真实加载修改后 `main.js`，导出方法齐全（trialRun / disassembleRun / confirmTrial / resetAll） | 加载成功、4 方法齐全（防 v0.1.0 式未定义引用） |
| R3 | `node --check` 修改后 `main.js` | 语法通过（仅语法，不作加载证据） |

## 判定标准

- 上表全部用例通过，才允许打包 v0.1.3 进入实机验收；
  任一失败先修代码或修测试并说明原因，不带病打包。
- 测试脚本与原始输出随实施交付留存（与 v0.1.2 审核材料同规矩）。
- 再次强调：以上全部是 Node Mock，只证明分支逻辑；
  Creator 3.8.6 实机行为以验收清单证据为准。
