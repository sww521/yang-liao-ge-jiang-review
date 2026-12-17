import assert from 'node:assert';
import { buildMatrix, judgeRun, evidenceOf, contrastC, snap, expected, FIXED }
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
  const mk = (mode, verdict) => ['F','G','HVEL','IMPULSE'].map(exp =>
    ({ runKey: mode + exp, cell: 'P1', mode, exp, verdict, displacement: 1, contactEvents: 0 }));
  assert.equal(contrastC([...mk('AUTO','PASS'), ...mk('MANUAL-1','PASS')])['MANUAL-1'],
    'SUPPORTED-BY-CONTRAST');
  assert.equal(contrastC([...mk('AUTO','PASS'), ...mk('MANUAL-1','FAIL')])['MANUAL-1'],
    'UNVERIFIED');
  assert.equal(contrastC(mk('MANUAL-1','PASS'))['MANUAL-1'], 'UNVERIFIED'); });
console.log(`E2 ${n}/${n} PASS`);
