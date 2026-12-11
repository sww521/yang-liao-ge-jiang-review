# 羊了个犟｜Prefab 子资源只读技术核验报告（v0.1.2，不修复）

> 核验日期：2026-12-11
> 输入：用户转述的 Windows 测试工程 `ground-v4.glb.meta` 确认事实（见 §1）
> 只读：未改任何文件（本报告除外）、未生成新包、未操作 Creator、
> 未执行扩展菜单、未触碰正式工程。修复未获授权，本报告的代码差异只是草案。
> 结论先说：**`loadModelAsset()` 本身不用改，错的是传给它的 uuid。**
> 扩展里唯一把 GLB 主 uuid 当资产加载的位置是 `main.js` L701 →
> `scene.js` L116；其余主 uuid 用途都是身份核对，必须保留。
> 最小修复是主进程从 `.meta` 唯一确定 gltf-scene Prefab 子资源 uuid
> 并改传该 uuid（失败关闭、不回退主 uuid），场景脚本零改动。
> **另发现一处必须一并修的不一致**：`readAndValidateGlbMeta` 的子 uuid
> 正则不接受真实的 `@<子 id>` 后缀，真实 `.meta` 下校验会误判
> “无法判定”（§5.2）——只改加载处、不改这里，试跑会在校验步再失败一次。

## §1 输入事实与证据边界

用户转述的 `.meta` 确认事实（本轮核验的输入）：

| 项 | 值 |
|---|---|
| 主 GLB UUID | `e8630a52-fdd9-49e5-8a1a-e661776d4b9f` |
| Prefab 子资源 UUID | `e8630a52-fdd9-49e5-8a1a-e661776d4b9f@f16a4` |
| 子资源 importer | `gltf-scene` |
| 子资源名称 | `ground-v4.prefab` |
| 子资源 imported | `true` |
| Prefab 子资源唯一性 | 用户确认存在唯一的 Prefab 子资源 |

证据边界（必须先说明）：

- `.meta` **完整原文未随消息附上**，本机仍无该文件副本；
以上五项是用户转述的确认事实，本报告以此为输入，但未亲自核对原文。
- 未见内容包括：`redirect` 字段是否存在及其值、`subMetas` 的全量条目
（总数、各子项的 importer / name / uuid）、顶层 `files` / `userData` 等字段。
- 因此“唯一”目前是用户基于原文的确认；识别规则的设计（§6）按
“运行时重新唯一性判定、歧义即失败关闭”处理，不把唯一性写死为假设。

## §2 任务 1：对照 v0.1.2 scene.js，loadModelAsset 应如何使用 Prefab 子资源 UUID

### 2.1 loadModelAsset 与 uuid 种类无关

`scene.js` L39–48：

```js
function loadModelAsset(uuid) {
return new Promise(function (resolve, reject) {
const { assetManager} = require('cc');
assetManager.loadAny({ uuid: uuid}, function (err, asset) {
if (err) { reject(err); return;}
if (!asset) { reject(new Error('loadAny 返回空资源：' + uuid)); return;}
resolve(asset);
});
});
}
```

它只做一件事：把传入的 uuid 交给 `assetManager.loadAny({uuid})`，
成功 resolve 资产对象，失败 reject。它不区分主 uuid 与子 uuid，
也不做任何格式假设。**使用 Prefab 子资源 uuid 的方式就是原样传入**：
`loadModelAsset('e8630a52-fdd9-49e5-8a1a-e661776d4b9f@f16a4')`。
函数本身零改动。

### 2.2 调用方 createModelNode 同样无关

`scene.js` L107–123 `createModelNode(glbUuid, name)`：
查场景 → 查同名节点 → L116 `await loadModelAsset(glbUuid)` →
L117 `createNodeFromAsset(asset)` → 命名、挂场景根、返回节点 uuid。
参数名 `glbUuid` 只是命名，逻辑对任何可加载资产 uuid 成立。
改传 Prefab 子 uuid 后，该函数的行为变为“加载 Prefab 子资产并实例化”，
与 `placeAssembly`（L190 加载独立 Prefab 的 uuid、同一函数、
同一 `createNodeFromAsset`）完全同构——**组装路径早已是 Prefab uuid 路径，
修复只是让建节点路径与它一致**。

### 2.3 createNodeFromAsset 两分支对 Prefab 的预期

`scene.js` L53–71：先判 `typeof asset.createNode === 'function'`
（分支 A，回调建节点），否则 `cc.instantiate(asset)`（分支 B）。
加载 Prefab 子资产后预期走分支 B（`instantiate`）；
若 3.8.6 的 Prefab 类实现 `createNode`，则走分支 A。
运行时判断覆盖两种情况，代码无需预设；实际走哪支由返回的
`via` 字段记录，属实机待验证项（§7）。

### 2.4 真正要改的位置在主进程

唯一把主 uuid 当资产加载的是 `main.js` L701：
`callScene('createModelNode', [glbUuid, name])`。
修复 = 主进程先从 `.meta` 唯一确定 Prefab 子 uuid（失败关闭），
步骤 3 改传子 uuid。草案见 §6。

## §3 任务 2：gltf-scene 子资源是否对应可加载的 Prefab（官方依据）

### 3.1 本工程.meta 本身的证据（最强）

用户工程（Creator 3.8.6）导入 `ground-v4.glb` 后，`.meta` 中存在
importer 为 `gltf-scene`、名称为 `ground-v4.prefab`、imported 为 true
的子条目，uuid 为 `<主 uuid>@f16a4`，且 library 中存在该子资源的
导入文件（此前实测：子文件 `@f16a4` 等存在，主文件缺失）。
即：**本工程的编辑器已经把 glTF Scene 导入为一个名为 `.prefab` 的
子资产并完成了它的导入**。这是本工程内的直接证据，
强于任何文档推断。

### 3.2 接口定义证据（IAssetMeta / AssetInfo）

论坛引用的编辑器侧 API 接口定义（TypeScript 原文）：

```ts
export interface IAssetMeta {
ver: string;
importer: string;
imported: boolean;
uuid: string;
files: string[];
subMetas: { [index: string]: IAssetMeta};
userData: { [index: string]: any};
displayName: string;
id: string;
name: string;
}
export interface AssetInfo {
name: string; displayName: string; source: string;
path: string; url: string; file: string;
uuid: string; importer: string; type: string;
isDirectory: boolean;
library: { [key: string]: string};
subAssets: { [key: string]: AssetInfo};
visible: boolean; readonly: boolean;
instantiation?: string;
redirect?: IRedirectInfo;
extends?: string[];
imported: boolean; invalid: boolean;
}
```



要点：每个 `subMetas` 子项自带 `importer` / `name` / `uuid` / `imported`
字段——用户转述的五项事实与该结构逐项吻合；
“按 `importer === 'gltf-scene'` 识别 Prefab 子项”的规则有接口定义依据，
不是猜测。来源标注：论坛帖引用的接口定义，非 3.8 手册原文；
但与真实 `.meta` 字段逐项对得上，可信度高。

### 3.3 官方文档证据（版本如实标注）

- **转换关系**（3.4 手册 glTF 页；3.8 手册 glTF 页本次仍未取回）：
“glTF Scene → Prefab”；“After import, the glTF scene will be
converted to a prefab asset in Creator…”

- **自动生成 `.prefab` 子资产与编辑器用法**（3.7 手册模型页，
本次取回的最新版本）：“`.prefab` -- Prefab files that are
automatically generated on import”；拖拽模型根节点或展开后拖拽
`.prefab` 子资产进 Hierarchy 完成创建。

- **Prefab 资产概念**（3.8 手册 Prefab 页，已取回）：
Prefab Asset 是 Assets 面板中的 Prefab 序列化文件，
拖入 Hierarchy 生成 Prefab Instance。


判断：**gltf-scene 子资源对应可加载的 Prefab，成立。**
依据链：本工程 `.meta` 已证实该子资产存在且导入完成（§3.1）+
接口定义确认子项结构（§3.2）+ 官方文档确认 glTF Scene → Prefab
的转换与自动生成 `.prefab` 子资产（§3.3，3.4/3.7 手册；
3.8 手册 glTF 页未取回，版本差异已标注，不以其他版本冒充 3.8.6 原文）。

## §4 任务 3：loadAny 调用参数是否适用于该子资源

### 4.1 签名核对

`assetManager.loadAny({ uuid: uuid}, callback)` 与 API 定义一致：
`loadAny(requests, onComplete)`，requests 可为含 `uuid` 的对象
（3.2 API 文档 AssetManager 页；3.8 API 页本次未取回，
签名在 3.2–3.8 间无已知变更，版本差异已标注）。

论坛实测（3.7.x 语境）确认编辑器内可用
`assetManager.loadAny({uuid:"AssetUUID"}, (err, res)=>{})` 加载资产。


### 4.2 @ 子 uuid 的适用性

- 子 uuid 形如 `<主 uuid>@f16a4`，是子资产的标准标识形式：
Prefab 内的 mesh 引用本就是该形式（扩展 `collectPrefabRefs`
L520 按 `@` 切分 base/sub，`verifyPrefabFile` 按此交叉核对，
与真实结构一致）。
- 该子资源的导入文件在 library 中真实存在（`@f16a4`，
此前 Windows 实测），与缺失的主导入文件形成对照——
下载目标存在，是本次失败模式的直接反面。
- 同一 `loadModelAsset` 已在 `placeAssembly`（L190）加载
Prefab uuid，调用形式完全相同。

### 4.3 建议调用方式

保持现有调用形式不变，只换 uuid 值：

```js
// scene.js 不改；main.js 步骤 3 改传子 uuid 后，实际发生的调用为：
assetManager.loadAny(
{ uuid: 'e8630a52-fdd9-49e5-8a1a-e661776d4b9f@f16a4'},
function (err, asset) { /* err 为空、asset 为 Prefab 时成功 */}
);
```

不建议改用按路径 + 类型加载（`resources.load("level1/ground-v4", Prefab, …)`）：
该方式在场景脚本进程内是否可用未经验证，且当前失败与调用形式无关，
只与寻址目标有关；最小修复只换寻址，不换机制。
实际加载结果（返回的资产类型、走 createNode 还是 instantiate）
属实机待验证（§7）。

## §5 任务 4：主 GLB UUID 的全部依赖位置

### 5.1 逐处清单（main.js + scene.js 全量 grep）

| 位置 | 用途 | 修复时改 / 不改 | 理由 |
|---|---|---|---|
| `main.js` L675 `const glbUuid = glbInfo.uuid` | 步骤 1 取主 uuid | **不改** | 身份锚点，后续核对全靠它 |
| `main.js` L676–677 | 报告与日志 | 不改（另加子 uuid 记录） | 证据留存 |
| `main.js` L682 `verifyPrefabFileSafe(name, glbUuid)` | 步骤 2 已存在分支校验 | **不改** | mesh 引用 base 本就是主 uuid |
| `main.js` L701 `callScene('createModelNode', [glbUuid, name])` | 步骤 3 加载建节点 | **改：传 Prefab 子 uuid** | 唯一把主 uuid 当资产加载处，本次失败点 |
| `main.js` L762 `verifyPrefabFileSafe(name, glbUuid)` | 步骤 6 校验 | **不改** | 同 L682 |
| `main.js` L441–489 `readAndValidateGlbMeta(name, glbUuid)` | 读 `.meta` 并校验主 uuid 一致 | 主 uuid 核对不改；**子 uuid 正则须改**（§5.2） | 见下 |
| `main.js` L468 `meta.uuid!== glbUuid` | `.meta` 归属核对 | 不改 | 防错资产 |
| `main.js` L546–629 `verifyPrefabFile(name, glbUuid)` | 六项校验 | 不改（除经 §5.2 间接受益） | mesh base 核对正确 |
| `main.js` L588 / L597 `r.base === glbUuid` | mesh 引用 base 核对 | 不改 | 真实引用 base 即主 uuid |
| `main.js` L490–544 `collectPrefabRefs` | 按 `@` 切分引用 | 不改 | 与真实结构一致 |
| `scene.js` L107–116 `createModelNode(glbUuid, name)` | 加载并实例化 | 逻辑不改；参数名可选改名 | uuid 种类无关（§2） |
| `scene.js` L190 `loadModelAsset(p.prefabUuid)` | 组装加载独立 Prefab | 不改 | 本就是 Prefab uuid 路径 |

结论：**只有 L701 一处需要换寻址**；其余主 uuid 用途都是身份核对，
换掉反而会破坏校验。另有一处隐藏不一致必须一并处理（§5.2）。

### 5.2 新发现：子 uuid 正则与真实.meta 不符（必须一并修）

`main.js` L409：

```js
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
```

`readAndValidateGlbMeta` L481 用它校验每个子项的 uuid。
真实子 uuid `e8630a52-…@f16a4` 带 `@` 后缀，**通不过该正则**，
函数会返回 `indeterminate: true`（“subMetas[…] 没有合法字符串 uuid”）。
后果：即使步骤 3 加载修好、步骤 4 生成 Prefab，
步骤 6 的 `verifyPrefabFile` 也会在 `.meta` 校验处失败关闭——
试跑换个地方再失败一次。这正是此前自认的“.meta 结构假设未经真实
文件核对”缺口的实证：假设的子 uuid 是裸 UUID，真实是 `<uuid>@<子 id>`。
修复草案须包含子 uuid 正则放宽（§6），且该放宽同时惠及
步骤 2.5 的识别与步骤 6 的校验两个调用点。

## §6 任务 5：最小修复代码差异草案（只写在报告里，未实施）

范围：只改 `main.js` 三处；`scene.js` 零改动。
原则：唯一确定才用；不存在 / 无法识别 / 歧义一律失败关闭；
**不得回退 GLB 主 uuid**。

```diff
// main.js L409 附近：子资产 uuid 形如 <主 uuid>@<子 id>（真实.meta 已证实）
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
+const SUB_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}@[0-9a-f]+$/i;

// main.js readAndValidateGlbMeta L481：子项 uuid 用子资产正则校验
-if (!entry || typeof entry!== 'object' || typeof entry.uuid!== 'string' ||!UUID_RE.test(entry.uuid)) {
+if (!entry || typeof entry!== 'object' || typeof entry.uuid!== 'string' ||!SUB_UUID_RE.test(entry.uuid)) {

+// main.js 新增：从已校验的 subMetas 中唯一确定 gltf-scene Prefab 子资源。
+// 失败关闭：不存在 / 无法识别 / 歧义一律返回 ok:false，绝不回退 GLB 主 uuid。
+function resolvePrefabSubUuid(name, glbUuid, subMetas) {
+ const hits = [];
+ const keys = Object.keys(subMetas);
+ for (let i = 0; i < keys.length; i++) {
+ const entry = subMetas[keys[i]];
+ if (entry && entry.importer === 'gltf-scene') { hits.push(entry);}
+}
+ if (hits.length!== 1) {
+ return { ok: false, reason: '无法唯一确定 Prefab 子资源：.meta 中 importer=gltf-scene 的子项有 ' + hits.length + ' 个（须恰好 1 个）；已失败关闭，不回退 GLB 主 uuid'};
+}
+ const sub = hits[0];
+ if (typeof sub.uuid!== 'string' || sub.uuid.indexOf(glbUuid + '@')!== 0) {
+ return { ok: false, reason: 'Prefab 子资源 uuid 与 GLB 主 uuid 不属同一资产：' + sub.uuid + '；已失败关闭，不回退 GLB 主 uuid'};
+}
+ if (sub.name!== name + '.prefab') {
+ return { ok: false, reason: 'Prefab 子资源名称不是 ' + name + '.prefab（实际是 ' + sub.name + '）；已失败关闭，不回退 GLB 主 uuid'};
+}
+ return { ok: true, prefabSubUuid: sub.uuid};
+}
+
// main.js createOnePrefabInner：步骤 2 之后、步骤 3 之前新增步骤 2.5
+// 2.5) 从.meta 唯一确定 Prefab 子资源 uuid（失败关闭，不回退主 uuid）
+const metaCheck = readAndValidateGlbMeta(name, glbUuid);
+if (!metaCheck.ok) {
+ result.error = 'Prefab 子资源识别失败：' + metaCheck.reason;
+ error(result.error);
+ return result;
+}
+const sub = resolvePrefabSubUuid(name, glbUuid, metaCheck.subMetas);
+if (!sub.ok) {
+ result.error = sub.reason;
+ error(result.error);
+ return result;
+}
+result.steps.prefabSubUuid = sub.prefabSubUuid;
+log(name + '：Prefab 子资源 uuid=' + sub.prefabSubUuid + '（gltf-scene）');
+
// 3) 场景里必须有个打开的场景；把模型根节点临时放进场景
let nodeUuid = null;
let via = '';
try {
-const created = await callScene('createModelNode', [glbUuid, name]);
+const created = await callScene('createModelNode', [sub.prefabSubUuid, name]);
```

草案说明：

- `readAndValidateGlbMeta` 成功时本就返回 `subMetas`（L489），
识别函数直接消费，不新增文件读取；步骤 6 校验仍独立再读一次，
行为不变。
- 识别三重条件：`importer === 'gltf-scene'` 恰好一个 +
uuid 以 `<主 uuid>@` 开头 + 名称为 `<name>.prefab`。
任一不满足即失败关闭。名称条件是辅助核对，不单独作为识别依据。
- `scene.js` 不改。`createModelNode` 参数名 `glbUuid` 语义随之变窄，
改名属可选可读性修订，建议与功能修复分开，避免混审。
- 本草案未实施、未测试；Mock 只能验证识别分支逻辑，
加载与实例化行为必须 Windows Creator 实机验证。

## §7 任务 6：三类事实区分

### 7.1 已由.meta 证明的事实（用户转述，未亲核原文）

1. 主 GLB UUID 为 `e8630a52-fdd9-49e5-8a1a-e661776d4b9f`，
与 asset-db 查询结果、报错 uuid 三者一致。
2. 存在唯一的 Prefab 子资源：uuid `e8630a52-…@f16a4`，
importer `gltf-scene`，名称 `ground-v4.prefab`，imported `true`。
3. 子 uuid 形式为 `<主 uuid>@<子 id>`（推翻扩展原先的裸 UUID 假设，
见 §5.2）。
4. （此前实测）library 中子导入文件存在、主导入文件缺失。

### 7.2 已由 Creator 资料证明的事实（版本已标注）

1. glTF Scene 导入后转为 Prefab 资产（3.4 手册转换表）。
2. 模型导入自动生成 `.prefab` 子资产，编辑器内可拖拽使用
（3.7 手册模型页）。
3. Prefab Asset 是可实例化的序列化资产（3.8 手册 Prefab 页）。
4. `IAssetMeta` 子项自带 `importer / name / uuid / imported` 字段
（论坛引用的接口定义，与真实 `.meta` 逐项吻合）。
5. `loadAny({uuid}, callback)` 是通用加载接口，编辑器内可用
（3.2 API 文档签名 + 论坛 3.7.x 实测）。
6. 未取回：3.8 手册 glTF 页、3.8 API AssetManager 页——
相关结论以已取回版本为准并标注差异，不冒充 3.8.6 原文。

### 7.3 尚待 Windows 实机验证的推断

1. `loadAny({uuid: 'e8630a52-…@f16a4'})` 在 3.8.6 场景进程内
能否成功返回 Prefab 资产（下载目标存在是强旁证，非实测）。
2. `createNodeFromAsset` 实际走分支 A（createNode）还是
分支 B（instantiate），以返回的 `via` 为准。
3. 临时节点经 `scene:create-prefab` 序列化出的独立 Prefab
能否通过六项校验（尤其 mesh 引用 base/@sub 交叉核对）。
4. H1（导入损坏）与 H2（主 uuid 本不可直接加载）的正式裁决：
现有证据明显偏向 H2（主资产为容器、场景是子资产），
但未经重新导入对照测试，不写成定论；且修复方向在两种假设下
一致（改走子资源），裁决不阻塞修复草案。
5. `.meta` 的 `redirect` 字段是否存在、指向何处（原文未附）；
识别规则不依赖它，故不阻塞草案。

## §8 边界

- 本核验只读：未改任何文件（本报告除外）、未生成新包、
未操作 Creator、未执行扩展菜单①②③④、未触碰正式工程。
- 修复未获授权：§6 草案未实施、未测试；实施须 ChatGPT 审核通过
加用户明确批准，验收须 Windows Creator 实机试跑
（Mock 只验识别分支逻辑，不得写成实机结论）。
- 证据来源：代码逐字引自试验包工作副本
`hidden_files/level1-scene-landing-2026-12-11/line-b/trial/ylgj-scene-trial/`
（`main.js` 1097 行、`scene.js` 261 行，与提交 `c63ddaa9` 审核值一致）；
`.meta` 事实为用户转述（§1）；官方依据链接见 §3、§4。
- 完成后停止，等待 ChatGPT 审核。
