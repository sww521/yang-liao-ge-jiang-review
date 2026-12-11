'use strict';
// 任务B-2：候选代码格式门测试（B1–B8）。
// readAndValidateGlbMeta 与两个正则从候选 candidate/main.js 逐字提取；
// 仅 glbMetaDiskPath 以可变路径桩替代（指向夹具/变体临时文件）。
// 真实夹具只读引用，不复制；变体用合成数据写隔离目录 tmp/。
// 输出中真实主 UUID 打码。
const fs = require('fs');
const path = require('path');

const DIR = __dirname;
const CANDIDATE = path.join(DIR, '..', 'ylgj-prefab-auto', 'main.js');
const FIXTURE = path.join(DIR, '..', '..', 'ground-v4-prefab-subasset-fix-plan-2026-12-11',
    'ground-v4.glb.meta.fixture.json');
const TMP = path.join(DIR, 'tmp');
fs.mkdirSync(TMP, { recursive: true });

const src = fs.readFileSync(CANDIDATE, 'utf8');
function extract(re, label) {
    const m = src.match(re);
    if (!m) { console.log('FAIL 无法提取 ' + label); process.exit(1); }
    return m[0];
}
const uuidReSrc = extract(/const UUID_RE = .*;/, 'UUID_RE');
const subReSrc = extract(/const SUB_UUID_RE = .*;/, 'SUB_UUID_RE');
const fnStart = src.indexOf('function readAndValidateGlbMeta');
const fnEnd = src.indexOf('\nfunction resolvePrefabSubUuid');
if (fnStart < 0 || fnEnd < 0) { console.log('FAIL 无法提取 readAndValidateGlbMeta'); process.exit(1); }
const fnSrc = src.slice(fnStart, fnEnd);
console.log('已从候选 main.js 提取 UUID_RE / SUB_UUID_RE / readAndValidateGlbMeta');
console.log('候选函数含 SUB_UUID_RE 校验行: ' + fnSrc.includes('!SUB_UUID_RE.test(entry.uuid)'));

let currentMetaPath = FIXTURE;
function glbMetaDiskPath() { return currentMetaPath; }
const built = new Function('fs', 'glbMetaDiskPath',
    uuidReSrc + '\n' + subReSrc + '\n' + fnSrc +
    '\nreturn { readAndValidateGlbMeta, UUID_RE, SUB_UUID_RE };')(fs, glbMetaDiskPath);
const readAndValidateGlbMeta = built.readAndValidateGlbMeta;
const UUID_RE = built.UUID_RE;
const SUB_UUID_RE = built.SUB_UUID_RE;

const REAL = JSON.parse(fs.readFileSync(FIXTURE, 'utf8'));
const REAL_UUID = REAL.uuid;
function mask(s) {
    return String(s).split(REAL_UUID).join('e8630a52-****-****-****-********4b9f');
}
let pass = 0, fail = 0;
function check(id, label, cond, extra) {
    console.log((cond ? 'PASS' : 'FAIL') + ' ' + id + ' ' + label + (extra ? ' :: ' + mask(extra) : ''));
    if (cond) pass++; else fail++;
}

// B1 SUB_UUID_RE 接受真实 24 子项
const keys = Object.keys(REAL.subMetas);
let okCount = 0;
const byImp = {};
for (const k of keys) {
    const e = REAL.subMetas[k];
    byImp[e.importer] = byImp[e.importer] || { t: 0, ok: 0 };
    byImp[e.importer].t++;
    if (SUB_UUID_RE.test(e.uuid)) { okCount++; byImp[e.importer].ok++; }
}
console.log('按 importer: ' + Object.keys(byImp).sort()
    .map(i => i + ' ' + byImp[i].ok + '/' + byImp[i].t).join(', '));
check('B1', 'SUB_UUID_RE 接受真实 24 子项', keys.length === 24 && okCount === 24,
    okCount + '/' + keys.length);

// B2 SUB_UUID_RE 拒绝项（合成 uuid）
const G = '11111111-1111-4111-8111-111111111111';
check('B2a', '拒绝裸主 uuid', !SUB_UUID_RE.test(G));
check('B2b', '拒绝 @f16a4', !SUB_UUID_RE.test('@f16a4'));
check('B2c', '拒绝非 hex 后缀', !SUB_UUID_RE.test(G + '@xyz12'));
check('B2d', '拒绝空后缀', !SUB_UUID_RE.test(G + '@'));

// B3 UUID_RE 行为不变
check('B3a', 'UUID_RE 接受裸主 uuid', UUID_RE.test(G));
check('B3b', 'UUID_RE 拒绝带 @ 后缀', !UUID_RE.test(G + '@f16a4'));

// B4 候选 readAndValidateGlbMeta + 真实夹具
currentMetaPath = FIXTURE;
let r = readAndValidateGlbMeta('ground-v4', REAL_UUID);
check('B4', '候选格式门真实夹具通过', r.ok === true && r.subCount === 24 &&
    r.subKeys && r.subKeys['f16a4'] === 'f16a4',
    'ok=' + r.ok + ' subCount=' + r.subCount);

// B6 主 uuid 不匹配
r = readAndValidateGlbMeta('ground-v4', G);
check('B6', '主 uuid 不匹配失败关闭', r.ok === false, r.reason);

// B7 子 uuid 裸 UUID 变体（合成）
const variantB7 = path.join(TMP, 'variant-bare-sub-uuid.meta.json');
fs.writeFileSync(variantB7, JSON.stringify({
    uuid: G, subMetas: { 'abc12': { uuid: '22222222-2222-4222-8222-222222222222' } }
}));
currentMetaPath = variantB7;
r = readAndValidateGlbMeta('ground-v4', G);
check('B7', '子 uuid 裸 UUID 变体 indeterminate 失败关闭',
    r.ok === false && r.indeterminate === true, r.reason);

// B8 缺失 / 非 JSON / subMetas 为空
currentMetaPath = path.join(TMP, 'does-not-exist.meta.json');
r = readAndValidateGlbMeta('ground-v4', G);
check('B8a', '.meta 缺失 indeterminate', r.ok === false && r.indeterminate === true, r.reason);
const variantBad = path.join(TMP, 'variant-not-json.meta.json');
fs.writeFileSync(variantBad, 'this is not json {');
currentMetaPath = variantBad;
r = readAndValidateGlbMeta('ground-v4', G);
check('B8b', '非 JSON indeterminate', r.ok === false && r.indeterminate === true, r.reason);
const variantEmpty = path.join(TMP, 'variant-empty-submetas.meta.json');
fs.writeFileSync(variantEmpty, JSON.stringify({ uuid: G, subMetas: {} }));
currentMetaPath = variantEmpty;
r = readAndValidateGlbMeta('ground-v4', G);
check('B8c', 'subMetas 为空 indeterminate', r.ok === false && r.indeterminate === true, r.reason);

console.log('通过 ' + pass + ' 失败 ' + fail);
console.log('注：B5（原版误判）属原版对照，已在上一轮格式门核验执行，本次测候选代码不重复。');
process.exit(fail === 0 ? 0 : 1);
