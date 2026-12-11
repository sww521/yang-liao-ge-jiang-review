'use strict';
/**
* ylgj-prefab-auto —— 《羊了个犟》Prefab 自动化原型扩展（Cocos Creator 3.8.6）
* 主进程脚本 main.js：只做一件事——把 assets/resources/level1/ 下的 8 个 GLB
* 模型转成同名 Prefab，供代码 resources.load('level1/<名>', Prefab) 加载。
*
* v0.3.0（本版）相对 v0.2.0 的改动：
* - 安全门由“目录名白名单”改为“完整规范化绝对路径登记”：只允许
*   ALLOWED_PROJECT_PATHS 里登记的测试工程完整路径；v0.2.0 的目录名白名单
*   目录名白名单常量已删除，无残留。
* - Prefab 校验加强：除旧有的三项外，新增 GLB 文件头校验与 .glb.meta
*   子资产交叉核对（见 verifyPrefabFile / readAndValidateGlbMeta）。
*   注意：Linux 端测试工程内 8 个 GLB 均无 .meta 文件（.meta 由 Creator
*   在 Windows 导入时生成），故 .meta 结构假设未经真实文件核对；结构
*   不符时校验返回“无法判定”并停止，不得放行。
* - 试跑标记改为两段式：试跑脚本校验通过只写 trial-pending.json（待人工
*   确认）；人工在 Creator 内打开 Prefab 检查通过后，点菜单 ⑤ 才写入
*   trial-passed.json；批量只认人工确认后的标记。
*
* - 全部创建动作只调编辑器自身接口（scene:create-prefab）；UUID 与.prefab
* 文件内容一律由编辑器生成。本文件不写任何 UUID、不拼任何.prefab JSON、
* 不往 assets/ 里写任何文件（只读校验 Prefab / .meta / GLB 文件）。
* - 两段式流程：先试跑 1 个（ground-v4），脚本校验通过写待确认记录、
*   人工确认后写试跑标记，才允许批量其余 7 个；批量中一个失败就停下，
*   不继续连错。
* - 只允许在登记的测试工程完整路径里运行；路径为空、读取失败、规范化
*   失败、路径与登记值不匹配时一律拒绝运行（fail-closed）。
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
// v0.3.0：登记的测试工程完整绝对路径（Windows 风格，以反斜杠书写）。
// 来源：此前多轮记录的用户 Windows 测试工程路径；Linux 端无法核实该路径在
// 用户机器上是否仍有效。若用户移动 / 重命名测试工程，须更新登记值并重新审核，
// 不得自行改了就用。只允许登记值，登记值以外的任何路径一律拒绝。
const ALLOWED_PROJECT_PATHS = [
'D:\\桌面文件\\yang-liao-ge-jiang-v2-sheep-test-v1.1.4\\yang-liao-ge-jiang-v2-sheep-test',
];
const FROM_SCENE_NODE_DISABLED = true; // v0.2.0：备用路径③暂时禁用，须另行批准后才可启用（见 README-windows.md §4）
const MARKER_FILE = 'trial-passed.json'; // 试跑通过标记（人工确认后才写，写在扩展目录内，不进 assets）
const PENDING_MARKER_FILE = 'trial-pending.json'; // v0.3.0：试跑待确认记录（脚本校验通过、待人工确认；不是批量凭证）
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
function glbDiskPath(name) {
return path.join(Editor.Project.path, 'assets', 'resources', 'level1', name + '.glb');
}
function glbMetaDiskPath(name) {
return path.join(Editor.Project.path, 'assets', 'resources', 'level1', name + '.glb.meta');
}

// ---- 安全门：完整规范化绝对路径登记（v0.3.0，fail-closed）----
// v0.2.0 的目录名白名单已删除：只比目录名会放行
// 同名不同路径的工程（例如另一台机器上的同名文件夹、正式工程复制改名后
// 恰好同名）。本版只认完整绝对路径。
// 规范化（normalizeProjectPathForCompare）：
//  1) 非字符串 / 空串 → 返回 null（调用方拒绝）；
//  2) 先过 path.normalize，再把 '/' 一律转 '\'（Windows 规范形式；Linux
//     下 node --check 与 Mock 测试也按同一规则比较，与运行平台无关）；
//  3) 折叠连续分隔符；但开头的 UNC 前缀 '\\' 只保留恰好两个反斜杠；
//  4) 去尾部斜杠（盘符根 'D:\' 与 UNC 根 '\\server\share\' 除外）；
//  5) 大小写不敏感比较：比较前一律转小写（含盘符；Windows 文件系统本身
//     大小写不敏感，同一文件夹的大小写变体视为同一路径）。
// 仍存的风险（未验证，见章节文件 §4）：UNC 路径未登记——用 UNC 打开同一
// 工程会被拒绝（fail-closed，属预期行为）；8.3 短文件名（如 XXXX~1）与
// 登记的长路径形不同，会被拒绝，须用登记的长路径打开工程；大小写不敏感
// 比较可能放行同名不同大小写的路径——在 Windows 上那就是同一文件夹，无
// 安全差别；符号链接 / 目录联接（junction）指向测试工程时路径字符串不同，
// 会被拒绝（未验证其实际表现）。
function normalizeProjectPathForCompare(p) {
if (typeof p !== 'string' || !p) { return null; }
let s = null;
try {
s = path.normalize(p);
} catch (e) {
return null;
}
s = s.replace(/\//g, '\\');
const unc = s.slice(0, 2) === '\\\\';
const parts = s.split('\\');
const out = [];
for (let i = 0; i < parts.length; i++) {
if (parts[i] === '') { continue; }
out.push(parts[i]);
}
if (out.length === 0) { return null; }
// 必须是 Windows 绝对路径形：盘符根（D:\...）或 UNC（\\server\share\...）；
// 相对路径、裸目录名一律返回 null（调用方拒绝）。
const isDriveAbs = /^[A-Za-z]:$/.test(out[0]);
if (!unc && !isDriveAbs) { return null; }
if (unc && out.length < 2) { return null; }
let joined = out.join('\\');
if (unc) { joined = '\\\\' + joined; }
else if (out.length === 1) { joined = joined + '\\'; }
return joined.toLowerCase();
}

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
let normalized = null;
try {
normalized = normalizeProjectPathForCompare(projPath);
} catch (e) {
normalized = null;
}
if (!normalized) {
error('已拒绝：当前工程路径无法规范化或不是 Windows 绝对路径（' + projPath + '），为安全起见拒绝运行。');
return false;
}
for (let i = 0; i < ALLOWED_PROJECT_PATHS.length; i++) {
const allowed = normalizeProjectPathForCompare(ALLOWED_PROJECT_PATHS[i]);
if (allowed && normalized === allowed) {
log('当前工程：' + projPath + '（登记路径校验通过）');
return true;
}
}
error('已拒绝：当前工程路径“' + projPath + '”不在登记的测试工程路径内。本扩展只允许在登记的测试工程完整路径里运行；若测试工程已移动 / 重命名，须更新登记值并重新审核。');
return false;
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

function checkGlbFile(name) {
// GLB 只做文件头校验（glTF 2.0 规范 12 字节头）：magic 'glTF'、版本 2、
// 头内长度 == 文件大小。不是完整解析：网格内容仍由 Creator 导入时校验。
const file = glbDiskPath(name);
if (!fs.existsSync(file)) {
return { ok: false, reason: 'GLB 文件不存在：' + file };
}
let buf = null;
try {
buf = fs.readFileSync(file);
} catch (e) {
return { ok: false, reason: '读取 GLB 文件失败：' + (e && e.message ? e.message : e) };
}
if (!buf || buf.length < 12) {
return { ok: false, reason: 'GLB 文件过小（不足 12 字节文件头）：' + file };
}
if (buf.toString('ascii', 0, 4) !== 'glTF') {
return { ok: false, reason: 'GLB 文件头 magic 不是 glTF：' + file };
}
const version = buf.readUInt32LE(4);
const declaredLen = buf.readUInt32LE(8);
if (version !== 2) {
return { ok: false, reason: 'GLB 版本不是 2（实际：' + version + '）：' + file };
}
if (declaredLen !== buf.length) {
return { ok: false, reason: 'GLB 头内长度（' + declaredLen + '）与文件大小（' + buf.length + '）不一致，文件可能损坏：' + file };
}
return { ok: true, size: buf.length };
}

function readAndValidateGlbMeta(name, glbUuid) {
// 返回 { ok, indeterminate, subMetas, subKeys, subCount, reason }。
// ok=true 仅表示 .meta 可读、结构符合假设且主 uuid 与 asset-db 一致；
// 任何结构不符都返回 indeterminate:true（无法判定），调用方必须停止，不得放行。
const file = glbMetaDiskPath(name);
if (!fs.existsSync(file)) {
return { ok: false, indeterminate: true, reason: '无法判定：GLB .meta 文件不存在：' + file + '（Creator 导入 GLB 后才会生成 .meta；若刚导入请确认导入完成，或在 Creator 内检查该 GLB 是否已正常导入）' };
}
let text = null;
try {
text = fs.readFileSync(file, 'utf8');
} catch (e) {
return { ok: false, indeterminate: true, reason: '无法判定：读取 GLB .meta 文件失败：' + (e && e.message ? e.message : e) };
}
let meta = null;
try {
meta = JSON.parse(text);
} catch (e) {
return { ok: false, indeterminate: true, reason: '无法判定：GLB .meta 文件不是合法 JSON：' + (e && e.message ? e.message : e) };
}
if (!meta || typeof meta !== 'object' || typeof meta.length === 'number') {
return { ok: false, indeterminate: true, reason: '无法判定：GLB .meta 解析后不是对象' };
}
// 主 uuid 必须与 asset-db 查到的 GLB uuid 一致（不一致说明 .meta 与 GLB 不属同一资产）。
if (typeof meta.uuid !== 'string' || !meta.uuid) {
return { ok: false, indeterminate: true, reason: '无法判定：GLB .meta 内没有字符串 uuid 字段（结构与假设不符）' };
}
if (meta.uuid !== glbUuid) {
return { ok: false, reason: 'GLB .meta 主 uuid 与 asset-db 的 GLB uuid 不一致（.meta：' + meta.uuid + '，asset-db：' + glbUuid + '），.meta 可能属于另一资产或已过期' };
}
if (!meta.subMetas || typeof meta.subMetas !== 'object' || typeof meta.subMetas.length === 'number') {
return { ok: false, indeterminate: true, reason: '无法判定：GLB .meta 内没有 subMetas 对象（结构与假设不符）' };
}
const keys = Object.keys(meta.subMetas);
if (keys.length === 0) {
return { ok: false, indeterminate: true, reason: '无法判定：GLB .meta 的 subMetas 为空（无子资产）' };
}
const subKeys = {};
for (let i = 0; i < keys.length; i++) {
const entry = meta.subMetas[keys[i]];
if (!entry || typeof entry !== 'object' || typeof entry.uuid !== 'string' || !UUID_RE.test(entry.uuid)) {
return { ok: false, indeterminate: true, reason: '无法判定：GLB .meta 的 subMetas[' + keys[i] + '] 没有合法字符串 uuid（结构与假设不符）' };
}
const norm = keys[i].charAt(0) === '@' ? keys[i].slice(1) : keys[i];
subKeys[norm] = keys[i];
}
return { ok: true, subMetas: meta.subMetas, subKeys: subKeys, subCount: keys.length };
}

function collectPrefabRefs(parsed) {
// 收集 Prefab JSON 内的全部 __uuid__ 引用与 _mesh 网格引用。
// Prefab JSON 是数组，元素间用 __id__（数组下标）互指（已用真实 Prefab 文件
// 核对该结构）：先建“组件下标 → 所属节点名”映射，再递归收集引用；
// _mesh 字段下的引用即网格引用，附带其所属节点名（可解析时）。
const all = [];
const mesh = [];
const nodeNames = [];
const compOwner = {};
if (!parsed || typeof parsed !== 'object' || typeof parsed.length !== 'number') {
return { all: all, mesh: mesh, nodeNames: nodeNames };
}
for (let idx = 0; idx < parsed.length; idx++) {
const el = parsed[idx];
if (!el || typeof el !== 'object') { continue; }
if (el.__type__ === 'cc.Node' && typeof el._name === 'string') {
nodeNames.push(el._name);
const comps = el._components;
if (comps && typeof comps.length === 'number') {
for (let c = 0; c < comps.length; c++) {
const cid = comps[c] && comps[c].__id__;
if (typeof cid === 'number') { compOwner[cid] = el._name; }
}
}
}
}
function walk(o, key, ownerHint, isTop) {
if (!o || typeof o !== 'object') { return; }
if (typeof o.__uuid__ === 'string') {
const ref = o.__uuid__;
const at = ref.indexOf('@');
const base = at === -1 ? ref : ref.slice(0, at);
const sub = at === -1 ? null : ref.slice(at + 1);
const rec = { ref: ref, base: base, sub: sub, expectedType: (typeof o.__expectedType__ === 'string' ? o.__expectedType__ : null) };
all.push(rec);
if (key === '_mesh') {
rec.ownerNodeName = ownerHint || null;
mesh.push(rec);
}
return;
}
if (typeof o.length === 'number') {
for (let i = 0; i < o.length; i++) {
walk(o[i], null, isTop ? (compOwner[i] || ownerHint) : ownerHint, false);
}
return;
}
for (const k in o) {
if (!Object.prototype.hasOwnProperty.call(o, k)) { continue; }
walk(o[k], k, ownerHint, false);
}
}
walk(parsed, null, null, true);
return { all: all, mesh: mesh, nodeNames: nodeNames };
}

function verifyPrefabFile(name, glbUuid) {
// v0.3.0：六项校验，任一失败或无法判定都返回 ok:false（无法判定另带
// indeterminate:true）；调用方收到失败必须停止，不得留通过标记。
// ① Prefab 文件存在；② 合法 JSON 且为 cc.Prefab 数组（首元素 __type__ 为 cc.Prefab）；
// ③ GLB 文件可解析（glTF 2.0 文件头：magic 'glTF'、版本 2、头长 == 文件大小）；
// ④ .glb.meta 可读且结构符合假设、主 uuid 与 asset-db 一致；
// ⑤ Prefab 内至少一个 _mesh 引用指向该 GLB（base uuid 一致），且其 @sub 后缀是
//    .meta subMetas 的真实子资产键（交叉核对），__expectedType__ 含 'Mesh'；
// ⑥ 名称：记录网格所属节点名并比对 GLB 名——子资产键是 @hash 形式、GLB 内部节点名
//    与文件名未必相同，故名称只能作“报告项”：命中则记 nameMatch:true，未命中记
//    nameMatch:false 并写明实际节点名，最终由人工确认步骤核对（见 README §2 第 5 步），
//    脚本不凭名称放行、也不凭名称否决。
const file = prefabDiskPath(name);
if (!fs.existsSync(file)) {
return { ok: false, reason: '文件不存在：' + file };
}
let text = null;
try {
text = fs.readFileSync(file, 'utf8');
} catch (e) {
return { ok: false, reason: '读取 Prefab 文件失败：' + (e && e.message ? e.message : e) };
}
if (!text || text.length === 0) {
return { ok: false, reason: '文件为空：' + file };
}
let parsed = null;
try {
parsed = JSON.parse(text);
} catch (e) {
return { ok: false, reason: '文件不是合法 JSON：' + (e && e.message ? e.message : e) };
}
if (!parsed || typeof parsed !== 'object' || typeof parsed.length !== 'number' || parsed.length === 0 || parsed[0].__type__ !== 'cc.Prefab') {
return { ok: false, reason: 'Prefab 顶层结构不符合预期：不是以 cc.Prefab 开头的 JSON 数组' };
}
const glbCheck = checkGlbFile(name);
if (!glbCheck.ok) { return { ok: false, reason: glbCheck.reason }; }
const metaCheck = readAndValidateGlbMeta(name, glbUuid);
if (!metaCheck.ok) { return { ok: false, indeterminate: !!metaCheck.indeterminate, reason: metaCheck.reason }; }
const refs = collectPrefabRefs(parsed);
const meshHits = [];
for (let i = 0; i < refs.mesh.length; i++) {
const r = refs.mesh[i];
if (r.base !== glbUuid) { continue; }
if (!r.sub || !metaCheck.subKeys[r.sub]) { continue; }
if (!r.expectedType || r.expectedType.indexOf('Mesh') === -1) { continue; }
meshHits.push(r);
}
if (meshHits.length === 0) {
let anyGlbMesh = false;
let anyGlbMeshBadSub = false;
for (let j = 0; j < refs.mesh.length; j++) {
if (refs.mesh[j].base === glbUuid) {
anyGlbMesh = true;
if (refs.mesh[j].sub && !metaCheck.subKeys[refs.mesh[j].sub]) { anyGlbMeshBadSub = true; }
}
}
if (!anyGlbMesh) {
return { ok: false, reason: 'Prefab 内找不到指向该 GLB 的网格（_mesh）引用（GLB uuid：' + glbUuid + '），模型可能未挂进 Prefab' };
}
if (anyGlbMeshBadSub) {
return { ok: false, reason: 'Prefab 内的网格引用 @sub 后缀在 GLB .meta 的 subMetas 中不存在（悬空引用），模型引用不可信' };
}
return { ok: false, indeterminate: true, reason: '无法判定：Prefab 内有指向该 GLB 的网格引用，但 __expectedType__ 未表明是 Mesh（结构与假设不符），请人工核对' };
}
const meshNodeNames = [];
for (let k = 0; k < meshHits.length; k++) {
if (meshHits[k].ownerNodeName && meshNodeNames.indexOf(meshHits[k].ownerNodeName) === -1) { meshNodeNames.push(meshHits[k].ownerNodeName); }
}
const nameMatch = meshNodeNames.indexOf(name) !== -1;
return {
ok: true,
size: text.length,
hasPrefabType: true,
glbSize: glbCheck.size,
metaSubCount: metaCheck.subCount,
meshRefs: meshHits.length,
meshNodeNames: meshNodeNames,
nameMatch: nameMatch,
note: nameMatch ? '' : '网格所属节点名（' + (meshNodeNames.join('、') || '未记录') + '）与 GLB 名 ' + name + ' 不一致（仅提示：GLB 内部节点名与文件名未必相同，请人工确认步骤核对引用网格是否正确）',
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
if (check.note) { warn(name + '：' + check.note); }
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
log(name + '：文件校验通过（Prefab ' + check.size + ' 字节，GLB ' + check.glbSize + ' 字节，.meta 子资产 ' + check.metaSubCount + ' 个，网格引用 ' + check.meshRefs + ' 处）。');
if (check.note) { warn(name + '：' + check.note); }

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

function readTrialPending() {
const file = path.join(__dirname, PENDING_MARKER_FILE);
if (!fs.existsSync(file)) { return null;}
try {
return JSON.parse(fs.readFileSync(file, 'utf8'));
} catch (e) {
return null;
}
}

function writeTrialMarkerFromPending(pending) {
// 人工确认后才写真正的试跑标记；标记内写明 humanConfirmed:true 与确认时间。
const marker = {
passedAt: pending.passedAt,
confirmedAt: new Date().toISOString(),
humanConfirmed: true,
name: pending.name || TRIAL_NAME,
prefabUuid: pending.prefabUuid || null,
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

// ① 试跑 1 个：只做 ground-v4，脚本校验通过只写待确认记录，人工确认（菜单 ⑤）后才写标记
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
const wrote = writeTrialPending(report);
if (!wrote.ok) {
error('试跑脚本校验本身通过，但' + wrote.error + '——批量将被拒绝。请检查扩展目录是否可写，修好后重跑试跑。');
return;
}
log('==== 试跑脚本校验通过：' + TRIAL_NAME + ' Prefab 已生成并校验通过，uuid=' + first.prefabUuid + ' ====');
log('待确认记录已写入 ' + PENDING_MARKER_FILE + '（这不是批量凭证）。');
log('脚本校验通过 ≠ 人工确认通过：请按 README-windows.md §2 第 5 步强制人工检查（在 Creator 内打开 Prefab、确认模型正常显示、确认引用网格正确、截图留证），确认通过后再点菜单“⑤ 人工确认试跑通过”，然后才能点“② 批量其余 7 个”。');
} else {
error('==== 试跑失败：' + (first && first.error? first.error: '未知错误') + ' ====');
error('不要跑批量。按 README-windows.md 的“回退”一节处理（删已生成的坏 Prefab、改手动创建）。');
}
}

// ② 批量其余 7 个：无人工确认的试跑标记直接拒绝
// v0.2.0：经 withLock 加运行锁；批量开始前重新验证试跑 Prefab（见下）。
async function batchRun() { await withLock('batchRun', batchRunImpl); }
async function batchRunImpl() {
if (!projectGuard()) { return;}
const marker = readTrialMarker();
if (!marker) {
error('批量被拒绝：没有人工确认的试跑通过标记。请先点“① 试跑 1 个 Prefab（ground-v4）”，脚本校验通过后按 README-windows.md §2 第 5 步人工检查，再点“⑤ 人工确认试跑通过”写入标记，然后再跑批量。');
return;
}
if (!marker.humanConfirmed) {
error('批量被拒绝：试跑标记未经人工确认（旧版标记或标记损坏）。请按 README-windows.md §2 第 5 步人工检查后点菜单 ⑤ 确认，再跑批量。');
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

// ⑤ 人工确认试跑通过：只有人工在 Creator 内打开 Prefab 检查通过后才点；
// 点了才写入 trial-passed.json（批量凭证）。脚本永远不自动写该标记。
// v0.3.0：经 withLock 加运行锁，并过 projectGuard 安全门。
async function confirmTrial() { await withLock('confirmTrial', confirmTrialImpl); }
async function confirmTrialImpl() {
if (!projectGuard()) { return;}
const pending = readTrialPending();
if (!pending) {
error('人工确认被拒绝：没有待确认的试跑记录。请先点“① 试跑 1 个 Prefab（ground-v4）”，脚本校验通过后再来确认。');
return;
}
if (!pending.prefabUuid) {
error('人工确认被拒绝：待确认记录内没有 Prefab uuid（记录损坏或为旧版）。请重跑试跑 ①。');
return;
}
const trialPrefabInfo = await queryAssetInfo(prefabUrl(TRIAL_NAME));
if (!trialPrefabInfo || !trialPrefabInfo.uuid || trialPrefabInfo.uuid !== pending.prefabUuid) {
error('人工确认被拒绝：试跑 Prefab 已不存在或 uuid 已变化（记录：' + pending.prefabUuid + '，当前：' + (trialPrefabInfo && trialPrefabInfo.uuid ? trialPrefabInfo.uuid : '查不到') + '）。请重跑试跑 ① 后再确认。');
return;
}
const wrote = writeTrialMarkerFromPending(pending);
if (!wrote.ok) {
error('人工确认本身已通过，但' + wrote.error + '——批量将被拒绝。请检查扩展目录是否可写，修好后重新点菜单 ⑤。');
return;
}
try {
fs.unlinkSync(path.join(__dirname, PENDING_MARKER_FILE));
} catch (e) {
warn('待确认记录删除失败（不影响批量凭证）：' + (e && e.message ? e.message : e));
}
log('==== 人工确认已记录：' + TRIAL_NAME + ' 试跑标记已写入 ' + MARKER_FILE + '，现在可以点“② 批量其余 7 个”。====');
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

// ④ 清除试跑标记与待确认记录（重跑试跑用）
function resetTrial() {
// v0.3.0：同时清除人工确认的试跑标记与待确认记录（两者都是试跑凭证链的一部分）。
let removed = 0;
[MARKER_FILE, PENDING_MARKER_FILE].forEach(function (f) {
const file = path.join(__dirname, f);
try {
if (fs.existsSync(file)) {
fs.unlinkSync(file);
removed++;
}
} catch (e) {
error('清除 ' + f + ' 失败：' + (e && e.message? e.message: e));
}
});
if (removed > 0) {
log('试跑标记已清除（共 ' + removed + ' 个文件）。下次批量前须重新跑试跑并人工确认。');
} else {
log('没有试跑标记，无需清除。');
}
}

exports.methods = {
trialRun: trialRun,
batchRun: batchRun,
fromSceneNode: fromSceneNode,
resetTrial: resetTrial,
confirmTrial: confirmTrial,
};

exports.load = function () {
log('扩展已加载：ylgj-prefab-auto v0.3.0（Prefab 自动化原型，未在 Windows 实测）');
};

exports.unload = function () {
log('扩展已卸载。');
};
