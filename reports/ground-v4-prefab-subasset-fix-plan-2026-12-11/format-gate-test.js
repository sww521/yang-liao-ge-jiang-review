'use strict';
// 格式门核验：SUB_UUID_RE 对完整 ground-v4.glb.meta 全部子资源的兼容性。
// 夹具 ground-v4.glb.meta.fixture.json 为用户提供的完整 .meta 原文
// （内容逐值一致，仅排版压缩为单行 JSON）。
// readAndValidateGlbMeta 从 v0.1.2 main.js 逐字提取后求值，
// 两个变体：原版（UUID_RE）与计划版（仅 L481 一处换 SUB_UUID_RE）。
// 本脚本只读运行，不修改任何源码或工程文件。
const fs = require('fs');
const path = require('path');

const DIR = __dirname;
const FIXTURE = path.join(DIR, 'ground-v4.glb.meta.fixture.json');
const MAIN_JS = path.join(DIR, '..', 'level1-scene-landing-2026-12-11',
    'line-b', 'trial', 'ylgj-scene-trial', 'main.js');

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SUB_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}@[0-9a-f]+$/i;

let failures = 0;
function check(label, cond, extra) {
    console.log((cond ? 'PASS' : 'FAIL') + ' ' + label + (extra ? ' :: ' + extra : ''));
    if (!cond) failures++;
}

// ---- 1. 夹具解析与逐项核验 ----
const meta = JSON.parse(fs.readFileSync(FIXTURE, 'utf8'));
const glbUuid = meta.uuid;
console.log('主 uuid: ' + glbUuid + ' importer=' + meta.importer +
    ' ver=' + meta.ver + ' imported=' + meta.imported);
check('顶层 imported === true', meta.imported === true);
check('顶层无 redirect 字段', !('redirect' in meta));

const keys = Object.keys(meta.subMetas);
console.log('subMetas 子项总数: ' + keys.length);
const byImporter = {};
for (const key of keys) {
    const e = meta.subMetas[key];
    const imp = e.importer;
    if (!byImporter[imp]) byImporter[imp] = { total: 0, match: 0, mismatch: [] };
    byImporter[imp].total++;
    if (typeof e.uuid === 'string' && SUB_UUID_RE.test(e.uuid)) {
        byImporter[imp].match++;
    } else {
        byImporter[imp].mismatch.push(key + ' uuid=' + e.uuid);
    }
    check('[' + imp + '] ' + key + ' uuid 符合 SUB_UUID_RE',
        typeof e.uuid === 'string' && SUB_UUID_RE.test(e.uuid), e.uuid);
    check('[' + imp + '] ' + key + ' key === id（裸 ID）', key === e.id);
    check('[' + imp + '] ' + key + ' uuid === 主uuid + @ + id',
        e.uuid === glbUuid + '@' + e.id);
    check('[' + imp + '] ' + key + ' imported === true', e.imported === true);
}
console.log('--- 按 importer 汇总 ---');
for (const imp of Object.keys(byImporter).sort()) {
    const s = byImporter[imp];
    console.log(imp + ': 总数 ' + s.total + ' 符合 ' + s.match +
        ' 不符合 ' + s.mismatch.length +
        (s.mismatch.length ? ' [' + s.mismatch.join('; ') + ']' : ''));
}

// ---- 2. readAndValidateGlbMeta 格式门（逐字提取，两变体）----
const mainSrc = fs.readFileSync(MAIN_JS, 'utf8');
const start = mainSrc.indexOf('function readAndValidateGlbMeta');
const end = mainSrc.indexOf('\nfunction collectPrefabRefs');
if (start < 0 || end < 0) { console.log('FAIL 无法从 main.js 提取函数'); process.exit(1); }
const fnSrc = mainSrc.slice(start, end);
check('提取函数含原 UUID_RE 校验行', fnSrc.includes('!UUID_RE.test(entry.uuid)'));

function glbMetaDiskPath() { return FIXTURE; } // 夹具路径桩，仅此一处适配
function buildVariant(src) {
    return new Function('fs', 'glbMetaDiskPath', 'UUID_RE', 'SUB_UUID_RE',
        src + '\nreturn readAndValidateGlbMeta;')(fs, glbMetaDiskPath, UUID_RE, SUB_UUID_RE);
}
const original = buildVariant(fnSrc);
const plannedSrc = fnSrc.replace('!UUID_RE.test(entry.uuid)', '!SUB_UUID_RE.test(entry.uuid)');
check('计划版仅一处替换', plannedSrc !== fnSrc &&
    plannedSrc.indexOf('!UUID_RE.test(entry.uuid)') < 0);
const planned = buildVariant(plannedSrc);

const rOrig = original('ground-v4', glbUuid);
console.log('原版（UUID_RE）结果: ' + JSON.stringify(
    { ok: rOrig.ok, indeterminate: !!rOrig.indeterminate, reason: rOrig.reason }));
check('原版在真实 .meta 上误判无法判定（复现已知问题）',
    rOrig.ok === false && rOrig.indeterminate === true);

const rPlan = planned('ground-v4', glbUuid);
console.log('计划版（SUB_UUID_RE）结果: ok=' + rPlan.ok +
    ' subCount=' + rPlan.subCount +
    ' subKeys 数量=' + (rPlan.subKeys ? Object.keys(rPlan.subKeys).length : 'n/a'));
check('计划版格式门通过', rPlan.ok === true);
check('计划版 subCount === ' + keys.length, rPlan.subCount === keys.length);
check('计划版 subKeys 含 f16a4', !!(rPlan.subKeys && rPlan.subKeys['f16a4'] === 'f16a4'));

// 主 uuid 不一致时计划版仍失败关闭（身份校验未被放宽）
const rWrong = planned('ground-v4', '11111111-2222-3333-4444-555555555555');
check('计划版主 uuid 不一致仍失败', rWrong.ok === false);

// ---- 3. resolvePrefabSubUuid 草案对真实夹具（mock 用例 1 的真实数据版）----
function resolvePrefabSubUuid(name, glbUuid2, subMetas) {
    const hits = [];
    const ks = Object.keys(subMetas);
    for (let i = 0; i < ks.length; i++) {
        const entry = subMetas[ks[i]];
        if (entry && entry.importer === 'gltf-scene') {
            hits.push({ key: ks[i], entry: entry });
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
    if (sub.uuid !== glbUuid2 + '@' + sub.id) {
        return fail('uuid 不是 ' + glbUuid2 + '@' + sub.id + '（实际 ' + sub.uuid + '）');
    }
    if (sub.name !== name + '.prefab') {
        return fail('名称不是 ' + name + '.prefab（实际 ' + sub.name + '）');
    }
    return { ok: true, prefabSubUuid: sub.uuid };
}
const rResolve = resolvePrefabSubUuid('ground-v4', glbUuid, meta.subMetas);
console.log('resolvePrefabSubUuid 真实夹具结果: ' + JSON.stringify(rResolve));
check('识别草案在真实 .meta 上唯一命中 f16a4',
    rResolve.ok === true && rResolve.prefabSubUuid === glbUuid + '@f16a4');

console.log(failures === 0 ? 'ALL PASS' : failures + ' FAILURES');
process.exit(failures === 0 ? 0 : 1);
