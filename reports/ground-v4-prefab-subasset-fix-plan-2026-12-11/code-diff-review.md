# 逐处代码修改方案与安全检查

> 基线：v0.1.2 安全修订版扩展源码（与提交 `c63ddaa9` 审核值一致）：
> `main.js` 1097 行 SHA-256 `af9182a1…`、`scene.js` 261 行
> SHA-256 `1009123c…`、`package.json` v0.1.2 SHA-256 `4ce85852…`、
> `layout-trial.json` SHA-256 `0a8f326e…`。
> 本文件是修改方案，**未实施**；行号均指基线文件。

## 一、最小修改范围（逐处）

### 1. `SUB_UUID_RE` 新增位置及用途

- 位置：`main.js` L409 `UUID_RE` 定义的下一行新增。
- 用途：**格式门**。`readAndValidateGlbMeta` 对全部子项做结构校验时，
  子 uuid 的合法形状是 `<主 uuid>@<子 id>`；原 `UUID_RE` 只接受裸 UUID，
  真实 `.meta`（子 uuid `e8630a52-…@f16a4`）会被误判“无法判定”。
  新正则只放宽到子资产形状，不放宽主 uuid 校验（`UUID_RE` 原样保留，
  主 uuid 相关校验不变）。

```js
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SUB_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}@[0-9a-f]+$/i;
```

### 2. `readAndValidateGlbMeta` 子资源 UUID 校验修改位置

- 位置：`main.js` L481，子项循环内的 uuid 合法性判断。
- 修改：`UUID_RE.test(entry.uuid)` → `SUB_UUID_RE.test(entry.uuid)`。
  其余逻辑（文件存在、JSON 合法、主 uuid 一致、subMetas 非空、
  subKeys 归一化映射、indeterminate 失败关闭）全部不变。
- 影响面：该函数两个调用点同时受益——步骤 2.5 的识别前置校验与
  步骤 6 `verifyPrefabFile` 的 `.meta` 校验；两处原本都会在
  真实 `.meta` 上误判，修复后按真实结构放行、结构不符仍失败关闭。

```diff
-if (!entry || typeof entry !== 'object' || typeof entry.uuid !== 'string' || !UUID_RE.test(entry.uuid)) {
+if (!entry || typeof entry !== 'object' || typeof entry.uuid !== 'string' || !SUB_UUID_RE.test(entry.uuid)) {
```

### 3. 新增 `resolvePrefabSubUuid()` 完整代码

- 位置：`main.js` 中 `readAndValidateGlbMeta` 之后、
  `collectPrefabRefs` 之前（与 `.meta` 处理代码相邻）。
- 性质：纯函数，只读入参 `subMetas`，无文件、网络、场景副作用；
  返回 `{ok:true, prefabSubUuid}` 或 `{ok:false, reason}`。

```js
// 从已校验的 subMetas 中唯一确定 gltf-scene Prefab 子资源。
// 识别条件（全部满足才放行；不存在 / 字段缺失 / 条件不符 / 歧义
// 一律失败关闭，绝不回退 GLB 主 uuid）：
//   ① importer === 'gltf-scene' 的子项恰好 1 个（唯一性明确检查）；
//   ② sub.imported === true；
//   ③ sub.id 是有效字符串；
//   ④ subMetas 的键与 sub.id 一致（字面严格比较，不做归一化；
//      完整 .meta 原文已核对：键 'f16a4'、id 'f16a4'，均为裸 ID）；
//   ⑤ sub.uuid 严格等于 glbUuid + '@' + sub.id；
//   ⑥ sub.name === name + '.prefab'。
function resolvePrefabSubUuid(name, glbUuid, subMetas) {
    const hits = [];
    const keys = Object.keys(subMetas);
    for (let i = 0; i < keys.length; i++) {
        const entry = subMetas[keys[i]];
        if (entry && entry.importer === 'gltf-scene') {
            hits.push({ key: keys[i], entry: entry });
        }
    }
    function fail(why) {
        return { ok: false, reason: 'Prefab 子资源识别条件不符（' + why + '）；已失败关闭，不回退 GLB 主 uuid' };
    }
    if (hits.length !== 1) {
        return fail('.meta 中 importer=gltf-scene 的子项有 ' + hits.length + ' 个，须恰好 1 个');
    }
    const key = hits[0].key;
    const sub = hits[0].entry;
    if (sub.imported !== true) { return fail('imported 不是 true'); }
    if (typeof sub.id !== 'string' || !sub.id) { return fail('id 不是有效字符串'); }
    if (key !== sub.id) { return fail('subMetas 键 ' + key + ' 与 id ' + sub.id + ' 不一致'); }
    if (sub.uuid !== glbUuid + '@' + sub.id) {
        return fail('uuid 不是 ' + glbUuid + '@' + sub.id + '（实际 ' + sub.uuid + '）');
    }
    if (sub.name !== name + '.prefab') {
        return fail('名称不是 ' + name + '.prefab（实际 ' + sub.name + '）');
    }
    return { ok: true, prefabSubUuid: sub.uuid };
}
```

### 4. `createOnePrefabInner()` 步骤 2.5 插入位置

- 位置：步骤 2（Prefab 已存在分支，L680–695）结束之后、
  步骤 3 注释（L697）之前。步骤 2 已存在且校验通过时直接返回，
  不进入 2.5（无需建节点）；只有需要新建 Prefab 时才识别子资源。
- 行为：先 `readAndValidateGlbMeta(name, glbUuid)` 做结构校验，
  再 `resolvePrefabSubUuid` 做身份识别；任一失败写
  `result.error` 并返回，不建临时节点、不写待确认记录。

```js
// 2.5) 从 .meta 唯一确定 Prefab 子资源 uuid（失败关闭，不回退主 uuid）
const metaCheck = readAndValidateGlbMeta(name, glbUuid);
if (!metaCheck.ok) {
    result.error = 'Prefab 子资源识别失败：' + metaCheck.reason;
    error(result.error);
    return result;
}
const sub = resolvePrefabSubUuid(name, glbUuid, metaCheck.subMetas);
if (!sub.ok) {
    result.error = sub.reason;
    error(result.error);
    return result;
}
result.steps.prefabSubUuid = sub.prefabSubUuid;
log(name + '：Prefab 子资源 uuid=' + sub.prefabSubUuid + '（gltf-scene）');
```

### 5. 步骤 3 改传 Prefab 子资源 UUID

- 位置：`main.js` L701，唯一一行改动。

```diff
-const created = await callScene('createModelNode', [glbUuid, name]);
+const created = await callScene('createModelNode', [sub.prefabSubUuid, name]);
```

### 6. `scene.js` 为什么保持不变

- `loadModelAsset(uuid)`（L39–48）只把 uuid 交给
  `assetManager.loadAny({uuid})`，不区分主/子 uuid、无格式假设；
  传入子 uuid 即按子 uuid 加载，函数无需改动。
- `createModelNode(glbUuid, name)`（L107–123）逻辑对任何可加载
  资产 uuid 成立；参数名是命名问题，改名属可选可读性修订，
  与功能修复分开，避免混审，本次不动。
- `createNodeFromAsset`（L53–71）运行时判断 createNode /
  instantiate 两分支，覆盖 Prefab 资产的两种可能形态；
  `placeAssembly`（L190）早已用同一路径加载 Prefab uuid，
  修复只是让建节点路径与组装路径一致。
- 不改 `scene.js` 也意味着菜单②拆除安全门、场景名检查等
  已审核逻辑零触碰，回归面最小。

### 7. `package.json` 版本号

- `version`: `0.1.2` → `0.1.3`。其余字段（菜单、消息映射、
  scene 脚本注册、editor 版本要求）不变。

## 二、安全逐项检查

| 检查项 | 结论 | 依据 |
|---|---|---|
| 只接受唯一的 gltf-scene 子资源 | ✅ | 条件①先计数后判定，`hits.length !== 1` 即失败；0 个与 ≥2 个同等失败关闭 |
| `imported === true` | ✅ | 条件②严格等式；`'true'` 字符串、`1`、缺失均失败 |
| 有效字符串 id | ✅ | 条件③类型 + 非空双查 |
| `key === sub.id` 不归一化 | ✅ | 条件④字面严格比较；键或 id 带 `@` 前缀即不一致、失败关闭（真实形式为裸 ID，已核对） |
| `sub.uuid === glbUuid + '@' + sub.id` | ✅ | 条件⑤严格等式；锚定主 uuid，防跨资产子项冒充 |
| `sub.name === name + '.prefab'` | ✅ | 条件⑥严格等式；名称只作辅助核对，不单独放行 |
| 不存在 / 字段缺失 / 校验失败 / 多候选 → 失败关闭 | ✅ | 全部走 `fail()` 返回 `ok:false`，调用方写 error 并 return，不建节点 |
| 绝对不回退主 UUID | ✅ | 代码中无任何回退分支；失败路径只返回错误，步骤 3 只在识别成功后执行且只传子 uuid |
| 主 UUID 身份校验不被破坏 | ✅ | L675 取 uuid、L468 `.meta` 归属核对、L682/L762 校验调用全部原样；`UUID_RE` 保留 |
| Prefab 六项校验不被破坏 | ✅ | `verifyPrefabFile` 本体不动；仅其 `.meta` 前置校验的格式门放宽到真实结构，六项标准不变 |
| mesh 引用校验不被破坏 | ✅ | `collectPrefabRefs` 按 `@` 切分、base 与主 uuid 核对、@sub 与 subKeys 交叉核对，全部原样 |
| 不误识别 gltf-mesh / gltf-material 等 | ✅ | 候选收集只认 `importer === 'gltf-scene'` 精确等式；其他 importer 不进候选集；即使误入，条件②–⑥仍须全过 |

补充说明：

- 格式门与身份门分工不变：`SUB_UUID_RE` 保证全部子项形状合法，
  六项条件证明唯一子项身份；互不替代（见核验报告 §6）。
- 识别函数为纯函数，无副作用；失败时扩展不写任何文件、
  不建场景节点、不触碰资产（见 risk-and-rollback.md 不污染保证）。
- 已知残余风险：`loadAny` 子 uuid 在用户 3.8.6 环境的实际结果
  未实测；`createNodeFromAsset` 实际分支未定；两者均由实机验收
  判定，不在本方案中预设结论。
