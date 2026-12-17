import assert from 'node:assert';
import { buildMatrix, judgeRun, judgeRunV2, evidenceOf, evidenceOfV2, contrastC, contrastSummary, RunLifecycle, snap, expected, FIXED }
  from '../assets/scripts/ProbeCore.ts';
let n = 0; const t = (name, fn) => { fn(); n++; console.log('PASS', name); };
const m = buildMatrix(3);
t('matrix 120 runs', () => assert.equal(m.length, 120));
t('P1 15 AUTO preset', () => { const s = m.filter(r => r.cell === 'P1');
  assert.equal(s.length, 15); assert.ok(s.every(r => r.mode === 'AUTO')); });
t('P2 45 manual variants', () => assert.equal(m.filter(r => r.cell === 'P2').length, 45));
t('P3 15 P4 45', () => { assert.equal(m.filter(r => r.cell === 'P3').length, 15);
  assert.equal(m.filter(r => r.cell === 'P4').length, 45); });
t('preset runs 60 = pool', () => assert.equal(
  m.filter(r => r.creation.startsWith('preset')).length, 60));
t('F no ground G ground', () => { assert.ok(m.filter(r => r.exp === 'F').every(r => !r.ground));
  assert.ok(m.filter(r => r.exp === 'G').every(r => r.ground)); });
t('impulse theory J=15', () => { assert.equal(FIXED.impulseJ, FIXED.mass * 3);
  assert.ok(m.filter(r => r.exp === 'IMPULSE').every(r => r.impulse.x === 15)); });
t('expected values', () => { assert.equal(expected('HVEL').disp, 12);
  assert.equal(expected('F').disp, 5); assert.equal(expected('IMPULSE').disp, 9); });
t('judge PASS/FAIL/UNVERIFIED', () => { assert.equal(judgeRun('HVEL', 12, true), 'PASS');
  assert.equal(judgeRun('HVEL', 0, true), 'FAIL');
  assert.equal(judgeRun('HVEL', 12, false), 'UNVERIFIED');
  assert.equal(judgeRun('STATIC', 0.0005, true), 'PASS'); });
t('A/B never imply C', () => { const e = evidenceOf(true, {x:0,y:0,z:0},
  {x:4,y:0,z:0}, 'HVEL', 0, true); assert.equal(e.A_apiCalled, true);
  assert.equal(e.B_velocityChanged, true);
  assert.equal(e.C_effectiveIntegration, 'UNVERIFIED');
  assert.equal(e.D_nodeMovedAsExpected, false); });
t('snap scalar copy', () => { const v = {x:1,y:2,z:3}; const s = snap(v);
  v.x = 99; assert.equal(s.x, 1); });
t('contrast C needs AUTO+F/G/H/I all pass', () => {
  const mk = (mode, verdict) => ['F','G','HVEL','IMPULSE'].flatMap(exp =>
    [1,2,3].map(r => ({ runKey: mode + exp + r, cell: 'P1', mode, exp, verdict,
      displacement: 1, contactEvents: 0, paramKey: exp })));
  // R1-04: AUTO+one manual only is not full matrix -> UNVERIFIED
  assert.equal(contrastC([...mk('AUTO','PASS'), ...mk('MANUAL-1','PASS')])['MANUAL-1'],
    'UNVERIFIED');
  assert.equal(contrastC([...mk('AUTO','PASS'), ...mk('MANUAL-1','FAIL')])['MANUAL-1'],
    'UNVERIFIED');
  assert.equal(contrastC(mk('MANUAL-1','PASS'))['MANUAL-1'], 'UNVERIFIED'); });

// ---- R1-01 lifecycle ----
t('AUTO render frames do not advance physics', () => {
  const l = new RunLifecycle('P1-AUTO-F-r1', 'AUTO', 3);
  for (let i = 0; i < 100; i++) l.onRenderFrame();
  assert.equal(l.physicsSteps, 0); assert.equal(l.canFinish(), false); });
t('AUTO two runs boundary, stale event ignored', () => {
  const a = new RunLifecycle('r1', 'AUTO', 2);
  a.record('T0'); assert.equal(a.onAfterPhysics('r1'), true);
  assert.equal(a.onAfterPhysics('other'), false);
  assert.equal(a.onAfterPhysics('r1'), true);
  assert.equal(a.onAfterPhysics('r1'), false); // beyond target
  assert.equal(a.canFinish(), false); // T2 not yet
  a.record('T2'); assert.equal(a.finish(), true);
  assert.deepEqual(a.order.slice(-3), ['T1', 'T2', 'END']);
  const b = new RunLifecycle('r2', 'AUTO', 1);
  assert.equal(a.onAfterPhysics('r2'), false); // finished, no pollution
  assert.equal(b.onAfterPhysics('r2'), true); b.record('T2');
  assert.equal(b.finish(), true); });
t('AUTO/MANUAL alternating', () => {
  const m = new RunLifecycle('m1', 'MANUAL-1', 2);
  assert.equal(m.onAfterPhysics('m1'), false);
  m.onManualStep(); m.onManualStep(); m.record('T2');
  assert.equal(m.finish(), true);
  const a = new RunLifecycle('a1', 'AUTO', 1);
  assert.equal(a.onManualStep(), false); a.onAfterPhysics('a1');
  a.record('T2'); assert.equal(a.finish(), true); });
// ---- R1-02 direction judgement counterexamples ----
const obs = (sx,sy,ex,ey,extra={}) => ({ complete:true,
  startPos:{x:sx,y:sy,z:0}, endPos:{x:ex,y:ey,z:0}, ...extra });
t('HVEL correct +X PASS, wrong direction same distance FAIL', () => {
  assert.equal(judgeRunV2('HVEL', obs(0,2,12,2,{velEnd:{x:4,y:0,z:0}})), 'PASS');
  assert.equal(judgeRunV2('HVEL', obs(0,2,-12,2,{velEnd:{x:-4,y:0,z:0}})), 'FAIL');
  assert.equal(judgeRunV2('HVEL', obs(0,2,0,14,{velEnd:{x:0,y:4,z:0}})), 'FAIL'); });
t('HVEL displacement ok but velocity mismatch FAIL, missing vel UNVERIFIED', () => {
  assert.equal(judgeRunV2('HVEL', obs(0,2,12,2,{velEnd:{x:0,y:0,z:0}})), 'FAIL');
  assert.equal(judgeRunV2('HVEL', obs(0,2,12,2)), 'UNVERIFIED'); });
t('F -Y PASS, +Y same distance FAIL, no trend UNVERIFIED', () => {
  assert.equal(judgeRunV2('F', obs(0,5,0,0,{velEnd:{x:0,y:-10,z:0},velTrendOk:true})), 'PASS');
  assert.equal(judgeRunV2('F', obs(0,5,0,10,{velEnd:{x:0,y:10,z:0},velTrendOk:false})), 'FAIL');
  assert.equal(judgeRunV2('F', obs(0,5,0,0,{velEnd:{x:0,y:-10,z:0}})), 'UNVERIFIED'); });
t('G needs contact evidence and rest height', () => {
  const good = obs(0,2,0,0.3,{velEnd:{x:0,y:0,z:0},contactEvents:1,contactVelY:-5});
  assert.equal(judgeRunV2('G', good), 'PASS');
  assert.equal(judgeRunV2('G', {...good, contactEvents:0}), 'FAIL');
  assert.equal(judgeRunV2('G', {...good, contactVelY:null}), 'UNVERIFIED');
  assert.equal(judgeRunV2('G', obs(0,2,0,0.9,{velEnd:{x:0,y:0,z:0},contactEvents:1,contactVelY:-5})), 'FAIL');
  assert.equal(judgeRunV2('G', obs(0,2,0,0.3,{velEnd:{x:0,y:-4,z:0},contactEvents:1,contactVelY:-5})), 'FAIL'); });
t('IMPULSE +X and dv, STATIC drift', () => {
  assert.equal(judgeRunV2('IMPULSE', obs(0,2,9,2,{velEnd:{x:3,y:0,z:0}})), 'PASS');
  assert.equal(judgeRunV2('IMPULSE', obs(0,2,9,2,{velEnd:{x:0,y:0,z:0}})), 'FAIL');
  assert.equal(judgeRunV2('STATIC', obs(0,2,0.01,2)), 'FAIL'); });
// ---- R1-04 single-cell / duplicates / param mismatch ----
t('single-cell local only, contrast UNVERIFIED', () => {
  const s = ['F','G','HVEL','IMPULSE'].flatMap(exp => [1,2,3].map(r =>
    ({runKey:'P2'+exp+r,cell:'P2',mode:'MANUAL-1',exp,verdict:'PASS',displacement:1,contactEvents:0,paramKey:exp})));
  const c = contrastSummary(s);
  assert.equal(c.scope, 'local-only'); assert.equal(c.contrastC['MANUAL-1'], 'UNVERIFIED');
  assert.ok(c.missing.some(x => x.startsWith('AUTO/'))); });
t('duplicate and param mismatch block contrast', () => {
  const full = ['AUTO','MANUAL-1','MANUAL-2','MANUAL-3'].flatMap(mode =>
    ['F','G','HVEL','IMPULSE'].flatMap(exp => [1,2,3].map(r =>
      ({runKey:mode+exp+r,cell:'P1',mode,exp,verdict:'PASS',displacement:1,contactEvents:0,paramKey:exp}))));
  assert.equal(contrastSummary(full).contrastC['MANUAL-3'], 'SUPPORTED-BY-CONTRAST');
  assert.equal(contrastSummary([...full, full[0]]).completeMatrix, false);
  const bad = full.map((x,i) => i===0 ? {...x, paramKey:'other'} : x);
  assert.equal(contrastSummary(bad).completeMatrix, false); });
// ---- R1-05 API evidence ----
t('API exception: A false; success no vel change: A true B false', () => {
  const o = obs(0,2,0,2,{velEnd:{x:0,y:0,z:0}});
  const e1 = evidenceOfV2({attempted:true,succeeded:false,error:'boom'},
    {x:0,y:0,z:0},{x:3,y:0,z:0},'IMPULSE',o);
  assert.equal(e1.A_apiCalled, false); assert.equal(e1.A_attempted, true);
  const e2 = evidenceOfV2({attempted:true,succeeded:true,error:null},
    {x:0,y:0,z:0},{x:0,y:0,z:0},'IMPULSE',o);
  assert.equal(e2.A_apiCalled, true); assert.equal(e2.B_velocityChanged, false);
  assert.equal(e2.C_effectiveIntegration, 'UNVERIFIED');
  assert.equal(e2.D_nodeMovedAsExpected, false); });
t('velocity changed but node unmoved: C/D not pass', () => {
  const e = evidenceOfV2({attempted:true,succeeded:true,error:null},
    {x:0,y:0,z:0},{x:3,y:0,z:0},'IMPULSE',obs(0,2,0,2,{velEnd:{x:3,y:0,z:0}}));
  assert.equal(e.B_velocityChanged, true);
  assert.equal(e.C_effectiveIntegration, 'UNVERIFIED');
  assert.equal(e.D_nodeMovedAsExpected, false); });
console.log(`E2 ${n}/${n} PASS`);
