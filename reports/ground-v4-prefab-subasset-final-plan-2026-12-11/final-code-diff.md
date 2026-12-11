# 最终最小代码差异、格式门范围与严格识别条件

> 基线：v0.1.2 安全修订版扩展（与提交 `c63ddaa9` 审核值一致）。
> 本文件是最终实施方案，**未实施**。全部 UUID 打码呈现：
> 主 uuid 记为 `e8630a52-****-****-****-********4b9f`，
> 子 uuid 记为 `e8630a52-…@<子 id>`。

## 一、修改文件总览

| 文件 | 变化 |
|---|---|
| `ylgj-scene-trial/main.js` | 三处修改（下述 1–3） |
| `ylgj-scene-trial/package.json` | 仅 `version` `0.1.2` → `0.1.3` |
| `ylgj-scene-trial/scene.js` | **不变**（`loadModelAsset` 与 uuid 种类无关；组装路径早已是 Prefab uuid 路径） |
| `ylgj-scene-trial/layout-trial.json` | **不变** |

独立 ZIP `ylgj-trial-run-ground-v4-2026-12-11-v013.zip`（恰好
4 文件），不覆盖 v0.1.2 原包与 Release；SHA-256 构建时计算、
解压逐文件复核后随包交付（本轮不生成 ZIP、不预造哈希）。

## 二、逐处差异（函数、位置、修改前后逻辑）

### 1. 新增 `SUB_UUID_RE`（main.js L409 后）

修改前：只有 `UUID_RE`（裸 UUID），子 uuid 的 `@<子 id>` 后缀
通不过，`readAndValidateGlbMeta` 对真实 `.meta` 误判无法判定。
修改后：新增子资产形状正则，主 uuid 校验仍用 `UUID_RE` 不变。

```js
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SUB_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}@[0-9a-f]+$/i;
```

### 2. `readAndValidateGlbMeta` 子 uuid 校验（main.js L481）

```diff
-if (!entry || typeof entry !== 'object' || typeof entry.uuid !== 'string' || !UUID_RE.test(entry.uuid)) {
+if (!entry || typeof entry !== 'object' || typeof entry.uuid !== 'string' || !SUB_UUID_RE.test(entry.uuid)) {
```

逻辑变化：全部子项的格式门从“裸 UUID”改为“子资产形状”；
其余结构断言（文件存在、JSON 合法、主 uuid 一致、subMetas
非空、indeterminate 失败关闭）全部不变。两个调用点
（步骤 2.5 识别前置、步骤 6 Prefab 校验）同时受益。

### 3. 新增 `resolvePrefabSubUuid()` + 步骤 2.5 + 步骤 3 改传子 uuid

新增纯函数（`readAndValidateGlbMeta` 之后）：

```js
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

`createOnePrefabInner` 步骤 2（Prefab 已存在分支）之后、
步骤 3 之前插入步骤 2.5：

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

步骤 3（main.js L701）唯一一行改动：

```diff
-const created = await callScene('createModelNode', [glbUuid, name]);
+const created = await callScene('createModelNode', [sub.prefabSubUuid, name]);
```

逻辑变化：临时节点来源从“GLB 主 uuid（不可直接加载）”改为
“.meta 中唯一确定的 gltf-scene Prefab 子资源 uuid”；
识别失败时在建节点前返回错误，零写入、零残留。

## 三、SUB_UUID_RE 适用范围与 24 项真实数据证据

适用范围：仅 `readAndValidateGlbMeta` 对全部 subMetas 子项的
**格式门**——保证每个子 uuid 都是 `<uuid>@<子 id>` 形状，
后续 subKeys 交叉核对才有意义。它不证明身份（mesh/material
等子项同样能通过），身份由六项严格条件证明；互不替代。
主 uuid 本身仍由 `UUID_RE` 与严格等式校验，不受影响。

真实数据兼容性（完整 `.meta` 夹具逐项核验，打码呈现；
完整夹具只留本地，核验脚本与原始输出见上一轮材料）：

| importer | 数量 | 符合 | 不符合 |
|---|---|---|---|
| gltf-scene | 1 | 1 | 0 |
| gltf-mesh | 6 | 6 | 0 |
| gltf-material | 11 | 11 | 0 |
| gltf-embeded-image | 3 | 3 | 0 |
| texture | 3 | 3 | 0 |
| **合计** | **24** | **24** | **0** |

全部子项 id 为 5 位十六进制裸 ID，uuid 为
`e8630a52-…@<子 id>`；全部 `key === id`、
`uuid === 主 uuid + '@' + id`、`imported === true`；
顶层无 `redirect` 字段。计划版格式门在真实夹具上
`ok=true, subCount=24`；原版误判无法判定；
主 uuid 不一致时计划版仍失败关闭。

## 四、resolvePrefabSubUuid 严格识别条件

全部满足才放行，任一不满足失败关闭，**绝不回退主 UUID**：

1. 唯一命中：`importer === 'gltf-scene'` 的子项恰好 1 个
   （0 个或 ≥2 个同等失败，不挑“好的那个”）；
2. `sub.imported === true`（严格等式，字符串 `'true'`、缺失均失败）；
3. `sub.id` 是有效非空字符串；
4. `key === sub.id`（字面严格比较，不做归一化；
   键或 id 带 `@` 前缀即失败——真实形式为裸 ID，已核对）；
5. `sub.uuid === glbUuid + '@' + sub.id`（锚定主 uuid，
   防跨资产子项冒充）；
6. `sub.name === name + '.prefab'`（辅助核对，不单独放行）。

缺失、歧义、格式异常一律走 `fail()` 返回错误，
调用方在建节点前停止；代码中不存在任何回退分支。
gltf-mesh / gltf-material / gltf-embeded-image / texture
不进候选集，不会被误识别为 Prefab。
原有主 UUID 身份校验、Prefab 六项校验、mesh 引用校验
全部原样保留，不被本次修改破坏。
