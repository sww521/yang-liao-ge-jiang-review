# 试验扩展 ylgj-scene-trial v0.1.1 · 文件审核交付文档

> 日期：2026-12-11
> 审核对象：单资产试跑包 `ylgj-trial-run-ground-v4-2026-12-11.zip`
> （试验扩展 `ylgj-scene-trial` v0.1.1，只做 ground-v4 一个资产，6 实例）
> 审核方：ChatGPT（独立审核）。本文件只提交审核材料。
>
> **本轮边界（已执行）：** 只写本文档，不推送公开仓库、不发布 Release、
> 不修改任何代码、不安装扩展、不执行任何 Creator 操作。
> v0.1.0 的阻塞缺陷（`trialRun` / `disassembleRun` 四个函数缺失，
> 加载即报 `ReferenceError: trialRun is not defined`）已在 v0.1.1 修复，
> 修复过程与证据见 §3、§5 与随包的 `trial-fix-v011-2026-12-11.md`。
> 审查仓库里的试验包仍是坏的 v0.1.0，等 ChatGPT 审核通过、用户批准后再更新。
>
> **本文档的写法：** §2 的 4 个文件、§3 的 diff、§5 的测试代码与原始输出，
> 一律由脚本从源文件逐字读入，未手打复制。行数与 SHA 均在文末自查中核对。

---

## §1 ZIP 完整文件清单

ZIP 文件：`ylgj-trial-run-ground-v4-2026-12-11.zip`
大小：47,124 字节
SHA-256：`59bfcee7b16ffb8ad3f8b516f193772b33cbe679aa2c9785db1e8da95c015252`

| 文件路径（ZIP 内相对路径） | 大小（字节） | SHA-256 |
|---|---|---|
| `./00-先读-试跑总览与安全须知.md` | 8599 | `290056c86a58b985c64b0c55672794cde46389494bb5fd18358d0e123a9fc45a` |
| `./01-试跑操作步骤.md` | 17824 | `15bb29336a13590d37329fc4dfddb9b56e971ba187e4465bfada4cd0cb0a20d8` |
| `./02-证据清单-截图与日志.md` | 5423 | `a23e5ca5acb576e1928ad97ff4fd5b3126b9da91aa28a8727481e3613b5e6eb6` |
| `./trial-fix-v011-2026-12-11.md` | 4526 | `7d3236ce754df0bab546e421c1cfa5c08b2ee933c80b44863a72f0630686cca7` |
| `./expected-results-trial.md` | 10836 | `d9e3c7bf28dca6f94ae6cfd53cd4b768415bfab911a46336db47718b10d07ea9` |
| `./checklist-trial.md` | 7466 | `1bfcef7c16e67438f4767a69e9d18250597b57171b925514021982579f8ff006` |
| `./ylgj-scene-trial/package.json` | 1085 | `c70ddd9391492fe586685e5fefb5132506b9bb76f552b2575681fa22f47812e6` |
| `./ylgj-scene-trial/main.js` | 45261 | `c3585edd2c5ea98da33fdc459e89b30fd3fe94356d1b991139abb39d59c44b96` |
| `./ylgj-scene-trial/scene.js` | 10293 | `a9f176e8ff62e7308c86d284a893b3bda04431d7699a6fb237f022f52692ea14` |
| `./ylgj-scene-trial/layout-trial.json` | 1064 | `0a8f326e1da7c944fbb6c637f6ba807f5f2fa4be685bfa3d0d6f60f80d88b635` |
| `./manifest-sha256.txt` | 971 | `4af7c4367bb219ac6f0e3e14f4fa693165b57ac6e529379275b43ad34589ae6a` |

核对方法：`unzip -l` 列出 13 个条目（含 2 个目录条目），
解压后 `sha256sum -c manifest-sha256.txt` 10/10 OK（原始输出见 §5）。
manifest 本身不列入自身校验（manifest 只含其余 10 个文件的 SHA）。

---

## §2 试验扩展 4 个文件完整内容

以下 4 个文件逐字贴入，未改动一字。行数：`main.js` 985 行、
`scene.js` 250 行。

### 2.1 main.js（985 行）

```js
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
result.error = '超时：编辑器未生成 ' + targetPrefabUrl + '（scene:create-prefab 在 3.8.x 上不可靠，见 01-试跑操作步骤.md 第 10 步）';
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
const first = report.results[0];
if (!first || !first.ok) {
error('==== 试跑失败（Prefab 未建成）：' + (first && first.error ? first.error : '未知错误') + ' ====');
error('不要跑批量。按 01-试跑操作步骤.md 第 10 步回退处理（删已生成的坏 Prefab、改手动创建）。');
return;
}
log('试跑 Prefab 已建成，开始摆放 6 个实例并演练回退……');
const asm = await assemblePreview();
if (!asm || typeof asm.placed !== 'number') {
error('==== 试跑失败（组装步骤异常）：' + (asm && asm.error ? asm.error : '未知错误') + ' ====');
return;
}
// 试跑只摆 ground-v4 的 6 个实例：应摆 6 个。试验包的布局表里只有 ground-v4，
// 缺 Prefab 只可能是 ground-v4 本身未建成（不是其余 28 个资产的问题）。
if (asm.placed !== 6) {
error('==== 试跑失败：ground-v4 实例应摆 6 个，实际摆了 ' + asm.placed + ' 个 ====');
error('请按 01-试跑操作步骤.md 第 10 步：检查 Console 与 last-run.json，拆除预览组装后重跑试跑。');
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
log('脚本校验通过 ≠ 人工确认通过：请按 01-试跑操作步骤.md 第 7 步强制人工检查（在 Creator 内打开 Prefab、确认模型正常显示、确认引用网格正确、截图留证），确认通过后再点菜单“③ 人工确认试跑通过”。试验包到此完成；批量与完整组装请改用正式扩展 v0.4.0（不在本轮）。');
}


async function disassembleRun() { await withLock('disassembleRun', disassembleRunImpl); }
async function disassembleRunImpl() {
if (!projectGuard()) { return; }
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
log('扩展已加载：ylgj-scene-trial v0.1.1（单资产试验包：只做 ground-v4，未在 Windows 实测）');
};

exports.unload = function () {
log('扩展已卸载。');
};
```

### 2.2 scene.js（250 行）

```js
'use strict';
/**
 * scene.js —— 场景脚本（在场景进程运行，可直接调引擎 API `cc`）。
 * 注册方式见 package.json 的 contributions.scene（官方文档对象形）。
 *
 * 试验包版：与正式扩展 v0.4.0 的 scene.js 完全相同（ping / createModelNode /
 * removeNode / placeAssembly / removeAssembly / verifyAssembly），只改包名
 * 与本段说明。试验包只传 6 个 ground-v4 实例给 placeAssembly。
 *
 * 约束（官方文档要求）：跨进程 IPC 只能传纯 JSON，返回值不得含节点等
 * 原生对象——所以这里只返回 uuid / 名字 / 数字 / 布尔值等纯数据。
 * 本机无 Creator，只能做语法检查；Windows 实测见 README-windows-trial.md。
 */

const { join } = require('path');

// 加载 cc 需要先把编辑器内置 node_modules 加进搜索路径（官方文档写法）。
module.paths.push(join(Editor.App.path, 'node_modules'));

const ASSEMBLY_ROOT_NAME = 'Level1_Assembly_Preview';
// 分层父节点名（与 main.js 的 LAYER_NODES 一致；L5 羊与 L7 效果是运行时逻辑，
// 不在预览组装里建）。
const LAYER_NODE_NAMES = {
    L0: 'L0_Sky',
    L1: 'L1_FarView',
    L2: 'L2_Terrain',
    L3: 'L3_Floaters',
    L4: 'L4_Props',
    L6: 'L6_Decor',
};

function getScene() {
    const { director } = require('cc');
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
            asset.createNode(function (err, node) {
                if (err) { reject(err); return; }
                if (!node) { reject(new Error('createNode 回调返回空节点')); return; }
                resolve({ node: node, via: 'createNode' });
            });
            return;
        }
        try {
            const { instantiate } = require('cc');
            const node = instantiate(asset);
            if (!node) { reject(new Error('instantiate 返回空节点')); return; }
            resolve({ node: node, via: 'instantiate' });
        } catch (e) {
            reject(new Error('该资源既无 createNode 方法、instantiate 也失败：' + (e && e.message ? e.message : e)));
        }
    });
}

function findNodeByUuid(root, uuid) {
    if (!root) { return null; }
    if (root.uuid === uuid) { return root; }
    const children = root.children || [];
    for (let i = 0; i < children.length; i++) {
        const found = findNodeByUuid(children[i], uuid);
        if (found) { return found; }
    }
    return null;
}

function findChildByName(parent, name) {
    const children = (parent && parent.children) || [];
    for (let i = 0; i < children.length; i++) {
        if (children[i].name === name) { return children[i]; }
    }
    return null;
}

exports.load = function () {};
exports.unload = function () {};

exports.methods = {
    // 连通性 + 场景状态检查
    ping: function () {
        const scene = getScene();
        if (!scene) {
            return { hasScene: false };
        }
        return { hasScene: true, sceneName: scene.name || '', childCount: scene.children ? scene.children.length : 0 };
    },

    // 把 GLB 模型实例化成场景根节点，返回节点 uuid（只返回纯 JSON）
    createModelNode: async function (glbUuid, name) {
        const scene = getScene();
        if (!scene) {
            return { ok: false, error: '没有打开的场景' };
        }
        const old = scene.getChildByName(name);
        if (old) {
            return { ok: false, error: '场景里已存在同名节点：' + name + '（请先手动删除或改名）' };
        }
        const asset = await loadModelAsset(glbUuid);
        const made = await createNodeFromAsset(asset);
        const node = made.node;
        node.name = name;
        node.setParent(scene);
        return { ok: true, uuid: node.uuid, via: made.via };
    },

    // 删除临时节点：先离场再销毁；同名但 uuid 不符时绝不删除（防误删用户节点）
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
        return { ok: true, removed: true };
    },

    // 预览组装：按 placements 摆放 Prefab 实例（只在预览场景里由主进程调用）。
    // placements 每项：{ id, asset, layer, prefabUuid, x, y, z, rotZ, scale }。
    // 位置 = 逻辑坐标 (x, y, depth)，与 LevelView 运行时一致；缩放已由主进程
    // 算好（60.71 × layout.scale）；星星按中心点对齐（传入的 y 就是中心）。
    // 组装前若已存在旧的组装根节点，先删掉再重摆（不重复、不叠加）。
    // 返回 { ok, placed, layerCounts }；单个实例失败记入 errors 并继续摆其余的，
    // 主进程按 placed 数判定是完整组装还是部分组装。
    placeAssembly: async function (placements) {
        const { Node, Vec3 } = require('cc');
        const scene = getScene();
        if (!scene) {
            return { ok: false, error: '没有打开的场景' };
        }
        if (!placements || typeof placements.length !== 'number') {
            return { ok: false, error: 'placements 不是数组' };
        }
        const oldRoot = scene.getChildByName(ASSEMBLY_ROOT_NAME);
        if (oldRoot) {
            oldRoot.removeFromParent();
            oldRoot.destroy();
        }
        const root = new Node(ASSEMBLY_ROOT_NAME);
        root.setParent(scene);
        const layerParents = {};
        const layerNames = Object.keys(LAYER_NODE_NAMES);
        for (let i = 0; i < layerNames.length; i++) {
            const layer = layerNames[i];
            const parent = new Node(LAYER_NODE_NAMES[layer]);
            parent.setParent(root);
            layerParents[layer] = parent;
        }
        const layerCounts = {};
        const errors = [];
        let placed = 0;
        for (let i = 0; i < placements.length; i++) {
            const p = placements[i];
            const parent = layerParents[p.layer];
            if (!parent) {
                errors.push({ id: p.id, error: '未知的层：' + p.layer + '（不在 L0/L1/L2/L3/L4/L6 内）' });
                continue;
            }
            let asset = null;
            try {
                asset = await loadModelAsset(p.prefabUuid);
            } catch (e) {
                errors.push({ id: p.id, error: '加载 Prefab 失败：' + (e && e.message ? e.message : e) });
                continue;
            }
            let node = null;
            try {
                const made = await createNodeFromAsset(asset);
                node = made.node;
            } catch (e) {
                errors.push({ id: p.id, error: '实例化 Prefab 失败：' + (e && e.message ? e.message : e) });
                continue;
            }
            node.name = p.id;
            node.setPosition(new Vec3(p.x, p.y, p.z || 0));
            const s = p.scale || 1;
            node.setScale(new Vec3(s, s, s));
            if (p.rotZ) {
                node.setRotationFromEuler(0, 0, p.rotZ);
            }
            node.setParent(parent);
            placed++;
            layerCounts[p.layer] = (layerCounts[p.layer] || 0) + 1;
        }
        return { ok: true, placed: placed, expected: placements.length, layerCounts: layerCounts, errors: errors };
    },

    // 拆除预览组装：删除整个组装根节点；核对场景里已无同名节点。
    removeAssembly: function () {
        const scene = getScene();
        if (!scene) {
            return { ok: false, error: '没有打开的场景' };
        }
        const root = scene.getChildByName(ASSEMBLY_ROOT_NAME);
        if (!root) {
            return { ok: true, removed: false, note: '场景里没有预览组装根节点，无需拆除' };
        }
        root.removeFromParent();
        root.destroy();
        if (scene.getChildByName(ASSEMBLY_ROOT_NAME)) {
            return { ok: false, error: '组装根节点删除后仍能查到（' + ASSEMBLY_ROOT_NAME + '），请人工检查 Hierarchy' };
        }
        return { ok: true, removed: true };
    },

    // 只读核对组装根节点下每层实例数（不改场景）。
    verifyAssembly: function () {
        const scene = getScene();
        if (!scene) {
            return { ok: false, error: '没有打开的场景' };
        }
        const root = scene.getChildByName(ASSEMBLY_ROOT_NAME);
        if (!root) {
            return { ok: true, present: false, layerCounts: {} };
        }
        const layerCounts = {};
        let total = 0;
        const layerNames = Object.keys(LAYER_NODE_NAMES);
        for (let i = 0; i < layerNames.length; i++) {
            const parent = findChildByName(root, LAYER_NODE_NAMES[layerNames[i]]);
            const n = parent && parent.children ? parent.children.length : 0;
            layerCounts[layerNames[i]] = n;
            total += n;
        }
        return { ok: true, present: true, total: total, layerCounts: layerCounts };
    },
};
```

### 2.3 package.json

```json
{"author":"Muse","contributions":{"menu":[{"label":"① 试跑全流程（ground-v4：Prefab＋摆 6 实例＋回退演练）","message":"trial-run","path":"i18n:menu.extension/YLGJ Scene Trial"},{"label":"② 拆除预览组装（回退）","message":"disassemble-run","path":"i18n:menu.extension/YLGJ Scene Trial"},{"label":"③ 人工确认试跑通过（须先人工检查 Prefab，见 README §2 第 5 步）","message":"confirm-trial","path":"i18n:menu.extension/YLGJ Scene Trial"},{"label":"④ 清除试跑标记","message":"reset-all","path":"i18n:menu.extension/YLGJ Scene Trial"}],"messages":{"confirm-trial":{"methods":["confirmTrial"]},"disassemble-run":{"methods":["disassembleRun"]},"reset-all":{"methods":["resetAll"]},"trial-run":{"methods":["trialRun"]}},"scene":{"script":"./scene.js"}},"description":"《羊了个犟》单资产试验包：只做 ground-v4 一个资产的 Prefab 创建＋6 实例摆放＋回退演练（Creator 3.8.6，未在 Windows 实测）","editor":">=3.8.0","main":"./main.js","name":"ylgj-scene-trial","package_version":2,"version":"0.1.1"}
```

### 2.4 layout-trial.json

```json
{
 "meta": {
  "source": "level1-layout.json, ground-v4 only",
  "note": "Trial: the 6 ground-v4 instances (G1 x4, G5, G6)."
 },
 "instances": [
  {
   "id": "terrain-g1-0",
   "asset": "ground-v4",
   "layer": "L2",
   "x": 200,
   "y": -60,
   "depth": 0.0,
   "rotZ": 0.0,
   "scale": 1.0
  },
  {
   "id": "terrain-g1-1",
   "asset": "ground-v4",
   "layer": "L2",
   "x": 600,
   "y": -60,
   "depth": 0.0,
   "rotZ": 0.0,
   "scale": 1.0
  },
  {
   "id": "terrain-g1-2",
   "asset": "ground-v4",
   "layer": "L2",
   "x": 1000,
   "y": -60,
   "depth": 0.0,
   "rotZ": 0.0,
   "scale": 1.0
  },
  {
   "id": "terrain-g1-3",
   "asset": "ground-v4",
   "layer": "L2",
   "x": 1400,
   "y": -60,
   "depth": 0.0,
   "rotZ": 0.0,
   "scale": 1.0
  },
  {
   "id": "terrain-g5-0",
   "asset": "ground-v4",
   "layer": "L2",
   "x": 2200,
   "y": -60,
   "depth": 0.0,
   "rotZ": 0.0,
   "scale": 1.0
  },
  {
   "id": "terrain-g6-0",
   "asset": "ground-v4",
   "layer": "L2",
   "x": 3320,
   "y": -60,
   "depth": 0.0,
   "rotZ": 0.0,
   "scale": 1.0
  }
 ]
}
```
---

## §3 四个函数的修复前后差异

### 3.1 v0.1.0 → v0.1.1 的 unified diff（main.js，197 行）

v0.1.0 原版取自审查仓库（`reports/level1-scene-landing-2026-12-11/line-b/trial/ylgj-scene-trial/main.js`，
提交 `0fcd2f3b`，899 行，git blob SHA `53be02f9e4ce13eef057e8e8765cde40668d6233`，
已用 `git hash-object` 核对一致）；v0.1.1 为本 ZIP 内版本（985 行，
SHA-256 `c3585edd2c5ea98da33fdc459e89b30fd3fe94356d1b991139abb39d59c44b96`）。
diff 由 `diff -u` 生成，未手工编辑：

```diff
--- main.js.v010	2026-12-11 13:18:10.635073839 +0800
+++ /home/hatch/workspace/goals/yang-liao-ge-jiang-mini-game/hidden_files/trial-run-ground-v4-2026-12-11/ylgj-trial-run-ground-v4-2026-12-11/ylgj-scene-trial/main.js	2026-12-11 13:15:29.811369063 +0800
@@ -19,7 +19,7 @@
 * （preflightExcludedCheck）同样保留。
 *
 * 本机无 Creator，只能做语法检查（node --check），不能做运行验证。
-* Windows 实测步骤、预期结果与回退见 README-windows-trial.md。
+* Windows 实测步骤、预期结果与回退见 01-试跑操作步骤.md（本试跑包内）。
 * 兼容编辑器内置 Node 14～20：只用 CommonJS + 保守语法，不用 node: 前缀、
 * 不用 String.replaceAll / Array.at 等新 API。
 */
@@ -208,7 +208,7 @@
 });
 }
 
-// ---- 布局数据（扩展内置 layout.json，源自 level1-layout.json 的 88 个运行时实例） ----
+// ---- 布局数据（扩展内置 layout-trial.json，只有 ground-v4 的 6 个试跑实例） ----
 let layoutCache = null;
 function readLayout() {
 if (layoutCache) { return layoutCache; }
@@ -264,7 +264,7 @@
 // ---- 预览组装：按 layout.json 把已建 Prefab 的实例摆进预览场景 ----
 // 规则：① 只在名为 level1-assembly-preview 的专用预览场景里组装，游戏场景
 // 拒绝；② 缺 Prefab 的实例留空并记入报告，不冒充已摆好；③ 组装成功 =
-// 全部 88 个实例到位，缺一个都只算“部分组装”；④ 组装根节点是单一根，
+// 全部 6 个实例到位，缺一个都只算“部分组装”；组装根节点是单一根，
 // 拆除时整个删掉并核对无残留。
 async function assemblePreview() {
 const layout = readLayout();
@@ -279,7 +279,7 @@
 return { ok: false, error: '没有打开的场景。请先打开专用预览场景 level1-assembly-preview 再组装。' };
 }
 if (scene.sceneName !== PREVIEW_SCENE_NAME) {
-return { ok: false, error: '当前场景是“' + (scene.sceneName || '未命名') + '”，不是专用预览场景 level1-assembly-preview。组装只在预览场景里进行，游戏场景一律拒绝；请新建/打开预览场景后再跑（见 README-windows-trial.md §5）。' };
+return { ok: false, error: '当前场景是“' + (scene.sceneName || '未命名') + '”，不是专用预览场景 level1-assembly-preview。组装只在预览场景里进行，游戏场景一律拒绝；请新建/打开预览场景后再跑（见 01-试跑操作步骤.md 第 3 步）。' };
 }
 // 先查每个资产的 Prefab 是否已建（只读 asset-db），缺的记下来留空。
 const prefabUuids = {};
@@ -336,10 +336,10 @@
 layerCounts: placed.layerCounts || {},
 };
 if (result.ok) {
-log('==== 预览组装全部完成：88 个实例全部到位（分层计数见报告）====');
+log('==== 预览组装全部完成：' + placed.placed + ' 个实例全部到位（分层计数见报告）====');
 } else {
-warn('==== 预览组装部分完成：已摆 ' + placed.placed + ' / 应摆 ' + placements.length + '（共 88 个实例；缺 Prefab 资产：' + (missing.join('、') || '无') + '）====');
-warn('部分组装不是失败：已摆的实例可先目视核对；缺的实例待对应批次建好 Prefab 后重跑菜单 ⑥（已摆实例会先拆除重摆，不会重复）。');
+warn('==== 预览组装部分完成：已摆 ' + placed.placed + ' / 应摆 ' + placements.length + '（共 ' + layout.instances.length + ' 个实例；缺 Prefab 资产：' + (missing.join('、') || '无') + '）====');
+warn('部分组装不是失败：已摆的实例可先目视核对；缺的实例是 ground-v4 的 Prefab 未建成，请先解决 Prefab 创建问题再重跑试跑 ①（已摆实例会先拆除重摆，不会重复）。');
 }
 return result;
 }
@@ -533,7 +533,7 @@
 //    .meta subMetas 的真实子资产键（交叉核对），__expectedType__ 含 'Mesh'；
 // ⑥ 名称：记录网格所属节点名并比对 GLB 名——子资产键是 @hash 形式、GLB 内部节点名
 //    与文件名未必相同，故名称只能作“报告项”：命中则记 nameMatch:true，未命中记
-//    nameMatch:false 并写明实际节点名，最终由人工确认步骤核对（见 README §2 第 5 步），
+//    nameMatch:false 并写明实际节点名，最终由人工确认步骤核对（见 01-试跑操作步骤.md 第 7 步），
 //    脚本不凭名称放行、也不凭名称否决。
 const file = prefabDiskPath(name);
 if (!fs.existsSync(file)) {
@@ -662,7 +662,7 @@
 if (check.note) { warn(name + '：' + check.note); }
 return result;
 }
-result.error = 'Prefab 已存在但文件校验失败：' + check.reason + '（请按 README-windows-trial.md 回退步骤删除后重跑）';
+result.error = 'Prefab 已存在但文件校验失败：' + check.reason + '（请按 01-试跑操作步骤.md 第 10 步回退删除后重跑）';
 error(result.error);
 return result;
 }
@@ -714,7 +714,7 @@
 prefabInfo = await queryAssetInfo(targetPrefabUrl);
 }
 if (!prefabInfo ||!prefabInfo.uuid) {
-result.error = '超时：编辑器未生成 ' + targetPrefabUrl + '（scene:create-prefab 在 3.8.x 上不可靠，见 README-windows-trial.md 回退步骤）';
+result.error = '超时：编辑器未生成 ' + targetPrefabUrl + '（scene:create-prefab 在 3.8.x 上不可靠，见 01-试跑操作步骤.md 第 10 步）';
 error(result.error);
 await cleanupSceneNode(name, nodeUuid);
 return result;
@@ -860,7 +860,7 @@
 log('==== 人工确认已记录：' + TRIAL_NAME + ' 试跑标记已写入 ' + MARKER_FILE + '。试验包到此完成；批量与完整组装请用正式扩展 v0.4.0。====');
 }
 
-// ⑨ 清除全部试跑／批次标记与待确认记录（重跑试跑或某一批用）
+// ④ 清除试跑标记与待确认记录（重跑试跑 ① 前用）
 function resetAll() {
 // 同步瞬时操作（只删标记文件，无 await），不进运行锁。
 let removed = 0;
@@ -877,12 +877,98 @@
 }
 });
 if (removed > 0) {
-log('标记已清除（共 ' + removed + ' 个文件）。下次批量前须重新跑试跑并人工确认；组装前须重新跑完各批。');
+log('标记已清除（共 ' + removed + ' 个文件）。重跑试跑 ① 前无需再清标记。');
 } else {
 log('没有标记，无需清除。');
 }
 }
 
+async function trialRun() { await withLock('trialRun', trialRunImpl); }
+async function trialRunImpl() {
+if (!projectGuard()) { return; }
+if (!preflightExcludedCheck()) { return; }
+log('==== 试跑全流程开始：只做 ' + TRIAL_NAME + ' 一个资产 ====');
+let scene = null;
+try {
+scene = await callScene('ping', []);
+} catch (e) {
+error('场景脚本无响应：' + (e && e.message ? e.message : e));
+error('可能原因：① 没有打开的场景；② scene.js 未注册成功（检查 package.json 的 contributions.scene）；③ 编辑器版本差异。处理见 01-试跑操作步骤.md。');
+return;
+}
+if (!scene || !scene.hasScene) {
+error('没有打开的场景。请先在编辑器里打开专用预览场景 level1-assembly-preview，再点试跑（试跑要摆 6 个实例做全流程演练；没有预览场景时先按 01-试跑操作步骤.md 第 3 步新建）。');
+return;
+}
+if (scene.sceneName !== PREVIEW_SCENE_NAME) {
+error('当前场景是“' + (scene.sceneName || '未命名') + '”，不是专用预览场景 level1-assembly-preview。试跑全流程只在预览场景里摆实例，游戏场景一律拒绝；请打开预览场景后再跑。');
+return;
+}
+const report = await runList([TRIAL_NAME], 'trial');
+const first = report.results[0];
+if (!first || !first.ok) {
+error('==== 试跑失败（Prefab 未建成）：' + (first && first.error ? first.error : '未知错误') + ' ====');
+error('不要跑批量。按 01-试跑操作步骤.md 第 10 步回退处理（删已生成的坏 Prefab、改手动创建）。');
+return;
+}
+log('试跑 Prefab 已建成，开始摆放 6 个实例并演练回退……');
+const asm = await assemblePreview();
+if (!asm || typeof asm.placed !== 'number') {
+error('==== 试跑失败（组装步骤异常）：' + (asm && asm.error ? asm.error : '未知错误') + ' ====');
+return;
+}
+// 试跑只摆 ground-v4 的 6 个实例：应摆 6 个。试验包的布局表里只有 ground-v4，
+// 缺 Prefab 只可能是 ground-v4 本身未建成（不是其余 28 个资产的问题）。
+if (asm.placed !== 6) {
+error('==== 试跑失败：ground-v4 实例应摆 6 个，实际摆了 ' + asm.placed + ' 个 ====');
+error('请按 01-试跑操作步骤.md 第 10 步：检查 Console 与 last-run.json，拆除预览组装后重跑试跑。');
+try { await callScene('removeAssembly', []); } catch (e) { /* 拆除失败不致命，人工检查 */ }
+return;
+}
+log('试跑组装核对通过：ground-v4 6 个实例已摆好（分层 L2_Terrain，位置见 layout.json）。请在预览场景里目视核对 6 个地面块的位置与尺寸。');
+log('开始回退演练：拆除预览组装……');
+let removed = null;
+try {
+removed = await callScene('removeAssembly', []);
+} catch (e) {
+error('==== 试跑失败：回退演练调用失败：' + (e && e.message ? e.message : e) + ' ====');
+return;
+}
+if (!removed || !removed.ok) {
+error('==== 试跑失败：回退演练未确认拆除：' + (removed && removed.error ? removed.error : '未知') + ' ====');
+error('请在 Hierarchy 面板人工检查名为 ' + ASSEMBLY_ROOT_NAME + ' 的节点是否残留，手动删除后再重跑试跑。');
+return;
+}
+log('回退演练通过：预览组装已拆除，场景无残留（' + ASSEMBLY_ROOT_NAME + ' 已删除）；Prefab 仍在 Assets 里，不受影响。');
+const wrote = writeTrialPending(report);
+if (!wrote.ok) {
+error('试跑全流程本身通过，但' + wrote.error + '——批量将被拒绝。请检查扩展目录是否可写，修好后重跑试跑。');
+return;
+}
+log('==== 试跑全流程通过：' + TRIAL_NAME + ' Prefab 已生成并校验通过，6 实例摆放与回退演练通过，uuid=' + first.prefabUuid + ' ====');
+log('待确认记录已写入 ' + PENDING_MARKER_FILE + '（这不是批量凭证）。');
+log('脚本校验通过 ≠ 人工确认通过：请按 01-试跑操作步骤.md 第 7 步强制人工检查（在 Creator 内打开 Prefab、确认模型正常显示、确认引用网格正确、截图留证），确认通过后再点菜单“③ 人工确认试跑通过”。试验包到此完成；批量与完整组装请改用正式扩展 v0.4.0（不在本轮）。');
+}
+
+
+async function disassembleRun() { await withLock('disassembleRun', disassembleRunImpl); }
+async function disassembleRunImpl() {
+if (!projectGuard()) { return; }
+let removed = null;
+try {
+removed = await callScene('removeAssembly', []);
+} catch (e) {
+error('拆除失败：调用场景脚本失败：' + (e && e.message ? e.message : e));
+return;
+}
+if (!removed || !removed.ok) {
+error('拆除未确认：' + (removed && removed.error ? removed.error : '未知') + '。请在 Hierarchy 面板人工检查名为 ' + ASSEMBLY_ROOT_NAME + ' 的节点是否残留。');
+return;
+}
+log('==== 预览组装已拆除：' + ASSEMBLY_ROOT_NAME + ' 已删除，场景无残留；Prefab 与 GLB 不受影响。====');
+}
+
+
 exports.methods = {
 trialRun: trialRun,
 disassembleRun: disassembleRun,
@@ -891,7 +977,7 @@
 };
 
 exports.load = function () {
-log('扩展已加载：ylgj-scene-trial v0.1.0（单资产试验包：只做 ground-v4，未在 Windows 实测）');
+log('扩展已加载：ylgj-scene-trial v0.1.1（单资产试验包：只做 ground-v4，未在 Windows 实测）');
 };
 
 exports.unload = function () {
```

### 3.2 package.json 的差异

仅版本号一行：

```diff
-{"author":"Muse",...,"version":"0.1.0"}
+{"author":"Muse",...,"version":"0.1.1"}
```

其余字段（菜单、消息、场景脚本注册、包名、editor `>=3.8.0`）一字未动。
v0.1.0 package.json 的 git blob SHA 为 `b6c931783238d60ee1552a1ab9957e763a83f13b`，
已用 `git hash-object` 核对一致。

### 3.3 修复内容小结

- **补回的四个函数（+86 行，main.js 899 → 985 行）：**
  `trialRun` / `trialRunImpl`（main.js 第 886–952 行）、
  `disassembleRun` / `disassembleRunImpl`（第 954–975 行）。
  函数体从正式扩展 v0.4.0 原样搬回，只按试验包改了三处：
  报错里的文档名 `README-windows.md` → `01-试跑操作步骤.md`、
  菜单号“⑧”→“③”、去掉“然后才能点 ② 批量第 1 批”的后续指引。
- **其余 diff 行：** 三处“88 个实例”硬编码的修正（见 §4）、
  旧文档名引用改为 `01-试跑操作步骤.md` 并标对步骤号、
  `resetAll` 的日志去掉“批量”说法、加载日志版本号改为 v0.1.1。
- **未动：** 正式扩展 v0.4.0 的任何文件；`scene.js`；
  `layout-trial.json`（6 实例未变）；`ground-v4.glb`；测试工程；正式工程。
- `scene.js` 与正式扩展 v0.4.0 的 `scene.js` 逐行比对：**代码完全相同**，
  仅文件头注释不同（试验包版说明只传 6 个实例；另见 §8 的注释遗留）。

### 3.4 调用关系与菜单注册位置

**菜单注册（package.json）：**

```
contributions.menu（4 项，路径 i18n:menu.extension/YLGJ Scene Trial）
  ① "试跑全流程（ground-v4：Prefab＋摆 6 实例＋回退演练）"  → message "trial-run"
  ② "拆除预览组装（回退）"                              → message "disassemble-run"
  ③ "人工确认试跑通过（须先人工检查 Prefab，见 README §2 第 5 步）" → message "confirm-trial"
  ④ "清除试跑标记"                                      → message "reset-all"
contributions.messages
  "trial-run"       → methods ["trialRun"]
  "disassemble-run" → methods ["disassembleRun"]
  "confirm-trial"   → methods ["confirmTrial"]
  "reset-all"       → methods ["resetAll"]
contributions.scene.script → "./scene.js"（场景脚本注册）
```

**方法表（main.js 末尾，exports.methods）：**

```js
exports.methods = {
  trialRun: trialRun,
  disassembleRun: disassembleRun,
  confirmTrial: confirmTrial,
  resetAll: resetAll,
};
```

v0.1.0 的缺陷正在此处：`exports.methods` 引用了 `trialRun` 与
`disassembleRun`，但这两个函数（连同 `trialRunImpl` /
`disassembleRunImpl`）在裁剪时被删掉，模块加载时
`exports.methods = {...}` 求值即抛 `ReferenceError: trialRun is not defined`，
整个扩展加载失败，4 个菜单方法全部不可用。

**调用链：**

```
菜单 ① trial-run
  → trialRun() ── withLock('trialRun', trialRunImpl)
    → trialRunImpl()
      → projectGuard()                    # 登记路径 fail-closed
      → preflightExcludedCheck()          # level1/ 严禁文件检查
      → callScene('ping', [])             # 场景脚本连通性 + 场景名核对
      → runList(['ground-v4'], 'trial')   # 写 last-run.json
        → createOnePrefab('ground-v4')
          → createOnePrefabInner()
            → queryAssetInfo(glbUrl)      # 取 GLB uuid
            → queryAssetInfo(prefabUrl)   # Prefab 已存在则校验后跳过
            → callScene('createModelNode', [glbUuid, name])  # 临时节点
            → sendCreatePrefab(nodeUuid, prefabUrl)  # scene:create-prefab
            → 轮询 asset-db（15 秒，500ms 间隔）+ refresh-asset 再查
            → verifyPrefabFileSafe(name, glbUuid)    # 六项校验
            → cleanupSceneNode(name, nodeUuid)       # 删临时节点
      → assemblePreview()
        → callScene('ping', []) / 场景名核对
        → queryAssetInfo(prefabUrl) × 去重后的资产
        → callScene('placeAssembly', [placements])   # 摆 6 实例
      → 核对 placed === 6
      → callScene('removeAssembly', [])   # 回退演练：拆除组装根节点
      → writeTrialPending(report)         # 写 trial-pending.json

菜单 ② disassemble-run
  → disassembleRun() ── withLock('disassembleRun', disassembleRunImpl)
    → disassembleRunImpl()
      → projectGuard()
      → callScene('removeAssembly', [])

菜单 ③ confirm-trial
  → confirmTrial() ── withLock('confirmTrial', confirmTrialImpl)
    → confirmTrialImpl()
      → projectGuard()
      → readTrialPending()                # 读 trial-pending.json
      → queryAssetInfo(prefabUrl('ground-v4'))  # 核对 Prefab uuid 未变
      → writeTrialMarkerFromPending()     # 写 trial-passed.json
      → unlinkSync(trial-pending.json)    # 删待确认记录

菜单 ④ reset-all
  → resetAll()（同步瞬时操作，不进运行锁）
    → 删固定清单：trial-passed.json、trial-pending.json、
      assemble-last-run.json（试验包无分批标记；存在才删）
```

**运行锁：** `withLock` 统一加锁（`acquireLock` / `releaseLock`），
同一时间只允许一个菜单方法运行；运行中再次点击直接提示等待。
`resetAll` 是同步瞬时操作，不进锁。
注意：`withLock` 只有 `try/finally`，没有 `catch`——
未捕获的抛错由编辑器的消息系统报错，不会产生 `[PrefabAuto]` 行
（见 §8 缺口 1）。

---

## §4 三处“88 个实例”硬编码

### 4.1 逐项对照（v0.1.0 原位置 → v0.1.1 修改后）

**（1）组装完成日志——main.js 原第 339 行**

原文（v0.1.0）：

```js
log('==== 预览组装全部完成：88 个实例全部到位（分层计数见报告）====');
```

修改后（v0.1.1，第 339 行）：

```js
log('==== 预览组装全部完成：' + placed.placed + ' 个实例全部到位（分层计数见报告）====');
```

改法：硬编码 `88` 改为按实际数量 `placed.placed` 打印。

**（2）部分组装警告——main.js 原第 341 行（及下一行）**

原文（v0.1.0，第 341–342 行）：

```js
warn('==== 预览组装部分完成：已摆 ' + placed.placed + ' / 应摆 ' + placements.length + '（共 88 个实例；缺 Prefab 资产：' + (missing.join('、') || '无') + '）====');
warn('部分组装不是失败：已摆的实例可先目视核对；缺的实例待对应批次建好 Prefab 后重跑菜单 ⑥（已摆实例会先拆除重摆，不会重复）。');
```

修改后（v0.1.1，第 341–342 行）：

```js
warn('==== 预览组装部分完成：已摆 ' + placed.placed + ' / 应摆 ' + placements.length + '（共 ' + layout.instances.length + ' 个实例；缺 Prefab 资产：' + (missing.join('、') || '无') + '）====');
warn('部分组装不是失败：已摆的实例可先目视核对；缺的实例是 ground-v4 的 Prefab 未建成，请先解决 Prefab 创建问题再重跑试跑 ①（已摆实例会先拆除重摆，不会重复）。');
```

改法：`共 88 个实例` 改为按布局实际数量 `layout.instances.length` 打印；
“重跑菜单 ⑥”（试验包没有菜单 ⑥）改为
“请先解决 Prefab 创建问题再重跑试跑 ①”。

**（3）两处注释——main.js 原第 211 行与第 267 行**

原文（v0.1.0）：

```js
// ---- 布局数据（扩展内置 layout.json，源自 level1-layout.json 的 88 个运行时实例） ----
// 全部 88 个实例到位，缺一个都只算“部分组装”；④ 组装根节点是单一根，
```

修改后（v0.1.1）：

```js
// ---- 布局数据（扩展内置 layout-trial.json，只有 ground-v4 的 6 个试跑实例） ----
// 全部 6 个实例到位，缺一个都只算“部分组装”；组装根节点是单一根，
```

改法：`88 个运行时实例` → `6 个试跑实例`；
`全部 88 个实例到位` → `全部 6 个实例到位`（并删去抄来的“④”编号）。

### 4.2 全 ZIP 的 "88" grep 处置

对整个 ZIP 暂存目录执行 `grep -rn "88"`，共 12 处命中，原始输出如下：

```
/home/hatch/workspace/goals/yang-liao-ge-jiang-mini-game/hidden_files/trial-run-ground-v4-2026-12-11/ylgj-trial-run-ground-v4-2026-12-11/00-先读-试跑总览与安全须知.md:24:3. 不执行 88 个实例的完整场景组装。
/home/hatch/workspace/goals/yang-liao-ge-jiang-mini-game/hidden_files/trial-run-ground-v4-2026-12-11/ylgj-trial-run-ground-v4-2026-12-11/00-先读-试跑总览与安全须知.md:49:- 另修了从正式扩展抄来的三处硬编码“88 个实例”（试验包只有 6 个）：
/home/hatch/workspace/goals/yang-liao-ge-jiang-mini-game/hidden_files/trial-run-ground-v4-2026-12-11/ylgj-trial-run-ground-v4-2026-12-11/00-先读-试跑总览与安全须知.md:60:- 全文件 grep：已无“88 个实例”、无旧文档名、无菜单 ⑥/⑧ 的引用。
/home/hatch/workspace/goals/yang-liao-ge-jiang-mini-game/hidden_files/trial-run-ground-v4-2026-12-11/ylgj-trial-run-ground-v4-2026-12-11/01-试跑操作步骤.md:337:不证明其余 28 个资产、不证明完整组装（88 实例）、不证明运行时接线。
/home/hatch/workspace/goals/yang-liao-ge-jiang-mini-game/hidden_files/trial-run-ground-v4-2026-12-11/ylgj-trial-run-ground-v4-2026-12-11/02-证据清单-截图与日志.md:69:- 不证明完整组装（88 实例）与运行时接线。
/home/hatch/workspace/goals/yang-liao-ge-jiang-mini-game/hidden_files/trial-run-ground-v4-2026-12-11/ylgj-trial-run-ground-v4-2026-12-11/trial-fix-v011-2026-12-11.md:40:**（2）修掉从正式扩展抄来的三处硬编码“88 个实例”**（试验包只有 6 个）：
/home/hatch/workspace/goals/yang-liao-ge-jiang-mini-game/hidden_files/trial-run-ground-v4-2026-12-11/ylgj-trial-run-ground-v4-2026-12-11/trial-fix-v011-2026-12-11.md:42:- 组装完成日志：`88 个实例全部到位` → 按实际数量打印
/home/hatch/workspace/goals/yang-liao-ge-jiang-mini-game/hidden_files/trial-run-ground-v4-2026-12-11/ylgj-trial-run-ground-v4-2026-12-11/trial-fix-v011-2026-12-11.md:44:- 部分组装警告：`共 88 个实例` → 按布局实际数量打印
/home/hatch/workspace/goals/yang-liao-ge-jiang-mini-game/hidden_files/trial-run-ground-v4-2026-12-11/ylgj-trial-run-ground-v4-2026-12-11/trial-fix-v011-2026-12-11.md:68:- 全文件 grep：已无“88 个实例”、无 `README-windows-trial.md`、
/home/hatch/workspace/goals/yang-liao-ge-jiang-mini-game/hidden_files/trial-run-ground-v4-2026-12-11/ylgj-trial-run-ground-v4-2026-12-11/trial-fix-v011-2026-12-11.md:79:| `ylgj-scene-trial/layout-trial.json`（6 实例） | `0a8f326e1da7c944fbb6c637f6ba807f5f2fa4be685bfa3d0d6f60f80d88b635` |
/home/hatch/workspace/goals/yang-liao-ge-jiang-mini-game/hidden_files/trial-run-ground-v4-2026-12-11/ylgj-trial-run-ground-v4-2026-12-11/checklist-trial.md:101:  不证明完整组装（88 实例）、不证明运行时接线；其余资产须用正式扩展
/home/hatch/workspace/goals/yang-liao-ge-jiang-mini-game/hidden_files/trial-run-ground-v4-2026-12-11/ylgj-trial-run-ground-v4-2026-12-11/manifest-sha256.txt:7:0a8f326e1da7c944fbb6c637f6ba807f5f2fa4be685bfa3d0d6f60f80d88b635  ./ylgj-scene-trial/layout-trial.json
```

处置结论：

| 命中位置 | 性质 | 是否问题 |
|---|---|---|
| `00-先读-试跑总览与安全须知.md` 第 24 行“不执行 88 个实例的完整场景组装” | 边界说明文字 | 否——是本轮禁令的陈述 |
| `00-先读-试跑总览与安全须知.md` 第 49、60 行 | 修复记录的描述文字（“另修了……三处硬编码‘88 个实例’”“已无‘88 个实例’”） | 否——描述性文字 |
| `01-试跑操作步骤.md` 第 337 行“不证明完整组装（88 实例）” | 不证明声明 | 否——是试跑通过范围的限定 |
| `02-证据清单-截图与日志.md` 第 69 行“不证明完整组装（88 实例）” | 不证明声明 | 否——同上 |
| `trial-fix-v011-2026-12-11.md` 第 40、42、44、68 行 | 修复记录的描述文字 | 否——描述性文字 |
| `checklist-trial.md` 第 101 行“不证明完整组装（88 实例）” | 不证明声明 | 否——是判定标准文字 |
| `manifest-sha256.txt` 第 7 行、`trial-fix-v011-2026-12-11.md` 第 79 行 | SHA-256 十六进制串里的子串 `...d88b635`（layout-trial.json 的 SHA） | 否——哈希值本身，无语义 |
| 扩展代码（`main.js`、`scene.js`、`package.json`、`layout-trial.json`） | **0 处命中** | —— |

**口径说明（防误判）：** 00 文档与修复记录里“已无‘88 个实例’”一句，
指的是**扩展代码**里已无“88 个实例”硬编码，不含文档文字。
文档文字里保留“88”是因为要写明“不执行 / 不证明 88 实例完整组装”
这条边界——删掉它反而会丢边界。两者不矛盾。

---

## §5 Node 实际加载验证（完整命令、测试代码与原始输出）

### 5.1 测试代码

文件：`/tmp/trial-v010-load/load-test.js`（12 行）。
原理：给 `Editor` 全局打桩（只提供 `Editor.Project.path` 与
`Editor.Message.request`），然后 `require('./main.js')`，
只测模块能否加载、四个菜单方法是否存在且为函数，不调任何 Creator 接口：

```js
// Node 实际加载验证（Editor 全局打桩，只测加载，不调 Creator 接口）
global.Editor = { Project: { path: 'D:\\桌面文件\\yang-liao-ge-jiang-v2-sheep-test-v1.1.4\\yang-liao-ge-jiang-v2-sheep-test' }, Message: { request: async () => null } };
try {
  const m = require('./main.js');
  console.log('LOAD OK, methods:', Object.keys(m.methods || {}));
  for (const k of ['trialRun','disassembleRun','confirmTrial','resetAll']) {
    if (typeof m.methods[k] !== 'function') throw new Error('method missing: ' + k);
  }
  console.log('ALL 4 METHODS ARE FUNCTIONS');
} catch (e) {
  console.log('LOAD FAILED:', e.constructor.name + ': ' + e.message);
}
```

### 5.2 v0.1.0（仓库原版，坏版）——原始输出

命令：

```
$ cd /tmp/trial-v010-load && node load-test.js
```

原始输出（`/tmp/review-raw/load-v010.txt`）：

```
$ cd /tmp/trial-v010-load && node load-test.js
LOAD FAILED: ReferenceError: trialRun is not defined
exit=0
```

结论：v0.1.0 加载失败，`ReferenceError: trialRun is not defined`，
与缺陷描述一致。上一轮只做 `node --check`（语法检查）查不出这个问题，
因为语法检查不执行模块、不求值 `exports.methods`。

### 5.3 v0.1.1（本 ZIP 副本，修复版）——原始输出

命令：

```
$ cd <staging>/ylgj-scene-trial && node load-test.js
```

原始输出（`/tmp/review-raw/load-v011.txt`）：

```
$ cd ~/workspace/goals/yang-liao-ge-jiang-mini-game/hidden_files/trial-run-ground-v4-2026-12-11/ylgj-trial-run-ground-v4-2026-12-11/ylgj-scene-trial && node load-test.js
LOAD OK, methods: [ 'trialRun', 'disassembleRun', 'confirmTrial', 'resetAll' ]
ALL 4 METHODS ARE FUNCTIONS
exit=0
```

结论：v0.1.1 加载成功，4 个菜单方法
`trialRun` / `disassembleRun` / `confirmTrial` / `resetAll` 全部存在且为函数。

### 5.4 其余验证的原始输出

**语法检查与 JSON 解析**（`/tmp/review-raw/checks.txt`）：

```
$ node --check main.js && node --check scene.js
main.js: OK
scene.js: OK
$ node JSON parse
package.json + layout-trial.json: JSON OK
```

**ZIP 列表**（`/tmp/review-raw/ziplist.txt`）：

```
Archive:  /home/hatch/workspace/goals/yang-liao-ge-jiang-mini-game/files/ylgj-trial-run-ground-v4-2026-12-11.zip
  Length      Date    Time    Name
---------  ---------- -----   ----
        0  2026-12-11 13:15   ylgj-trial-run-ground-v4-2026-12-11/
     8599  2026-12-11 13:14   ylgj-trial-run-ground-v4-2026-12-11/00-先读-试跑总览与安全须知.md
    17824  2026-12-11 13:14   ylgj-trial-run-ground-v4-2026-12-11/01-试跑操作步骤.md
     5423  2026-12-11 13:15   ylgj-trial-run-ground-v4-2026-12-11/02-证据清单-截图与日志.md
     4526  2026-12-11 13:15   ylgj-trial-run-ground-v4-2026-12-11/trial-fix-v011-2026-12-11.md
    10836  2026-12-11 13:15   ylgj-trial-run-ground-v4-2026-12-11/expected-results-trial.md
     7466  2026-12-11 13:15   ylgj-trial-run-ground-v4-2026-12-11/checklist-trial.md
        0  2026-12-11 13:15   ylgj-trial-run-ground-v4-2026-12-11/ylgj-scene-trial/
     1085  2026-12-11 13:15   ylgj-trial-run-ground-v4-2026-12-11/ylgj-scene-trial/package.json
    45261  2026-12-11 13:15   ylgj-trial-run-ground-v4-2026-12-11/ylgj-scene-trial/main.js
    10293  2026-12-11 13:15   ylgj-trial-run-ground-v4-2026-12-11/ylgj-scene-trial/scene.js
     1064  2026-12-11 13:15   ylgj-trial-run-ground-v4-2026-12-11/ylgj-scene-trial/layout-trial.json
      971  2026-12-11 13:15   ylgj-trial-run-ground-v4-2026-12-11/manifest-sha256.txt
---------                     -------
   113348                     13 files
```

**manifest 逐项校验**（解压后 `/tmp/review-raw/manifest-check.txt`）：

```
./00-先读-试跑总览与安全须知.md: OK
./01-试跑操作步骤.md: OK
./02-证据清单-截图与日志.md: OK
./checklist-trial.md: OK
./expected-results-trial.md: OK
./trial-fix-v011-2026-12-11.md: OK
./ylgj-scene-trial/layout-trial.json: OK
./ylgj-scene-trial/main.js: OK
./ylgj-scene-trial/package.json: OK
./ylgj-scene-trial/scene.js: OK
```

**文件大小表**（`/tmp/review-raw/sizes.txt`）：

```
8599 ./00-先读-试跑总览与安全须知.md
17824 ./01-试跑操作步骤.md
5423 ./02-证据清单-截图与日志.md
7466 ./checklist-trial.md
10836 ./expected-results-trial.md
971 ./manifest-sha256.txt
4526 ./trial-fix-v011-2026-12-11.md
1064 ./ylgj-scene-trial/layout-trial.json
45261 ./ylgj-scene-trial/main.js
1085 ./ylgj-scene-trial/package.json
10293 ./ylgj-scene-trial/scene.js
```

### 5.5 验证局限（说清楚，不冒充）

- 以上全部是 **Node 加载与语法验证**，不是 Creator 实测。
  `scene:create-prefab` 在 3.8.6 上是否生效、GLB 的真实 `.meta` 结构、
  场景脚本桥接、Windows 测试工程的实际状态，全部待 Windows 试跑揭示。
- 桩 `Editor` 只提供 `Project.path` 与 `Message.request`；
  加载测试不调用任何 Creator 接口，不证明编辑器内行为。

---

## §6 自动拆除回退的执行顺序与分阶段失败处理

### 6.1 执行顺序（菜单 ① 试跑全流程）

```
1. projectGuard()                    # 登记路径校验（fail-closed）
2. preflightExcludedCheck()          # level1/ 严禁文件检查
3. callScene('ping')                 # 场景脚本连通性 + 场景名核对
4. runList(['ground-v4'], 'trial')  # Prefab 创建（见 6.2）
5. assemblePreview()                # 摆 6 实例（见 6.3）
6. 核对 placed === 6
7. callScene('removeAssembly')      # 回退演练：拆除组装根节点
8. writeTrialPending(report)        # 写 trial-pending.json
9. （人工）第 7 步强制人工检查 → 菜单 ③ 确认 → 写 trial-passed.json
10.（人工）第 9 步保存（Ctrl+S）→ 关闭 Creator → 重开验证
```

### 6.2 Prefab 创建失败（createOnePrefabInner 的 6 个步骤，任一失败）

| 步骤 | 失败时 | 临时节点 | Prefab 文件 | 试跑结果 |
|---|---|---|---|---|
| (1) 取 GLB uuid（asset-db 查不到） | 报错“找不到 GLB”，返回失败 | 未创建，无残留 | 不存在 | 停止，不写待确认记录 |
| (2) Prefab 已存在但校验失败 | 报错“Prefab 已存在但文件校验失败”，返回失败 | 未创建，无残留 | **留在磁盘上**（见下） | 停止，不写待确认记录 |
| (3) 临时节点创建失败（createModelNode 失败 / 抛错） | 报错，返回失败 | 未创建成功，无残留 | 不存在 | 停止 |
| (4) 发送 scene:create-prefab 失败 | 报错，返回失败 | `cleanupSceneNode` 清理 | 不存在 | 停止 |
| (5) 轮询超时（15 秒未生成） | 报错“超时”，返回失败 | `cleanupSceneNode` 清理 | 不存在（编辑器未生成） | 停止 |
| (6) Prefab 文件校验失败（六项校验任一不过 / 无法判定） | 报错，返回失败 | `cleanupSceneNode` 清理 | **留在磁盘上**（见下） | 停止 |

**临时节点清理的双保险：** 内层失败路径在步骤 (4)(5)(6) 显式调
`cleanupSceneNode`；外层 `createOnePrefab` 的 `catch` 用
`ctx.nodeUuid` 再清理一次。`cleanupSceneNode` 本身失败时只记 warn，
并提示人工在 Hierarchy 删除名为 `ground-v4` 的节点——
此时临时节点**可能残留**，须人工处理（操作说明第 10 步）。

**Prefab 文件会留在磁盘上的两种情况（必须写明）：**

- 步骤 (6) 校验失败：Prefab 文件已由编辑器生成，但内容不合格，
  扩展**从不自动删除 Prefab 文件**，它会留在
  `assets/resources/level1/ground-v4.prefab`。
- 步骤 (2) 已存在坏 Prefab：同上，坏 Prefab 留在原处。
- 后果：重跑试跑会在步骤 (2)“Prefab 已存在但校验失败”处再次停下，
  直到用户按操作说明第 10 步**人工删除**该 Prefab 文件后重跑。
  这一点操作说明的失败表里已写明。

**Prefab 从不被覆盖：** 已存在且校验通过 → 跳过创建（`skipped: true`）；
已存在但校验失败 → 报错停下。两种情况都不写文件、不覆盖。

### 6.3 摆放失败（assemblePreview / placeAssembly）

- `placeAssembly`（scene.js）逐实例执行：单个实例加载或实例化失败时，
  记入 `errors` 并 `continue` 摆其余实例，最后返回
  `{ ok: true, placed, expected, layerCounts, errors }`
  （注意：`ok: true` 只表示“调用本身完成”，不表示“全部摆好”；
  是否完整由主进程按 `placed` 数量判定）。
- `assemblePreview`（main.js）算 `ok = placed === placements.length
  && missing.length === 0`；缺 Prefab 的实例留空，不冒充已摆好。
- `trialRunImpl` 核对 `asm.placed !== 6` 时：
  报错“试跑失败：ground-v4 实例应摆 6 个，实际摆了 N 个”，
  并**主动调 `callScene('removeAssembly')` 拆除**（try/catch 包裹，
  拆除失败只记注释“拆除失败不致命，人工检查”，不掩盖原失败）。
- **`assemblePreview` 本身返回错误时（无 `placed` 数字）不尝试拆除。**
  此时返回错误的情况只有：布局读不到、场景脚本无响应、没有打开的场景、
  当前场景不是预览场景、`placeAssembly` 调用抛错或返回 `!ok`。
  前四种情况什么都没摆；最后一种（`placeAssembly` 中途抛错）本身极不可能——
  逐实例错误都被 `try/catch` 记入 `errors` 继续执行，
  只有 `new Node` / `setParent` 等引擎级抛错才会中途抛——
  万一发生，组装根节点（含已摆实例）**会残留**，须人工删除
  `Level1_Assembly_Preview`，且**不得带着残留保存场景**
  （操作说明第 10 步有人工删除步骤）。

### 6.4 拆除失败（回退演练 / 菜单 ②）

- `removeAssembly`（scene.js）：删根节点后复查
  `scene.getChildByName(ASSEMBLY_ROOT_NAME)`，仍能查到则返回
  `{ ok: false, error: '组装根节点删除后仍能查到……请人工检查 Hierarchy' }`。
- 拆除失败时 `trialRunImpl` 报错“试跑失败：回退演练未确认拆除”，
  不写待确认记录；根节点**残留**在预览场景里，
  用户须人工删除或用第 1 步的备份恢复。
- 菜单 ② `disassembleRun` 同样：拆除未确认即报错，不声称已拆除。

### 6.5 保存失败

- **扩展全文件 grep 确认：0 处 `save` 调用**（main.js 与 scene.js，
  大小写不敏感 grep 均为 0 行）。扩展从不自动保存场景，
  也不写任何 `.prefab` / `.scene` / `.meta` 文件。
- 保存完全由用户在操作说明第 9 步手动做（Ctrl+S），
  且操作说明要求**先确认 Hierarchy 无残留再保存**。
- “保存失败”在本轮的含义只能是用户手动保存时编辑器报错或提示未保存改动：
  此时不要强行保存带残留的场景——先按第 10 步清理残留，
  清理不了就用第 1 步的备份整个恢复。

### 6.6 自动拆除不是备份的替代品（必须说清）

- 自动拆除（回退演练 / 菜单 ②）只做一件事：
  删除预览场景里的组装根节点 `Level1_Assembly_Preview`
  （含 6 个分层父节点与已摆实例）与创建 Prefab 时的临时节点。
- 它**不做**以下任何事：
  - 不恢复已删除或已坏的 Prefab 文件（扩展从不自动删 Prefab，见 6.2）；
  - 不撤销已经保存的场景（扩展从不自动保存，但用户一旦 Ctrl+S 保存了
    带残留的场景，拆除无法把已保存文件变回去）；
  - 不恢复任何文件（不读备份、不做版本回退）。
- **唯一真正的恢复手段是操作说明第 1 步的整文件夹备份。**
  出大问题时：关 Creator → 删测试工程文件夹 → 把备份复制回来改回原名。
  试跑通过与否，都不改变“先备份再动手”这一条。

---

## §7 安全扫描

### 7.1 main.js 全部 fs / 文件操作清单（按行号，程序扫描）

| 行 | 所在函数 | 调用 | 说明 |
|---:|---|---|---|
| 218 | `readLayout` | `fs.readFileSync` | 读布局：layout-trial.json（__dirname 内） |
| 245 | `preflightExcludedCheck` | `fs.readdirSync` | 读目录名：assets/resources/level1/（仅比对文件名，不读内容） |
| 395 | `checkGlbFile` | `fs.existsSync` | 查存在：GLB 文件 |
| 400 | `checkGlbFile` | `fs.readFileSync` | 读 GLB 文件头（12 字节校验） |
| 426 | `readAndValidateGlbMeta` | `fs.existsSync` | 查存在：.glb.meta 文件 |
| 431 | `readAndValidateGlbMeta` | `fs.readFileSync` | 读 .glb.meta 文件 |
| 539 | `verifyPrefabFile` | `fs.existsSync` | 查存在：.prefab 文件 |
| 544 | `verifyPrefabFile` | `fs.readFileSync` | 读 .prefab 文件 |
| 766 | `runList` | `fs.writeFileSync` | 写报告：__dirname/last-run.json |
| 784 | `writeTrialPending` | `fs.writeFileSync` | 写待确认记录：__dirname/trial-pending.json |
| 793 | `readTrialPending` | `fs.existsSync` | 查存在：trial-pending.json |
| 795 | `readTrialPending` | `fs.readFileSync` | 读 trial-pending.json |
| 812 | `writeTrialMarkerFromPending` | `fs.writeFileSync` | 写试跑标记：__dirname/trial-passed.json |
| 821 | `readTrialMarker` | `fs.existsSync` | 查存在：trial-passed.json |
| 823 | `readTrialMarker` | `fs.readFileSync` | 读 trial-passed.json |
| 856 | `confirmTrialImpl` | `fs.unlinkSync` | 删待确认记录：__dirname/trial-pending.json（人工确认时） |
| 871 | `resetAll` | `fs.existsSync` | 查存在：标记文件（resetAll 固定清单） |
| 872 | `resetAll` | `fs.unlinkSync` | 删标记文件（resetAll 固定清单） |

`scene.js`：**无任何 fs 调用**（程序扫描 0 处；只 `require('cc')` 与 `require('path')`）。

### 7.2 读操作（5 类，全部是目标文件）

| 读什么 | 位置 | 路径来源 | 是否越界 |
|---|---|---|---|
| `layout-trial.json` | main.js:218 | `path.join(__dirname, ...)`（扩展目录内） | 否 |
| `assets/resources/level1/` 的目录名 | main.js:245（`readdirSync`） | `path.join(Editor.Project.path, 'assets', 'resources', 'level1')` | 否——只列文件名比对，**不读文件内容**，不递归 |
| GLB 文件头 | main.js:395–400 | `path.join(Editor.Project.path, 'assets', 'resources', 'level1', name + '.glb')` | 否 |
| `.glb.meta` 文件 | main.js:426–431 | 同上，`name + '.glb.meta'` | 否 |
| `.prefab` 文件 | main.js:539–544 | 同上，`name + '.prefab'` | 否 |
| `trial-pending.json` / `trial-passed.json` | main.js:793–795、821–823 | `path.join(__dirname, ...)`（扩展目录内） | 否 |

路径全部由 `Editor.Project.path` + 固定相对路径，或 `__dirname` 拼接；
**无项目外路径**，无绝对路径常量（除登记的工程路径白名单本身），
无环境变量、无用户输入拼接路径。

### 7.3 写操作（仅 3 处，全部在扩展目录内）

| 写什么 | 位置 | 路径 |
|---|---|---|
| `last-run.json`（运行报告） | main.js:766 | `path.join(__dirname, REPORT_FILE)` |
| `trial-pending.json`（待确认记录） | main.js:784 | `path.join(__dirname, PENDING_MARKER_FILE)` |
| `trial-passed.json`（试跑标记） | main.js:812 | `path.join(__dirname, MARKER_FILE)` |

三处全部写到 `__dirname`（扩展目录 `extensions/ylgj-scene-trial/` 内），
**不进 `assets/`**，不写任何用户文件，不写 `.prefab` / `.scene` /
`.meta`，不写 UUID。写失败时只记 warn / 返回失败对象，不抛错。

### 7.4 删除操作（仅 2 处，全部是标记文件）

| 删什么 | 位置 | 说明 |
|---|---|---|
| `trial-pending.json` | main.js:856（`confirmTrialImpl`） | 人工确认通过后删待确认记录；删失败只记 warn，不影响凭证 |
| 固定清单：`trial-passed.json`、`trial-pending.json`、`assemble-last-run.json` | main.js:871–872（`resetAll`） | 存在才删；删失败记 error；清单是写死的三个文件名，不删别的 |

**扩展从不删除用户文件：** 不删 Prefab、不删 GLB、不删场景文件、
不删任何 `assets/` 下的文件。场景节点的删除只通过场景脚本
（`removeNode` / `removeAssembly`），且 `removeNode` 按 uuid 查找、
同名但 uuid 不符时**绝不删除**（防误删用户节点）。

### 7.5 其他扫描结果

- **保存调用：** main.js 与 scene.js 大小写不敏感 grep `save` 均为
  0 行——扩展从不自动保存场景或任何文件。
- **网络 / 进程 / 动态执行：** grep
  `http|fetch|XMLHttpRequest|child_process|execSync|spawn|eval|Function(`
  在两个文件均为 0 行——无网络请求、无子进程、无动态执行。
- **Prefab 创建：** 走编辑器自身接口 `scene:create-prefab`
 （`Editor.Ipc.sendToPanel('scene', 'scene:create-prefab', ...)`，
  不可用时走 `Editor.Message.send('scene', 'create-prefab', ...)`），
  不是直接写文件；成败由 asset-db 轮询 + 六项文件校验判定，不轻信发送成功。
- **已存在 Prefab 的处理：** 校验通过则跳过、从不覆盖；
  校验失败则报错停下、从不覆盖也不自动删除（见 §6.2）。
- **排除检查的范围：** `preflightExcludedCheck` 只
  `readdirSync` 一个目录 `assets/resources/level1/` 并逐个比对文件名，
  无递归扫描、无全工程扫描、无文件内容读取。
- **路径白名单：** `projectGuard` 只认登记的完整绝对路径
  `D:\桌面文件\yang-liao-ge-jiang-v2-sheep-test-v1.1.4\yang-liao-ge-jiang-v2-sheep-test`，
  fail-closed（路径为空 / 无法规范化 / 不匹配一律拒绝）。
  该登记值可能已变——操作说明第 0 步要求用户先核对实际路径，
  不符就停、不得自行改白名单。
- **编辑器消息调用：** `asset-db` 的 `query-asset-info`（只读）与
  `refresh-asset`（刷新）；`scene` 的 `execute-scene-script`
 （ping / createModelNode / removeNode / placeAssembly /
  removeAssembly / verifyAssembly）。无其他消息。

---

## §8 第 0–10 步操作说明核对

核对依据：`01-试跑操作步骤.md`（本 ZIP 内）。
逐项结论：备份、路径核对、失败停止条件、恢复方法**基本齐全**，
但发现 3 处缺口与 3 处代码文字遗留，如实列出如下。

### 8.1 逐项核对表

| 步骤 | 备份 | 路径核对 | 失败停止条件 | 恢复方法 | 结论 |
|---|---|---|---|---|---|
| 第 0 步：核对实际测试工程路径 | —（备份在第 1 步） | 有：逐字比对登记路径，不符即停、不改白名单；正式工程路径明文列出、绝对不要打开 | 有：路径不一样 / 找不到工程 / 看到正式工程 → 全部停下 | 有：把实际路径发回，等更新登记值并重新审核 | 齐全 |
| 第 1 步：备份整个测试工程文件夹 | 有：整文件夹复制到别的盘、改带日期名、核对大小与 `ground-v4.glb` 在位 | — | 有：复制没完成或出错 → 重新复制，不在没备份时继续 | 有：本步的备份就是第 10 步整文件夹恢复的来源 | 齐全 |
| 第 2 步：前置检查 | —（第 1 步已做） | 有：标题栏路径须是登记路径；`ground-v4.glb` 在 `level1/` 内、981,984 字节；严禁文件不在 | 有：GLB 不在 / 有严禁文件 / 标题栏路径不对 → 停下 | 有：找到 GLB 再试 / 人工移出严禁文件 / 回第 0 步重核 | **有缺口（见 8.2 缺口 2）** |
| 第 3 步：新建预览场景 | — | 有：保存位置 `assets`、文件名 `level1-assembly-preview` | 有：保存位置不对 / 场景已有别的节点 → 删掉重建 | 有：删掉重建 | 齐全 |
| 第 4 步：安装试验扩展 | — | 有：文件夹放 `<测试工程>\extensions\ylgj-scene-trial\`、4 个文件齐全 | 有：菜单没出现 / Console 红色报错 → 记原话停下反馈，不改代码硬试 | 有：核对位置与文件、确认启用、重启编辑器 | 齐全 |
| 第 5 步：打开预览场景 + Console | — | 有：双击 `level1-assembly-preview.scene` 打开 | 有：打开的不是预览场景 → 重新打开 | 有：重新打开预览场景 | 齐全 |
| 第 6 步：点菜单 ① 跑试跑 | — | —（第 0/2/5 步已核对） | 有：13 行失败对照表（路径拒绝、场景脚本无响应、场景不对、GLB 找不到、严禁文件、节点创建失败、超时、Prefab 校验失败、无法判定、GLB 文件头、实例数不对、回退未确认、运行中提示） | 有：每行对应处理（回第 0 步 / 移出文件 / 第 10 步删坏 Prefab / 全手动回退 / 拆除后重跑） | **有缺口（见 8.2 缺口 1）** |
| 第 7 步：强制人工检查 | — | — | 有：Prefab 打不开 / 模型缺失 / 红色报错 → 按第 10 步删 Prefab 后重跑；不把坏的当成通过 | 有：第 10 步删 Prefab | 齐全 |
| 第 8 步：点菜单 ③ 人工确认 | — | — | 有：无待确认记录 / Prefab 不存在或 uuid 已变 → 重跑第 6 步；并明文“点 ③ 之前任何人不得声称试跑已通过” | 有：重跑第 6 步 | 齐全 |
| 第 9 步：保存、关闭、重开验证 | —（第 1 步备份仍是恢复来源） | 有：重开后再次确认标题栏路径是登记路径 | 有：Prefab 消失或打不开 → 留证反馈、按第 10 步用备份恢复 | 有：第 10 步整文件夹恢复 | **有缺口（见 8.2 缺口 3）** |
| 第 10 步：拆除与恢复 | —（用第 1 步备份） | — | 有：拆除未确认 / 坏 Prefab / 临时节点残留 → 各有处理 | 有：菜单 ② 拆除、人工删坏 Prefab、人工删临时节点、清标记（菜单 ④）、整文件夹恢复、全手动创建 | 齐全 |

### 8.2 已发现的缺口（不要藏）

**缺口 1——点了菜单 ① 但 Console 完全没有新日志的情况未覆盖。**

- 事实：`withLock` 只有 `try/finally`，没有 `catch`
  （main.js 第 91–98 行）。`trialRunImpl` 内未捕获的抛错
  （例如某一步既不在 `try/catch` 内、又不在各函数的失败分支里）
  会直接 reject，编辑器的消息系统会报错，但不会产生任何
  `[PrefabAuto]` 行。
- 操作说明第 6 步的失败表覆盖了 13 种“有日志”的情况，
  但没有“点了菜单、等了几秒、Console 完全没有新日志”这一行。
- 建议补一行：等 5 秒仍无日志 → 先看扩展是否仍显示已启用、
  Console 过滤框是否把 `[PrefabAuto]` 过滤掉了、重启 Creator 再点一次；
  仍无日志则把现象与扩展管理器状态记下来反馈，不要重复点击。
- 严重程度：低（触发概率低；各关键步骤都有自己的 `try/catch` 与失败分支，
  能走到未捕获抛错的路径很少）。但须补齐，否则用户遇到时会无所适从。

**缺口 2——第 2 步 GLB 大小检查只写了“应该看到”，没写大小不符时怎么办。**

- 事实：第 2 步要求 `ground-v4.glb` 大小是 981,984 字节，
  失败处理只写了“GLB 不在 → 停下”。如果文件在、但大小不是 981,984 字节
  （例如 Windows 测试工程里的 GLB 副本与 Linux 副本不一致），
  用户没有明确指令。
- 建议补一行：大小不符 → 停下，把实际大小与文件来源发回核对，
  不要用大小不符的 GLB 继续跑。
- 严重程度：低（Windows 测试工程的 GLB 应与 Linux 副本同源；
  即便不符，停下核对也是 fail-closed 的安全行为）。

**缺口 3——第 9 步“确认第一关游戏场景未被改动”没有给具体方法。**

- 事实：第 9 步第 6 项只写“不要打开它去改，只确认它的文件没有被试验包碰过；
  如不放心，对照第 1 步的备份”，没有说具体怎么比对。
- 建议补具体方法：对照第 1 步备份，比对
  `assets/level1-first-stubborn.scene`（或实际的第一关场景文件）的
  修改时间；修改时间变了、或不放心，就用备份里的同名文件逐字节比对
  （或直接用备份恢复后重跑一次确认）。
- 严重程度：低（试验包的场景名守卫保证组装只在预览场景进行，
  游戏场景理论上碰不到；但“确认未被改动”应有可操作方法，不能只凭感觉）。

**已知局限（不是缺口，已如实写明）：**

- 6 实例中途目视窗口只有几秒：试跑全流程是自动的，
  摆好 6 个地面块、核对完就自动拆除回退。操作说明第 6 步已如实写明
  “来得及就截一张图，来不及也不要紧——日志与 `last-run.json` 就是证据，
  不要为了看一眼反复重跑”。这是自动化流程的固有限制，不是说明遗漏。

### 8.3 代码文字遗留（非功能问题，建议 v0.1.2 修）

以下三处只影响文字，不影响功能；本轮不改代码（改了会变 SHA，
破坏已交付 ZIP 的核对链），建议 v0.1.2 一并修：

1. **main.js 第 945 行**（`trialRunImpl` 里写待确认记录失败的日志）：
   仍说“批量将被拒绝”——这是正式扩展的措辞。试验包没有批量；
   实际后果是菜单 ③ 会因无待确认记录而拒绝。
   建议改为“人工确认将被拒绝（无待确认记录）”。
2. **main.js 第 830 行注释**：仍写“v0.4.0 菜单（9 项）：
   ① 试跑全流程 ②③④⑤ 分批 Prefab ⑥ 组装预览 ⑦ 拆除回退”——
   这是正式扩展的菜单说明，试验包只有 4 个菜单。注释本身无功能影响，
   但会让读代码的人误以为试验包有 9 个菜单。
3. **scene.js 第 12 行注释**：仍引用 `README-windows-trial.md`
   （旧文档，已被 `01-试跑操作步骤.md` 取代，不在 ZIP 里）。
   建议改为 `01-试跑操作步骤.md`。
   同一问题在 main.js 里已修完（diff 见 §3），只剩 scene.js 这一处。

---

## 自查

- 嵌入的 `main.js` 为 985 行、`scene.js` 为 250 行（脚本断言通过）。
- §1 表格的 SHA 与 `manifest-sha256.txt` 一致（脚本从 manifest 读入，
  大小与 `stat` 核对一致）。
- §3 的 diff 与 `/tmp/trial-v010/main.diff` 逐字一致（脚本直接读入）。
- §5 的测试代码与原始输出由脚本从 `/tmp/trial-v010-load/load-test.js`
  与 `/tmp/review-raw/` 直接读入，未手打复制。
- §7 的 fs 清单由脚本扫描 `main.js` / `scene.js` 生成；
  `save`（大小写不敏感）与网络 / 进程 / 动态执行 grep 均为 0 行。
- §8 的缺口逐项对照 `01-试跑操作步骤.md` 原文核对（第 6 步失败表、
  第 2 步大小检查、第 9 步游戏场景确认），不是凭印象写的。
- 本轮未推送公开仓库、未发布 Release、未修改任何代码、
  未安装扩展、未执行任何 Creator 操作。
