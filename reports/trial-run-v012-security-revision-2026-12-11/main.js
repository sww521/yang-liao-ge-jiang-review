'use strict';
/**
* ylgj-scene-trial —— 《羊了个犟》单资产试验包（Cocos Creator 3.8.6）
* 主进程脚本 main.js：只做 ground-v4 一个资产的全流程——① 把
* assets/resources/level1/ground-v4.glb 转成同名 Prefab；② 按内置
* layout-trial.json 在专用预览场景里摆 6 个实例（G1×4、G5、G6）；③ 核对
* 数量与位置；④ 拆除回退演练；⑤ 写试跑报告。全流程通过才写待确认记录，
* 人工检查后点菜单 ③ 才写试跑标记。
*
* 来源：由正式扩展 ylgj-prefab-auto v0.4.0 裁剪而来（同一份 createOnePrefab /
* verifyPrefabFile / 安全门 / 运行锁 / 组装代码，只删批量与人工确认分批
* 部分）。试验包与正式扩展的包名不同（ylgj-scene-trial），可与正式扩展
* 同时装在 extensions/ 里，但同一时间只跑一个；试跑通过后请改用正式扩展
* 跑批量，不要用试验包跑其余资产（试验包的资产表里只有 ground-v4）。
*
* 安全机制与正式扩展一致：完整规范化绝对路径登记（fail-closed）、模块级
* 运行锁、六项 Prefab 校验、试跑标记两段式、异常兜底、只读校验（不写任何
* .prefab / .scene / .meta 文件、不写 UUID、不自动保存场景）。排除检查
* （preflightExcludedCheck）同样保留。
*
* 本机无 Creator，只能做语法检查（node --check），不能做运行验证。
* Windows 实测步骤、预期结果与回退见 01-试跑操作步骤.md（本试跑包内）。
* 兼容编辑器内置 Node 14～20：只用 CommonJS + 保守语法，不用 node: 前缀、
* 不用 String.replaceAll / Array.at 等新 API。
*/

const fs = require('fs');
const path = require('path');

const PACKAGE_NAME = 'ylgj-scene-trial';

// 试验包只做 1 个 Prefab：ground-v4（与 resources.load('level1/ground-v4', Prefab) 对应）。
// 其余 28 个资产不在试验包里，见正式扩展 v0.4.0。
const GLB_NAMES = [
'ground-v4',
];
const BATCHES = []; // 试验包不做批量：只跑 ground-v4 全流程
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
const CREATE_PREFAB_TIMEOUT_MS = 15000; // 等编辑器生成 Prefab 的最长轮询时间
const CREATE_PREFAB_POLL_MS = 500;

function log(msg) { console.log('[PrefabAuto] ' + msg);}
function warn(msg) { console.warn('[PrefabAuto] ' + msg);}
function error(msg) { console.error('[PrefabAuto] ' + msg);}
function sleep(ms) { return new Promise(function (resolve) { setTimeout(resolve, ms);});}

// ---- 模块级运行锁（v0.2.0）：同一时间只允许一个菜单方法运行 ----
// 任一菜单方法运行中再次点击直接提示等待；运行结束（成功/失败/抛错）
// 必须释放锁。锁由 withLock() 统一加，覆盖 trialRun / disassembleRun / confirmTrial
//（试验包只有这三个菜单方法；resetAll 是同步瞬时操作，不进锁）。
// resetAll 是同步瞬时操作（只删标记文件，无 await），不进锁。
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
} catch (e) {
// v0.1.2：未预期异常必须输出清楚的 [PrefabAuto] 错误日志，不得静默吞掉；
// 运行锁在 finally 里释放，无论成功、失败或抛错都保证释放。
error('[' + methodName + '] 未预期异常：' + (e && e.message ? e.message : e) + '（运行锁已释放；请把 Console 日志与 last-run.json 发回来排查，不要重复点击）。');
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

// ---- 布局数据（扩展内置 layout-trial.json，只有 ground-v4 的 6 个试跑实例） ----
let layoutCache = null;
function readLayout() {
if (layoutCache) { return layoutCache; }
const file = path.join(__dirname, 'layout-trial.json');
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
layoutCache = data;
return data;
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

// ---- 分批标记：试验包不含分批功能，本段已删除；批量见正式扩展 v0.4.0。 ----

// ---- 预览组装：按 layout.json 把已建 Prefab 的实例摆进预览场景 ----
// 规则：① 只在名为 level1-assembly-preview 的专用预览场景里组装，游戏场景
// 拒绝；② 缺 Prefab 的实例留空并记入报告，不冒充已摆好；③ 组装成功 =
// 全部 6 个实例到位，缺一个都只算“部分组装”；组装根节点是单一根，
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
//    nameMatch:false 并写明实际节点名，最终由人工确认步骤核对（见 01-试跑操作步骤.md 第 7 步），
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
// v0.4.0 菜单（9 项）：① 试跑全流程 ②③④⑤ 分批 Prefab ⑥ 组装预览 ⑦ 拆除回退
// ⑧ 人工确认试跑通过：试验包只有试跑一批。人工在 Creator 内打开 Prefab
// 检查通过后点菜单 ③（本试验包的菜单编号），才写 trial-passed.json。
async function confirmTrial() { await withLock('confirmTrial', confirmTrialImpl); }
async function confirmTrialImpl() {
if (!projectGuard()) { return; }
const pending = readTrialPending();
if (!pending) {
error('人工确认被拒绝：没有待确认的试跑记录。请先点“① 试跑全流程”，脚本校验通过后再来确认。');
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
error('人工确认本身已通过，但' + wrote.error + '——请检查扩展目录是否可写，修好后重新点菜单 ③。');
return;
}
try {
fs.unlinkSync(path.join(__dirname, PENDING_MARKER_FILE));
} catch (e) {
warn('待确认记录删除失败（不影响试跑凭证）：' + (e && e.message ? e.message : e));
}
log('==== 人工确认已记录：' + TRIAL_NAME + ' 试跑标记已写入 ' + MARKER_FILE + '。试验包到此完成；批量与完整组装请用正式扩展 v0.4.0。====');
}

// ④ 清除试跑标记与待确认记录（重跑试跑 ① 前用）
function resetAll() {
// 同步瞬时操作（只删标记文件，无 await），不进运行锁。
let removed = 0;
const files = [MARKER_FILE, PENDING_MARKER_FILE, 'assemble-last-run.json']; // 试验包无分批标记
files.forEach(function (f) {
const file = path.join(__dirname, f);
try {
if (fs.existsSync(file)) {
fs.unlinkSync(file);
removed++;
}
} catch (e) {
error('清除 ' + f + ' 失败：' + (e && e.message ? e.message : e));
}
});
if (removed > 0) {
log('标记已清除（共 ' + removed + ' 个文件）。重跑试跑 ① 前无需再清标记。');
} else {
log('没有标记，无需清除。');
}
}

// ---- 组装失败统一回退（v0.1.2）：尝试删除组装根节点并核实删除结果 ----
// 返回 { ok, reason }：ok=true 表示已核实场景里无组装根节点残留
// （场景脚本 removeAssembly 删除后会从场景根重新查找确认；根节点本来就不存在
// 时也算通过）；ok=false 表示拆除未确认，场景可能有残留，调用方必须明确报告、
// 不得继续、不得写待确认记录。本函数不保存场景（扩展从不自动保存场景）。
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


async function disassembleRun() { await withLock('disassembleRun', disassembleRunImpl); }
async function disassembleRunImpl() {
if (!projectGuard()) { return; }
// 安全修订（v0.1.2）：菜单②拆除前必须先 ping 场景脚本，确认当前场景是专用
// 预览场景 level1-assembly-preview；不是则失败关闭，绝不调用 removeAssembly。
// 主进程与场景脚本两层都要有防护（场景脚本的 removeAssembly 另有独立检查）。
let info = null;
try {
info = await callScene('ping');
} catch (e) {
error('拆除已拒绝：场景脚本无响应（ping 失败：' + (e && e.message ? e.message : e) + '）。没有确认当前场景，绝不调用 removeAssembly，没有修改任何场景节点。');
return;
}
if (!info || !info.hasScene) {
error('拆除已拒绝：没有打开的场景（ping 返回无场景）。没有确认当前场景，绝不调用 removeAssembly，没有修改任何场景节点。');
return;
}
if (typeof info.sceneName !== 'string' || !info.sceneName) {
error('拆除已拒绝：场景脚本返回信息不完整（没有场景名）。没有确认当前场景，绝不调用 removeAssembly，没有修改任何场景节点。');
return;
}
if (info.sceneName !== PREVIEW_SCENE_NAME) {
error('拆除已拒绝：当前场景是“' + info.sceneName + '”，不是专用预览场景 level1-assembly-preview。菜单②只在预览场景里拆除，游戏场景一律拒绝；没有调用 removeAssembly，没有修改任何场景节点。');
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


exports.methods = {
trialRun: trialRun,
disassembleRun: disassembleRun,
confirmTrial: confirmTrial,
resetAll: resetAll,
};

exports.load = function () {
log('扩展已加载：ylgj-scene-trial v0.1.2（单资产试验包：只做 ground-v4，未在 Windows 实测）');
};

exports.unload = function () {
log('扩展已卸载。');
};
