# v0.1.2 关键函数完整代码（附必要上下文）

> 来源：v0.1.2 `main.js`（1075 行）与 `scene.js`（255 行）原文逐字摘出，
> 未改写。行号为 v0.1.2 文件内的行号，可与同目录 `main.js` / `scene.js`
> 逐行对照。
> 调用关系（菜单 ① 试跑主链）：
> `trialRun` → `withLock` → `trialRunImpl` → `runList` →
> `createOnePrefab` → `createOnePrefabInner`（内含 `cleanupSceneNode`）
> → `assemblePreview` → `rollbackAssembly` → `writeTrialPending`。

## withLock（main.js 第 91 行起）

```js
async function withLock(methodName, fn) {
if (!acquireLock(methodName)) { return; }
try {
await fn();
} catch (e) {
// v0.1.2：未预期异常必须输出清楚的 [PrefabAuto] 错误日志，不得静默吞掉；
// 运行锁在 finally 里释放，无论成功、失败或抛错都保证释放。
error('[' + methodName + '] 未预期异常：' + (e && e.message ? e.message : e) + '（运行锁已释放；请把 Console 日志与 last-run.json 发回来排查，不要重复点击）。');
} finally {
releaseLock();
}
}
```

## cleanupSceneNode（main.js 第 369 行起）

```js
async function cleanupSceneNode(name, nodeUuid) {
if (!nodeUuid) { return { ok: true, removed: false, reason: '无临时节点需要清理' }; }
let r = null;
try {
r = await callScene('removeNode', [name, nodeUuid]);
} catch (e) {
error(name + '：临时节点删除失败（场景脚本无响应：' + (e && e.message ? e.message : e) + '），请在 Hierarchy 面板手动删除名为 ' + name + ' 的临时节点。');
return { ok: false, removed: false, reason: '场景脚本无响应：' + (e && e.message ? e.message : e) };
}
if (!r || typeof r !== 'object' || typeof r.ok !== 'boolean') {
error(name + '：临时节点删除状态不明确（场景脚本返回异常结果），请在 Hierarchy 面板手动检查名为 ' + name + ' 的节点。');
return { ok: false, removed: false, reason: '场景脚本返回状态不明确' };
}
if (!r.ok) {
error(name + '：临时节点删除失败（' + (r.error || '未知') + '），请在 Hierarchy 面板手动删除名为 ' + name + ' 的临时节点。');
return { ok: false, removed: false, reason: r.error || '删除失败' };
}
if (r.removed) {
log(name + '：临时场景节点已删除。');
} else {
log(name + '：临时场景节点已确认不存在（无需删除）。');
}
return { ok: true, removed: !!r.removed, reason: '' };
}

// ---- 校验 Prefab 文件（只读：存在、可解析 JSON、GLB 文件头、.meta 子资产交叉核对） ----
// v0.3.0：不再只凭“文件内出现 GLB uuid 子串”就认定模型引用正确。
// 校验依据与证据分级（详见章节文件 §1 修订 5）：
//  [已确认] Prefab 结构：JSON 数组、首元素 __type__ 为 cc.Prefab、资产引用为
//    {"__uuid__": "<uuid>" 或 "<uuid>@<5位子键>", "__expectedType__": "..."}，
//    网格引用在 _mesh 字段下——以目标工作区真实 Prefab 文件
//    files/fluffy-sheep-runtime-prefab-intro-fix-2026-12-09.prefab 核对
//    （41 处引用全为 uuid@sub 形，_mesh 的 __expectedType__ 为 cc.Mesh）。
//  [已确认] 8 个 GLB 文件头：Linux 端测试工程内 8 个 GLB 均为合法 glTF 2.0
//    文件头（magic 'glTF'、版本 2、头内长度 == 文件大小），SHA 见章节文件。
//  [假设/未验证] .meta 结构：顶层 uuid、subMetas 对象、子资产键为 @<5位> 形、
//    每项含字符串 uuid——Linux 端测试工程与目标工作区内一个 .glb.meta 都
//    没有（.meta 由 Creator 在 Windows 导入时生成），未能以真实文件核对；
//    以下代码把每一条假设都写成“结构断言”，不符即返回“无法判定”并停止，
//    不得放行。首次 Windows 试跑须把真实 .meta 内容留证，核对后修订本函数。
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
```

## createOnePrefabInner（main.js 第 663 行起）

```js
async function createOnePrefabInner(name, ctx) {
const result = { name: name, ok: false, skipped: false, steps: {}, prefabUuid: null, error: null};
const targetPrefabUrl = prefabUrl(name);
const targetGlbUrl = glbUrl(name);

// 1) GLB 必须存在，先取其 uuid（后面校验 Prefab 模型引用要用）
const glbInfo = await queryAssetInfo(targetGlbUrl);
if (!glbInfo ||!glbInfo.uuid) {
result.error = '找不到 GLB：' + targetGlbUrl + '（请先确认 8 个 GLB 已导入到 assets/resources/level1/）';
error(result.error);
return result;
}
const glbUuid = glbInfo.uuid;
result.steps.glbUuid = glbUuid;
log(name + '：GLB uuid=' + glbUuid);

// 2) Prefab 已存在时也要校验，不把坏 Prefab 当成通过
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
return result;
}

// 5) 轮询 asset-db，等编辑器生成 Prefab（最多 15 秒）；一次不成则刷新再查一次
let prefabInfo = null;
const deadline = Date.now() + CREATE_PREFAB_TIMEOUT_MS;
while (Date.now() < deadline) {
await sleep(CREATE_PREFAB_POLL_MS);
prefabInfo = await queryAssetInfo(targetPrefabUrl);
if (prefabInfo && prefabInfo.uuid) { break;}
}
if (!prefabInfo ||!prefabInfo.uuid) {
try { await Editor.Message.request('asset-db', 'refresh-asset', targetPrefabUrl);} catch (e) { /* 刷新失败不致命，继续查一次 */}
await sleep(1000);
prefabInfo = await queryAssetInfo(targetPrefabUrl);
}
if (!prefabInfo ||!prefabInfo.uuid) {
result.error = '超时：编辑器未生成 ' + targetPrefabUrl + '（scene:create-prefab 在 3.8.x 上不可靠，见 01-试跑操作步骤.md 第 10 步）';
const cleaned = await cleanupSceneNode(name, nodeUuid);
result.steps.cleanup = cleaned;
if (!cleaned.ok) {
result.error += '临时节点清理未确认（' + (cleaned.reason || '未知') + '），场景可能残留名为 ' + name + ' 的临时节点，请人工删除后再重跑。';
}
error(result.error);
return result;
}
result.prefabUuid = prefabInfo.uuid;
result.steps.prefabUuid = prefabInfo.uuid;
log(name + '：Prefab 已生成，uuid=' + prefabInfo.uuid);

// 6) 校验 Prefab 文件
const check = verifyPrefabFileSafe(name, glbUuid);
result.steps.verify = check;
if (!check.ok) {
result.error = 'Prefab 文件校验失败：' + check.reason;
const cleaned = await cleanupSceneNode(name, nodeUuid);
result.steps.cleanup = cleaned;
if (!cleaned.ok) {
result.error += '临时节点清理未确认（' + (cleaned.reason || '未知') + '），场景可能残留名为 ' + name + ' 的临时节点，请人工删除后再重跑。';
}
error(result.error);
return result;
}
log(name + '：文件校验通过（Prefab ' + check.size + ' 字节，GLB ' + check.glbSize + ' 字节，.meta 子资产 ' + check.metaSubCount + ' 个，网格引用 ' + check.meshRefs + ' 处）。');
if (check.note) { warn(name + '：' + check.note); }

// 7) 清理临时场景节点，场景恢复原状（不自动保存场景）
// v0.1.2：只有 cleanupSceneNode 返回 ok:true（删除成功或核实节点本来就不存在），
// 才能判定成功、设置 result.ok = true；清理未确认时 ok 保持 false，
// ctx.nodeUuid 不清空（节点仍可能残留，留给外层兜底与报告）。
const cleaned = await cleanupSceneNode(name, nodeUuid);
result.steps.cleanup = cleaned;
if (!cleaned.ok) {
result.error = 'Prefab 文件校验通过，但临时场景节点清理未确认（' + (cleaned.reason || '未知') + '），场景可能残留名为 ' + name + ' 的临时节点；请在 Hierarchy 面板人工删除后再重跑。';
error(result.error);
return result;
}
ctx.nodeUuid = null; // 节点已确认清理，外层兜底不再重复清理
result.ok = true;
return result;
}

// ---- 运行一批名字，失败即停；写运行报告到扩展目录 ----
```

## rollbackAssembly（main.js 第 944 行起）

```js
async function rollbackAssembly(reason) {
let removed = null;
try {
removed = await callScene('removeAssembly', []);
} catch (e) {
error('组装失败回退（' + reason + '）调用失败：场景脚本无响应（' + (e && e.message ? e.message : e) + '）。场景可能残留组装根节点 ' + ASSEMBLY_ROOT_NAME + '，请在 Hierarchy 面板人工检查并删除，确认无残留后再重跑；不要保存带残留的场景。');
return { ok: false, reason: '场景脚本无响应：' + (e && e.message ? e.message : e) };
}
if (!removed || typeof removed !== 'object' || typeof removed.ok !== 'boolean') {
error('组装失败回退（' + reason + '）状态不明确：场景脚本返回异常结果。场景可能残留组装根节点 ' + ASSEMBLY_ROOT_NAME + '，请在 Hierarchy 面板人工检查并删除，确认无残留后再重跑；不要保存带残留的场景。');
return { ok: false, reason: '场景脚本返回状态不明确' };
}
if (!removed.ok) {
error('组装失败回退（' + reason + '）未确认拆除：' + (removed.error || '未知') + '。场景可能残留组装根节点 ' + ASSEMBLY_ROOT_NAME + '，请在 Hierarchy 面板人工检查并删除，确认无残留后再重跑；不要保存带残留的场景。');
return { ok: false, reason: removed.error || '拆除未确认' };
}
log('回退完成：' + ASSEMBLY_ROOT_NAME + ' 已删除，场景无残留（' + reason + '）。');
return { ok: true, reason: '' };
}
```

## trialRunImpl（main.js 第 965 行起）

```js
async function trialRunImpl() {
if (!projectGuard()) { return; }
if (!preflightExcludedCheck()) { return; }
log('==== 试跑全流程开始：只做 ' + TRIAL_NAME + ' 一个资产 ====');
let scene = null;
try {
scene = await callScene('ping', []);
} catch (e) {
error('场景脚本无响应：' + (e && e.message ? e.message : e));
error('可能原因：① 没有打开的场景；② scene.js 未注册成功（检查 package.json 的 contributions.scene）；③ 编辑器版本差异。处理见 01-试跑操作步骤.md。');
return;
}
if (!scene || !scene.hasScene) {
error('没有打开的场景。请先在编辑器里打开专用预览场景 level1-assembly-preview，再点试跑（试跑要摆 6 个实例做全流程演练；没有预览场景时先按 01-试跑操作步骤.md 第 3 步新建）。');
return;
}
if (scene.sceneName !== PREVIEW_SCENE_NAME) {
error('当前场景是“' + (scene.sceneName || '未命名') + '”，不是专用预览场景 level1-assembly-preview。试跑全流程只在预览场景里摆实例，游戏场景一律拒绝；请打开预览场景后再跑。');
return;
}
const report = await runList([TRIAL_NAME], 'trial');
// v0.1.2：运行报告未成功写入时失败关闭——不写待确认记录，不输出试跑全流程通过。
if (!report.reportWritten) {
error('==== 试跑失败：运行报告（' + REPORT_FILE + '）未成功写入，试跑按失败处理；待确认记录不会写入，试跑全流程通过不会输出。请检查扩展目录是否可写，修好后重跑试跑。====');
return;
}
const first = report.results[0];
if (!first || !first.ok) {
error('==== 试跑失败（Prefab 未建成）：' + (first && first.error ? first.error : '未知错误') + ' ====');
error('不要跑批量。按 01-试跑操作步骤.md 第 10 步回退处理（删已生成的坏 Prefab、改手动创建）。');
return;
}
log('试跑 Prefab 已建成，开始摆放 6 个实例并演练回退……');
// v0.1.2：组装失败统一回退——assemblePreview 返回错误、抛出异常、实例数量
// 不等于 6，三种情况都进 rollbackAssembly（尝试删除组装根节点并核实结果）；
// 回退未确认时明确报告场景可能有残留，不写待确认记录，不保存带残留的场景。
let asm = null;
try {
asm = await assemblePreview();
} catch (e) {
error('==== 试跑失败（组装步骤抛错）：' + (e && e.message ? e.message : e) + ' ====');
await rollbackAssembly('组装步骤抛错');
return;
}
if (!asm || typeof asm.placed !== 'number') {
error('==== 试跑失败（组装步骤异常）：' + (asm && asm.error ? asm.error : '未知错误') + ' ====');
await rollbackAssembly('组装步骤异常');
return;
}
// 试跑只摆 ground-v4 的 6 个实例：应摆 6 个。试验包的布局表里只有 ground-v4，
// 缺 Prefab 只可能是 ground-v4 本身未建成（不是其余 28 个资产的问题）。
if (asm.placed !== 6) {
error('==== 试跑失败：ground-v4 实例应摆 6 个，实际摆了 ' + asm.placed + ' 个 ====');
const rb = await rollbackAssembly('实例数量不符');
if (!rb.ok) {
error('试跑失败且回退未确认：场景可能残留组装根节点，请按 01-试跑操作步骤.md 第 10 步人工清理，确认无残留后再重跑；不要保存带残留的场景。');
}
return;
}
log('试跑组装核对通过：ground-v4 6 个实例已摆好（分层 L2_Terrain，位置见 layout.json）。请在预览场景里目视核对 6 个地面块的位置与尺寸。');
log('开始回退演练：拆除预览组装……');
const rb = await rollbackAssembly('回退演练');
if (!rb.ok) {
error('==== 试跑失败：回退演练未确认拆除 ====');
error('请在 Hierarchy 面板人工检查名为 ' + ASSEMBLY_ROOT_NAME + ' 的节点是否残留，手动删除后再重跑试跑；不要保存带残留的场景。');
return;
}
log('回退演练通过：预览组装已拆除，场景无残留（' + ASSEMBLY_ROOT_NAME + ' 已删除）；Prefab 仍在 Assets 里，不受影响。');
const wrote = writeTrialPending(report);
if (!wrote.ok) {
error('试跑全流程本身通过，但' + wrote.error + '——批量将被拒绝。请检查扩展目录是否可写，修好后重跑试跑。');
return;
}
log('==== 试跑全流程通过：' + TRIAL_NAME + ' Prefab 已生成并校验通过，6 实例摆放与回退演练通过，uuid=' + first.prefabUuid + ' ====');
log('待确认记录已写入 ' + PENDING_MARKER_FILE + '（这不是批量凭证）。');
log('脚本校验通过 ≠ 人工确认通过：请按 01-试跑操作步骤.md 第 7 步强制人工检查（在 Creator 内打开 Prefab、确认模型正常显示、确认引用网格正确、截图留证），确认通过后再点菜单“③ 人工确认试跑通过”。试验包到此完成；批量与完整组装请改用正式扩展 v0.4.0（不在本轮）。');
}
```

## runList（main.js 第 794 行起）

```js
async function runList(names, tag) {
const startedAt = new Date().toISOString();
const results = [];
for (let i = 0; i < names.length; i++) {
log('[' + tag + '] (' + (i + 1) + '/' + names.length + ') 开始：' + names[i]);
let r = null;
try {
r = await createOnePrefab(names[i]);
} catch (e) {
// v0.2.0 兜底：createOnePrefab 本身已有异常包装，这里是第二道网——
// 万一仍有抛错漏网，也要合成一条失败记录并继续写报告，绝不静默跳过。
r = { name: names[i], ok: false, skipped: false, steps: {}, prefabUuid: null, error: '未预期异常（已记录，见运行报告）：' + (e && e.message? e.message: e) };
error('[' + tag + '] ' + names[i] + '：未预期异常：' + (e && e.message? e.message: e));
}
results.push(r);
log('[' + tag + '] ' + names[i] + '：' + (r.ok? (r.skipped? '已存在，跳过': '成功'): '失败：' + r.error));
if (!r.ok) { break;} // 一个失败就停下，不继续批量，避免连错
}
const report = { tag: tag, startedAt: startedAt, finishedAt: new Date().toISOString(), results: results};
// v0.1.2：运行报告写入失败必须失败关闭——reportWritten=false 时调用方
// 不得写待确认记录、不得输出试跑全流程通过。
let reportWritten = false;
try {
fs.writeFileSync(path.join(__dirname, REPORT_FILE), JSON.stringify(report, null, 2), 'utf8');
reportWritten = true;
} catch (e) {
error('写运行报告失败：' + (e && e.message ? e.message : e) + '（' + REPORT_FILE + ' 未写入；本次试跑按失败处理，待确认记录不会写入）。');
}
report.reportWritten = reportWritten;
return report;
}
```

## 必要上下文 1：createOnePrefab（main.js，外层异常兜底）

`createOnePrefabInner` 的外层包装：异常兜底不清空 `ctx.nodeUuid`，
清理结果记入 `result.steps.cleanup`。

```js
async function createOnePrefab(name) {
const ctx = { nodeUuid: null };
try {
return await createOnePrefabInner(name, ctx);
} catch (e) {
const result = { name: name, ok: false, skipped: false, steps: {}, prefabUuid: null, error: null };
result.error = '未预期异常：' + (e && e.message? e.message: e) + '（详见 last-run.json）';
if (ctx.nodeUuid) {
// v0.1.2：外层兜底只尝试清理，不清空 nodeUuid——清理失败时该 uuid 仍可能残留，
// 须留在报告里供人工查找，不得假装已清理。
result.steps.nodeUuid = ctx.nodeUuid;
const cleaned = await cleanupSceneNode(name, ctx.nodeUuid);
result.steps.cleanup = cleaned;
if (!cleaned.ok) {
result.error += '临时节点清理未确认（' + (cleaned.reason || '未知') + '），场景可能残留名为 ' + name + ' 的临时节点，请在 Hierarchy 面板人工删除后再重跑。';
}
}
error(result.error);
return result;
}
}
```

## 必要上下文 2：assemblePreview（main.js）

`assemblePreview` 返回错误、抛错、数量不符时，`trialRunImpl` 统一进
`rollbackAssembly`（见 `trialRunImpl` 第 1011–1031 行附近）。

```js
async function assemblePreview() {
const layout = readLayout();
if (!layout) { return { ok: false, error: '布局数据读不到，组装停止' }; }
let scene = null;
try {
scene = await callScene('ping', []);
} catch (e) {
return { ok: false, error: '场景脚本无响应：' + (e && e.message ? e.message : e) };
}
if (!scene || !scene.hasScene) {
return { ok: false, error: '没有打开的场景。请先打开专用预览场景 level1-assembly-preview 再组装。' };
}
if (scene.sceneName !== PREVIEW_SCENE_NAME) {
return { ok: false, error: '当前场景是“' + (scene.sceneName || '未命名') + '”，不是专用预览场景 level1-assembly-preview。组装只在预览场景里进行，游戏场景一律拒绝；请新建/打开预览场景后再跑（见 01-试跑操作步骤.md 第 3 步）。' };
}
// 先查每个资产的 Prefab 是否已建（只读 asset-db），缺的记下来留空。
const prefabUuids = {};
const missing = [];
const distinct = [];
for (let i = 0; i < layout.instances.length; i++) {
const a = layout.instances[i].asset;
if (distinct.indexOf(a) === -1) { distinct.push(a); }
}
for (let i = 0; i < distinct.length; i++) {
const info = await queryAssetInfo(prefabUrl(distinct[i]));
if (info && info.uuid) { prefabUuids[distinct[i]] = info.uuid; }
else { missing.push(distinct[i]); }
}
if (missing.length > 0) {
warn('以下 Prefab 尚未建成，对应实例在预览中留空（不冒充已摆好）：' + missing.join('、') + '。请先跑完对应批次再组装，或接受部分组装。');
}
// 位置与缩放换算与运行时一致：场景坐标就是逻辑坐标（x, y, depth），
// 实例缩放 = MODEL_SCALE × layout.scale；星星按中心点 (1670,180) 对齐
// （layout 里 star 的 y=180 就是中心，与 LevelView 的星星球心一致）。
const placements = [];
for (let i = 0; i < layout.instances.length; i++) {
const inst = layout.instances[i];
const uuid = prefabUuids[inst.asset];
if (!uuid) { continue; }
placements.push({
id: inst.id,
asset: inst.asset,
layer: inst.layer,
prefabUuid: uuid,
x: inst.x,
y: inst.y,
z: inst.depth,
rotZ: inst.rotZ || 0,
scale: MODEL_SCALE * (inst.scale || 1),
});
}
let placed = null;
try {
placed = await callScene('placeAssembly', [placements]);
} catch (e) {
return { ok: false, error: '调用场景脚本 placeAssembly 失败：' + (e && e.message ? e.message : e) };
}
if (!placed || !placed.ok) {
return { ok: false, error: '预览组装失败：' + (placed && placed.error ? placed.error : '未知') };
}
const result = {
ok: placed.placed === placements.length && missing.length === 0,
partial: placed.placed !== placements.length || missing.length > 0,
placed: placed.placed,
expected: placements.length,
total: layout.instances.length,
missingPrefabs: missing,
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
```

## 必要上下文 3：writeTrialPending（main.js）

待确认记录的唯一写入点。全扩展只有 `trialRunImpl` 第 1033 行一处调用。

```js
function writeTrialPending(report) {
// v0.3.0：试跑脚本校验通过只写“待确认记录”，不是批量凭证。
const pending = {
passedAt: new Date().toISOString(),
name: TRIAL_NAME,
prefabUuid: report.results[0]? report.results[0].prefabUuid: null,
reportFile: REPORT_FILE,
verify: report.results[0] && report.results[0].steps ? report.results[0].steps.verify : null,
humanConfirmed: false,
};
try {
fs.writeFileSync(path.join(__dirname, PENDING_MARKER_FILE), JSON.stringify(pending, null, 2), 'utf8');
return { ok: true, pending: pending};
} catch (e) {
return { ok: false, error: '写试跑待确认记录失败：' + (e && e.message? e.message: e)};
}
}
```

## 必要上下文 4：removeNode（scene.js 第 124 行起）

场景脚本侧的删除实现：`removeFromParent()` + `destroy()` 后，从场景根
重新查找该 uuid，确认已不在场景树里才返回 `ok:true`；仍能查到则返回
`ok:false`。`cleanupSceneNode` 以它的返回值为准。
```js
    removeNode: function (name, nodeUuid) {
        const scene = getScene();
        if (!scene) {
            return { ok: false, error: '没有打开的场景' };
        }
        const node = findNodeByUuid(scene, nodeUuid);
        if (!node) {
            return { ok: true, removed: false, note: '场景里已没有该节点' };
        }
        if (node.name !== name) {
            return { ok: false, error: 'uuid 对应节点的名字不是 ' + name + '（实际是 ' + node.name + '），为安全起见不删除，请人工确认' };
        }
        node.removeFromParent();
        node.destroy();
        // v0.1.2：删除后从场景根重新查找该 uuid，确认已不在场景树里才算删除成功；
        // 仍能查到则返回失败，由主进程按清理未确认处理。
        if (findNodeByUuid(scene, nodeUuid)) {
            return { ok: false, error: '节点已执行删除，但复查时仍在场景树里（' + name + '），请人工检查 Hierarchy' };
        }
        return { ok: true, removed: true };
    },

    // 预览组装：按 placements 摆放 Prefab 实例（只在预览场景里由主进程调用）。
    // placements 每项：{ id, asset, layer, prefabUuid, x, y, z, rotZ, scale }。
    // 位置 = 逻辑坐标 (x, y, depth)，与 LevelView 运行时一致；缩放已由主进程
    // 算好（60.71 × layout.scale）；星星按中心点对齐（传入的 y 就是中心）。
    // 组装前若已存在旧的组装根节点，先删掉再重摆（不重复、不叠加）。
    // 返回 { ok, placed, layerCounts }；单个实例失败记入 errors 并继续摆其余的，
    // 主进程按 placed 数判定是完整组装还是部分组装。
```
