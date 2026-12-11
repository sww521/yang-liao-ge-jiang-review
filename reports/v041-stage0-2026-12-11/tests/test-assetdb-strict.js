'use strict';
/*
 * v0.4.1 阶段0 第三轮：AssetDB 严格三态查询真实依赖行为 Mock。
 * 被测对象为 main.js 真实 queryAssetInfoStrict() / refreshAsset() /
 * consistencyGate() / createOnePrefabInner()（逐字提取），不把
 * queryAssetInfo 替换为固定返回值；唯一注入的是 Editor.Message.request
 * 假实现（模拟编辑器 asset-db 的成功/不存在/抛错/异常结构/刷新失败），
 * 由它驱动真实包装函数的错误分支，再验证一致性门如何处理。
 * verifyPrefabFileSafe 为预设假函数（文件校验本身由
 * test-verify-real.js 真实函数套件覆盖），本套件只证明查询判定与
 * fail-closed 入口逻辑。Mock ≠ Creator 实机验证；UUID 均为合成值。
 */
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'ylgj-prefab-auto', 'main.js'), 'utf8');
function slice(a, b) {
  const i = src.indexOf(a), j = src.indexOf(b, i);
  if (i < 0 || j < 0) { process.stdout.write('FAIL extract ' + a + '\n'); process.exit(1); }
  return src.slice(i, j);
}
const strictBody = slice('async function queryAssetInfoStrict', '\n// ---- 场景脚本桥');
const gateBody = slice('function e21(', '\nfunction collectPrefabRefs');
const innerBody = slice('async function createOnePrefabInner', '\n// ---- 运行一批名字');

let pass = 0, fail = 0;
function check(id, label, cond, extra) {
  process.stdout.write((cond ? 'PASS ' : 'FAIL ') + id + ' ' + label + (extra ? ' :: ' + extra : '') + '\n');
  if (cond) pass++; else fail++;
}
const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';
const GLB = '99999999-9999-4999-8999-999999999999';
const PREFAB = '[{"__type__":"cc.Prefab"}]';

// state.query(url, callIndexForUrl) -> value to return or {throw:msg}
// state.refresh(state) -> value or {throw:msg}; may mutate state
function makeEnv(state) {
  const logs = [];
  const files = state.files || {};
  state.files = files;
  const queryCounts = {};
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
      if (m === 'refresh-asset') {
        const r = state.refresh ? state.refresh(state) : true;
        if (r && r.throw) throw new Error(r.throw);
        return r;
      }
      if (m === 'query-asset-info') {
        queryCounts[url] = (queryCounts[url] || 0) + 1;
        const r = state.query(url, queryCounts[url], state);
        if (r && r.throw) throw new Error(r.throw);
        return r;
      }
      return null;
    } } },
    error: m => logs.push(m), log: m => logs.push(m), warn: m => logs.push(m),
    prefabUrl: n => 'db://assets/resources/level1/' + n + '.prefab',
    glbUrl: n => 'db://assets/resources/level1/' + n + '.glb',
    prefabDiskPath: n => '/fake/' + n + '.prefab',
    verifyPrefabFileSafe: () => state.verifyOk === false
      ? { ok: false, reason: '假六项校验失败' }
      : { ok: true, size: 10, glbSize: 10, metaSubCount: 1, meshRefs: 1 },
    readAndValidateGlbMeta: () => ({ ok: false, reason: '不应到达' }),
    resolvePrefabSubUuid: () => ({ ok: false, reason: '不应到达' }),
    callScene: async () => { state.createdNode = true; return { ok: true, uuid: 'node' }; },
    sendCreatePrefab: async () => { state.createSent = true; },
    cleanupSceneNode: async () => {},
    sleep: async () => {},
    CREATE_PREFAB_TIMEOUT_MS: 10, CREATE_PREFAB_POLL_MS: 1,
  };
  const keys = Object.keys(sandbox), vals = keys.map(k => sandbox[k]);
  const api = new Function(...keys,
    strictBody + '\n' + gateBody +
    '\nreturn { queryAssetInfoStrict, refreshAsset, consistencyGate };')(...vals);
  sandbox.consistencyGate = api.consistencyGate;
  const inner = new Function(...Object.keys(sandbox),
    strictBody + '\n' + innerBody + '\nreturn createOnePrefabInner;')
    (...Object.keys(sandbox).map(k => sandbox[k]));
  return { api, gate: api.consistencyGate, inner, logs };
}
function unchanged(state, before) {
  return JSON.stringify(state.files) === before && !state.deleted && !state.written &&
    !state.createSent && !state.createdNode;
}
const prefabQuery = (fn) => (url, n, st) => url.endsWith('.glb') ? { uuid: GLB } : fn(url, n, st);

(async () => {
  // ---- 真实包装函数三态 ----
  let st = { query: () => ({ uuid: A }) };
  let env = makeEnv(st);
  let q = await env.api.queryAssetInfoStrict('db://x.prefab');
  check('S1a', '包装:存在+有效UUID -> exists', q.state === 'exists' && q.uuid === A);

  st = { query: () => null }; env = makeEnv(st);
  q = await env.api.queryAssetInfoStrict('db://x.prefab');
  check('S1b', '包装:返回null -> absent(确认不存在)', q.state === 'absent');

  st = { query: () => ({ throw: 'asset-db boom' }) }; env = makeEnv(st);
  q = await env.api.queryAssetInfoStrict('db://x.prefab');
  check('S1c', '包装:请求抛错 -> error(非absent)', q.state === 'error' && /asset-db boom/.test(q.reason) && /db:\/\/x\.prefab/.test(q.reason));

  const badShapes = ['str', 42, [], {}, { uuid: 123 }, { uuid: 'not-a-uuid' }, { uuid: '' }];
  let allErr = true;
  for (const shape of badShapes) {
    const e2 = makeEnv({ query: () => shape });
    const q2 = await e2.api.queryAssetInfoStrict('db://x.prefab');
    if (q2.state !== 'error') allErr = false;
  }
  check('S1d', '包装:异常结构/UUID无效(' + badShapes.length + '种) -> error', allErr);

  st = { query: () => null, refresh: () => true }; env = makeEnv(st);
  let rf = await env.api.refreshAsset('db://x.prefab');
  check('S2a', 'refreshAsset成功 -> {ok:true}', rf.ok === true);
  st = { query: () => null, refresh: () => ({ throw: 'refresh boom' }) }; env = makeEnv(st);
  rf = await env.api.refreshAsset('db://x.prefab');
  check('S2b', 'refreshAsset抛错 -> {ok:false,reason}', rf.ok === false && /refresh boom/.test(rf.reason));

  // ---- gate 初次查询失败，磁盘无文件：拒绝新建（不得组合5） ----
  st = { files: {}, query: prefabQuery(() => ({ throw: 'db down' })) };
  let before = JSON.stringify(st.files); env = makeEnv(st);
  let r = await env.gate('x', null, GLB, false);
  check('S3', '初次查询抛错+磁盘无文件 gate拒绝不create', !r.ok && r.action !== 'create' && unchanged(st, before) &&
    env.logs.some(l => l.includes('查询失败') && l.includes('禁止按组合 5 新建')));
  st = { files: {}, query: prefabQuery(() => ({ throw: 'db down' })) };
  before = JSON.stringify(st.files); env = makeEnv(st);
  r = await env.inner('x', {});
  check('S3b', '初次查询抛错 inner停下不新建', !r.ok && unchanged(st, before));

  st = { files: {}, query: prefabQuery(() => ({ uuid: 'bad-uuid' })) };
  before = JSON.stringify(st.files); env = makeEnv(st);
  r = await env.gate('x', null, GLB, false);
  check('S4', '初次查询异常结构 gate拒绝不create', !r.ok && r.action !== 'create' && unchanged(st, before));

  // ---- 组合3：刷新后查询抛错拒绝；确认不存在允许组合5 ----
  st = { files: {}, query: prefabQuery((u, n) => n === 1 ? { uuid: A } : ({ throw: 'db down after refresh' })) };
  before = JSON.stringify(st.files); env = makeEnv(st);
  r = await env.gate('x', null, GLB, false);
  check('S5', '组合3刷新后查询抛错 拒绝新建无删写', !r.ok && r.combo === 3 && r.action !== 'create' && unchanged(st, before));

  st = { files: {}, query: prefabQuery((u, n) => n === 1 ? { uuid: A } : null) };
  before = JSON.stringify(st.files); env = makeEnv(st);
  r = await env.gate('x', null, GLB, false);
  check('S6', '组合3刷新后确认不存在 按组合5允许新建', r.ok && r.combo === 5 && r.action === 'create' && unchanged(st, before));

  st = { files: {}, query: prefabQuery(() => ({ uuid: A })), refresh: () => ({ throw: 'refresh boom' }) };
  before = JSON.stringify(st.files); env = makeEnv(st);
  r = await env.gate('x', null, GLB, false);
  check('S6b', '组合3刷新失败 停止不create', !r.ok && r.combo === 3 && r.action !== 'create' && unchanged(st, before));

  // ---- 组合4/6 刷新失败与刷新后查询失败：停止保留 ----
  st = { files: { '/fake/x.prefab': PREFAB, '/fake/x.prefab.meta': JSON.stringify({ uuid: A }) },
         query: prefabQuery(() => null), refresh: () => ({ throw: 'refresh boom' }) };
  before = JSON.stringify(st.files); env = makeEnv(st);
  r = await env.gate('x', null, GLB, false);
  check('S7', '组合4刷新失败 停止保留文件', !r.ok && r.combo === 4 && unchanged(st, before));

  st = { files: { '/fake/x.prefab': PREFAB, '/fake/x.prefab.meta': JSON.stringify({ uuid: B }) },
         query: prefabQuery(() => ({ uuid: A })), refresh: () => ({ throw: 'refresh boom' }) };
  before = JSON.stringify(st.files); env = makeEnv(st);
  r = await env.gate('x', A, GLB, true);
  check('S8', '组合6刷新失败 停止保留文件', !r.ok && r.combo === 6 && unchanged(st, before));

  st = { files: { '/fake/x.prefab': PREFAB, '/fake/x.prefab.meta': JSON.stringify({ uuid: A }) },
         query: prefabQuery((u, n) => n === 1 ? null : ({ throw: 'db down' })) };
  before = JSON.stringify(st.files); env = makeEnv(st);
  r = await env.gate('x', null, GLB, false);
  check('S9', '组合4刷新后查询抛错 停止保留文件', !r.ok && r.combo === 4 && unchanged(st, before));

  st = { files: { '/fake/x.prefab': PREFAB, '/fake/x.prefab.meta': JSON.stringify({ uuid: B }) },
         query: prefabQuery((u, n) => n === 1 ? { uuid: A } : ({ throw: 'db down' })) };
  before = JSON.stringify(st.files); env = makeEnv(st);
  r = await env.gate('x', A, GLB, true);
  check('S10', '组合6刷新后查询抛错 停止保留文件', !r.ok && r.combo === 6 && unchanged(st, before));

  // ---- inner GLB 查询抛错：拒绝，不进新建 ----
  st = { files: {}, query: (url) => url.endsWith('.glb') ? ({ throw: 'db down' }) : null };
  before = JSON.stringify(st.files); env = makeEnv(st);
  r = await env.inner('x', {});
  check('S11', 'inner GLB查询抛错 拒绝不新建', !r.ok && /查询 GLB 失败/.test(r.error) && unchanged(st, before));

  // ---- 对照：初次确认不存在+磁盘无文件仍可组合5 ----
  st = { files: {}, query: prefabQuery(() => null) };
  env = makeEnv(st);
  r = await env.gate('x', null, GLB, false);
  check('S12', '对照:确认不存在+磁盘无 组合5允许新建', r.ok && r.combo === 5 && r.action === 'create');


  // ---- 第四轮：refresh-asset 显式返回 false 必须判失败 ----
  st = { query: () => null, refresh: () => false }; env = makeEnv(st);
  rf = await env.api.refreshAsset('db://x.prefab');
  check('S13', 'refreshAsset显式返回false -> {ok:false}', rf.ok === false && /明确返回 false/.test(rf.reason));

  st = { query: () => null, refresh: () => undefined }; env = makeEnv(st);
  rf = await env.api.refreshAsset('db://x.prefab');
  check('S13b', 'refreshAsset返回undefined -> {ok:true}(不擅自判失败)', rf.ok === true);

  st = { files: {}, query: prefabQuery(() => ({ uuid: A })), refresh: () => false };
  before = JSON.stringify(st.files); env = makeEnv(st);
  r = await env.gate('x', null, GLB, false);
  check('S14', '组合3刷新返回false 立即停止不create', !r.ok && r.combo === 3 && r.action !== 'create' && unchanged(st, before));

  st = { files: { '/fake/x.prefab': PREFAB, '/fake/x.prefab.meta': JSON.stringify({ uuid: A }) },
         query: prefabQuery(() => null), refresh: () => false };
  before = JSON.stringify(st.files); env = makeEnv(st);
  r = await env.gate('x', null, GLB, false);
  check('S15', '组合4刷新返回false 立即停止保留文件', !r.ok && r.combo === 4 && r.action !== 'create' && unchanged(st, before));

  st = { files: { '/fake/x.prefab': PREFAB, '/fake/x.prefab.meta': JSON.stringify({ uuid: B }) },
         query: prefabQuery(() => ({ uuid: A })), refresh: () => false };
  before = JSON.stringify(st.files); env = makeEnv(st);
  r = await env.gate('x', A, GLB, true);
  check('S16', '组合6刷新返回false 立即停止保留文件', !r.ok && r.combo === 6 && r.action !== 'create' && unchanged(st, before));

  process.stdout.write('TOTAL pass=' + pass + ' fail=' + fail + '\n');
  process.exit(fail ? 1 : 0);
})();
