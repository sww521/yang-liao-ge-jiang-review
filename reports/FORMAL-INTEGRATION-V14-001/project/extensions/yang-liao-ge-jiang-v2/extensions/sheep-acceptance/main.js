// main.js — 蓬松羊 V2.0 一键验收扩展（主进程）
// 版本：sheep-acceptance v1.1.1（与 Node 检查器 tools/acceptance 同一版本号）
// v1.1.0 修正（ChatGPT 独立审查 v1.0.0 Diff 后）：
//   ① E3 改精确匹配（废弃 indexOf 包含匹配；输出实际/缺失/重复/多余四类清单）；
//   ② E6 改三层区分（容器 Sheep 节点 / SheepView 组件 / 运行时模型实例；
//      容器无 SkeletalAnimation 是预期状态，不判失败；严禁添加组件）；
//   ③ R1 改逐骨骼采样判定（scene.js v1.1.0 逐根骨骼 position/rotation/scale；
//      采样异常标失败/尚未验证，不判通过；逐骨骼原始数据写入报告 JSON）。
// v1.1.1 修正（ChatGPT 独立复审 v1.1.0 Diff 后）：
//   ① E6a 缺失 Sheep 节点时不再判通过：evaluateE6 新增 sceneState 显式输入
//      （'loaded' 场景已加载且要求 Sheep / 'not-loaded' 场景未加载 / 'unknown' 无法确定；
//      未提供按 'unknown' 处理），场景已加载但无 Sheep 节点判失败，场景未加载或
//      无法确定标尚未验证；节点不存在 ≠ 节点是空容器；
//   ② 动画采样时刻 3 点 → 5 点（0%/25%/50%/75%/100%，scene.js）。
//      抽样不能替代完整动画视觉验收（见 scene.js 注释、技术方案、检测报告）。
// 运行环境：Cocos Creator 3.8.6 编辑器主进程（Node.js）。
// 只读铁律：除写检测报告文件（tools/acceptance/out/）外，不写任何工程文件；
// 不写场景、不改资源、不加组件、不删文件、不创建/修改/删除.meta。
// 本文件只在 Windows 端 Creator 内运行，本机无 Creator，未实测——见技术方案 U2。

'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const TOOL_VERSION = '1.1.1';
const TOOL_NAME = 'sheep-acceptance';
const GLB_URL = 'db://assets/resources/sheep/fluffy-sheep-v2.glb';
const GLB_REL = 'assets/resources/sheep/fluffy-sheep-v2.glb';
const EXPECTED_SHA256 = '96e75c594c38ae778f6a0aae687806dcdea12fda029620681d0ae64e868a316d';
const EXPECTED_SIZE = 415784;
const EXPECTED_CLIPS = ['idle', 'charge', 'sprint', 'landing', 'respawn_sheepish', 'intro'];
const EXPECTED_TOP_NODES = ['Game', 'Sheep', 'LevelRoot', 'MainCamera', 'UICamera', 'MainLight', 'Canvas'];

function stamp() {
const d = new Date(Date.now() + 8 * 3600 * 1000); // UTC+8
const p = (n) => String(n).padStart(2, '0');
return `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}-${p(d.getUTCHours())}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())}`;
}

function shanghaiString() {
const d = new Date(Date.now() + 8 * 3600 * 1000);
const p = (n) => String(n).padStart(2, '0');
return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())}`;
}

function sha256File(file) {
return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

// dump 数据里的属性可能是 { value:...} 或直接值，统一取值。
function propVal(p) {
if (p && typeof p === 'object' && 'value' in p) return p.value;
return p;
}

function compTypeName(c) {
if (!c || typeof c!== 'object') return String(c);
if (typeof c.__type__ === 'string') return c.__type__;
const v = c.value;
if (v && typeof v === 'object' && typeof v.name === 'string') return v.name;
return '(未知组件)';
}

// ---- 纯函数：E3 动画剪辑名精确匹配（不依赖 Editor，可在 Node 下单元测试） ----
// 规则：先按子资源类型/键名含 'AnimationClip' 识别剪辑子资源，再取其键的最后一段
// 路径（'a/b/idle' → 'idle'）与预期名全等比较（大小写敏感）。
// indexOf 包含匹配已废弃：'idle_loop'、'Idle'、'charge2'、'intro_v2' 的最后一段
// 都不等于预期名，不得算作匹配，须进“多余名称”。
// 返回：{ clipKeys: [子资源键], actual: [实际名称], missing: [缺失名称],
//         duplicates: [重复名称], extra: [多余名称] }。
function matchClipNames(subAssets, expectedClips) {
const keys = Object.keys(subAssets || {});
const clipKeys = keys.filter((k) => {
const t = subAssets[k] && subAssets[k].type ? String(subAssets[k].type) : '';
return /AnimationClip/i.test(t) || /AnimationClip/i.test(k);
});
const lastSeg = (k) => { const parts = String(k).split('/'); return parts[parts.length - 1]; };
const actual = clipKeys.map(lastSeg);
const missing = expectedClips.filter((c) => !actual.includes(c));
const seen = new Map();
const duplicates = [];
for (const n of actual) {
seen.set(n, (seen.get(n) || 0) + 1);
if (seen.get(n) === 2) duplicates.push(n);
}
const extra = [...new Set(actual.filter((n) => !expectedClips.includes(n)))];
return { clipKeys, actual, missing, duplicates, extra };
}

// E3 判定规则：缺失或重复 → 失败；仅多余 → 警告；其余 → 通过。
function e3Verdict(m) {
if (m.missing.length > 0 || m.duplicates.length > 0) return '失败';
if (m.extra.length > 0) return '警告';
return '通过';
}

// ---- 纯函数：E6 三层组件检查（不依赖 Editor，可在 Node 下单元测试） ----
// 架构事实（SheepView.ts / GameBootstrap.ts）：
//   ① 场景容器 Sheep 节点是空节点，编辑器里本来就没有 SkeletalAnimation；
//   ② SheepView 由 GameBootstrap.onLoad 运行时 addComponent，静态 dump 里不存在是预期状态；
//   ③ SkeletalAnimation 只可能出现在运行时动态实例化的模型节点（FluffySheepModel）上。
// 输入：sheepNode——场景树 dump 里的 Sheep 节点（或 null）；
//       runtimeModel——场景树 dump 里 Sheep 子树下的运行时模型实例节点（名 FluffySheepModel，或 null）；
//       sceneState——显式输入，区分“场景已加载且要求有 Sheep”与“场景未加载/无法确定”：
//         'loaded'（场景已加载，第一关场景要求存在 Sheep 容器节点，E5 顶层节点清单含 Sheep）；
//         'not-loaded'（场景尚未加载）；'unknown'（无法确定场景是否已加载/是否要求 Sheep）。
//         缺失或非法值一律按 'unknown' 处理，并在 detail 中说明，不得靠猜测或默认值蒙混。
//         v1.1.1 修正（ChatGPT 复审 v1.1.0）：节点不存在 ≠ 节点是空容器。
//         v1.1.0 的 `if (!sheepNode) 直接返回 E6a 通过` 是错误的，已废弃。
// 返回：[{ id: 'E6a'|'E6b'|'E6c', name, status, detail }]。
// 判定铁律：容器无 SkeletalAnimation 不判失败；严禁添加组件（本函数与本文件全篇
// 无任何 addComponent 调用，见专项测试 sweep-v2-acceptance.mjs 的源码扫查项）。
function findCompInSubtree(dumpNode, re) {
const walk = (n) => {
if (!n) return null;
const comps = Array.isArray(n.__comps__) ? n.__comps__.map(compTypeName) : [];
for (const c of comps) {
if (re.test(c)) return { nodeName: propVal(n.name) || '(未命名)' };
}
const children = Array.isArray(n.children) ? n.children : [];
for (const ch of children) {
const hit = walk(ch);
if (hit) return hit;
}
return null;
};
return walk(dumpNode);
}

function evaluateE6({ sheepNode, runtimeModel, sceneState }) {
const out = [];
const compNames = (n) => (n && Array.isArray(n.__comps__) ? n.__comps__.map(compTypeName) : []);
// sceneState 归一化：只认 'loaded' / 'not-loaded' / 'unknown' 三个显式值；
// 缺失或非法值按 'unknown' 处理，并在 detail 中写明，不得猜测。
const st = (sceneState === 'loaded' || sceneState === 'not-loaded' || sceneState === 'unknown') ? sceneState : 'unknown';
const sceneStateNote = sceneState ? '' : '（调用方未提供 sceneState，按 unknown 处理）';
// E6a：场景容器 Sheep 节点
// v1.1.1 修正：节点不存在 ≠ 节点是空容器，禁止把“无 Sheep 节点”解释为“容器是空节点”而判通过。
//   - 容器存在、无 SkeletalAnimation → 通过（预期状态，v1.1.0 结论保留）；
//   - 容器存在、有 SkeletalAnimation → 警告（疑似手动添加，工具不删除）；
//   - 容器不存在 + 场景已加载且要求 Sheep（sceneState='loaded'）→ 失败；
//   - 容器不存在 + 场景未加载/无法确定 → 尚未验证。
if (!sheepNode) {
if (st === 'loaded') {
out.push({ id: 'E6a', name: '组件 ① 场景容器 Sheep 节点', status: '失败',
detail: '场景已加载且第一关场景要求存在 Sheep 容器节点（E5 顶层节点清单含 Sheep），但场景树里找不到 Sheep 节点。节点不存在 ≠ 节点是空容器：空容器是“节点存在、组件为空”，缺失是“节点本身不存在”——请检查场景文件是否被删改、或是否打开了错误的场景；工具不恢复场景。' });
} else {
out.push({ id: 'E6a', name: '组件 ① 场景容器 Sheep 节点', status: '尚未验证',
detail: `场景里无 Sheep 节点，但当前无法判断缺失是场景问题还是场景未加载（sceneState='${st}'${sceneStateNote}）。不得把节点不存在解释为节点是空容器；请先打开第一关场景再运行验收。` });
}
} else {
const comps = compNames(sheepNode);
const hasSkel = comps.some((c) => /SkeletalAnimation/i.test(c));
out.push({ id: 'E6a', name: '组件 ① 场景容器 Sheep 节点', status: hasSkel ? '警告' : '通过',
detail: hasSkel
? `容器 Sheep 节点上发现 SkeletalAnimation（非预期：容器本是空节点，疑似手动添加，请人工核对来源；工具不删除、不改动）。节点组件：${comps.join('、')}`
: `容器 Sheep 节点组件：${comps.join('、') || '无'}；无 SkeletalAnimation——预期状态（容器是空节点，SkeletalAnimation 只可能出现在运行时动态实例化的模型子节点上，见 SheepView.attachModel），不判失败。` });
}
// E6b：SheepView 组件（运行时由 GameBootstrap 添加）
const hasSheepView = sheepNode
? compNames(sheepNode).some((c) => /(^|[./])SheepView$/i.test(c))
: false;
out.push({ id: 'E6b', name: '组件 ② SheepView 组件', status: hasSheepView ? '通过' : '尚未验证',
detail: hasSheepView
? 'Sheep 节点上已见 SheepView 组件（编辑器里手动挂载或已运行过，须人工确认来源）。'
: (sheepNode
? '静态 dump 里 Sheep 节点上无 SheepView——预期状态：SheepView 由 GameBootstrap.onLoad 运行时 addComponent（GameBootstrap.ts），静态检查无法观测；代码依据由 A 级 S16 核对 GameBootstrap.ts 与 SheepView.ts；须预览运行时确认 SheepView 已挂上且模型已加载。'
: '场景里无 Sheep 节点，无法检查 SheepView 组件（节点缺失问题见 E6a）；SheepView 由 GameBootstrap.onLoad 运行时 addComponent（GameBootstrap.ts），须先确认 Sheep 节点存在、再在预览运行时确认 SheepView 已挂上且模型已加载。') });
// E6c：运行时动态实例化模型节点
if (!runtimeModel) {
out.push({ id: 'E6c', name: '组件 ③ 运行时动态实例化模型节点', status: '尚未验证',
detail: '编辑器静态检查无法取得运行时模型实例：模型由 SheepView.loadModel 经 resources.load 异步加载、instantiate 后挂在 Sheep 节点下（实例名 FluffySheepModel）；须在预览运行时检查实例及其子节点上的 SkeletalAnimation。' });
} else {
const found = findCompInSubtree(runtimeModel, /SkeletalAnimation/i);
out.push({ id: 'E6c', name: '组件 ③ 运行时动态实例化模型节点', status: found ? '通过' : '失败',
detail: found
? `运行时模型实例 '${propVal(runtimeModel.name)}' 子树上发现 SkeletalAnimation（位于 '${found.nodeName}' 节点），引用有效。`
: `运行时模型实例 '${propVal(runtimeModel.name)}' 子树上未见 SkeletalAnimation——模型实例存在但无骨骼动画组件，请检查 GLB 导入状态（导入时引擎应自动挂载）。` });
}
return out;
}

// ---- 纯函数：R1/R2 采样结果判定（不依赖 Editor，可在 Node 下单元测试） ----
// 输入：scene.js sampleAnimations() 的返回值 sampleResult（或 null）。
// 规则：采样异常（clip.error、getState 不存在、骨骼未被驱动）一律判失败，不得判通过；
//   环境原因（ok=false 且 severity='unverified'：cc/resources.load 不可用、加载失败）
//   标尚未验证；模型结构原因（severity='fail'：实例无 SkeletalAnimation、骨骼与
//   skin.joints 不符）判失败。
// 返回：{ r1Status, r1Detail, r2Status, r2Detail }。
function evaluateSamplingResult(sampleResult) {
if (!sampleResult || sampleResult.ok !== true) {
const reason = (sampleResult && (sampleResult.error || sampleResult.reason)) || 'scene.js 未返回结果';
const isFail = sampleResult && sampleResult.severity === 'fail';
return {
r1Status: isFail ? '失败' : '尚未验证',
r1Detail: isFail
? `采样执行但模型结构异常，判失败：${reason}`
: `采样未能执行（${reason}）。此为环境项：不判模型失败；请按用户操作说明走预览人工检查。`,
r2Status: '尚未验证',
r2Detail: '采样未执行，无法读取导入剪辑实测值。',
};
}
const clips = sampleResult.clips || [];
const bad = clips.filter((c) => !c.exists || c.error || !c.drivesBones);
const lines = clips.map((c) => {
if (!c.exists) return `${c.name}：getState 不存在`;
if (c.error) return `${c.name}：采样异常（${c.error}），不判通过`;
const maxRot = c.bones && c.bones.length ? Math.max(...c.bones.map((b) => b.maxDeltaRotDeg || 0)) : 0;
const maxPos = c.bones && c.bones.length ? Math.max(...c.bones.map((b) => b.maxDeltaPos || 0)) : 0;
const maxScale = c.bones && c.bones.length ? Math.max(...c.bones.map((b) => b.maxDeltaScale || 0)) : 0;
return `${c.name}：时长 ${c.duration}s、wrapMode=${c.wrapMode}、驱动骨骼 ${c.drivenBoneCount}/${c.totalBones}（最大旋转 Δ${maxRot}°、最大位移 Δ${maxPos}、最大缩放 Δ${maxScale}）`;
});
const wrapLines = clips.filter((c) => c.exists).map((c) => `${c.name}: wrapMode=${c.wrapMode}（${c.wrapModeName || ''}）、时长 ${c.duration}s`);
return {
r1Status: bad.length === 0 ? '通过' : '失败',
r1Detail: lines.join('；'),
r2Status: '通过',
r2Detail: `实测值照实报告：${wrapLines.join('；')}。注：GLB 本身无循环属性，导入默认值以实测为准；` +
`游戏运行时 SheepView 会显式设置 idle/sprint=Loop、其余=Normal（见 SheepView.ts:38,152-156），与导入默认值不同是正常的。`,
};
}

async function runAcceptance() {
const items = [];
const add = (id, level, name, status, detail) => items.push({ id, level, name, status, detail});
const projectRoot = Editor.Project.path;
const outDir = path.join(projectRoot, 'tools', 'acceptance', 'out');
fs.mkdirSync(outDir, { recursive: true});
const st = stamp();
const testTimeShanghai = shanghaiString();
const testTimeISO = new Date().toISOString();

// ---------- B 级：GLB 导入状态（asset-db） ----------
let assetInfo = null;
try {
assetInfo = await Editor.Message.request('asset-db', 'query-asset-info', GLB_URL);
} catch (e) {
add('E1', 'B', 'GLB 导入状态（Creator 实际导入）', '失败', `query-asset-info 调用失败：${e && e.message? e.message: e}`);
}
if (assetInfo) {
const ok = assetInfo.imported === true && assetInfo.invalid === false;
add('E1', 'B', 'GLB 导入状态（Creator 实际导入）', ok? '通过': '失败',
`imported=${assetInfo.imported}、invalid=${assetInfo.invalid}、importer='${assetInfo.importer}'、uuid=${assetInfo.uuid}、type='${assetInfo.type}'`);
// ---------- E2：子资源清单 ----------
const sub = assetInfo.subAssets || {};
const subKeys = Object.keys(sub);
const subTypes = {};
for (const k of subKeys) {
const t = sub[k] && sub[k].type? sub[k].type: '(未知类型)';
subTypes[t] = (subTypes[t] || 0) + 1;
}
add('E2', 'B', 'GLB 子资源清单', subKeys.length > 0? '通过': '失败',
`子资源 ${subKeys.length} 个；按类型：${Object.entries(subTypes).map(([t, n]) => `${t}×${n}`).join('、') || '无'}；` +
`子资源名（前 20 个）：${subKeys.slice(0, 20).join('、')}${subKeys.length > 20? ` 等 ${subKeys.length} 个`: ''}`);
// ---------- E3：动画剪辑关联（精确匹配，v1.1.0） ----------
const m3 = matchClipNames(sub, EXPECTED_CLIPS);
const e3Status = e3Verdict(m3);
add('E3', 'B', '动画剪辑正确关联', e3Status,
`动画剪辑子资源 ${m3.clipKeys.length} 个，子资源键：${m3.clipKeys.join('、') || '无'}；` +
`实际名称 [${m3.actual.join(', ')}]` +
`${m3.missing.length ? '；缺失：' + m3.missing.join('、') : ''}` +
`${m3.duplicates.length ? '；重复：' + m3.duplicates.join('、') : ''}` +
`${m3.extra.length ? '；多余：' + m3.extra.join('、') : ''}` +
`（精确匹配：取子资源键最后一段与预期名全等比较；idle_loop/Idle/charge2 之类相似名不算匹配。` +
`${m3.missing.length || m3.duplicates.length ? '缺失或重复 → 失败。' : ''}` +
`${m3.extra.length && !m3.missing.length && !m3.duplicates.length ? '仅多余剪辑 → 警告（6 个必需动画齐全，多余剪辑须人工确认来源）。' : ''}` +
`剪辑按子资源类型/键名含 'AnimationClip' 识别，若命名规则不同请人工核对）`);
// ---------- E4：.meta 内容 ----------
try {
const meta = await Editor.Message.request('asset-db', 'query-asset-meta', assetInfo.uuid);
if (!meta) {
add('E4', 'B', '.meta 内容', '警告', 'query-asset-meta 返回空（无.meta 或未生成）；在 Windows 打开工程后编辑器应自动生成.meta。');
} else {
const subMetaKeys = meta.subMetas? Object.keys(meta.subMetas): [];
add('E4', 'B', '.meta 内容', meta.imported === true? '通过': '失败',
`importer='${meta.importer}'、imported=${meta.imported}、uuid=${meta.uuid}、subMetas ${subMetaKeys.length} 个（${subMetaKeys.slice(0, 20).join('、')}${subMetaKeys.length > 20? ' 等': ''}）`);
}
} catch (e) {
add('E4', 'B', '.meta 内容', '失败', `query-asset-meta 调用失败：${e && e.message? e.message: e}`);
}
} else if (items.findIndex((i) => i.id === 'E1') === -1) {
add('E1', 'B', 'GLB 导入状态（Creator 实际导入）', '失败', `query-asset-info 返回空：未找到 ${GLB_URL}，请确认 GLB 在 assets/resources/sheep/ 下且工程已完成导入。`);
add('E2', 'B', 'GLB 子资源清单', '尚未验证', 'GLB 未找到，无法列出子资源。');
add('E3', 'B', '动画剪辑正确关联', '尚未验证', 'GLB 未找到，无法核对剪辑。');
add('E4', 'B', '.meta 内容', '尚未验证', 'GLB 未找到，无法读取.meta。');
}

// ---------- B 级：场景树与组件 ----------
let sceneReady = false;
try {
sceneReady = await Editor.Message.request('scene', 'query-is-ready');
} catch (e) {
sceneReady = false;
}
if (!sceneReady) {
add('E5', 'B', '场景树（有场景时）', '尚未验证', '当前未打开场景（或场景未就绪）。请先打开 first-level 场景再运行验收；测试工作区默认无场景文件，须先从 Windows 正式工程复制场景文件。');
add('E6a', 'B', '组件 ① 场景容器 Sheep 节点', '尚未验证', '未打开场景，无法检查组件。');
add('E6b', 'B', '组件 ② SheepView 组件', '尚未验证', '未打开场景，无法检查组件。');
add('E6c', 'B', '组件 ③ 运行时动态实例化模型节点', '尚未验证', '未打开场景，无法检查组件。');
} else {
try {
const tree = await Editor.Message.request('scene', 'query-node-tree');
const topNames = (tree || []).map((n) => propVal(n.name));
const missingTop = EXPECTED_TOP_NODES.filter((n) => !topNames.includes(n));
add('E5', 'B', '场景树（有场景时）', missingTop.length === 0? '通过': '失败',
`顶层节点 [${topNames.join(', ')}]${missingTop.length? '；缺失：' + missingTop.join('、'): ''}；` +
`注意：工程里没有名为 "GameRoot" 的节点，顶层节点是 Game（挂 GameBootstrap），CameraRig 是运行时挂在 MainCamera 上的组件，不是独立节点。`);
// E6：三层组件检查（v1.1.0，纯函数 evaluateE6；只读 dump）
// 运行时模型实例：Sheep 子树下名为 FluffySheepModel 的子节点（SheepView.attachModel 命名）；
// 编辑器静态检查拿不到运行时实例是预期状态，E6c 标尚未验证，不判失败、不添加组件。
// sceneState='loaded'：evaluateE6 只在场景已就绪（query-is-ready 为真）且场景树已拿到时
// 调用，故场景已加载且第一关场景要求存在 Sheep 节点；未打开场景 / 树查询失败的分支
// 不调 evaluateE6，直接写尚未验证。v1.1.1：无 Sheep 节点时按 sceneState 区分失败/尚未验证。
const findNode = (nodes, name) => {
for (const n of nodes || []) {
if (propVal(n.name) === name) return n;
if (Array.isArray(n.children)) {
const hit = findNode(n.children, name);
if (hit) return hit;
}
}
return null;
};
const sheepNode = findNode(tree, 'Sheep');
const runtimeModel = sheepNode ? findNode(sheepNode.children || [], 'FluffySheepModel') : null;
for (const r of evaluateE6({ sheepNode, runtimeModel, sceneState: 'loaded' })) add(r.id, 'B', r.name, r.status, r.detail);
} catch (e) {
add('E5', 'B', '场景树（有场景时）', '失败', `query-node-tree 调用失败：${e && e.message? e.message: e}`);
add('E6a', 'B', '组件 ① 场景容器 Sheep 节点', '尚未验证', '场景树查询失败，无法检查组件。');
add('E6b', 'B', '组件 ② SheepView 组件', '尚未验证', '场景树查询失败，无法检查组件。');
add('E6c', 'B', '组件 ③ 运行时动态实例化模型节点', '尚未验证', '场景树查询失败，无法检查组件。');
}
}

// ---------- C 级：脱离场景采样（scene.js v1.1.0 逐骨骼采样） ----------
// 采样异常判失败/尚未验证，不判通过；逐骨骼原始数据写入报告 JSON（report.sampling）。
let sampleResult = null;
try {
sampleResult = await Editor.Message.request('scene', 'execute-scene-script', {
name: 'sheep-acceptance',
method: 'sampleAnimations',
args: [],
});
} catch (e) {
sampleResult = { ok: false, severity: 'unverified', error: `execute-scene-script 调用失败：${e && e.message? e.message: e}`};
}
const samplingEval = evaluateSamplingResult(sampleResult);
add('R1', 'C', '动画采样驱动骨骼（扩展 scene.js 逐骨骼采样 position/rotation/scale）', samplingEval.r1Status, samplingEval.r1Detail);
add('R2', 'C', '导入剪辑 wrapMode/时长实测', samplingEval.r2Status, samplingEval.r2Detail);

// ---------- C/D 级人工项（扩展无法自动完成，逐项列出） ----------
add('R3', 'C', '动画实际播放与切换', '尚未验证', '须 Windows 端预览 ▶ 人工判定：idle→charge→sprint→landing→idle 切换正常。');
add('R4', 'C', '动画结束事件（FINISHED 后自动回切）', '尚未验证', '须 Windows 端预览 ▶ 人工判定：landing→sprint、respawn/intro→idle 自动回切正常。');
add('R5', 'C', '动画状态残留', '尚未验证', '须 Windows 端预览 ▶ 人工判定：切换后姿态回到目标动画，无上一动画残留姿态。');
add('R6', 'C', '姿态异常', '尚未验证', '须 Windows 端预览 ▶ 人工判定：无关节错位、抽搐、非预期形变。');
add('R7', 'C', '控制台错误', '尚未验证', '须 Windows 端预览人工判定：导入与预览期间 Console 无报错。');
add('R8', 'C', '材质丢失 / 模型变形 / 穿模', '尚未验证', '须 Windows 端预览 ▶ 人工判定：无粉色默认材质、无变形、无穿模。');
add('P1', 'D', 'Draw Call', '尚未验证', '须 Creator 运行统计 / 真机实测。');
add('P2', 'D', 'FPS（目标均值 ≥50、最低 ≥30）', '尚未验证', '须真机实测。');
add('P3', 'D', '内存（目标 ≤256MB）', '尚未验证', '须真机实测。');
add('P4', 'D', '包体（≤3.2MB）', '尚未验证', '须构建后实测。');

// ---------- 汇总与写报告 ----------
const pass = items.filter((i) => i.status === '通过').length;
const fail = items.filter((i) => i.status === '失败').length;
const warn = items.filter((i) => i.status === '警告').length;
const notYet = items.filter((i) => i.status === '尚未验证' || i.status === '需要人工验证').length;
const bItems = items.filter((i) => i.level === 'B');
const cAuto = items.filter((i) => i.level === 'C' && (i.id === 'R1' || i.id === 'R2'));
const levelConclusions = {
B: bItems.some((i) => i.status === '失败')? '未通过': (bItems.every((i) => i.status === '通过')? '通过': '尚未验证'),
C: cAuto.some((i) => i.status === '失败')? '未通过（采样部分）': '尚未验证（采样部分见 R1/R2；播放与视觉部分须预览人工验证）',
D: '尚未验证',
};
const glbAbs = path.join(projectRoot, GLB_REL);
const glbSha = fs.existsSync(glbAbs)? sha256File(glbAbs): null;
const glbSize = fs.existsSync(glbAbs)? fs.statSync(glbAbs).size: null;
const report = {
tool: `${TOOL_NAME} v${TOOL_VERSION}`,
toolVersion: TOOL_VERSION,
testTimeShanghai,
testTimeISO,
projectRoot,
glb: { path: GLB_REL, size: glbSize, sha256: glbSha, expectedSize: EXPECTED_SIZE, expectedSha256: EXPECTED_SHA256},
summary: { total: items.length, pass, fail, warn, notYet},
levelConclusions,
sampling: sampleResult && sampleResult.ok === true ? sampleResult : null,
items,
};
const jsonName = `accept-extension-${st}.json`;
const mdName = `accept-extension-${st}.md`;
fs.writeFileSync(path.join(outDir, jsonName), JSON.stringify(report, null, 2) + '\n', 'utf8');
const md = [];
md.push('# 蓬松羊 V2.0 一键验收报告（编辑器扩展，B/C 级）');
md.push('');
md.push(`- 工具版本：${TOOL_NAME} v${TOOL_VERSION}`);
md.push(`- 测试时间：${testTimeShanghai}（Asia/Shanghai）/ ${testTimeISO}（UTC）`);
md.push(`- 工程目录：${projectRoot}`);
md.push(`- GLB 文件：${GLB_REL}${glbSha? `，SHA-256 \`${glbSha}\`，${glbSize} 字节`: '（不存在）'}`);
md.push('- Git commit SHA：本报告由编辑器扩展在 Windows 端生成，推送后的 commit SHA 由推送方补记。');
md.push('');
md.push('## 四级独立结论（互不冒充）');
md.push('');
md.push('- **A 级（静态文件检查）：见 Node 检查器报告**（`tools/acceptance/out/accept-*.md`，须单独运行 `node tools/acceptance/accept.mjs`）。');
md.push(`- **B 级（Creator 实际导入检查）：${levelConclusions.B}**`);
md.push(`- **C 级（Creator 运行时检查）：${levelConclusions.C}**`);
md.push('- **D 级（Windows/手机真机性能检查）：尚未验证**——须真机实测。');
md.push('');
md.push('> 真实测试结果与推测性判断严格区分：凡标“尚未验证”的项均未计入通过项；');
md.push('> 扩展采样只能证明动画曲线能驱动骨骼，不能证明 FINISHED 事件、状态残留与视觉正确性。');
md.push('> 抽样不能替代完整动画视觉验收：采样只在 0%/25%/50%/75%/100% 五个时刻进行，');
md.push('> 采样点之间的短暂动作仍可能被漏掉；动画全程的视觉正确性须在预览里人工看全程（见 R3–R6）。');
md.push('> 逐骨骼采样原始数据（每动画 × 每骨骼的 position/rotation/scale 采样值与变化量）');
md.push('> 见同名 .json 报告的 sampling 字段，不只写结论。');
md.push('');
md.push('## 汇总');
md.push('');
md.push(`共 ${items.length} 项：通过 ${pass} 项，失败 ${fail} 项，警告 ${warn} 项，尚未验证 ${notYet} 项。`);
md.push('');
const list = (title, arr) => {
md.push(`### ${title}（${arr.length} 项）`);
md.push('');
if (!arr.length) { md.push('无。'); md.push(''); return;}
for (const it of arr) md.push(`- [${it.level}-${it.id}] ${it.name}：${it.detail}`);
md.push('');
};
list('通过项', items.filter((i) => i.status === '通过'));
list('失败项', items.filter((i) => i.status === '失败'));
list('警告项', items.filter((i) => i.status === '警告'));
list('尚未验证项', items.filter((i) => i.status === '尚未验证' || i.status === '需要人工验证'));
md.push('## 逐项检测结果');
md.push('');
md.push('| 编号 | 等级 | 检查项 | 结果 | 说明 |');
md.push('|---|---|---|---|---|');
for (const it of items) {
md.push(`| ${it.id} | ${it.level} | ${it.name} | ${it.status} | ${it.detail.replace(/\|/g, '｜').replace(/\n/g, ' ')} |`);
}
md.push('');
fs.writeFileSync(path.join(outDir, mdName), md.join('\n'), 'utf8');

Editor.Dialog.info(`蓬松羊 V2.0 一键验收完成：通过 ${pass} 项，失败 ${fail} 项，警告 ${warn} 项，尚未验证 ${notYet} 项。\nB 级：${levelConclusions.B}；C 级：${levelConclusions.C}；D 级：尚未验证。\n报告已写到 tools/acceptance/out/${mdName}`);
return { ok: true, pass, fail, warn, notYet, jsonName, mdName};
}

exports.methods = {
runAcceptance,
};

// 供 Node 单元测试直接调用的纯函数（Creator 只读 exports.methods/load/unload，其余导出无影响）。
exports.matchClipNames = matchClipNames;
exports.e3Verdict = e3Verdict;
exports.evaluateE6 = evaluateE6;
exports.evaluateSamplingResult = evaluateSamplingResult;

exports.load = function () {};
exports.unload = function () {};
