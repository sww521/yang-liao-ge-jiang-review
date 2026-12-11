'use strict';
/**
* ylgj-prefab-auto —— 《羊了个犟》第一关完整 3D 场景自动组装扩展（Cocos Creator 3.8.6）
* 主进程脚本 main.js：两件事——① 把 assets/resources/level1/ 下的 29 个 GLB
* 模型转成同名 Prefab，供代码 resources.load('level1/<名>', Prefab) 加载；
* ② 按扩展内置 layout.json（源自 level1-layout-v2-corrected.json 的 88 个运行时实例），
* 在专用预览场景里自动建分层父节点并摆放 Prefab 实例（只做预览组装，
* 不改游戏场景、不改 LevelView / first-level.ts / GameFlow.ts）。
*
* v0.4.0（本版，line-b 修订）相对 v0.3.0 的改动：
* - 资产从 8 个扩到 29 个（8 已有 + 21 新增运行时 GLB）；3 件 FX 预览 GLB
*   与羊 V2.1 一律排除：扩展在每批开始前做排除检查，level1/ 目录里一旦
*   出现它们即拒绝运行（见 EXCLUDED_GLB_NAMES 与 preflightExcludedCheck）。
* - 批量改为 4 批、逐批门控：每批脚本校验通过只写 batch<N>-pending.json，
*   人工检查后点菜单 ⑧ 才写 batch<N>-passed.json；下一批只认上一批的人工
*   确认标记；一批中一个失败即停，不继续连错。
* - 新增预览组装（菜单 ⑥）：在专用预览场景 level1-assembly-preview 里建
*   Level1_Assembly_Preview 根节点 + L0/L1/L2/L3/L4/L6 六个分层父节点，
*   按 layout.json 摆放已建 Prefab 的实例；缺 Prefab 的实例留空并记入报告，
*   不冒充已摆好；组装不是成功即须全部 88 个实例到位。
* - 新增拆除回退（菜单 ⑦）：删预览组装根节点并核对无残留；Prefab 回退仍
*   人工删（扩展不自动删资产，与 v0.3.0 一致）。
* - 试跑（菜单 ①）升级为全流程：ground-v4 建 Prefab → 摆 6 个实例 →
*   核对数量与位置 → 拆除回退演练 → 写试跑报告；全流程通过才写待确认记录。
* - package.json 的 contributions.scene 由字符串形 "./scene.js" 改为官方文档
*   对象形 {"script": "./scene.js"}（3.5 手册 scene-script 页只给对象形；
*   字符串形在 3.8.6 是否被接受未核实，改对象形消除该疑问；对象形本身也
*   须 Windows 实测确认注册成功）。
* - 备用路径③（从场景节点生成）已删除：v0.3.0 仅禁用，本版连代码一并删除；
*   全手动回退见 README-windows.md §6。
* - v0.3.0 的全部安全机制原样保留：完整规范化绝对路径登记（fail-closed）、
*   模块级运行锁、六项 Prefab 校验（GLB 文件头 + .glb.meta 子资产交叉核对）、
*   试跑标记两段式、批量前重验试跑 Prefab、异常兜底、只读校验（不写任何
*   .prefab / .scene / .meta 文件、不写 UUID、不自动保存场景）。
*
* 本机无 Creator，只能做语法检查（node --check），不能做运行验证。
* Windows 实测步骤、预期结果与回退见../README-windows.md。
* 兼容编辑器内置 Node 14～20：只用 CommonJS + 保守语法，不用 node: 前缀、
* 不用 String.replaceAll / Array.at 等新 API。
*/

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PACKAGE_NAME = 'ylgj-prefab-auto';

// 29 个待创建 Prefab（与 resources.load('level1/<名>', Prefab) 的名字一一对应）。
// 8 已有（v0.3.0）+ 21 新增运行时 GLB（生产清单 assets-manifest.md §1）。
// 3 件 FX 预览 GLB（blob-shadow-preview / parabola-preview / dust-puff-preview）
// 与羊 V2.1 不在表里，且见 EXCLUDED_GLB_NAMES：出现在 level1/ 目录即拒绝运行。
const GLB_NAMES = [
'ground-v4',
'floater-a-v4',
'crate-v4',
'floater-140',
'ground-140',
'ground-240',
'ground-360',
'ground-thin-240',
// 第 2 批：机关道具（5 个）
'stone-pillar-n1',
'spring-n2',
'finish-flag-n3-v2',
'star-n4',
'checkpoint-n5',
// 第 3 批：天空（6 个）
'mountain-near',
'mountain-mid',
'mountain-far',
'cloud-small',
'cloud-medium',
'cloud-large',
// 第 4 批：装饰（10 个）
'grass-tuft-a',
'grass-tuft-b',
'flower-daisy',
'flower-yellow',
'clover',
'mushroom-v2',
'rock-a',
'rock-b',
'tree-round',
'tree-pine',
];
// 分批表（每批一个门控标记；第 0 批 = 试跑 ground-v4）。
// 顺序按“先核心玩法、后天空、最后装饰”排：地形/浮岛/木箱决定游戏能不能跑，
// 机关道具决定玩法元素齐不齐，天空与装饰只影响画面；一批出问题只影响该批，
// 前面的批不受影响。批次划分与判定标准见 README-windows.md §3。
const BATCHES = [
{ n: 1, names: ['floater-a-v4', 'crate-v4', 'floater-140', 'ground-140', 'ground-240', 'ground-360', 'ground-thin-240'] },
{ n: 2, names: ['stone-pillar-n1', 'spring-n2', 'finish-flag-n3-v2', 'star-n4', 'checkpoint-n5'] },
{ n: 3, names: ['mountain-near', 'mountain-mid', 'mountain-far', 'cloud-small', 'cloud-medium', 'cloud-large'] },
{ n: 4, names: ['grass-tuft-a', 'grass-tuft-b', 'flower-daisy', 'flower-yellow', 'clover', 'mushroom-v2', 'rock-a', 'rock-b', 'tree-round', 'tree-pine'] },
];
// 严禁进入 assets/resources/level1/ 的文件（Blender 预览替身 / 未批准模型）。
// 每批开始前 preflightExcludedCheck() 扫目录，命中任一即拒绝运行。
const EXCLUDED_GLB_NAMES = [
'blob-shadow-preview',
'parabola-preview',
'dust-puff-preview',
'sheep-v21',
'fluffy-sheep-v21',
];
const TRIAL_NAME = 'ground-v4'; // 试跑只做这一个
const LEVEL1_URL_PREFIX = 'db://assets/resources/level1/';
// 预览组装专用场景名与组装根节点名（组装只在该场景里进行，游戏场景不动）。
const PREVIEW_SCENE_NAME = 'level1-assembly-preview';
const ASSEMBLY_ROOT_NAME = 'Level1_Assembly_Preview';
// 分层父节点名（L5 羊与 L7 效果是运行时逻辑，不在预览组装里建，见设计文档 §4）。
const LAYER_NODES = ['L0_Sky', 'L1_FarView', 'L2_Terrain', 'L3_Floaters', 'L4_Props', 'L6_Decor'];
// 模型缩放换算（与 scene3d-layout.ts 的 MODEL_SCALE 一致；实例最终缩放 = 60.71 × layout.scale）。
const MODEL_SCALE = 60.71;
// v0.3.0：登记的测试工程完整绝对路径（Windows 风格，以反斜杠书写）。
// 来源：此前多轮记录的用户 Windows 测试工程路径；Linux 端无法核实该路径在
// 用户机器上是否仍有效。若用户移动 / 重命名测试工程，须更新登记值并重新审核，
// 不得自行改了就用。只允许登记值，登记值以外的任何路径一律拒绝。
const ALLOWED_PROJECT_PATHS = [
'D:\\桌面文件\\yang-liao-ge-jiang-v2-sheep-test-v1.1.4\\yang-liao-ge-jiang-v2-sheep-test',
];
const MARKER_FILE = 'trial-passed.json'; // 试跑通过标记（人工确认后才写，写在扩展目录内，不进 assets）
const PENDING_MARKER_FILE = 'trial-pending.json'; // v0.3.0：试跑待确认记录（脚本校验通过、待人工确认；不是批量凭证）
const REPORT_FILE = 'last-run.json'; // 最近一次运行报告（写在扩展目录内）
// 分批标记文件：batch<N>-pending.json（脚本校验通过、待人工确认）、
// batch<N>-passed.json（人工确认后才写，是下一批的放行凭证）。
function batchPendingFile(n) { return 'batch' + n + '-pending.json'; }
function batchPassedFile(n) { return 'batch' + n + '-passed.json'; }
const CREATE_PREFAB_TIMEOUT_MS = 15000; // 等编辑器生成 Prefab 的最长轮询时间
const CREATE_PREFAB_POLL_MS = 500;

function log(msg) { console.log('[PrefabAuto] ' + msg);}
function warn(msg) { console.warn('[PrefabAuto] ' + msg);}
function error(msg) { console.error('[PrefabAuto] ' + msg);}
function sleep(ms) { return new Promise(function (resolve) { setTimeout(resolve, ms);});}

// ---- 模块级运行锁（v0.2.0）：同一时间只允许一个菜单方法运行 ----
// 任一菜单方法运行中再次点击直接提示等待；运行结束（成功/失败/抛错）
// 必须释放锁。锁由 withLock() 统一加，覆盖 trialRun / batch1Run / batch2Run /
// batch3Run / batch4Run / assembleRun / disassembleRun / confirmBatch。
// v0.4.1：resetAll 及逐批清除同样经 withLock 进锁、先过 projectGuard；
// 两段式确认的两次点击各自独立进锁/释放，等待确认期间不持锁。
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

// ---- asset-db 查询（只读，严格三态） ----
// queryAssetInfoStrict 区分三种结果，调用方不得把「无法查询」当「不存在」：
//   { state:'exists', uuid, info } 查询成功且资源存在、UUID 有效；
//   { state:'absent' }            查询成功且确认资源不存在（返回 null/undefined）；
//   { state:'error', reason }     查询抛错、返回结构异常或 UUID 无效——无法判定，
//                                 调用方必须 fail-closed，禁止据此新建/放行。
// 旧 queryAssetInfo（抛错与不存在同返 null）已删除，无绕过入口。
async function queryAssetInfoStrict(url) {
let info = null;
try {
info = await Editor.Message.request('asset-db', 'query-asset-info', url);
} catch (e) {
const reason = '查询 asset-db 失败：' + url + '，' + (e && e.message ? e.message : e);
warn(reason);
return { state: 'error', reason: reason };
}
if (info === null || info === undefined) { return { state: 'absent' }; }
if (typeof info !== 'object' || Array.isArray(info) || typeof info.uuid !== 'string' || !UUID_RE.test(info.uuid)) {
const reason = '查询 asset-db 返回结构异常或 UUID 无效：' + url + '（返回 ' + JSON.stringify(info) + '），无法判定资源是否存在';
warn(reason);
return { state: 'error', reason: reason };
}
return { state: 'exists', uuid: info.uuid, info: info };
}

// ---- 场景脚本桥（scene.js 在场景进程运行，可调 cc API） ----
async function callScene(method, args) {
return Editor.Message.request('scene', 'execute-scene-script', {
name: PACKAGE_NAME,
method: method,
args: args || [],
});
}

// ---- 布局数据（扩展内置 layout.json，源自 level1-layout-v2-corrected.json 的 88 个运行时实例） ----
let layoutCache = null;
function readLayout() {
if (layoutCache) { return layoutCache; }
const file = path.join(__dirname, 'layout.json');
let text = null;
try {
text = fs.readFileSync(file, 'utf8');
} catch (e) {
error('读布局数据失败：' + file + '（' + (e && e.message ? e.message : e) + '）');
return null;
}
let data = null;
try {
data = JSON.parse(text);
} catch (e) {
error('布局数据不是合法 JSON：' + file + '（' + (e && e.message ? e.message : e) + '）');
return null;
}
if (!data || !data.instances || typeof data.instances.length !== 'number' || data.instances.length === 0) {
error('布局数据结构异常：' + file + '（没有 instances 数组）');
return null;
}
const selfCheck = validateLayout(data);
if (!selfCheck.ok) {
error('布局自检失败，组装停止：' + selfCheck.reason);
return null;
}
layoutCache = data;
return data;
}

// v0.4.1 布局自检：88 实例 / 29 种批准资产白名单 / 六层
// （L0/L1/L2/L3/L4/L6）/ id 不重复 / id 与 asset 为有效非空字符串；
// 任一不符失败即停，不组装。白名单为 layout.json 现有 29 种资产名，
// 新增资产须先修订白名单并重新审核，不得只改 layout.json 绕过。
const LAYOUT_ASSET_WHITELIST = [
'checkpoint-n5', 'cloud-large', 'cloud-medium', 'cloud-small', 'clover',
'crate-v4', 'finish-flag-n3-v2', 'floater-140', 'floater-a-v4',
'flower-daisy', 'flower-yellow', 'grass-tuft-a', 'grass-tuft-b',
'ground-140', 'ground-240', 'ground-360', 'ground-thin-240', 'ground-v4',
'mountain-far', 'mountain-mid', 'mountain-near', 'mushroom-v2',
'rock-a', 'rock-b', 'spring-n2', 'star-n4', 'stone-pillar-n1',
'tree-pine', 'tree-round',
];
function validateLayout(data) {
const inst = (data && data.instances) || [];
if (inst.length !== 88) { return { ok: false, reason: '实例数应为 88，实际 ' + inst.length }; }
const assets = {};
const layers = {};
const ids = {};
for (let i = 0; i < inst.length; i++) {
if (typeof inst[i].id !== 'string' || !inst[i].id) { return { ok: false, reason: '实例 #' + i + ' 的 id 缺失或为空' }; }
if (typeof inst[i].asset !== 'string' || !inst[i].asset) { return { ok: false, reason: '实例 ' + inst[i].id + ' 的 asset 缺失或为空' }; }
if (LAYOUT_ASSET_WHITELIST.indexOf(inst[i].asset) === -1) { return { ok: false, reason: '实例 ' + inst[i].id + ' 的资产 ' + inst[i].asset + ' 不在批准的 29 种资产白名单内' }; }
assets[inst[i].asset] = true;
layers[inst[i].layer] = true;
if (ids[inst[i].id]) { return { ok: false, reason: '实例 id 重复：' + inst[i].id }; }
ids[inst[i].id] = true;
}
if (Object.keys(assets).length !== 29) { return { ok: false, reason: '资产种类应为 29，实际 ' + Object.keys(assets).length }; }
const expectLayers = ['L0', 'L1', 'L2', 'L3', 'L4', 'L6'];
for (let i = 0; i < expectLayers.length; i++) {
if (!layers[expectLayers[i]]) { return { ok: false, reason: '缺少分层 ' + expectLayers[i] }; }
}
if (Object.keys(layers).length !== 6) { return { ok: false, reason: '分层应为六层，实际 ' + Object.keys(layers).join('/') }; }
return { ok: true };
}

// ---- 排除检查：level1/ 目录里一旦出现 FX 预览件或未批准的羊模型即拒绝运行 ----
// 只读目录名，不读文件内容、不删文件。命中即 fail-closed：连试跑也不许跑，
// 须人工把误拷的文件移出 level1/ 目录后再跑。
function preflightExcludedCheck() {
const dir = path.join(Editor.Project.path, 'assets', 'resources', 'level1');
let entries = null;
try {
entries = fs.readdirSync(dir);
} catch (e) {
// 目录不存在时不由本函数报错（缺 GLB 会在后面的步骤里报“找不到 GLB”）。
return true;
}
for (let i = 0; i < entries.length; i++) {
const base = entries[i].replace(/\.glb$/i, '').replace(/\.glb\.meta$/i, '');
for (let j = 0; j < EXCLUDED_GLB_NAMES.length; j++) {
if (base === EXCLUDED_GLB_NAMES[j]) {
error('已拒绝：assets/resources/level1/ 里发现严禁导入的文件：' + entries[i] + '（' + EXCLUDED_GLB_NAMES[j] + ' 是 Blender 预览替身或未批准模型，不得进工程）。请人工把它移出 level1/ 目录后再跑。');
return false;
}
}
}
return true;
}

// ---- 分批标记读写（与试跑标记同一两段式：脚本只写 pending，人工确认才写 passed） ----
function readJsonFile(name) {
const file = path.join(__dirname, name);
if (!fs.existsSync(file)) { return null; }
try {
return JSON.parse(fs.readFileSync(file, 'utf8'));
} catch (e) {
return null;
}
}
function writeJsonFile(name, obj) {
try {
fs.writeFileSync(path.join(__dirname, name), JSON.stringify(obj, null, 2), 'utf8');
return { ok: true };
} catch (e) {
return { ok: false, error: '写 ' + name + ' 失败：' + (e && e.message ? e.message : e) };
}
}
function writeBatchPending(n, report) {
const names = BATCHES[n - 1].names;
const passed = [];
for (let i = 0; i < report.results.length; i++) {
if (report.results[i] && report.results[i].ok && report.results[i].prefabUuid) {
passed.push({ name: report.results[i].name, prefabUuid: report.results[i].prefabUuid });
}
}
return writeJsonFile(batchPendingFile(n), {
passedAt: new Date().toISOString(),
batch: n,
names: names,
prefabUuids: passed,
reportFile: REPORT_FILE,
humanConfirmed: false,
});
}
function writeBatchPassedFromPending(n, pending) {
return writeJsonFile(batchPassedFile(n), {
passedAt: pending.passedAt,
confirmedAt: new Date().toISOString(),
humanConfirmed: true,
batch: n,
names: pending.names || BATCHES[n - 1].names,
prefabUuids: pending.prefabUuids || [],
reportFile: REPORT_FILE,
});
}
// 第 N 批的放行条件：第 0 批 = 试跑人工确认标记；第 N≥1 批 = 上一批的人工确认标记。
// 任一不符都拒绝并说明原因；标记损坏、uuid 对不上时一律提示重跑上一批。
async function batchGate(n) {
if (n === 1) {
const marker = readTrialMarker();
if (!marker || !marker.humanConfirmed) {
error('第 1 批被拒绝：没有人工确认的试跑通过标记。请先跑菜单 ① 试跑全流程，脚本校验通过后按 README-windows.md §2 第 5 步人工检查，再点菜单 ⑧ 确认，然后再跑第 1 批。');
return false;
}
return true;
}
const prev = readJsonFile(batchPassedFile(n - 1));
if (!prev || !prev.humanConfirmed) {
error('第 ' + n + ' 批被拒绝：没有第 ' + (n - 1) + ' 批的人工确认标记。请先跑第 ' + (n - 1) + ' 批并点菜单 ⑧ 人工确认，再跑第 ' + n + ' 批。');
return false;
}
return true;
}
// 批量开始前重验上一批的 Prefab（与 v0.3.0 批量前重验试跑 Prefab 同一做法）：
// asset-db 里必须存在、uuid 与标记一致；任一不符都拒绝并提示重跑上一批。
async function recheckBatchPrefabs(n, marker) {
const list = (marker && marker.prefabUuids) || [];
if (list.length === 0) {
error('批量被拒绝：第 ' + n + ' 批标记内没有记录 Prefab uuid（标记损坏或为旧版）。请重跑第 ' + n + ' 批。');
return false;
}
for (let i = 0; i < list.length; i++) {
const item = list[i];
// v0.4.1 B3+B6 统一入口：上一批必须具备人工确认标记（expectMarker=true），
// 经 consistencyGate 做三处核对（含上一批 Prefab 六项文件复核）；
// gate 返回 action:'create' 说明上一批文件已消失，同样拒绝下一批。
const glbQ = await queryAssetInfoStrict(glbUrl(item.name));
if (glbQ.state !== 'exists') {
error('批量被拒绝：' + (glbQ.state === 'error' ? '查询第 ' + n + ' 批 Prefab ' + item.name + ' 对应 GLB 失败或无法判定（' + glbQ.reason + '）' : '查不到第 ' + n + ' 批 Prefab ' + item.name + ' 对应 GLB 的 uuid') + '，无法复核。请重跑第 ' + n + ' 批。');
return false;
}
const gate = await consistencyGate(item.name, item.prefabUuid, glbQ.uuid, true);
if (!gate.ok || gate.action === 'create') {
error('批量被拒绝：第 ' + n + ' 批的 Prefab ' + item.name + ' 三处核对未通过（见 E21 日志）。请按回退步骤处理后重跑第 ' + n + ' 批。');
return false;
}
}
return true;
}

// ---- 预览组装：按 layout.json 把已建 Prefab 的实例摆进预览场景 ----
// 规则：① 只在名为 level1-assembly-preview 的专用预览场景里组装，游戏场景
// 拒绝；② 缺 Prefab 的实例留空并记入报告，不冒充已摆好；③ 组装成功 =
// 全部 88 个实例到位，缺一个都只算“部分组装”；④ 组装根节点是单一根，
// 拆除时整个删掉并核对无残留。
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
return { ok: false, error: '当前场景是“' + (scene.sceneName || '未命名') + '”，不是专用预览场景 level1-assembly-preview。组装只在预览场景里进行，游戏场景一律拒绝；请新建/打开预览场景后再跑（见 README-windows.md §5）。' };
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
const q = await queryAssetInfoStrict(prefabUrl(distinct[i]));
if (q.state === 'error') {
return { ok: false, error: '组装停止：查询 Prefab ' + distinct[i] + ' 失败或无法判定（' + q.reason + '）；asset-db 状态未知时不做部分组装，请确认编辑器 asset-db 正常后重跑组装。' };
}
if (q.state === 'exists') { prefabUuids[distinct[i]] = q.uuid; }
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
// v0.4.1：呈现偏移（弹簧 visualOffsetY=20，源自布局 v2 visual_offset_logic_y）；
// 只抬呈现 y，逻辑坐标 inst.y 不动，不影响碰撞/触发。
y: inst.y + (inst.visualOffsetY || 0),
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
log('==== 预览组装全部完成：88 个实例全部到位（分层计数见报告）====');
} else {
warn('==== 预览组装部分完成：已摆 ' + placed.placed + ' / 应摆 ' + placements.length + '（共 88 个实例；缺 Prefab 资产：' + (missing.join('、') || '无') + '）====');
warn('部分组装不是失败：已摆的实例可先目视核对；缺的实例待对应批次建好 Prefab 后重跑菜单 ⑥（已摆实例会先拆除重摆，不会重复）。');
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
// v0.4.1 格式门修复：子资产 uuid 带 @<子id> 后缀，须用 SUB_UUID_RE 校验，
// 裸 UUID_RE 会把真实 .meta 误判为结构不符（v0.1.3 已实机证明）。
const SUB_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}@[0-9a-f]+$/i;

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
if (!entry || typeof entry !== 'object' || typeof entry.uuid !== 'string' || !SUB_UUID_RE.test(entry.uuid)) {
return { ok: false, indeterminate: true, reason: '无法判定：GLB .meta 的 subMetas[' + keys[i] + '] 没有合法字符串 uuid（结构与假设不符）' };
}
const norm = keys[i].charAt(0) === '@' ? keys[i].slice(1) : keys[i];
subKeys[norm] = keys[i];
}
return { ok: true, subMetas: meta.subMetas, subKeys: subKeys, subCount: keys.length };
}

// v0.4.1：从已校验的 subMetas 中唯一确定 gltf-scene Prefab 子资源。
// 六项识别全部满足才放行；不存在/字段缺失/条件不符/歧义一律失败关闭，
// 绝不回退 GLB 主 uuid（v0.1.3 参照实现，已实机证明路径）。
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

// ---- v0.4.1 B6/E21：三处状态对照判定（asset-db / 磁盘文件 / 标记 uuid） ----
// 按线 D §3.4 七组合处理；E21 契约格式：
// [PrefabAuto] 部分 Prefab 不一致，已停止：<名>（asset-db：<有/无>，
// 磁盘文件：<有/无/损坏>，标记 uuid：<一致/不一致/无标记>）。处理：<建议>。
// .meta 结构不符属 E6 格式门（F1），不在本判定内输出 E21。
function e21(name, assetDb, disk, marker, advice) {
error('部分 Prefab 不一致，已停止：' + name + '（asset-db：' + assetDb + '，磁盘文件：' + disk + '，标记 uuid：' + marker + '）。处理：' + advice + '。');
}
function diskPrefabState(name) {
// 磁盘 Prefab 状态：文件存在性 + .prefab.meta UUID 三态
// （valid 有效 / missing .meta 缺失 / unreadable 损坏或 UUID 无效）
// + 路径/大小/SHA-256 证据。UUID 缺失或无法读取绝不按一致处理。
const file = prefabDiskPath(name);
if (!fs.existsSync(file)) { return { exists: false, uuid: null, uuidState: 'missing', size: 0, sha256: null, path: file }; }
let size = 0;
let sha256 = null;
try {
const buf = fs.readFileSync(file);
size = buf.length;
try { sha256 = crypto.createHash('sha256').update(buf).digest('hex'); } catch (e) { sha256 = null; }
} catch (e) {
try { size = fs.statSync(file).size; } catch (e2) { /* 大小取不到不致命 */ }
}
let uuid = null;
let uuidState = 'missing';
if (fs.existsSync(file + '.meta')) {
try {
const meta = JSON.parse(fs.readFileSync(file + '.meta', 'utf8'));
if (meta && typeof meta.uuid === 'string' && UUID_RE.test(meta.uuid)) { uuid = meta.uuid; uuidState = 'valid'; }
else { uuidState = 'unreadable'; }
} catch (e) { uuidState = 'unreadable'; }
}
return { exists: true, uuid: uuid, uuidState: uuidState, size: size, sha256: sha256, path: file };
}
function diskEvidence(disk) {
return '路径 ' + disk.path + '，大小 ' + disk.size + ' 字节，SHA-256 ' + (disk.sha256 || '无法计算') + '，磁盘 .prefab.meta UUID 状态 ' + disk.uuidState + (disk.uuid ? '（' + disk.uuid + '）' : '');
}
// 刷新 asset-db：明确返回成功/失败。刷新失败时调用方必须停止并保留
// 现有文件，不得把刷新后的未知状态当成刷新成功继续判定。
async function refreshAsset(url) {
try {
const r = await Editor.Message.request('asset-db', 'refresh-asset', url);
if (r === false) {
const reason = '刷新 asset-db 失败：' + url + '，refresh-asset 明确返回 false';
warn(reason);
return { ok: false, reason: reason };
}
return { ok: true };
} catch (e) {
const reason = '刷新 asset-db 失败：' + url + '，' + (e && e.message ? e.message : e);
warn(reason);
return { ok: false, reason: reason };
}
}
// markerUuid 为 null 表示无标记（组合 7 仅在 expectMarker 时判定：
// 上一批/试跑必须有人工确认标记；当前批次尚无标记属正常，不判定）。
// 所有 Prefab 入口（已存在跳过 / 新建前核对 / 批量前上一批复核 /
// 人工确认前核对）统一经本函数做三处状态核对，无绕过分支。
// 返回 action:'create' 仅当 asset-db 与磁盘两处皆无 Prefab
// （组合 5，或组合 3 刷新后 asset-db 记录消失且磁盘仍无文件）；
// asset-db 仍有 UUID 而磁盘无文件时 fail-closed，绝不返回 create，
// 防止在 asset-db 仍有旧资源记录时 scene:create-prefab 同名重建。
// 磁盘有文件时任何不一致都 fail-closed，禁止自动删除、覆盖或重建。
async function consistencyGate(name, markerUuid, glbUuid, expectMarker) {
const q0 = await queryAssetInfoStrict(prefabUrl(name));
if (q0.state === 'error') {
error('部分 Prefab 不一致，已停止：' + name + '（asset-db 查询失败或无法判定，磁盘文件状态未据此放行）。处理：' + q0.reason + '；fail-closed：停止该件、保留磁盘 Prefab 与 .meta（路径 ' + prefabDiskPath(name) + '），禁止按组合 5 新建、禁止自动删除、覆盖或重建；请确认编辑器 asset-db 正常后重跑。');
return { ok: false, combo: 'query-error', reason: q0.reason };
}
const assetUuid = q0.state === 'exists' ? q0.uuid : null;
const disk = diskPrefabState(name);
const markerState = !markerUuid ? '无标记' : (markerUuid === assetUuid ? '一致' : '不一致');
// 组合 6：asset-db 有记录，但磁盘 UUID 与 asset-db 不一致，
// 或磁盘 .prefab.meta 缺失/损坏/UUID 无法读取（不得按组合 1 放行）
if (assetUuid && disk.exists && (disk.uuidState !== 'valid' || disk.uuid !== assetUuid)) {
log(name + '：不一致组合 6 刷新前三处状态：asset-db uuid=' + assetUuid + '，磁盘文件 uuid=' + (disk.uuid || '无法读取') + '，标记 uuid=' + (markerUuid || '无标记') + '；' + diskEvidence(disk) + '。执行 asset-db 刷新后复核……');
const rf6 = await refreshAsset(prefabUrl(name));
if (!rf6.ok) {
e21(name, '有', '有', markerState,
'组合 6 刷新 asset-db 失败（' + rf6.reason + '），刷新后状态未知；fail-closed：停止该件、保留 Prefab 与 .meta（' + diskEvidence(disk) + '），禁止自动删除、覆盖或重建，交人工排查');
return { ok: false, combo: 6, reason: rf6.reason };
}
const q2 = await queryAssetInfoStrict(prefabUrl(name));
if (q2.state === 'error') {
e21(name, '有', '有', markerState,
'组合 6 刷新后查询 asset-db 失败或无法判定（' + q2.reason + '）；fail-closed：停止该件、保留 Prefab 与 .meta（' + diskEvidence(disk) + '），禁止自动删除、覆盖或重建，交人工排查');
return { ok: false, combo: 6, reason: q2.reason };
}
const assetUuid2 = q2.state === 'exists' ? q2.uuid : null;
const disk2 = diskPrefabState(name);
log(name + '：刷新后三处状态：asset-db uuid=' + (assetUuid2 || '查不到') + '，磁盘文件 uuid=' + (disk2.uuid || '无法读取') + '，标记 uuid=' + (markerUuid || '无标记') + '；' + diskEvidence(disk2) + '。');
if (!assetUuid2 || disk2.uuidState !== 'valid' || disk2.uuid !== assetUuid2) {
e21(name, assetUuid2 ? '有' : '无', '有', markerUuid ? (markerUuid === assetUuid2 ? '一致' : '不一致') : '无标记',
'磁盘文件 uuid 与 asset-db/标记 uuid 不一致或磁盘 .prefab.meta 缺失/损坏/UUID 无法读取，Prefab 疑被重新生成替换或元数据损坏；已记录刷新前后三处状态与证据（' + diskEvidence(disk2) + '），停下保留 Prefab 与 .meta 人工排查，禁止自动删除、覆盖或重建；不得手动改标记 uuid');
return { ok: false, combo: 6 };
}
// 恢复一致：重跑六项校验并核对标记，全过才继续
const check6 = verifyPrefabFileSafe(name, glbUuid);
if (!check6.ok || (expectMarker && markerUuid !== assetUuid2)) {
e21(name, '有', check6.ok ? '有' : '损坏', markerUuid ? (markerUuid === assetUuid2 ? '一致' : '不一致') : '无标记',
'刷新后 uuid 恢复一致，但六项校验或标记核对未通过（' + (check6.ok ? '标记不一致' : check6.reason) + '）；停下保留现有 Prefab，按组合 2/7 处理，禁止自动删除或覆盖');
return { ok: false, combo: 6 };
}
log(name + '：组合 6 刷新后恢复一致，六项校验与标记核对通过，继续。');
return { ok: true, combo: 6, prefabUuid: assetUuid2 };
}
// 组合 4：asset-db 无、磁盘存在。刷新后恢复可见不得直接放行：
// 必须重跑六项校验且 asset-db UUID 与磁盘 .prefab.meta UUID 一致。
if (!assetUuid && disk.exists) {
log(name + '：不一致组合 4 刷新前状态：asset-db 查不到，磁盘 .prefab.meta UUID=' + (disk.uuid || '无法读取') + '；' + diskEvidence(disk) + '。执行 asset-db 刷新后复核……');
const rf4 = await refreshAsset(prefabUrl(name));
if (!rf4.ok) {
e21(name, '无', '有', markerState,
'组合 4 刷新 asset-db 失败（' + rf4.reason + '），刷新后状态未知；fail-closed：停止该件、保留磁盘文件与 .meta（' + diskEvidence(disk) + '）、记录证据，禁止自动重新创建、删除或覆盖，交人工排查');
return { ok: false, combo: 4, reason: rf4.reason };
}
const q4 = await queryAssetInfoStrict(prefabUrl(name));
if (q4.state === 'error') {
e21(name, '无', '有', markerState,
'组合 4 刷新后查询 asset-db 失败或无法判定（' + q4.reason + '）；fail-closed：停止该件、保留磁盘文件与 .meta（' + diskEvidence(disk) + '）、记录证据，禁止自动重新创建、删除或覆盖，交人工排查');
return { ok: false, combo: 4, reason: q4.reason };
}
const assetUuid4 = q4.state === 'exists' ? q4.uuid : null;
const disk4 = diskPrefabState(name);
log(name + '：刷新后状态：asset-db uuid=' + (assetUuid4 || '查不到') + '，磁盘 .prefab.meta UUID=' + (disk4.uuid || '无法读取') + '；' + diskEvidence(disk4) + '。');
if (!assetUuid4) {
e21(name, '无', '有', markerState,
'刷新后 asset-db 仍查不到该 Prefab；请关闭重开工程后再查，仍查不到时必须 fail-closed：停止该件、保留磁盘文件与 .meta（' + diskEvidence(disk4) + '）、记录证据，禁止自动重新创建；人工排查：确认文件确在 assets/resources/level1/、Assets 面板是否可见、.meta 是否存在且 uuid 与文件一致、工程路径是否为登记路径；查清前不得删除或重建该 Prefab');
return { ok: false, combo: 4 };
}
const check4 = verifyPrefabFileSafe(name, glbUuid);
if (disk4.uuidState !== 'valid' || disk4.uuid !== assetUuid4 || !check4.ok) {
e21(name, '有', check4.ok ? '有' : '损坏', markerUuid ? (markerUuid === assetUuid4 ? '一致' : '不一致') : '无标记',
'刷新后 asset-db 恢复可见，但复核未通过（磁盘 .prefab.meta UUID 状态 ' + disk4.uuidState + '，asset-db UUID 与磁盘 UUID ' + (disk4.uuid === assetUuid4 ? '一致' : '不一致') + '，六项校验' + (check4.ok ? '通过' : '失败：' + check4.reason) + '）；fail-closed：停止该件、保留文件与 .meta（' + diskEvidence(disk4) + '）、记录证据，禁止自动删除、覆盖或重建，交人工排查');
return { ok: false, combo: 4 };
}
if (expectMarker && markerUuid !== assetUuid4) {
e21(name, '有', '有', markerUuid ? '不一致' : '无标记',
'刷新后状态一致且六项校验通过，但标记 uuid 不一致或无标记；重跑试跑 ①+人工检查+点菜单 ⑧ 确认重写标记，再跑批量。不得手动改标记');
return { ok: false, combo: 4 };
}
log(name + '：组合 4 刷新后 asset-db 恢复可见，UUID 一致且六项校验通过，继续。');
return { ok: true, combo: 4, prefabUuid: assetUuid4 };
}
// 组合 3：asset-db 有、磁盘不存在。刷新后重新查询 asset-db 并重读
// 磁盘状态，分三支：①asset-db 仍有 UUID、磁盘仍无文件 → fail-closed
// 停下（asset-db 仍有旧资源记录时禁止 scene:create-prefab 同名重建，
// 不得返回 action:'create'）；②asset-db 记录消失、磁盘也无文件 →
// 按组合 5 允许新建；③磁盘文件出现 → 核对 UUID 一致 + 重跑六项
// 校验，任一无法判定或不一致停下，不直接放行。
if (assetUuid && !disk.exists) {
log(name + '：不一致组合 3 刷新前状态：asset-db uuid=' + assetUuid + '，磁盘文件不存在（路径 ' + disk.path + '）。执行 asset-db 刷新后复核……');
const rf3 = await refreshAsset(prefabUrl(name));
if (!rf3.ok) {
e21(name, '有', '无', markerState,
'组合 3 刷新 asset-db 失败（' + rf3.reason + '），刷新后状态未知；fail-closed：停止该件、记录证据（磁盘路径 ' + disk.path + '），禁止返回新建、禁止创建、删除或覆盖任何文件，交人工排查');
return { ok: false, combo: 3, reason: rf3.reason };
}
const q3 = await queryAssetInfoStrict(prefabUrl(name));
if (q3.state === 'error') {
e21(name, '有', '无', markerState,
'组合 3 刷新后查询 asset-db 失败或无法判定（' + q3.reason + '）；fail-closed：停止该件、记录证据（磁盘路径 ' + disk.path + '），禁止按组合 5 新建、禁止创建、删除或覆盖任何文件；请确认编辑器 asset-db 正常后重跑');
return { ok: false, combo: 3, reason: q3.reason };
}
const assetUuid3 = q3.state === 'exists' ? q3.uuid : null;
const disk3 = diskPrefabState(name);
log(name + '：刷新后状态：asset-db uuid=' + (assetUuid3 || '查不到') + '，磁盘文件' + (disk3.exists ? '存在' : '不存在') + '（路径 ' + disk3.path + '）。');
if (!disk3.exists && assetUuid3) {
e21(name, '有', '无', markerUuid ? (markerUuid === assetUuid3 ? '一致' : '不一致') : '无标记',
'刷新后 asset-db 仍保留该 Prefab 的 UUID（' + assetUuid3 + '）但磁盘文件不存在（路径 ' + disk3.path + '）；fail-closed：停止该件、记录证据，禁止在 asset-db 仍有旧资源记录时重新创建同名 Prefab，禁止自动删除或覆盖任何文件；请在 Creator 内人工排查该资源记录（Assets 面板是否可见、是否已被外部删除），查清并使 asset-db 记录消失或磁盘文件恢复后再重跑');
return { ok: false, combo: 3 };
}
if (!disk3.exists && !assetUuid3) {
log(name + '：组合 3 刷新后 asset-db 记录已消失且磁盘无文件，按组合 5 未生成处理，允许新建。');
return { ok: true, combo: 5, action: 'create' };
}
const check3 = verifyPrefabFileSafe(name, glbUuid);
if (!assetUuid3 || disk3.uuidState !== 'valid' || disk3.uuid !== assetUuid3 || !check3.ok) {
e21(name, assetUuid3 ? '有' : '无', check3.ok ? '有' : '损坏', markerUuid ? (markerUuid === assetUuid3 ? '一致' : '不一致') : '无标记',
'刷新后磁盘文件出现，但复核未通过（asset-db UUID=' + (assetUuid3 || '查不到') + '，磁盘 .prefab.meta UUID 状态 ' + disk3.uuidState + '，UUID ' + (disk3.uuid === assetUuid3 ? '一致' : '不一致') + '，六项校验' + (check3.ok ? '通过' : '失败：' + check3.reason) + '）；停止该件、保留文件与 .meta（' + diskEvidence(disk3) + '）、记录证据，禁止自动删除、覆盖或重建，交人工排查');
return { ok: false, combo: 3 };
}
if (expectMarker && markerUuid !== assetUuid3) {
e21(name, '有', '有', markerUuid ? '不一致' : '无标记',
'刷新后状态一致且六项校验通过，但标记 uuid 不一致或无标记；重跑试跑 ①+人工检查+点菜单 ⑧ 确认重写标记，再跑批量。不得手动改标记');
return { ok: false, combo: 3 };
}
log(name + '：组合 3 刷新后磁盘文件出现，UUID 一致且六项校验通过，继续。');
return { ok: true, combo: 3, prefabUuid: assetUuid3 };
}
// 组合 5：asset-db 查询成功且确认不存在（state:'absent'，查询失败已在
// 入口 fail-closed 返回，绝不到达此处）且磁盘无文件，未生成
if (!assetUuid && !disk.exists) { return { ok: true, combo: 5, action: 'create' }; }
// 以下 asset-db 与磁盘均有且 UUID 一致（组合 6 已拦截不一致/无法读取）
// 组合 2：磁盘存在但校验失败
const check = verifyPrefabFileSafe(name, glbUuid);
if (!check.ok) {
e21(name, '有', '损坏', markerState,
'人工删除该 .prefab（回退步骤 L1）后重跑。扩展不自动删（校验失败：' + check.reason + '）');
return { ok: false, combo: 2 };
}
// 组合 7：校验通过但标记不一致/无标记（仅要求标记时）
if (expectMarker && markerState !== '一致') {
e21(name, '有', '有', markerState,
'标记过期或丢失；重跑试跑 ①+人工检查+点菜单 ⑧ 确认重写标记，再跑批量。不得手动改标记');
return { ok: false, combo: 7 };
}
// 组合 1：一致
return { ok: true, combo: 1, prefabUuid: assetUuid };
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
// ⑦（v0.4.1 补充）磁盘 .prefab.meta 存在、可读、含有效 UUID 字符串；
// 缺失/损坏/UUID 无效一律校验失败（fail-closed），不得按一致放行。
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
const prefabMeta = diskPrefabState(name);
if (prefabMeta.uuidState !== 'valid') {
return { ok: false, reason: '磁盘 .prefab.meta ' + (prefabMeta.uuidState === 'missing' ? '缺失' : '损坏或 UUID 无效') + '：' + file + '.meta（保留文件与 .meta，人工排查；扩展不自动删除、覆盖或重建）' };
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
const glbQ = await queryAssetInfoStrict(targetGlbUrl);
if (glbQ.state !== 'exists') {
result.error = glbQ.state === 'error'
? '查询 GLB 失败或无法判定：' + targetGlbUrl + '（' + glbQ.reason + '）；fail-closed 停止，不新建 Prefab。'
: '找不到 GLB：' + targetGlbUrl + '（请先确认 8 个 GLB 已导入到 assets/resources/level1/）';
error(result.error);
return result;
}
const glbUuid = glbQ.uuid;
result.steps.glbUuid = glbUuid;
log(name + '：GLB uuid=' + glbUuid);

// 2) 统一入口：无论 asset-db 是否已查到 Prefab，先经 consistencyGate
// 做三处状态核对（当前批次尚无人工确认标记属正常，expectMarker=false）。
// 只有 gate 返回 action:'create'（asset-db 与磁盘两处皆无）才进入新建；
// gate 放行且已有 Prefab 时跳过创建；不一致一律停下保留文件。
const gate0 = await consistencyGate(name, null, glbUuid, false);
if (!gate0.ok) {
result.error = '三处状态不一致，已停止（见 E21 日志）；保留现有文件，禁止自动删除、覆盖或重新创建。';
return result;
}
if (gate0.action !== 'create') {
const check = verifyPrefabFileSafe(name, glbUuid);
if (!check.ok) {
result.error = 'Prefab 已存在但文件校验失败：' + check.reason + '（请按 README-windows.md 回退步骤删除后重跑）';
error(result.error);
return result;
}
result.ok = true;
result.skipped = true;
result.prefabUuid = gate0.prefabUuid;
result.steps.verify = check;
log(name + '：Prefab 已存在且三处核对与校验通过（' + gate0.prefabUuid + '），跳过创建。');
if (check.note) { warn(name + '：' + check.note); }
return result;
}

// 2.5) v0.4.1：从 .meta 唯一确定 Prefab 子资源 uuid（六项识别，
// 失败关闭，不回退 GLB 主 uuid；.meta 结构不符只记 E6 格式门，不记 E21）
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

// 3) 场景里必须有个打开的场景；把模型根节点临时放进场景
let nodeUuid = null;
let via = '';
try {
const created = await callScene('createModelNode', [sub.prefabSubUuid, name]);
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

// 5) 轮询 asset-db，等编辑器生成 Prefab（最多 15 秒）；一次不成则刷新再查一次。
// 查询失败/无法判定与刷新失败均 fail-closed 停止（Prefab 可能已生成但状态
// 未知，保留磁盘文件人工核对，绝不把查询失败当「未生成」继续处理）。
let prefabUuidNew = null;
let queryFailReason = null;
const deadline = Date.now() + CREATE_PREFAB_TIMEOUT_MS;
while (Date.now() < deadline) {
await sleep(CREATE_PREFAB_POLL_MS);
const pq = await queryAssetInfoStrict(targetPrefabUrl);
if (pq.state === 'exists') { prefabUuidNew = pq.uuid; break; }
if (pq.state === 'error') { queryFailReason = pq.reason; break; }
}
if (!prefabUuidNew && !queryFailReason) {
const rfPoll = await refreshAsset(targetPrefabUrl);
if (!rfPoll.ok) {
queryFailReason = rfPoll.reason;
} else {
await sleep(1000);
const pq2 = await queryAssetInfoStrict(targetPrefabUrl);
if (pq2.state === 'exists') { prefabUuidNew = pq2.uuid; }
else if (pq2.state === 'error') { queryFailReason = pq2.reason; }
}
}
if (queryFailReason) {
result.error = '创建后查询/刷新 asset-db 失败或无法判定：' + targetPrefabUrl + '（' + queryFailReason + '）；Prefab 可能已生成但状态未知，fail-closed 停止，保留磁盘文件与 .meta 人工核对，禁止删除、覆盖或重建。';
error(result.error);
await cleanupSceneNode(name, nodeUuid);
return result;
}
if (!prefabUuidNew) {
result.error = '超时：编辑器未生成 ' + targetPrefabUrl + '（scene:create-prefab 在 3.8.x 上不可靠，见 README-windows.md 回退步骤）';
error(result.error);
await cleanupSceneNode(name, nodeUuid);
return result;
}
result.prefabUuid = prefabUuidNew;
result.steps.prefabUuid = prefabUuidNew;
log(name + '：Prefab 已生成，uuid=' + prefabUuidNew);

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
// v0.4.1 菜单（14 项）：① 试跑全流程 ②③④⑤ 分批 Prefab ⑥ 组装预览 ⑦ 拆除回退
// ⑧ 人工确认当前待确认批次 ⑨ 清除全部标记 ⑩ 清除试跑标记 ⑪⑫⑬⑭ 清除第 1–4 批标记。
// 全部经 withLock 加运行锁、全部先过 projectGuard 安全门；①–⑧ 另过
// preflightExcludedCheck 排除检查，⑨–⑭ 为两段式确认清除（见 resetScope）。

// ① 试跑全流程：ground-v4 建 Prefab → 摆 6 个实例 → 核对数量与位置 →
// 拆除回退演练 → 写试跑报告；全流程通过才写待确认记录（trial-pending.json），
// 人工检查后点菜单 ⑧ 才写试跑标记（trial-passed.json）。
async function trialRun() { await withLock('trialRun', trialRunImpl); }
async function trialRunImpl() {
if (!projectGuard()) { return; }
if (!preflightExcludedCheck()) { return; }
log('==== 试跑全流程开始：只做 ' + TRIAL_NAME + ' 一个资产 ====');
let scene = null;
try {
scene = await callScene('ping', []);
} catch (e) {
error('场景脚本无响应：' + (e && e.message ? e.message : e));
error('可能原因：① 没有打开的场景；② scene.js 未注册成功（检查 package.json 的 contributions.scene）；③ 编辑器版本差异。处理见 README-windows.md。');
return;
}
if (!scene || !scene.hasScene) {
error('没有打开的场景。请先在编辑器里打开专用预览场景 level1-assembly-preview，再点试跑（试跑要摆 6 个实例做全流程演练；没有预览场景时先按 README-windows.md §5 新建）。');
return;
}
if (scene.sceneName !== PREVIEW_SCENE_NAME) {
error('当前场景是“' + (scene.sceneName || '未命名') + '”，不是专用预览场景 level1-assembly-preview。试跑全流程只在预览场景里摆实例，游戏场景一律拒绝；请打开预览场景后再跑。');
return;
}
const report = await runList([TRIAL_NAME], 'trial');
const first = report.results[0];
if (!first || !first.ok) {
error('==== 试跑失败（Prefab 未建成）：' + (first && first.error ? first.error : '未知错误') + ' ====');
error('不要跑批量。按 README-windows.md 的“回退”一节处理（删已生成的坏 Prefab、改手动创建）。');
return;
}
log('试跑 Prefab 已建成，开始摆放 6 个实例并演练回退……');
const asm = await assemblePreview();
if (!asm || typeof asm.placed !== 'number') {
error('==== 试跑失败（组装步骤异常）：' + (asm && asm.error ? asm.error : '未知错误') + ' ====');
return;
}
// 试跑只摆 ground-v4 的 6 个实例：应摆 6 个、缺 Prefab 资产只应有其余 28 个资产
// （其余资产的 Prefab 还没建，留空是预期行为，不是失败）。
if (asm.placed !== 6) {
error('==== 试跑失败：ground-v4 实例应摆 6 个，实际摆了 ' + asm.placed + ' 个 ====');
error('请按 README-windows.md §2 处理：检查 Console 与 last-run.json，拆除预览组装后重跑试跑。');
try { await callScene('removeAssembly', []); } catch (e) { /* 拆除失败不致命，人工检查 */ }
return;
}
log('试跑组装核对通过：ground-v4 6 个实例已摆好（分层 L2_Terrain，位置见 layout.json）。请在预览场景里目视核对 6 个地面块的位置与尺寸。');
log('开始回退演练：拆除预览组装……');
let removed = null;
try {
removed = await callScene('removeAssembly', []);
} catch (e) {
error('==== 试跑失败：回退演练调用失败：' + (e && e.message ? e.message : e) + ' ====');
return;
}
if (!removed || !removed.ok) {
error('==== 试跑失败：回退演练未确认拆除：' + (removed && removed.error ? removed.error : '未知') + ' ====');
error('请在 Hierarchy 面板人工检查名为 ' + ASSEMBLY_ROOT_NAME + ' 的节点是否残留，手动删除后再重跑试跑。');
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
log('脚本校验通过 ≠ 人工确认通过：请按 README-windows.md §2 第 5 步强制人工检查（在 Creator 内打开 Prefab、确认模型正常显示、确认引用网格正确、截图留证），确认通过后再点菜单“⑧ 人工确认当前待确认批次”，然后才能点“② 批量第 1 批”。');
}

// ②③④⑤ 分批 Prefab：每批先过门控（上一批人工确认标记）+ 重验上一批 Prefab，
// 再跑本批；本批全部脚本校验通过只写 batch<N>-pending.json，人工确认（菜单 ⑧）
// 后才写 batch<N>-passed.json。
async function batchNRun(n) {
if (!projectGuard()) { return; }
if (!preflightExcludedCheck()) { return; }
log('==== 第 ' + n + ' 批开始 ====');
if (!(await batchGate(n))) { return; }
if (n > 1) {
const prevMarker = readJsonFile(batchPassedFile(n - 1));
if (!(await recheckBatchPrefabs(n - 1, prevMarker))) { return; }
log('批量前复核通过：第 ' + (n - 1) + ' 批 Prefab 存在，uuid 与标记一致。');
} else {
const marker = readTrialMarker();
if (!marker || !marker.prefabUuid) {
error('第 1 批被拒绝：试跑标记内没有记录 Prefab uuid（标记损坏或为旧版）。请重跑试跑 ①。');
return;
}
const trialGlbQ = await queryAssetInfoStrict(glbUrl(TRIAL_NAME));
if (trialGlbQ.state !== 'exists') {
error('第 1 批被拒绝：' + (trialGlbQ.state === 'error' ? '查询试跑 GLB 失败或无法判定（' + trialGlbQ.reason + '）' : '查不到试跑 GLB 的 uuid') + '，无法复核。请重跑试跑 ①。');
return;
}
// 统一入口：试跑标记为人工确认标记（expectMarker=true），三处核对含六项复核
const trialGate = await consistencyGate(TRIAL_NAME, marker.prefabUuid, trialGlbQ.uuid, true);
if (!trialGate.ok || trialGate.action === 'create') {
error('第 1 批被拒绝：试跑 Prefab 三处核对未通过（见 E21 日志）。请重跑试跑 ①。');
return;
}
log('批量前复核通过：试跑 Prefab ' + TRIAL_NAME + ' 存在，uuid 与标记一致，文件校验通过。');
}
const names = BATCHES[n - 1].names;
const report = await runList(names, 'batch' + n);
const failed = report.results.filter(function (r) { return !r.ok; });
const done = report.results.filter(function (r) { return r.ok; });
if (failed.length > 0) {
error('==== 第 ' + n + ' 批在 ' + failed[0].name + ' 处停下：' + failed[0].error + ' ====');
error('已完成的 ' + done.length + ' 个不受影响；修好问题后重新点第 ' + n + ' 批，已存在且校验通过的会跳过。');
return;
}
const wrote = writeBatchPending(n, report);
if (!wrote.ok) {
error('第 ' + n + ' 批脚本校验本身全部通过，但' + wrote.error + '——下一批将被拒绝。请检查扩展目录是否可写，修好后重新点第 ' + n + ' 批（已存在且校验通过的会跳过）。');
return;
}
log('==== 第 ' + n + ' 批脚本校验全部通过：' + names.length + ' 个 Prefab 已生成并逐个校验 ====');
log('待确认记录已写入 ' + batchPendingFile(n) + '（这不是下一批的凭证）。');
log('请逐个双击本批新 Prefab 人工复核（同试跑第 5 步的检查项，含确认引用网格正确，截图留证），然后点菜单“⑧ 人工确认当前待确认批次”。');
}
async function batch1Run() { await withLock('batch1Run', function () { return batchNRun(1); }); }
async function batch2Run() { await withLock('batch2Run', function () { return batchNRun(2); }); }
async function batch3Run() { await withLock('batch3Run', function () { return batchNRun(3); }); }
async function batch4Run() { await withLock('batch4Run', function () { return batchNRun(4); }); }

// ⑥ 组装预览场景：按 layout.json 摆全部已建 Prefab 的实例（见 assemblePreview）。
// 要求全部 4 批人工确认通过才算“完整组装”；缺批时只做部分组装并明确报告。
async function assembleRun() { await withLock('assembleRun', assembleRunImpl); }
async function assembleRunImpl() {
if (!projectGuard()) { return; }
if (!preflightExcludedCheck()) { return; }
const missingBatches = [];
for (let n = 1; n <= 4; n++) {
const m = readJsonFile(batchPassedFile(n));
if (!m || !m.humanConfirmed) { missingBatches.push(n); }
}
if (missingBatches.length > 0) {
warn('注意：第 ' + missingBatches.join('、') + ' 批尚未人工确认通过；组装将只摆已建 Prefab 的实例，缺的留空并记入报告（部分组装）。要完整组装请先跑完对应批次并点菜单 ⑧ 确认。');
}
log('==== 预览组装开始（专用预览场景 level1-assembly-preview）====');
const assembleStartedAt = new Date().toISOString();
const result = await assemblePreview();
if (!result || typeof result.placed !== 'number') {
error('==== 预览组装失败：' + (result && result.error ? result.error : '未知错误') + ' ====');
return;
}
try {
// v0.4.1 B5：组装结果并入 last-run.json（tag=assemble），整文件覆盖，
// 作为最近一次操作记录；字段结构与 runList 一致，不再写 assemble-last-run.json。
const wrote = writeJsonFile(REPORT_FILE, {
tag: 'assemble',
startedAt: assembleStartedAt,
finishedAt: new Date().toISOString(),
results: [{
name: 'assemble-preview',
ok: !!result.ok,
skipped: false,
placed: result.placed,
expected: result.expected,
total: result.total,
missingPrefabs: result.missingPrefabs,
layerCounts: result.layerCounts,
error: result.ok ? null : '部分组装：已摆 ' + result.placed + ' / ' + result.expected + '，缺 Prefab：' + (result.missingPrefabs.join('、') || '无'),
}],
});
if (wrote.ok) { log('组装报告已写入 ' + REPORT_FILE + '（tag=assemble）。'); }
else { warn(wrote.error); }
} catch (e) {
warn('写组装报告失败：' + (e && e.message ? e.message : e));
}
if (result.ok) {
log('==== 预览组装完整通过：88 个实例全部到位 ====');
log('请按 README-windows.md §5 在预览场景里逐层目视核对（位置、尺寸、遮挡），截图留证。');
} else {
warn('==== 预览组装部分完成（不是失败）：已摆 ' + result.placed + ' / ' + result.expected + '，共 88 个实例；缺 Prefab：' + (result.missingPrefabs.join('、') || '无') + ' ====');
}
}

// ⑦ 拆除预览组装（回退）：删组装根节点并核对无残留；不删任何 Prefab / GLB。
async function disassembleRun() { await withLock('disassembleRun', disassembleRunImpl); }
async function disassembleRunImpl() {
if (!projectGuard()) { return; }
// v0.4.1 安全回灌：拆除前先 ping 校验场景名，游戏场景拒绝（scene.js 另有独立检查）
let scene = null;
try {
scene = await callScene('ping', []);
} catch (e) {
error('拆除失败：场景脚本无响应：' + (e && e.message ? e.message : e));
return;
}
if (!scene || !scene.hasScene || scene.sceneName !== PREVIEW_SCENE_NAME) {
error('拆除被拒绝：当前场景是“' + (scene && scene.sceneName ? scene.sceneName : '无打开场景') + '”，不是专用预览场景 level1-assembly-preview，不得删除任何节点。');
return;
}
let removed = null;
try {
removed = await callScene('removeAssembly', []);
} catch (e) {
error('拆除失败：调用场景脚本失败：' + (e && e.message ? e.message : e));
return;
}
if (!removed || !removed.ok) {
error('拆除未确认：' + (removed && removed.error ? removed.error : '未知') + '。请在 Hierarchy 面板人工检查名为 ' + ASSEMBLY_ROOT_NAME + ' 的节点是否残留。');
return;
}
log('==== 预览组装已拆除：' + ASSEMBLY_ROOT_NAME + ' 已删除，场景无残留；Prefab 与 GLB 不受影响。====');
}

// ⑧ 人工确认当前待确认批次：按顺序确认最早的待确认记录（试跑优先于第 1 批，
// 第 1 批优先于第 2 批，依此类推）；一次只确认一批，不得跳批。
// 确认前重查对应 Prefab 的 uuid 与待确认记录一致，不一致拒绝并提示重跑该批。
async function confirmBatch() { await withLock('confirmBatch', confirmBatchImpl); }
async function confirmBatchImpl() {
if (!projectGuard()) { return; }
// 先看试跑待确认记录
const trialPending = readTrialPending();
if (trialPending) {
if (!trialPending.prefabUuid) {
error('人工确认被拒绝：试跑待确认记录内没有 Prefab uuid（记录损坏或为旧版）。请重跑试跑 ①。');
return;
}
const trialGlbQ2 = await queryAssetInfoStrict(glbUrl(TRIAL_NAME));
if (trialGlbQ2.state !== 'exists') {
error('人工确认被拒绝：' + (trialGlbQ2.state === 'error' ? '查询试跑 GLB 失败或无法判定（' + trialGlbQ2.reason + '）' : '查不到试跑 GLB 的 uuid') + '，无法核对。请重跑试跑 ① 后再确认。');
return;
}
const trialGate2 = await consistencyGate(TRIAL_NAME, trialPending.prefabUuid, trialGlbQ2.uuid, true);
if (!trialGate2.ok || trialGate2.action === 'create') {
error('人工确认被拒绝：试跑 Prefab 三处核对未通过（见 E21 日志）。请重跑试跑 ① 后再确认。');
return;
}
const wrote = writeTrialMarkerFromPending(trialPending);
if (!wrote.ok) {
error('人工确认本身已通过，但' + wrote.error + '——第 1 批将被拒绝。请检查扩展目录是否可写，修好后重新点菜单 ⑧。');
return;
}
try {
fs.unlinkSync(path.join(__dirname, PENDING_MARKER_FILE));
} catch (e) {
warn('待确认记录删除失败（不影响批量凭证）：' + (e && e.message ? e.message : e));
}
log('==== 人工确认已记录：试跑 ' + TRIAL_NAME + ' 标记已写入 ' + MARKER_FILE + '，现在可以点“② 批量第 1 批”。====');
return;
}
// 再按批号顺序找待确认的批次
for (let n = 1; n <= 4; n++) {
const pending = readJsonFile(batchPendingFile(n));
if (!pending) { continue; }
const list = pending.prefabUuids || [];
if (list.length === 0) {
error('人工确认被拒绝：第 ' + n + ' 批待确认记录内没有 Prefab uuid（记录损坏或为旧版）。请重跑第 ' + n + ' 批。');
return;
}
let bad = null;
for (let i = 0; i < list.length; i++) {
const glbQC = await queryAssetInfoStrict(glbUrl(list[i].name));
if (glbQC.state !== 'exists') { bad = list[i]; break; }
const gateC = await consistencyGate(list[i].name, list[i].prefabUuid, glbQC.uuid, true);
if (!gateC.ok || gateC.action === 'create') { bad = list[i]; break; }
}
if (bad) {
error('人工确认被拒绝：第 ' + n + ' 批的 Prefab ' + bad.name + ' 已不存在或 uuid 已变化。请重跑第 ' + n + ' 批后再确认。');
return;
}
const wrote = writeBatchPassedFromPending(n, pending);
if (!wrote.ok) {
error('人工确认本身已通过，但' + wrote.error + '——下一批将被拒绝。请检查扩展目录是否可写，修好后重新点菜单 ⑧。');
return;
}
try {
fs.unlinkSync(path.join(__dirname, batchPendingFile(n)));
} catch (e) {
warn('待确认记录删除失败（不影响批量凭证）：' + (e && e.message ? e.message : e));
}
log('==== 人工确认已记录：第 ' + n + ' 批标记已写入 ' + batchPassedFile(n) + '，现在可以点“' + (n < 4 ? '第 ' + (n + 1) + ' 批' : '⑥ 组装预览场景') + '”。====');
return;
}
error('人工确认被拒绝：没有待确认的试跑或批次记录。请先跑菜单 ① 试跑或对应批次，脚本校验通过后再来确认。');
}

// ⑨–⑭ 清除标记（v0.4.1 整改）：进运行锁 + 过安全门 + 两段式确认 +
// 逐批清除 + 删除清单逐个 log。删除清单只含试跑与各批 pending/passed
// 标记，绝不删除 last-run.json 与既有 assemble-last-run.json。
// 待确认状态只存主进程内存（范围 + 第一次点击时间戳 + 删除清单快照），
// 不写磁盘；60 秒惰性失效（无定时器，第二次点击时比时间戳）；
// 等待确认期间不持运行锁；范围不一致不构成确认；清单与快照不一致
// 放弃本次删除。清上游连带下游标记一并失效删除（逐个 log），
// 不得留下上游已清、下游仍 passed 的不一致状态；Prefab 文件不受影响。
let pendingReset = null; // { scope, at, files: [文件名...] }
const RESET_CONFIRM_WINDOW_MS = 60000;
function resetScopeFiles(scope) {
const files = [];
if (scope === 'all' || scope === 'trial') {
files.push(MARKER_FILE, PENDING_MARKER_FILE);
for (let n = 1; n <= 4; n++) { files.push(batchPendingFile(n), batchPassedFile(n)); }
} else {
// batchN：本批及下游全部批次标记连带失效
const start = parseInt(scope.slice(5), 10);
for (let n = start; n <= 4; n++) { files.push(batchPendingFile(n), batchPassedFile(n)); }
}
return files;
}
function resetScopeLabel(scope) {
if (scope === 'all') { return '全部试跑/批次标记'; }
if (scope === 'trial') { return '试跑标记（连带全部批次标记失效）'; }
return '第 ' + scope.slice(5) + ' 批标记（连带其后批次标记失效）';
}
function describeMarkerFile(f) {
const data = readJsonFile(f);
if (!data) { return f + '（内容读不到）'; }
const state = data.humanConfirmed ? 'passed' : 'pending';
return f + '（' + state + (data.confirmedAt ? '，confirmedAt=' + data.confirmedAt : '') + '）';
}
async function resetScope(scope) {
await withLock('reset:' + scope, function () { resetScopeImpl(scope); });
}
function resetScopeImpl(scope) {
if (!projectGuard()) { return; }
const now = Date.now();
// 惰性失效：第二次点击时比时间戳，超 60 秒待确认作废，本次按第一次处理
if (pendingReset && now - pendingReset.at > RESET_CONFIRM_WINDOW_MS) {
log('清除待确认已超时失效（超过 60 秒），本次点击按第一次点击处理。');
pendingReset = null;
}
if (!pendingReset || pendingReset.scope !== scope) {
const files = resetScopeFiles(scope).filter(function (f) {
return fs.existsSync(path.join(__dirname, f));
});
if (files.length === 0) {
log('没有可清除的标记（' + resetScopeLabel(scope) + '），无需清除。');
pendingReset = null;
return;
}
pendingReset = { scope: scope, at: now, files: files.slice() };
warn('两段式确认（1/2）：将清除' + resetScopeLabel(scope) + '，共 ' + files.length + ' 个文件：');
files.forEach(function (f) { warn('  将删除：' + describeMarkerFile(f)); });
warn('last-run.json 与既有 assemble-last-run.json 不在删除清单内。确认删除请在 60 秒内再次点击同一菜单；超时或点击其他清除菜单则本次待确认作废。');
return;
}
// 第二次点击（60 秒内、同范围）：清单须与快照一致
const current = resetScopeFiles(scope).filter(function (f) {
return fs.existsSync(path.join(__dirname, f));
});
const snapshot = pendingReset.files;
pendingReset = null;
if (current.length !== snapshot.length || current.some(function (f, i) { return f !== snapshot[i]; })) {
error('清除已放弃：当前标记清单与第一次点击时不一致（期间有其他操作），未删除任何文件。请重新点击该菜单走两段式确认。');
return;
}
let removed = 0;
const failed = [];
snapshot.forEach(function (f) {
try {
fs.unlinkSync(path.join(__dirname, f));
removed++;
log('已删除标记文件：' + f);
} catch (e) {
failed.push(f);
error('清除 ' + f + ' 失败：' + (e && e.message ? e.message : e));
}
});
if (failed.length > 0) {
error('标记清除未全部完成：已删 ' + removed + ' 个，未删 ' + failed.join('、') + '。请检查扩展目录权限后重新走两段式确认。');
return;
}
log('标记已清除（' + resetScopeLabel(scope) + '，共 ' + removed + ' 个文件，逐个见上）。Prefab 文件不受影响；恢复路径为逐批重走试跑/批量与人工确认。');
}
async function resetAll() { await resetScope('all'); }
async function resetTrial() { await resetScope('trial'); }
async function resetBatch1() { await resetScope('batch1'); }
async function resetBatch2() { await resetScope('batch2'); }
async function resetBatch3() { await resetScope('batch3'); }
async function resetBatch4() { await resetScope('batch4'); }

exports.methods = {
trialRun: trialRun,
batch1Run: batch1Run,
batch2Run: batch2Run,
batch3Run: batch3Run,
batch4Run: batch4Run,
assembleRun: assembleRun,
disassembleRun: disassembleRun,
confirmBatch: confirmBatch,
resetAll: resetAll,
resetTrial: resetTrial,
resetBatch1: resetBatch1,
resetBatch2: resetBatch2,
resetBatch3: resetBatch3,
resetBatch4: resetBatch4,
};

exports.load = function () {
log('扩展已加载：ylgj-prefab-auto v0.4.1（第一关完整 3D 场景自动组装，未在 Windows 实测）');
};

exports.unload = function () {
log('扩展已卸载。');
};
