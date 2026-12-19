// L1 E2 self-check: judge tool known PASS/FAIL/UNVERIFIED + core logic.
// Synthetic samples in real Recorder JSONL format; E2 only, never E3.
import { theoreticalDeltaV, unseparatedResidual, judgeRun, compareTrajectories,
  repeatStats, classify174, findFirstNonFinite, judgeTiming, L1_CELLS } from '../assets/scripts/l1/L1Core.ts';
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
const cells = (aOn, aOff, bOn, bOff, badSync = false) => [
  { arch: 'A', sync: true, displacements: aOn, syncResults: aOn.map(() => badSync ? 'api-missing-UNVERIFIED' : 'called:PhysicsSystem.instance.syncSceneToPhysics') },
  { arch: 'A', sync: false, displacements: aOff, syncResults: aOff.map(() => 'negative-control-off') },
  { arch: 'B', sync: true, displacements: bOn, syncResults: bOn.map(() => 'called:x') },
  { arch: 'B', sync: false, displacements: bOff, syncResults: bOff.map(() => 'negative-control-off') }];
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
ok('174 api-missing invalid not excluded', classify174(cells([0,0,0],[0,0,0],[0,0,0],[0,0,0],true)).conclusion.includes('对照无效'));
ok('174 missing sync evidence invalid', classify174(cells([4,4,4],[0,0,0],[3,3,3],[0,0,0]).map(c=>({...c,syncResults:undefined}))).conclusion.includes('对照无效'));
const nanSamples = moving.map((s,i)=> i===13 ? {...s, s2:{x:NaN,y:NaN,z:NaN}} : s);
ok('first NaN located step13 s2', findFirstNonFinite(nanSamples)?.physicsStep===13 && findFirstNonFinite(nanSamples)?.field==='s2');
ok('no NaN null', findFirstNonFinite(moving)===null);
for (const mode of ['light','off']) {
  const r = new Recorder('iso-'+mode, {}, mode);
  moving.forEach(s=>r.sample(s)); r.row({physicsStep:0}); r.frame({renderFrame:0,steps:[0]});
  r.event('x'); r.collision({eventSeq:1}); r.frameSample({renderFrame:0});
  ok('recorder '+mode+' collects nothing', r.samples.length===0 && r.rows.length===0 && r.frameMaps.length===0 && r.collisionEvents.length===0 && r.frameSamples.length===0);
}
const rf = new Recorder('iso-full', {}, 'full'); moving.forEach(s=>rf.sample(s));
ok('recorder full collects', rf.samples.length===60);
const timed = moving.map(s=>({...s, posAfterStepRaw:{...s.pos}, emitEventsResult:'called', syncAfterResult:'api-missing-UNVERIFIED'}));
// moving dx=0.066 vs vx*dt=0.0667 err 0.67mm <1mm
ok('timing PASS without syncAfterEvents', judgeTiming(timed).verdict==='PASS', JSON.stringify(judgeTiming(timed)));
ok('timing UNVERIFIED emit missing', judgeTiming(timed.map(s=>({...s,emitEventsResult:'api-missing-UNVERIFIED'}))).verdict==='UNVERIFIED');
ok('timing UNVERIFIED delta jump', judgeTiming(timed.map((s,i)=>i===30?{...s,pos:{...s.pos,x:s.pos.x+1},posAfterStepRaw:{...s.pos,x:s.pos.x+1}}:s)).verdict==='UNVERIFIED');
const offCells = cells([4,4,4],[4,4,4],[3,3,3],[3,3,3]);
offCells[3].startOffsets=[0,0,0];
ok('B-OFF auto-reset classified', classify174(offCells).conclusion.includes('自动回位'));
const offCells2 = cells([4,4,4],[4,4,4],[3,3,3],[0,0,0]);
offCells2[1].startOffsets=[11.7,11.7,11.7];
ok('A-OFF not-reset classified', classify174(offCells2).conclusion.includes('未回位'));
console.log(`\nL1 E2 RESULT: ${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
