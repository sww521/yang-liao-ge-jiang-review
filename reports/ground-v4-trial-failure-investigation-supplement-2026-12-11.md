# 羊了个犟｜v0.1.2 试跑失败专项调查·补充（只读，不修复）

> 补充日期：2026-12-11
> 依据：ChatGPT 对专项调查报告的初步审核意见（核心定位认可，暂不批准任何修复）
> 只读：未改代码、未提交、未发布、未安装、未运行试跑。
> 先说最重要的两点：
> ① 本补充承认主报告的一处表述越界并予以更正（§5）：步骤 2 的返回值
> 从未被直接记录，主报告写“步骤 2 正确返回 null”是推断当作了核实，
> 应改为“未直接核实；最一致的解释是返回 null”。
> ② `ground-v4.glb.meta` 在本机不存在（§4），gltf-scene 子资源的完整定义
> 无法提供，只能列出需要取回的确切内容与第三方结构预览。
> 本次修订（2026-12-11，按 ChatGPT 复核意见）：统一 Fix 2 为一律失败关闭
> （不得回退 GLB 主 uuid）；修正步骤 2 表述（§7 第 4 点）；新增 §9 只读取证清单。

## §0 自我更正（主报告 §2.1 / §3.4 的一处越界）

主报告写道：“步骤 2 正确返回 null（prefab 不存在）”“步骤 1、2 已成功”。
其中“步骤 1 成功”有直接证据（§5.1），成立；
“步骤 2 返回 null”没有直接证据，不成立，应更正为：

> 步骤 2 的返回值**未被直接记录**（扩展没有记录该返回值的日志，
> `last-run.json` 也不保存它，见 §5.2）。能确定的只有：
> 流程到达步骤 3，逻辑上等价于 `!(existing && existing.uuid)`；
> 结合磁盘上无 prefab 文件、且 `query-asset-info` 对不存在的资产
> 返回 null 的接口契约，“返回 null”是最一致的解释，但不是直接观测到的返回值。

## §1 scene.js 第 35–55 行完整源码（逐字）

文件：`hidden_files/level1-scene-landing-2026-12-11/line-b/trial/ylgj-scene-trial/scene.js`
（安全修订版，261 行；与提交 `c63ddaa9` 的审核值一致）

```js
    const scene = director.getScene();
    return scene || null;
}

function loadModelAsset(uuid) {
    return new Promise(function (resolve, reject) {
        const { assetManager } = require('cc');
        assetManager.loadAny({ uuid: uuid }, function (err, asset) {
            if (err) { reject(err); return; }
            if (!asset) { reject(new Error('loadAny 返回空资源：' + uuid)); return; }
            resolve(asset);
        });
    });
}

// 把已加载的模型资源实例化成节点。分两支（只用引擎 API，不拼序列化数据）：
// A. 资源有 createNode 方法（模型资源常规路径）——走回调；
// B. 资源是 Prefab 类（GLB 主资源在 3.8 下的另一种形态）——走 cc.instantiate。
function createNodeFromAsset(asset) {
    return new Promise(function (resolve, reject) {
        if (typeof asset.createNode === 'function') {
```

注：第 42 行 `assetManager.loadAny({ uuid: uuid}, …)` 即本次失败的请求点
（主报告 §3）；第 51–52 行注释中的“GLB 主资源在 3.8 下的另一种形态”
是扩展作者的假设写法，未经 3.8.6 实测证实，不得当作 API 事实。

## §2 main.js 第 340–370 行完整源码（逐字）

文件：`hidden_files/level1-scene-landing-2026-12-11/line-b/trial/ylgj-scene-trial/main.js`
（安全修订版，1097 行）

```js
layerCounts: placed.layerCounts || {},
};
if (result.ok) {
log('==== 预览组装全部完成：' + placed.placed + ' 个实例全部到位（分层计数见报告）====');
} else {
warn('==== 预览组装部分完成：已摆 ' + placed.placed + ' / 应摆 ' + placements.length + '（共 ' + layout.instances.length + ' 个实例；缺 Prefab 资产：' + (missing.join('、') || '无') + '）====');
warn('部分组装不是失败：已摆的实例可先目视核对；缺的实例是 ground-v4 的 Prefab 未建成，请先解决 Prefab 创建问题再重跑试跑 ①（已摆实例会先拆除重摆，不会重复）。');
}
return result;
}

// ---- 调编辑器自身接口创建 Prefab（官方 FAQ 调用） ----
// 3.8.x 上该消息被报告为 brittle（不可靠），所以本函数只负责“发送”，
// 成败一律由后面的 asset-db 轮询 + 文件校验判定，不轻信发送成功。
async function sendCreatePrefab(nodeUuid, targetPrefabUrl) {
if (typeof Editor.Ipc!== 'undefined' && Editor.Ipc && typeof Editor.Ipc.sendToPanel === 'function') {
Editor.Ipc.sendToPanel('scene', 'scene:create-prefab', nodeUuid, targetPrefabUrl);
return;
}
// 3.8 新版消息通道，与上者等价；仅当 Editor.Ipc 不可用时走这里。
await Editor.Message.send('scene', 'create-prefab', nodeUuid, targetPrefabUrl);
}

// ---- 删除临时场景节点（让场景恢复原状；不自动保存场景） ----
// v0.1.2：返回明确的清理结果 { ok, removed, reason }。
//   ok=true：删除成功，或经场景脚本核实节点本来就不存在（removed=false）。
//   ok=false：删除失败、场景脚本无响应、返回状态不明确——调用方必须按失败处理，
//   不得把“删了”当成已确认。场景脚本侧（scene.js removeNode）删除后会从场景根
//   重新查找该 uuid，确认不在场景树里才返回 ok:true，删除结果以它为准。
async function cleanupSceneNode(name, nodeUuid) {
if (!nodeUuid) { return { ok: true, removed: false, reason: '无临时节点需要清理' }; }
```

注：第 356 行 `Editor.Ipc.sendToPanel('scene', 'scene:create-prefab', nodeUuid, targetPrefabUrl)`
与官方 FAQ 逐字一致；第 359 行回退分支无官方来源（主报告 §4.4，Fix 3 处理）。

## §3 main.js 第 680–730 行完整源码（逐字）

文件同 §2。第 680 行即步骤 2，第 701 行即步骤 3（失败点），第 722 行起是步骤 4。

```js
const existing = await queryAssetInfo(targetPrefabUrl);
if (existing && existing.uuid) {
const check = verifyPrefabFileSafe(name, glbUuid);
if (check.ok) {
result.ok = true;
result.skipped = true;
result.prefabUuid = existing.uuid;
result.steps.verify = check;
log(name + '：Prefab 已存在且校验通过（' + existing.uuid + '），跳过创建。');
if (check.note) { warn(name + '：' + check.note); }
return result;
}
result.error = 'Prefab 已存在但文件校验失败：' + check.reason + '（请按 01-试跑操作步骤.md 第 10 步回退删除后重跑）';
error(result.error);
return result;
}

// 3) 场景里必须有个打开的场景；把模型根节点临时放进场景
let nodeUuid = null;
let via = '';
try {
const created = await callScene('createModelNode', [glbUuid, name]);
if (!created ||!created.ok ||!created.uuid) {
result.error = '场景脚本创建模型节点失败：' + (created && created.error? created.error: JSON.stringify(created));
error(result.error);
return result;
}
nodeUuid = created.uuid;
ctx.nodeUuid = nodeUuid; // v0.2.0：记下临时节点，供外层异常兜底清理用
via = created.via || '';
result.steps.nodeUuid = nodeUuid;
result.steps.via = via;
log(name + '：临时场景节点已创建，uuid=' + nodeUuid + (via? '（经 ' + via + '）': ''));
} catch (e) {
result.error = '调用场景脚本失败：' + (e && e.message? e.message: e);
error(result.error);
return result;
}

// 4) 调编辑器自身接口创建 Prefab
try {
await sendCreatePrefab(nodeUuid, targetPrefabUrl);
result.steps.createSent = true;
} catch (e) {
result.error = '发送 scene:create-prefab 失败：' + (e && e.message? e.message: e);
const cleaned = await cleanupSceneNode(name, nodeUuid);
result.steps.cleanup = cleaned;
if (!cleaned.ok) {
result.error += '临时节点清理未确认（' + (cleaned.reason || '未知') + '），场景可能残留名为 ' + name + ' 的临时节点，请人工删除后再重跑。';
}
error(result.error);
```

关键结构（与 §5 的核实直接相关）：

- 步骤 2（L680–696）对 `queryAssetInfo` 的返回值**没有任何日志**：
只有进入 `if (existing && existing.uuid)` 分支时才有日志
（L689“Prefab 已存在且校验通过”或 L693“已存在但校验失败”）。
返回 null / 无 uuid 对象时，代码静默通过，不留任何记录。
- 步骤 3（L701–717）有两条失败路：L702–706（`created.ok` 为 false，
“场景脚本创建模型节点失败”）与 L713–716（`callScene` 抛错，
“调用场景脚本失败”）。本次走的是后者——`loadModelAsset` 的 reject
导致整个 `createModelNode` 调用被拒，`created` 根本没有返回。
- `result.steps`（写进 `last-run.json` 的报告）只记录
`glbUuid`、`nodeUuid`、`via` 等，不记录步骤 2 的查询返回值。

## §4 ground-v4.glb.meta 中 gltf-scene 子资源的完整定义

**无法提供。** 核查结果：

- 本机 Linux 测试工程内 0 个 `.meta` 文件（`find` 全工程）；
整个 `~/workspace` 内 0 个 `*.glb.meta`、0 个 `ground-v4.glb.meta`。
`.meta` 由 Creator 导入时生成，只存在于用户 Windows 工程内，
本机没有任何副本。
- 用户此前提供的 `.meta` 事实只有顶层四项：
UUID=`e8630a52-fdd9-49e5-8a1a-e661776d4b9f`、Importer=`gltf`、
Version=`2.3.13`、Imported=True。**`subMetas` 内容从未提供**，
gltf-scene 子项的完整定义不在本机任何记录里。

**需要取回的确切内容**（Windows 上 `assets/resources/level1/ground-v4.glb.meta` 全文，
或至少以下两部分）：

1. `redirect` 字段的完整值（若存在）。
2. `subMetas` 对象的全部条目：每个 `@<子 id>` 键对应的全部字段
（`uuid`、以及有无类型 / importer / 名称类字段）。

**第三方结构预览（仅作“去找什么”的指引，不得当作本文件的事实）**：

公开示例工程的模型 `.meta` 分析（DeepWiki 对 `cocos-example-ball` 的整理，
FBX 模型，非本工程、非官方文档）称：

> 每个子资产的标识由父 UUID + 子资产 ID 组成；
> `.meta` 中的 `redirect` 字段指向“游戏系统实例化时应使用的主 prefab UUID”，
> 形如 `1f61dfda-8178-4d63-95f1-77c220eb0f7c@14177`，代表 `ball.FBX.prefab` 资产；
> 场景 Prefab 条目为 `ball.FBX.prefab`（ID: 14177），即“实例化用的主 prefab”。
>

若该结构适用于本工程的 glTF 导入，则 gltf-scene 子项的定义应为：
`subMetas` 中某一 `@<子 id>` 条目（其 `uuid` 形如
`<主 uuid>@<子 id>`），且 `.meta` 的 `redirect` 字段指向它。
**在取回真实 `.meta` 之前，以上只是待验证的查找线索，
不得写入任何修复代码作为依据。**

## §5 步骤 1、2 返回值的逐步核实

核实方法：逐行追踪返回值在代码中的唯一来源与唯一去向，
区分“直接证据”“逻辑蕴含”“接口契约推断”三级，越界处明确标出。

### 5.1 步骤 1（`main.js` L669）：返回值已核实

```js
// L669–677
const glbInfo = await queryAssetInfo(targetGlbUrl);
if (!glbInfo ||!glbInfo.uuid) { … '找不到 GLB' … return result;}
const glbUuid = glbInfo.uuid;
result.steps.glbUuid = glbUuid;
log(name + '：GLB uuid=' + glbUuid);
```

- **直接证据**：报错 `download failed: import://e8/e8630a52-….json`
中的 uuid，与 `loadAny({uuid: glbUuid})` 传入的 `glbUuid` 是同一个值；
而 `glbUuid` 在代码中的唯一来源是步骤 1 的返回值 `glbInfo.uuid`
（扩展内无任何硬编码 uuid）。因此步骤 1 必定返回了一个
`uuid === 'e8630a52-fdd9-49e5-8a1a-e661776d4b9f'` 的对象，
流程才走到步骤 3。另：该值与用户提供的 `.meta` 主 uuid 一致，
旁证成立。
- **未核实的部分**：`glbInfo` 的其余字段（`type`、`path`、`url`、
`isSubAsset`、`imported`、`invalid`）从未被记录——扩展只取了 `uuid`
字段并只把 `uuid` 写进日志与报告。**GLB 主资源的 `type` 字段值
至今未知**，这是 H1/H2 裁决缺失的关键证据之一（见 §6）。

### 5.2 步骤 2（`main.js` L680）：返回值未直接核实（更正）

```js
// L680–681
const existing = await queryAssetInfo(targetPrefabUrl);
if (existing && existing.uuid) { …分支内返回…}
```

三级核实：

| 级别 | 内容 | 结论 |
|---|---|---|
| 直接证据 | 扩展的日志与 `last-run.json` 中有无步骤 2 返回值的记录 | **无**。步骤 2 无返回值日志（§3）；`result.steps` 不保存它。因此“返回 null”**无法从试跑记录中直接核实** |
| 逻辑蕴含 | 流程到达步骤 3（L701 已执行，有报错为证） | 仅能推出 `!(existing && existing.uuid)`，即：返回值是 null / undefined / 无 uuid 的对象，三者之一。**推不出“必定是 null”** |
| 接口契约推断 | `query-asset-info` 的消息定义为 `result: AssetInfo \| null`（论坛引用的消息定义，见下）；磁盘上 prefab 文件与 `.meta` 均不存在（用户直接核查） | 最一致的解释是返回 null。但“不存在的资产返回 null”是接口契约的**预期行为**，不是本次观测到的返回值 |

接口契约依据（论坛引用的 asset-db 消息定义）：

```
'query-asset-info': {
params: [ string, // uuid | url | path],
result: AssetInfo | null,
},
```


另：`queryAssetInfo` 自身（`main.js` L196–205）对异常也返回 null
（catch 内 warn 后 `return null`）。因此“返回 null”还有另一种成因：
查询本身抛错。若属此情况，Console 应有一条
`查询 asset-db 失败：db://assets/resources/level1/ground-v4.prefab` 的 warn——
用户未提供完整 Console 日志，无法排除，也无法确认。
**要直接核实步骤 2 的返回值，唯一办法是：改代码记录该返回值
（本次只读轮不允许），或重跑试跑并保留完整 Console 日志
（本次不允许）。在此之前，步骤 2 的精确返回值写“未直接核实”。**

## §6 Creator 3.8.6 加载三种资源的实际 API、类型与官方依据

### 6.1 对照表（“已确认”与“待验证”分开写）

| 资源 | 引用方式（已确认） | 加载 API（已确认） | 返回类型（3.8.6） | 官方依据 |
|---|---|---|---|---|
| GLB 主资源 | `db://assets/resources/level1/ground-v4.glb` → `asset-db query-asset-info` → uuid | `assetManager.loadAny({uuid})`（引擎通用 API；场景脚本内同样用于 prefab，`scene.js` L190） | **待验证**。`AssetInfo.type` 字段值未知（步骤 1 只记录了 uuid，§5.1）；`loadAny` 返回的具体类未知（H1/H2 的核心未知项） | `loadAny` 签名见 API 文档（取回的是 3.2 版，3.8 版未取回）；`query-asset-info` 返回 `AssetInfo \| null` 见论坛消息定义 |
| gltf-scene 子资源（→ Prefab） | ① 编辑器内：模型节点下自动生成的 `.prefab` 子资产，拖拽进 Hierarchy；② 运行时：按路径 + 类型加载（`resources.load("<无扩展名路径>", Prefab, …)`，为 3.3 文档 Mesh 示例的同机制类推，Prefab 变体未逐字展示）；③ 按 uuid：`.meta` 的 `redirect` 字段值（`<主 uuid>@<子 id>` 形式，第三方证据，待真实 `.meta` 确认）→ `loadAny({uuid})` | ② `resources.load` / 场景脚本内 `loadAny({path, type})`（后者在场景进程是否可用**待验证**）；③ `loadAny({uuid})` | 应为 `cc.Prefab`（转换表：glTF Scene → Prefab） | 转换关系与自动生成 `.prefab`：3.4 手册 glTF 页与模型页；按路径 + 类型加载子资源：3.3 手册动态加载页；`redirect` 字段：第三方 DeepWiki（须真实 `.meta` 确认） |
| gltf-mesh 子资源（→ Mesh） | ① 按路径 + 类型：`resources.load("Monster/monster", Mesh, …)`（官方逐字示例）；② 按 uuid：`.meta subMetas` 中对应 `@<子 id>` 条目的 uuid → `loadAny({uuid})` | 同上 | `cc.Mesh`（转换表：glTF Mesh → Mesh） | 3.3 手册动态加载页（Mesh 示例逐字）；3.4 手册 glTF 页（转换表） |

### 6.2 官方依据原文（已取回版本，版本差异如实标注）

- **转换关系**（3.4 手册）：
“glTF Scene → Prefab；glTF Mesh → Mesh；glTF Skin → Skeleton；
glTF Material → Material；glTF Texture → Texture；glTF Image → Image；
glTF Animation → Animation Clip。”
“After import, the glTF scene will be converted to a prefab asset in Creator…”

- **自动生成 `.prefab` 与编辑器用法**（3.4 手册）：
“`.prefab` -- Prefab files that are automatically generated on import”；
“drag the **root node** of the **model** file directly … to complete the node creation.
Alternatively, … select the `.prefab` file under the model file node, and drag it …”

- **按路径 + 类型加载子资源**（3.3 手册，Mesh 示例逐字）：
`resources.load("Monster/monster", Mesh, (err, mesh) => {…});`

- **`.meta` 与 Library 的官方说明**（4.0 手册，版本差异已标注）：
“All asset files will generate a `.meta` configuration file … provides the unique
identification (**UUID**) of the asset…”；
“After the asset is imported, new data will be generated and stored in the project's
**Library** folder… When a library is lost or damaged, just delete the entire library
folder and open the project, and the asset library will be rebuilt.”

（注：该页为 4.0 手册；3.8 手册对应页本次未取回，Library 重建的说法
仅作恢复方向的参考，不作 3.8.6 的定论。）
- **`query-asset-info` 契约**：返回 `AssetInfo | null`，
`AssetInfo` 含 `uuid / path / url / type / isSubAsset / imported / invalid`
等字段（论坛引用的消息定义，字段清单在引用中被截断，未逐字取全）。

- **`Asset.createNode`**：基类可选方法（3.2 API 文档；3.8 版未取回）。


### 6.3 仍待验证（不得猜测）

1. GLB 主资源的 `AssetInfo.type` 在 3.8.6 下的值（需完整记录一次
`query-asset-info` 返回值，或读 `.meta` 的 `redirect` / importer 字段）。
2. `loadAny({uuid: GLB 主 uuid})` 在 3.8.6 下应返回的具体类型、
以及该类型是否实现 `createNode`（H1/H2 的核心）。
3. `.meta` 的 `redirect` 字段是否存在、值是什么（§4）。
4. 场景脚本进程内 `loadAny({path, type})` 是否可用。
5. 上述引用的 3.3 / 3.4 / 3.5 / 3.2 / 4.0 文档与 3.8.6 是否一致
（3.8 手册对应页本次未取回）。

## §7 gltf-scene 是否能生成可用 Prefab，与准确的资源引用方式

**判断：能。** 依据（官方，3.4 手册）：glTF Scene 导入后转为 Prefab 资产，
且模型导入时自动生成 `.prefab` 子资产；编辑器用法是拖拽该子资产进场景。
“可用”的含义是：该 Prefab 是引擎认可的、可实例化的标准 Prefab 资产，
不是占位或中间产物。

**准确的资源引用方式（按可靠程度排序）**：

1. **编辑器内（已确认）**：在 Assets 面板展开 `ground-v4.glb` 节点，
拖拽其下的 `.prefab` 子资产到 Hierarchy。这是官方文档逐字写明的用法。
2. **运行时按路径 + 类型（机制已确认，Prefab 变体为类推）**：
`resources.load("level1/ground-v4", Prefab, (err, prefab) => {…});`
——路径为无扩展名的模型路径，类型为 `Prefab`。
该写法是 3.3 手册 Mesh 示例（`resources.load("Monster/monster", Mesh, …)`）
的同机制类推；Mesh 变体逐字有据，Prefab 变体未逐字取回，
实施前须以 Windows 实机为准。
3. **按 uuid（待真实 `.meta` 确认后可用）**：
取 `.meta` 的 `redirect` 字段值（形如 `<主 uuid>@<子 id>`），
用 `loadAny({uuid: <redirect 值>})` 加载。
该方式的字段存在性与值的形式须以 §4 取回的真实 `.meta` 为准；
在取回之前，不得把任何猜测的 `@<子 id>` 写进代码。
4. **不得使用的引用方式**：`db://assets/resources/level1/ground-v4.prefab`。
本次流程未进入 Prefab 已存在分支；步骤 2 实际返回值未被直接记录，
查询异常是否发生也未排除（§5.2）；Windows 磁盘检查未发现独立的
`ground-v4.prefab` 文件。因此不得把该地址当作自动生成的 Prefab 子资产地址
来使用；该子资产的地址不是“模型路径换扩展名”。

**与本试验的关系（重要区分）**：试验的交付物始终是**新建的独立
`ground-v4.prefab` 文件**（经 `scene:create-prefab` 生成、经六项校验），
不是直接使用自动生成的子资产 Prefab。gltf-scene Prefab 在 Fix 2 中
只担任**临时节点的来源**（用它实例化出节点，再由 `scene:create-prefab`
序列化为新的独立文件）；临时节点来源换了，交付物与校验标准不变。

## §8 Fix 1、Fix 2、Fix 3 的风险、必要性、验证方法

通则（先立规矩，再逐项分析）：
**检查 library 内部文件不是根本修复**（见各修复的“必要性”栏）；
**Mock 测试不是 Creator 实机验证**（见各修复的“验证方法”栏，
Mock 与实机验证分开列，不得混写）。

### Fix 1——失败定性 + 导入文件预检

- **内容**：步骤 3 之前检查 `library/<uuid 前两位>/<uuid>.json` 是否存在，
缺失则直接失败关闭并点名缺失文件与恢复动作（编辑器重新导入）；
步骤 3 的 catch 增加 `download failed` + `import://` 的报错映射兜底。
- **必要性：诊断性必要，治疗性为零。**
它不让试跑通过，只让失败变得可读、可行动（从一句原始下载报错，
变成“缺哪个文件、该做什么”）。若 H1 成立，真正的恢复动作是
编辑器重新导入（或按官方说法删 library 重建），Fix 1 只是把用户
引向那个动作；若 H2 成立，Fix 1 完全治不了本。
**明确：library 文件存在性检查是诊断探针，不是根本修复；
不得以“加了预检”宣称“修好了失败”。**
- **风险**：
1. 布局假设风险（低）：预检假定 library 布局为
`library/<前两位>/<uuid>.json`。该布局由本次报错 URL 本身
（`import://e8/…` ↔ `library/e8/…`）与用户实测相互印证，
风险低；但若某工程改了 library 位置，预检会误判健康资产为缺失。
缓解：预检失败文案须写明“按标准布局未找到该文件”，并保留
catch 映射作为第二道。
2. 误导风险（中）：预检把“文件不存在”等同于“导入数据缺失”，
但文件不存在也可能只是 library 尚未生成（如导入进行中）。
缓解：预检只在“文件不存在”时失败关闭，不删除、不修改任何文件；
文案写“请确认导入完成后再重跑”。
3. 零行为风险：预检本身只读磁盘，不写、不删、不改场景与资产。
- **验证方法**：
- Mock 可验证的：分支逻辑——文件存在时放行、不存在时按新文案失败、
catch 映射只在 `download failed` + `import://` 同时出现时触发。
（Mock 只能证明分支逻辑，不能证明真实编辑器行为。）
- 只有 Windows Creator 实机可验证的：① 缺失主文件的工程上跑试跑，
得到新文案且不建临时节点；② 健康工程上跑试跑，预检放行、
流程与原来一致。两者缺一不可。

### Fix 2——改走自动生成的 Prefab 子资源

- **内容**：步骤 1 之后读 `.meta`，仅当真实 `.meta` 能唯一确定
gltf-scene 转成的 Prefab 子资源时，才取该子资源 uuid 传给
`createModelNode` 替代主 uuid；子资源不存在、无法识别或存在歧义时，
一律失败关闭，**不得回退 GLB 主 uuid**。子资源的识别依据
（`redirect` 字段或子项字段）以取回的真实 `.meta` 为准；
`redirect` 结构目前只是第三方线索，未经 Creator 3.8.6 验证，
不得写成已确认事实。
- **必要性：视 H1/H2 裁决而定，不是无条件必要。**
若 H2 成立（主 uuid 不可直接加载），Fix 2 是**必要的正确寻址**，
是根本修复的候选。若 H1 成立（导入损坏），Fix 2 只是**绕开损坏点的
变通**，根本修复是恢复导入（编辑器重新导入）；此时 Fix 2 可做可不做，
不得以它替代导入恢复。在 H1/H2 未裁决前，Fix 2 的必要性写“待定”。
- **风险**：
1. 识别错误风险（高，未消除）：Prefab 子项的识别依赖 `.meta` 的
`redirect` / 子项字段，而真实 `.meta` 尚未取回（§4）。
若识别规则猜错，可能把 mesh 或其他子资产当成 Prefab 加载，
建出错误节点并序列化为错误的独立 prefab——**比 loud 失败更坏**。
缓解：识别必须 fail-closed——只有真实 `.meta` 能唯一确定 Prefab 子资源时才用；
不存在、无法识别或存在歧义时一律失败关闭，不得回退 GLB 主 uuid；
识别规则本身须以真实 `.meta` 为准，不得猜测。
2. 覆盖不全风险（中）：若 H1 成立且导入损坏，Prefab 子项的导入文件
也可能缺失或损坏，Fix 2 会以另一个 uuid 报同样的下载失败。
缓解：Fix 1 的预检与报错映射须同时存在，使新失败同样可读。
3. 回归风险（中）：改动核心路径（步骤 1→3 的寻址），影响全部后续步骤；
但 `verifyPrefabFile` 的 mesh 引用校验（base uuid + `@sub` 交叉核对）
不受寻址方式影响，交付物标准不变。
- **验证方法**：
- Mock 可验证的：仅分支逻辑——真实 `.meta` 能唯一确定 Prefab 子资源时
取该子资源 uuid；不存在、无法识别或存在歧义时一律失败关闭
且不回退 GLB 主 uuid。**Mock 不能证明子项 uuid
在真实编辑器里可加载、不能证明 `createNode` / `instantiate` 分支
在真实资产上的行为。**
- 只有 Windows Creator 实机可验证的：① 取回真实 `.meta` 后识别规则
命中唯一的 Prefab 子项；② 试跑通过步骤 3，Prefab 生成并通过六项校验，
6 实例摆放与回退演练通过；③ 负向：无 Prefab 子项的 GLB 上
代码失败关闭、不建错误节点。

### Fix 3——删掉未验证的回退调用

- **内容**：删掉 `sendCreatePrefab` 中 `Editor.Message.send('scene', 'create-prefab', …)`
的回退分支（`main.js` L359），改为抛明确错误。
- **必要性：低，卫生性清理，与本次失败无关。**
该分支在编辑器主进程中不可达（`Editor.Ipc` 恒存在），本次失败
也未执行到它。删掉的唯一理由是“不留未经证实的调用”，
不是“它导致了失败”。可做可不做，不进入修复主线。
- **风险**：几乎为零。删掉后，若某环境 `Editor.Ipc` 不可用，
行为从“尝试一个未经证实的调用”变为“抛明确错误”——
诊断性更好；没有证据表明该回退在任何环境真实工作过。
- **验证方法**：
- Mock 可验证的：`Editor.Ipc` 缺失时抛明确错误（分支逻辑）。
- Windows 实机：无影响（该分支不可达）；试跑通过即视为无回归。
**Mock 不能证明该分支在真实编辑器里的行为，实机也测不到它——
该修复的验收标准只能是“代码审查通过 + 试跑无回归”。**

## §9 下一步只读取证清单（只读，不运行试跑、不修改工程）

原则：优先不打开 Creator、不运行任何菜单、不修改工程文件的取证方式；
必须由 Windows Creator 实机读取的，单独标注并给出最少操作步骤。
本清单只列证据，不授权任何操作；取证本身须用户或 ChatGPT 另行批准。

| # | 证据 | 只读取证方法 | 需 Creator 实机？ |
|---|---|---|---|
| 1 | `ground-v4.glb.meta` 完整内容 | Windows 资源管理器打开测试工程 `assets/resources/level1/`，用记事本打开 `ground-v4.glb.meta`，全文复制发出（或作附件）；只读，不修改、不保存 | 否（纯文件读取） |
| 2 | `redirect` 字段（若存在） | 包含在第 1 项全文中；若 `.meta` 中无此字段，请明确回复“无 redirect 字段”，不要猜测 | 否 |
| 3 | `subMetas` 全部子项定义 | 同上，包含在第 1 项全文中（每个 `@<子 id>` 条目的全部字段） | 否 |
| 4a | GLB 主资源的 AssetInfo 类型信息 | Creator 打开测试工程，在 Assets 面板选中 `ground-v4.glb`，截图 Inspector 全貌（只选中、只截图，不拖拽、不修改、不点扩展菜单） | 是（最少步骤见下） |
| 4b | Prefab 子资源的 AssetInfo 类型信息 | 同上：展开 `ground-v4.glb` 节点，选中其下的 `.prefab` 子资产，截图 Inspector 全貌 | 是（最少步骤见下） |
| 5 | Creator 3.8.6 官方文档或实际 API 证据 | 本机侧继续查 3.8 手册对应页（glTF 转换关系、场景脚本、asset-db 消息定义、3.8 API `loadAny`）；Windows 侧无需操作。官方页取不回时，以第 1–4 项实测证据为准，不以其他版本文档冒充 3.8.6 | 否（本机侧） |
| 6（可选） | `library/e8/` 文件名清单 | 资源管理器打开测试工程 `library/e8/`，只列文件名截图或复制文件名清单；不打开、不修改、不删除任何文件。辅助 H1/H2 判断（主导入文件与子导入文件的存在情况） | 否（纯文件列表） |

第 4 项最少操作步骤（须用户在 Windows 上做，约 2 分钟）：

1. 打开 Creator 3.8.6 与测试工程（不运行预览、不点任何扩展菜单）。
2. Assets 面板定位到 `assets/resources/level1/ground-v4.glb` 并选中，
截图右侧 Inspector。
3. 展开该模型节点，选中其下 `.prefab` 子资产，截图 Inspector。
4. 关闭 Creator，不保存任何修改（若弹出保存提示，选不保存）。

说明：Inspector 是否显示 AssetInfo 的 `type` 字符串尚不确定；
截图本身即是证据——若类型字符串不可见，说明该信息无法经界面只读取得，
届时再议是否需要只读查询手段（须另行批准，本清单不授权）。

用途说明：第 1–3 项判定 Prefab 子资源能否被真实 `.meta` 唯一确定
（Fix 2 的前置条件）；第 4 项判定 GLB 主资源与 Prefab 子资源的实际类型
（H1/H2 与 §6.3 的未知项）；第 5 项补齐 3.8.6 官方依据；
第 6 项辅助判断导入数据完整性。

## §10 边界

- 本补充只读：未改代码、未提交、未发布、未安装、未运行试跑；
未修改白名单；未建议手动创建或伪造 Library JSON。
- 本补充不批准任何修复：Fix 1–3 仍待 ChatGPT 审核通过加用户明确批准
后方可实施；实施前须先完成 H1/H2 裁决测试（主报告 §8 的 T1–T4）
与 §4 的真实 `.meta` 取回。
- Mock 测试的定位重申：现有 67 项 Mock 断言只验证 Node 环境下的分支逻辑；
`loadAny`、`create-prefab`、asset-db、library 布局在真实编辑器里的行为，
一律以 Windows Creator 实机试跑为准，Mock 结果不得写成实机结论。
- 证据来源：代码逐字引自试验包工作副本
`hidden_files/level1-scene-landing-2026-12-11/line-b/trial/ylgj-scene-trial/`
（`main.js` 1097 行、`scene.js` 261 行，与提交 `c63ddaa9` 审核值一致）；
官方依据链接见 §6.2；`.meta` 缺失的核查见 §4。
- 完成后停止，等待 ChatGPT 复核。
