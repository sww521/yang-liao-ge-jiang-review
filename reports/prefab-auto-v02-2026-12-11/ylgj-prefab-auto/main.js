'use strict';
/**
* ylgj-prefab-auto —— 《羊了个犟》Prefab 自动化原型扩展（Cocos Creator 3.8.6）
* 主进程脚本 main.js：只做一件事——把 assets/resources/level1/ 下的 8 个 GLB
* 模型转成同名 Prefab，供代码 resources.load('level1/<名>', Prefab) 加载。
*
*
* - 全部创建动作只调编辑器自身接口（scene:create-prefab）；UUID 与.prefab
* 文件内容一律由编辑器生成。本文件不写任何 UUID、不拼任何.prefab JSON、
* 不往 assets/ 里写任何文件（只读校验 Prefab 文件）。
* - 两段式流程：先试跑 1 个（ground-v4），校验通过并写入试跑标记后，
* 才允许批量其余 7 个；批量中一个失败就停下，不继续连错。
* - 只允许在测试工程里运行；白名单安全门（v0.2.0）：工程目录名必须恰好等于
*   yang-liao-ge-jiang-v2-sheep-test，目录名不符、路径为空或读取失败时
*   一律拒绝运行（fail-closed）。
*
*
* 本机无 Creator，只能做语法检查（node --check），不能做运行验证。
* Windows 实测步骤、预期结果与回退见../README-windows.md。
* 兼容编辑器内置 Node 14～20：只用 CommonJS + 保守语法，不用 node: 前缀、
* 不用 String.replaceAll / Array.at 等新 API。
*/

const fs = require('fs');
const path = require('path');

const PACKAGE_NAME = 'ylgj-prefab-auto';

// 8 个待创建 Prefab（与 resources.load('level1/<名>', Prefab) 的名字一一对应）
const GLB_NAMES = [
'ground-v4',
'floater-a-v4',
'crate-v4',
'floater-140',
'ground-140',
'ground-240',
'ground-360',
'ground-thin-240',
];
const TRIAL_NAME = 'ground-v4'; // 试跑只做这一个
const LEVEL1_URL_PREFIX = 'db://assets/resources/level1/';
const ALLOWED_PROJECT_DIR = 'yang-liao-ge-jiang-v2-sheep-test'; // 白名单：只允许这个测试工程目录名，精确相等才放行
const FROM_SCENE_NODE_DISABLED = true; // v0.2.0：备用路径③暂时禁用，须另行批准后才可启用（见 README-windows.md §4）
const MARKER_FILE = 'trial-passed.json'; // 试跑通过标记（写在扩展目录内，不进 assets）
const REPORT_FILE = 'last-run.json'; // 最近一次运行报告（写在扩展目录内）
const CREATE_PREFAB_TIMEOUT_MS = 15000; // 等编辑器生成 Prefab 的最长轮询时间
const CREATE_PREFAB_POLL_MS = 500;

function log(msg) { console.log('[PrefabAuto] ' + msg);}
function warn(msg) { console.warn('[PrefabAuto] ' + msg);}
function error(msg) { console.error('[PrefabAuto] ' + msg);}
function sleep(ms) { return new Promise(function (resolve) { setTimeout(resolve, ms);});}

// ---- 模块级运行锁（v0.2.0）：同一时间只允许一个菜单方法运行 ----
// 任一菜单方法运行中再次点击直接提示等待；运行结束（成功/失败/抛错）
// 必须释放锁。锁由 withLock() 统一加，覆盖 trialRun / batchRun / fromSceneNode。
// resetTrial 是同步瞬时操作（只删一个标记文件，无 await），不进锁。
let runningMethod = null;
function acquireLock(methodName) {
if (runningMethod) {
error('正在运行，请等待本次结束（当前运行：' + runningMethod + '，新请求：' + methodName + ' 已拒绝）。');
return false;
}
runningMethod = methodName;
return true;
}
function releaseLock() { runningMethod = null; }
async function withLock(methodName, fn) {
if (!acquireLock(methodName)) { return; }
try {
await fn();
} finally {
releaseLock();
}
}

function prefabUrl(name) { return LEVEL1_URL_PREFIX + name + '.prefab';}
function glbUrl(name) { return LEVEL1_URL_PREFIX + name + '.glb';}
function prefabDiskPath(name) {
return path.join(Editor.Project.path, 'assets', 'resources', 'level1', name + '.prefab');
}

// ---- 安全门：白名单（v0.2.0，fail-closed）----
// 只允许工程目录名恰好等于 ALLOWED_PROJECT_DIR。工程路径为空、读取失败、
// 目录名不符时一律拒绝运行。原 v0.1.0 黑名单（只拦 yang-liao-ge-jiang-v2、
// 路径为空时直接放行）已废除，无残留。
function projectGuard() {
let projPath = '';
try {
projPath = (Editor.Project && Editor.Project.path) || '';
} catch (e) {
error('已拒绝：读取当前工程路径失败（' + (e && e.message? e.message: e) + '），为安全起见拒绝运行。');
return false;
}
if (!projPath) {
error('已拒绝：当前工程路径为空，无法确认工程身份（fail-closed）。请确认已打开测试工程后再运行。');
return false;
}
const base = path.basename(projPath);
if (base !== ALLOWED_PROJECT_DIR) {
error('已拒绝：当前工程目录名是“' + base + '”，不是白名单测试工程“' + ALLOWED_PROJECT_DIR + '”。本扩展只允许在测试工程里运行。');
return false;
}
log('当前工程：' + projPath + '（白名单校验通过）');
return true;
}

// ---- asset-db 查询（只读） ----
async function queryAssetInfo(url) {
try {
const info = await Editor.Message.request('asset-db', 'query-asset-info', url);
return info || null;
} catch (e) {
warn('查询 asset-db 失败：' + url + '，' + (e && e.message? e.message: e));
return null;
}
}

// ---- 场景脚本桥（scene.js 在场景进程运行，可调 cc API） ----
async function callScene(method, args) {
return Editor.Message.request('scene', 'execute-scene-script', {
name: PACKAGE_NAME,
method: method,
args: args || [],
});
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
async function cleanupSceneNode(name, nodeUuid) {
if (!nodeUuid) { return;}
try {
const r = await callScene('removeNode', [name, nodeUuid]);
if (r && r.ok) {
log(name + '：临时场景节点已删除。');
} else {
warn(name + '：临时节点删除未确认（' + (r && r.error? r.error: '未知') + '），请在 Hierarchy 面板手动检查名为 ' + name + ' 的节点。');
}
} catch (e) {
warn(name + '：临时节点删除失败（' + (e && e.message? e.message: e) + '），请在 Hierarchy 面板手动删除名为 ' + name + ' 的临时节点。');
}
}

// ---- 校验 Prefab 文件（只读：存在、可解析 JSON、内含模型 uuid 引用） ----
function verifyPrefabFile(name, glbUuid) {
const file = prefabDiskPath(name);
if (!fs.existsSync(file)) {
return { ok: false, reason: '文件不存在：' + file};
}
let text = null;
try {
text = fs.readFileSync(file, 'utf8');
} catch (e) {
// v0.2.0：readFileSync 抛错不再向外抛，返回结构化失败对象。
// v0.1.0 这里不在 try/catch 内（只有 JSON.parse 被包住），读失败会抛错。
return { ok: false, reason: '读取 Prefab 文件失败：' + (e && e.message? e.message: e)};
}
if (!text || text.length === 0) {
return { ok: false, reason: '文件为空：' + file};
}
let parsed = null;
try {
parsed = JSON.parse(text);
} catch (e) {
return { ok: false, reason: '文件不是合法 JSON：' + (e && e.message? e.message: e)};
}
if (!parsed || typeof parsed!== 'object') {
return { ok: false, reason: 'JSON 解析后不是对象'};
}
if (text.indexOf(glbUuid) === -1) {
return { ok: false, reason: '文件内找不到模型 uuid 引用（' + glbUuid + '），模型可能未挂进 Prefab'};
}
const hasPrefabType = text.indexOf('cc.Prefab')!== -1;
return {
ok: true,
size: text.length,
hasPrefabType: hasPrefabType,
note: hasPrefabType? '': '未找到 cc.Prefab 字样（仅提示，不影响通过）',
};
}

// verifyPrefabFile 的异常兜底包装（v0.2.0）：任何未预期抛错都转为结构化
// 失败对象，绝不向调用方抛错。调用方一律用本函数，不直接调 verifyPrefabFile。
function verifyPrefabFileSafe(name, glbUuid) {
try {
return verifyPrefabFile(name, glbUuid);
} catch (e) {
return { ok: false, reason: '校验 Prefab 文件时出现未预期异常：' + (e && e.message? e.message: e)};
}
}

// ---- 核心：为一个 GLB 创建并校验 Prefab ----
// v0.2.0：外层 createOnePrefab() 是异常兜底包装——内层任何未预期抛错都走
// “清理临时节点 + 返回结构化失败”，再由 runList 写进 last-run.json，
// 不得出现无报告的静默失败。内层实现见 createOnePrefabInner()。
async function createOnePrefab(name) {
const ctx = { nodeUuid: null };
try {
return await createOnePrefabInner(name, ctx);
} catch (e) {
const result = { name: name, ok: false, skipped: false, steps: {}, prefabUuid: null, error: null };
result.error = '未预期异常：' + (e && e.message? e.message: e) + '（已尽力清理临时节点；详见 last-run.json）';
error(result.error);
if (ctx.nodeUuid) {
await cleanupSceneNode(name, ctx.nodeUuid);
}
return result;
}
}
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
return result;
}
result.error = 'Prefab 已存在但文件校验失败：' + check.reason + '（请按 README-windows.md 回退步骤删除后重跑）';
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
error(result.error);
await cleanupSceneNode(name, nodeUuid);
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
result.error = '超时：编辑器未生成 ' + targetPrefabUrl + '（scene:create-prefab 在 3.8.x 上不可靠，见 README-windows.md 回退步骤）';
error(result.error);
await cleanupSceneNode(name, nodeUuid);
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
error(result.error);
await cleanupSceneNode(name, nodeUuid);
return result;
}
log(name + '：文件校验通过（' + check.size + ' 字节，含模型引用）。');

// 7) 清理临时场景节点，场景恢复原状（不自动保存场景）
await cleanupSceneNode(name, nodeUuid);
ctx.nodeUuid = null; // v0.2.0：节点已清理，外层兜底不再重复清理
result.ok = true;
return result;
}

// ---- 运行一批名字，失败即停；写运行报告到扩展目录 ----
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
try {
fs.writeFileSync(path.join(__dirname, REPORT_FILE), JSON.stringify(report, null, 2), 'utf8');
} catch (e) {
warn('写运行报告失败：' + (e && e.message? e.message: e));
}
return report;
}

function writeTrialMarker(report) {
const marker = {
passedAt: new Date().toISOString(),
name: TRIAL_NAME,
prefabUuid: report.results[0]? report.results[0].prefabUuid: null,
reportFile: REPORT_FILE,
};
try {
fs.writeFileSync(path.join(__dirname, MARKER_FILE), JSON.stringify(marker, null, 2), 'utf8');
return { ok: true, marker: marker};
} catch (e) {
return { ok: false, error: '写试跑标记失败：' + (e && e.message? e.message: e)};
}
}

function readTrialMarker() {
const file = path.join(__dirname, MARKER_FILE);
if (!fs.existsSync(file)) { return null;}
try {
return JSON.parse(fs.readFileSync(file, 'utf8'));
} catch (e) {
return null;
}
}

// ---- 菜单方法 ----

// ① 试跑 1 个：只做 ground-v4，通过才写标记
// v0.2.0：经 withLock 加运行锁，重复点击直接提示等待，结束必释放锁。
async function trialRun() { await withLock('trialRun', trialRunImpl); }
async function trialRunImpl() {
if (!projectGuard()) { return;}
log('==== 试跑开始：只做 ' + TRIAL_NAME + ' 一个 ====');
let scene = null;
try {
scene = await callScene('ping', []);
} catch (e) {
error('场景脚本无响应：' + (e && e.message? e.message: e));
error('可能原因：① 没有打开的场景；② scene.js 未注册成功（检查 package.json 的 contributions.scene）；③ 编辑器版本差异。处理见 README-windows.md。');
return;
}
if (!scene ||!scene.hasScene) {
error('没有打开的场景。请先在编辑器里打开任意一个场景，再点试跑（扩展只借场景放临时节点，结束会删除，不保存场景）。');
return;
}
const report = await runList([TRIAL_NAME], 'trial');
const first = report.results[0];
if (first && first.ok) {
const wrote = writeTrialMarker(report);
if (!wrote.ok) {
error('试跑本身通过，但' + wrote.error + '——批量将被拒绝。请检查扩展目录是否可写，修好后重跑试跑。');
return;
}
log('==== 试跑通过：' + TRIAL_NAME + ' Prefab 已生成并校验通过，uuid=' + first.prefabUuid + ' ====');
log('试跑标记已写入 ' + MARKER_FILE + '。');
log('请先人工复核：双击 ' + prefabUrl(TRIAL_NAME) + '，确认能在 Prefab 编辑模式打开、模型完整，再点“② 批量其余 7 个”。');
} else {
error('==== 试跑失败：' + (first && first.error? first.error: '未知错误') + ' ====');
error('不要跑批量。按 README-windows.md 的“回退”一节处理（删已生成的坏 Prefab、改手动创建）。');
}
}

// ② 批量其余 7 个：无试跑标记直接拒绝
// v0.2.0：经 withLock 加运行锁；批量开始前重新验证试跑 Prefab（见下）。
async function batchRun() { await withLock('batchRun', batchRunImpl); }
async function batchRunImpl() {
if (!projectGuard()) { return;}
const marker = readTrialMarker();
if (!marker) {
error('批量被拒绝：没有试跑通过标记。请先点“① 试跑 1 个 Prefab（ground-v4）”，通过后再跑批量。');
return;
}
log('试跑标记存在（' + marker.passedAt + '），批量开始前重新验证试跑 Prefab……');
// v0.2.0：批量开始前重新验证 ground-v4 Prefab——
// ① asset-db 里必须存在；② uuid 须与标记内记录的一致；③ 再用文件校验复核一次。
// 任一不符都拒绝批量，提示重跑试跑。
if (!marker.prefabUuid) {
error('批量被拒绝：试跑标记内没有记录 Prefab uuid（标记损坏或为旧版）。请重跑试跑 ①。');
return;
}
const trialPrefabInfo = await queryAssetInfo(prefabUrl(TRIAL_NAME));
if (!trialPrefabInfo || !trialPrefabInfo.uuid) {
error('批量被拒绝：asset-db 里找不到试跑 Prefab ' + prefabUrl(TRIAL_NAME) + '（可能已被删除或工程已更换）。请重跑试跑 ①。');
return;
}
if (trialPrefabInfo.uuid !== marker.prefabUuid) {
error('批量被拒绝：试跑 Prefab 的 uuid 已变化（标记：' + marker.prefabUuid + '，当前：' + trialPrefabInfo.uuid + '），可能已被重新生成或替换。请重跑试跑 ①。');
return;
}
const trialGlbInfo = await queryAssetInfo(glbUrl(TRIAL_NAME));
const recheck = trialGlbInfo && trialGlbInfo.uuid
? verifyPrefabFileSafe(TRIAL_NAME, trialGlbInfo.uuid)
: { ok: false, reason: '查不到 GLB uuid，无法复核' };
if (!recheck.ok) {
error('批量被拒绝：试跑 Prefab 文件复核失败：' + recheck.reason + '。请重跑试跑 ①。');
return;
}
log('批量前复核通过：试跑 Prefab ' + TRIAL_NAME + ' 存在，uuid 与标记一致，文件校验通过。');
log('开始批量其余 7 个。');
const rest = GLB_NAMES.filter(function (n) { return n!== TRIAL_NAME;});
const report = await runList(rest, 'batch');
const failed = report.results.filter(function (r) { return!r.ok;});
const done = report.results.filter(function (r) { return r.ok;});
if (failed.length === 0) {
log('==== 批量全部通过：7 个 Prefab 已生成并逐个校验 ====');
log('请逐个双击新 Prefab 人工复核，再按 checklist.md 做“关闭重开工程”验证。');
} else {
error('==== 批量在 ' + failed[0].name + ' 处停下：' + failed[0].error + ' ====');
error('已完成的 ' + done.length + ' 个不受影响；修好问题后重新点批量，已存在且校验通过的会跳过。');
}
}

// ③ 备用路径：用户已手动把 GLB 拖进场景，扩展只做“节点 → Prefab”+ 校验
// v0.2.0：本路径暂时禁用（FROM_SCENE_NODE_DISABLED），点击即提示，
// 不执行任何操作；代码与文档保留，须另行批准后才可启用。
// 经 withLock 加运行锁（与 trialRun / batchRun 同一套锁）。
async function fromSceneNode() { await withLock('fromSceneNode', fromSceneNodeImpl); }
async function fromSceneNodeImpl() {
if (FROM_SCENE_NODE_DISABLED) {
error('备用路径③（从场景节点生成）已禁用，须另行批准后才可启用。本版本请走主路径①试跑 + ②批量，或走 README-windows.md §6 全手动创建。');
return;
}
if (!projectGuard()) { return;}
log('==== 从场景节点生成 Prefab（备用路径）====');
let found = null;
try {
found = await callScene('findNodesByNames', [GLB_NAMES]);
} catch (e) {
error('调用场景脚本失败：' + (e && e.message? e.message: e));
return;
}
if (!found ||!found.ok) {
error('场景脚本返回失败：' + (found && found.error? found.error: '未知'));
return;
}
const hits = found.nodes || [];
if (hits.length === 0) {
error('场景里没找到 8 个名字对应的节点。请先把 GLB 从 Assets 面板拖进场景（节点名保持与 GLB 同名），再点本菜单。');
return;
}
for (let i = 0; i < hits.length; i++) {
const item = hits[i];
const targetPrefabUrl = prefabUrl(item.name);
log('处理场景节点：' + item.name + '（uuid=' + item.uuid + '）');
const existing = await queryAssetInfo(targetPrefabUrl);
if (existing && existing.uuid) {
log(item.name + '：Prefab 已存在，跳过。');
continue;
}
try {
await sendCreatePrefab(item.uuid, targetPrefabUrl);
} catch (e) {
error(item.name + '：发送 scene:create-prefab 失败：' + (e && e.message? e.message: e));
continue;
}
await sleep(2000);
let prefabInfo = await queryAssetInfo(targetPrefabUrl);
if (!prefabInfo ||!prefabInfo.uuid) {
try { await Editor.Message.request('asset-db', 'refresh-asset', targetPrefabUrl);} catch (e) { /* 忽略 */}
await sleep(1000);
prefabInfo = await queryAssetInfo(targetPrefabUrl);
}
if (!prefabInfo ||!prefabInfo.uuid) {
error(item.name + '：编辑器未生成 Prefab，改手动拖回 Assets 创建（见 README-windows.md）。');
continue;
}
const glbInfo = await queryAssetInfo(glbUrl(item.name));
const check = glbInfo && glbInfo.uuid
? verifyPrefabFileSafe(item.name, glbInfo.uuid)
: { ok: false, reason: '查不到 GLB uuid，无法校验模型引用'};
if (check.ok) {
log(item.name + '：成功，Prefab uuid=' + prefabInfo.uuid + '，文件校验通过。');
} else {
error(item.name + '：Prefab 已生成但校验失败：' + check.reason);
}
}
log('==== 备用路径结束：请在 Assets 面板逐个双击新 Prefab 人工复核 ====');
}

// ④ 清除试跑标记（重跑试跑用）
function resetTrial() {
const file = path.join(__dirname, MARKER_FILE);
try {
if (fs.existsSync(file)) {
fs.unlinkSync(file);
log('试跑标记已清除。下次批量前须重新跑试跑。');
} else {
log('没有试跑标记，无需清除。');
}
} catch (e) {
error('清除试跑标记失败：' + (e && e.message? e.message: e));
}
}

exports.methods = {
trialRun: trialRun,
batchRun: batchRun,
fromSceneNode: fromSceneNode,
resetTrial: resetTrial,
};

exports.load = function () {
log('扩展已加载：ylgj-prefab-auto v0.2.0（Prefab 自动化原型，未在 Windows 实测）');
};

exports.unload = function () {
log('扩展已卸载。');
};
