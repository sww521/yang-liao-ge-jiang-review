'use strict';
// 任务B-1：resolvePrefabSubUuid 全部 Mock 用例（A1–A17）。
// 函数从候选 candidate/main.js 逐字提取求值，不另写逻辑。
// A1 用真实 .meta 夹具（只读引用，不复制）；A2 起用合成 uuid。
// 输出中真实主 UUID 打码。
const fs = require('fs');
const path = require('path');

const DIR = __dirname;
const CANDIDATE = path.join(DIR, '..', 'ylgj-prefab-auto', 'main.js');
const FIXTURE = path.join(DIR, '..', '..', 'ground-v4-prefab-subasset-fix-plan-2026-12-11',
    'ground-v4.glb.meta.fixture.json');

const src = fs.readFileSync(CANDIDATE, 'utf8');
const start = src.indexOf('function resolvePrefabSubUuid');
const end = src.indexOf('\nfunction collectPrefabRefs');
if (start < 0 || end < 0) { console.log('FAIL 无法从候选 main.js 提取 resolvePrefabSubUuid'); process.exit(1); }
const resolvePrefabSubUuid = new Function(src.slice(start, end) + '\nreturn resolvePrefabSubUuid;')();
console.log('已从候选 main.js 提取 resolvePrefabSubUuid（' + (end - start) + ' 字符）');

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
// 通用无回退断言：失败返回不得携带主 uuid 作为 prefabSubUuid
function noFallback(id, r, glbUuid) {
    check(id, '无回退断言', !('prefabSubUuid' in r) || r.prefabSubUuid !== glbUuid,
        JSON.stringify(r));
}

const G = '11111111-1111-4111-8111-111111111111'; // 合成主 uuid
function legal(over) {
    const e = { importer: 'gltf-scene', imported: true, id: 'f16a4',
        uuid: G + '@f16a4', name: 'ground-v4.prefab' };
    return Object.assign(e, over || {});
}
function mesh() {
    return { importer: 'gltf-mesh', imported: true, id: '69262',
        uuid: G + '@69262', name: 'Mesh.mesh' };
}

// A1 真实完整 .meta
let r = resolvePrefabSubUuid('ground-v4', REAL_UUID, REAL.subMetas);
check('A1', '真实完整 .meta 唯一命中', r.ok === true && r.prefabSubUuid === REAL_UUID + '@f16a4',
    'prefabSubUuid=e8630a52-…@f16a4');

// A2 没有 gltf-scene
r = resolvePrefabSubUuid('ground-v4', G, { '69262': mesh() });
check('A2', '没有 gltf-scene 失败关闭', r.ok === false && r.reason.includes('有 0 个') && r.reason.includes('不回退'), r.reason);
noFallback('A2', r, G);

// A3 两个 gltf-scene
r = resolvePrefabSubUuid('ground-v4', G, {
    'f16a4': legal(),
    'aaaa1': legal({ id: 'aaaa1', uuid: G + '@aaaa1' })
});
check('A3', '两个 gltf-scene 失败关闭', r.ok === false && r.reason.includes('有 2 个'), r.reason);
noFallback('A3', r, G);

// A4 两个 gltf-scene 其一损坏
r = resolvePrefabSubUuid('ground-v4', G, {
    'f16a4': legal(),
    'aaaa1': { importer: 'gltf-scene' }
});
check('A4', '多候选其一损坏仍失败关闭（唯一性先判定）', r.ok === false && r.reason.includes('有 2 个'), r.reason);
noFallback('A4', r, G);

// A5 imported false
r = resolvePrefabSubUuid('ground-v4', G, { 'f16a4': legal({ imported: false }) });
check('A5', 'imported=false 失败关闭', r.ok === false, r.reason);
noFallback('A5', r, G);

// A6 imported 字符串 'true'
r = resolvePrefabSubUuid('ground-v4', G, { 'f16a4': legal({ imported: 'true' }) });
check('A6', "imported='true' 字符串失败关闭", r.ok === false, r.reason);
noFallback('A6', r, G);

// A7 imported 缺失
const e7 = legal(); delete e7.imported;
r = resolvePrefabSubUuid('ground-v4', G, { 'f16a4': e7 });
check('A7', 'imported 缺失失败关闭', r.ok === false, r.reason);
noFallback('A7', r, G);

// A8 id 缺失/空/非字符串
const e8a = legal(); delete e8a.id;
r = resolvePrefabSubUuid('ground-v4', G, { 'f16a4': e8a });
check('A8a', 'id 缺失失败关闭', r.ok === false, r.reason);
noFallback('A8a', r, G);
r = resolvePrefabSubUuid('ground-v4', G, { 'f16a4': legal({ id: '' }) });
check('A8b', 'id 空字符串失败关闭', r.ok === false, r.reason);
noFallback('A8b', r, G);
r = resolvePrefabSubUuid('ground-v4', G, { 'f16a4': legal({ id: 12345 }) });
check('A8c', 'id 非字符串失败关闭', r.ok === false, r.reason);
noFallback('A8c', r, G);

// A9 key !== id（其余自洽）
r = resolvePrefabSubUuid('ground-v4', G, {
    'f16a4': legal({ id: 'f16a5', uuid: G + '@f16a5' })
});
check('A9', 'key!==id 失败关闭', r.ok === false && r.reason.includes('不一致'), r.reason);
noFallback('A9', r, G);

// A10 key/id 带 @ 前缀
r = resolvePrefabSubUuid('ground-v4', G, { '@f16a4': legal() });
check('A10a', 'key 带 @ 前缀失败关闭（不归一化）', r.ok === false, r.reason);
noFallback('A10a', r, G);
r = resolvePrefabSubUuid('ground-v4', G, { 'f16a4': legal({ id: '@f16a4' }) });
check('A10b', 'id 带 @ 前缀失败关闭（不归一化）', r.ok === false, r.reason);
noFallback('A10b', r, G);

// A11 子 uuid id 段不匹配
r = resolvePrefabSubUuid('ground-v4', G, { 'f16a4': legal({ uuid: G + '@fffff' }) });
check('A11', '子 uuid id 段不匹配失败关闭', r.ok === false && r.reason.includes('uuid 不是'), r.reason);
noFallback('A11', r, G);

// A12 子 uuid 属另一资产
r = resolvePrefabSubUuid('ground-v4', G, {
    'f16a4': legal({ uuid: '22222222-2222-4222-8222-222222222222@f16a4' })
});
check('A12', '子 uuid 属另一资产失败关闭', r.ok === false, r.reason);
noFallback('A12', r, G);

// A13 子 uuid 为裸主 uuid
r = resolvePrefabSubUuid('ground-v4', G, { 'f16a4': legal({ uuid: G }) });
check('A13', '子 uuid 为裸主 uuid 失败关闭', r.ok === false, r.reason);
noFallback('A13', r, G);

// A14 name 错误/缺失
r = resolvePrefabSubUuid('ground-v4', G, { 'f16a4': legal({ name: 'ground-v4-copy.prefab' }) });
check('A14a', 'name 不匹配失败关闭', r.ok === false && r.reason.includes('名称不是'), r.reason);
noFallback('A14a', r, G);
const e14 = legal(); delete e14.name;
r = resolvePrefabSubUuid('ground-v4', G, { 'f16a4': e14 });
check('A14b', 'name 缺失失败关闭', r.ok === false, r.reason);
noFallback('A14b', r, G);

// A15 subMetas 为空
r = resolvePrefabSubUuid('ground-v4', G, {});
check('A15', 'subMetas 为空失败关闭', r.ok === false && r.reason.includes('有 0 个'), r.reason);
noFallback('A15', r, G);

// A16 子项 null / 非对象
let threw = false;
try { r = resolvePrefabSubUuid('ground-v4', G, { 'f16a4': null }); } catch (e) { threw = true; }
check('A16a', '子项 null 失败关闭不抛错', !threw && r.ok === false, threw ? 'threw' : r.reason);
if (!threw) noFallback('A16a', r, G);
threw = false;
try { r = resolvePrefabSubUuid('ground-v4', G, { 'f16a4': 'string' }); } catch (e) { threw = true; }
check('A16b', '子项非对象失败关闭不抛错', !threw && r.ok === false, threw ? 'threw' : r.reason);
if (!threw) noFallback('A16b', r, G);

// A17 无回退：静态检查候选源码步骤 2.5/3 区域
const stepStart = src.indexOf('// 2.5)');
const stepEnd = src.indexOf('const created = await callScene', stepStart);
const region = src.slice(stepStart, stepEnd);
check('A17a', '步骤2.5区域无 glbUuid 加载/兜底（仅识别入参）',
    !region.includes("callScene('createModelNode', [glbUuid") &&
    region.includes('resolvePrefabSubUuid(name, glbUuid, metaCheck.subMetas)'));
check('A17b', '步骤3 只传 sub.prefabSubUuid',
    src.includes("callScene('createModelNode', [sub.prefabSubUuid, name])") &&
    !src.includes("callScene('createModelNode', [glbUuid, name])"));

console.log('通过 ' + pass + ' 失败 ' + fail);
process.exit(fail === 0 ? 0 : 1);
