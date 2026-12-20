// M5/M6/Support/身份兼容 E2（YLJ-CPRIME-M5M6-IMPLEMENT-001）Node 纯逻辑，非 Creator/Bullet。
// 数值均为 TEST-ONLY 注入（待标定），不代表生产参数。
import { MotionCPrime, validateLedger } from '../src/MotionCPrime.ts';
import { ActionManager } from '../src/ActionManager.ts';
import { SupportContactAdapter, validateContactLedger, classifyIdentityRecords } from '../src/SupportContactAdapter.ts';
import { createFixtureBranch, GUARD_STRENGTH_BASELINE } from '../src/FixtureCPrimeAdapter.ts';
let pass = 0, fail = 0; const fails = [];
const t = (n, c) => { if (c) pass++; else { fail++; fails.push(n); } console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const CFG = { burstMaxSteps: 5, recoverMaxSteps: 10, velocityEpsilon: 0.1, recoverConvergeSteps: 3, testOnly: true };
const mkAM = () => new ActionManager({ ...CFG });
const reg = (sceneId = 'scene-A') => ({ sceneId, sceneVersion: 'v1', registryVersion: 'reg-v1',
  platforms: [{ platformId: 'plat-1', colliders: [{ colliderId: 'col-1', idSource: 'collider.uuid' }, { colliderId: 'col-2', idSource: 'node.uuid' }] },
              { platformId: 'plat-2', colliders: [{ colliderId: 'col-3', idSource: 'collider.uuid' }] }] });
const mkSup = (r = reg()) => new SupportContactAdapter(r, { runId: 'run1', epochId: 'run1:epoch1', configVersion: 'cfg1' });
const N = { x: 0, y: 1, z: 0 };

// ---- M5 (18) ----
{ const am = mkAM(); t('m5-01-joy-burst', am.tryBurst(1, { joystick: { x: 0, y: 2 }, facing: { x: 1, y: 0 }, grounded: true, cooldownReady: true }).ok
  && am.snapshot(1).lockedDir.y === 1 && am.snapshot(2).dirSource === 'joystick'); }
{ const am = mkAM(); const r = am.tryBurst(1, { joystick: { x: 0, y: 0 }, facing: { x: -3, y: 0 }, grounded: true, cooldownReady: true });
  t('m5-02-facing-fallback', r.ok && am.snapshot(1).lockedDir.x === -1 && am.snapshot(2).dirSource === 'facing'); }
{ const am = mkAM(); t('m5-03-no-dir-reject', !am.tryBurst(1, { joystick: null, facing: null, grounded: true, cooldownReady: true }).ok && am.state === 'Move'); }
{ const am = mkAM(); am.tryBurst(1, { joystick: null, facing: { x: 0, y: -1 }, grounded: true, cooldownReady: true });
  t('m5-04-no-default-plusx', am.snapshot(1).lockedDir.x === 0 && am.snapshot(2).lockedDir.y === -1); }
{ // 反向摇杆不改锁定方向（经 C′ target 核验）
  const am = mkAM(); const c = new MotionCPrime('run1', 'cfg1');
  am.tryBurst(1, { joystick: { x: 1, y: 0 }, grounded: true, cooldownReady: true });
  const e1 = c.step({ physicsStep: 1, inputVec: { x: 1, y: 0 }, velReal: { x: 0, y: 0 }, action: am.snapshot(1) });
  const e2 = c.step({ physicsStep: 2, inputVec: { x: -1, y: 0 }, velReal: { x: 5, y: 0 }, action: am.snapshot(2) });
  t('m5-05-reverse-joy-locked', e1.target.x === 9 && e2.target.x === 9 && e2.lockedDir.x === 1); }
{ const am = mkAM(); am.tryBurst(1, { joystick: { x: 1, y: 0 }, grounded: true, cooldownReady: true });
  let s; for (let i = 1; i <= 6; i++) s = am.snapshot(i);
  t('m5-06-burst-max-steps', s.state === 'Recover' && s.recoverStartStep === 6); }
{ const am = mkAM(); am.tryBurst(1, { joystick: { x: 1, y: 0 }, grounded: true, cooldownReady: true });
  for (let i = 1; i <= 6; i++) am.snapshot(i);
  t('m5-07-timeout-to-recover', am.state === 'Recover' && am.events.some(e => e.type === 'burst-end')); }
{ // Recover 正常收敛：velReal 逐步贴近 supportVel=0，连续3步
  const am = mkAM(); const c = new MotionCPrime('run1', 'cfg1');
  am.tryBurst(1, { joystick: { x: 1, y: 0 }, grounded: true, cooldownReady: true });
  for (let i = 1; i <= 6; i++) { const s = am.snapshot(i); c.step({ physicsStep: i, inputVec: { x: 0, y: 0 }, velReal: { x: 0.05, y: 0 }, action: s }); }
  let conv = false;
  for (let i = 7; i <= 9; i++) { const e = c.step({ physicsStep: i, inputVec: { x: 0, y: 0 }, velReal: { x: 0.05, y: 0 }, action: am.snapshot(i) }); conv = e.recoverConverged; }
  am.feedback(9, { converged: conv });
  t('m5-08-recover-converge', conv && am.snapshot(10).state === 'Move'); }
{ const am = mkAM(); const c = new MotionCPrime('run1', 'cfg1');
  am.tryBurst(1, { joystick: { x: 1, y: 0 }, grounded: true, cooldownReady: true });
  let to = false;
  for (let i = 1; i <= 16; i++) { const e = c.step({ physicsStep: i, inputVec: { x: 0, y: 0 }, velReal: { x: 5, y: 0 }, action: am.snapshot(i) }); to = e.recoverTimeout; }
  am.feedback(16, { timeout: to });
  t('m5-09-recover-timeout-exit', to && am.snapshot(17).state === 'Move'
    && am.events.some(e => e.type === 'recover-exit' && e.data.reason === 'timeout')); }
{ const am = mkAM(); const c = new MotionCPrime('run1', 'cfg1');
  am.tryBurst(1, { joystick: { x: 1, y: 0 }, grounded: true, cooldownReady: true });
  const vels = [5, 5, 5, 5, 5, 0.05, 0.05, 5, 0.05, 0.05];
  let counts = [];
  vels.forEach((v, i) => { const e = c.step({ physicsStep: i + 1, inputVec: { x: 0, y: 0 }, velReal: { x: v, y: 0 }, action: am.snapshot(i + 1) }); counts.push(e.recoverConvergeCount); });
  t('m5-10-converge-count-reset', counts[6] === 2 && counts[7] === 0 && counts[9] === 2); }
{ const am = mkAM(); const c = new MotionCPrime('run1', 'cfg1'); const sup = mkSup();
  sup.contactEvent({ type: 'enter', colliderId: 'col-1', physicsStep: 5, normal: N, platformVel: { x: 1, y: 0 } }); // FIX-002 pre-step: 回调步<快照步
  am.tryBurst(1, { joystick: { x: 1, y: 0 }, grounded: true, cooldownReady: true });
  let e; for (let i = 1; i <= 6; i++) e = c.step({ physicsStep: i, inputVec: { x: 0, y: 0 }, velReal: { x: 1.05, y: 0 }, action: am.snapshot(i), support: sup.snapshotFor(i) });
  t('m5-11-support-vel-target', e.target.x === 1 && e.supportValid && Math.abs(e.relativeVel.x - 0.05) < 1e-12); }
{ const am = mkAM(); const c = new MotionCPrime('run1', 'cfg1');
  am.tryBurst(1, { joystick: { x: 1, y: 0 }, grounded: true, cooldownReady: true });
  let e; for (let i = 1; i <= 6; i++) e = c.step({ physicsStep: i, inputVec: { x: 0, y: 0 }, velReal: { x: 2, y: 0 }, action: am.snapshot(i) });
  t('m5-12-no-support-zero', e.target.x === 0 && e.supportVel.x === 0 && !e.supportValid); }
{ const c = new MotionCPrime('run1', 'cfg1');
  const e = c.step({ physicsStep: 1, inputVec: { x: 0, y: 0 }, velReal: { x: 3, y: -1 },
    support: { physicsStep: 1, supportValid: true, supportVel: { x: 1, y: 0.5 } } });
  t('m5-13-relative-vel', e.relativeVel.x === 2 && e.relativeVel.y === -1.5); }
{ const am = mkAM(); const c = new MotionCPrime('run1', 'cfg1');
  am.tryBurst(1, { joystick: { x: 1, y: 0 }, grounded: true, cooldownReady: true });
  let e; for (let i = 1; i <= 6; i++) e = c.step({ physicsStep: i, inputVec: { x: 0, y: 0 }, velReal: { x: 5, y: 0 }, action: am.snapshot(i) });
  t('m5-14-no-vel-clear', e.output.x !== 0 && Math.abs(e.output.x) <= 15 && e.relativeVel.x === 5); }
{ const am = mkAM();
  t('m5-15-illegal-rejects', !am.tryBurst(1, { joystick: { x: 1, y: 0 }, grounded: false, cooldownReady: true }).ok
    && !am.tryBurst(1, { joystick: { x: 1, y: 0 }, grounded: true, cooldownReady: false }).ok
    && am.tryBurst(1, { joystick: { x: 1, y: 0 }, grounded: true, cooldownReady: true }).ok
    && !am.tryBurst(2, { joystick: { x: 1, y: 0 }, grounded: true, cooldownReady: true }).ok
    && !am.tryBrace(2).ok); }
{ const am = mkAM(); am.tryBurst(1, { joystick: { x: 1, y: 0 }, grounded: true, cooldownReady: true });
  for (let i = 1; i <= 6; i++) am.snapshot(i);
  am.feedback(6, { converged: true });
  t('m5-16-no-same-step-double', am.state === 'Recover' && am.snapshot(7).state === 'Move'); }
{ const am = mkAM(); const c = new MotionCPrime('run1', 'cfg1');
  am.tryBurst(1, { joystick: { x: 1, y: 0 }, grounded: true, cooldownReady: true });
  const e = c.step({ physicsStep: 1, inputVec: { x: -1, y: 0 }, velReal: { x: 0, y: 0 }, action: am.snapshot(1) });
  t('m5-17-authority-boundary', am.state === 'Burst' && e.intent === 'Burst' && e.target.x === 9); }
{ const c = new MotionCPrime('run1', 'cfg1'); let threw = false;
  try { c.step({ physicsStep: 1, inputVec: { x: 0, y: 0 }, velReal: { x: 0, y: 0 },
    action: { physicsStep: 2, state: 'Move', lockedDir: null } }); } catch { threw = true; }
  t('m5-18-snapshot-step-mismatch-reject', threw && c.ledger.length === 0); }

// ---- M6 (20) 经 Fixture brace 驱动 ----
const braceRun = (script) => { const a = createFixtureBranch('CPrime', 'run1', 'cfg1', mkAM()); // pending 归 ActionManager
  const rs = script.map((b, i) => a.step({ physicsStep: i + 1, input: { x: 0, y: 0 }, velReal: { x: 0, y: 0, z: 0 }, brace: b }));
  return { a, rs }; };
const H = (x, y) => ({ held: true, dir: { x, y } }), HC = { held: true, dir: null }, R = { held: false, dir: null };
{ const { a } = braceRun([H(-1, 0)]); t('m6-01-register', a.controller.guards.length === 1 && a.controller.guards[0].state === 'active'); }
{ const { a } = braceRun([H(-1, 0), H(0, 1), H(1, 0)]);
  t('m6-02-realtime-turn', a.controller.guards[0].direction.x === 1); }
{ const { a } = braceRun([H(-1, 0), H(1, 0)]);
  t('m6-03-same-guardId', a.controller.guards.length === 1); }
{ const { a } = braceRun([H(-1, 0), HC]);
  const g = a.controller.guards[0];
  t('m6-04-center-keep-dir-invalid', g.direction.x === -1 && g.directionValid === false); }
{ const { rs } = braceRun([H(-1, 0), HC]);
  t('m6-05-center-zero-contrib', rs[1].externalNet.x === 0 && rs[1].externalNet.y === 0); }
{ const { a, rs } = braceRun([H(-1, 0), HC, H(0, 1)]);
  t('m6-06-repush-restore', a.controller.guards[0].directionValid && rs[2].externalNet.y === GUARD_STRENGTH_BASELINE); }
{ const { a } = braceRun([H(-1, 0), R]);
  t('m6-07-release-fading', a.controller.guards[0].state === 'fading'); }
{ const c = new MotionCPrime('run1', 'cfg1'); c.setGuard({ x: -1, y: 0 }, 4, 0); c.clearGuard(0);
  t('m6-08-fading-no-update', !c.updateGuardDirection({ x: 1, y: 0 }, 1).ok); }
{ const { a } = braceRun([H(-1, 0), R, H(1, 0)]);
  t('m6-09-fading-rehold-pending-only', a.controller.guards.length === 1
    && a.braceEvents.some(e => e.type === 'pending-create')); }
{ const { a } = braceRun([H(-1, 0), R, H(1, 0), H(0, 1), H(0, 1), H(0, 1), H(0, 1), H(0, 1), H(0, 1)]);
  const g2 = a.controller.guards[1];
  t('m6-10-pending-latest-dir', !!g2 && g2.direction.y === 1); }
{ const { a } = braceRun([H(-1, 0), R, HC, HC, HC, HC, HC, HC, H(1, 0)]);
  t('m6-11-pending-center-waits', a.controller.guards.length === 2 && a.controller.guards[1].direction.x === 1); }
{ const { a } = braceRun([H(-1, 0), R, H(1, 0), R, R, R, R, R, R]);
  t('m6-12-pending-cancel', a.controller.guards.length === 1
    && a.braceEvents.some(e => e.type === 'pending-cancel')); }
{ const { a } = braceRun([H(-1, 0), R, H(1, 0), H(1, 0), H(1, 0), H(1, 0), H(1, 0), H(1, 0)]);
  const [g1, g2] = a.controller.guards;
  t('m6-13-new-after-terminal', !!g2 && g1.endStep !== null && g2.createStep > g1.endStep); }
{ const { a } = braceRun([H(-1, 0), R, H(1, 0), H(1, 0), H(1, 0), H(1, 0), H(1, 0), H(1, 0)]);
  const [g1, g2] = a.controller.guards;
  t('m6-14-t-plus-1', !!g2 && g2.createStep === g1.endStep + 1); }
{ const { a } = braceRun([H(-1, 0), H(1, 0), H(0, 1)]);
  t('m6-15-no-replace-for-turn', !a.controller.guardEvents.some(e => e.type === 'guard-supersede')); }
{ const { a } = braceRun([H(-1, 0), R, H(1, 0), H(1, 0), H(1, 0), H(1, 0), H(1, 0), H(1, 0)]);
  t('m6-16-no-replace-for-pending', !a.controller.guardEvents.some(e => e.type === 'guard-supersede')
    && a.controller.guards[0].state === 'completed'); }
{ const { rs } = braceRun([H(-1, 0), H(1, 0), R, H(0, 1), H(0, 1), H(0, 1), H(0, 1), H(0, 1), H(0, 1), R, R, R, R, R]);
  t('m6-17-max-one-active', rs.every(r => r.guardStates.filter(g => g.state === 'active').length <= 1)); }
{ const { a, rs } = braceRun([H(-1, 0), R, R, R, R, R, R]);
  const g = a.controller.guards[0];
  t('m6-18-terminal-no-contrib', g.state === 'completed' && rs.at(-1).externalNet.x === 0
    && !a.controller.updateGuardDirection({ x: 1, y: 0 }, 99).ok); }
{ const { a } = braceRun([H(-1, 0)]);
  t('m6-19-strength-baseline-4', a.controller.guards[0].strength === 4); }
{ const { a } = braceRun([H(-1, 0), H(1, 0), HC, H(0, 1), R, R, R, R, R, R]);
  const v = validateLedger(a.controller.ledger, a.controller.sources, a.controller.summary(), a.controller.eventBundle());
  // 篡改方向更新事件载荷须被独立重放拒绝
  const bundle = JSON.parse(JSON.stringify(a.controller.eventBundle()));
  const ev = bundle.guardEvents.find(e => e.type === 'guard-direction-update');
  if (ev) ev.data.newDirection = { x: 0, y: -1 };
  const v2 = validateLedger(a.controller.ledger, a.controller.sources, a.controller.summary(), bundle);
  t('m6-20-ledger-replay-and-tamper', v.complete && !v2.complete); }

// ---- Support (27) ----
{ const s = mkSup(); t('sup-01-register-ok', s.registry.platforms.length === 2); }
{ const a = mkSup(reg('scene-A')), b = mkSup(reg('scene-B'));
  a.contactEvent({ type: 'enter', colliderId: 'col-1', physicsStep: 1, normal: N, platformVel: { x: 1, y: 0 } });
  b.contactEvent({ type: 'enter', colliderId: 'col-1', physicsStep: 1, normal: N, platformVel: { x: 2, y: 0 } });
  t('sup-02-sceneId-distinct', a.snapshotFor(2).sceneId !== b.snapshotFor(2).sceneId
    && a.snapshotFor(2).platformId === b.snapshotFor(2).platformId); }
{ const r2 = reg(); r2.sceneVersion = 'v2'; const s = mkSup(r2);
  const bad = s.contactEvent({ type: 'enter', colliderId: 'col-1', physicsStep: 1, normal: N, platformVel: { x: 1, y: 0 }, sceneVersion: 'v1' });
  t('sup-03-sceneVersion-mismatch', !bad.ok && bad.reason === 'scene-identity-mismatch'); }
{ const s = mkSup(); const bad = s.contactEvent({ type: 'enter', colliderId: 'col-1', physicsStep: 1, normal: N, platformVel: { x: 1, y: 0 }, registryVersion: 'reg-vX' });
  t('sup-04-registryVersion-mismatch', !bad.ok); }
{ const s = mkSup(); s.contactEvent({ type: 'enter', colliderId: 'col-2', physicsStep: 1, normal: N, platformVel: { x: 1, y: 0 } });
  t('sup-05-per-collider-idSource', s.snapshotFor(2).idSource === 'node.uuid'); }
{ let threw = false; try { mkSup({ sceneId: 's', sceneVersion: 'v1', registryVersion: 'r',
  platforms: [{ platformId: 'p', colliders: [{ colliderId: 'c', idSource: 'node.name' }] }] }); } catch { threw = true; }
  t('sup-06-only-uuid-sources', threw); }
{ const s = mkSup(); const r = s.contactEvent({ type: 'enter', colliderId: 'Platform', physicsStep: 1, normal: N, platformVel: { x: 1, y: 0 } });
  t('sup-07-node-name-not-identity', !r.ok && !s.snapshotFor(2).supportValid); }
{ let threw = false; try { mkSup({ sceneId: 's', sceneVersion: 'v1', registryVersion: 'r',
  platforms: [{ platformId: 'p1', colliders: [{ colliderId: 'c', idSource: 'collider.uuid' }] },
              { platformId: 'p2', colliders: [{ colliderId: 'c', idSource: 'node.uuid' }] }] }); } catch { threw = true; }
  t('sup-08-collider-single-platform', threw); }
{ const s = mkSup(); const r = s.contactEvent({ type: 'enter', colliderId: 'col-1', physicsStep: 1, normal: N, platformVel: { x: 1, y: 0 } });
  t('sup-09-enter-contactId', r.ok && !!r.contactId && s.snapshotFor(2).contactId === r.contactId); }
{ const s = mkSup(); const r1 = s.contactEvent({ type: 'enter', colliderId: 'col-1', physicsStep: 1, normal: N, platformVel: { x: 1, y: 0 } });
  const r2 = s.contactEvent({ type: 'stay', colliderId: 'col-1', physicsStep: 2, normal: N, platformVel: { x: 1, y: 0 } });
  t('sup-10-stay-same-contactId', r2.contactId === r1.contactId); }
{ const s = mkSup(); s.contactEvent({ type: 'enter', colliderId: 'col-1', physicsStep: 1, normal: N, platformVel: { x: 1, y: 0 } });
  s.contactEvent({ type: 'exit', colliderId: 'col-1', physicsStep: 2 });
  t('sup-11-exit-closes', s.snapshotFor(2).supportValid && !s.snapshotFor(3).supportValid && s.snapshotFor(3).supportVel.x === 0); } // exit步2 pre-step仍有效,步3清零
{ const s = mkSup(); t('sup-12-orphan-stay', !s.contactEvent({ type: 'stay', colliderId: 'col-1', physicsStep: 1, normal: N, platformVel: { x: 1, y: 0 } }).ok); }
{ const s = mkSup(); t('sup-13-orphan-exit', !s.contactEvent({ type: 'exit', colliderId: 'col-1', physicsStep: 1 }).ok); }
{ const s = mkSup(); s.contactEvent({ type: 'enter', colliderId: 'col-1', physicsStep: 1, normal: N, platformVel: { x: 1, y: 0 } });
  t('sup-14-duplicate-enter', !s.contactEvent({ type: 'enter', colliderId: 'col-1', physicsStep: 2, normal: N, platformVel: { x: 1, y: 0 } }).ok); }
{ const s = mkSup(); s.contactEvent({ type: 'enter', colliderId: 'col-1', physicsStep: 1, normal: N, platformVel: { x: 1, y: 0 } });
  s.contactEvent({ type: 'exit', colliderId: 'col-1', physicsStep: 2 });
  t('sup-15-stay-after-exit', !s.contactEvent({ type: 'stay', colliderId: 'col-1', physicsStep: 3, normal: N, platformVel: { x: 1, y: 0 } }).ok); }
{ const s = mkSup();
  s.contactEvent({ type: 'enter', colliderId: 'col-1', physicsStep: 1, normal: N, platformVel: { x: 1, y: 0 } });
  s.contactEvent({ type: 'enter', colliderId: 'col-3', physicsStep: 1, normal: N, platformVel: { x: 2, y: 0 } });
  const snap = s.snapshotFor(2);
  t('sup-16-ambiguous', snap.reason === 'ambiguous-support' && !snap.supportValid); }
{ const s = mkSup();
  s.contactEvent({ type: 'enter', colliderId: 'col-1', physicsStep: 1, normal: N, platformVel: { x: 1, y: 0 } });
  s.contactEvent({ type: 'enter', colliderId: 'col-3', physicsStep: 1, normal: N, platformVel: { x: 2, y: 0 } });
  t('sup-17-ambiguous-zero-vel', s.snapshotFor(2).supportVel.x === 0); }
{ const s = mkSup(); s.contactEvent({ type: 'enter', colliderId: 'col-1', physicsStep: 1, normal: N, platformVel: { x: 1, y: 0 } });
  const snap = s.snapshotFor(2);
  t('sup-18-valid-full-identity', snap.supportValid && snap.platformId === 'plat-1' && snap.contactNormal.y === 1); }
{ const s = mkSup(); t('sup-19-geometry-candidate-no-support', !s.snapshotFor(1).supportValid); }
{ const c = new MotionCPrime('run1', 'cfg1');
  const e = c.step({ physicsStep: 2, inputVec: { x: 0, y: 0 }, velReal: { x: 0, y: 0 },
    support: { physicsStep: 1, supportValid: true, supportVel: { x: 9, y: 0 } } });
  t('sup-20-step-mismatch-rejected', !e.supportValid && e.supportVel.x === 0 && e.supportReason === 'support-step-mismatch'); }
{ const s = mkSup(); s.contactEvent({ type: 'enter', colliderId: 'col-1', physicsStep: 1, normal: N, platformVel: { x: 1, y: 0 } });
  t('sup-21-multistep-no-callback-valid', s.snapshotFor(5).supportValid && s.snapshotFor(5).lastContactEventStep === 1); } // FIX-002: 未Exit不误判stale
{ const s = mkSup(); s.contactEvent({ type: 'enter', colliderId: 'col-1', physicsStep: 1, normal: N, platformVel: { x: 1, y: 0 } });
  s.contactEvent({ type: 'stay', colliderId: 'col-1', physicsStep: 2, normal: N, platformVel: { x: 1, y: 0 } });
  s.contactEvent({ type: 'exit', colliderId: 'col-1', physicsStep: 3 });
  t('sup-22-exit-next-prestep-zero', s.snapshotFor(3).supportVel.x === 1 && s.snapshotFor(4).supportVel.x === 0); }
{ const s = mkSup(); const snap = s.snapshotFor(1);
  t('sup-23-invalid-zero', !snap.supportValid && snap.supportVel.x === 0 && snap.supportVel.y === 0); }
{ const s = mkSup(); s.contactEvent({ type: 'enter', colliderId: 'col-1', physicsStep: 1, normal: { x: 0, y: -1, z: 0 }, platformVel: { x: 1, y: 0 } });
  t('sup-24-invalid-normal-no-inject', !s.snapshotFor(2).supportValid && s.snapshotFor(2).supportVel.x === 0); }
{ const s = mkSup(); s.contactEvent({ type: 'enter', colliderId: 'unknown', physicsStep: 1, normal: N, platformVel: { x: 1, y: 0 } });
  t('sup-25-unknown-platform-no-support', !s.snapshotFor(2).supportValid); }
{ const s = mkSup();
  s.contactEvent({ type: 'enter', colliderId: 'col-1', physicsStep: 1, normal: N, platformVel: { x: 1, y: 0 } });
  s.contactEvent({ type: 'stay', colliderId: 'col-1', physicsStep: 2, normal: N, platformVel: { x: 1, y: 0 } });
  s.contactEvent({ type: 'exit', colliderId: 'col-1', physicsStep: 3 });
  const v = validateContactLedger(s.events, s.registry);
  const tampered = JSON.parse(JSON.stringify(s.events)); tampered[1].contactId = 'forged';
  const v2 = validateContactLedger(tampered, s.registry);
  t('sup-26-contact-replay-tamper', v.complete && !v2.complete); }
{ const s = mkSup(); s.contactEvent({ type: 'enter', colliderId: 'col-1', physicsStep: 1, normal: N, platformVel: { x: 1, y: 0 } });
  const snap = s.snapshotFor(2);
  t('sup-27-snapshot-fields', snap.identitySchemaVersion === 1 && snap.contactStartStep === 1
    && snap.physicsStep === 2 && snap.supportPhysicsStep === 2 && snap.lastContactEventStep === 1 && snap.registryVersion === 'reg-v1' && snap.configVersion === 'cfg1'); }

// ---- 身份兼容 (12) ----
const newRec = { identitySchemaVersion: 1, sceneId: 's', sceneVersion: 'v1', registryVersion: 'r',
  platformId: 'p', contactId: 'c1', colliderId: 'col', idSource: 'collider.uuid', configVersion: 'cfg1' };
{ const r = classifyIdentityRecords({ runHeader: {}, records: [{ configVersion: 'cfg0' }] });
  t('compat-01-legacy-no-fail', r.classification === 'legacy/incomplete' && r.identityReplay === 'UNVERIFIED'); }
{ let checked = false; const r = classifyIdentityRecords({ runHeader: {}, records: [{}],
  oldRuleCheck: () => { checked = true; return 'PASS'; } });
  t('compat-02-legacy-old-rules-checked', checked && r.legacyCheck === 'PASS'); }
{ const r = classifyIdentityRecords({ runHeader: {}, records: [{}], oldRuleCheck: () => 'FAIL' });
  t('compat-03-legacy-real-violation-fail', r.legacyCheck === 'FAIL' && r.identityReplay === 'UNVERIFIED'); }
{ const r = classifyIdentityRecords({ runHeader: {}, records: [{}], oldRuleCheck: () => 'PASS' });
  t('compat-04-legacy-pass-not-replay-pass', r.legacyCheck === 'PASS' && r.identityReplay !== 'PASS'); }
{ const sup = mkSup(); sup.contactEvent({ type: 'enter', colliderId: 'col-1', physicsStep: 1, normal: N, platformVel: { x: 1, y: 0 }, contactPoint: { x: 0, y: 0, z: 0 } });
  const snap = sup.snapshotFor(2);
  const r = classifyIdentityRecords({ runHeader: { identitySchemaVersion: 1 }, records: [{ ...newRec, sceneId: 'scene-A', registryVersion: 'reg-v1', platformId: 'plat-1', contactId: snap.contactId, colliderId: 'col-1' }],
    replay: { events: sup.events, registry: sup.registry, snapshots: [snap] } });
  t('compat-05-new-replay-pass', r.classification === 'new' && r.identityReplay === 'PASS'); }
{ const bad = { ...newRec }; delete bad.contactId;
  const r = classifyIdentityRecords({ runHeader: { identitySchemaVersion: 1 }, records: [bad] });
  t('compat-06-new-missing-field-reject', r.identityReplay === 'REJECTED'); }
{ const r = classifyIdentityRecords({ runHeader: { identitySchemaVersion: 99 }, records: [{ ...newRec, identitySchemaVersion: 99 }] });
  t('compat-07-schema-unknown-no-guess', r.classification === 'schema-unknown' && r.identityReplay === 'REJECTED'); }
{ const r = classifyIdentityRecords({ runHeader: { configVersion: 'cfg9' }, records: [{ configVersion: 'cfg9' }] });
  t('compat-08-config-independent', r.classification === 'legacy/incomplete'); }
{ const r = classifyIdentityRecords({ runHeader: { configVersion: 'cfg9' }, records: [{ configVersion: 'cfg9' }] });
  t('compat-09-config-upgrade-not-new', r.identityReplay !== 'PASS'); }
{ const r = classifyIdentityRecords({ runHeader: { identitySchemaVersion: 1, configVersion: 'cfg0' }, records: [newRec] });
  t('compat-10-schema-not-depend-config', r.classification === 'new' && r.identityReplay === 'REJECTED'); } // 无重放证据不PASS(FIX-002)
{ const r = classifyIdentityRecords({ runHeader: {}, records: [{ platformId: 'p' }] });
  t('compat-11-partial-new-not-complete', r.classification === 'schema-unknown'); }
{ const r = classifyIdentityRecords({ runHeader: { identitySchemaVersion: 1 }, records: [{ ...newRec, identitySchemaVersion: 2 }] });
  t('compat-12-header-record-mismatch', r.identityReplay === 'REJECTED'); }

console.log(`\nM5M6 E2: ${pass} PASS, ${fail} FAIL${fails.length ? ' fails=' + fails.join(',') : ''}`);
process.exit(fail ? 1 : 0);
