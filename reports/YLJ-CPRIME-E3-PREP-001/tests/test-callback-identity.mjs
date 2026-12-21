// YLJ-CPRIME-ISOLATED-INTEGRATION-001 E2：回调代次身份隔离 A–H（报告135 §2.2）
// Node 纯逻辑模拟注入：证明接收端+源头门逻辑顺序，不证明 Cocos 真实回调链（E4 待 Creator）。
import { SupportContactAdapter } from '../project/assets/scripts/core/SupportContactAdapter.ts';
import { CallbackSourceGate } from '../project/assets/scripts/core/CallbackIdentityGate.ts';
import { deliverContactEvent } from '../project/assets/scripts/core/ContactDelivery.ts';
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
  platformVelRead: vel > 0, platformIdMapped: g.support.diagnostics.platformIdMappings > 0 });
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
    && g.support.diagnostics.platformIdMappings === 1); }

// A 旧回调+同 colliderId：旧 handler 闭包带旧身份打进新代次 gate/support 必须拒绝
// 模拟：新 gate 已 active，旧闭包 handler 仍引用旧 gate 已 deactivate；
// 更强模拟：把旧身份事件直接送新 gate dispatch（迟到队列）与新 support。
for (const [name, type] of [['A-old-enter-same-collider', 'enter'], ['D-old-enter-late', 'enter'], ['E-old-exit-late', 'exit']]) {
  const { g } = established(); const before = snap(g, 2);
  const rq0 = g.gate.diagnostics.registeredQueries, cq0 = g.support.diagnostics.colliderMapQueries;
  const v0 = g.velReads(), m0 = g.support.diagnostics.platformIdMappings;
  const r = g.gate.dispatch(OLD, ev(type, 2), e => g.support.contactEvent(e));
  const after = snap(g, 2);
  const f = { registeredQueried: g.gate.diagnostics.registeredQueries > rq0,
    colliderMapQueried: g.support.diagnostics.colliderMapQueries > cq0,
    platformVelRead: g.velReads() > v0, platformIdMapped: g.support.diagnostics.platformIdMappings > m0 };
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
// G 伪造（REVISE-001 差异证据）：旧闭包塞入新身份，须以调用前后差异证明
// sink 未执行、接收端事件未新增，不得借此前记录判定。
{ const { g } = established(); const before = snap(g, 2);
  let sinkCalls = 0;
  const staleHandler = g.gate.bindHandler(OLD, e => { sinkCalls++; return g.support.contactEvent(e); });
  const evLen0 = g.support.events.length;
  const cq0 = g.support.diagnostics.colliderMapQueries, m0 = g.support.diagnostics.platformIdMappings;
  const rq0 = g.gate.diagnostics.registeredQueries, v0 = g.velReads();
  const rej0 = g.gate.diagnostics.rejected;
  const r = staleHandler({ ...ev('exit', 2), ...NEW }); // 试图伪造新身份
  t('G-forged-new-identity-rejected', !r.ok && r.reason.includes('identity-mismatch'), JSON.stringify(r));
  t('G-sink-not-executed', sinkCalls === 0, 'sinkCalls=' + sinkCalls);
  t('G-receiver-events-unchanged', g.support.events.length === evLen0,
    evLen0 + '->' + g.support.events.length);
  t('G-four-flags-false', g.gate.diagnostics.registeredQueries === rq0 && g.velReads() === v0
    && g.support.diagnostics.colliderMapQueries === cq0
    && g.support.diagnostics.platformIdMappings === m0);
  t('G-state-unchanged', sameSnap(before, snap(g, 2)));
  t('G-rejected-counter-plus-one', g.gate.diagnostics.rejected === rej0 + 1); }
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
// REVISE-001 问题一/二：源头门通过、接收端拒绝——拒绝后零后续查询/映射，
// 日志双身份+四标志+前后快照；随后合法代次仍成功。
{ const CUR = { sceneId: 'scene-1', sceneVersion: 'v1', registryVersion: 'registry-3' };
  const support = new SupportContactAdapter(
    { ...CUR, platforms: [{ platformId: 'platform-B', colliders: [{ colliderId: 'col-shared', idSource: 'collider.uuid' }] }] },
    { runId: 'run-registry-3', epochId: 'e1', configVersion: 'cfg1' });
  support.contactEvent({ ...ev('enter', 1), ...CUR, platformVel: { x: 1, y: 0 } });
  const before = { ...support.stateSnapshot(2), physicsStep: 2 };
  const gate = new CallbackSourceGate(NEW); let velReads = 0;
  gate.register('col-shared', { platformId: 'platform-B', readVel: () => { velReads++; return { x: 9, y: 0 }; } });
  gate.activate();
  let rqAtDeliver = -1, vAtDeliver = -1, delivered = null;
  const handler = gate.bindHandler(NEW, e => { rqAtDeliver = gate.diagnostics.registeredQueries;
    vAtDeliver = velReads;
    delivered = deliverContactEvent(support, e, () => gate.diagnostics); return delivered.result; });
  const cq0 = support.diagnostics.colliderMapQueries, m0 = support.diagnostics.platformIdMappings;
  const evLen0 = support.events.length;
  const r = handler(ev('exit', 2));
  const after = { ...support.stateSnapshot(2), physicsStep: 2 };
  t('R1-source-pass-receiver-rejects', !r.ok && r.reason.includes('identity-mismatch'), JSON.stringify(r));
  t('R1-source-queried-and-readvel-once', rqAtDeliver === 1 && vAtDeliver === 1);
  t('R1-no-post-reject-registered-query-or-velread',
    gate.diagnostics.registeredQueries === rqAtDeliver && velReads === vAtDeliver);
  t('R1-no-collidermap-no-mapping', support.diagnostics.colliderMapQueries === cq0
    && support.diagnostics.platformIdMappings === m0 && delivered.log.platformId === null);
  t('R1-log-dual-identity-flags', delivered.log.t === 'CONTACT-REJECTED'
    && delivered.log.callbackIdentity.registryVersion === 'registry-2'
    && delivered.log.currentIdentity.registryVersion === 'registry-3'
    && delivered.log.colliderId === 'col-shared' && !!delivered.log.rejectReason
    && delivered.log.flags.registeredQueried === true && delivered.log.flags.platformVelRead === true
    && delivered.log.flags.colliderMapQueried === false && delivered.log.flags.platformIdMapped === false,
    JSON.stringify(delivered.log));
  t('R1-state-unchanged', sameSnap(before, after) && after.supportValid === true);
  t('R1-log-snapshots-match', sameSnap(delivered.log.stateBefore, delivered.log.stateAfter));
  // 拒绝后合法代次（与接收端同代次）仍成功建立/延续支撑且映射计数只在真实映射点+1
  const gate2 = new CallbackSourceGate(CUR);
  gate2.register('col-shared', { platformId: 'platform-B', readVel: () => ({ x: 1, y: 0 }) });
  gate2.activate();
  let delivered2 = null;
  const h2 = gate2.bindHandler(CUR, e => { delivered2 = deliverContactEvent(support, e, () => gate2.diagnostics); return delivered2.result; });
  const m1 = support.diagnostics.platformIdMappings;
  const r2 = h2(ev('stay', 3));
  t('R1-then-legal-ok-maps-B', r2.ok && delivered2.log.t === 'CONTACT'
    && delivered2.log.platformId === 'platform-B'
    && support.diagnostics.platformIdMappings === m1 + 1
    && support.stateSnapshot(4).supportValid === true, JSON.stringify(delivered2.log)); }
console.log(`CALLBACK-IDENTITY E2: ${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
