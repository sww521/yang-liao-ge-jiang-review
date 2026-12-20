// FIX-003 三项补充定点修正专项 E2（YLJ-CPRIME-M5M6-FIX-003）Node 纯逻辑，非 Creator/Bullet。
// 负例均真正调用独立验证器（validateSupportReplay / MotionCPrime.step 连续性 / validateLedger）。
import { MotionCPrime, validateLedger } from '../src/MotionCPrime.ts';
import { ActionManager } from '../src/ActionManager.ts';
import { SupportContactAdapter, validateSupportReplay } from '../src/SupportContactAdapter.ts';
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
const throws = fn => { try { fn(); return false; } catch { return true; } };

// ---- 问题1 SupportSnapshot 独立重放字段核验 ----
const setup = () => { const s = mkSup();
  s.contactEvent({ type: 'enter', colliderId: 'col-1', physicsStep: 1, normal: N, contactPoint: PT, platformVel: { x: 1, y: 0 } });
  s.contactEvent({ type: 'enter', colliderId: 'col-2', physicsStep: 1, normal: { x: 0, y: 0.5, z: 0 }, contactPoint: PT, platformVel: { x: 1, y: 0 } });
  const snaps = [s.snapshotFor(2)];
  s.contactEvent({ type: 'exit', colliderId: 'col-1', physicsStep: 2 });
  s.contactEvent({ type: 'exit', colliderId: 'col-2', physicsStep: 2 });
  snaps.push(s.snapshotFor(3));
  return { s, snaps }; };
{ const { s, snaps } = setup();
  t('f3-1p1-full-replay-pass', validateSupportReplay(s.events, s.registry, snaps).complete); }
{ const { s, snaps } = setup();
  t('f3-1p2-cocontacts-ids-correct', snaps[0].coContacts.length === 1
    && snaps[0].coContactIds.length === 1 && snaps[0].coContactIds[0] === snaps[0].coContacts[0].contactId
    && validateSupportReplay(s.events, s.registry, snaps).complete); }
{ const { s, snaps } = setup(); const z = snaps[1];
  t('f3-1p3-exit-all-identity-cleared', !z.supportValid && z.supportVel.x === 0 && z.platformVel.x === 0
    && z.platformId === null && z.colliderId === null && z.contactId === null && z.idSource === null
    && z.contactStartStep === null && z.contactState === 'none' && z.contactNormal === null
    && z.contactPoint === null && z.coContacts.length === 0 && z.coContactIds.length === 0
    && validateSupportReplay(s.events, s.registry, snaps).complete); }
const ambSetup = () => { const s = mkSup();
  s.contactEvent({ type: 'enter', colliderId: 'col-1', physicsStep: 1, normal: N, contactPoint: PT, platformVel: { x: 1, y: 0 } });
  s.contactEvent({ type: 'enter', colliderId: 'col-3', physicsStep: 1, normal: N, contactPoint: PT, platformVel: { x: 2, y: 0 } });
  return { s, snaps: [s.snapshotFor(2)] }; };
{ const { s, snaps } = ambSetup();
  t('f3-1p4-ambiguous-invalid-replay-pass', !snaps[0].supportValid && snaps[0].reason === 'ambiguous-support'
    && snaps[0].platformId === null && snaps[0].coContacts.length === 2
    && validateSupportReplay(s.events, s.registry, snaps).complete); }
const neg1 = (name, mutate, amb = false) => { const { s, snaps } = amb ? ambSetup() : setup();
  const ev = clone(s.events), sn = clone(snaps); mutate(ev, sn);
  t(name, !validateSupportReplay(ev, s.registry, sn).complete); };
neg1('f3-1n1-runId-tamper', (ev, sn) => { sn[0].runId = 'forged'; });
neg1('f3-1n2-epochId-tamper', (ev, sn) => { sn[0].epochId = 'forged'; });
neg1('f3-1n3-configVersion-tamper', (ev, sn) => { sn[0].configVersion = 'cfgX'; });
neg1('f3-1n4-coContactIds-tamper', (ev, sn) => { sn[0].coContactIds = ['forged']; });
neg1('f3-1n5-nocontact-platformId-residual', (ev, sn) => { sn[1].platformId = 'plat-1'; });
neg1('f3-1n6-nocontact-collider-contact-residual', (ev, sn) => { sn[1].colliderId = 'col-1'; sn[1].contactId = 'x'; });
neg1('f3-1n7-nocontact-normal-point-residual', (ev, sn) => { sn[1].contactNormal = { ...N }; sn[1].contactPoint = { ...PT }; });
neg1('f3-1n8-nocontact-co-residual', (ev, sn) => { sn[1].coContacts = clone(sn[0].coContacts); sn[1].coContactIds = [...sn[0].coContactIds]; });
neg1('f3-1n9-ambiguous-forged-main', (ev, sn) => { sn[0].platformId = 'plat-1'; sn[0].colliderId = 'col-1'; sn[0].contactId = sn[0].coContacts[0].contactId; sn[0].idSource = 'collider.uuid'; }, true);
neg1('f3-1n10-ambiguous-co-tamper', (ev, sn) => { sn[0].coContactIds = [sn[0].coContactIds[0]]; }, true);
neg1('f3-1n11-nocontact-platformVel-residual', (ev, sn) => { sn[1].platformVel = { x: 1, y: 0 }; });

// ---- 问题2 ActionSnapshot 初始状态与 burstStartStep ----
const snapLike = (step, state, extra = {}) => ({ physicsStep: step, state, lockedDir: null,
  burstStartStep: null, recoverStartStep: null, stateStartStep: step,
  cooldownReady: true, transitionSeq: 0, lastTransition: null, ...extra });
const stepC = (c, step, action) => c.step({ physicsStep: step, inputVec: { x: 0, y: 0 }, velReal: { x: 0, y: 0 }, action });
{ const c = new MotionCPrime('run1', 'cfg1');
  t('f3-2p1-legal-move-initial', !throws(() => stepC(c, 1, snapLike(1, 'Move', { stateStartStep: 0 })))); }
{ const am = mkAM(); const c = new MotionCPrime('run1', 'cfg1');
  stepC(c, 1, am.snapshot(1));
  am.tryBurst(2, { joystick: { x: 1, y: 0 }, grounded: true, cooldownReady: true });
  const seen = [];
  for (let i = 2; i <= 8; i++) { const s = am.snapshot(i); seen.push(s.state + ':' + s.burstStartStep); stepC(c, i, s); }
  am.feedback(8, { converged: true }); stepC(c, 9, am.snapshot(9));
  t('f3-2p2-legal-chain-burstStart-stable-recover-keeps',
    seen.join(',') === 'Burst:2,Burst:2,Burst:2,Burst:2,Burst:2,Recover:2,Recover:2'
    && am.transitions.map(x => x.from + '>' + x.to).join(',') === 'Move>Burst,Burst>Recover,Recover>Move'); }
{ const am = mkAM(); const c = new MotionCPrime('run1', 'cfg1');
  am.tryBurst(1, { joystick: { x: 1, y: 0 }, grounded: true, cooldownReady: true });
  t('f3-2p3-first-burst-with-move-transition-basis', !throws(() => stepC(c, 1, am.snapshot(1)))); }
const burstRun = () => { const am = mkAM(); const c = new MotionCPrime('run1', 'cfg1');
  stepC(c, 1, am.snapshot(1));
  am.tryBurst(2, { joystick: { x: 1, y: 0 }, grounded: true, cooldownReady: true });
  stepC(c, 2, am.snapshot(2));
  return { am, c }; };
{ const { am, c } = burstRun(); const bad = { ...am.snapshot(3), burstStartStep: 3 };
  t('f3-2n1-burstStartStep-only-tamper', throws(() => stepC(c, 3, bad))); }
{ const c = new MotionCPrime('run1', 'cfg1'); stepC(c, 1, snapLike(1, 'Move', { stateStartStep: 0 }));
  t('f3-2n2-burstStart-ne-stateStart', throws(() => stepC(c, 2, snapLike(2, 'Burst',
    { lockedDir: { x: 1, y: 0 }, burstStartStep: 1, transitionSeq: 1,
      lastTransition: { seq: 1, from: 'Move', to: 'Burst', physicsStep: 2, reason: 'burst-start', stateStartStep: 2 } })))); }
{ const c = new MotionCPrime('run1', 'cfg1');
  t('f3-2n3-first-recover-no-basis', throws(() => stepC(c, 1, snapLike(1, 'Recover',
    { lockedDir: { x: 1, y: 0 }, burstStartStep: 1, recoverStartStep: 1, transitionSeq: 2,
      lastTransition: { seq: 2, from: 'Burst', to: 'Recover', physicsStep: 1, reason: 'x', stateStartStep: 1 } })))); }
{ const c = new MotionCPrime('run1', 'cfg1');
  t('f3-2n4-first-burst-no-basis', throws(() => stepC(c, 1, snapLike(1, 'Burst',
    { lockedDir: { x: 1, y: 0 }, burstStartStep: 1 })))); }
{ const c = new MotionCPrime('run1', 'cfg1');
  t('f3-2n5-stateStart-future', throws(() => stepC(c, 1, snapLike(1, 'Move', { stateStartStep: 2 })))); }
{ const { am, c } = burstRun(); const bad = { ...am.snapshot(3), lockedDir: { x: -1, y: 0 } };
  t('f3-2n6-lockedDir-tamper', throws(() => stepC(c, 3, bad))); }
{ const { am, c } = burstRun(); const bad = { ...am.snapshot(3), stateStartStep: 3 };
  t('f3-2n7-stateStartStep-tamper', throws(() => stepC(c, 3, bad))); }
{ const c = new MotionCPrime('run1', 'cfg1'); stepC(c, 1, snapLike(1, 'Move', { stateStartStep: 0 }));
  t('f3-2n8-illegal-transition', throws(() => stepC(c, 2, snapLike(2, 'Recover',
    { lockedDir: { x: 1, y: 0 }, burstStartStep: 1, recoverStartStep: 2, transitionSeq: 1,
      lastTransition: { seq: 1, from: 'Move', to: 'Recover', physicsStep: 2, reason: 'x', stateStartStep: 2 } })))); }
{ const c = new MotionCPrime('run1', 'cfg1'); stepC(c, 1, snapLike(1, 'Move', { stateStartStep: 0 }));
  t('f3-2n9-transition-reason-missing', throws(() => stepC(c, 2, snapLike(2, 'Burst',
    { lockedDir: { x: 1, y: 0 }, burstStartStep: 2, transitionSeq: 1,
      lastTransition: { seq: 1, from: 'Move', to: 'Burst', physicsStep: 2, reason: '', stateStartStep: 2 } })))); }
{ const c = new MotionCPrime('run1', 'cfg1'); stepC(c, 1, snapLike(1, 'Move', { stateStartStep: 0 }));
  t('f3-2n10-transitionSeq-step-mismatch', throws(() => stepC(c, 2, snapLike(2, 'Burst',
    { lockedDir: { x: 1, y: 0 }, burstStartStep: 2, transitionSeq: 2,
      lastTransition: { seq: 1, from: 'Move', to: 'Burst', physicsStep: 2, reason: 'burst-start', stateStartStep: 2 } })))); }

// ---- 问题3 Guard directionValid 严格布尔独立重放 ----
const guardRun = () => { const a = createFixtureBranch('CPrime', 'run1', 'cfg1', mkAM());
  const H = (x, y) => ({ held: true, dir: { x, y } }), HC = { held: true, dir: null }, R = { held: false, dir: null };
  [H(-1, 0), H(1, 0), HC, H(0, 1), R, R, R, R, R, R]
    .forEach((b, i) => a.step({ physicsStep: i + 1, input: { x: 0, y: 0 }, velReal: { x: 0, y: 0, z: 0 }, brace: b }));
  return a; };
{ const a = guardRun();
  t('f3-3p1-valid-true-false-recover-fade-replay-pass',
    validateLedger(a.controller.ledger, a.controller.sources, a.controller.summary(), a.controller.eventBundle()).complete
    && a.controller.guardEvents.some(e => e.type === 'guard-sample' && e.data.directionValid === true)
    && a.controller.guardEvents.some(e => e.type === 'guard-sample' && e.data.directionValid === false)); }
const neg3 = (name, mutate) => { const a = guardRun(); const bundle = clone(a.controller.eventBundle());
  const ledger = clone(a.controller.ledger); const summary = a.controller.summary();
  mutate(bundle, ledger, summary);
  t(name, !validateLedger(ledger, a.controller.sources, summary, bundle).complete); };
const sampleEv = (b, valid) => b.guardEvents.find(e => e.type === 'guard-sample' && e.data.directionValid === valid);
neg3('f3-3n1-directionValid-deleted', b => { delete sampleEv(b, true).data.directionValid; });
neg3('f3-3n2-directionValid-null', b => { sampleEv(b, true).data.directionValid = null; });
neg3('f3-3n3-directionValid-string', b => { sampleEv(b, true).data.directionValid = 'true'; });
neg3('f3-3n4-directionValid-number', b => { sampleEv(b, true).data.directionValid = 1; });
neg3('f3-3n5-directionValid-opposite', b => { sampleEv(b, true).data.directionValid = false; });
neg3('f3-3n6-valid-but-direction-invalid', b => { sampleEv(b, true).data.direction = { x: 0, y: 0 }; });
neg3('f3-3n7-center-nonzero-contrib', (b, ledger) => { const e = sampleEv(b, false);
  e.data.vec = { x: 4, y: 0 };
  ledger.find(x => x.physicsStep === e.physicsStep).contributions.find(c => c.kind === 'guard').vec = { x: 4, y: 0 }; });
neg3('f3-3n8-update-after-terminal', (b, ledger, summary) => { const g = b.guards[0];
  const seq = Math.max(...b.guardEvents.map(e => e.eventSeq)) + 1;
  b.guardEvents.push({ eventSeq: seq, type: 'guard-direction-update', guardId: g.guardId,
    runId: g.runId, configVersion: g.configVersion, epochId: g.epochId, physicsStep: 11,
    data: { oldDirection: { x: 0, y: 1 }, newDirection: { x: 1, y: 0 } } });
  summary.guardEvents += 1; });

console.log(`\nFIX003 E2: ${pass} PASS, ${fail} FAIL${fails.length ? ' fails=' + fails.join(',') : ''}`);
process.exit(fail ? 1 : 0);
