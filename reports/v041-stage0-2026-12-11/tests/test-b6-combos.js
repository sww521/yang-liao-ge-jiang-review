'use strict';
// B6 七组合逐项直测：从 v0.4.1 main.js 提取 consistencyGate 等函数，注入假依赖。
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'ylgj-prefab-auto', 'main.js'), 'utf8');
const start = src.indexOf('function e21(');
const end = src.indexOf('\nfunction collectPrefabRefs');
if (start < 0 || end < 0) { process.stdout.write('FAIL extract\n'); process.exit(1); }
const qStart = src.indexOf('async function queryAssetInfoStrict');
const qEnd = src.indexOf('\n// ---- 场景脚本桥', qStart);
if (qStart < 0 || qEnd < 0) { process.stdout.write('FAIL extract strict\n'); process.exit(1); }
const body = src.slice(qStart, qEnd) + '\n' + src.slice(start, end);

let pass = 0, fail = 0;
function check(id, label, cond) {
  process.stdout.write((cond ? 'PASS ' : 'FAIL ') + id + ' ' + label + '\n');
  if (cond) pass++; else fail++;
}
const P = '22222222-2222-4222-8222-222222222222';
function makeGate(state) {
  const logs = [];
  const sandbox = {
    fs: { existsSync: () => state.diskExists, statSync: () => ({ size: 100 }),
          readFileSync: () => JSON.stringify({ uuid: state.diskUuid }) },
    Editor: { Message: { request: async (t, m) => {
      if (m === 'refresh-asset') { if (state.onRefresh) state.onRefresh(); return true; }
      if (m === 'query-asset-info') return state.assetUuid ? { uuid: state.assetUuid } : null;
      return null; } } },
    error: m => logs.push(m), log: m => logs.push(m), warn: m => logs.push(m),
    prefabUrl: n => 'db://assets/resources/level1/' + n + '.prefab',
    prefabDiskPath: n => '/fake/' + n + '.prefab',
    verifyPrefabFileSafe: () => state.verifyOk ? { ok: true } : { ok: false, reason: '假校验失败' },
    UUID_RE: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    crypto: require('crypto'),
  };
  const fn = new Function(...Object.keys(sandbox), body + '\nreturn consistencyGate;')(...Object.values(sandbox));
  return { gate: fn, logs };
}
(async () => {
  let s = { assetUuid: P, diskExists: true, diskUuid: P, verifyOk: true };
  let g = makeGate(s);
  let r = await g.gate('x', P, 'g', true);
  check('C1', '组合1 一致放行无E21', r.ok && r.combo === 1 && !g.logs.some(l => l.includes('不一致，已停止')));

  s = { assetUuid: P, diskExists: true, diskUuid: P, verifyOk: false };
  g = makeGate(s); r = await g.gate('x', P, 'g', true);
  check('C2', '组合2 损坏E21拒绝', !r.ok && r.combo === 2 && g.logs.some(l => l.includes('磁盘文件：损坏')));

  s = { assetUuid: P, diskExists: false, diskUuid: null, verifyOk: false };
  g = makeGate(s); r = await g.gate('x', null, 'g', false);
  check('C3', '组合3 刷新后asset-db仍有UUID磁盘仍无 fail-closed拒绝创建', !r.ok && r.combo === 3 && r.action !== 'create' && g.logs.some(l => l.includes('磁盘文件：无') && l.includes('禁止在 asset-db 仍有旧资源记录时重新创建')));
  s = { assetUuid: P, diskExists: false, diskUuid: null, verifyOk: false, onRefresh: () => { s.assetUuid = null; } };
  g = makeGate(s); r = await g.gate('x', null, 'g', false);
  check('C3b', '组合3 刷新后记录消失磁盘仍无 按组合5允许新建', r.ok && r.combo === 5 && r.action === 'create');

  s = { assetUuid: null, diskExists: true, diskUuid: P, verifyOk: true };
  g = makeGate(s); r = await g.gate('x', null, 'g', false);
  check('C4', '组合4 fail-closed禁止重建', !r.ok && r.combo === 4 && g.logs.some(l => l.includes('禁止自动重新创建')));

  s = { assetUuid: null, diskExists: false, diskUuid: null, verifyOk: false };
  g = makeGate(s); r = await g.gate('x', null, 'g', false);
  check('C5', '组合5 未生成创建无E21', r.ok && r.combo === 5 && r.action === 'create' && g.logs.length === 0);

  s = { assetUuid: P, diskExists: true, diskUuid: '33333333-3333-4333-8333-333333333333', verifyOk: true };
  g = makeGate(s); r = await g.gate('x', P, 'g', true);
  check('C6', '组合6 仍不一致停下标记一致', !r.ok && r.combo === 6 && g.logs.some(l => l.includes('标记 uuid：一致')) && g.logs.some(l => l.includes('刷新前')) && g.logs.some(l => l.includes('刷新后')));

  s = { assetUuid: P, diskExists: true, diskUuid: P, verifyOk: true };
  g = makeGate(s); r = await g.gate('x', null, 'g', true);
  check('C7', '组合7 无标记E21拒绝', !r.ok && r.combo === 7 && g.logs.some(l => l.includes('标记 uuid：无标记')));

  process.stdout.write('TOTAL pass=' + pass + ' fail=' + fail + '\n');
  process.exit(fail ? 1 : 0);
})();
