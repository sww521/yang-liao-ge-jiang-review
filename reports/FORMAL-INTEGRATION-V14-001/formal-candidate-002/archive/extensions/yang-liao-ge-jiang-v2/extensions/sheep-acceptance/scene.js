// scene.js — 蓬松羊 V2.0 一键验收扩展（场景脚本）
// 版本：sheep-acceptance v1.1.1
// 运行环境：Cocos Creator 3.8.6 编辑器场景视图运行时（与项目脚本同运行时，可调引擎 API）。
// 只读铁律：实例化的预制体绝不挂到场景上（脱离场景的节点），采样完即销毁；
// 不写场景、不改资源、不加组件、不留痕迹。
// v1.1.0 修正（ChatGPT 独立审查 v1.0.0 Diff 后）：
//   ① 废弃 collectPositions()（只比位置，漏检 rotation/scale 动画）；改为按 GLB
//      skin.joints 的 9 根骨骼逐根采样 position/rotation/scale，非骨骼节点的变化
//      不计入“骨骼驱动”结论；采样异常标失败/尚未验证，不判通过；保留逐骨骼原始数据。
//   ② 采样度量写清：position 用欧氏距离；rotation 用四元数夹角（度）；scale 用分量
//      最大绝对差。阈值：位置 >1e-4（模型单位）、旋转角 >0.01°、缩放 >1e-4 计为变化。
// v1.1.1 修正（ChatGPT 独立复审 v1.1.0 Diff 后）：
//   ① 采样时刻 3 点（0%/50%/100%）→ 5 点（0%/25%/50%/75%/100%）：3 点会漏掉
//      25%/75% 附近的短暂动作（例如 25% 偏转、50% 恢复的动作，在 0%/50%/100%
//      三个时刻上全是原值，旧采样判“无变化”）。
//   ② 明确说明：抽样不能替代完整动画视觉验收——采样只覆盖 5 个离散时刻，
//      采样点之间的短暂动作仍可能被漏掉；动画全程的视觉正确性（姿态、切换、
//      残留、形变）须在预览里人工看全程（技术方案 R3–R6），不得把采样通过
//      说成动画视觉通过。
// 采样能证明的：动画曲线在 5 个采样时刻上能驱动骨骼（关节变换随采样时间变化）。
// 采样不能证明的：FINISHED 事件、状态残留、视觉正确性——见技术方案 L12，须预览人工验证。
// 抽样不能替代完整动画视觉验收：只采 5 个离散时刻，时刻之间的短暂动作仍可能被漏掉。
// 本文件只在 Windows 端 Creator 内运行，本机无 Creator，未实测——见技术方案 U4。

'use strict';

const CLIPS = ['idle', 'charge', 'sprint', 'landing', 'respawn_sheepish', 'intro'];

// GLB skin.joints 的 9 根骨骼（以 GLB 为准绳；Node 侧 accept.mjs S4 核对名字与数量完全一致）。
const EXPECTED_JOINTS = ['Root', 'Body', 'Head', 'Ear_L', 'Ear_R', 'Leg_FL', 'Leg_FR', 'Leg_BL', 'Leg_BR'];

// WrapMode 实测值（A 线验收报告已核实：Default 0、Normal 1、Reverse 36、Loop 2、
// LoopReverse 38、PingPong 22、PingPongReverse 54）。
const WRAP_MODE_NAMES = {
0: 'Default',
1: 'Normal',
2: 'Loop',
22: 'PingPong',
36: 'Reverse',
38: 'LoopReverse',
54: 'PingPongReverse',
};

// 变化阈值（模型单位/度）：高于阈值计为“该骨骼被驱动”。
const THRESHOLD_POS = 1e-4;
const THRESHOLD_ROT_DEG = 0.01;
const THRESHOLD_SCALE = 1e-4;

function resolveCC() {
try {
if (typeof cc!== 'undefined' && cc) return cc;
} catch (e) { /* ignore */}
try {
return require('cc');
} catch (e) {
return null;
}
}

// ---- 纯函数：逐骨骼采样分析（不依赖 cc，可在 Node 下单元测试） ----
// 输入：bones = [{ name, samples: [{ t, pos: [x,y,z]|null, rotEuler: [x,y,z]|null,
//              rotQuat: [x,y,z,w]|null, scale: [x,y,z]|null }] }]（samples 至少 2 个时刻）
// 输出：{ bones: [{ name, samples, maxDeltaPos, maxDeltaRotDeg, maxDeltaScale, driven, error }],
//         drivenBoneCount, totalBones, errors: [] }
// 规则：
//   - 每根骨骼单独比较 position/rotation/scale；任一分量超阈值即 driven=true。
//   - 采样点不足、采样值缺失/非有限、差值计算失败 → 该骨骼 error，driven=false，
//     错误进 errors 列表；调用方不得把含 error 的动画判为通过。
//   - 只分析传入的 bones；调用方只传入 skin.joints 骨骼，非骨骼节点不得传入。
function vecDelta(a, b) {
if (!a || !b) return null;
let s = 0;
for (let i = 0; i < 3; i++) {
const d = b[i] - a[i];
if (typeof d !== 'number' || !Number.isFinite(d)) return null;
s += d * d;
}
return Math.sqrt(s);
}

function quatAngleDeg(q1, q2) {
if (!q1 || !q2) return null;
let dot = 0;
for (let i = 0; i < 4; i++) {
dot += q1[i] * q2[i];
if (typeof dot !== 'number' || !Number.isFinite(dot)) return null;
}
dot = Math.min(1, Math.abs(dot));
return 2 * Math.acos(dot) * 180 / Math.PI;
}

function maxCompDiff(a, b) {
if (!a || !b) return null;
let m = 0;
for (let i = 0; i < a.length && i < b.length; i++) {
const d = Math.abs(b[i] - a[i]);
if (typeof d !== 'number' || !Number.isFinite(d)) return null;
if (d > m) m = d;
}
return m;
}

function analyzeBoneSamples(bones) {
const out = { bones: [], drivenBoneCount: 0, totalBones: bones.length, errors: [] };
for (const b of bones) {
const r = {
name: b.name,
samples: b.samples || [],
maxDeltaPos: 0,
maxDeltaRotDeg: 0,
maxDeltaScale: 0,
driven: false,
error: null,
};
const s = r.samples;
if (s.length < 2) {
r.error = '采样点不足（<2 个时刻），无法比较变化';
out.errors.push(`${b.name}：${r.error}`);
out.bones.push(r);
continue;
}
for (const sm of s) {
if (!sm.pos || !sm.scale || (!sm.rotQuat && !sm.rotEuler)) { r.error = '采样值缺失（position/rotation/scale 有空值）'; break; }
const all = [].concat(sm.pos, sm.scale, sm.rotQuat || sm.rotEuler);
if (all.some((v) => typeof v !== 'number' || !Number.isFinite(v))) { r.error = '采样值含非有限数'; break; }
}
if (r.error) { out.errors.push(`${b.name}：${r.error}`); out.bones.push(r); continue; }
for (let i = 1; i < s.length; i++) {
const dp = vecDelta(s[0].pos, s[i].pos);
const dr = (s[0].rotQuat && s[i].rotQuat)
? quatAngleDeg(s[0].rotQuat, s[i].rotQuat)
: maxCompDiff(s[0].rotEuler, s[i].rotEuler);
const ds = maxCompDiff(s[0].scale, s[i].scale);
if (dp === null || dr === null || ds === null) { r.error = '差值计算失败（数值异常）'; break; }
if (dp > r.maxDeltaPos) r.maxDeltaPos = dp;
if (dr > r.maxDeltaRotDeg) r.maxDeltaRotDeg = dr;
if (ds > r.maxDeltaScale) r.maxDeltaScale = ds;
}
if (r.error) { out.errors.push(`${b.name}：${r.error}`); out.bones.push(r); continue; }
r.maxDeltaPos = Math.round(r.maxDeltaPos * 1e6) / 1e6;
r.maxDeltaRotDeg = Math.round(r.maxDeltaRotDeg * 1e6) / 1e6;
r.maxDeltaScale = Math.round(r.maxDeltaScale * 1e6) / 1e6;
r.driven = r.maxDeltaPos > THRESHOLD_POS || r.maxDeltaRotDeg > THRESHOLD_ROT_DEG || r.maxDeltaScale > THRESHOLD_SCALE;
if (r.driven) out.drivenBoneCount++;
out.bones.push(r);
}
return out;
}

// ---- 骨骼节点发现（实例化模型子树内，精确匹配骨骼名） ----
// 只认名字恰好等于 EXPECTED_JOINTS 的节点；网格（CurlsBody、SmileCurve 等）与
// 其他非骨骼节点一律不采、不计入“骨骼驱动”结论。
// 返回 { bones: [{ name, node }], missing: [名], duplicates: [名] }。
function findBoneNodes(root) {
const found = new Map();
const duplicates = [];
const walk = (node) => {
if (!node) return;
const nm = node.name;
if (typeof nm === 'string' && EXPECTED_JOINTS.includes(nm)) {
if (found.has(nm)) { if (!duplicates.includes(nm)) duplicates.push(nm); }
else found.set(nm, node);
}
const children = node.children || [];
for (let i = 0; i < children.length; i++) walk(children[i]);
};
walk(root);
const bones = EXPECTED_JOINTS.filter((n) => found.has(n)).map((n) => ({ name: n, node: found.get(n) }));
const missing = EXPECTED_JOINTS.filter((n) => !found.has(n));
return { bones, missing, duplicates };
}

// ---- 读单根骨骼在当前采样时刻的变换（原始数据，原样返回） ----
function readBoneTransform(node) {
const out = { pos: null, rotEuler: null, rotQuat: null, scale: null, error: null };
try {
const p = node.getPosition ? node.getPosition() : node.position;
if (p) out.pos = [p.x, p.y, p.z];
} catch (e) { out.error = 'position 读取失败'; }
try {
const q = node.getRotation ? node.getRotation() : node.rotation;
if (q) {
out.rotQuat = [q.x, q.y, q.z, q.w];
const e = node.eulerAngles;
if (e) out.rotEuler = [e.x, e.y, e.z];
}
} catch (e) { out.error = (out.error ? out.error + '；' : '') + 'rotation 读取失败'; }
try {
const s = node.getScale ? node.getScale() : node.scale;
if (s) out.scale = [s.x, s.y, s.z];
} catch (e) { out.error = (out.error ? out.error + '；' : '') + 'scale 读取失败'; }
return out;
}

async function sampleAnimations() {
const cc = resolveCC();
if (!cc) {
return { ok: false, severity: 'unverified', error: '无法获取 cc 命名空间（全局 cc 与 require(\'cc\') 均不可用）'};
}
if (!cc.resources ||!cc.resources.load) {
return { ok: false, severity: 'unverified', error: 'resources.load 不可用（编辑器场景视图未提供 resources bundle）'};
}
if (!cc.Prefab ||!cc.SkeletalAnimation ||!cc.instantiate) {
return { ok: false, severity: 'unverified', error: 'cc.Prefab / cc.SkeletalAnimation / cc.instantiate 有缺失，无法执行采样'};
}

let prefab = null;
try {
prefab = await new Promise((resolve, reject) => {
cc.resources.load('sheep/fluffy-sheep-v2', cc.Prefab, (err, asset) => {
if (err) reject(err);
else resolve(asset);
});
});
} catch (e) {
return { ok: false, severity: 'unverified', error: `resources.load('sheep/fluffy-sheep-v2', Prefab) 失败：${e && e.message? e.message: e}（技术方案 L4：编辑器场景视图中 resources.load 是否可用未核实，此项标尚未验证，不判模型失败）`};
}
if (!prefab) {
return { ok: false, severity: 'unverified', error: 'resources.load 返回空（未加载到 Prefab）'};
}

// 脱离场景实例化：绝不挂到场景上，不脏场景。
let node = null;
try {
node = cc.instantiate(prefab);
} catch (e) {
return { ok: false, severity: 'unverified', error: `instantiate(prefab) 失败：${e && e.message? e.message: e}`};
}
try {
const skel = node.getComponent? node.getComponent(cc.SkeletalAnimation): null;
if (!skel) {
return { ok: false, severity: 'fail', error: '实例上无 SkeletalAnimation 组件（GLB 导入后应自动挂载；模型已加载成功，结构异常，判失败）'};
}
// 骨骼发现：只认 GLB skin.joints 的 9 根骨骼；缺失/重复即结构异常，判失败（不是环境问题）。
const discovered = findBoneNodes(node);
if (discovered.missing.length > 0 || discovered.duplicates.length > 0) {
return { ok: false, severity: 'fail',
error: `骨骼节点与 GLB skin.joints 不符：实测 ${discovered.bones.length} 根，预期 9 根（${EXPECTED_JOINTS.join('/')}）；` +
`缺失：${discovered.missing.join('、') || '无'}；重复：${discovered.duplicates.join('、') || '无'}。模型结构异常，判失败。`};
}
const clips = [];
for (const name of CLIPS) {
let state = null;
try {
state = skel.getState? skel.getState(name): null;
} catch (e) {
clips.push({ name, exists: false, error: `getState 抛错：${e && e.message? e.message: e}`});
continue;
}
if (!state) {
clips.push({ name, exists: false});
continue;
}
const duration = typeof state.duration === 'number'? state.duration: 0;
const wrapMode = typeof state.wrapMode === 'number'? state.wrapMode: -1;
let clipError = null;
let analysis = null;
if (!(duration > 0)) {
clipError = `动画时长异常（${duration}），无法采样`;
} else {
try {
// 5 个采样时刻：0%、25%、50%、75%、100%（v1.1.1；3 点会漏掉 25%/75% 附近的短暂动作）。
// 抽样不能替代完整动画视觉验收：只采 5 个离散时刻，时刻之间的短暂动作仍可能被漏掉。
const times = [0, duration * 0.25, duration * 0.5, duration * 0.75, duration];
const boneSamples = discovered.bones.map(({ name: boneName, node: boneNode }) => {
const samples = times.map((t) => {
state.setTime(t);
state.sample();
const tr = readBoneTransform(boneNode);
return { t: Math.round(t * 1000) / 1000, pos: tr.pos, rotEuler: tr.rotEuler, rotQuat: tr.rotQuat, scale: tr.scale, readError: tr.error };
});
return { name: boneName, samples };
});
analysis = analyzeBoneSamples(boneSamples);
// 读数错误并入 clipError（采样异常不判通过）。
const readErrors = [];
for (const b of boneSamples) {
for (const sm of b.samples) {
if (sm.readError) readErrors.push(`${b.name}@t=${sm.t}：${sm.readError}`);
}
}
if (analysis.errors.length > 0) clipError = '逐骨骼采样异常：' + analysis.errors.join('；');
else if (readErrors.length > 0) clipError = '骨骼读数异常：' + readErrors.join('；');
} catch (e) {
clipError = `采样抛错：${e && e.message? e.message: e}`;
}
}
clips.push({
name,
exists: true,
duration: Math.round(duration * 1000) / 1000,
wrapMode,
wrapModeName: WRAP_MODE_NAMES[wrapMode] || '未知',
bones: analysis ? analysis.bones : [],
drivenBoneCount: analysis ? analysis.drivenBoneCount : 0,
totalBones: analysis ? analysis.totalBones : discovered.bones.length,
drivesBones: analysis ? (analysis.drivenBoneCount > 0 && analysis.errors.length === 0 && !clipError) : false,
error: clipError,
});
}
return { ok: true, joints: EXPECTED_JOINTS.slice(), boneCount: discovered.bones.length, clips };
} finally {
// 不留痕迹：销毁脱离节点。
try {
if (node && node.destroy) node.destroy();
} catch (e) { /* ignore */}
}
}

exports.methods = {
sampleAnimations,
};

// 供 Node 单元测试直接调用的纯函数（Creator 只读 exports.methods，其余导出无影响）。
exports.analyzeBoneSamples = analyzeBoneSamples;
exports.findBoneNodes = findBoneNodes;
exports.EXPECTED_JOINTS = EXPECTED_JOINTS;
exports.THRESHOLDS = { pos: THRESHOLD_POS, rotDeg: THRESHOLD_ROT_DEG, scale: THRESHOLD_SCALE };
