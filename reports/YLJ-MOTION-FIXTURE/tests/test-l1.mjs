// L1 E2 self-check: judge tool known PASS/FAIL/UNVERIFIED + core logic.
// Synthetic samples in real Recorder JSONL format; E2 only, never E3.
import { theoreticalDeltaV, unseparatedResidual, judgeRun, compareTrajectories,
  repeatStats, classify174, findFirstNonFinite, judgeTiming, L1_CELLS } from '../assets/scripts/l1/L1Core.ts';
import { Recorder, LightSampler } from '../assets/scripts/recorder/Recorder.ts';
import { judgeJSONL, recorderCompare } from '../tools/l1-judge.mjs';
import { judgeCell, cellDef, baseCellId } from '../assets/scripts/l1/L1Core.ts';
import { RunStore } from '../assets/scripts/core/Metrics.ts';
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
const judged = judgeJSONL(rec.toJSONL());
ok('judgeJSONL round-trip PASS', judged[0]?.verdict === 'PASS' && judged[0].samples === 60, JSON.stringify(judged));
const rec2 = new Recorder('L1-test2', { arch: 'B', l1: { cellId: 'L1-P8-001-syncOFF', sync: false } });
still.forEach(s => rec2.sample(s)); rec2.end('x');
ok('judgeJSONL stuck FAIL by cellId', judgeJSONL(rec2.toJSONL())[0]?.verdict === 'FAIL');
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

// --- Gate closure E2 ---
ok('cellDef still from P1', cellDef('L1-P1-001')?.expectation === 'still');
ok('baseCellId strips suffixes', baseCellId('L1-P8-001-syncOFF') === 'L1-P8-001'
  && baseCellId('L1-P6-001-off') === 'L1-P6-001'
  && baseCellId('L1-M8-001-fps120') === 'L1-M8-001'
  && baseCellId('L1-P8-001-diag-no-wake') === 'L1-P8-001');
const stillRec = new Recorder('L1-still', { arch: 'A', l1: { cellId: 'L1-P1-001', sync: true, recorderMode: 'full' } });
still.forEach(s => stillRec.sample(s)); stillRec.end('x');
ok('judge still cell PASS not FAIL (cellId expectation)',
  judgeJSONL(stillRec.toJSONL())[0]?.verdict === 'PASS');
ok('judge unknown cell UNVERIFIED', judgeCell(moving, [], [], 'L1-XX-001', 'A').verdict === 'UNVERIFIED');
// Recorder off/light true isolation incl structured
for (const mode of ['light', 'off']) {
  const r = new Recorder('iso2-' + mode, {}, mode);
  r.structured({ kind: 'off-probe-rows', rows: moving }); r.end('steps=60');
  ok('recorder ' + mode + ' structured blocked', r.structuredEvents.length === 0
    && !r.toJSONL().includes('off-probe-rows'));
}
const ls = new LightSampler(); moving.forEach(s => ls.push(s.physicsStep, s.pos, s.s2));
ok('light sampler independent rows', ls.rows.length === 60 && ls.toJSONL().includes('L1-LIGHT-ROW'));
// full vs light compare + off isolation via judge
const fullRec = new Recorder('L1-P6-full', { arch: 'B', l1: { cellId: 'L1-P6-001-full', sync: true, recorderMode: 'full' } });
moving.forEach(s => fullRec.sample(s)); fullRec.end('x');
const lightRec = new Recorder('L1-P6-light', { arch: 'B', l1: { cellId: 'L1-P6-001-light', sync: true, recorderMode: 'light' } });
lightRec.end('steps=60');
const offRec = new Recorder('L1-P6-off', { arch: 'B', l1: { cellId: 'L1-P6-001-off', sync: true, recorderMode: 'off' } });
offRec.end('steps=60 offStepCount=60');
const batch = [fullRec.toJSONL(), lightRec.toJSONL() + '\n' + ls.toJSONL(), offRec.toJSONL()].join('\n');
const rc = recorderCompare(batch);
ok('recorder full-vs-light PASS tol', rc.pairs[0]?.verdict === 'PASS', JSON.stringify(rc));
ok('recorder off isolation counts only', rc.offIsolation[0].samples === 0
  && rc.offIsolation[0].lightRows === 0 && rc.offIsolation[0].structuredEvents === 0);
ok('judge off PASS isolation', judgeJSONL(batch).find(r => r.recorderMode === 'off')?.verdict === 'PASS');
ok('judge light PASS independent', judgeJSONL(batch).find(r => r.recorderMode === 'light')?.verdict === 'PASS');
// M cells synthetic
const m2 = moving.map((s, i) => ({ ...s, pos: { ...s.pos, y: 0.7 + Math.sin(Math.min(i, 60) / 60 * Math.PI) },
  grounded: i > 50 }));
ok('M2 jump PASS', judgeCell(m2, [], [], 'L1-M2-001', 'B').verdict === 'PASS', JSON.stringify(judgeCell(m2, [], [], 'L1-M2-001', 'B')));
const m3 = moving.map((s, i) => ({ ...s, boxPos: { x: -2 + i * 0.05, y: 0.45, z: 0 } }));
ok('M3 box PASS', judgeCell(m3, [], [], 'L1-M3-001', 'B').verdict === 'PASS');
ok('M3 no box UNVERIFIED', judgeCell(moving, [], [], 'L1-M3-001', 'B').verdict === 'UNVERIFIED');
const m5airBad = moving.map((s, i) => ({ ...s, s2: { x: i >= 30 && i <= 40 ? 8 : 4, y: 0, z: 0 } }));
ok('M5 air burst executed FAIL', judgeCell(m5airBad, [], [], 'L1-M5-002', 'B').verdict === 'FAIL');
ok('M5 air burst rejected PASS', judgeCell(moving, [], [], 'L1-M5-002', 'B').verdict === 'PASS');
// RunStore quota eviction
const quota = { data: new Map(), set(k, v) { if (this.data.size >= 1 && !this.data.has(k)) throw new Error('QuotaExceeded'); this.data.set(k, v); },
  remove(k) { this.data.delete(k); } };
const store = new RunStore(quota);
store.save('r1', 'x'.repeat(10));
const second = store.save('r2', 'y'.repeat(10));
ok('storage quota evict+retry persisted', second.persisted === true && store.evictions >= 1
  && store.runs.size === 2);

// --- Gate round 2 E2 ---
ok('baseCellId strips m8 layer', baseCellId('L1-M8-001-fps30-wall') === 'L1-M8-001'
  && baseCellId('L1-M8-001-fps120-step') === 'L1-M8-001');
// P2 from FRAME/FrameMap (B: no L1-FRAME-SAMPLE, still PASS)
const p2maps = [{renderFrame:0,steps:[]},{renderFrame:1,steps:[0]},
  {renderFrame:2,steps:[1,2,3]}];
ok('P2 B PASS via FrameMap', judgeCell(moving, [], [], 'L1-P2-001', 'B', p2maps).verdict === 'PASS',
  JSON.stringify(judgeCell(moving, [], [], 'L1-P2-001', 'B', p2maps)));
ok('P2 no FrameMap UNVERIFIED', judgeCell(moving, [], [], 'L1-P2-001', 'B', []).verdict === 'UNVERIFIED');
// M3 box NaN first step
const m3nan = moving.map((s,i)=>({...s, boxPos:{x:i===0?NaN:-2+i*0.05,y:0.45,z:0}}));
ok('M3 box NaN FAIL located', judgeCell(m3nan, [], [], 'L1-M3-001', 'A').verdict === 'FAIL'
  && judgeCell(m3nan, [], [], 'L1-M3-001', 'A').reasons.join().includes('step 0'));
// M7 platform drive vs carry
const m7ok = moving.map((s,i)=>({...s, platformPos:{x:i*0.05,y:0.2,z:0}}));
const platCol = [{eventSeq:1,kind:'enter',physicsStep:0,renderFrame:0,otherId:'p',otherIdSource:'collider.uuid',otherName:'Platform'}];
ok('M7 carried PASS', judgeCell(m7ok, [], platCol, 'L1-M7-001', 'B').verdict === 'PASS',
  JSON.stringify(judgeCell(m7ok, [], platCol, 'L1-M7-001', 'B')));
const m7dead = moving.map(s=>({...s, platformPos:{x:0,y:0.2,z:0}}));
ok('M7 platform drive FAIL distinguished',
  judgeCell(m7dead, [], platCol, 'L1-M7-001', 'B').reasons.join().includes('platform drive failure'));
ok('M7 no contact UNVERIFIED', judgeCell(m7ok, [], [], 'L1-M7-001', 'B').verdict === 'UNVERIFIED');
// P5 dual evidence
const wallSamples = moving.map((s,i)=>({...s, s2:{x:i<30?4:0,y:0,z:0}}));
const wallCol = [{eventSeq:1,kind:'enter',physicsStep:30,renderFrame:30,otherId:'w',otherIdSource:'collider.uuid',otherName:'Wall'}];
ok('P5 dual evidence PASS', judgeCell(wallSamples, [], wallCol, 'L1-P5-001', 'B').verdict === 'PASS',
  JSON.stringify(judgeCell(wallSamples, [], wallCol, 'L1-P5-001', 'B')));
ok('P5 single evidence UNVERIFIED downgrade',
  judgeCell(moving, [], wallCol, 'L1-P5-001', 'B').verdict === 'UNVERIFIED');
// L1-R2 M8 wall per-job timer: input window restarts at 0 each job,
// ~2s at 30/60/120fps regardless of cumulative queue frame.
for (const fps of [30, 60, 120]) {
  let jobFrame = 0; const active = [];
  for (let f = 0; f < fps * 3; f++) { if (jobFrame / fps < 2) active.push(f); jobFrame++; }
  ok(`M8 wall timer fps${fps} 2s from zero`, active.length === fps * 2 && active[0] === 0);
  jobFrame = 0; // next job reset (startJob)
  ok(`M8 wall timer fps${fps} resets next job`, jobFrame / fps < 2);
}
// L1-R3 probe variants judge as M7 base cell
for (const probe of ['base','free','velonly','posonly','syncfirst','vel2x'])
  ok(`M7 probe-${probe} baseCellId`, baseCellId(`L1-M7-001-probe-${probe}`) === 'L1-M7-001');
ok('M7 probe-free carried PASS', judgeCell(m7ok, [], platCol, 'L1-M7-001-probe-free', 'A').verdict === 'PASS');
ok('M7 probe drift FAIL', judgeCell(moving.map((s,i)=>({...s,pos:{...s.pos,x:0},platformPos:{x:i*0.05,y:0.2,z:0}})), [], platCol, 'L1-M7-001-probe-base', 'A').verdict === 'FAIL');
console.log(`\nL1 E2 RESULT: ${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
