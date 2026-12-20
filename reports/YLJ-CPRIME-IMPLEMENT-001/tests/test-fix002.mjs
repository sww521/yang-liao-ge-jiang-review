// FIX-002 六项集中修正专项 E2（YLJ-CPRIME-M5M6-FIX-002）Node 纯逻辑，非 Creator/Bullet。
import { MotionCPrime, validateLedger } from '../src/MotionCPrime.ts';
import { ActionManager } from '../src/ActionManager.ts';
import { SupportContactAdapter, validateContactLedger, validateSupportReplay, classifyIdentityRecords } from '../src/SupportContactAdapter.ts';
import { createFixtureBranch } from '../src/FixtureCPrimeAdapter.ts';
let pass = 0, fail = 0; const fails = [];
const t = (n, c) => { if (c) pass++; else { fail++; fails.push(n); } console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const CFG = { burstMaxSteps: 5, recoverMaxSteps: 10, velocityEpsilon: 0.1, recoverConvergeSteps: 3, testOnly: true };
const mkAM = () => new ActionManager({ ...CFG });
const reg = () => ({ sceneId: 'scene-A', sceneVersion: 'v1', registryVersion: 'reg-v1',
  platforms: [{ platformId: 'plat-1', colliders: [{ colliderId: 'col-1', idSource: 'collider.uuid' }, { colliderId: 'col-2', idSource: 'node.uuid' }] },
              { platformId: 'plat-2', colliders: [{ colliderId: 'col-3', idSource: 'collider.uuid' }] }] });
const mkSup = () => new SupportContactAdapter(reg(), { runId: 'run1', epochId: 'run1:epoch1', configVersion: 'cfg1' });
const N = { x: 0, y: 1, z: 0 }, PT = { x: 0.5, y: 0, z: 0 };
const clone = v => JSON.parse(JSON.stringify(v));

// ---- 问题1 pending 归 ActionManager（直接测 AM，不经 Fixture 业务逻辑）----
const FADING = { activeGuardId: null, fadingGuardId: 'g1', lastTerminalStep: null };
const NONE6 = { activeGuardId: null, fadingGuardId: null, lastTerminalStep: 6 };
{ const am = mkAM(); const c1 = am.updateBrace(3, { held: true, dir: { x: 1, y: 0 } }, FADING);
  t('fix1-01-fading-rehold-pending-only', c1.length === 0 && !!am.bracePending); }
{ const am = mkAM(); am.updateBrace(3, { held: true, dir: { x: -1, y: 0 } }, FADING);
  am.updateBrace(4, { held: true, dir: { x: 1, y: 0 } }, FADING);
  am.updateBrace(5, { held: true, dir: { x: 0, y: 1 } }, FADING);
  t('fix1-02-pending-turn-latest', am.bracePending.latestValidDir.y === 1); }
{ const am = mkAM(); am.updateBrace(3, { held: true, dir: { x: 1, y: 0 } }, FADING);
  am.updateBrace(4, { held: true, dir: null }, FADING);
  t('fix1-03-pending-center-invalid', !!am.bracePending && am.bracePending.latestValidDir === null); }
{ const am = mkAM(); am.updateBrace(3, { held: true, dir: null }, FADING);
  am.updateBrace(4, { held: true, dir: { x: 0, y: -1 } }, FADING);
  t('fix1-04-pending-repush', am.bracePending.latestValidDir.y === -1); }
{ const am = mkAM(); am.updateBrace(3, { held: true, dir: { x: 1, y: 0 } }, FADING);
  am.updateBrace(4, { held: false, dir: null }, FADING);
  t('fix1-05-pending-release-cancel', am.bracePending === null
    && am.events.some(e => e.type === 'pending-cancel')); }
{ const am = mkAM(); am.updateBrace(3, { held: true, dir: { x: 1, y: 0 } }, FADING);
  const cT = am.updateBrace(6, { held: true, dir: { x: 1, y: 0 } }, { activeGuardId: null, fadingGuardId: null, lastTerminalStep: 6 });
  const cT1 = am.updateBrace(7, { held: true, dir: { x: 0, y: 1 } }, NONE6);
  t('fix1-06-terminal-step-no-activate-t1-activate-latest', cT.length === 0
    && cT1.length === 1 && cT1[0].type === 'register-guard' && cT1[0].dir.y === 1 && cT1[0].strength === 4); }
{ const am = mkAM(); am.updateBrace(3, { held: true, dir: { x: 1, y: 0 } }, FADING);
  am.updateBrace(6, { held: false, dir: null }, { activeGuardId: null, fadingGuardId: null, lastTerminalStep: 6 });
  const c = am.updateBrace(7, { held: true, dir: { x: 1, y: 0 } }, NONE6);
  // 松开已取消 pending；步7 为全新按住注册（非 pending 激活）
  t('fix1-07-release-before-t1-cancels', !am.events.some(e => e.type === 'pending-activate')
    && c[0]?.type === 'register-guard'); }
{ const am = mkAM(); am.updateBrace(3, { held: true, dir: { x: 1, y: 0 } }, FADING);
  const c7 = am.updateBrace(7, { held: true, dir: null }, NONE6);
  const c8 = am.updateBrace(8, { held: true, dir: { x: -1, y: 0 } }, NONE6);
  t('fix1-08-center-at-t1-waits-then-activate', c7.length === 0
    && c8.length === 1 && c8[0].dir.x === -1); }
{ const am = mkAM();
  const c1 = am.updateBrace(1, { held: true, dir: { x: -1, y: 0 } }, { activeGuardId: null, fadingGuardId: null, lastTerminalStep: null });
  const c2 = am.updateBrace(2, { held: true, dir: { x: 1, y: 0 } }, { activeGuardId: 'g1', fadingGuardId: null, lastTerminalStep: null });
  const c3 = am.updateBrace(3, { held: true, dir: null }, { activeGuardId: 'g1', fadingGuardId: null, lastTerminalStep: null });
  t('fix1-09-active-update-center-commands', c1[0].type === 'register-guard'
    && c2[0].type === 'update-guard-direction' && c3[0].type === 'set-guard-direction-valid' && c3[0].valid === false); }
{ const a = createFixtureBranch('CPrime', 'run1', 'cfg1', mkAM());
  const H = (x, y) => ({ held: true, dir: { x, y } }), R = { held: false, dir: null };
  const rs = [H(-1, 0), R, H(1, 0), H(0, 1), H(0, 1), H(0, 1), H(0, 1)]
    .map((b, i) => a.step({ physicsStep: i + 1, input: { x: 0, y: 0 }, velReal: { x: 0, y: 0, z: 0 }, brace: b }));
  t('fix1-10-fixture-executes-am-commands-max-one-active',
    rs.every(r => r.guardStates.filter(g => g.state === 'active').length <= 1)
    && a.controller.guards.length === 2 && a.controller.guards[1].createStep === 7
    && !a.controller.guardEvents.some(e => e.type === 'guard-supersede')); }

// ---- 问题2 Support 时序 ----
{ const s = mkSup(); s.contactEvent({ type: 'enter', colliderId: 'col-1', physicsStep: 1, normal: N, contactPoint: PT, platformVel: { x: 1, y: 0 } });
  const snap = s.snapshotFor(2);
  t('fix2-01-enter-prev-step-prestep-valid', snap.supportValid && snap.supportPhysicsStep === 2
    && snap.lastContactEventStep === 1 && snap.lastContactEventKind === 'enter' && snap.contactPoint.x === 0.5); }
{ const s = mkSup(); s.contactEvent({ type: 'enter', colliderId: 'col-1', physicsStep: 1, normal: N, platformVel: { x: 1, y: 0 } });
  s.contactEvent({ type: 'stay', colliderId: 'col-1', physicsStep: 2, normal: N, platformVel: { x: 3, y: 0 } });
  t('fix2-02-stay-next-prestep-updated', s.snapshotFor(2).supportVel.x === 1 && s.snapshotFor(3).supportVel.x === 3
    && s.snapshotFor(3).lastContactEventKind === 'stay'); }
{ const s = mkSup(); s.contactEvent({ type: 'enter', colliderId: 'col-1', physicsStep: 1, normal: N, platformVel: { x: 1, y: 0 } });
  t('fix2-03-multistep-no-callback-still-valid', s.snapshotFor(10).supportValid && s.snapshotFor(10).supportVel.x === 1); }
{ const s = mkSup(); s.contactEvent({ type: 'enter', colliderId: 'col-1', physicsStep: 1, normal: N, platformVel: { x: 1, y: 0 } });
  s.contactEvent({ type: 'exit', colliderId: 'col-1', physicsStep: 3 });
  t('fix2-04-exit-next-prestep-zero', s.snapshotFor(3).supportValid
    && !s.snapshotFor(4).supportValid && s.snapshotFor(4).supportVel.x === 0
    && s.snapshotFor(4).lastContactEventKind === 'exit'); }
{ const s = mkSup(); s.contactEvent({ type: 'enter', colliderId: 'col-1', physicsStep: 5, normal: N, platformVel: { x: 1, y: 0 } });
  t('fix2-05-future-contact-not-used', !s.snapshotFor(3).supportValid && s.snapshotFor(3).supportVel.x === 0); }
{ const s = mkSup(); s.contactEvent({ type: 'enter', colliderId: 'col-1', physicsStep: 1, normal: { x: 0, y: -1, z: 0 }, platformVel: { x: 1, y: 0 } });
  t('fix2-06-invalid-normal-zero', !s.snapshotFor(2).supportValid && s.snapshotFor(2).supportVel.x === 0); }

// ---- 问题3 CONTACT 验证器 anomaly/负例 ----
const baseEvents = () => { const s = mkSup();
  s.contactEvent({ type: 'enter', colliderId: 'col-1', physicsStep: 1, normal: N, contactPoint: PT, platformVel: { x: 1, y: 0 } });
  s.contactEvent({ type: 'stay', colliderId: 'col-1', physicsStep: 2, normal: N, contactPoint: PT, platformVel: { x: 1, y: 0 } });
  s.contactEvent({ type: 'exit', colliderId: 'col-1', physicsStep: 3 });
  return { s, ev: clone(s.events) }; };
{ const { s, ev } = baseEvents(); t('fix3-00-ledger-positive', validateContactLedger(ev, s.registry).complete); }
const neg3 = (name, mutate) => { const { s, ev } = baseEvents(); mutate(ev);
  t(name, !validateContactLedger(ev, s.registry).complete); };
neg3('fix3-01-orphan-stay-anomaly', ev => { const s2 = mkSup();
  s2.contactEvent({ type: 'stay', colliderId: 'col-1', physicsStep: 1, normal: N, platformVel: { x: 1, y: 0 } });
  ev.splice(0, ev.length, ...clone(s2.events)); });
neg3('fix3-02-orphan-exit-anomaly', ev => { const s2 = mkSup();
  s2.contactEvent({ type: 'exit', colliderId: 'col-1', physicsStep: 1 });
  ev.splice(0, ev.length, ...clone(s2.events)); });
neg3('fix3-03-duplicate-enter', ev => { ev[1].type = 'enter'; });
neg3('fix3-04-contactId-reactivated', ev => { ev.push({ ...ev[0], seq: 4, physicsStep: 4, callbackStep: 4 }); });
neg3('fix3-05-exit-mismatch', ev => { ev[2].contactId = 'forged'; });
neg3('fix3-06-unregistered-collider', ev => { ev[0].colliderId = 'unknown'; });
neg3('fix3-07-platform-mapping-wrong', ev => { ev[0].platformId = 'plat-2'; });
neg3('fix3-08-sceneVersion-mismatch', ev => { ev[1].sceneVersion = 'vX'; });
neg3('fix3-09-registryVersion-mismatch', ev => { ev[1].registryVersion = 'reg-X'; });
neg3('fix3-10-runId-mismatch', ev => { ev[1].runId = 'other'; });
neg3('fix3-11-schema-mismatch', ev => { ev[1].identitySchemaVersion = 2; });
neg3('fix3-12-eventSeq-disorder', ev => { ev[1].seq = 3; ev[2].seq = 2; });
neg3('fix3-13-physicsStep-disorder', ev => { ev[2].physicsStep = 1; ev[2].callbackStep = 1; });

// ---- 问题4 快照字段 + 完整身份重放 ----
const replaySetup = () => { const s = mkSup();
  s.contactEvent({ type: 'enter', colliderId: 'col-1', physicsStep: 1, normal: N, contactPoint: PT, platformVel: { x: 1, y: 0 } });
  s.contactEvent({ type: 'enter', colliderId: 'col-2', physicsStep: 1, normal: { x: 0, y: 0.5, z: 0 }, contactPoint: PT, platformVel: { x: 1, y: 0 } });
  const snaps = [s.snapshotFor(2)];
  s.contactEvent({ type: 'exit', colliderId: 'col-1', physicsStep: 2 });
  s.contactEvent({ type: 'exit', colliderId: 'col-2', physicsStep: 2 });
  snaps.push(s.snapshotFor(3));
  return { s, snaps }; };
{ const { s, snaps } = replaySetup();
  t('fix4-01-replay-positive-cocontacts-exit-clear',
    validateSupportReplay(s.events, s.registry, snaps).complete
    && snaps[0].coContacts.length === 1 && snaps[0].coContacts[0].colliderId === 'col-2'
    && !snaps[1].supportValid && snaps[1].supportVel.x === 0); }
const neg4 = (name, mutate) => { const { s, snaps } = replaySetup(); const ev = clone(s.events); const sn = clone(snaps);
  mutate(ev, sn); t(name, !validateSupportReplay(ev, s.registry, sn).complete); };
neg4('fix4-02-empty-snapshots', (ev, sn) => sn.splice(0, sn.length));
neg4('fix4-03-main-contactId-forged', (ev, sn) => { sn[0].contactId = 'forged'; });
neg4('fix4-04-collider-platform-mapping', (ev, sn) => { sn[0].platformId = 'plat-2'; });
neg4('fix4-05-cocontacts-tamper', (ev, sn) => { sn[0].coContacts[0].colliderId = 'col-3'; });
neg4('fix4-06-supportPhysicsStep-tamper', (ev, sn) => { sn[0].supportPhysicsStep = 9; });
neg4('fix4-07-supportVel-tamper', (ev, sn) => { sn[0].supportVel = { x: 9, y: 0 }; });
neg4('fix4-08-event-snapshot-inconsistent', (ev, sn) => { ev.splice(1, 1); ev.forEach((e, i) => e.seq = i + 1); });
neg4('fix4-09-version-mismatch', (ev, sn) => { sn[0].registryVersion = 'reg-X'; });
neg4('fix4-10-anomaly-present', (ev, sn) => { ev.push({ ...ev[0], seq: ev.length + 1, type: 'anomaly', reason: 'orphan-stay', physicsStep: 4, callbackStep: 4 }); });
{ const s = mkSup();
  s.contactEvent({ type: 'enter', colliderId: 'col-1', physicsStep: 1, normal: N, platformVel: { x: 1, y: 0 } });
  s.contactEvent({ type: 'enter', colliderId: 'col-3', physicsStep: 1, normal: N, platformVel: { x: 2, y: 0 } });
  const snap = clone(s.snapshotFor(2)); snap.supportValid = true; snap.supportVel = { x: 1, y: 0 }; snap.reason = 'ok';
  t('fix4-11-ambiguous-forged-valid-rejected', !validateSupportReplay(s.events, s.registry, [snap]).complete); }
{ const r = classifyIdentityRecords({ runHeader: { identitySchemaVersion: 1 }, records: [] });
  t('fix4-12-empty-records-not-pass', r.identityReplay === 'REJECTED'); }

// ---- 问题5 ActionSnapshot 连续性 ----
const snapLike = (step, state, extra = {}) => ({ physicsStep: step, state, lockedDir: null,
  stateStartStep: step, cooldownReady: true, transitionSeq: 0, lastTransition: null, ...extra });
const stepC = (c, step, action) => c.step({ physicsStep: step, inputVec: { x: 0, y: 0 }, velReal: { x: 0, y: 0 }, action });
const throws = fn => { try { fn(); return false; } catch { return true; } };
{ const am = mkAM(); const c = new MotionCPrime('run1', 'cfg1');
  am.tryBurst(1, { joystick: { x: 1, y: 0 }, grounded: true, cooldownReady: true });
  let ok = true;
  for (let i = 1; i <= 6; i++) stepC(c, i, am.snapshot(i));
  am.feedback(6, { converged: true }); stepC(c, 7, am.snapshot(7));
  t('fix5-01-legal-chain', ok && am.transitions.map(x => x.from + '>' + x.to).join(',') === 'Move>Burst,Burst>Recover,Recover>Move'); }
{ const c = new MotionCPrime('run1', 'cfg1'); stepC(c, 1, snapLike(1, 'Move'));
  t('fix5-02-move-to-recover-illegal', throws(() => stepC(c, 2, snapLike(2, 'Recover',
    { transitionSeq: 1, lastTransition: { seq: 1, from: 'Move', to: 'Recover', physicsStep: 2, reason: 'x', stateStartStep: 2 } })))); }
{ const c = new MotionCPrime('run1', 'cfg1');
  // FIX-003：首次 Recover 无合法来源即拒绝（原用例前置已不成立，改断言拒绝本身）
  t('fix5-03-recover-to-burst-illegal', throws(() => stepC(c, 1, snapLike(1, 'Recover', { lockedDir: { x: 1, y: 0 }, recoverStartStep: 1 })))
    && throws(() => stepC(c, 2, snapLike(2, 'Burst',
    { lockedDir: { x: 1, y: 0 }, transitionSeq: 1, lastTransition: { seq: 1, from: 'Recover', to: 'Burst', physicsStep: 2, reason: 'x', stateStartStep: 2 } })))); }
{ const am = mkAM(); const c = new MotionCPrime('run1', 'cfg1');
  am.tryBurst(1, { joystick: { x: 1, y: 0 }, grounded: true, cooldownReady: true });
  stepC(c, 1, am.snapshot(1)); const bad = { ...am.snapshot(2), lockedDir: { x: -1, y: 0 } };
  t('fix5-04-lockedDir-tamper', throws(() => stepC(c, 2, bad))); }
{ const am = mkAM(); const c = new MotionCPrime('run1', 'cfg1');
  am.tryBurst(1, { joystick: { x: 1, y: 0 }, grounded: true, cooldownReady: true });
  stepC(c, 1, am.snapshot(1)); const bad = { ...am.snapshot(2), stateStartStep: 2 };
  t('fix5-05-stateStartStep-tamper', throws(() => stepC(c, 2, bad))); }
{ const c = new MotionCPrime('run1', 'cfg1');
  t('fix5-06-step-wrong', throws(() => stepC(c, 1, snapLike(2, 'Move')))); }
{ const c = new MotionCPrime('run1', 'cfg1'); stepC(c, 1, snapLike(1, 'Move'));
  t('fix5-07-step-jump', throws(() => stepC(c, 3, snapLike(3, 'Move', { stateStartStep: 1 })))); }
{ const c = new MotionCPrime('run1', 'cfg1'); stepC(c, 1, snapLike(1, 'Move'));
  t('fix5-08-transition-reason-missing', throws(() => stepC(c, 2, snapLike(2, 'Burst',
    { lockedDir: { x: 1, y: 0 }, transitionSeq: 1, lastTransition: { seq: 1, from: 'Move', to: 'Burst', physicsStep: 2, reason: '', stateStartStep: 2 } })))); }
{ const am = mkAM(); am.tryBurst(1, { joystick: { x: 1, y: 0 }, grounded: true, cooldownReady: true });
  for (let i = 1; i <= 6; i++) am.snapshot(i);
  t('fix5-09-feedback-step-mismatch', am.feedback(5, { converged: true }) === false && am.state === 'Recover'); }
{ const c = new MotionCPrime('run1', 'cfg1'); stepC(c, 1, snapLike(1, 'Move'));
  t('fix5-10-transition-ledger-mismatch', throws(() => stepC(c, 2, snapLike(2, 'Burst',
    { lockedDir: { x: 1, y: 0 }, transitionSeq: 1, lastTransition: { seq: 1, from: 'Brace', to: 'Burst', physicsStep: 2, reason: 'x', stateStartStep: 2 } })))); }

// ---- 问题6 Guard 独立重放篡改负例 ----
const guardRun = () => { const a = createFixtureBranch('CPrime', 'run1', 'cfg1', mkAM());
  const H = (x, y) => ({ held: true, dir: { x, y } }), HC = { held: true, dir: null }, R = { held: false, dir: null };
  [H(-1, 0), H(1, 0), HC, H(0, 1), R, R, R, R, R, R]
    .forEach((b, i) => a.step({ physicsStep: i + 1, input: { x: 0, y: 0 }, velReal: { x: 0, y: 0, z: 0 }, brace: b }));
  return a; };
{ const a = guardRun();
  t('fix6-00-replay-positive', validateLedger(a.controller.ledger, a.controller.sources, a.controller.summary(), a.controller.eventBundle()).complete); }
const neg6 = (name, mutate) => { const a = guardRun(); const bundle = clone(a.controller.eventBundle());
  const ledger = clone(a.controller.ledger); const summary = a.controller.summary();
  mutate(bundle, ledger, summary);
  t(name, !validateLedger(ledger, a.controller.sources, summary, bundle).complete); };
neg6('fix6-01-update-direction-tamper', b => {
  b.guardEvents.find(e => e.type === 'guard-direction-update').data.newDirection = { x: 0, y: -1 }; });
neg6('fix6-02-sample-direction-tamper', b => {
  b.guardEvents.find(e => e.type === 'guard-sample').data.direction = { x: 0, y: 1 }; });
neg6('fix6-03-sample-valid-tamper', b => {
  const e = b.guardEvents.find(x => x.type === 'guard-sample' && x.data.directionValid === false);
  e.data.directionValid = true; });
neg6('fix6-04-sample-weight-tamper', b => {
  const e = b.guardEvents.find(x => x.type === 'guard-sample'); e.data.weight = 0.5;
  b.guardWeightSamples.find(x => x.eventSeq === e.eventSeq).weight = 0.5; });
neg6('fix6-05-sample-strength-tamper', b => {
  b.guardEvents.find(e => e.type === 'guard-sample').data.strength = 9; });
neg6('fix6-06-vec-tamper', (b, ledger) => {
  const e = b.guardEvents.find(x => x.type === 'guard-sample'); e.data.vec = { x: 99, y: 0 };
  ledger.find(x => x.physicsStep === e.physicsStep).contributions.find(c => c.kind === 'guard').vec = { x: 99, y: 0 }; });
neg6('fix6-07-center-nonzero-contrib', (b, ledger) => {
  const e = b.guardEvents.find(x => x.type === 'guard-sample' && x.data.directionValid === false);
  e.data.vec = { x: 4, y: 0 };
  ledger.find(x => x.physicsStep === e.physicsStep).contributions.find(c => c.kind === 'guard').vec = { x: 4, y: 0 }; });
neg6('fix6-08-update-after-terminal', (b, ledger, summary) => {
  const g = b.guards[0]; const seq = Math.max(...b.guardEvents.map(e => e.eventSeq)) + 1;
  b.guardEvents.push({ eventSeq: seq, type: 'guard-direction-update', guardId: g.guardId,
    runId: g.runId, configVersion: g.configVersion, epochId: g.epochId, physicsStep: 11,
    data: { oldDirection: { x: 0, y: 1 }, newDirection: { x: 1, y: 0 } } });
  summary.guardEvents += 1; });
neg6('fix6-09-update-step-disorder', b => {
  b.guardEvents.find(e => e.type === 'guard-direction-update').physicsStep = 0; });

console.log(`\nFIX002 E2: ${pass} PASS, ${fail} FAIL${fails.length ? ' fails=' + fails.join(',') : ''}`);
process.exit(fail ? 1 : 0);
