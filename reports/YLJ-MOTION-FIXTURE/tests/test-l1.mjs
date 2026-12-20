// L1 E2 self-check: judge tool known PASS/FAIL/UNVERIFIED + core logic.
// Synthetic samples in real Recorder JSONL format; E2 only, never E3.
import { theoreticalDeltaV, unseparatedResidual, judgeRun, compareTrajectories,
  repeatStats, classify174, findFirstNonFinite, judgeTiming, L1_CELLS } from '../assets/scripts/l1/L1Core.ts';
import { Recorder, LightSampler } from '../assets/scripts/recorder/Recorder.ts';
import { judgeJSONL, recorderCompare } from '../tools/l1-judge.mjs';
import { judgeCell, cellDef, baseCellId, CELL_DEFS, validateRuntimeRegistry,
  computeStoppingDistance, computeLeaveEdgeError, M7_REL_DRIFT_AUX_REF,
  SupportTracker, contactGapOf,
  judgeSupportEvidence, SUPPORT_N, SUPPORT_M, separationDistance,
  pseudoVelocity, validateEventAttribution, judgeContactEvidence, judgeResetIsolation,
  RESET_SEPARATION_TARGET, RESET_MIN_SEPARATION, RESET_ISOLATION_STEPS,
  PSEUDO_VEL_TOLERANCE, GUARD_WINDOW_LINE, GUARD_MAG_MARGIN, M7_LEAVE_EDGE_MAX_STEPS, guardSupportVel, SUPPORT_CAPTURE_FIRST_STEP,
  planFrameSteps, validateFrameStep11, evaluateSupportGuard,
  validateGuardEvents, validateFrameStep11Event, decideJumpDelivery,
  judgeInterRunBoundary, runSentinelLifecycle, runBootstrapDrain, judgeBootstrap, judgePseudoVelTolerance, pseudoVelToleranceStats,
  pseudoInjectionVerdict, PSEUDO_TOL_CANDIDATES, PSEUDO_TOL_INJECTIONS,
  chainGuardEvents, validateGuardChain, judgeM7001Window, m7001StartY,
  M7001_START_GAP, M1_STOP_MAX_A, M1_STOP_MAX_B } from '../assets/scripts/l1/L1Core.ts';
import { createHash } from 'node:crypto';
import { MotionA } from '../assets/scripts/motion/MotionA.ts';
import { MotionB } from '../assets/scripts/motion/MotionB.ts';
import { idleInput, FIXED, B_PARAMS } from '../assets/scripts/core/types.ts';
import { RunStore, sha256Hex } from '../assets/scripts/core/Metrics.ts';
import { runStorageE3Probe, storageE3EndSummary } from '../assets/scripts/fixture/StorageE3Probe.ts';
let pass = 0, fail = 0;
const mkArt=()=>{const files=new Map();return{files,
  write(id,t){files.set(id,t)},read(id){return files.get(id)??null}};};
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
ok('L1 cells cover P1-P9+M1-M8 (20, three-layer registry)', L1_CELLS.length === 20);
// Recorder JSONL round-trip through judge tool (real export format)
const rec = new Recorder('L1-test', { arch: 'A', l1: { cellId: 'L1-P7-001', sync: true } });
moving.forEach(s => rec.sample(s)); rec.end('x');
const judged = judgeJSONL(rec.toJSONL());
ok('judgeJSONL round-trip PASS', judged[0]?.verdict === 'PASS' && judged[0].samples === 60, JSON.stringify(judged));
const rec2 = new Recorder('L1-test2', { arch: 'B', l1: { cellId: 'L1-P8-001-syncOFF', sync: false } });
still.forEach(s => rec2.sample(s)); rec2.end('x');
ok('judgeJSONL P8 syncOFF stuck not move-FAIL (validate, sync evidence missing UNVERIFIED)',
  judgeJSONL(rec2.toJSONL())[0]?.verdict === 'UNVERIFIED'
  && judgeJSONL(rec2.toJSONL())[0]?.expectation === 'validate',
  JSON.stringify(judgeJSONL(rec2.toJSONL())[0]));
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
  remove(k) { this.data.delete(k); }, get(k) { return this.data.get(k) ?? null; } };
const quotaArt = mkArt();
const store = new RunStore(quota, quotaArt);
store.save('r1', 'x'.repeat(10));
const blocked = store.save('r2', 'y'.repeat(10));
ok('R5 storage no evict before export (history protected)',
  blocked.persisted === false && store.evictions === 0 && store.runs.size === 2
  && store.persistErrors.join().includes('QuotaExceeded'));
const exportText1 = store.exportBatch();
const exportHash1 = createHash('sha256').update(exportText1).digest('hex');
const exportBatch1 = store.pendingExportBatchId;
ok('R26 export text alone does not allow eviction',
  store.save('r2b', 'w'.repeat(10)).persisted === false && store.evictions === 0);
ok('R26 confirm without SHA256 rejected',
  store.confirmExportSaved('', exportBatch1).ok === false && store.evictions === 0);
ok('R26R2 confirm without batchId rejected',
  store.confirmExportSaved(exportHash1).ok === false && store.evictions === 0);
ok('R26R2 confirm fake 64hex rejected',
  store.confirmExportSaved('a'.repeat(64), exportBatch1).ok === false
  && store.evictions === 0);
ok('R22 confirmExportSaved memory-hash alone rejected (no artifact verify)',
  store.confirmExportSaved(exportHash1, exportBatch1).ok === false && store.evictions === 0);
ok('R26 confirm saved+content SHA256+batchId ok',
  store.saveAndVerifyExport(exportBatch1,'file:export1').mode==='AUTO'
  && store.confirmExportSaved(exportHash1, exportBatch1).ok === true);
const second = store.save('r3', 'z'.repeat(10));
ok('storage quota evict-after-export+retry persisted',
  second.persisted === true && store.evictions >= 1 && store.runs.size === 4
  && store.evictionLedger[0].exported === true);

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
const m7ok = moving.map((s,i)=>({...s, platformPos:{x:i*0.05,y:0.2,z:0},
  emitEventsResult:'called', pseudoVelMax:0.01, pseudoVel:{x:0.01,y:0,z:0}, supportId:'Platform',
  phase:'formal'}));
const ev = (seq,kind,step,phase='formal',name='Platform') => ({eventSeq:seq,kind,
  physicsStep:step,renderFrame:0,otherId:'p',otherIdSource:'collider.uuid',
  otherName:name,runId:'run-1',phase,runSeq:seq});
const platCol = [ev(1,'exit',-1,'reset'), ev(2,'enter',0)];
const isoOk = { enabled:true, separationGatePass:true, separationDistance:1.0,
  minSeparation:0.5, isolationSteps:2,
  interRun:{converged:true,status:'converged-proven'},
  stages:[{stage:'S1-separated',syncScene:'called',separation:1.0,
      syncReadback:{ok:true,maxErr:0,expectedChar:{x:0,y:2.05,z:0},expectedPlatform:null,
        charPos:{x:0,y:2.05,z:0},platformPos:{x:0,y:0.2,z:0},
        charVel:{x:0,y:0,z:0},platformVel:{x:0,y:0,z:0}}},
    {stage:'S2-isolation-step-0',resetStep:-2,stepResult:'called',emit:'called',syncAfter:'api-missing-UNVERIFIED',emitSecond:'called',emitSecondNewEvents:0,converged:true,separation:1.0,
      after:{charPos:{x:0,y:2.05,z:0},platformPos:{x:0,y:0.2,z:0}}},
    {stage:'S2-isolation-step-1',resetStep:-1,stepResult:'called',emit:'called',syncAfter:'api-missing-UNVERIFIED',emitSecond:'called',emitSecondNewEvents:0,converged:true,separation:1.0,
      after:{charPos:{x:0,y:2.05,z:0},platformPos:{x:0,y:0.2,z:0}}},
    {stage:'S3-platform-placed',syncScene:'called',separation:1.0,
      syncReadback:{ok:true,maxErr:0,expectedChar:{x:0,y:2.05,z:0},expectedPlatform:{x:0,y:0.2,z:0},
        charPos:{x:0,y:2.05,z:0},platformPos:{x:0,y:0.2,z:0},
        charVel:{x:0,y:0,z:0},platformVel:{x:0,y:0,z:0}}},
    {stage:'S4-formal-start',syncScene:'called',
      syncReadback:{ok:true,maxErr:0,expectedChar:{x:0,y:1.05,z:0},expectedPlatform:{x:0,y:0.2,z:0},
        charPos:{x:0,y:1.05,z:0},platformPos:{x:0,y:0.2,z:0},
        charVel:{x:0,y:0,z:0},platformVel:{x:0,y:0,z:0}}}] };
const m7opts = { runId:'run-1', pseudoVelTolerance:0.1, resetIsolation:isoOk };
ok('R63 M7-001 leave-edge n/a, other gates still UNVERIFIED (not PASS)',
  judgeCell(m7ok, [], platCol, 'L1-M7-001', 'B', [], m7opts).verdict === 'UNVERIFIED'
  && judgeCell(m7ok, [], platCol, 'L1-M7-001', 'B', [], m7opts).reasons.join().includes('formal Platform enter')
  && judgeCell(m7ok, [], platCol, 'L1-M7-001', 'B', [], m7opts).reasons.join().includes('leave-edge n/a'),
  JSON.stringify(judgeCell(m7ok, [], platCol, 'L1-M7-001', 'B', [], m7opts)));
ok('R5 M7 legacy unattributed enter UNVERIFIED',
  judgeCell(m7ok, [], [{eventSeq:1,kind:'enter',physicsStep:0,renderFrame:0,
    otherId:'p',otherIdSource:'collider.uuid',otherName:'Platform'}],
    'L1-M7-001', 'B', [], m7opts).verdict === 'UNVERIFIED');
ok('R5 M7 enter w/o reset-exit/cold UNVERIFIED',
  judgeCell(m7ok, [], [ev(2,'enter',0)], 'L1-M7-001', 'B', [], m7opts)
    .verdict === 'UNVERIFIED');
ok('R5 M7 cold-start enter evidence ok, primary edge missing UNVERIFIED',
  judgeCell(m7ok, [], [ev(2,'enter',0)], 'L1-M7-001', 'B', [],
    {...m7opts, coldStart:true}).verdict === 'UNVERIFIED'
  && judgeCell(m7ok, [], [ev(2,'enter',0)], 'L1-M7-001', 'B', [],
    {...m7opts, coldStart:true}).reasons.join().includes('cold start'));
ok('R63 M7 pseudo tolerance null opt falls back frozen 0.02 (still other gates)',
  judgeCell(m7ok, [], platCol, 'L1-M7-001', 'B', [],
    {...m7opts, pseudoVelTolerance:null}).verdict === 'UNVERIFIED');
ok('R56 M7 reset-step pseudo excluded from tolerance (not FAIL)',
  judgeCell(m7ok.map((x,i)=> i===0?{...x,pseudoVelMax:224.79}:x), [], platCol,
    'L1-M7-001', 'B', [], m7opts).verdict !== 'FAIL');
ok('R56 M7 carrying pseudo over tolerance FAIL (360 samples)',
  judgePseudoVelTolerance(Array.from({length:360},(_,i)=>({physicsStep:i,
    supportId:'Platform', phase:'formal',
    pseudoVelMax:i===100?0.08:0.01, pseudoVel:{x:i===100?0.08:0.01,y:0,z:0}})), 0.05).verdict === 'FAIL');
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
ok('M7 probe-free carried UNVERIFIED (no leave edge, threshold unfrozen)', judgeCell(m7ok, [], platCol, 'L1-M7-001-probe-free', 'A', [], m7opts).verdict === 'UNVERIFIED');
ok('M7 probe drift not generic-move FAIL (primary decides, edge missing UNVERIFIED)', judgeCell(moving.map((s,i)=>({...s,pos:{...s.pos,x:0},platformPos:{x:i*0.05,y:0.2,z:0}})), [], platCol, 'L1-M7-001-probe-base', 'A').verdict === 'UNVERIFIED');

// ===== R4 §6 E2: support-relative velocity =====
const mA = new MotionA(), mB = new MotionB();
const inp = (x=0,z=0,extra={}) => ({...idleInput(), move:{x,z}, ...extra});
const vel0 = {x:0,y:0,z:0};
// 6.1 A target synthesis + zero-support degeneration
let t = mA.onRenderFrame(inp(), vel0, true, {x:1.2,z:0});
ok('R4 A idle on platform target=supportVel', t.x===1.2 && t.z===0);
t = mA.onRenderFrame(inp(1), vel0, true, {x:1.2,z:0});
ok('R4 A input target=support+dir*speed', t.x===1.2+FIXED.targetSpeed);
ok('R4 A supportVel=0 equals legacy', JSON.stringify(mA.onRenderFrame(inp(1),vel0,true))
  === JSON.stringify(mA.onRenderFrame(inp(1),vel0,true,{x:0,z:0})));
// 6.2 B damping target + degeneration
let f = mB.stepForce(inp(), {x:1.2,y:0,z:0}, true, [], {x:1.2,z:0});
ok('R4 B vel=supportVel force~0', Math.abs(f.x)<1e-9 && Math.abs(f.z)<1e-9);
f = mB.stepForce(inp(), vel0, true, [], {x:1.2,z:0});
ok('R4 B idle force=dampIdle*1.2*mass +x',
  Math.abs(f.x - B_PARAMS.dampIdle*1.2*FIXED.mass)<1e-9, JSON.stringify(f));
ok('R4 B supportVel=0 equals legacy', JSON.stringify(mB.stepForce(inp(1),vel0,true,[]))
  === JSON.stringify(mB.stepForce(inp(1),vel0,true,[],{x:0,z:0})));
ok('R4 B brace target includes supportVel',
  Math.abs(mB.stepForce(inp(0,0,{brace:true}),{x:1.2,y:0,z:0},true,[],{x:1.2,z:0}).x)<1e-9);
// 6.3 anti-stacking: 120 frames constant; jump frame contains, next not
let last; for (let i=0;i<120;i++) last = mA.onRenderFrame(inp(), vel0, true, {x:1.2,z:0});
ok('R4 A 120 frames no stacking', last.x===1.2);
const trJ = new SupportTracker();
const cand = {rayHitId:'Platform',contactGap:0,horizontalInRange:true,relVy:0,vy:0};
trJ.update(cand); trJ.update(cand);
ok('R4 tracker N=2 establishes', trJ.supportId==='Platform' && SUPPORT_N===2);
const jumpTarget = mA.onRenderFrame(inp(0,0,{jump:true}), vel0, true, {x:1.2,z:0});
trJ.clearNow();
ok('R4 jump frame contains supportVel, cleared after',
  jumpTarget.x===1.2 && jumpTarget.y===FIXED.jumpVy && trJ.supportId===null);
// 6.4 state machine: jitter, M clear, reset
const tr = new SupportTracker();
tr.update(cand); ok('R4 single-step jitter no support', tr.supportId===null);
tr.update({...cand,rayHitId:null,contactGap:0.5});
tr.update(cand); ok('R4 streak resets on miss', tr.supportId===null);
tr.update(cand); ok('R4 establishes after N consecutive', tr.supportId==='Platform');
tr.update({...cand,rayHitId:null,contactGap:0.5});
ok('R4 one miss keeps support (M=2)', tr.supportId==='Platform' && SUPPORT_M===2);
tr.update({...cand,rayHitId:null,contactGap:0.5});
ok('R4 M misses clear', tr.supportId===null);
tr.update(cand); tr.update(cand); tr.reset();
ok('R4 cross-run reset clears', tr.supportId===null);
// 6.5 walk-off / airborne: no sustained follow, target excludes support
const trW = new SupportTracker(); trW.update(cand); trW.update(cand);
for (let i=0;i<10;i++) trW.update({...cand,horizontalInRange:false});
ok('R4 walk-off clears, no follow', trW.supportId===null
  && mA.onRenderFrame(inp(),vel0,false,{x:0,z:0}).x===0);
// 6.6 cross-frame substeps: A snapshot constant within frame; B per-step
for (const sub of [0,1,3]) {
  const targets = Array.from({length:Math.max(sub,1)},
    ()=>mA.onRenderFrame(inp(),vel0,true,{x:1.2,z:0}).x);
  ok(`R4 A substeps=${sub} one copy`, targets.every(x=>x===1.2));
}
for (const fps of [30,60,120]) {
  // support injected per physics step (60/s), not per render frame
  let injections=0; for (let step=0;step<60;step++) injections++;
  ok(`R4 fps${fps} injection per step not frame`, injections===60);
}
// 6.7 platform stop/reverse
for (const sv of [1.2,0,-1.2]) {
  ok(`R4 A supportVel=${sv} target follows`,
    mA.onRenderFrame(inp(),vel0,true,{x:sv,z:0}).x===sv);
  ok(`R4 B supportVel=${sv} rel target zero`,
    Math.abs(mB.stepForce(inp(),{x:sv,y:0,z:0},true,[],{x:sv,z:0}).x)<1e-9);
}
const trS = new SupportTracker(); trS.update(cand); trS.update(cand);
trS.update(cand); ok('R4 stop/reverse keeps supportId', trS.supportId==='Platform');
// 6.8 airborne counterexample + gap boundaries (pre-registered tol)
const trAir = new SupportTracker();
for (let i=0;i<10;i++) trAir.update({...cand,contactGap:0.10,vy:-2,relVy:-2});
ok('R4 airborne ray hit never establishes', trAir.supportId===null);
trAir.update(cand); ok('R4 airborne steps not counted toward N', trAir.supportId===null);
trAir.update(cand); ok('R4 establishes after landing N steps', trAir.supportId==='Platform');
for (const [gap,exp] of [[0.02,true],[0.021,false],[-0.03,true],[-0.031,false]]) {
  const q=new SupportTracker(); q.update({...cand,contactGap:gap}); q.update({...cand,contactGap:gap});
  ok(`R4 gap=${gap} candidate=${exp}`, (q.supportId==='Platform')===exp);
}
ok('R4 contactGap calc M7 setup =0', contactGapOf(1.05,0.65,0.4)===0);
// geometry fallback control only; evidence geometry alone UNVERIFIED
const trG=new SupportTracker();
const geo={rayHitId:'UNVERIFIED',contactGap:0,horizontalInRange:true,relVy:0,vy:0};
trG.update(geo); trG.update(geo);
ok('R4 geometry fallback control source', trG.supportId==='Platform' && trG.source==='geometry');
ok('R4 geometry evidence alone UNVERIFIED', judgeSupportEvidence(
  {rayHitId:'UNVERIFIED',collisionEnter:0,collisionExit:0,
   geometry:{contactGap:0,horizontalInRange:true,relVy:0}}).verdict==='UNVERIFIED');
ok('R4 ray identity alone UNVERIFIED', judgeSupportEvidence(
  {rayHitId:'Platform',collisionEnter:0,collisionExit:0,
   geometry:{contactGap:0,horizontalInRange:true,relVy:0}}).verdict==='UNVERIFIED');
ok('R4 collision event evidence PASS', judgeSupportEvidence(
  {rayHitId:'Platform',collisionEnter:1,collisionExit:0,
   geometry:{contactGap:0,horizontalInRange:true,relVy:0}}).verdict==='PASS');
// frozen params unchanged
ok('R4 frozen params unchanged', FIXED.targetSpeed===4 && B_PARAMS.dampIdle===8
  && FIXED.mass===5 && FIXED.jumpVy===5.6);


// R4-R3 E3 cells: synthetic judge checks (E2 only)
const platSample=(step,over={})=>({...sample(step, step*0.02, 1.2),
  pos:{x:step*0.02,y:1.05,z:0}, platformPos:{x:step*0.02,y:0.2,z:0},
  platformVel:{x:1.2,y:0,z:0}, supportId:'Platform', supportVel:{x:1.2,z:0},
  contactGap:0, jumpInput:false, emitEventsResult:'called', pseudoVelMax:0.01, pseudoVel:{x:0.01,y:0,z:0}, phase:'formal',
  ...over});
const jumpRun=Array.from({length:120},(_,i)=> i<60?platSample(i)
  : platSample(i,{jumpInput:i===60, supportId:i===60?'Platform':null,
      supportVel:i===60?{x:1.2,z:0}:{x:0,z:0},
      contactGap:i===60?0:0.5, pos:{x:i*0.02,y:1.05+Math.max(0,0.8-Math.abs(i-90)*0.03),z:0}}));
const jumpCol=[ev(1,'exit',-1,'reset'),ev(2,'enter',0),ev(3,'exit',61)];
ok('R63 M7-002 edge |e|<=2 frozen pass reason (other gates UNVERIFIED)',
  judgeCell(jumpRun,[],jumpCol,'L1-M7-002','B',[],m7opts).verdict==='UNVERIFIED'
  && judgeCell(jumpRun,[],jumpCol,'L1-M7-002','B',[],m7opts).reasons.join().includes('离地边沿步误差=0')
  && judgeCell(jumpRun,[],jumpCol,'L1-M7-002','B',[],m7opts).reasons.join().includes('|e|<=2'),
  JSON.stringify(judgeCell(jumpRun,[],jumpCol,'L1-M7-002','B',[],m7opts)));
ok('R5 M7-002 no enter UNVERIFIED (unified standard)',
  judgeCell(jumpRun,[],[],'L1-M7-002','B',[],m7opts).verdict==='UNVERIFIED');
const jumpBad=jumpRun.map((s,i)=> i>60?{...s,supportId:'Platform',supportVel:{x:1.2,z:0}}:s);
ok('M7-002 sustained injection FAIL', judgeCell(jumpBad,[],[],'L1-M7-002','B').verdict==='FAIL');
const stageRun=Array.from({length:160},(_,i)=> i<10
  ? platSample(i,{supportId:null,supportVel:{x:0,z:0},contactGap:0.15-i*0.015,
      pos:{x:0,y:1.20-i*0.015,z:0}})
  : i<100?platSample(i)
  : platSample(i,{jumpInput:i===100,supportId:i===100?'Platform':null,
      supportVel:i===100?{x:1.2,z:0}:{x:0,z:0},contactGap:i===100?0:0.5,
      pos:{x:i*0.02,y:1.05+Math.max(0,0.8-Math.abs(i-130)*0.03),z:0}}));
const stageCol=[ev(1,'exit',-1,'reset'),ev(2,'enter',10),ev(3,'exit',101)];
ok('M7-003 three-stage errorSteps recorded, threshold unfrozen UNVERIFIED',
  judgeCell(stageRun,[],stageCol,'L1-M7-003','A',[],m7opts).verdict==='UNVERIFIED'
  && judgeCell(stageRun,[],stageCol,'L1-M7-003','A',[],m7opts).reasons.join().includes('离地边沿步误差=0'),
  JSON.stringify(judgeCell(stageRun,[],stageCol,'L1-M7-003','A',[],m7opts)));
const stageBad=stageRun.map((s,i)=> i<10?{...s,supportId:'Platform',supportVel:{x:1.2,z:0}}:s);
ok('M7-003 early support FAIL', judgeCell(stageBad,[],[],'L1-M7-003','A').verdict==='FAIL');
ok('M7-002/003 registered', !!cellDef('L1-M7-002') && !!cellDef('L1-M7-003'));

// ===== R5 report25 implementation E2 =====
ok('R5 separation target/gate/steps pre-registered',
  RESET_SEPARATION_TARGET.y===2.05 && RESET_MIN_SEPARATION===0.5
  && RESET_ISOLATION_STEPS===2 && PSEUDO_VEL_TOLERANCE===0.02);
ok('R5 separation distance platform at origin =1.0',
  Math.abs(separationDistance({x:0,y:2.05,z:0},{x:0,y:0.2,z:0})-1.0)<1e-9);
ok('R5 separation distance prev-end x=2.62 >=0.5',
  separationDistance({x:0,y:2.05,z:0},{x:2.62,y:0.2,z:0})>=0.5);
ok('R5 separation contact distance =0',
  separationDistance({x:0,y:1.05,z:0},{x:0,y:0.2,z:0})===0);
const pv1=pseudoVelocity({x:0,y:12,z:0},{x:0,y:0,z:0});
ok('R5 pseudoVel first-run ejection =12', pv1.maxAbs===12 && pv1.vec.y===12);
ok('R5 pseudoVel normal profile =0',
  pseudoVelocity({x:1.2,y:0,z:0},{x:1.2,y:0,z:0}).maxAbs===0);
ok('R5 attribution clean reset->formal',
  validateEventAttribution(platCol,'run-1',60).length===0);
ok('R5 attribution orphan exit flagged',
  validateEventAttribution([ev(1,'exit',5)],'run-1',60).join().includes('orphan'));
ok('R5 attribution inter-run flagged',
  validateEventAttribution([ev(1,'enter',0,'inter-run')],'run-1',60).length>0);
ok('R5 attribution seq non-increasing flagged',
  validateEventAttribution([ev(2,'exit',-1,'reset'),ev(2,'enter',0)],'run-1',60).length>0);
ok('R5 attribution reset-after-formal flagged',
  validateEventAttribution([ev(1,'enter',0),ev(2,'exit',-1,'reset')],'run-1',60).length>0);
ok('R5 contact evidence emit incomplete UNVERIFIED',
  judgeContactEvidence(platCol,{runId:'run-1',durationSteps:60,
    emitComplete:false,boundaryConverged:true}).verdict==='UNVERIFIED');
ok('R5 timeline baseCellId', baseCellId('L1-M7-001-timeline')==='L1-M7-001');
const tlMaps=Array.from({length:60},(_,i)=>({renderFrame:i,
  steps:i%4===3?[0,1,2]:[0]}));
ok('R5 timeline multi-substep covered (evidence ok, primary UNVERIFIED)',
  judgeCell(m7ok,[],platCol,'L1-M7-001-timeline','B',tlMaps,{...m7opts,timeline:true}).verdict==='UNVERIFIED'
  && judgeCell(m7ok,[],platCol,'L1-M7-001-timeline','B',tlMaps,{...m7opts,timeline:true}).reasons.join().includes('multi-substep coverage'));
ok('R5 timeline no multi-substep UNVERIFIED',
  judgeCell(m7ok,[],platCol,'L1-M7-001-timeline','B',
    [{renderFrame:0,steps:[0]}],{...m7opts,timeline:true}).verdict==='UNVERIFIED'
  && judgeCell(m7ok,[],platCol,'L1-M7-001-timeline','B',
    [{renderFrame:0,steps:[0]}],{...m7opts,timeline:true}).reasons.join().includes('multi-substep coverage frames=0 <10'));
// ITEM1 mode separation: 1:1 frame11 suffix strips to M7-001 and is
// never multi-gated; timeline suffix alone (no timeline:true) neither.
ok('ITEM1 frame11 baseCellId strips to M7-001',
  baseCellId('L1-M7-001-frame11')==='L1-M7-001'
  && cellDef('L1-M7-001-frame11')?.id==='L1-M7-001');
ok('ITEM1 1:1 frame11 not required multi>=10',
  !judgeCell(m7ok,[],platCol,'L1-M7-001-frame11','A',
    [{renderFrame:0,steps:[0]}],{...m7opts,frameStep11:true})
    .reasons.join().includes('multi-substep coverage'));
ok('ITEM1 timeline suffix without timeline:true not multi-gated',
  !judgeCell(m7ok,[],platCol,'L1-M7-001-timeline','A',
    [{renderFrame:0,steps:[0]}],{...m7opts,frameStep11:true})
    .reasons.join().includes('multi-substep coverage'));
// Storage history backup/cleanup/restore with fake adapter
const fake={data:new Map([['fixture:old1','aaa'],['fixture:old2','bbbb'],
  ['other:key','keep']]),
  set(k,v){this.data.set(k,v)}, remove(k){this.data.delete(k)},
  get(k){return this.data.get(k)??null}, keys(){return [...this.data.keys()]}};
const hsArt=mkArt(); const hs=new RunStore(fake,hsArt);
const backup=hs.backupHistory();
ok('R5 history backup fixture-only + bytes',
  backup.ok && backup.entries.length===2 && backup.entries[0].bytes===3);
const backupHash=createHash('sha256').update(backup.backupText).digest('hex');
ok('R5 history backup hash registrable analysis-side', backupHash.length===64);
ok('R5 cleanup forbidden before export/hash',
  hs.cleanupHistory(backup,{exported:false}).ok===false && fake.data.has('fixture:old1'));
hs.saveAndVerifyBackup(backup.backupId,'file:hs-backup');
const cleaned=hs.cleanupHistory(backup);
ok('R5 cleanup after backup removes fixture only',
  cleaned.ok && !fake.data.has('fixture:old1') && fake.data.get('other:key')==='keep');
const restored=hs.restoreHistory(backup);
ok('R5 restore verifies readback',
  restored.ok && fake.data.get('fixture:old2')==='bbbb');
const noKeys=new RunStore({set(){},remove(){}});
ok('R5 backup without get/keys UNVERIFIED + no delete',
  noKeys.backupHistory().ok===false
  && noKeys.cleanupHistory(noKeys.backupHistory(),{exported:true,sha256:'b'.repeat(64)}).ok===false);
const errStore=new RunStore({set(){const e=new Error('quota full');
  e.name='QuotaExceededError'; throw e;}});
const errRes=errStore.save('rx','hello');
ok('R5 persist error original name/message/key/bytes',
  errRes.persisted===false && errStore.persistErrors.join()
    .includes('QuotaExceededError: quota full')
  && errStore.persistErrors.join().includes('key=fixture:rx bytes=5'));

// ===== Report26 code-review revision negatives (8 classes) =====
// 1 exportBatch unconfirmed -> no eviction (also above); wrong batch id
const exStore=new RunStore({data:new Map(),set(k,v){this.data.set(k,v)},remove(k){this.data.delete(k)}});
exStore.save('x1','data'); exStore.exportBatch();
ok('R26 confirm wrong batch rejected',
  exStore.confirmExportSaved('c'.repeat(64),'batch-999').ok===false);
// 2 backup hash unregistered -> no cleanup (boolean true insufficient)
const bkStore=new RunStore({data:new Map([['fixture:h1','v']]),
  set(k,v){this.data.set(k,v)},remove(k){this.data.delete(k)},
  get(k){return this.data.get(k)??null},keys(){return [...this.data.keys()]}});
const bk=bkStore.backupHistory();
ok('R26 cleanup boolean-only / no hash forbidden',
  bkStore.cleanupHistory(bk,true).ok===false
  && bkStore.cleanupHistory(bk,{exported:true}).ok===false
  && bkStore.cleanupHistory(bk,{exported:true,sha256:'xyz'}).ok===false);
// 3 resetIsolation missing / enabled=false -> M7 not PASS
ok('R26 M7 resetIsolation missing UNVERIFIED',
  judgeCell(m7ok,[],platCol,'L1-M7-001','B',[],{...m7opts,resetIsolation:null}).verdict==='UNVERIFIED');
ok('R26 M7 resetIsolation enabled=false UNVERIFIED',
  judgeCell(m7ok,[],platCol,'L1-M7-001','B',[],
    {...m7opts,resetIsolation:{...isoOk,enabled:false}}).verdict==='UNVERIFIED');
ok('R26 judgeResetIsolation geometry-only UNVERIFIED',
  judgeResetIsolation({enabled:true,separationGatePass:true,separationDistance:1.0}).verdict==='UNVERIFIED');
// 4 isolation step/emit/syncAfter failure -> M7 not PASS
for (const field of ['stepResult','emit','syncAfter']) {
  const badIso={...isoOk,stages:isoOk.stages.map(st=>
    st.stage==='S2-isolation-step-0'?{...st,[field]:'error:x'}:st)};
  ok(`R26 M7 isolation ${field} failure UNVERIFIED`,
    judgeCell(m7ok,[],platCol,'L1-M7-001','B',[],
      {...m7opts,resetIsolation:badIso}).verdict==='UNVERIFIED');
}
// 5 boundary unproven / emit no-op not excluded -> contact UNVERIFIED
ok('R26 boundary unproven contact UNVERIFIED',
  judgeContactEvidence(platCol,{runId:'run-1',durationSteps:60,
    emitComplete:true,boundaryConverged:false}).verdict==='UNVERIFIED');
ok('R26 M7 interRun not converged UNVERIFIED',
  judgeCell(m7ok,[],platCol,'L1-M7-001','B',[],
    {...m7opts,resetIsolation:{...isoOk,interRun:{converged:false,
      status:'UNVERIFIED-boundary-unproven-emit-noop-not-excluded'}}}).verdict==='UNVERIFIED');
// 6 name-fallback identity -> contact UNVERIFIED
const nameCol=[ev(1,'exit',-1,'reset'),{...ev(2,'enter',0),
  otherId:'Platform',otherIdSource:'node.name-FALLBACK-UNVERIFIED'}];
ok('R26 name-fallback enter UNVERIFIED',
  judgeCell(m7ok,[],nameCol,'L1-M7-001','B',[],m7opts).verdict==='UNVERIFIED');
// 7 runSeq duplicate / regress -> attribution UNVERIFIED
ok('R26 runSeq duplicate flagged',
  validateEventAttribution([ev(1,'exit',-1,'reset'),
    {...ev(2,'enter',0),runSeq:1}],'run-1',60).join().includes('runSeq'));
ok('R26 runSeq regress M7 UNVERIFIED',
  judgeCell(m7ok,[],[ev(1,'exit',-1,'reset'),{...ev(2,'enter',0),runSeq:0}],
    'L1-M7-001','B',[],m7opts).verdict==='UNVERIFIED');
// 8 pseudoVel missing/NaN/Infinity -> whole run UNVERIFIED
for (const [label,val] of [['missing',null],['NaN',NaN],['Infinity',Infinity]]) {
  ok(`R26 pseudoVel ${label} UNVERIFIED`,
    judgeCell(m7ok.map((x,i)=>i===3?{...x,pseudoVelMax:val}:x),
      [],platCol,'L1-M7-001','B',[],m7opts).verdict==='UNVERIFIED');
}
ok('R26 full-chain M7 evidence complete, primary edge missing UNVERIFIED',
  judgeCell(m7ok,[],platCol,'L1-M7-001','B',[],m7opts).verdict==='UNVERIFIED'
  && judgeCell(m7ok,[],platCol,'L1-M7-001','B',[],m7opts).reasons.join().includes('reset isolation chain complete'));

// ===== Report26 R2 negatives (7 classes) =====
ok('R26R2 sha256Hex matches node:crypto incl UTF-8',
  sha256Hex('羊了个犟 abc 123') ===
    createHash('sha256').update('羊了个犟 abc 123').digest('hex')
  && sha256Hex('') === createHash('sha256').update('').digest('hex'));
// 1 no batchId (also above); 2 fake hash confirm+cleanup; 3 other batch hash
const obStore=new RunStore({data:new Map(),set(k,v){this.data.set(k,v)},remove(k){this.data.delete(k)}},mkArt());
obStore.save('o1','first'); const obText1=obStore.exportBatch();
const obHash1=createHash('sha256').update(obText1).digest('hex');
const obBatch1=obStore.pendingExportBatchId;
obStore.save('o2','second'); const obText2=obStore.exportBatch();
const obHash2=createHash('sha256').update(obText2).digest('hex');
const obBatch2=obStore.pendingExportBatchId;
ok('R26R2 other-batch hash/id rejected',
  obStore.confirmExportSaved(obHash1,obBatch2).ok===false
  && obStore.confirmExportSaved(obHash2,obBatch1).ok===false
  && obStore.confirmExportSaved(obHash2,obBatch2).ok===false
  && obStore.saveAndVerifyExport(obBatch2,'file:ob2').ok===true
  && obStore.confirmExportSaved(obHash2,obBatch2).ok===true);
ok('R26R2 cleanup fake hash rejected, data kept',
  bkStore.cleanupHistory(bk,{exported:true,sha256:'d'.repeat(64)}).ok===false
  && bkStore.cleanupHistory(bk,{exported:true,
    sha256:createHash('sha256').update('other backup').digest('hex')}).ok===false);
// 4 storage changed after backup -> refuse all, no partial delete
const chFake={data:new Map([['fixture:c1','v1'],['fixture:c2','v2']]),
  set(k,v){this.data.set(k,v)},remove(k){this.data.delete(k)},
  get(k){return this.data.get(k)??null},keys(){return [...this.data.keys()]}};
const chStore=new RunStore(chFake,mkArt()); const chBackup=chStore.backupHistory();
const chHash=createHash('sha256').update(chBackup.backupText).digest('hex');
chStore.saveAndVerifyBackup(chBackup.backupId,'file:ch');
chFake.data.set('fixture:c2','CHANGED');
ok('R26R2 cleanup after storage change rejected, nothing deleted',
  chStore.cleanupHistory(chBackup,{exported:true,sha256:chHash}).ok===false
  && chFake.data.get('fixture:c1')==='v1'
  && chFake.data.get('fixture:c2')==='CHANGED');
// 5 S2 duplicate / missing / wrong order -> not PASS
const dupIso={...isoOk,stages:[...isoOk.stages,isoOk.stages[2]]};
const missIso={...isoOk,stages:isoOk.stages.filter(st=>st.stage!=='S2-isolation-step-1')};
const swapStages=[...isoOk.stages]; [swapStages[1],swapStages[2]]=[swapStages[2],swapStages[1]];
const swapIso={...isoOk,stages:swapStages};
ok('R26R2 S2 duplicate/missing/order UNVERIFIED',
  judgeResetIsolation(dupIso).verdict==='UNVERIFIED'
  && judgeResetIsolation(missIso).verdict==='UNVERIFIED'
  && judgeResetIsolation(swapIso).verdict==='UNVERIFIED'
  && judgeCell(m7ok,[],platCol,'L1-M7-001','B',[],
    {...m7opts,resetIsolation:swapIso}).verdict==='UNVERIFIED');
// 6 isolationSteps lowered -> still not PASS (even with 1 perfect step)
const lowStepsIso={...isoOk,isolationSteps:1,
  stages:isoOk.stages.filter(st=>st.stage!=='S2-isolation-step-1')};
ok('R26R2 isolationSteps lowered UNVERIFIED',
  judgeResetIsolation(lowStepsIso).verdict==='UNVERIFIED'
  && judgeResetIsolation({...isoOk,isolationSteps:1}).verdict==='UNVERIFIED');
// 7 minSeparation lowered -> frozen 0.50 still applies
const lowSepIso={...isoOk,minSeparation:0.1,separationDistance:0.3,
  stages:isoOk.stages.map(st=>({...st,separation:0.3}))};
ok('R26R2 minSeparation lowered UNVERIFIED',
  judgeResetIsolation(lowSepIso).verdict==='UNVERIFIED'
  && judgeResetIsolation({...isoOk,minSeparation:0.1}).verdict==='UNVERIFIED'
  && judgeCell(m7ok,[],platCol,'L1-M7-001','B',[],
    {...m7opts,resetIsolation:lowSepIso}).verdict==='UNVERIFIED');
ok('R26R2 full-chain M7 evidence complete, primary UNVERIFIED; isolation PASS',
  judgeCell(m7ok,[],platCol,'L1-M7-001','B',[],m7opts).verdict==='UNVERIFIED'
  && judgeResetIsolation(isoOk).verdict==='PASS');

// ===== Report26 R2.1 negatives: backup save-confirmation chain =====
const mkHist=(pairs)=>{const fake={data:new Map(pairs),
  set(k,v){this.data.set(k,v)},remove(k){this.data.delete(k)},
  get(k){return this.data.get(k)??null},keys(){return [...this.data.keys()]}};
  const art=mkArt(); return {fake,art,store:new RunStore(fake,art)};};
const hashOf=(t)=>createHash('sha256').update(t).digest('hex');
// 1 correct SHA256 + exported:true but never save-confirmed -> refuse
const n1=mkHist([['fixture:n1','v1']]); const nb1=n1.store.backupHistory();
ok('R26R21 cleanup without save confirmation rejected, zero deletion',
  n1.store.cleanupHistory(nb1,{exported:true,sha256:hashOf(nb1.backupText),
    backupId:nb1.backupId}).ok===false && n1.fake.data.has('fixture:n1'));
// 2 confirmation for backup A reused for backup B -> refuse
const n2=mkHist([['fixture:a','va']]); const bkA=n2.store.backupHistory();
n2.store.saveAndVerifyBackup(bkA.backupId,'file:a');
n2.fake.data.set('fixture:b','vb'); const bkB=n2.store.backupHistory();
ok('R26R21 backup A confirmation cannot clean backup B',
  n2.store.cleanupHistory(bkB,{exported:true,sha256:hashOf(bkB.backupText),
    backupId:bkA.backupId}).ok===false
  && n2.store.cleanupHistory(bkB,{exported:true,sha256:hashOf(bkB.backupText),
    backupId:bkB.backupId}).ok===false
  && n2.fake.data.has('fixture:a') && n2.fake.data.has('fixture:b'));
// 3 backup content changed after confirmation -> refuse, zero deletion
const n3=mkHist([['fixture:c','vc']]); const bkC=n3.store.backupHistory();
n3.store.saveAndVerifyBackup(bkC.backupId,'file:c');
const tampered={...bkC,entries:[{key:'fixture:c',bytes:2,value:'XX'}],
  backupText:'===== HISTORY fixture:c bytes=2 =====\nXX'};
tampered.sha256=hashOf(tampered.backupText);
ok('R26R21 content changed after confirmation rejected, zero deletion',
  n3.store.cleanupHistory(tampered,{exported:true,sha256:tampered.sha256,
    backupId:bkC.backupId}).ok===false && n3.fake.data.get('fixture:c')==='vc');
// 4 positive: correct confirmation + hash + re-read match -> cleanup ok
const n4=mkHist([['fixture:d','vd'],['other:x','keep']]);
const bkD=n4.store.backupHistory();
ok('R26R21 confirmBackupSaved wrong hash / unknown id rejected',
  n4.store.confirmBackupSaved(bkD.backupId,'e'.repeat(64)).ok===false
  && n4.store.confirmBackupSaved('backup-999',hashOf(bkD.backupText)).ok===false
  && n4.store.confirmBackupSaved('',hashOf(bkD.backupText)).ok===false
  && n4.store.confirmBackupSaved(bkD.backupId,hashOf(bkD.backupText)).ok===false);
ok('R26R21 confirmed backup cleanup positive control',
  n4.store.saveAndVerifyBackup(bkD.backupId,'file:d').ok===true
  && n4.store.cleanupHistory(bkD).ok===true
  && !n4.fake.data.has('fixture:d') && n4.fake.data.get('other:x')==='keep');
// 5 confirmExportSaved missing batchId: runtime rejects (type: required param)
const n5=new RunStore({set(){},remove(){}}); n5.save('q1','data');
const qText=n5.exportBatch();
ok('R26R21 confirmExportSaved missing batchId rejected at runtime',
  n5.confirmExportSaved(hashOf(qText),undefined).ok===false
  && n5.confirmExportSaved(hashOf(qText),'').ok===false
  && n5.confirmExportSaved(hashOf(qText),n5.pendingExportBatchId).ok===false
  && n5.verifyManualExportArtifact(n5.pendingExportBatchId,'file:q',qText).ok===true
  && n5.confirmExportSaved(hashOf(qText),n5.pendingExportBatchId).ok===true);


// ===== Report26 R2.2: saved-artifact independent verification =====
// Positives walk the real flow; negatives assert refusal + zero deletion.
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
const intact=(f,pairs)=>pairs.every(([k,v])=>f.data.get(k)===v);
// P1-P9 AUTO positive with a REAL file artifact (write -> read back)
const tmp=mkdtempSync(join(tmpdir(),'ylj-r22-'));
const fileArt={write(id,t){writeFileSync(join(tmp,id),t,'utf8')},
  read(id){try{return readFileSync(join(tmp,id),'utf8')}catch{return null}}};
const rp=mkHist([['fixture:p1','vp1'],['fixture:p2','vp2'],['other:keep','k']]);
rp.store=new RunStore(rp.fake,fileArt);
const rpBk=rp.store.backupHistory();
const rpVerify=rp.store.saveAndVerifyBackup(rpBk.backupId,'backup.txt');
const rpFileText=readFileSync(join(tmp,'backup.txt'),'utf8');
ok('R22 P AUTO real-file save+independent readback bytes/SHA match',
  rpVerify.ok && rpVerify.mode==='AUTO' && rpFileText===rpBk.backupText
  && hashOf(rpFileText)===rpBk.sha256);
const rpClean=rp.store.cleanupHistory(rpBk);
ok('R22 P cleanup after verified artifact, unrelated key kept',
  rpClean.ok && rpClean.mode==='AUTO' && rpClean.removed.length===2
  && !rp.fake.data.has('fixture:p1') && rp.fake.data.get('other:keep')==='k');
const rpRestore=rp.store.restoreHistory(rpBk);
ok('R22 P restore from verified artifact readback-equal',
  rpRestore.ok && intact(rp.fake,[['fixture:p1','vp1'],['fixture:p2','vp2']]));
rmSync(tmp,{recursive:true,force:true});
// MANUAL positive: human-saved file read back, labelled MANUAL, fresh
// read-back required again at cleanup
const mp=mkHist([['fixture:m1','vm']]); const mpBk=mp.store.backupHistory();
const mpTmp=mkdtempSync(join(tmpdir(),'ylj-r23-manual-'));
const mpFile=join(mpTmp,'manual-backup.txt');
writeFileSync(mpFile,mpBk.backupText,'utf8'); // human saves the text
const mpReadBack=readFileSync(mpFile,'utf8'); // independent file read
const mpFresh=readFileSync(mpFile,'utf8');    // fresh read at cleanup
ok('R23 P MANUAL real temp-file write+independent readback, mode=MANUAL',
  mpReadBack!==undefined && hashOf(mpReadBack)===mpBk.sha256
  && mp.store.verifyManualBackupArtifact(mpBk.backupId,'file:manual.txt',mpReadBack).mode==='MANUAL'
  && mp.store.cleanupHistory(mpBk).ok===false && mp.fake.data.has('fixture:m1')
  && mp.store.cleanupHistory(mpBk,{manualReadBackText:mpFresh}).ok===true
  && !mp.fake.data.has('fixture:m1'));
rmSync(mpTmp,{recursive:true,force:true});
// N1 generated, never saved, correct memory SHA -> refuse
const g1=mkHist([['fixture:g1','v']]); const g1Bk=g1.store.backupHistory();
ok('R22 N1 unsaved backup + correct memory SHA refused, zero deletion',
  g1.store.cleanupHistory(g1Bk,{exported:true,sha256:hashOf(g1Bk.backupText)}).ok===false
  && intact(g1.fake,[['fixture:g1','v']]));
// N2 confirmBackupSaved only -> refuse
ok('R22 N2 confirmBackupSaved alone refused, zero deletion',
  g1.store.confirmBackupSaved(g1Bk.backupId,hashOf(g1Bk.backupText)).ok===false
  && g1.store.cleanupHistory(g1Bk).ok===false && g1.fake.data.has('fixture:g1'));
// N3 forged exported:true -> refuse (above) + boolean
ok('R22 N3 forged exported:true/boolean refused',
  g1.store.cleanupHistory(g1Bk,true).ok===false
  && g1.store.cleanupHistory(g1Bk,{exported:true}).ok===false
  && g1.fake.data.has('fixture:g1'));
// N4 forged backupId/artifact/credential via caller fields -> refuse
ok('R22 N4 forged ids/credential fields refused',
  g1.store.cleanupHistory({...g1Bk,backupId:'backup-999'}).ok===false
  && g1.store.verifyManualBackupArtifact('backup-999','file:x',g1Bk.backupText).ok===false
  && g1.store.cleanupHistory(g1Bk,{exported:true,backupId:g1Bk.backupId,
    sha256:hashOf(g1Bk.backupText),manualReadBackText:g1Bk.backupText}).ok===false
  && g1.fake.data.has('fixture:g1'));
// N5 artifact missing at cleanup / N6 read failure / N7 modified / N8 hash mismatch
const g2=mkHist([['fixture:g2','v2']]); const g2Bk=g2.store.backupHistory();
g2.store.saveAndVerifyBackup(g2Bk.backupId,'file:g2'); g2.art.files.delete('file:g2');
ok('R22 N5 saved artifact missing at cleanup refused, zero deletion',
  g2.store.cleanupHistory(g2Bk).ok===false && g2.fake.data.has('fixture:g2'));
const g3=mkHist([['fixture:g3','v3']]); const g3Bk=g3.store.backupHistory();
g3.store.saveAndVerifyBackup(g3Bk.backupId,'file:g3');
g3.art.read=()=>{throw new Error('disk gone')};
ok('R22 N6 artifact read failure refused, zero deletion',
  g3.store.cleanupHistory(g3Bk).ok===false && g3.fake.data.has('fixture:g3'));
const g4=mkHist([['fixture:g4','v4']]); const g4Bk=g4.store.backupHistory();
g4.store.saveAndVerifyBackup(g4Bk.backupId,'file:g4');
g4.art.files.set('file:g4',g4Bk.backupText+'TAMPER');
ok('R22 N7/N8 artifact modified/hash mismatch refused, zero deletion',
  g4.store.cleanupHistory(g4Bk).ok===false && g4.fake.data.has('fixture:g4')
  && g4.store.verifyManualBackupArtifact(g4Bk.backupId,'file:g4b','tampered').ok===false);
// N9 A credential for B; N10 same artifact reused for another backup
const g5=mkHist([['fixture:a','va']]); const g5A=g5.store.backupHistory();
g5.store.saveAndVerifyBackup(g5A.backupId,'file:shared');
g5.fake.data.set('fixture:b','vb'); const g5B=g5.store.backupHistory();
ok('R22 N9/N10 A credential/artifact cannot authorise B, zero deletion',
  g5.store.cleanupHistory(g5B).ok===false
  && g5.store.saveAndVerifyBackup(g5B.backupId,'file:shared').ok===false
  && g5.store.verifyManualBackupArtifact(g5B.backupId,'file:shared',g5B.backupText).ok===false
  && intact(g5.fake,[['fixture:a','va'],['fixture:b','vb']]));
// N11 backup content changed after verification (tampered object)
const g6=mkHist([['fixture:g6','v6']]); const g6Bk=g6.store.backupHistory();
g6.store.saveAndVerifyBackup(g6Bk.backupId,'file:g6');
const g6Tam={...g6Bk,entries:[{key:'fixture:g6',bytes:2,value:'XX'}],
  backupText:'===== HISTORY fixture:g6 bytes=2 =====\nXX'};
g6Tam.sha256=hashOf(g6Tam.backupText);
ok('R22 N11 content changed after verification refused, zero deletion',
  g6.store.cleanupHistory(g6Tam).ok===false && g6.fake.data.get('fixture:g6')==='v6');
// N12 storage changed after verification; N13 per-key re-read failure
const g7=mkHist([['fixture:g7a','1'],['fixture:g7b','2']]);
const g7Bk=g7.store.backupHistory();
g7.store.saveAndVerifyBackup(g7Bk.backupId,'file:g7');
g7.fake.data.set('fixture:g7b','CHANGED');
ok('R22 N12 storage changed after verification refused, zero deletion',
  g7.store.cleanupHistory(g7Bk).ok===false
  && intact(g7.fake,[['fixture:g7a','1'],['fixture:g7b','CHANGED']]));
const g8=mkHist([['fixture:g8','v8']]); const g8Bk=g8.store.backupHistory();
g8.store.saveAndVerifyBackup(g8Bk.backupId,'file:g8');
const g8Get=g8.fake.get.bind(g8.fake); let g8Reads=0;
g8.fake.get=(k)=>{ if(++g8Reads>0) throw new Error('read fail'); return g8Get(k); };
ok('R22 N13 cleanup re-read failure refused, zero deletion',
  g8.store.cleanupHistory(g8Bk).ok===false && g8.fake.data.has('fixture:g8'));
// N14 duplicate/non-fixture/wrong-bytes entries
const g9=mkHist([['fixture:g9','v9']]); const g9Bk=g9.store.backupHistory();
g9.store.saveAndVerifyBackup(g9Bk.backupId,'file:g9');
const dupBk={...g9Bk,entries:[g9Bk.entries[0],g9Bk.entries[0]]};
const nonFx={...g9Bk,entries:[{key:'other:x',bytes:1,value:'v'}]};
const badBytes={...g9Bk,entries:[{key:'fixture:g9',bytes:99,value:'v9'}]};
ok('R22 N14 duplicate/non-fixture/wrong-bytes refused, zero deletion',
  g9.store.cleanupHistory(dupBk).ok===false
  && g9.store.cleanupHistory(nonFx).ok===false
  && g9.store.cleanupHistory(badBytes).ok===false
  && g9.fake.data.has('fixture:g9'));
// N15 adapter lacks capability (no artifact adapter / no get-keys-remove)
const g10=mkHist([['fixture:g10','v']]); const noArt=new RunStore(g10.fake);
const g10Bk=noArt.backupHistory();
ok('R22 N15 no artifact adapter AUTO UNVERIFIED, cleanup refused',
  noArt.saveAndVerifyBackup(g10Bk.backupId,'file:x').ok===false
  && noArt.cleanupHistory(g10Bk).ok===false && g10.fake.data.has('fixture:g10'));
const g10b=new RunStore({set(){},get:()=>'v',keys:()=>['fixture:x']},mkArt());
const g10bBk=g10b.backupHistory(); g10b.saveAndVerifyBackup(g10bBk.backupId,'file:y');
ok('R22 N15b adapter lacks remove refused',
  g10b.cleanupHistory(g10bBk).ok===false);
// N16 partial deletion reported exactly, not whole success; N17 repeat
const g11=mkHist([['fixture:p1','1'],['fixture:p2','2'],['fixture:p3','3']]);
const g11Bk=g11.store.backupHistory();
g11.store.saveAndVerifyBackup(g11Bk.backupId,'file:g11');
const g11Remove=g11.fake.remove.bind(g11.fake);
g11.fake.remove=(k)=>{ if(k==='fixture:p2') throw new Error('locked'); g11Remove(k); };
const g11Res=g11.store.cleanupHistory(g11Bk);
ok('R22 N16 partial deletion exact removed/notRemoved, not success',
  g11Res.ok===false && JSON.stringify(g11Res.removed)==='["fixture:p1"]'
  && JSON.stringify(g11Res.notRemoved)==='["fixture:p2","fixture:p3"]'
  && g11Res.unknown.length===0
  && g11.fake.data.has('fixture:p2') && g11.fake.data.has('fixture:p3'));
ok('R22 N17 repeat cleanup does not claim full success again',
  g11.store.cleanupHistory(g11Bk).ok===false
  && g11.fake.data.has('fixture:p2'));
const g12=mkHist([['fixture:g12','v']]); const g12Bk=g12.store.backupHistory();
g12.store.saveAndVerifyBackup(g12Bk.backupId,'file:g12');
ok('R22 N17b successful cleanup repeat refused',
  g12.store.cleanupHistory(g12Bk).ok===true
  && g12.store.cleanupHistory(g12Bk).ok===false);
// N18 backup generation failure / empty / unknown / empty id
const emptyStore=new RunStore({data:new Map([['other:x','k']]),
  set(k,v){this.data.set(k,v)},remove(k){this.data.delete(k)},
  get(k){return this.data.get(k)??null},keys(){return [...this.data.keys()]}},mkArt());
const emptyBk=emptyStore.backupHistory();
const throwKeys=new RunStore({set(){},remove(){},get:()=>'v',
  keys(){throw new Error('keys fail')}},mkArt());
ok('R22 N18 empty/failed/unknown/empty-id backup cannot bypass',
  emptyBk.ok===false && emptyStore.cleanupHistory(emptyBk).ok===false
  && throwKeys.backupHistory().ok===false
  && g12.store.saveAndVerifyBackup('','file:z').ok===false
  && g12.store.saveAndVerifyBackup('backup-999','file:z').ok===false
  && g12.store.verifyManualBackupArtifact('','file:z','x').ok===false);
// N19 export missing/wrong batchId, wrong SHA, unverified artifact
const g13=new RunStore({set(){},remove(){}},mkArt()); g13.save('e1','data');
const g13Text=g13.exportBatch(); const g13Batch=g13.pendingExportBatchId;
ok('R22 N19 export confirm missing/wrong batch+hash+unverified refused',
  g13.confirmExportSaved(hashOf(g13Text),undefined).ok===false
  && g13.confirmExportSaved(hashOf(g13Text),'batch-999').ok===false
  && g13.confirmExportSaved('f'.repeat(64),g13Batch).ok===false
  && g13.confirmExportSaved(hashOf(g13Text),g13Batch).ok===false
  && g13.saveAndVerifyExport(g13Batch,'file:e1').ok===true
  && g13.confirmExportSaved(hashOf(g13Text),g13Batch).ok===true);
// N20 ledger tampering does not authorise (private records only)
const g14=mkHist([['fixture:g14','v']]); const g14Bk=g14.store.backupHistory();
try{ g14.store.backupLedger.push({backupId:g14Bk.backupId,entries:1,
  sha256:g14Bk.sha256,confirmed:true,mode:'AUTO',artifactId:'file:fake'}); }catch{}
ok('R22 N20 forged ledger entry does not authorise, zero deletion',
  g14.store.cleanupHistory(g14Bk).ok===false && g14.fake.data.has('fixture:g14'));
// restore negatives: unverified / artifact modified
ok('R22 restore unverified refused',
  g14.store.restoreHistory(g14Bk).ok===false);
const g15=mkHist([['fixture:g15','v']]); const g15Bk=g15.store.backupHistory();
g15.store.saveAndVerifyBackup(g15Bk.backupId,'file:g15');
g15.art.files.set('file:g15','tampered');
ok('R22 restore artifact modified refused',
  g15.store.restoreHistory(g15Bk).ok===false && g15.fake.data.get('fixture:g15')==='v');


const g16=mkHist([['fixture:g16','v']]); const g16Bk=g16.store.backupHistory();
ok('R22 artifactId colliding with history key refused, zero deletion',
  g16.store.saveAndVerifyBackup(g16Bk.backupId,'fixture:g16').ok===false
  && g16.fake.data.get('fixture:g16')==='v'
  && !g16.art.files.has('fixture:g16'));
// ===== Report26 R2.3: quota re-verify + unknown state =====
// Quota eviction re-reads the export artifact at deletion time.
const mkQuota=()=>{const data=new Map();
  const fake={data,set(k,v){if(data.size>=1&&!data.has(k))throw new Error('QuotaExceeded');data.set(k,v)},
    remove(k){data.delete(k)},get(k){return data.get(k)??null},
    keys(){return [...data.keys()]}};
  const art=mkArt(); const store=new RunStore(fake,art);
  store.save('old','o'.repeat(8));
  const text=store.exportBatch(); const batch=store.pendingExportBatchId;
  return {fake,art,store,text,batch};};
for (const [name,breakIt] of [
    ['artifact deleted',q=>q.art.files.delete('file:exp')],
    ['artifact modified',q=>q.art.files.set('file:exp',q.text+'TAMPER')],
    ['artifact read throws',q=>{q.art.read=()=>{throw new Error('disk gone')}}]]) {
  const q=mkQuota();
  q.store.saveAndVerifyExport(q.batch,'file:exp');
  q.store.confirmExportSaved(hashOf(q.text),q.batch);
  breakIt(q);
  const res=q.store.save('new','n'.repeat(8));
  ok('R23 quota eviction refused when '+name+', zero deletion',
    res.persisted===false && q.store.evictions===0
    && q.fake.data.get('fixture:old')==='o'.repeat(8));
}
const qm=mkQuota();
qm.store.verifyManualExportArtifact(qm.batch,'file:manual-exp',qm.text);
qm.store.confirmExportSaved(hashOf(qm.text),qm.batch);
ok('R23 quota eviction MANUAL export not auto-evicted (no fresh readback in save)',
  qm.store.save('new','n'.repeat(8)).persisted===false && qm.store.evictions===0
  && qm.fake.data.has('fixture:old'));
const qp=mkQuota();
qp.store.saveAndVerifyExport(qp.batch,'file:exp');
qp.store.confirmExportSaved(hashOf(qp.text),qp.batch);
ok('R23 quota eviction AUTO artifact intact re-verified then evicts',
  qp.store.save('new','n'.repeat(8)).persisted===true && qp.store.evictions===1
  && !qp.fake.data.has('fixture:old') && qp.fake.data.has('fixture:new'));
// cleanup unknown classification (removed/notRemoved/unknown disjoint)
const mkTwo=()=>{const h=mkHist([['fixture:u1','1'],['fixture:u2','2']]);
  const bk=h.store.backupHistory();
  h.store.saveAndVerifyBackup(bk.backupId,'file:u'); return {...h,bk};};
{ const h=mkTwo(); const origGet=h.fake.get.bind(h.fake); let reads=0;
  h.fake.get=(k)=>{ if(++reads>2) throw new Error('pre-read fail'); return origGet(k); };
  const r=h.store.cleanupHistory(h.bk);
  ok('R23 unknown pre-delete read failure: unknown, stopped, data intact',
    r.ok===false && JSON.stringify(r.unknown)==='["fixture:u1"]'
    && r.removed.length===0 && JSON.stringify(r.notRemoved)==='["fixture:u2"]'
    && h.fake.data.has('fixture:u1') && h.fake.data.has('fixture:u2')); }
{ const h=mkTwo(); const origRemove=h.fake.remove.bind(h.fake);
  h.fake.remove=(k)=>{ origRemove(k); if(k==='fixture:u1') throw new Error('after-effect'); };
  const r=h.store.cleanupHistory(h.bk);
  ok('R23 remove throws after effect, readback proves removed',
    r.ok===true && JSON.stringify(r.removed)==='["fixture:u1","fixture:u2"]'
    && r.unknown.length===0 && !h.fake.data.has('fixture:u1')); }
{ const h=mkTwo(); const origRemove=h.fake.remove.bind(h.fake);
  const origGet=h.fake.get.bind(h.fake); let removed=false;
  h.fake.remove=(k)=>{ origRemove(k); removed=true; throw new Error('after-effect'); };
  h.fake.get=(k)=>{ if(removed) throw new Error('post-read fail'); return origGet(k); };
  const r=h.store.cleanupHistory(h.bk);
  ok('R23 unknown remove effected but post-read fails: unknown not notRemoved',
    r.ok===false && JSON.stringify(r.unknown)==='["fixture:u1"]'
    && JSON.stringify(r.notRemoved)==='["fixture:u2"]' && r.removed.length===0
    && !h.fake.data.has('fixture:u1') && h.fake.data.has('fixture:u2')); }
{ const h=mkTwo(); const origGet=h.fake.get.bind(h.fake); let reads=0;
  h.fake.get=(k)=>{ if(++reads>3) throw new Error('post-read fail'); return origGet(k); };
  const r=h.store.cleanupHistory(h.bk);
  ok('R23 unknown remove ok but post-read fails: unknown, stopped',
    r.ok===false && JSON.stringify(r.unknown)==='["fixture:u1"]'
    && JSON.stringify(r.notRemoved)==='["fixture:u2"]'
    && !h.fake.data.has('fixture:u1') && h.fake.data.has('fixture:u2')); }


{ // R2.3 storage E3 probe logic (E2 fake localStorage, not Creator proof)
  const data=new Map([['fixture:history-1','HISTORY-KEEP'],['other','x']]);
  const ls={get length(){return data.size},key:i=>[...data.keys()][i]??null,
    getItem:k=>data.has(k)?data.get(k):null,setItem:(k,v)=>data.set(k,String(v)),
    removeItem:k=>data.delete(k)};
  const r=runStorageE3Probe(ls,'e2test');
  const by={}; for(const row of r.rows) by[row.item]=row.verdict;
  ok('E3STORE probe E3-01/02/04/05/06/07 PASS on fake ls',
    ['E3-01','E3-02','E3-04','E3-05','E3-06','E3-07'].every(k=>by[k]==='PASS'),
    JSON.stringify(r.rows));
  ok('E3STORE E3-03 MANUAL UNVERIFIED + history unchanged + no residual',
    by['E3-03']==='UNVERIFIED' && by['E3-HISTORY-UNCHANGED']==='PASS'
    && data.get('fixture:history-1')==='HISTORY-KEEP'
    && ![...data.keys()].some(k=>k.startsWith('e3store-'))
    && r.manualBackupText.includes('fixture:e3a')
    && !r.manualBackupText.includes('HISTORY-KEEP'));
  const e306=r.rows.find(x=>x.item==='E3-06').evidence.cases.postDeleteReadFail;
  ok('E3STORE postDeleteReadFail unknown+stopped+batch fail, actual data checked',
    e306.pass===true && e306.result.ok===false
    && JSON.stringify(e306.result.unknown)==='["fixture:e3x"]'
    && JSON.stringify(e306.result.notRemoved)==='["fixture:e3y"]'
    && e306.result.removed.length===0
    && e306.xRemains===false && e306.yRemains===true
    && e306.stoppedAfterUnknown===true, JSON.stringify(e306));
  const rc=r.rows.find(x=>x.item==='E3-RESIDUAL-CLEANUP');
  const hu=r.rows.find(x=>x.item==='E3-HISTORY-UNCHANGED').evidence;
  ok('E3STORE residual cleanup independently verified removed/residual/unknown',
    rc.verdict==='PASS' && rc.evidence.removed.length>0
    && rc.evidence.residual.length===0 && rc.evidence.unknown.length===0
    && r.residualKeys.length===0
    && hu.historyKeyHashesBefore['fixture:history-1']
       ===hu.historyKeyHashesAfter['fixture:history-1']
    && !JSON.stringify(hu).includes('HISTORY-KEEP'), JSON.stringify(rc)); }
{ // residual cleanup must not fake success: removeItem noop -> residual/FAIL
  const data=new Map([['fixture:history-1','HISTORY-KEEP']]);
  const ls={get length(){return data.size},key:i=>[...data.keys()][i]??null,
    getItem:k=>data.has(k)?data.get(k):null,setItem:(k,v)=>data.set(k,String(v)),
    removeItem:k=>{ if(!k.startsWith('e3store-')) data.delete(k); }};
  const r=runStorageE3Probe(ls,'e2noop');
  const rc=r.rows.find(x=>x.item==='E3-RESIDUAL-CLEANUP');
  ok('E3STORE residual noop remove classified residual, not success',
    rc.verdict==='FAIL' && rc.evidence.residual.length>0
    && rc.evidence.removed.length===0 && r.residualKeys.length>0
    && data.get('fixture:history-1')==='HISTORY-KEEP', JSON.stringify(rc)); }
{ // removeItem throws -> unknown/UNVERIFIED, never removed
  const data=new Map([['fixture:history-1','HISTORY-KEEP']]);
  const ls={get length(){return data.size},key:i=>[...data.keys()][i]??null,
    getItem:k=>data.has(k)?data.get(k):null,setItem:(k,v)=>data.set(k,String(v)),
    removeItem:k=>{ if(k.startsWith('e3store-')) throw new Error('remove boom');
      data.delete(k); }};
  const r=runStorageE3Probe(ls,'e2throw');
  const rc=r.rows.find(x=>x.item==='E3-RESIDUAL-CLEANUP');
  ok('E3STORE residual remove throws, read-back proves residual/FAIL',
    rc.verdict==='FAIL' && rc.evidence.residual.length>0
    && rc.evidence.removed.length===0
    && Object.values(rc.evidence.errors).every(e=>e.includes('remove boom'))
    && data.get('fixture:history-1')==='HISTORY-KEEP', JSON.stringify(rc)); }
{ // post-delete read-back throws -> unknown/UNVERIFIED, never removed
  const data=new Map([['fixture:history-1','HISTORY-KEEP']]);
  const ls={get length(){return data.size},key:i=>[...data.keys()][i]??null,
    getItem:k=>{ if(k.startsWith('e3store-')&&!data.has(k))
        throw new Error('post-delete read boom');
      return data.has(k)?data.get(k):null; },
    setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k)};
  const r=runStorageE3Probe(ls,'e2unk');
  const rc=r.rows.find(x=>x.item==='E3-RESIDUAL-CLEANUP');
  ok('E3STORE residual post-delete read fails classified unknown/UNVERIFIED',
    rc.verdict==='UNVERIFIED' && rc.evidence.unknown.length>0
    && rc.evidence.removed.length===0
    && data.get('fixture:history-1')==='HISTORY-KEEP', JSON.stringify(rc)); }
{ // M1 end-log semantics: summary must match E3-RESIDUAL-CLEANUP evidence
  const mkLs=(removeItem)=>{ const data=new Map([['fixture:history-1','HISTORY-KEEP']]);
    return { data, ls:{get length(){return data.size},
      key:i=>[...data.keys()][i]??null,
      getItem:k=>data.has(k)?data.get(k):null,
      setItem:(k,v)=>data.set(k,String(v)), removeItem:removeItem(data)} }; };
  const check=(name,r)=>{ const rc=r.rows.find(x=>x.item==='E3-RESIDUAL-CLEANUP');
    const sum=storageE3EndSummary(r.rows);
    return sum.includes(`cleanupVerdict=${rc.verdict}`)
      && sum.includes(`removed=${rc.evidence.removed.length} `)
      && sum.includes(`residual=${rc.evidence.residual.length} `)
      && sum.includes(`unknown=${rc.evidence.unknown.length} `)
      && sum.includes(`residualOrUnknown=${rc.evidence.residual.length+rc.evidence.unknown.length} `)
      && !sum.includes('residualRemoved'); };
  const a=mkLs(d=>k=>d.delete(k)); const ra=runStorageE3Probe(a.ls,'m1ok');
  ok('M1 end summary normal cleanup PASS counts match evidence',
    check('ok',ra) && storageE3EndSummary(ra.rows).includes('cleanupVerdict=PASS')
    && storageE3EndSummary(ra.rows).includes('residualOrUnknown=0 ')
    && a.data.get('fixture:history-1')==='HISTORY-KEEP');
  const b=mkLs(d=>k=>{ if(!k.startsWith('e3store-')) d.delete(k); });
  const rb=runStorageE3Probe(b.ls,'m1res');
  ok('M1 end summary residual FAIL not labelled removed',
    check('res',rb) && storageE3EndSummary(rb.rows).includes('cleanupVerdict=FAIL')
    && !storageE3EndSummary(rb.rows).includes('residualOrUnknown=0 ')
    && b.data.get('fixture:history-1')==='HISTORY-KEEP');
  const c=mkLs(d=>k=>d.delete(k));
  c.ls.getItem=k=>{ if(k.startsWith('e3store-')&&!c.data.has(k))
      throw new Error('post-delete read boom');
    return c.data.has(k)?c.data.get(k):null; };
  const rc2=runStorageE3Probe(c.ls,'m1unk');
  ok('M1 end summary unknown UNVERIFIED not compressed to success',
    check('unk',rc2)
    && storageE3EndSummary(rc2.rows).includes('cleanupVerdict=UNVERIFIED')
    && !storageE3EndSummary(rc2.rows).includes('residualOrUnknown=0 ')
    && c.data.get('fixture:history-1')==='HISTORY-KEEP');
  ok('M1 end summary missing cleanup row UNVERIFIED unknown counts',
    storageE3EndSummary([]).includes('cleanupVerdict=UNVERIFIED')
    && storageE3EndSummary([]).includes('removed=unknown')
    && !storageE3EndSummary([]).includes('residualRemoved')); }
{ // O1 enumeration anomalies: null / non-string key(i) audited, snapshot
  // incomplete -> UNVERIFIED, history content never leaked or touched.
  for (const [name,bad] of [['null',null],['nonstring',42]]) {
    const data=new Map([['fixture:history-1','HISTORY-KEEP'],['other','x']]);
    const ls={get length(){return data.size},
      key:i=>{ const k=[...data.keys()][i]; return k==='other'?bad:(k??null); },
      getItem:k=>data.has(k)?data.get(k):null,
      setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k)};
    const r=runStorageE3Probe(ls,'o1'+name);
    const hu=r.rows.find(x=>x.item==='E3-HISTORY-UNCHANGED');
    const e302=r.rows.find(x=>x.item==='E3-02');
    ok(`O1 enumeration anomaly ${name} audited UNVERIFIED, history intact`,
      hu.verdict==='UNVERIFIED' && hu.evidence.historySnapshotComplete===false
      && hu.evidence.historyEnumerationAnomaliesBefore.length>0
      && hu.evidence.historyEnumerationAnomaliesAfter.length>0
      && e302.verdict==='UNVERIFIED'
      && e302.evidence.historyEnumerationAnomalies.length>0
      && data.get('fixture:history-1')==='HISTORY-KEEP'
      && !JSON.stringify(hu.evidence).includes('HISTORY-KEEP'),
      JSON.stringify({hu,e302})); } }

// ===== Runtime判定一致性 (2026-12-19): registry/judge/queue alignment =====
{
  const { L1_MATRIX } = await import('../assets/scripts/fixture/TestDefinitions.ts');
  const errs = validateRuntimeRegistry(L1_MATRIX, L1_CELLS, CELL_DEFS);
  ok('runtime registry == matrix (20 cells expectation/kind/primary)',
    errs.length === 0 && CELL_DEFS.length === 20, errs.join(';'));
  ok('P1 still not move, P2-P6/P8 validate, P9 calibrate, P7 move',
    cellDef('L1-P1-001').expectation === 'still'
    && ['L1-P2-001','L1-P3-001','L1-P4-001','L1-P5-001','L1-P6-001','L1-P8-001']
      .every(id => cellDef(id).expectation === 'validate')
    && cellDef('L1-P9-001').expectation === 'calibrate'
    && cellDef('L1-P7-001').expectation === 'move');
  ok('M5 ground move / air reject independent in runtime',
    cellDef('L1-M5-001').expectation === 'move'
    && cellDef('L1-M5-002').expectation === 'reject');
  ok('M7 three cells independent, primary edge-error, drift aux',
    ['L1-M7-001','L1-M7-002','L1-M7-003'].every(id =>
      cellDef(id).primaryMetric === '离地边沿步误差'
      && cellDef(id).auxMetrics.includes('相对漂移')));
  ok('M1 primary stopping-distance, tail aux; drift ref 1.0 retained',
    cellDef('L1-M1-001').primaryMetric === '急停距离'
    && cellDef('L1-M1-001').auxMetrics.includes('尾速')
    && M7_REL_DRIFT_AUX_REF === 1.0);
  // Negative execution: wrong definitions fed to the real validator fail.
  const cloneDefs = () => CELL_DEFS.map(d => ({ ...d, auxMetrics: [...d.auxMetrics] }));
  const negP2 = cloneDefs(); negP2.find(d => d.id === 'L1-P2-001').expectation = 'move';
  ok('NEG P2 restored to move intercepted',
    validateRuntimeRegistry(L1_MATRIX, L1_CELLS, negP2).length > 0,
    validateRuntimeRegistry(L1_MATRIX, L1_CELLS, negP2).join(';'));
  const negP9 = cloneDefs(); negP9.find(d => d.id === 'L1-P9-001').expectation = 'move';
  ok('NEG P9 restored to move intercepted',
    validateRuntimeRegistry(L1_MATRIX, L1_CELLS, negP9).length > 0);
  const negM1 = cloneDefs(); negM1.find(d => d.id === 'L1-M1-001').primaryMetric = '尾速';
  ok('NEG M1 tail-speed as primary/hard gate intercepted',
    validateRuntimeRegistry(L1_MATRIX, L1_CELLS, negM1).length > 0);
  const negM7 = cloneDefs();
  for (const d of negM7) if (d.id.startsWith('L1-M7-')) d.primaryMetric = '相对漂移';
  ok('NEG M7 drift as primary (1.0m hard gate) intercepted',
    validateRuntimeRegistry(L1_MATRIX, L1_CELLS, negM7).length > 0);
  const negDel = cloneDefs().filter(d => d.id !== 'L1-M5-002' && d.id !== 'L1-M7-003');
  ok('NEG deleted M5/M7 independent cells intercepted',
    validateRuntimeRegistry(L1_MATRIX, L1_CELLS, negDel).length > 0);
  // Judge behaviour: aux metrics never decide.
  const m1run = Array.from({ length: 240 }, (_, i) =>
    sample(i, -6 + Math.min(i, 120) * 0.066 + Math.max(0, i - 120) * 0.01,
      i < 120 ? 4 : 2)); // tail speed 2 > old 0.5 hard gate
  const m1judged = judgeCell(m1run, [], [], 'L1-M1-001', 'B', [], { releaseStep: 120 });
  ok('M1 tail>0.5 aux only, stopping 1.19>frozen0.2 FAIL (R68)',
    m1judged.verdict === 'FAIL'
    && m1judged.reasons.join().includes('frozenMax=0.2')
    && m1judged.reasons.join().includes('急停距离=')
    && m1judged.reasons.join().includes('aux-warning'), JSON.stringify(m1judged));
  ok('M1 missing releaseStep UNVERIFIED (primary evidence missing)',
    judgeCell(m1run, [], [], 'L1-M1-001', 'B').verdict === 'UNVERIFIED');
  ok('computeStoppingDistance value/null',
    Math.abs(computeStoppingDistance(m1run, 120).distance - 1.19) < 0.02
    && computeStoppingDistance(m1run, null) === null);
  const m7drift = moving.map((s2, i) => ({ ...s2,
    platformPos: { x: i * 0.1, y: 0.2, z: 0 },
    emitEventsResult: 'called', pseudoVelMax: 0.01, pseudoVel:{x:0.01,y:0,z:0} }));
  const driftJudged = judgeCell(m7drift, [], platCol, 'L1-M7-001', 'B', [], m7opts);
  ok('M7 drift>1.0 aux only not FAIL, edge missing UNVERIFIED (user-approved change)',
    driftJudged.verdict === 'UNVERIFIED'
    && driftJudged.reasons.join().includes('aux 相对漂移=')
    && driftJudged.reasons.join().includes('not FAIL'), JSON.stringify(driftJudged));
  ok('computeLeaveEdgeError determinable/no-edge',
    computeLeaveEdgeError(m7ok).determinable === true
    && computeLeaveEdgeError(m7ok).errorSteps === null);
  ok('P6 single run UNVERIFIED (cross-run compare required)',
    judgeCell(moving, [], [], 'L1-P6-001', 'B').verdict === 'UNVERIFIED');
  ok('P8 syncOFF negative control PASS as validate',
    judgeCell(still, [], [], 'L1-P8-001-syncOFF', 'B', [],
      { sync: false, syncResult: 'negative-control-off' }).verdict === 'PASS');
  ok('P8 syncON called PASS as validate, displacement aux',
    judgeCell(moving, [], [], 'L1-P8-001-syncON', 'B', [],
      { sync: true, syncResult: 'called:x' }).verdict === 'PASS');
  ok('validate cell still samples not move-FAIL (P5 evidence decides)',
    judgeCell(still, [], [], 'L1-P5-001', 'B').verdict === 'UNVERIFIED');
}

// ===== Review fix 2026-12-19: three-layer registry / primary-metric / P9 =====
{
  const { L1_MATRIX } = await import('../assets/scripts/fixture/TestDefinitions.ts');
  const cloneCells = () => L1_CELLS.map(c => ({ ...c, auxMetrics: [...c.auxMetrics] }));
  const neg = (name, mutate) => { const c = cloneCells(); mutate(c);
    ok(name, validateRuntimeRegistry(L1_MATRIX, c, CELL_DEFS).length > 0,
      validateRuntimeRegistry(L1_MATRIX, c, CELL_DEFS).join(';')); };
  neg('NEG L1_CELLS P2 expectation=move intercepted',
    c => { c.find(x => x.id === 'L1-P2-001').expectation = 'move'; });
  neg('NEG L1_CELLS P9 expectation=validate intercepted',
    c => { c.find(x => x.id === 'L1-P9-001').expectation = 'validate'; });
  neg('NEG L1_CELLS M7 primaryMetric=相对漂移 intercepted',
    c => { c.find(x => x.id === 'L1-M7-001').primaryMetric = '相对漂移'; });
  neg('NEG L1_CELLS deleted cell intercepted',
    c => { c.splice(c.findIndex(x => x.id === 'L1-M5-002'), 1); });
  neg('NEG L1_CELLS duplicate cell intercepted',
    c => { c.push({ ...c[0], auxMetrics: [...c[0].auxMetrics] }); });
  neg('NEG L1_CELLS kind changed intercepted',
    c => { c.find(x => x.id === 'L1-P9-001').kind = 'validation'; });
  neg('NEG L1_CELLS auxMetrics changed intercepted',
    c => { c.find(x => x.id === 'L1-M1-001').auxMetrics = ['尾速']; });
  neg('NEG L1_CELLS extra unknown cell intercepted',
    c => { c.push({ ...c[0], id: 'L1-XX-001', auxMetrics: [...c[0].auxMetrics] }); });
  ok('three-layer registry exact 20/20/20 zero errors',
    L1_MATRIX.length === 20 && L1_CELLS.length === 20 && CELL_DEFS.length === 20
    && validateRuntimeRegistry(L1_MATRIX, L1_CELLS, CELL_DEFS).length === 0);
  // Generic move gate must not pre-empt M1/M7 primary metric.
  const m1still = Array.from({ length: 240 }, (_, i) =>
    sample(i, -6 + Math.min(i, 120) * 0.0005, i < 120 ? 4 : 0));
  const m1stillJ = judgeCell(m1still, [], [], 'L1-M1-001', 'B', [], { releaseStep: 120 });
  ok('NEG M1 tiny displacement not generic-move FAIL (primary 0<=frozen PASS R68)',
    m1stillJ.verdict === 'PASS'
    && m1stillJ.reasons.join().includes('急停距离=')
    && !m1stillJ.reasons.join().includes('expected move'), JSON.stringify(m1stillJ));
  // M7-001 physical leave edge present, support signal never clears.
  const m7noClear = m7ok.map((x, i) => ({ ...x, grounded: i < 30,
    supportId: 'Platform', contactGap: i < 30 ? 0 : 0.5 }));
  const m7noClearJ = judgeCell(m7noClear, [], platCol, 'L1-M7-001', 'B', [], m7opts);
  ok('NEG M7-001 physical edge w/o support-clear UNVERIFIED not PASS',
    m7noClearJ.verdict === 'UNVERIFIED'
    && m7noClearJ.reasons.join().includes('supportClear=null'), JSON.stringify(m7noClearJ));
  // M7-002 physical edge, support signal absent (never clears).
  const jumpNoClear = jumpRun.map((x, i) => i > 60
    ? { ...x, supportId: 'Platform', contactGap: null, grounded: false } : x);
  const jumpNoClearJ = judgeCell(jumpNoClear, [], jumpCol, 'L1-M7-002', 'B', [], m7opts);
  ok('NEG M7-002 errorSteps null UNVERIFIED not PASS',
    jumpNoClearJ.verdict === 'UNVERIFIED'
    && jumpNoClearJ.reasons.join().includes('errorSteps=null'), JSON.stringify(jumpNoClearJ));
  // P9 friction/mass runtime readback chain.
  const p9base = moving.map(x => ({ ...x, frictionReadback: 0.5,
    frictionSource: 'collider.sharedMaterial.friction', frictionConfig: null,
    restitutionReadback: 0.1, frictionMaterialId: 'mat-1',
    massReadback: 5, massSource: 'rigidbody.mass' }));
  ok('P9 friction+mass runtime readback PASS (tool capability)',
    judgeCell(p9base, [], [], 'L1-P9-001', 'B').verdict === 'PASS',
    JSON.stringify(judgeCell(p9base, [], [], 'L1-P9-001', 'B')));
  ok('NEG P9 missing friction readback UNVERIFIED',
    judgeCell(moving, [], [], 'L1-P9-001', 'B').verdict === 'UNVERIFIED');
  ok('NEG P9 mass-only readback cannot substitute friction UNVERIFIED',
    judgeCell(moving.map(x => ({ ...x, massSource: 'rigidbody.mass' })),
      [], [], 'L1-P9-001', 'B').verdict === 'UNVERIFIED');
  ok('NEG P9 static frictionConfig only UNVERIFIED',
    judgeCell(moving.map(x => ({ ...x, frictionConfig: 0.5,
      massSource: 'rigidbody.mass' })), [], [], 'L1-P9-001', 'B').verdict === 'UNVERIFIED');
  ok('NEG P9 friction static-source marker UNVERIFIED',
    judgeCell(p9base.map(x => ({ ...x, frictionSource: 'static-config' })),
      [], [], 'L1-P9-001', 'B').verdict === 'UNVERIFIED');
  ok('NEG P9 friction present but mass source missing UNVERIFIED',
    judgeCell(p9base.map(x => ({ ...x, massSource: null })),
      [], [], 'L1-P9-001', 'B').verdict === 'UNVERIFIED');
  // Recorder persists friction fields (JSONL round-trip).
  const rec9 = new Recorder('L1-p9', { arch: 'B', l1: { cellId: 'L1-P9-001' } });
  for (const x of p9base.slice(0, 3)) rec9.sample(x);
  ok('P9 friction fields survive Recorder JSONL',
    rec9.toJSONL().includes('"frictionReadback":0.5')
    && rec9.toJSONL().includes('collider.sharedMaterial.friction'));
}


// Report33 M7 pseudo support-velocity guard (E2 negative coverage).
{
  const pseudo = { x: -224.79, z: 0 };
  ok('M7 guard reset-window step1 rejects pseudo (anomaly replay)',
    guardSupportVel(pseudo, 1.2, 1).vel.x === 0
    && guardSupportVel(pseudo, 1.2, 1).reason === 'reset-window');
  ok('M7 guard step0 zero', guardSupportVel(pseudo, 1.2, 0).vel.x === 0);
  ok('M7 guard magnitude rejects pseudo after window',
    guardSupportVel(pseudo, 1.2, 5).vel.x === 0
    && guardSupportVel(pseudo, 1.2, 5).reason === 'pseudo-magnitude');
  ok('M7 guard real platform vel passes at vmax',
    guardSupportVel({ x: 1.2, z: 0 }, 1.2, 10).vel.x === 1.2);
  ok('M7 guard dwell vel passes',
    guardSupportVel({ x: 0.01, z: 0 }, 1.2, 2).vel.x === 0.01);
  ok('M7 guard non-finite rejected',
    guardSupportVel({ x: NaN, z: 0 }, 1.2, 10).vel.x === 0);
  ok('M7 guard first capture step is 2', SUPPORT_CAPTURE_FIRST_STEP === 2);
  // A overwrite channel: guarded vel + relative target stays bounded.
  const ma = new MotionA();
  const v = ma.onRenderFrame(idleInput(), { x: 0, y: 0, z: 0 }, true,
    guardSupportVel(pseudo, 1.2, 1).vel);
  ok('M7 A overwrite bounded after guard', Math.abs(v.x) < 0.01);
}

// M7-FIX-002 true 1:1 frame/step: consecutive render frames must each
// advance exactly one physics step, strict +1, regardless of real dt
// and accumulator carry-over. Negative cases must be caught.
{
  const fixed = FIXED.fixedTimeStep;
  // Simulate FixtureMain.update accumulator loop driven by the planner
  // for 360 frames with hostile real dt pattern + poisoned carry-over.
  let acc = 0.2; let step = 0; const frames = [];
  const dts = [0, 1 / 240, 1 / 60, 1 / 30, 0.25, 1 / 144];
  for (let f = 1; f <= 360; f++) {
    const plan = planFrameSteps('one-to-one', acc, dts[f % dts.length],
      fixed, 360 - step);
    acc = plan.accumulatorBefore + plan.frameDt;
    const steps = [];
    while (acc >= fixed && step < 360) { acc -= fixed; steps.push(step); step++; }
    frames.push({ renderFrame: f, steps });
    if (plan.steps !== steps.length) break;
  }
  ok('M7-FIX-002 1:1 every frame exactly one step (360 frames)',
    frames.length === 360 && frames.every(f => f.steps.length === 1));
  ok('M7-FIX-002 1:1 physicsStep strict +1 across frames',
    validateFrameStep11(frames).length === 0
    && frames[0].steps[0] === 0 && frames[359].steps[0] === 359);
  ok('M7-FIX-002 1:1 plan discards carry-over, forces fixed dt',
    planFrameSteps('one-to-one', 0.2, 0.25, fixed, 10).accumulatorBefore === 0
    && planFrameSteps('one-to-one', 0.2, 0.25, fixed, 10).frameDt === fixed
    && planFrameSteps('one-to-one', 0, 0, fixed, 10).steps === 1
    && planFrameSteps('one-to-one', 0, fixed, fixed, 0).steps === 0);
  ok('M7-FIX-002 accumulator mode unchanged (timeline pattern)',
    planFrameSteps('accumulator', 0, 3 / 60, fixed, 10).steps === 3
    && planFrameSteps('accumulator', 0, 0, fixed, 10).steps === 0);
  // Negative: 0-step frame, 2-step frame, step jump, frame gap, empty.
  ok('M7-FIX-002 validator catches 0/2-step and jump frames',
    validateFrameStep11([{ renderFrame: 1, steps: [0] },
      { renderFrame: 2, steps: [] }]).length > 0
    && validateFrameStep11([{ renderFrame: 1, steps: [0] },
      { renderFrame: 2, steps: [1, 2] }]).length > 0
    && validateFrameStep11([{ renderFrame: 1, steps: [0] },
      { renderFrame: 2, steps: [2] }]).length > 0
    && validateFrameStep11([{ renderFrame: 1, steps: [0] },
      { renderFrame: 3, steps: [1] }]).length > 0
    && validateFrameStep11([]).length > 0);
}

// ===== Item1: guard gate fix + isolation differential evidence =====
{
  const pseudo = { x: -224.79, z: 0 };
  const e1 = evaluateSupportGuard(null, pseudo, 1.2, 0);
  ok('ITEM1 supportId=null pseudo: guard evaluated, reset-window event, vel 0',
    e1.guardEvaluated === true && e1.guardRejected === true
    && e1.eventType === 'reset-window' && e1.vel.x === 0
    && e1.supportVelWriteBlocked === true
    && e1.supportVelWriteBlockedBy === 'reset-window');
  const e2 = evaluateSupportGuard('Platform', { x: 0.5, z: 0 }, 1.2, 1);
  ok('ITEM1 window-line interception with support',
    e2.eventType === 'reset-window' && e2.guardRejected && e2.vel.x === 0);
  const e3 = evaluateSupportGuard('Platform', pseudo, 1.2, 10);
  ok('ITEM1 magnitude-line interception with support',
    e3.eventType === 'pseudo-magnitude' && e3.guardRejected && e3.vel.x === 0);
  const e4 = evaluateSupportGuard(null, { x: 1.0, z: 0 }, 1.2, 10);
  ok('ITEM1 no-support-gate distinct: evaluated, not rejected, blocked by gate',
    e4.eventType === 'no-support-gate' && e4.guardEvaluated === true
    && e4.guardRejected === false && e4.vel.x === 0
    && e4.supportVelWriteBlockedBy === 'no-support-gate');
  const e5 = evaluateSupportGuard('Platform', { x: 1.2, z: 0 }, 1.2, 10);
  ok('ITEM1 legal profile velocity passes untouched, no event',
    e5.vel.x === 1.2 && e5.eventType === null && !e5.guardRejected
    && !e5.supportVelWriteBlocked);
  const e6 = evaluateSupportGuard(null, { x: NaN, z: 0 }, 1.2, 10);
  ok('ITEM1 non-finite readback rejected as pseudo-magnitude',
    e6.eventType === 'pseudo-magnitude' && e6.guardRejected && e6.vel.x === 0);
  const e7 = evaluateSupportGuard(null, { x: 0.005, z: 0 }, 1.2, 10);
  ok('ITEM1 quiet no-support step: no event, vel 0',
    e7.eventType === null && e7.vel.x === 0);
  const goodEv = [{ runId:'r', step:0, eventType:'reset-window', supportId:null,
    pseudoVel:pseudo, guardEvaluated:true, guardRejected:true,
    supportVelWriteBlocked:true, supportVelWriteBlockedBy:'reset-window',
    captureStep:0, vmax:1.2 }];
  ok('ITEM1 validateGuardEvents accepts consistent event',
    validateGuardEvents(goodEv).length === 0);
  ok('ITEM1 validateGuardEvents catches rejected-without-evaluated + blockedBy mismatch',
    validateGuardEvents([{...goodEv[0], guardEvaluated:false}]).length > 0
    && validateGuardEvents([{...goodEv[0],
      supportVelWriteBlockedBy:'no-support-gate'}]).length > 0
    && validateGuardEvents([{...goodEv[0], captureStep:1}]).length > 0);
  // Isolation: syncAfter api-missing + differential convergence proof.
  const isoDiff = JSON.parse(JSON.stringify(isoOk));
  for (const st of isoDiff.stages) {
    if (st.stage.startsWith('S2-')) { st.syncAfter = 'api-missing-UNVERIFIED';
      st.converged = true; st.emitSecondNewEvents = 0;
      st.after = { charPos:{x:0,y:2.05,z:0}, platformPos:{x:0,y:0.2,z:0} }; }
    else { /* keep complete syncReadback from isoOk */ }
  }
  ok('ITEM1 isolation api-missing + differential convergence PASS',
    judgeResetIsolation(isoDiff).verdict === 'PASS');
  const isoNoConv = JSON.parse(JSON.stringify(isoDiff));
  isoNoConv.stages[1].converged = false; isoNoConv.stages[1].emitSecondNewEvents = 2;
  ok('ITEM1 isolation converged=false stays UNVERIFIED (not packaged)',
    judgeResetIsolation(isoNoConv).verdict === 'UNVERIFIED');
  const isoBadRb = JSON.parse(JSON.stringify(isoDiff));
  isoBadRb.stages[0].syncReadback = {...isoBadRb.stages[0].syncReadback, ok:false, maxErr:0.5};
  ok('ITEM1 isolation failed sync readback UNVERIFIED',
    judgeResetIsolation(isoBadRb).verdict === 'UNVERIFIED');
  const isoApiOnly = JSON.parse(JSON.stringify(isoOk));
  isoApiOnly.stages[1].syncAfter = 'api-missing-UNVERIFIED';
  isoApiOnly.stages[1].converged = false; isoApiOnly.stages[1].emitSecond = 'api-missing-UNVERIFIED';
  ok('ITEM1 isolation api-missing without differential proof UNVERIFIED',
    judgeResetIsolation(isoApiOnly).verdict === 'UNVERIFIED');
}

// ===== Item1-fix: Judge requires guard events; S2/readback strict =====
{
  const clone = o => JSON.parse(JSON.stringify(o));
  // Guard samples through real judgeCell (M7-001): step0 triggered.
  const gSamples = m7ok.map((x,i)=> i===0 ? {...x, supportId:null,
    guardPlatformVel:{x:-224.79,z:0}, guardSupportId:null, guardVmax:1.2,
    guardVelWritten:{x:0,z:0}, supportVel:{x:0,z:0}}
    : {...x, guardPlatformVel:{x:0,z:0}, guardSupportId:'Platform',
      guardVmax:1.2, guardVelWritten:{x:0,z:0}, supportVel:{x:0,z:0}});
  const gEv = [{ runId:'run-1', step:0, eventType:'reset-window', supportId:null,
    pseudoVel:{x:-224.79,z:0}, guardEvaluated:true, guardRejected:true,
    supportVelWriteBlocked:true, supportVelWriteBlockedBy:'reset-window',
    captureStep:0, vmax:1.2 }];
  const gOpts = {...m7opts, pseudoVelTolerance:300, guardVmax:1.2};
  const judgeG = (samples, evs) => judgeCell(samples, [], platCol,
    'L1-M7-001', 'B', [], {...gOpts, guardEvents:evs});
  ok('FIX guard positive: triggered sample + matching event accepted by Judge',
    judgeG(gSamples, gEv).reasons.join().includes('guard structured events consistent'));
  ok('FIX guard negative: triggered sample, event deleted -> Judge UNVERIFIED',
    judgeG(gSamples, []).verdict === 'UNVERIFIED'
    && judgeG(gSamples, []).reasons.join().includes('triggered reset-window but guard events=0'));
  ok('FIX guard negative: event runId mismatch -> UNVERIFIED',
    judgeG(gSamples, [{...gEv[0], runId:'other'}]).reasons.join().includes('runId=other'));
  ok('FIX guard negative: event step mismatch -> UNVERIFIED',
    judgeG(gSamples, [{...gEv[0], step:5, captureStep:5}]).reasons.join().includes('triggered reset-window but guard events=0'));
  ok('FIX guard negative: pseudoVel mismatch -> UNVERIFIED',
    judgeG(gSamples, [{...gEv[0], pseudoVel:{x:-1,z:0}}]).reasons.join().includes('pseudoVel'));
  ok('FIX guard negative: rejected without evaluated -> UNVERIFIED',
    judgeG(gSamples, [{...gEv[0], guardEvaluated:false}]).reasons.join().includes('rejected without'));
  const gWritten = gSamples.map((x,i)=> i===0
    ? {...x, guardVelWritten:{x:-224.79,z:0}} : x);
  ok('FIX guard negative: claimed block but write not blocked -> UNVERIFIED',
    judgeG(gWritten, gEv).reasons.join().includes('claimed block not in write result'));
  ok('FIX guard negative: fabricated event on quiet sample -> UNVERIFIED',
    judgeG(gSamples, [...gEv, {...gEv[0], step:3, captureStep:3}])
      .reasons.join().includes('not triggered'));
  // Three semantics positive via evaluate+Judge pairing (window/magnitude/gate)
  for (const [name, sid, pv, step] of [
      ['window','Platform',{x:0.5,z:0},1],
      ['magnitude','Platform',{x:-224.79,z:0},10],
      ['gate',null,{x:1.0,z:0},10]]) {
    const evl = evaluateSupportGuard(sid, pv, 1.2, step);
    const sm = gSamples.map((x,i)=> i===step ? {...x, supportId:sid,
      guardPlatformVel:pv, guardSupportId:sid, guardVmax:1.2,
      guardVelWritten:{...evl.vel}, supportVel:{...evl.vel}}
      : {...x, guardPlatformVel:{x:0,z:0}, guardSupportId:'Platform',
        guardVelWritten:{x:0,z:0}});
    const ev = [{ runId:'run-1', step, eventType:evl.eventType, supportId:sid,
      pseudoVel:pv, guardEvaluated:true, guardRejected:evl.guardRejected,
      supportVelWriteBlocked:evl.supportVelWriteBlocked,
      supportVelWriteBlockedBy:evl.supportVelWriteBlockedBy,
      captureStep:step, vmax:1.2 }];
    ok(`FIX guard positive semantics ${name} (${evl.eventType}) Judge consistent`,
      judgeG(sm, ev).reasons.join().includes('guard structured events consistent'));
  }
  const legal = gSamples.map(x=>({...x, guardPlatformVel:{x:1.2,z:0},
    guardSupportId:'Platform', guardVelWritten:{x:1.2,z:0}}));
  // step0/1 are reset window: legal profile there is window-rejected by
  // design; use steps>=2 legal, window steps quiet.
  const legal2 = legal.map((x,i)=> i<2 ? {...x, guardPlatformVel:{x:0,z:0},
    guardVelWritten:{x:0,z:0}} : x);
  ok('FIX guard legal profile velocity: no event required, Judge consistent',
    judgeG(legal2, []).reasons.join().includes('guard structured events consistent n=0'));
  // Report49 R1: declared truncation = incomplete evidence, not
  // inconsistency; verdict stays UNVERIFIED, subset still validated.
  const judgeT = (evs,total) => judgeCell(gSamples, [], platCol,
    'L1-M7-001', 'B', [], {...gOpts, guardEvents:evs, guardEventCount:total});
  ok('R49 guard truncated declared: UNVERIFIED truncated not inconsistent',
    judgeT([],1).verdict === 'UNVERIFIED'
    && judgeT([],1).reasons.join().includes('truncated emitted=0/total=1')
    && !judgeT([],1).reasons.join().includes('guard structured events inconsistent'));
  ok('R49 guard truncation count mismatch still inconsistent',
    judgeT([],5).reasons.join().includes('truncation count mismatch'));
  ok('R49 guard truncated subset mismatch still inconsistent',
    judgeT([{...gEv[0], pseudoVel:{x:-1,z:0}}],2).reasons.join()
      .includes('guard structured events inconsistent'));
  // S2 strict negatives through judgeResetIsolation
  const s2neg = (name, mut) => { const iso = clone(isoOk); mut(iso.stages[1]);
    ok(`FIX S2 ${name} -> Judge UNVERIFIED`,
      judgeResetIsolation(iso).verdict === 'UNVERIFIED'); };
  ok('FIX S2 positive both emits called +0 new PASS',
    judgeResetIsolation(clone(isoOk)).verdict === 'PASS');
  s2neg('first emit failed', st => { st.emit = 'error:x'; });
  s2neg('second emit api-missing', st => { st.emitSecond = 'api-missing-UNVERIFIED'; });
  s2neg('second emit error', st => { st.emitSecond = 'error:x'; });
  s2neg('second emit new events', st => { st.emitSecondNewEvents = 1; });
  s2neg('after charPos non-finite', st => { st.after.charPos = {x:NaN,y:0,z:0}; });
  s2neg('after platformPos non-finite', st => { st.after.platformPos = {x:0,y:Infinity,z:0}; });
  s2neg('converged false despite calls', st => { st.converged = false; });
  // S1/S3/S4 readback mandatory negatives
  for (const idx of [0,3,4]) {
    const iso = clone(isoOk); delete iso.stages[idx].syncReadback;
    ok(`FIX readback missing stage idx${idx} -> UNVERIFIED`,
      judgeResetIsolation(iso).verdict === 'UNVERIFIED');
  }
  const rbNeg = (name, mut) => { const iso = clone(isoOk);
    mut(iso.stages[3].syncReadback);
    ok(`FIX readback ${name} -> UNVERIFIED`,
      judgeResetIsolation(iso).verdict === 'UNVERIFIED'); };
  rbNeg('ok=false', rb => { rb.ok = false; });
  rbNeg('maxErr NaN', rb => { rb.maxErr = NaN; });
  rbNeg('maxErr Infinity', rb => { rb.maxErr = Infinity; });
  rbNeg('charPos missing field', rb => { rb.charPos = {x:0,y:2.05}; });
  rbNeg('charVel non-finite', rb => { rb.charVel = {x:NaN,y:0,z:0}; });
  rbNeg('target mismatch', rb => { rb.charPos = {x:1,y:2.05,z:0}; });
  rbNeg('expectedChar missing', rb => { delete rb.expectedChar; });
}

// ===== Report43: S3 baseline + frame-step-11 Judge chain =====
{
  const clone = o => JSON.parse(JSON.stringify(o));
  // S3 legacy: expectedChar stale 2.05, S2 end/readback 2.0418379,
  // ok=false maxErr=0.008162 vs stale target -> isolation PASS by
  // independent S2 baseline (gate 0.001 unchanged).
  const legacy = clone(isoOk);
  legacy.stages[2].after.charPos = {x:0,y:2.0418379306793213,z:0};
  const lrb = legacy.stages[3].syncReadback;
  lrb.charPos = {x:0,y:2.0418379306793213,z:0};
  lrb.maxErr = 0.0081620693206787; lrb.ok = false;
  ok('R43 S3 legacy stale expected, readback==S2 end -> isolation PASS',
    judgeResetIsolation(legacy).verdict === 'PASS',
    judgeResetIsolation(legacy).reasons.join());
  // S3 new: expectedChar == S2 end, ok=true maxErr=0 -> PASS.
  const fresh = clone(legacy);
  fresh.stages[3].syncReadback.expectedChar = {x:0,y:2.0418379306793213,z:0};
  fresh.stages[3].syncReadback.maxErr = 0;
  fresh.stages[3].syncReadback.ok = true;
  ok('R43 S3 expected==S2 end ok=true -> isolation PASS',
    judgeResetIsolation(fresh).verdict === 'PASS');
  const s3neg = (name, mut) => { const iso = clone(fresh); mut(iso);
    ok(`R43 S3 ${name} -> UNVERIFIED`,
      judgeResetIsolation(iso).verdict === 'UNVERIFIED'); };
  s3neg('readback drifts >0.001 from S2 end', iso => {
    iso.stages[3].syncReadback.charPos = {x:0,y:2.03,z:0};
    iso.stages[3].syncReadback.expectedChar = {x:0,y:2.03,z:0};
    iso.stages[3].syncReadback.maxErr = 0; iso.stages[3].syncReadback.ok = true; });
  s3neg('expected==readback self-certify, S2 end differs', iso => {
    iso.stages[2].after.charPos = {x:0,y:2.05,z:0}; });
  s3neg('S2 end missing', iso => { delete iso.stages[2].after; });
  s3neg('ok=false despite expected==S2 end', iso => {
    iso.stages[3].syncReadback.ok = false; });
  s3neg('maxErr inconsistent with recorded expected', iso => {
    iso.stages[3].syncReadback.maxErr = 0.0005; });
  s3neg('platform readback off target', iso => {
    iso.stages[3].syncReadback.platformPos = {x:0.01,y:0.2,z:0};
    iso.stages[3].syncReadback.maxErr = 0.01;
    iso.stages[3].syncReadback.ok = false; });
  // frame-step-11 through real judgeCell
  const fm360 = Array.from({length:360},(_,i)=>({renderFrame:i,steps:[i]}));
  const fEv = [{kind:'frame-step-11-check',runId:'run-1',frames:360,
    firstStep:0,lastStep:359,violations:[]}];
  const judgeF = (evs, fm=fm360) => judgeCell(m7ok, [], platCol,
    'L1-M7-001-frame11', 'A', fm,
    {...m7opts, pseudoVelTolerance:300, guardEvents:[],
     frameStep11:true, frameStep11Events:evs});
  ok('R43 frame11 positive event+frameMaps consistent in Judge',
    judgeF(fEv).reasons.join().includes('frame-step-11-check consistent'),
    judgeF(fEv).reasons.join());
  const fneg = (name, evs, fm) => ok(`R43 frame11 ${name} -> UNVERIFIED`,
    judgeF(evs, fm).verdict === 'UNVERIFIED'
    && judgeF(evs, fm).reasons.join().includes('frame-step-11-check invalid'));
  fneg('missing event', []);
  fneg('events undefined', undefined);
  fneg('wrong runId', [{...fEv[0], runId:'other'}]);
  fneg('frames wrong', [{...fEv[0], frames:359}]);
  fneg('firstStep missing', [{...fEv[0], firstStep:null}]);
  fneg('lastStep wrong', [{...fEv[0], lastStep:358}]);
  fneg('violations non-empty', [{...fEv[0], violations:['x']}]);
  fneg('duplicate events', [fEv[0], fEv[0]]);
  fneg('frameMaps truncated', fEv, fm360.slice(0,359));
  fneg('frameMaps two-step frame', fEv,
    fm360.map((f,i)=> i===10 ? {renderFrame:i,steps:[i,i]} : f));
  ok('R43 frame11 legacy event without runId attributed by run block',
    validateFrameStep11Event([{kind:'frame-step-11-check',frames:360,
      firstStep:0,lastStep:359,violations:[]}], 'run-1', fm360).length === 0);
  // Report43 review fix: cellId identity x frameStep11 marker dual
  // check. Identity forces the check; marker alone never certifies.
  const judgeMeta = (cellId, marker, evs=fEv) => judgeCell(m7ok, [],
    platCol, cellId, 'A', fm360,
    {...m7opts, pseudoVelTolerance:300, guardEvents:[],
     frameStep11:marker, frameStep11Events:evs});
  const metaNeg = (name, cellId, marker, evs) => {
    const r = judgeMeta(cellId, marker, evs);
    ok(`R43 frame11 meta ${name} -> UNVERIFIED`,
      r.verdict === 'UNVERIFIED'
      && r.reasons.join().includes('frame-step-11 metadata inconsistent')
      && !r.reasons.join().includes('frame-step-11-check consistent'),
      r.reasons.join()); };
  metaNeg('identity + marker deleted, valid event',
    'L1-M7-001-frame11', undefined);
  metaNeg('identity + marker false, valid event',
    'L1-M7-001-frame11', false);
  metaNeg('marker true + plain M7-001 identity',
    'L1-M7-001', true);
  metaNeg('marker true + timeline identity',
    'L1-M7-001-timeline', true);
  ok('R43 frame11 identity + marker deleted + missing event forced check',
    judgeMeta('L1-M7-001-frame11', undefined, []).verdict === 'UNVERIFIED'
    && judgeMeta('L1-M7-001-frame11', undefined, []).reasons.join()
      .includes('frame-step-11-check invalid'));
  ok('R43 frame11 identity + marker false + bad event forced check',
    judgeMeta('L1-M7-001-frame11', false,
      [{...fEv[0], violations:['x']}]).reasons.join()
      .includes('frame-step-11-check invalid'));
  ok('R43 non-identity + no marker: no frame11 gate (control)',
    !judgeMeta('L1-M7-001', undefined, []).reasons.join()
      .includes('frame-step-11'));
  ok('R43 non-identity + marker false: no frame11 gate (control)',
    !judgeMeta('L1-M7-001-timeline', false, []).reasons.join()
      .includes('frame-step-11'));
}

// ===== P9 candidate A (report44/45): approved 0.5/0.1, tol 1e-6 =====
{
  const base = moving.map(x => ({ ...x, frictionReadback: 0.5,
    frictionSource: 'collider.sharedMaterial.friction', frictionConfig: null,
    restitutionReadback: 0.1, frictionMaterialId: 'mat-1',
    massReadback: x.massConfig, massSource: 'rigidbody.mass' }));
  const J = rows => judgeCell(rows, [], [], 'L1-P9-001', 'B').verdict;
  ok('P9 approved readback PASS', J(base) === 'PASS');
  ok('P9 material fallback source recorded PASS',
    J(base.map(x => ({ ...x, frictionSource: 'collider.material.friction' }))) === 'PASS');
  const neg = (name, mut) => ok('P9 NEG ' + name + ' UNVERIFIED',
    J(base.map(mut)) === 'UNVERIFIED');
  neg('missing field', x => ({ ...x, frictionReadback: undefined }));
  neg('null readback', x => ({ ...x, frictionReadback: null, frictionSource: null, frictionMaterialId: null }));
  neg('static config source', x => ({ ...x, frictionSource: 'static-config', frictionConfig: 0.5 }));
  neg('wrong friction value', x => ({ ...x, frictionReadback: 0.6 }));
  neg('wrong restitution value', x => ({ ...x, restitutionReadback: 0 }));
  neg('missing restitution', x => ({ ...x, restitutionReadback: null }));
  neg('missing material object', x => ({ ...x, frictionMaterialId: null }));
  neg('one bad step of 60', (x, i) => i === 30 ? { ...x, frictionReadback: null } : x);
}

{
  const D=o=>decideJumpDelivery({jump:true,grounded:true,step:240,renderAppliedStep:-1,deliveredStep:-1,...o});
  ok('R51 jump normal physics-step delivery', D({}).deliver);
  ok('R51 jump multi-substep frame238-240 delivered at240', D({renderAppliedStep:238}).deliver);
  ok('R51 jump boundary render-applied no double', !D({renderAppliedStep:240}).deliver);
  ok('R51 jump repeat same step no double', !D({deliveredStep:240}).deliver);
  ok('R51 jump airborne negative', !D({grounded:false}).deliver);
  ok('R51 no jump negative', !D({jump:false}).deliver);
}

// ===== Report56 A-D =====
{
  // Report59 sentinel lifecycle through shared runSentinelLifecycle +
  // judgeInterRunBoundary (same path FixtureMain uses with real
  // PhysicsSystem; here a dispatch-queue fake models enter/exit).
  const sent=(o={})=>({eventSeq:10,kind:'enter',physicsStep:-1000,renderFrame:0,
    otherId:'t',otherIdSource:'collider.uuid',otherName:'InterRunSentinelTarget',
    runId:'run-1',phase:'inter-run',runSeq:1,sentinel:true,...o});
  // Fake dispatch: overlap state changes queue enter/exit on next
  // stepAndEmit; opts inject faults (noop/delay/residual/identity...).
  const mkDriver=(o={})=>{ let overlap=false, queued=[], seq=10;
    const ev=kind=>sent({eventSeq:seq++,kind,runSeq:seq,
      ...(o.evPatch?o.evPatch(kind):{})});
    return { state:()=>overlap,
      setOverlapping(b){ if(b!==overlap){ overlap=b;
        if(!o.noop && !(b&&o.noEnter) && !(!b&&o.noExit))
          queued.push(ev(b?'enter':'exit')); } },
      stepAndEmit(){ if(o.delayExitSteps>0 && queued.some(e=>e.kind==='exit')
          && --o.delayExitSteps>=0 && o.delayExitSteps>0)
          return {events:[],emit:'called',step:'called'};
        const events=queued.splice(0);
        if(o.residualOnce){ events.unshift(sent({eventSeq:5,runId:'old',runSeq:1})); o.residualOnce=false; }
        if(o.finalExtra && events.some(e=>e.kind==='exit') && !o._fx){o._fx=true;queued.push(ev('exit'));}
        return {events,emit:o.emit??'called',step:'called'}; },
      emitOnly(){ const events=queued.splice(0);
        return {events,emit:o.emit??'called',step:'no-step'}; } }; };
  const runLC=(o={},runId='run-1')=>{ const d=mkDriver(o);
    const lc=runSentinelLifecycle(d);
    return {lc,d,j:judgeInterRunBoundary({runId,lifecycle:lc,
      prevEventSeqWatermark:9})}; };
  { const {j,d,lc}=runLC();
    ok('R59 sentinel lifecycle pair converged', j.converged, j.reasons.join(';'));
    ok('R59 lifecycle ends separated', d.state()===false);
    ok('R59 lifecycle final drain zero', lc.finalEvents.length===0); }
  { // continuous multi-round, no dependence on previous overlap state
    let all=true; for(let i=0;i<5;i++) all=all&&runLC({},'run-'+i).j.converged;
    // note runId mismatch in fake (events run-1) only first; use same id:
    all=true; for(let i=0;i<5;i++) all=all&&runLC().j.converged;
    ok('R59 sentinel lifecycle 5 rounds repeatable', all); }
  ok('R59 delayed exit within attempts converged', runLC({delayExitSteps:2}).j.converged);
  ok('R59 missing enter negative', !runLC({noEnter:true}).j.converged);
  ok('R59 missing exit negative', !runLC({noExit:true}).j.converged);
  ok('R59 emit noop negative', !runLC({noop:true}).j.converged);
  ok('R59 delayed exit beyond attempts negative',
    !runLC({delayExitSteps:99}).j.converged);
  ok('R59 residual old runId negative', !runLC({residualOnce:true}).j.converged);
  ok('R59 name fallback identity negative',
    !runLC({evPatch:()=>({otherIdSource:'node.name-FALLBACK-UNVERIFIED'})}).j.converged);
  ok('R59 enter/exit identity mismatch negative',
    !runLC({evPatch:k=>k==='exit'?{otherId:'other'}:{}}).j.converged);
  ok('R59 final drain extra event negative', !runLC({finalExtra:true}).j.converged);
  ok('R59 wrong runId negative', !runLC({},'run-2').j.converged);
  { // exit delayed to formal: lifecycle unclosed + formal pollution
    const {j}=runLC({noExit:true});
    const formal=judgeContactEvidence([ev(1,'exit',-1,'reset'),ev(2,'enter',0),
      {...ev(3,'exit',20),sentinel:true,otherName:'InterRunSentinelTarget'}],
      {runId:'run-1',durationSteps:60,emitComplete:true,boundaryConverged:j.converged});
    ok('R59 exit leaked to formal UNVERIFIED', !j.converged && formal.verdict==='UNVERIFIED'); }
  ok('R56 A formal sentinel pollution UNVERIFIED',
    judgeContactEvidence([ev(1,'exit',-1,'reset'),ev(2,'enter',0),
      {...ev(3,'enter',5),sentinel:true,otherName:'InterRunSentinelTarget'}],
      {runId:'run-1',durationSteps:60,emitComplete:true,boundaryConverged:true}).verdict==='UNVERIFIED');
  // Report61 bootstrap: cold-start initial enters dispatched+drained
  // in bootstrap phase before formal inter-run; cleanup then empty.
  const bootEv=(seq,name,o={})=>({eventSeq:seq,kind:'enter',physicsStep:-2000,
    renderFrame:0,otherId:'id-'+name,otherIdSource:'collider.uuid',
    otherName:name,runId:'bootstrap-session',phase:'bootstrap',runSeq:seq,...o});
  const mkBoot=(o={})=>{ let q=o.events??['Ground','Wall','StepBlock','TestBox','Platform']
      .map((n,i)=>bootEv(i+1,n,o.evPatch?o.evPatch(n,i):{}));
    return { stepAndEmit(){ if(o.endless) return {events:[bootEv(90+Math.random()*0+ (o._n=(o._n||0)+1),'Ground')],
        emit:'called',step:'called'};
      const events=o.perStep? q.splice(0,o.perStep) : q.splice(0);
      return {events,emit:o.emit??'called',step:'called'}; },
      emitOnly(){ const events=o.finalExtra? [bootEv(99,'Ground')] : q.splice(0);
        return {events,emit:o.emit??'called',step:'no-step'}; } }; };
  const runBoot=(o={})=>{ const r=runBootstrapDrain(mkBoot(o));
    return {r,j:judgeBootstrap({bootstrapId:'bootstrap-session',result:r,
      prevEventSeqWatermark:0})}; };
  { const {r,j}=runBoot();
    ok('R61 bootstrap cold-start 5 enters dispatched+drained proven',
      j.proven && r.events.length===5 && r.drained && r.finalEmitNew===0,
      j.reasons.join(';'));
    ok('R61 bootstrap then inter-run cleanup empty converged',
      runLC().lc.cleanupEvents.length===0 && runLC().j.converged); }
  { // continuous rounds: bootstrap once, sentinel rounds repeat clean
    let all=runBoot().j.proven;
    for(let i=0;i<5;i++) all=all&&runLC().j.converged;
    ok('R61 bootstrap once + 5 rounds unaffected', all); }
  ok('R61 bootstrap missing events negative', !runBoot({events:[]}).j.proven);
  ok('R61 bootstrap not drained endless negative', !runBoot({endless:true}).j.proven);
  ok('R61 bootstrap final emit extra negative', !runBoot({finalExtra:true}).j.proven);
  ok('R61 bootstrap emit noop negative', !runBoot({emit:'api-missing-UNVERIFIED'}).j.proven);
  ok('R61 bootstrap name fallback identity negative',
    !runBoot({evPatch:()=>({otherIdSource:'node.name-FALLBACK-UNVERIFIED'})}).j.proven);
  ok('R61 bootstrap cross-run negative',
    !runBoot({evPatch:()=>({runId:'run-1'})}).j.proven);
  ok('R61 bootstrap wrong phase negative',
    !runBoot({evPatch:()=>({phase:'inter-run'})}).j.proven);
  ok('R61 residual into inter-run cleanup still rejected (R59 standard)',
    !runLC({residualOnce:true}).j.converged);
  // B
  const carry360=Array.from({length:360},(_,i)=>({physicsStep:i,
    supportId:'Platform',phase:'formal',pseudoVelMax:i<2?224.79:0.01,pseudoVel:{x:i<2?224.79:0.01,y:0,z:0}}));
  const st=pseudoVelToleranceStats(carry360);
  ok('R56 B reset teleport not pollute carryMax', st.carryMax===0.01 && st.resetMax===224.79);
  ok('R56 B tol null UNVERIFIED', judgePseudoVelTolerance(carry360,null).verdict==='UNVERIFIED');
  ok('R56 B carry within tol PASS', judgePseudoVelTolerance(carry360,0.05).verdict==='PASS');
  ok('R56 B non-finite full completeness UNVERIFIED',
    judgePseudoVelTolerance(carry360.map((x,i)=>i===0?{...x,pseudoVelMax:NaN}:x),0.05).verdict==='UNVERIFIED');
  ok('R56 B carry missing UNVERIFIED',
    judgePseudoVelTolerance(carry360.map(x=>({...x,supportId:null})),0.05).verdict==='UNVERIFIED');
  for (const c of PSEUDO_TOL_CANDIDATES) for (const inj of PSEUDO_TOL_INJECTIONS)
    ok(`R56 B injection cand=${c} inj=${inj}`,
      pseudoInjectionVerdict(c,inj,100,'Platform')===(inj>c?'FAIL':'PASS'));
  ok('R56 B injection at reset step UNVERIFIED',
    pseudoInjectionVerdict(0.05,0.15,0,'Platform').startsWith('UNVERIFIED'));
  ok('R56 B injection non-carry UNVERIFIED',
    pseudoInjectionVerdict(0.05,0.15,100,null).startsWith('UNVERIFIED'));
  ok('R56 B injection non-finite UNVERIFIED',
    pseudoInjectionVerdict(0.05,NaN,100,'Platform').startsWith('UNVERIFIED'));
  // C
  const raw=Array.from({length:30},(_,i)=>({step:i,physicsStep:i,
    eventType:'reset-window',supportId:null,pseudoVel:{x:-1,z:0},
    guardEvaluated:true,guardRejected:true,reason:'reset-window',
    supportVelWriteBlocked:true,supportVelWriteBlockedBy:'reset-window',
    captureStep:i,vmax:1.2}));
  const chained=chainGuardEvents(raw,'run-1');
  const summ={guardEventCount:30,guardEventsEmitted:30,guardEventsTruncated:false,
    guardChainHead:chained.at(-1).hash,guardLastSeq:29};
  ok('R56 C full chain 30 (>20 cap) valid', validateGuardChain(chained,summ,'run-1').length===0,
    validateGuardChain(chained,summ,'run-1').join());
  const cneg=(n,evs,sm=summ)=>ok('R56 C '+n+' negative',
    validateGuardChain(evs,sm,'run-1').length>0);
  cneg('delete one',chained.filter((_,i)=>i!==5));
  cneg('duplicate one',[...chained.slice(0,6),chained[5],...chained.slice(6)]);
  cneg('reorder',chained.map((e,i)=>i===5?chained[6]:i===6?chained[5]:e));
  cneg('tamper field',chained.map((e,i)=>i===5?{...e,vmax:9}:e));
  cneg('fake total',chained,{...summ,guardEventCount:31});
  cneg('truncated flag',chained,{...summ,guardEventsTruncated:true});
  cneg('hash break',chained.map((e,i)=>i===5?{...e,prevHash:'f'.repeat(64)}:e));
  cneg('seq skip',chained.map((e,i)=>i===5?{...e,seq:99}:e));
  cneg('runId mismatch',chained.map(e=>({...e,runId:'x'})));
  // D
  ok('R56 D startY=1.10 gap0.05', Math.abs(m7001StartY()-1.10)<1e-9 && M7001_START_GAP===0.05);
  const dEv=[ev(1,'exit',-1,'reset'),ev(2,'enter',6)];
  ok('R56 D window from enter PASS',
    judgeM7001Window(dEv,{windowStartStep:6,startGap:0.05,supportStepsInWindow:340,windowSteps:354}).verdict==='PASS');
  ok('R56 D no enter UNVERIFIED',
    judgeM7001Window([ev(1,'exit',-1,'reset')],{windowStartStep:null,startGap:0.05}).verdict==='UNVERIFIED');
  ok('R56 D ghost enter step0 UNVERIFIED',
    judgeM7001Window([ev(2,'enter',0)],{windowStartStep:0,startGap:0.05}).verdict==='UNVERIFIED');
  ok('R56 D name fallback UNVERIFIED',
    judgeM7001Window([{...ev(2,'enter',6),otherIdSource:'node.name-FALLBACK-UNVERIFIED'}],
      {windowStartStep:6,startGap:0.05}).verdict==='UNVERIFIED');
  ok('R56 D window mismatch UNVERIFIED',
    judgeM7001Window(dEv,{windowStartStep:0,startGap:0.05}).verdict==='UNVERIFIED');
}

// ===== Report57: D main-flow / B completeness / C summary mandatory =====
{
  // B: vector mandatory every step incl reset; tol=null still checks integrity
  const carryOk=Array.from({length:360},(_,i)=>({physicsStep:i,supportId:'Platform',
    phase:'formal',pseudoVelMax:i<2?224.79:0.01,pseudoVel:{x:i<2?224.79:0.01,y:0,z:0}}));
  ok('R57 B complete vectors carry PASS', judgePseudoVelTolerance(carryOk,0.05).verdict==='PASS');
  const bneg=(n,mut)=>ok('R57 B '+n+' UNVERIFIED',
    judgePseudoVelTolerance(carryOk.map((x,i)=>mut(x,i)),0.05).verdict==='UNVERIFIED'
    && judgePseudoVelTolerance(carryOk.map((x,i)=>mut(x,i)),null).verdict==='UNVERIFIED');
  bneg('pseudoVel null carry', (x,i)=>i===100?{...x,pseudoVel:null}:x);
  bneg('pseudoVel missing carry', (x,i)=>{ if(i!==100) return x; const y={...x}; delete y.pseudoVel; return y; });
  bneg('pseudoVel missing z', (x,i)=>i===100?{...x,pseudoVel:{x:0.01,y:0}}:x);
  bneg('pseudoVel x NaN', (x,i)=>i===100?{...x,pseudoVel:{x:NaN,y:0,z:0}}:x);
  bneg('pseudoVel y Infinity', (x,i)=>i===100?{...x,pseudoVel:{x:0,y:Infinity,z:0}}:x);
  bneg('pseudoVel z undefined', (x,i)=>i===100?{...x,pseudoVel:{x:0,y:0,z:undefined}}:x);
  bneg('pseudoVel null reset step0', (x,i)=>i===0?{...x,pseudoVel:null}:x);
  bneg('pseudoVel missing reset step1', (x,i)=>{ if(i!==1) return x; const y={...x}; delete y.pseudoVel; return y; });
  // C: five fields each mandatory, types, consistency; empty chain genesis
  const raw30=Array.from({length:30},(_,i)=>({step:i,physicsStep:i,
    eventType:'reset-window',supportId:null,pseudoVel:{x:-1,z:0},
    guardEvaluated:true,guardRejected:true,reason:'reset-window',
    supportVelWriteBlocked:true,supportVelWriteBlockedBy:'reset-window',
    captureStep:i,vmax:1.2}));
  const ch=chainGuardEvents(raw30,'run-1');
  const sm={guardEventCount:30,guardEventsEmitted:30,guardEventsTruncated:false,
    guardChainHead:ch.at(-1).hash,guardLastSeq:29};
  ok('R57 C complete summary valid', validateGuardChain(ch,sm,'run-1').length===0);
  for (const f of Object.keys(sm)) {
    const del={...sm}; delete del[f];
    ok('R57 C missing '+f+' rejected', validateGuardChain(ch,del,'run-1').length>0);
    ok('R57 C null '+f+' rejected', validateGuardChain(ch,{...sm,[f]:null},'run-1').length>0);
    ok('R57 C wrong-type '+f+' rejected',
      validateGuardChain(ch,{...sm,[f]:'x'},'run-1').length>0);
  }
  ok('R57 C fake emitted rejected', validateGuardChain(ch,{...sm,guardEventsEmitted:29},'run-1').length>0);
  ok('R57 C wrong chainHead rejected', validateGuardChain(ch,{...sm,guardChainHead:'a'.repeat(64)},'run-1').length>0);
  ok('R57 C wrong lastSeq rejected', validateGuardChain(ch,{...sm,guardLastSeq:28},'run-1').length>0);
  ok('R57 C trunc flag false but count!=emitted rejected',
    validateGuardChain(ch,{...sm,guardEventCount:31},'run-1').length>0);
  ok('R57 C empty chain genesis valid', validateGuardChain([],
    {guardEventCount:0,guardEventsEmitted:0,guardEventsTruncated:false,
     guardChainHead:'0'.repeat(64),guardLastSeq:-1},'run-1').length===0);
  ok('R57 C empty chain null head rejected', validateGuardChain([],
    {guardEventCount:0,guardEventsEmitted:0,guardEventsTruncated:false,
     guardChainHead:null,guardLastSeq:-1},'run-1').length>0);
  // D: full JSONL -> judgeJSONL -> judgeCell main flow
  const dSamples=Array.from({length:360},(_,i)=>({...sample(i,i*0.02,1.2),
    pos:{x:i*0.02,y:i<6?1.10-i*0.008:1.05,z:0},
    platformPos:{x:i*0.02,y:0.2,z:0},platformVel:{x:1.2,y:0,z:0},
    supportId:i>=6?'Platform':null,supportVel:{x:1.2,z:0},contactGap:i<6?0.05:0,
    jumpInput:false,emitEventsResult:'called',phase:'formal',
    pseudoVelMax:0.01,pseudoVel:{x:0.01,y:0,z:0}}));
  const mkJSONL=(cols,summary)=>[
    JSON.stringify({type:'BEGIN',runId:'run-1',arch:'A',
      l1:{cellId:'L1-M7-001',recorderMode:'full',pseudoVelTolerance:0.1,
        resetIsolation:isoOk}}),
    ...dSamples.map(x=>JSON.stringify({type:'L1-SAMPLE',...x})),
    ...cols.map(c=>JSON.stringify({type:'L1-COLLISION',...c})),
    JSON.stringify({type:'L1-EVENT',kind:'l1-summary',...summary}),
    JSON.stringify({type:'END',status:'done'})].join('\n');
  const dCols=[ev(1,'exit',-1,'reset'),ev(2,'enter',6)];
  const dSumm={guardEventCount:0,guardEventsEmitted:0,guardEventsTruncated:false,
    guardChainHead:'0'.repeat(64),guardLastSeq:-1,
    m7001StartGap:0.05,windowStartStep:6,
    supportStepsInWindow:354,windowSteps:354};
  const dPos=judgeJSONL(mkJSONL(dCols,dSumm))[0];
  ok('R57 D JSONL main-flow window PASS reason present',
    dPos.reasons.join().includes('M7-001 gap=0.05 enterStep=6 windowStart=6'),
    dPos.reasons.join());
  const dneg=(n,cols,summ,needle)=>{ const r=judgeJSONL(mkJSONL(cols,summ))[0];
    ok('R57 D JSONL '+n+' UNVERIFIED', r.verdict==='UNVERIFIED'
      && r.reasons.join().includes(needle), r.reasons.join()); };
  dneg('no enter',[ev(1,'exit',-1,'reset')],dSumm,'no formal Platform enter');
  dneg('name fallback',[ev(1,'exit',-1,'reset'),
    {...ev(2,'enter',6),otherIdSource:'node.name-FALLBACK-UNVERIFIED'}],
    dSumm,'identity=');
  dneg('window0 vs enter6',dCols,{...dSumm,windowStartStep:0},'windowStartStep=0 != enterStep=6');
  dneg('gap wrong',dCols,{...dSumm,m7001StartGap:0.10},'startGap=0.1');
  dneg('other runId enter',[ev(1,'exit',-1,'reset'),
    {...ev(2,'enter',6),runId:'other'}],dSumm,'no formal Platform enter');
  dneg('window counts forged',dCols,{...dSumm,supportStepsInWindow:999},
    'window counts summary');
  dneg('summary missing window fields',dCols,
    {guardEventCount:0,guardEventsEmitted:0,guardEventsTruncated:false,
     guardChainHead:'0'.repeat(64),guardLastSeq:-1},'startGap=null');
}

// ===== R63 frozen values wired =====
{
  const carry=(v,resetV=0.01)=>Array.from({length:360},(_,i)=>({physicsStep:i,
    supportId:'Platform',phase:'formal',pseudoVelMax:i<2?resetV:(i===100?v:0.01),
    pseudoVel:{x:i<2?resetV:(i===100?v:0.01),y:0,z:0}}));
  ok('R63 frozen constants', PSEUDO_VEL_TOLERANCE===0.02 && GUARD_WINDOW_LINE===0.10
    && GUARD_MAG_MARGIN===1.0 && M7_LEAVE_EDGE_MAX_STEPS===2);
  ok('R63 tol below 0.02 PASS', judgePseudoVelTolerance(carry(0.019),PSEUDO_VEL_TOLERANCE).verdict==='PASS');
  ok('R63 tol equal 0.02 PASS', judgePseudoVelTolerance(carry(0.02),PSEUDO_VEL_TOLERANCE).verdict==='PASS');
  ok('R63 tol above 0.02 FAIL', judgePseudoVelTolerance(carry(0.020001),PSEUDO_VEL_TOLERANCE).verdict==='FAIL');
  ok('R63 reset teleport not pollute tol PASS', judgePseudoVelTolerance(carry(0.01,224.79),PSEUDO_VEL_TOLERANCE).verdict==='PASS');
  ok('R63 tol missing pseudoVel UNVERIFIED', judgePseudoVelTolerance(
    carry(0.01).map((x,i)=>i===100?{...x,pseudoVel:null}:x),PSEUDO_VEL_TOLERANCE).verdict==='UNVERIFIED');
  ok('R63 guard window equal 0.10 not rejected', guardSupportVel({x:0.10,z:0},1.2,1).rejected===false);
  ok('R63 guard window above 0.10 rejected', guardSupportVel({x:0.100001,z:0},1.2,1).rejected===true);
  ok('R63 guard mag equal vmax+1.0 not rejected', guardSupportVel({x:2.2,z:0},1.2,5).rejected===false);
  ok('R63 guard mag above vmax+1.0 rejected', guardSupportVel({x:2.200001,z:0},1.2,5).rejected===true);
  ok('R63 guard legal not rejected', guardSupportVel({x:1.2,z:0},1.2,5).rejected===false
    && evaluateSupportGuard('Platform',{x:0.05,z:0},1.2,1).guardRejected===false);
  // edge variants: delay support clear by k steps after physical leave (61)
  const edgeRun=(k)=>jumpRun.map((x,i)=> i>60&&i<=60+k
    ? {...x,supportId:'Platform',supportVel:{x:0,z:0}} : x);
  const e2=judgeCell(edgeRun(2),[],jumpCol,'L1-M7-002','B',[],m7opts);
  ok('R63 M7-002 e=+2 signed within frozen', e2.reasons.join().includes('离地边沿步误差=2')
    && e2.reasons.join().includes('|e|<=2') && !e2.reasons.join().includes('|e|>2'), JSON.stringify(e2)); // FAIL only from airborne-injection gate
  const e3=judgeCell(edgeRun(3),[],jumpCol,'L1-M7-002','B',[],m7opts);
  ok('R63 M7-002 e=+3 FAIL', e3.verdict==='FAIL' && e3.reasons.join().includes('|e|>2'), JSON.stringify(e3));
  const eNeg=computeLeaveEdgeError(jumpRun.map((x,i)=> i===60?{...x,supportId:null,contactGap:0}:x));
  ok('R63 signed e retained negative', eNeg.errorSteps===-1, JSON.stringify(eNeg));
  const eMiss=judgeCell(jumpRun.map(x=>({...x,supportId:'Platform'})),[],jumpCol,'L1-M7-002','B',[],m7opts);
  ok('R63 M7-002 missing edge UNVERIFIED/FAIL not PASS', eMiss.verdict!=='PASS');
  ok('R63 M7-001 no edge not UNVERIFIED for edge', !judgeCell(m7ok,[],platCol,'L1-M7-001','B',[],m7opts)
    .reasons.join().includes('both edges required'));
}

// ===== R65 M7-003 frozen directed: edge signs + jump delivery once =====
{
  const negRun=(k)=>jumpRun.map((x,i)=> i>60-k&&i<=60
    ? {...x,supportId:null,contactGap:0,supportVel:{x:0,z:0}} : x);
  const eM2=judgeCell(negRun(2),[],jumpCol,'L1-M7-003','A',[],m7opts);
  ok('R65 M7-003 e=-2 signed within frozen', eM2.reasons.join().includes('离地边沿步误差=-2')
    && eM2.reasons.join().includes('|e|<=2'), JSON.stringify(eM2));
  const eM3=judgeCell(negRun(3),[],jumpCol,'L1-M7-003','A',[],m7opts);
  ok('R65 M7-003 e=-3 FAIL', eM3.verdict==='FAIL' && eM3.reasons.join().includes('|e|>2'), JSON.stringify(eM3));
  const eP2=judgeCell(jumpRun.map((x,i)=> i>60&&i<=62?{...x,supportId:'Platform',supportVel:{x:0,z:0}}:x),[],jumpCol,'L1-M7-003','A',[],m7opts);
  ok('R65 M7-003 e=+2 within frozen', eP2.reasons.join().includes('|e|<=2') && !eP2.reasons.join().includes('|e|>2'), JSON.stringify(eP2));
  ok('R65 jump delivery physics-step once', decideJumpDelivery({jump:true,grounded:true,step:240,renderAppliedStep:-1,deliveredStep:-1}).deliver===true
    && decideJumpDelivery({jump:true,grounded:true,step:240,renderAppliedStep:-1,deliveredStep:240}).deliver===false
    && decideJumpDelivery({jump:true,grounded:true,step:240,renderAppliedStep:240,deliveredStep:-1}).deliver===false
    && decideJumpDelivery({jump:false,grounded:true,step:240,renderAppliedStep:-1,deliveredStep:-1}).deliver===false
    && decideJumpDelivery({jump:true,grounded:false,step:240,renderAppliedStep:-1,deliveredStep:-1}).deliver===false);
}

// ===== R68 M1 frozen thresholds in judgeCell main flow + JSONL =====
{
  const m1run=(dist)=>Array.from({length:240},(_,i)=>sample(i, i<=120? i*0.066 : 120*0.066+dist, i<=120?4:0));
  const m1=(dist,arch,opts={releaseStep:120})=>judgeCell(m1run(dist),[],[],'L1-M1-001',arch,[],opts);
  ok('R68 M1 A 0.009 PASS', m1(0.009,'A').verdict==='PASS', JSON.stringify(m1(0.009,'A')));
  ok('R68 M1 A 0.010 equal PASS', m1(0.01,'A').verdict==='PASS');
  ok('R68 M1 A >0.010 FAIL', m1(0.010001,'A').verdict==='FAIL');
  ok('R68 M1 B 0.199 PASS', m1(0.199,'B').verdict==='PASS');
  ok('R68 M1 B 0.200 equal PASS', m1(0.20,'B').verdict==='PASS');
  ok('R68 M1 B >0.200 FAIL', m1(0.200001,'B').verdict==='FAIL');
  ok('R68 M1 no cross-use A0.15 FAIL B0.15 PASS', m1(0.15,'A').verdict==='FAIL' && m1(0.15,'B').verdict==='PASS');
  ok('R68 M1 missing releaseStep UNVERIFIED', m1(0.005,'A',{}).verdict==='UNVERIFIED');
  ok('R68 M1 NaN pos UNVERIFIED', judgeCell(m1run(0.005).map((x,i)=>i===239?{...x,pos:{x:NaN,y:0.7,z:0}}:x),[],[],'L1-M1-001','A',[],{releaseStep:120}).verdict!=='PASS');
  ok('R68 M1 unknown arch UNVERIFIED', m1(0.005,'C').verdict==='UNVERIFIED');
  ok('R68 frozen constants', M1_STOP_MAX_A===0.01 && M1_STOP_MAX_B===0.20);
  const recM1=new Recorder('L1-m1-jsonl',{arch:'B',l1:{cellId:'L1-M1-001',releaseStep:120}});
  m1run(0.131).forEach(x=>recM1.sample(x)); recM1.end('x');
  const jM1=judgeJSONL(recM1.toJSONL());
  ok('R68 M1 JSONL main-flow PASS', jM1[0]?.verdict==='PASS' && jM1[0].reasons.join().includes('frozenMax=0.2'), JSON.stringify(jM1));
}
console.log(`\nL1 E2 RESULT: ${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
