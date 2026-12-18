// L1 E2 self-check: judge tool known PASS/FAIL/UNVERIFIED + core logic.
// Synthetic samples in real Recorder JSONL format; E2 only, never E3.
import { theoreticalDeltaV, unseparatedResidual, judgeRun, compareTrajectories,
  repeatStats, classify174, L1_CELLS } from '../assets/scripts/l1/L1Core.ts';
import { Recorder } from '../assets/scripts/recorder/Recorder.ts';
import { judgeJSONL } from '../tools/l1-judge.mjs';
let pass = 0, fail = 0;
const ok = (n, c, x = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n} ${c ? '' : x}`); };
const sample = (step, x, vx = 4) => ({ physicsStep: step, renderFrame: step,
  s0: { x: vx, y: 0, z: 0 }, s1: { x: vx, y: 0, z: 0 }, s1Kind: 'readback',
  s2: { x: vx, y: 0, z: 0 }, pos: { x, y: 0.7, z: 0 }, writerId: 'A-continuous',
  force: null, dt: 1 / 60, massConfig: 5, massReadback: 5,
  theoreticalDeltaV: null, unseparatedResidual: null, grounded: true,
  penetrationMm: 0, tunnel: false });
const moving = Array.from({ length: 60 }, (_, i) => sample(i, -6 + i * 0.066));
const still = Array.from({ length: 60 }, (_, i) => sample(i, -6, 0));
ok('judge move PASS', judgeRun(moving, [], 'move').verdict === 'PASS');
ok('judge still-as-move FAIL', judgeRun(still, [], 'move').verdict === 'FAIL');
ok('judge still PASS (zero disp not auto-fail)', judgeRun(still, [], 'still').verdict === 'PASS');
ok('judge empty UNVERIFIED', judgeRun([], [], 'move').verdict === 'UNVERIFIED');
ok('judge gap UNVERIFIED', judgeRun(moving.filter(s => s.physicsStep !== 30), [], 'move').verdict === 'UNVERIFIED');
ok('judge tunnel FAIL', judgeRun(moving.map((s, i) => i === 10 ? { ...s, tunnel: true } : s), [], 'move').verdict === 'FAIL');
const theory = theoreticalDeltaV({ x: 50, y: 0, z: 0 }, 5, 1 / 60);
ok('theory dv naming/value', Math.abs(theory.x - 50 / 5 / 60) < 1e-9);
const res = unseparatedResidual({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, theory);
ok('residual vs wall cancels theory', Math.abs(res.x + theory.x) < 1e-9);
const traj = moving.map(s => ({ physicsStep: s.physicsStep, pos: s.pos, vel: s.s2 }));
ok('trajectory identical PASS', compareTrajectories(traj, traj, 0.001, 0.001).verdict === 'PASS');
ok('trajectory diff FAIL', compareTrajectories(traj,
  traj.map(t => ({ ...t, pos: { ...t.pos, x: t.pos.x + 1 } })), 0.001, 0.001).verdict === 'FAIL');
ok('trajectory length UNVERIFIED', compareTrajectories(traj, [], 1, 1).verdict === 'UNVERIFIED');
const st = repeatStats([1, 2, 3, 4]);
ok('stats median/range', st.median === 2.5 && st.range === 3 && st.n === 4);
const cells = (aOn, aOff, bOn, bOff) => [
  { arch: 'A', sync: true, displacements: aOn }, { arch: 'A', sync: false, displacements: aOff },
  { arch: 'B', sync: true, displacements: bOn }, { arch: 'B', sync: false, displacements: bOff }];
ok('174 sync strong support', classify174(cells([4, 4, 4], [0, 0, 0], [3, 3, 3], [0, 0, 0])).conclusion.includes('强支持'));
ok('174 sync excluded', classify174(cells([0, 4, 4], [0, 0, 0], [3, 3, 3], [0, 0, 0])).conclusion.includes('排除'));
ok('174 insufficient', classify174(cells([4], [0], [3], [0])).conclusion === '证据不足');
ok('174 not reproduced', classify174(cells([4, 4, 4], [4, 4, 4], [3, 3, 3], [3, 3, 3])).conclusion === '无法复现');
ok('L1 cells cover P1-P9', L1_CELLS.length === 9);
// Recorder JSONL round-trip through judge tool (real export format)
const rec = new Recorder('L1-test', { arch: 'A', l1: { cellId: 'L1-P7-001', sync: true } });
moving.forEach(s => rec.sample(s)); rec.end('x');
const judged = judgeJSONL(rec.toJSONL(), 'move');
ok('judgeJSONL round-trip PASS', judged[0]?.verdict === 'PASS' && judged[0].samples === 60, JSON.stringify(judged));
const rec2 = new Recorder('L1-test2', { arch: 'B', l1: { cellId: 'L1-P8-001-syncOFF', sync: false } });
still.forEach(s => rec2.sample(s)); rec2.end('x');
ok('judgeJSONL stuck FAIL', judgeJSONL(rec2.toJSONL(), 'move')[0]?.verdict === 'FAIL');
console.log(`\nL1 E2 RESULT: ${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
