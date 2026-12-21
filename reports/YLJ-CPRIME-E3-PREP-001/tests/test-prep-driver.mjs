// PREP-001 适配层编排 E2（Node 纯逻辑，假 PhysicsPort 模拟回调时序；非 Creator/Bullet 实测）
import { PrepDriver, summarizeApplyForce } from '../project/assets/scripts/adapter/PrepDriver.ts';
import { prepAInput, formalInput, a2ProposalInput, A2_PROPOSAL, FORMAL_SCENARIO_IDS, FORMAL_STEPS, FORMAL_QUEUE, buildFormalQueue, RETEST009_QUEUE, buildRetest009Queue, BURSTFIX_QUEUE, buildBurstFixQueue, gapInput, GAP_M5_01_QUEUE, buildGapM501Queue, remainingInput, REMAINING_QUEUE, buildRemainingQueue, COOLDOWN650_EVENTS, Cooldown650Tracker, FORMAL_RUN_AUTHORIZED, formalStartDecision } from '../project/assets/scripts/adapter/PrepSceneInput.ts';
import { MotionB } from '../project/assets/scripts/adapter/MotionB.ts';
let pass = 0, fail = 0; const t = (n, c) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const REG = { sceneId: 's1', sceneVersion: 'v1', registryVersion: 'r1',
  platforms: [{ platformId: 'platform-1', colliders: [{ colliderId: 'col-1', idSource: 'collider.uuid' }] },
              { platformId: 'platform-2', colliders: [{ colliderId: 'col-2', idSource: 'node.uuid' }] }] };
// fakePort = 模拟物理端口（SIMULATED_ONLY）：速度由 applyForce 积分（a=F/m），冲量 dv 直接加到模拟速度；
// 本文件一切 Δv 均为模拟计算结果，非真实刚体/Bullet 实测，真实速度变化 UNVERIFIED 待 Creator E3。
function fakePort(driverRef, contactScript = {}) {
  const st = { v: { x: 0, y: 0, z: 0 }, p: { x: 0, y: 1.05, z: 0 }, forces: [], impulses: [] };
  return { st,
    readVelocity: () => ({ ...st.v }), readPosition: () => ({ ...st.p }),
    applyForce: f => { st.forces.push(f); st.v.x += f.x / 5 / 60; st.v.z += f.z / 5 / 60; },
    readMass: () => 5,
    applyImpulse: (imp, step) => { const before = { ...st.v };
      if (imp.kind === 'jump') st.v.y += imp.dv;
      else { st.v.x += imp.dir.x * imp.dv; st.v.z += imp.dir.y * imp.dv; }
      st.impulses.push({ imp, step, before, after: { ...st.v } }); },
    drivePlatform: () => {},
    stepPhysics: s => { st.p.x += st.v.x / 60; st.p.z += st.v.z / 60;
      for (const ev of contactScript[s] ?? [])
        driverRef.d.support.contactEvent({ physicsStep: s, sceneId: REG.sceneId,
          sceneVersion: REG.sceneVersion, registryVersion: REG.registryVersion,
          normal: { x: 0, y: 1, z: 0 },
          contactPoint: { x: 0, y: 0.4, z: 0 }, platformVel: { x: 1, y: 0 }, ...ev }); } };
}
function mk(contactScript, arch, scenario) {
  const ref = {}; const port = fakePort(ref, contactScript); const lines = [];
  ref.d = new PrepDriver('prep-test', 'cfg1', REG, port, o => lines.push(o),
    { architecture: arch ?? 'CPrime', scenario: scenario ?? 'e2' });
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
// ===== FIXTURE-001 五项阻断 E2 =====
const ENTER1 = { 1: [{ type: 'enter', colliderId: 'col-1', idSource: 'collider.uuid' }] };
function runFormal(sc, arch, contact = ENTER1) {
  const { d, port, lines } = mk(contact, arch, sc);
  for (let s = 1; s <= 240; s++) d.step(s, formalInput(sc, s));
  return { d, port, lines };
}
// 阻断4+1：99-A1 B/C'同输入240步，C'锁向35进Recover，B真实运行且架构可识别
{ const c = runFormal('99-A1', 'CPrime'), b = runFormal('99-A1', 'B');
  const burst = c.lines.filter(l => l.action?.state === 'Burst');
  t('fx-A1-cprime-lock-recover35', burst.every(l => l.action.lockedDir.x === 1) &&
    c.lines.find(l => l.step === 35).action.state === 'Recover' &&
    c.lines.find(l => l.step === 31).input.move.x < 0);
  t('fx-A1-b-runs-identified', b.lines.every(l => l.architecture === 'B') &&
    b.port.st.forces.length === 240 && b.port.st.impulses.some(i => i.imp.kind === 'b-burst' && i.step === 30));
  t('fx-A1-same-input', JSON.stringify(c.lines.map(l => l.input)) ===
    JSON.stringify(b.lines.map(l => l.input))); }
// 阻断2：99-A3 冷却false拒绝cooldown、true放行，B/C'一致
for (const arch of ['CPrime', 'B']) {
  const { lines } = runFormal('99-A3', arch);
  const r30 = lines.find(l => l.step === 30).burstResult;
  const r60 = lines.find(l => l.step === 60).burstResult;
  t('fx-A3-cooldown-gate-' + arch, r30.ok === false && r30.reason === 'cooldown' &&
    r60.ok === true);
}
// 阻断3+4：M6b/c/d 冲量step120恰一次dv=3方向对，犟住30-209/210松开，B/C'同输入
for (const sc of ['M6b', 'M6c', 'M6d']) for (const arch of ['CPrime', 'B']) {
  const { port, lines } = runFormal(sc, arch);
  const ext = port.st.impulses.filter(i => i.imp.kind === 'external');
  // dvSimulated = fakePort 模拟 Δv，非真实刚体实测
  const dvSimulated = ext.length ? Math.hypot(ext[0].after.x - ext[0].before.x,
    ext[0].after.z - ext[0].before.z) : 0;
  t(`fx-${sc}-impulse-once-${arch}`, ext.length === 1 && ext[0].step === 120 &&
    Math.abs(dvSimulated - 3) < 1e-9 &&
    lines.find(l => l.step === 30).input.braceHeld === true &&
    lines.find(l => l.step === 209).input.braceHeld === true &&
    lines.find(l => l.step === 210).input.braceHeld === false);
}
// 阻断5：grounded真实接触证据 enter后grounded、exit后失效、空中Burst拒绝
{ const { d, lines } = mk({ 1: [{ type: 'enter', colliderId: 'col-1', idSource: 'collider.uuid' }],
    10: [{ type: 'exit', colliderId: 'col-1', idSource: 'collider.uuid' }] });
  for (let s = 1; s <= 30; s++) d.step(s, { move: { x: 1, y: 0 }, burst: s === 20,
    facing: { x: 1, y: 0 }, cooldownReady: true });
  const g5 = lines.find(l => l.step === 5).groundedEvidence;
  const r20 = lines.find(l => l.step === 20).burstResult;
  t('fx-grounded-real-contact-evidence', g5.grounded === true &&
    g5.platformId === 'platform-1' && g5.normalY === 1 && g5.contactState === 'enter');
  t('fx-air-burst-rejected-after-exit', r20.ok === false && r20.reason === 'air-burst-forbidden'); }
// A2用户已批准纳入正式矩阵（阶段A）
t('stageA-A2-approved', A2_PROPOSAL.status.includes('APPROVED') &&
  formalInput('99-A2',30).jump === true && formalInput('99-A2',45).burst === true &&
  a2ProposalInput(45).burst === true);
// FIX-001 A：正式场景映射清单唯一、A2不在内、STEP带scenario/architecture/physicsStep/input
t('stageA-formal-scenario-ids', JSON.stringify(FORMAL_SCENARIO_IDS) ===
  JSON.stringify(['99-A1','99-A2','99-A3','M6b','M6c','M6d']) && FORMAL_STEPS === 240);
{ const { lines } = runFormal('M6b', 'B');
  t('fix001-step-fields', lines.filter(l => l.t === 'STEP').every(l =>
    l.scenario === 'M6b' && l.architecture === 'B' &&
    l.physicsStep === l.step && l.input && typeof l.input === 'object')); }
// FIX-001 C：B impulseMask语义——历史onImpulse折减0.85存在，但预登记路径未启用，外部dv同条件直加3
{ const masked = new MotionB().onImpulse({ id:'x', kind:'impulse', dir:{x:1,z:0}, dv:3, vy:0, atStep:120, durationSteps:1 }, {x:0,y:0,z:0});
  const { port, lines } = runFormal('M6b', 'B');
  const ext = port.st.impulses.filter(i => i.imp.kind === 'external');
  t('fix001-impulseMask-registered-not-applied', Math.abs(masked.x - 2.55) < 1e-9 &&
    ext.length === 1 && ext[0].imp.dv === 3 &&
    lines.find(l => l.step === 120).entry.bParams.impulseMask === 0.85); }
// ===== 阶段A 39轮队列 =====
{ const q = FORMAL_QUEUE;
  t('stageA-queue-39', q.length === 39 && buildFormalQueue().length === 39);
  t('stageA-queue-m5-18-m6-21',
    q.filter(r=>r.scenario.startsWith('99-')).length === 18 &&
    q.filter(r=>r.scenario.startsWith('M6')).length === 21);
  t('stageA-queue-runid-unique', new Set(q.map(r=>r.runId)).size === 39 &&
    q.every((r,i)=>r.queueIndex===i+1 && r.steps===240));
  const dist = {}; for (const r of q) dist[r.scenario+'-'+r.architecture]=(dist[r.scenario+'-'+r.architecture]||0)+1;
  t('stageA-queue-distribution', dist['99-A1-B']===3&&dist['99-A1-CPrime']===3&&
    dist['99-A2-B']===3&&dist['99-A2-CPrime']===3&&dist['99-A3-B']===3&&dist['99-A3-CPrime']===3&&
    dist['M6b-B']===3&&dist['M6b-CPrime']===3&&dist['M6c-B']===6&&dist['M6c-CPrime']===3&&
    dist['M6d-B']===3&&dist['M6d-CPrime']===3);
  const extra = q.filter(r=>r.kind==='extra-outlier');
  t('stageA-m6c-extra-independent', extra.length===3 &&
    extra.every(r=>r.scenario==='M6c'&&r.architecture==='B'&&r.runId.includes('-extra-')) &&
    JSON.stringify(extra.map(r=>r.runId))===JSON.stringify(
      ['M5M6-M6c-B-extra-01','M5M6-M6c-B-extra-02','M5M6-M6c-B-extra-03']));
  // B/C' 输入一致真对照（FIX-002删恒真自比）：遍历正式队列，按 scenario+trial+kind
  // 配对 B/CPrime，核 steps=240 且经同一 formalInput 的240步序列逐歩全等；
  // M6c-B-extra 为独立 kind 无 CPrime 同 kind 对应轮，单独核其与同 trial CPrime 输入全等。
  const seqOf = r => Array.from({length:r.steps},(_,i)=>JSON.stringify(formalInput(r.scenario,i+1))).join();
  const byKey = new Map(FORMAL_QUEUE.map(r=>[`${r.scenario}|${r.trial}|${r.kind}|${r.architecture}`, r]));
  const formalB = FORMAL_QUEUE.filter(r=>r.kind==='formal'&&r.architecture==='B');
  const formalC = FORMAL_QUEUE.filter(r=>r.kind==='formal'&&r.architecture==='CPrime');
  t('stageA-input-identical-b-cprime',
    formalB.length===18 && formalC.length===18 &&
    formalB.every(b=>{ const c=byKey.get(`${b.scenario}|${b.trial}|formal|CPrime`);
      return c && c.scenario===b.scenario && c.trial===b.trial && c.kind===b.kind &&
        b.steps===240 && c.steps===240 && seqOf(b)===seqOf(c); }) &&
    formalC.every(c=>byKey.has(`${c.scenario}|${c.trial}|formal|B`)));
  const extraB = FORMAL_QUEUE.filter(r=>r.kind==='extra-outlier');
  t('stageA-extra-input-matches-cprime-trial', extraB.length===3 &&
    extraB.every(b=>{ const c=byKey.get(`${b.scenario}|${b.trial}|formal|CPrime`);
      return b.architecture==='B' && !byKey.has(`${b.scenario}|${b.trial}|extra-outlier|CPrime`) &&
        c && b.steps===240 && seqOf(b)===seqOf(c); }));
  // 阶段B授权（2026-12-21用户授权）：开关已开启→start；未授权负例仍保留
  t('stageB-formal-gate-authorized-open', FORMAL_RUN_AUTHORIZED===true &&
    formalStartDecision(FORMAL_RUN_AUTHORIZED,false)==='start' &&
    formalStartDecision(false,false)==='FORMAL-BLOCKED');
  t('fix001-formal-gate-decisions', formalStartDecision(true,false)==='start' &&
    formalStartDecision(true,true)==='ignore-started' &&
    formalStartDecision(false,true)==='ignore-started');
  // A2 输入定义：30跳、45 burst、其余无burst/jump
  t('stageA-A2-input-def', formalInput('99-A2',29).jump!==true &&
    formalInput('99-A2',30).jump===true && formalInput('99-A2',44).burst!==true &&
    formalInput('99-A2',45).burst===true && formalInput('99-A2',46).burst!==true);
}

// ===== RETEST-009：B Recover夹具修正 + A3输入修正 + 9轮队列 =====
{ const b = runFormal('99-A1', 'B');
  const rec = b.lines.filter(l => l.action?.state === 'Recover');
  t('r009-A1B-recover-effectiveMove-zero', rec.length > 0 &&
    rec.every(l => l.entry.effectiveMove.x === 0 && l.entry.effectiveMove.y === 0 &&
      l.input.move.x === -1)); // 原始输入未篡改，修正来自适配层
  t('r009-A1B-recover-target-support-relative', rec.every(l =>
    l.entry.recoverTarget.x === l.entry.effectiveSupportVel.x &&
    l.entry.recoverTarget.y === l.entry.effectiveSupportVel.y &&
    Math.abs(l.entry.relativeVel.x - (l.velReal.x - l.entry.effectiveSupportVel.x)) < 1e-9));
  const fb = b.lines.filter(l => l.entry?.feedbackStep !== null && l.entry?.feedbackStep !== undefined);
  t('r009-A1B-feedback-single-accepted', fb.length === 1 &&
    fb[0].entry.feedbackAccepted === true &&
    (fb[0].entry.feedbackEvent === 'recover-converged-feedback' ||
     fb[0].entry.feedbackEvent === 'recover-timeout-feedback'));
  const exitStep = fb.length ? fb[0].entry.feedbackStep + 1 : -1;
  const after = b.lines.find(l => l.step === exitStep);
  t('r009-A1B-recover-exit-next-step-cleaned', !!after &&
    after.action.state === 'Move' && after.entry.recoverConvergeCount === 0 &&
    after.entry.recoverStartSeen === null);
  t('r009-A1B-recover-duration-bounded', rec.length <= 10 && rec[0].step === 35);
  // BURST-TARGET-FIX-001：step30-34原始反向输入保留，有效方向与目标锁正向
  const burstT = b.lines.filter(l => l.step >= 30 && l.step <= 34);
  t('bf001-A1B-burst-target-locked', burstT.length === 5 && burstT.every(l =>
    l.action.state === 'Burst' && l.action.lockedDir.x === 1 && l.action.lockedDir.y === 0 &&
    l.entry.burstEffectiveMove.x === 1 && l.entry.burstEffectiveMove.y === 0 &&
    l.entry.effectiveMove.x === 1 && l.entry.bTarget.x > 0) &&
    burstT.filter(l => l.step >= 31).every(l =>
      l.input.move.x === -1 && l.entry.rawMove.x === -1));
  t('bf001-A1B-burst-impulse-once-step30',
    b.port.st.impulses.filter(i => i.imp.kind === 'b-burst').length === 1 &&
    b.port.st.impulses.find(i => i.imp.kind === 'b-burst').step === 30);
  // 计数可复算：超阈清零、达阈+1
  let okCount = true, prev = 0;
  for (const l of rec) { const mag = Math.hypot(l.entry.relativeVel.x, l.entry.relativeVel.y);
    const exp = mag <= 0.1 ? prev + 1 : 0;
    if (l.entry.recoverConvergeCount !== exp) okCount = false; prev = exp; }
  t('r009-A1B-converge-count-recomputable', okCount);
}
for (const arch of ['B', 'CPrime']) {
  const { lines } = runFormal('99-A3', arch);
  const r30 = lines.find(l => l.step === 30), r60 = lines.find(l => l.step === 60);
  t('r009-A3-move-zero-facing-' + arch,
    [1,29,30,59,60,61,240].every(s => { const i = formalInput('99-A3', s);
      return i.move.x === 0 && i.move.y === 0 && i.facing.x === 1 && i.facing.y === 0; }));
  t('r009-A3-cooldown-reject-then-accept-' + arch,
    r30.burstResult.ok === false && r30.burstResult.reason === 'cooldown' &&
    r30.input.cooldownReady === false && r30.groundedEvidence.grounded === true &&
    r60.burstResult.ok === true && r60.input.cooldownReady === true &&
    r60.groundedEvidence.grounded === true && r60.action.state === 'Burst');
}
{ const q = RETEST009_QUEUE;
  t('r009-queue-9-distribution', q.length === 9 && buildRetest009Queue().length === 9 &&
    q.filter(r=>r.scenario==='99-A1'&&r.architecture==='B').length===3 &&
    q.filter(r=>r.scenario==='99-A3'&&r.architecture==='B').length===3 &&
    q.filter(r=>r.scenario==='99-A3'&&r.architecture==='CPrime').length===3 &&
    q.every((r,i)=>r.queueIndex===i+1 && r.steps===240 && r.kind==='retest009'));
  t('r009-runid-namespace-isolated', new Set(q.map(r=>r.runId)).size===9 &&
    q.every(r=>r.runId.startsWith('M5M6-R009-')) &&
    !q.some(r=>FORMAL_QUEUE.some(f=>f.runId===r.runId)));
}

{ const q = BURSTFIX_QUEUE;
  t('bf001-queue-3-a1b-only', q.length === 3 && buildBurstFixQueue().length === 3 &&
    q.every((r,i)=>r.scenario==='99-A1'&&r.architecture==='B'&&r.trial===i+1&&
      r.queueIndex===i+1&&r.steps===240&&r.kind==='burstfix001'&&
      r.runId.startsWith('M5M6-BF001-')) &&
    new Set(q.map(r=>r.runId)).size===3 &&
    !q.some(r=>FORMAL_QUEUE.some(f=>f.runId===r.runId)||RETEST009_QUEUE.some(f=>f.runId===r.runId)));
}

// GAP-M5-01 专项：正常静止起爆发facing回退+收敛出口；反向超阈计数恒0走timeout
function runGap(sc){ const {d,port,lines}=mk({1:[{type:'enter',colliderId:'col-1',idSource:'collider.uuid',platformVel:{x:0,y:0}}]},'CPrime',sc); // 静态支撑supportVel=0，与Creator静止平台一致（模拟）
  for(let s=1;s<=240;s++) d.step(s,gapInput(sc,s)); return {d,port,lines}; }
{ const {port,lines}=runGap('GAP-M5-01-NORMAL');
  const l30=lines.find(l=>l.step===30);
  t('gap-normal-facing-fallback', l30.burstResult.ok===true && l30.input.move.x===0 &&
    l30.action.lockedDir.x===1 && l30.action.dirSource==='facing');
  t('gap-normal-recover35', lines.find(l=>l.step===35).action.state==='Recover');
  const fb=lines.filter(l=>l.entry?.feedbackAccepted===true);
  // E2 fakePort无地面摩擦，入Recover相对速度1.667衰减慢于真实Bullet（A3实测1.140且摩擦助收敛），
  // 模拟层走timeout出口；正常收敛出口待Creator E3验证，E2只断言反馈单发被接受不伪造收敛。
  t('gap-normal-feedback-once-accepted', fb.length===1 &&
    (fb[0].entry.feedbackEvent==='recover-converged-feedback' ||
     fb[0].entry.feedbackEvent==='recover-timeout-feedback'));
  const after=lines.find(l=>l.step===fb[0].step+1);
  t('gap-normal-exit-next-step-move', !!after && after.action.state==='Move');
  t('gap-normal-no-impulse-240force', port.st.impulses.length===0 && port.st.forces.length===240);
  const rec=lines.filter(l=>l.action.state==='Recover');
  let ok=true,prev=0;
  for(const l of rec){ const rv=l.entry.relativeVel;
    if(!rv) { ok=false; break; }
    const exp=Math.hypot(rv.x,rv.y)<=0.1?prev+1:0;
    if(l.entry.recoverConvergeCount!==exp) ok=false; prev=exp; }
  t('gap-normal-count-recomputable', ok && rec.length>=3); }
{ const {lines}=runGap('GAP-M5-01-REVERSE');
  const rec=lines.filter(l=>l.action.state==='Recover');
  t('gap-reverse-count-zero-timeout', rec.length>0 &&
    rec.every(l=>l.entry.recoverConvergeCount===0) &&
    lines.some(l=>l.entry?.feedbackEvent==='recover-timeout-feedback')); }
{ const q=GAP_M5_01_QUEUE;
  t('gap-queue-4-distribution', q.length===4 && buildGapM501Queue().length===4 &&
    q.filter(r=>r.scenario==='GAP-M5-01-NORMAL').length===3 &&
    q.filter(r=>r.scenario==='GAP-M5-01-REVERSE').length===1 &&
    q.every((r,i)=>r.architecture==='CPrime'&&r.queueIndex===i+1&&r.steps===240&&r.kind==='gap-m5-01') &&
    new Set(q.map(r=>r.runId)).size===4 &&
    !q.some(r=>FORMAL_QUEUE.some(f=>f.runId===r.runId))); }

// REMAINING-VALIDATION-001：9轮队列+650ms tracker纯逻辑+三场景输入
{ const q=REMAINING_QUEUE;
  t('rv-queue-9-distribution', q.length===9 && buildRemainingQueue().length===9 &&
    ['RV-COOLDOWN650','RV-MOVING-RECOVER','RV-CONTACT-CLEAR'].every(sc=>q.filter(r=>r.scenario===sc).length===3) &&
    q.every((r,i)=>r.architecture==='CPrime'&&r.queueIndex===i+1&&r.steps===240&&r.kind==='remaining-validation') &&
    new Set(q.map(r=>r.runId)).size===9 && q.every(r=>r.runId.startsWith('RV001-'))); }
{ const cd=new Cooldown650Tracker();
  t('rv-cooldown650-tracker', cd.ready(1000)===true && (cd.noteAccepted(1000),true) &&
    cd.ready(1600)===false && cd.ready(1649)===false && cd.ready(1650)===true &&
    cd.elapsedSinceAccept(1700)===700); }
t('rv-cooldown20-events', COOLDOWN650_EVENTS.length===20 &&
  COOLDOWN650_EVENTS.filter(e=>e.expect==='accept').length===3 &&
  COOLDOWN650_EVENTS.every((e,i)=>i===0||e.offsetMs>COOLDOWN650_EVENTS[i-1].offsetMs) &&
  COOLDOWN650_EVENTS.every(e=>remainingInput('RV-COOLDOWN650',e.step).burst===true) &&
  remainingInput('RV-COOLDOWN650',31).burst!==true);
{ // 模拟时钟注入走完整探针：接受/拒绝原因与事件表一致（E2模拟，非真实计时）
  const {d,lines}=mk({1:[{type:'enter',colliderId:'col-1',idSource:'collider.uuid',platformVel:{x:0,y:0}}]},'CPrime','RV-COOLDOWN650');
  const cd=new Cooldown650Tracker(); let t0=null; const results=[];
  for(let s=1;s<=240;s++){ const inp=remainingInput('RV-COOLDOWN650',s);
    const ev=COOLDOWN650_EVENTS.find(e=>e.step===s);
    if(ev){ const now=(t0??0)+ev.offsetMs; inp.cooldownReady=cd.ready(now);
      d.step(s,inp); const r=lines[lines.length-1].burstResult;
      if(r.ok){ cd.noteAccepted(now); if(t0===null)t0=now; }
      results.push([ev.id,r.ok,r.reason]); }
    else d.step(s,inp); }
  t('rv-cooldown-probes-simulated', results.length===20 &&
    results.filter(r=>r[1]).length===3 &&
    results.filter(r=>!r[1]).every(r=>r[2]==='cooldown')); }
{ const {lines}=(()=>{ const m=mk({1:[{type:'enter',colliderId:'col-1',idSource:'collider.uuid'}]},'CPrime','RV-MOVING-RECOVER');
    for(let s=1;s<=240;s++) m.d.step(s,remainingInput('RV-MOVING-RECOVER',s)); return m; })();
  t('rv-moving-recover35-supportvel1', lines.find(l=>l.step===30).burstResult.ok===true &&
    lines.find(l=>l.step===35).action.state==='Recover' &&
    lines.find(l=>l.step===35).support.supportVel.x===1); }
{ const m=mk({1:[{type:'enter',colliderId:'col-1',idSource:'collider.uuid'}],
    61:[{type:'exit',colliderId:'col-1',idSource:'collider.uuid'}]},'CPrime','RV-CONTACT-CLEAR');
  for(let s=1;s<=240;s++) m.d.step(s,remainingInput('RV-CONTACT-CLEAR',s));
  t('rv-contact-clear-jump60-exit-clears', m.port.st.impulses.some(i=>i.imp.kind==='jump'&&i.step===60) &&
    m.lines.find(l=>l.step===62).support.supportValid===false &&
    m.lines.find(l=>l.step===62).support.supportVel.x===0); }

console.log(`PREP E2: ${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
