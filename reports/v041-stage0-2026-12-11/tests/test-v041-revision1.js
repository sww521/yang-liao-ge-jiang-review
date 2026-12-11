'use strict';
// v0.4.1 阶段0 第一轮修订新增 Mock 9 项：从 main.js 提取真实
// consistencyGate / createOnePrefabInner / validateLayout，注入假依赖与
// 内存文件系统；涉及已有 Prefab 的失败用例断言原文件不变、不删、不覆盖、不重建。
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'ylgj-prefab-auto', 'main.js'), 'utf8');
function slice(a, b) {
  const i = src.indexOf(a), j = src.indexOf(b, i);
  if (i < 0 || j < 0) { process.stdout.write('FAIL extract ' + a + '\n'); process.exit(1); }
  return src.slice(i, j);
}
const strictBody = slice('async function queryAssetInfoStrict', '\n// ---- 场景脚本桥');
const gateBody = strictBody + '\n' + slice('function e21(', '\nfunction collectPrefabRefs');
const innerBody = slice('async function createOnePrefabInner', '\n// ---- 运行一批名字');
const layoutBody = slice('const LAYOUT_ASSET_WHITELIST', '\n// ---- 排除检查');

let pass = 0, fail = 0;
function check(id, label, cond) {
  process.stdout.write((cond ? 'PASS ' : 'FAIL ') + id + ' ' + label + '\n');
  if (cond) pass++; else fail++;
}
const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';
const PREFAB = '[{"__type__":"cc.Prefab"}]';

// state: { assetUuid, onRefresh(state), files: {path:content}, verifyOk }
function makeEnv(state) {
  const logs = [];
  const files = state.files;
  const fakeFs = {
    existsSync: p => Object.prototype.hasOwnProperty.call(files, p),
    readFileSync: (p, enc) => {
      if (!Object.prototype.hasOwnProperty.call(files, p)) throw new Error('ENOENT ' + p);
      return enc ? files[p] : Buffer.from(files[p], 'utf8');
    },
    statSync: p => ({ size: Buffer.byteLength(files[p] || '') }),
    unlinkSync: p => { delete files[p]; state.deleted = (state.deleted || []).concat(p); },
    writeFileSync: (p, c) => { files[p] = String(c); state.written = (state.written || []).concat(p); },
  };
  const sandbox = {
    fs: fakeFs, crypto: require('crypto'),
    UUID_RE: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    Editor: { Message: { request: async (t, m, url) => {
      if (m === 'refresh-asset') { if (state.onRefresh) state.onRefresh(state); return true; }
      if (m === 'query-asset-info') {
        if (url && url.endsWith('.glb')) return { uuid: '99999999-9999-4999-8999-999999999999' };
        return state.assetUuid ? { uuid: state.assetUuid } : null;
      }
      return null; } } },
    error: m => logs.push(m), log: m => logs.push(m), warn: m => logs.push(m),
    prefabUrl: n => 'db://assets/resources/level1/' + n + '.prefab',
    glbUrl: n => 'db://assets/resources/level1/' + n + '.glb',
    prefabDiskPath: n => '/fake/' + n + '.prefab',
    verifyPrefabFileSafe: () => state.verifyOk ? { ok: true, size: 10, glbSize: 10, metaSubCount: 1, meshRefs: 1 } : { ok: false, reason: '假六项校验失败' },
    readAndValidateGlbMeta: () => ({ ok: false, reason: '不应到达' }),
    resolvePrefabSubUuid: () => ({ ok: false, reason: '不应到达' }),
    callScene: async () => { state.createdNode = true; return { ok: true, uuid: 'node' }; },
    sendCreatePrefab: async () => { state.createSent = true; },
    cleanupSceneNode: async () => {},
    sleep: async () => {},
    CREATE_PREFAB_TIMEOUT_MS: 10, CREATE_PREFAB_POLL_MS: 1,
  };
  const keys = Object.keys(sandbox), vals = keys.map(k => sandbox[k]);
  const gate = new Function(...keys, gateBody + '\nreturn consistencyGate;')(...vals);
  sandbox.consistencyGate = gate;
  const inner = new Function(...Object.keys(sandbox), strictBody + '\n' + innerBody + '\nreturn createOnePrefabInner;')(...Object.keys(sandbox).map(k => sandbox[k]));
  return { gate, inner, logs };
}
function unchanged(state, before) {
  return JSON.stringify(state.files) === before && !state.deleted && !state.written && !state.createSent && !state.createdNode;
}

(async () => {
  // ① 组合4 刷新恢复但磁盘 UUID 不一致
  let st = { assetUuid: null, verifyOk: true,
    files: { '/fake/x.prefab': PREFAB, '/fake/x.prefab.meta': JSON.stringify({ uuid: B }) },
    onRefresh: s => { s.assetUuid = A; } };
  let before = JSON.stringify(st.files);
  let env = makeEnv(st);
  let r = await env.gate('x', null, 'g', false);
  check('R1', '组合4刷新恢复但UUID不一致 fail-closed不删不覆盖', !r.ok && r.combo === 4 && unchanged(st, before) && env.logs.some(l => l.includes('SHA-256')));

  // ② 组合4 刷新恢复但六项校验失败
  st = { assetUuid: null, verifyOk: false,
    files: { '/fake/x.prefab': PREFAB, '/fake/x.prefab.meta': JSON.stringify({ uuid: A }) },
    onRefresh: s => { s.assetUuid = A; } };
  before = JSON.stringify(st.files); env = makeEnv(st);
  r = await env.gate('x', null, 'g', false);
  check('R2', '组合4刷新恢复但校验失败 fail-closed', !r.ok && r.combo === 4 && unchanged(st, before));

  // ③ 组合4 刷新恢复但 .prefab.meta 缺失
  st = { assetUuid: null, verifyOk: true,
    files: { '/fake/x.prefab': PREFAB },
    onRefresh: s => { s.assetUuid = A; } };
  before = JSON.stringify(st.files); env = makeEnv(st);
  r = await env.gate('x', null, 'g', false);
  check('R3', '组合4刷新恢复但.meta缺失 fail-closed', !r.ok && r.combo === 4 && unchanged(st, before) && env.logs.some(l => l.includes('missing')));

  // ④ 组合6 .prefab.meta 缺失/损坏/UUID无法读取（三子例）
  const sub4 = [
    ['缺失', { '/fake/x.prefab': PREFAB }],
    ['损坏', { '/fake/x.prefab': PREFAB, '/fake/x.prefab.meta': 'not-json{' }],
    ['UUID无效', { '/fake/x.prefab': PREFAB, '/fake/x.prefab.meta': JSON.stringify({ uuid: 'bad' }) }],
  ];
  let ok4 = true;
  for (const [label, files] of sub4) {
    st = { assetUuid: A, verifyOk: true, files };
    before = JSON.stringify(st.files); env = makeEnv(st);
    r = await env.gate('x', A, 'g', true);
    const one = !r.ok && r.combo === 6 && unchanged(st, before);
    process.stdout.write((one ? 'PASS ' : 'FAIL ') + 'R4-' + label + ' 组合6磁盘UUID无法读取停下保留\n');
    if (!one) ok4 = false;
  }
  check('R4', '组合6 .meta缺失/损坏/UUID无效三子例全停下', ok4);

  // ⑤ 组合3 刷新后文件出现但 UUID 不一致
  st = { assetUuid: A, verifyOk: true, files: {},
    onRefresh: s => { s.files['/fake/x.prefab'] = PREFAB; s.files['/fake/x.prefab.meta'] = JSON.stringify({ uuid: B }); } };
  env = makeEnv(st);
  r = await env.gate('x', null, 'g', false);
  check('R5', '组合3刷新后文件出现UUID不一致停下不重建', !r.ok && r.combo === 3 && !st.deleted && !st.written);

  // ⑥ 组合3 刷新后文件出现但六项失败
  st = { assetUuid: A, verifyOk: false, files: {},
    onRefresh: s => { s.files['/fake/x.prefab'] = PREFAB; s.files['/fake/x.prefab.meta'] = JSON.stringify({ uuid: A }); } };
  env = makeEnv(st);
  r = await env.gate('x', null, 'g', false);
  check('R6', '组合3刷新后文件出现校验失败停下', !r.ok && r.combo === 3 && !st.deleted && !st.written);

  // ⑦ asset-db 已有 Prefab 但磁盘 UUID 不一致：createOnePrefabInner 不得绕过 gate 跳过
  st = { assetUuid: A, verifyOk: true,
    files: { '/fake/x.prefab': PREFAB, '/fake/x.prefab.meta': JSON.stringify({ uuid: B }) } };
  before = JSON.stringify(st.files); env = makeEnv(st);
  r = await env.inner('x', {});
  check('R7', '已有Prefab不一致 inner经gate停下不跳过不重建', !r.ok && !r.skipped && unchanged(st, before) && env.logs.some(l => l.includes('组合 6')));
  // ⑦b 一致时正常跳过（证明入口走 gate 放行而非直达）
  st = { assetUuid: A, verifyOk: true,
    files: { '/fake/x.prefab': PREFAB, '/fake/x.prefab.meta': JSON.stringify({ uuid: A }) } };
  env = makeEnv(st);
  r = await env.inner('x', {});
  check('R7b', '已有Prefab一致 inner经gate跳过', r.ok && r.skipped && r.prefabUuid === A);

  // ⑧⑨ 布局白名单与 id/asset 空缺
  const validateLayout = new Function(layoutBody + '\nreturn validateLayout;')();
  const layout = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'ylgj-prefab-auto', 'layout.json'), 'utf8'));
  check('R8a', '真实layout自检通过', validateLayout(layout).ok);
  const bad1 = JSON.parse(JSON.stringify(layout)); bad1.instances[0].asset = 'not-in-whitelist';
  check('R8', '白名单外资产拒绝', !validateLayout(bad1).ok);
  const bad2 = JSON.parse(JSON.stringify(layout)); bad2.instances[0].asset = '';
  const bad3 = JSON.parse(JSON.stringify(layout)); delete bad3.instances[0].id;
  const bad4 = JSON.parse(JSON.stringify(layout)); bad4.instances[0].id = '';
  check('R9', 'asset/id缺失或为空拒绝', !validateLayout(bad2).ok && !validateLayout(bad3).ok && !validateLayout(bad4).ok);

  // ⑩ 第二轮：组合3 刷新后 asset-db 仍有 UUID、磁盘仍无文件 → fail-closed 拒绝创建
  st = { assetUuid: A, verifyOk: true, files: {} };
  before = JSON.stringify(st.files); env = makeEnv(st);
  r = await env.gate('x', null, 'g', false);
  check('R10', '组合3刷新后asset-db仍有UUID磁盘仍无 拒绝创建不删不写', !r.ok && r.combo === 3 && r.action !== 'create' && unchanged(st, before) && env.logs.some(l => l.includes(A) && l.includes('/fake/x.prefab')));
  // ⑩b 经 inner 入口同样不得进入新建（不调 createModelNode/sendCreatePrefab）
  st = { assetUuid: A, verifyOk: true, files: {} };
  before = JSON.stringify(st.files); env = makeEnv(st);
  r = await env.inner('x', {});
  check('R10b', '组合3危险态 inner停下不新建', !r.ok && unchanged(st, before));

  // ⑪ 第二轮：组合3 刷新后 asset-db 记录消失、磁盘仍无文件 → 按组合5允许新建
  st = { assetUuid: A, verifyOk: true, files: {},
    onRefresh: s => { s.assetUuid = null; } };
  before = JSON.stringify(st.files); env = makeEnv(st);
  r = await env.gate('x', null, 'g', false);
  check('R11', '组合3刷新后记录消失磁盘仍无 按组合5允许新建无删写', r.ok && r.combo === 5 && r.action === 'create' && unchanged(st, before));

  process.stdout.write('TOTAL pass=' + pass + ' fail=' + fail + '\n');
  process.exit(fail ? 1 : 0);
})();
