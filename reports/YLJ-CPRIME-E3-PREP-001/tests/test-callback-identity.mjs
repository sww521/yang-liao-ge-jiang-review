// YLJ-CPRIME-ISOLATED-INTEGRATION-001 E2：回调代次身份隔离 A–H（报告135 §2.2）
// Node 纯逻辑模拟注入：证明接收端+源头门逻辑顺序，不证明 Cocos 真实回调链（E4 待 Creator）。
import { SupportContactAdapter } from '../project/assets/scripts/core/SupportContactAdapter.ts';
import { CallbackSourceGate } from '../project/assets/scripts/core/CallbackIdentityGate.ts';
let pass = 0, fail = 0; const t = (n, c, extra='') => { c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n} ${extra}`); };
const N = { x: 0, y: 1, z: 0 }, PT = { x: 0, y: 0.4, z: 0 };
const OLD = { sceneId: 'scene-1', sceneVersion: 'v1', registryVersion: 'registry-1' };
const NEW = { sceneId: 'scene-1', sceneVersion: 'v1', registryVersion: 'registry-2' };
// 同 colliderId 'col-shared'：旧代次映射 platform-A，新代次映射 platform-B
function mkGen(identity, platformId) {
  const support = new SupportContactAdapter(
    { ...identity, platforms: [{ platformId, colliders: [{ colliderId: 'col-shared', idSource: 'collider.uuid' }] }] },
    { runId: 'run-' + identity.registryVersion, epochId: 'e1', configVersion: 'cfg1' });
  const gate = new CallbackSourceGate(identity);
  let velReads = 0;
  gate.register('col-shared', { platformId, readVel: () => { velReads++; return { x: 1, y: 0 }; } });
  gate.activate();
  const handler = gate.bindHandler(identity, (ev) => support.contactEvent(ev));
  return { support, gate, handler, velReads: () => velReads };
}
const ev = (type, step) => ({ type, colliderId: 'col-shared', idSource: 'collider.uuid',
  physicsStep: step, normal: N, contactPoint: PT });
const flags = (g, s, vel) => ({ registeredQueried: g.diagnostics.registeredQueries > 0,
  colliderMapQueried: s.diagnostics.colliderMapQueries > 0,
  platformVelRead: vel > 0, platformIdMapped: g.diagnostics.platformIdMappings > 0 });
const allFalse = f => !f.registeredQueried && !f.colliderMapQueried && !f.platformVelRead && !f.platformIdMapped;
function snap(gen, step) { const s = gen.support.stateSnapshot(step);
  return { active: s.active, allContacts: s.allContacts, supportValid: s.supportValid,
    supportVel: s.supportVel, platformId: s.platformId, registryVersion: s.registryVersion,
    physicsStep: step }; }
const sameSnap = (a, b) => JSON.stringify({ ...a, physicsStep: 0 }) === JSON.stringify({ ...b, physicsStep: 0 });

// 建立新代次有效支撑（B 前置亦复用）：新 handler enter step1
function established() { const g = mkGen(NEW, 'platform-B');
  const r = g.handler(ev('enter', 1)); return { g, r }; }

// B 新合法回调：两层通过、映射 platform-B、支撑建立
{ const { g, r } = established(); const s = snap(g, 2);
  t('B-new-legal-maps-platform-B', r.ok && s.supportValid && s.platformId === 'platform-B'
    && s.supportVel.x === 1, JSON.stringify({ r, s }));
  t('B-flags-all-true-path', g.gate.diagnostics.registeredQueries === 1
    && g.support.diagnostics.colliderMapQueries === 1 && g.velReads() === 1
    && g.gate.diagnostics.platformIdMappings === 1); }

// A 旧回调+同 colliderId：旧 handler 闭包带旧身份打进新代次 gate/support 必须拒绝
// 模拟：新 gate 已 active，旧闭包 handler 仍引用旧 gate 已 deactivate；
// 更强模拟：把旧身份事件直接送新 gate dispatch（迟到队列）与新 support。
for (const [name, type] of [['A-old-enter-same-collider', 'enter'], ['D-old-enter-late', 'enter'], ['E-old-exit-late', 'exit']]) {
  const { g } = established(); const before = snap(g, 2);
  const rq0 = g.gate.diagnostics.registeredQueries, cq0 = g.support.diagnostics.colliderMapQueries;
  const v0 = g.velReads(), m0 = g.gate.diagnostics.platformIdMappings;
  const r = g.gate.dispatch(OLD, ev(type, 2), e => g.support.contactEvent(e));
  const after = snap(g, 2);
  const f = { registeredQueried: g.gate.diagnostics.registeredQueries > rq0,
    colliderMapQueried: g.support.diagnostics.colliderMapQueries > cq0,
    platformVelRead: g.velReads() > v0, platformIdMapped: g.gate.diagnostics.platformIdMappings > m0 };
  t(name + '-rejected', !r.ok, JSON.stringify(r));
  t(name + '-four-flags-false', allFalse(f), JSON.stringify(f));
  t(name + '-state-unchanged', sameSnap(before, after), JSON.stringify({ before, after }));
  // 旧拒后新合法仍成功（stay 延续支撑）
  const r2 = g.handler(ev('stay', 3));
  t(name + '-then-new-stay-ok', r2.ok && snap(g, 4).supportValid === true);
}
// C 身份缺失逐字段（源头 dispatch + 接收端直送各一轮）
for (const field of ['sceneId', 'sceneVersion', 'registryVersion']) {
  const { g } = established(); const before = snap(g, 2);
  const bad = { ...NEW }; delete bad[field];
  const rq0 = g.gate.diagnostics.registeredQueries, cq0 = g.support.diagnostics.colliderMapQueries;
  const r = g.gate.dispatch(bad, ev('exit', 2), e => g.support.contactEvent(e));
  t('C-missing-' + field + '-source-rejected', !r.ok && r.reason.includes('identity-missing'));
  t('C-missing-' + field + '-no-query', g.gate.diagnostics.registeredQueries === rq0
    && g.support.diagnostics.colliderMapQueries === cq0 && sameSnap(before, snap(g, 2)));
  const cq1 = g.support.diagnostics.colliderMapQueries;
  const r2 = g.support.contactEvent({ ...ev('exit', 2), ...bad, platformVel: { x: 9, y: 0 } });
  t('C-missing-' + field + '-receiver-rejected-no-collidermap', !r2.ok
    && g.support.diagnostics.colliderMapQueries === cq1 && sameSnap(before, snap(g, 2)));
}
// F inactive：旧 gate deactivate 后旧 handler 到达，入口拒绝、零查询
{ const old = mkGen(OLD, 'platform-A'); old.handler(ev('enter', 1));
  old.gate.deactivate(); old.support.deactivate();
  const rq0 = old.gate.diagnostics.registeredQueries;
  const r = old.handler(ev('exit', 2));
  t('F-inactive-rejected', !r.ok && r.reason.includes('inactive'), JSON.stringify(r));
  t('F-inactive-no-registered-query', old.gate.diagnostics.registeredQueries === rq0);
  t('F-deactivate-clears-state', snap(old, 3).active.length === 0 && snap(old, 3).allContacts.length === 0);
  const r2 = old.support.contactEvent({ ...ev('enter', 3), ...OLD, platformVel: { x: 1, y: 0 } });
  t('F-receiver-inactive-rejected', !r2.ok && r2.reason.includes('inactive')); }
// G 伪造：旧闭包只能带旧身份——旧 handler 触发时事件身份恒为 OLD，
// 即使调用方在 ev 里塞入 NEW 身份字段也必须被闭包捕获值覆盖/拒绝，不得盖章成新。
{ const { g } = established(); const before = snap(g, 2);
  // 旧代次 handler 绑定在新 gate 的 sink 上（模拟残留监听未解绑成功的最坏情况）：
  const staleHandler = g.gate.bindHandler(OLD, e => g.support.contactEvent(e));
  const r = staleHandler({ ...ev('exit', 2), ...NEW }); // 试图伪造新身份
  t('G-forged-new-identity-rejected', !r.ok, JSON.stringify(r));
  t('G-state-unchanged', sameSnap(before, snap(g, 2)));
  const rec = g.support.events[g.support.events.length - 1];
  t('G-record-keeps-original-identity', !rec || rec.registryVersion !== 'registry-2'
    || rec.type !== 'exit' || rec.reason !== 'ok', JSON.stringify(rec)); }
// H 部分匹配：sceneId/sceneVersion 同、registryVersion 旧/未来/畸形均拒
for (const [label, rv] of [['old', 'registry-1'], ['future', 'registry-99'], ['malformed', ''], ['malformed-type', 42]]) {
  const { g } = established(); const before = snap(g, 2);
  const cq0 = g.support.diagnostics.colliderMapQueries;
  const r = g.gate.dispatch({ ...NEW, registryVersion: rv }, ev('exit', 2),
    e => g.support.contactEvent(e));
  t('H-partial-' + label + '-rejected', !r.ok && sameSnap(before, snap(g, 2))
    && g.support.diagnostics.colliderMapQueries === cq0, JSON.stringify(r));
}
// 接收端单独：身份不匹配直送 support，colliderMap 零查询、record 记原始身份不盖章
{ const { g } = established(); const cq0 = g.support.diagnostics.colliderMapQueries;
  const r = g.support.contactEvent({ ...ev('exit', 2), ...OLD, platformVel: { x: 9, y: 0 } });
  const rec = g.support.events[g.support.events.length - 1];
  t('receiver-mismatch-no-collidermap', !r.ok && g.support.diagnostics.colliderMapQueries === cq0);
  t('receiver-record-original-identity', rec.registryVersion === 'registry-1'
    && rec.platformId === null, JSON.stringify(rec)); }
// 生命周期：卸载旧->新代次同 colliderId 映射 B，旧 handler 迟到不污染
{ const old = mkGen(OLD, 'platform-A'); old.handler(ev('enter', 1));
  old.gate.deactivate(); old.support.deactivate();
  const nw = mkGen(NEW, 'platform-B'); const rB = nw.handler(ev('enter', 1));
  const rOld = old.handler(ev('exit', 2));
  t('lifecycle-new-maps-B-old-late-rejected', rB.ok && snap(nw, 2).platformId === 'platform-B'
    && !rOld.ok && snap(nw, 2).supportValid === true); }
console.log(`CALLBACK-IDENTITY E2: ${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
