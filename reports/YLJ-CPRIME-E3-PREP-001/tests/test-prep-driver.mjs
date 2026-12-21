// PREP-001 适配层编排 E2（Node 纯逻辑，假 PhysicsPort 模拟回调时序；非 Creator/Bullet 实测）
import { PrepDriver, summarizeApplyForce } from '../project/assets/scripts/adapter/PrepDriver.ts';
import { prepAInput } from '../project/assets/scripts/adapter/PrepSceneInput.ts';
let pass = 0, fail = 0; const t = (n, c) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const REG = { sceneId: 's1', sceneVersion: 'v1', registryVersion: 'r1',
  platforms: [{ platformId: 'platform-1', colliders: [{ colliderId: 'col-1', idSource: 'collider.uuid' }] },
              { platformId: 'platform-2', colliders: [{ colliderId: 'col-2', idSource: 'node.uuid' }] }] };
// 假物理：速度由 applyForce 积分（a=F/m），接触事件按脚本在 stepPhysics 内回调
function fakePort(driverRef, contactScript = {}) {
  const st = { v: { x: 0, y: 0, z: 0 }, p: { x: 0, y: 1.05, z: 0 }, forces: [] };
  return { st,
    readVelocity: () => ({ ...st.v }), readPosition: () => ({ ...st.p }),
    applyForce: f => { st.forces.push(f); st.v.x += f.x / 5 / 60; st.v.z += f.z / 5 / 60; },
    drivePlatform: () => {},
    stepPhysics: s => { st.p.x += st.v.x / 60; st.p.z += st.v.z / 60;
      for (const ev of contactScript[s] ?? [])
        driverRef.d.support.contactEvent({ physicsStep: s, normal: { x: 0, y: 1, z: 0 },
          contactPoint: { x: 0, y: 0.4, z: 0 }, platformVel: { x: 1, y: 0 }, ...ev }); } };
}
function mk(contactScript) {
  const ref = {}; const port = fakePort(ref, contactScript); const lines = [];
  ref.d = new PrepDriver('prep-test', 'cfg1', REG, port, o => lines.push(o));
  return { d: ref.d, port, lines };
}
// A: Burst 锁定（期间反向摇杆不改 lockedDir）→ Recover → Move
{ const { d, port, lines } = mk({ 1: [{ type: 'enter', colliderId: 'col-1', idSource: 'collider.uuid' }] });
  for (let s = 1; s <= 80; s++) d.step(s, { move: s <= 10 ? { x: 1, y: 0 } : { x: -1, y: 0 },
    burst: s === 10, facing: { x: 1, y: 0 } });
  const states = lines.filter(l => l.t === 'STEP').map(l => l.action.state);
  t('prep-A-burst-locked', lines.filter(l => l.action?.state === 'Burst')
    .every(l => l.action.lockedDir.x === 1 && l.action.lockedDir.y === 0));
  t('prep-A-recover-then-move', states.includes('Recover') && states[states.length - 1] === 'Move');
  t('prep-A-single-force-per-step', port.st.forces.length === 80); }
// A 场景输入时序 FIX-001 H1：30步正向触发、31步反向；同函数驱动 PrepDriver 全程
{ const i29 = prepAInput(29), i30 = prepAInput(30), i31 = prepAInput(31), i60 = prepAInput(60);
  t('prep-A-scene-input-timing', i29.move.x > 0 && !i29.burst &&
    i30.burst === true && i30.move.x > 0 && i31.burst === false && i31.move.x < 0 && i60.move.x > 0); }
{ const { d, lines } = mk({ 1: [{ type: 'enter', colliderId: 'col-1', idSource: 'collider.uuid' }] });
  for (let s = 1; s <= 140; s++) d.step(s, prepAInput(s));
  const burst = lines.filter(l => l.action?.state === 'Burst');
  const states = lines.filter(l => l.t === 'STEP').map(l => l.action.state);
  t('prep-A-scene-input-locked-recover', burst.length > 0 &&
    burst.every(l => l.action.lockedDir.x === 1 && l.action.lockedDir.y === 0) &&
    burst.some(l => l.step > 30 && l.input.move.x < 0) &&
    states.includes('Recover') && states[states.length - 1] === 'Move'); }
// B: Guard 变向/回中零贡献/pending T+1
{ const { d, lines } = mk({ 1: [{ type: 'enter', colliderId: 'col-1', idSource: 'collider.uuid' }] });
  for (let s = 1; s <= 160; s++) d.step(s, { move: { x: 0, y: 0 },
    braceHeld: (s >= 10 && s < 90) || (s >= 92 && s < 150),
    braceDir: s < 40 ? { x: -1, y: 0 } : s < 60 ? null : s < 90 ? { x: 1, y: 0 } : { x: 0, y: 1 } });
  const end = d.drain(160);
  const guards = d.cp.guards;
  const oldEnd = guards[0]?.endStep, newCreate = guards[1]?.createStep;
  const act = d.am.events.filter(e => e.type === 'pending-activate');
  t('prep-B-two-guards-pending-t1', guards.length === 2 &&
    Number.isInteger(oldEnd) && newCreate === oldEnd + 1 &&
    act.some(e => e.physicsStep === newCreate) &&
    !act.some(e => e.physicsStep === oldEnd));
  t('prep-B-center-zero-contrib', d.cp.guardEvents.some(e => e.type === 'guard-sample' &&
    e.data.directionValid === false && e.data.vec.x === 0 && e.data.vec.y === 0));
  t('prep-B-validate-complete', d.validate().ledger.complete === true); }
// C: 接触滞后一步、exit 后清零、ambiguous
{ const { d, lines } = mk({ 5: [{ type: 'enter', colliderId: 'col-1', idSource: 'collider.uuid' }],
    20: [{ type: 'exit', colliderId: 'col-1', idSource: 'collider.uuid' }] });
  for (let s = 1; s <= 30; s++) d.step(s, { move: { x: 0, y: 0 } });
  const sup = s => lines.find(l => l.step === s).support;
  t('prep-C-enter-visible-next-step', sup(5).supportValid === false && sup(6).supportValid === true);
  t('prep-C-exit-clears-next-step', sup(20).supportValid === true &&
    sup(21).supportValid === false && sup(21).supportVel.x === 0);
  t('prep-C-replay-complete', d.validate().supportReplay.complete === true &&
    d.validate().contact.complete === true); }
{ const { d, lines } = mk({ 3: [{ type: 'enter', colliderId: 'col-1', idSource: 'collider.uuid' },
    { type: 'enter', colliderId: 'col-2', idSource: 'node.uuid' }] });
  for (let s = 1; s <= 10; s++) d.step(s, { move: { x: 0, y: 0 } });
  const sup = lines.find(l => l.step === 5).support;
  t('prep-C-ambiguous-invalid', sup.supportValid === false && sup.reason === 'ambiguous-support'); }
// 负例：未注册接触喂入 → anomaly → contact 验证拒绝；步号跳号抛错封存
{ const { d } = mk({ 2: [{ type: 'enter', colliderId: 'ground-x', idSource: 'collider.uuid' }] });
  for (let s = 1; s <= 5; s++) d.step(s, { move: { x: 0, y: 0 } });
  t('prep-neg-unregistered-anomaly-rejected', d.validate().contact.complete === false); }
{ const { d, lines } = mk({});
  d.step(1, { move: { x: 0, y: 0 } });
  let threw = false; try { d.step(3, { move: { x: 0, y: 0 } }); } catch { threw = true; }
  t('prep-neg-step-skip-seals', threw && lines.some(l => l.t === 'FAIL-SEAL' &&
    String(l.sealState).includes('incomplete'))); }
// FIX-002：applyForce 逐歩账本汇总正反例（纯函数；Creator 真实计数须亲测日志，E2 不代替）
{ const ok = summarizeApplyForce([1, 2, 3].map(physicsStep => ({ physicsStep })), 3);
  t('prep-force-summary-ok', ok.ok && ok.total === 3 && !ok.duplicateSteps.length && !ok.missingSteps.length); }
{ const dup = summarizeApplyForce([1, 2, 2, 3].map(physicsStep => ({ physicsStep })), 3);
  t('prep-force-summary-duplicate-detected', !dup.ok && dup.total === 4 &&
    JSON.stringify(dup.duplicateSteps) === '[2]' && !dup.missingSteps.length); }
{ const miss = summarizeApplyForce([1, 3].map(physicsStep => ({ physicsStep })), 3);
  t('prep-force-summary-missing-detected', !miss.ok && miss.total === 2 &&
    JSON.stringify(miss.missingSteps) === '[2]' && !miss.duplicateSteps.length); }
console.log(`PREP E2: ${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
