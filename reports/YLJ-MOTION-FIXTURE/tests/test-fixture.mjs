// E2: pure-logic tests under Node type-stripping (node >= 22.6 / 24).
// Simulates flat-ground integration WITHOUT collision: proves solver
// logic only, never Creator/Bullet behaviour (that is E3, UNVERIFIED).
import { MotionA } from '../assets/scripts/motion/MotionA.ts';
import { MotionB } from '../assets/scripts/motion/MotionB.ts';
import { MotionC } from '../assets/scripts/motion/MotionC.ts';
import { FixtureInput } from '../assets/scripts/input/FixtureInput.ts';
import { ExternalForceSource } from '../assets/scripts/forces/ExternalForceSource.ts';
import { Recorder, impulseSurvivalSteps } from '../assets/scripts/recorder/Recorder.ts';
import { PlatformProfile } from '../assets/scripts/platform/PlatformProfile.ts';
import { penetrationDepth, segmentCrossesWall, wallPlaneFromYaw } from '../assets/scripts/core/Geometry.ts';
import { fpsStats, summarizeRun, RunStore } from '../assets/scripts/core/Metrics.ts';
import { TESTS, variantDefs, L1_MATRIX } from '../assets/scripts/fixture/TestDefinitions.ts';
import { L1_CELLS, CELL_DEFS, validateRuntimeRegistry } from '../assets/scripts/l1/L1Core.ts';
import { FIXED, idleInput } from '../assets/scripts/core/types.ts';
import { readFileSync } from 'node:fs';

let pass = 0, fail = 0;
const ok = (name, cond, extra = '') => {
  if (cond) { pass++; console.log(`PASS ${name}`); }
  else { fail++; console.log(`FAIL ${name} ${extra}`); }
};
const dt = FIXED.fixedTimeStep;
const inp = (x, z, extra = {}) => ({ ...idleInput(), move: { x, z }, ...extra });

// --- MotionA baseline behaviour ---
{
  const a = new MotionA();
  const v = a.onRenderFrame(inp(0.5, 0), { x: 9, y: -3, z: 9 }, true);
  ok('A analog normalized to full speed (greybox behaviour)', v.x === 4 && v.z === 0, JSON.stringify(v));
  ok('A preserves vy', v.y === -3);
  const v2 = a.onRenderFrame(inp(0, 0), { x: 4, y: -30, z: 0 }, false);
  ok('A zero input overwrites horizontal, clamps fall', v2.x === 0 && v2.y === FIXED.maxFall);
  const v3 = a.onRenderFrame(inp(1, 0, { jump: true }), { x: 0, y: 0, z: 0 }, true);
  ok('A jump vy', v3.y === FIXED.jumpVy);
  const imp = a.onImpulse({ id: 'i', kind: 'impulse', dir: { x: 0, z: 1 }, dv: 6, vy: 0, atStep: 0, durationSteps: 1 }, { x: 4, y: 0, z: 0 });
  const after = a.onRenderFrame(inp(1, 0), imp, true);
  ok('A impulse erased by next render-frame overwrite', after.z === 0 && imp.z === 6);
}
// --- MotionB approach + decay, no hard zero ---
{
  const b = new MotionB(); let vel = { x: 0, y: 0, z: 0 }; let pos = 0;
  for (let i = 0; i < 120; i++) {
    const f = b.stepForce(inp(1, 0), vel, true, []);
    vel.x += f.x / FIXED.mass * dt; pos += vel.x * dt;
  }
  ok('B reaches ~target speed in 2s', Math.abs(vel.x - 4) < 0.05, `v=${vel.x}`);
  const before = vel.x;
  vel = b.onImpulse({ id: 'i', kind: 'impulse', dir: { x: 0, z: 1 }, dv: 6, vy: 0, atStep: 0, durationSteps: 1 }, vel);
  ok('B impulse kept with mask', Math.abs(vel.z - 6 * 0.85) < 1e-9);
  let steps = 0; const vels = [];
  for (let i = 0; i < 240; i++) {
    const f = b.stepForce(inp(1, 0), vel, true, []);
    vel.x += f.x / FIXED.mass * dt; vel.z += f.z / FIXED.mass * dt;
    vels.push({ x: vel.x, z: vel.z });
  }
  steps = impulseSurvivalSteps(vels, { x: 4, z: 0 }, 0);
  ok('B impulse decays over many steps, not 1', steps > 10 && steps < 240, `steps=${steps}`);
  ok('B no hard zero on stop', (() => {
    let v = { x: 4, y: 0, z: 0 };
    const f = b.stepForce(inp(0, 0), v, true, []);
    v.x += f.x / FIXED.mass * dt; return v.x > 3 && v.x < 4;
  })());
}
// --- MotionC states ---
{
  const c = new MotionC();
  let cmd = { x: 0, z: 0 };
  for (let i = 0; i < 120; i++) cmd = c.step(inp(1, 0), true, [], dt, i);
  ok('C ground move reaches target', Math.abs(cmd.x - 4) < 0.05, JSON.stringify(cmd));
  ok('C air burst rejected (gating observation)', c.onBurst(inp(1, 0, { burst: true, burstSpeed: 8 }), false, 200) === false && c.airBurstRejected === 1);
  ok('C ground burst accepted', c.onBurst(inp(1, 0, { burst: true, burstSpeed: 8, burstDir: { x: 1, z: 0 } }), true, 201) === true && c.state === 'Burst');
  let peak = 0, sawRecover = false;
  for (let i = 202; i < 500; i++) {
    cmd = c.step(inp(1, 0), true, [], dt, i);
    peak = Math.max(peak, Math.hypot(cmd.x, cmd.z));
    if (c.state === 'Recover') sawRecover = true;
  }
  ok('C burst peak above target then recovers', peak > 7 && sawRecover, `peak=${peak}`);
  ok('C returns to GroundMove', c.state === 'GroundMove', c.state);
  const c2 = new MotionC();
  c2.onImpulse({ id: 'x', kind: 'impulse', dir: { x: 1, z: 0 }, dv: 6, vy: 0, atStep: 0, durationSteps: 1 }, 0);
  ok('C large impulse enters External', c2.state === 'External');
  const braced = new MotionC();
  braced.onImpulse({ id: 'x', kind: 'impulse', dir: { x: 1, z: 0 }, dv: 3, vy: 0, atStep: 0, durationSteps: 1 }, 0);
  const cmdBrace = braced.step(inp(-1, 0, { brace: true }), true, [], dt, 1);
  const plain = new MotionC();
  plain.onImpulse({ id: 'x', kind: 'impulse', dir: { x: 1, z: 0 }, dv: 3, vy: 0, atStep: 0, durationSteps: 1 }, 0);
  const cmdPlain = plain.step(inp(-1, 0), true, [], dt, 1);
  ok('C brace reduces opposing ext push', cmdBrace.x < cmdPlain.x, `${cmdBrace.x} vs ${cmdPlain.x}`);
}
// --- Input / forces / recorder ---
{
  const fi = new FixtureInput({ segments: [{ fromStep: 0, toStep: 60, move: { x: 1, z: 0 } }],
    triggers: [{ step: 30, kind: 'burst', burstDir: { x: 1, z: 0 }, burstSpeed: 8 }] });
  ok('input segment+single burst trigger', fi.sample(29).burst === false && fi.sample(30).burst === true && fi.sample(31).burst === false && fi.sample(60).move.x === 0);
  ok('input validate clean', fi.validate().length === 0);
  const bad = new FixtureInput({ segments: [{ fromStep: 5, toStep: 5, move: { x: 2, z: 0 } }], triggers: [] });
  ok('input validate catches bad segment', bad.validate().length >= 2);
  const src = new ExternalForceSource([
    { id: 'c', kind: 'continuous', dir: { x: 1, z: 0 }, dv: 3, vy: 0, atStep: 10, durationSteps: 60 },
    { id: 'i', kind: 'impulse', dir: { x: 0, z: 1 }, dv: 2, vy: 0, atStep: 10, durationSteps: 1 }]);
  ok('force due/active windows', src.dueAt(10).length === 2 && src.activeAt(69).length === 1 && src.activeAt(70).length === 0);
  const rec = new Recorder('run-test', { arch: 'A', test: 'T2' });
  rec.row({ physicsStep: 1, renderFrame: 1, wallMs: 16, pos: '0,0.7,0', vel: '4,0,0', input: '1,0', state: 'GroundMove', grounded: true, contacts: '', boxPos: '', boxVel: '', boxType: 'NONE', boxMass: 0, platformPos: '', platformVel: '', relToPlatform: '', penetrationMm: 0 });
  rec.frame({ renderFrame: 1, steps: [1], actualFps: 60, dtMs: 16.7, substeps: 1 });
  rec.end('done');
  ok('recorder JSONL BEGIN/STEP/END', rec.toJSONL().includes('"BEGIN"') && rec.toJSONL().includes('"STEP"') && rec.toJSONL().includes('"END"'));
  ok('recorder CSV header+row', rec.toCSV().split('\n').length === 2);
}
// --- Platform / geometry ---
{
  const p = new PlatformProfile({ axis: 'x', distance: 4, vmax: 1.2, accel: 1.2, dwellSec: 1 });
  ok('platform starts at 0', p.at(0).offset === 0 && p.at(0).velocity === 0);
  const mid = p.at(p.legDuration() / 2);
  ok('platform mid-leg moving', mid.offset > 0 && mid.offset < 4 && mid.velocity > 0, JSON.stringify(mid));
  ok('platform dwell at far end', Math.abs(p.at(p.legDuration() + 0.5).offset - 4) < 1e-6);
  ok('platform returns to 0', Math.abs(p.at(p.cycleDuration() - 0.001).offset) < 0.01);
  const wall = { nx: 1, nz: 0, d: 0 };
  ok('penetration geometric', Math.abs(penetrationDepth({ x: -0.2, z: 0 }, 0.35, wall) - 0.15) < 1e-9);
  ok('segment crossing tunnelling', segmentCrossesWall({ x: -0.5, z: 0 }, { x: 0.5, z: 0 }, wall) === true
    && segmentCrossesWall({ x: -0.5, z: 0 }, { x: -0.1, z: 0 }, wall) === false);
}
// --- Test definitions completeness ---
{
  ok('T1-T10 all defined', TESTS.length === 10 && TESTS.map(t => t.id).join(',') === 'T1,T2,T3,T4,T5,T6,T7,T8,T9,T10');
  ok('every test repeats>=3, metrics+criteria present',
    TESTS.every(t => t.repeats >= 3 && t.metrics.length > 0 && t.failureCriteria.length > 0 && t.durationSteps > 0));
  ok('every test input validates', TESTS.every(t => new FixtureInput(t.input).validate().length === 0),
    TESTS.map(t => new FixtureInput(t.input).validate().join(';')).join('|'));
  ok('T5 burst single trigger, 1.5s window in metrics', TESTS[4].input.triggers.filter(t => t.kind === 'burst').length === 1);
  ok('T3 box explicit DYNAMIC + mass', TESTS[2].setup.box.mode === 'DYNAMIC' && TESTS[2].setup.box.mass === 5);
}
// --- Static discipline checks on adapter sources (if present) ---
{
  const read = p => { try { return readFileSync(new URL(p, import.meta.url), 'utf8'); } catch { return ''; } };
  const forceSrc = read('../assets/scripts/forces/ExternalForceSource.ts');
  ok('ExternalForceSource never writes rigidbody',
    !/setLinearVelocity|applyImpulse|applyForce|RigidBody/.test(forceSrc.replace(/\/\/.*$/gm, '')));
  const allCore = ['motion/MotionA.ts', 'motion/MotionB.ts', 'motion/MotionC.ts',
    'input/FixtureInput.ts', 'recorder/Recorder.ts']
    .map(p => read('../assets/scripts/' + p)).join('\n');
  ok('core has no cc import (Node-testable, no engine coupling)', !/from 'cc'/.test(allCore));
  ok('no formal-project references in core', !/GreyboxMain\.ts['"]|SheepAnimController|YLJ-001|fluffy/.test(allCore.replace(/\/\/.*$/gm, '')));
}

// --- R1 fixes ---
{
  // R1-02 45deg wall: plane normal rotated, penetration via point-plane
  const wall45 = wallPlaneFromYaw({ x: 0.5, z: 0 }, { x: 1, z: 12 }, 45);
  ok('R1 wall45 normal is 45deg unit', Math.abs(Math.hypot(wall45.nx, wall45.nz) - 1) < 1e-9
    && Math.abs(wall45.nx - Math.SQRT1_2) < 1e-9 && Math.abs(wall45.nz + Math.SQRT1_2) < 1e-9);
  const face = { x: 0.5 - Math.SQRT1_2 * 0.5, z: Math.SQRT1_2 * 0.5 };
  ok('R1 wall45 face point on plane', Math.abs(wall45.nx * face.x + wall45.nz * face.z - wall45.d) < 1e-9);
  const inside = { x: face.x - wall45.nx * 0.1, z: face.z - wall45.nz * 0.1 };
  ok('R1 wall45 penetration 0.35-0.1', Math.abs(penetrationDepth(inside, 0.35, wall45) - 0.25) < 1e-9);
  ok('R1 wall45 segment crossing', segmentCrossesWall(
    { x: face.x - wall45.nx, z: face.z - wall45.nz },
    { x: face.x + wall45.nx, z: face.z + wall45.nz }, wall45) === true);
  const t4 = variantDefs(TESTS[3]).find(v => v.label === 'wall45');
  ok('R1 T4 wall45 variant yaw=45, base retained', !!t4 && t4.mutate(TESTS[3]).setup.wall.yawDeg === 45
    && TESTS[3].setup.wall.yawDeg === 0);
  // R1-03 vertical platform + vy handling B/C, same events
  const t7v = variantDefs(TESTS[6]).find(v => v.label === 'platformY-vertical');
  const t7 = t7v.mutate(TESTS[6]);
  ok('R1 T7 vertical platform variant', t7.setup.platform.axis === 'y'
    && t7.forces.some(e => e.vy === 3) && t7.forces.some(e => e.kind === 'continuous' && e.vy === 6));
  const b = new MotionB();
  ok('R1 B continuous vy accel', b.continuousVyAccel(t7.forces.filter(e => e.kind === 'continuous')) === 6);
  ok('R1 B impulse vy applied', b.onImpulse(t7.forces[0], { x: 0, y: 1, z: 0 }).y === 4);
  const c = new MotionC();
  c.onImpulse(t7.forces[0], 10, 7);
  const vy1 = c.stepVy({ x: 0, y: 1, z: 0 }, false, inp(0, 0), [], dt);
  const vy2 = c.stepVy({ x: 0, y: 1, z: 0 }, false, inp(0, 0), [], dt);
  ok('R1 C impulse vy consumed once', vy1 === 4 && vy2 === 1, `${vy1}/${vy2}`);
  ok('R1 C continuous vy accel*dt', Math.abs(
    c.stepVy({ x: 0, y: 0, z: 0 }, false, inp(0, 0), t7.forces.filter(e => e.kind === 'continuous'), dt) - 0.1) < 1e-9);
  // R1-04 transitions carry step+renderFrame+from/to/reason, recorder keeps them
  c.onImpulse({ id: 'big', kind: 'impulse', dir: { x: 1, z: 0 }, dv: 6, vy: 0, atStep: 11, durationSteps: 1 }, 11, 8);
  ok('R1 C transitions full fields', c.transitions.length > 0
    && c.transitions.every(tr => 'step' in tr && 'renderFrame' in tr && tr.from && tr.to && tr.reason));
  const rec2 = new Recorder('run-abort', { arch: 'C', test: 'T9' });
  rec2.transition({ physicsStep: 10, renderFrame: 7, from: 'GroundMove', to: 'External', reason: 'impulse x' });
  rec2.abort('user abort');
  const jl = rec2.toJSONL();
  ok('R1 recorder TRANSITION + ABORTED not END', jl.includes('"TRANSITION"') && jl.includes('"ABORTED"')
    && !jl.includes('"type":"END"') && rec2.status === 'ABORTED');
  // R1-05 fps stats: per-second mean/min, substeps, target delta
  const frames = [];
  for (let i = 0; i < 90; i++) frames.push({ renderFrame: i, dtMs: 1000 / 30, steps: [i * 2, i * 2 + 1], targetFps: 30 });
  const fs = fpsStats(frames);
  ok('R1 fps per-second mean/min + substep hist', fs.perSecondMeanFps[0] === 30
    && fs.minSecondMeanFps === 30 && fs.substepHistogram['2'] === 90
    && Math.abs(fs.actualPhysicsStepHz - 60) < 1 && Math.abs(fs.targetVsActualDelta) < 1,
    JSON.stringify(fs));
  // R1.1 fpsStats time buckets: completeness by covered duration, not
  // bucket position (old code dropped the last bucket unconditionally).
  const mk = (n, dtMs) => Array.from({ length: n },
    (_, i) => ({ renderFrame: i, dtMs, steps: [i] }));
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const s1 = fpsStats(mk(30, 1000 / 30));
  ok('R1.1 fps 1s complete = 1 bucket', s1.completeSeconds === 1
    && eq(s1.perSecondMeanFps, [30]) && s1.partialSecondFrames === 0, JSON.stringify(s1));
  const s2 = fpsStats(mk(60, 1000 / 30));
  ok('R1.1 fps 2s complete = 2 buckets', s2.completeSeconds === 2
    && eq(s2.perSecondMeanFps, [30, 30]) && s2.partialSecondFrames === 0, JSON.stringify(s2));
  ok('R1.1 fps 3s complete = 3 buckets (last not dropped)', fs.completeSeconds === 3
    && eq(fs.perSecondMeanFps, [30, 30, 30]) && fs.partialSecondFrames === 0,
    JSON.stringify(fs));
  const s25 = fpsStats(mk(75, 1000 / 30));
  ok('R1.1 fps 2.5s = 2 complete + partial kept separate', s25.completeSeconds === 2
    && eq(s25.perSecondMeanFps, [30, 30]) && s25.partialSecondFrames === 15
    && s25.minSecondMeanFps === 30, JSON.stringify(s25));
  const sLow = fpsStats([...mk(40, 50), ...mk(10, 100)]);
  ok('R1.1 fps min taken from last complete second', eq(sLow.perSecondMeanFps, [20, 20, 10])
    && sLow.minSecondMeanFps === 10, JSON.stringify(sLow));
  const sVar = fpsStats([...mk(10, 100), ...mk(50, 20), ...mk(25, 20)]);
  ok('R1.1 fps variable rate by actual frames/duration', sVar.completeSeconds === 2
    && eq(sVar.perSecondMeanFps, [10, 50]) && sVar.partialSecondFrames === 25,
    JSON.stringify(sVar));
  const sB1 = fpsStats(mk(4, 250)), sB2 = fpsStats(mk(8, 250)), sB3 = fpsStats(mk(5, 250));
  ok('R1.1 fps second boundary: no double count, no漏 count',
    eq(sB1.perSecondMeanFps, [4]) && sB1.partialSecondFrames === 0
    && eq(sB2.perSecondMeanFps, [4, 4]) && sB2.partialSecondFrames === 0
    && eq(sB3.perSecondMeanFps, [4]) && sB3.partialSecondFrames === 1,
    JSON.stringify([sB1, sB2, sB3]));
  const sHalf = fpsStats(mk(10, 50)), sEmpty = fpsStats([]);
  ok('R1.1 fps <1s and empty: no complete bucket, min UNVERIFIED',
    sHalf.completeSeconds === 0 && eq(sHalf.perSecondMeanFps, [])
    && sHalf.partialSecondFrames === 10 && sHalf.minSecondMeanFps === 'UNVERIFIED'
    && sEmpty.completeSeconds === 0 && sEmpty.minSecondMeanFps === 'UNVERIFIED',
    JSON.stringify([sHalf, sEmpty]));
  const sGap = fpsStats(mk(1, 2500));
  ok('R1.1 fps long-frame gap second counts as 0, not skipped',
    sGap.completeSeconds === 2 && eq(sGap.perSecondMeanFps, [1, 0])
    && sGap.minSecondMeanFps === 0, JSON.stringify(sGap));
  // R1-06 run store quota + batch + metrics UNVERIFIED
  const store = new RunStore({ set: () => { throw new Error('QuotaExceeded'); } });
  const saved = store.save('r1', '{"type":"BEGIN"}\n{"type":"ABORTED"}');
  store.save('r2', '{"type":"BEGIN"}\n{"type":"END"}');
  ok('R1 store quota explicit, memory kept, batch has both', saved.persisted === false
    && store.persistErrors.length === 2 && store.exportBatch().includes('RUN r1')
    && store.exportBatch().includes('RUN r2'));
  const m = summarizeRun([], [], 'ABORTED');
  ok('R1 metrics unverified when no data', m.displacementXZ === 'UNVERIFIED' && m.unverified.length >= 2);
  // R1-01 start gate static: onLoad standby, Enter starts, X aborts
  const read = p => { try { return readFileSync(new URL(p, import.meta.url), 'utf8'); } catch { return ''; } };
  const main = read('../assets/scripts/fixture/FixtureMain.ts');
  ok('R1 start gate: standby + Enter + abort, no auto-start',
    /phase = 'standby'/.test(main) && /KeyCode\.ENTER/.test(main)
    && /abortQueue/.test(main) && !/auto-start/.test(main)
    && !/this\.buildQueue\(\['A', 'B', 'C'\]\);\s*\n\s*console/.test(main));
  ok('R1 runtime uses shared Geometry wall functions',
    /wallPlaneFromYaw/.test(main) && /penetrationDepth\(pos/.test(main)
    && /segmentCrossesWall\(this\.prevPos/.test(main));
}


// --- L1 pre-registered matrix (2026-12-19 first layer; per-cell split fix) ---
{
  const validateMatrix = (rows) => {
    const errs = [];
    const byId = new Map();
    for (const r of rows) {
      if (!r.cellId || typeof r.cellId !== 'string') errs.push('row without single cellId');
      else if (byId.has(r.cellId)) errs.push(`duplicate cellId ${r.cellId}`);
      else byId.set(r.cellId, r);
      if (!r.primaryMetric) errs.push(`${r.cellId} primaryMetric empty`);
      if (!['jia','yi','bing'].includes(r.thresholdClass)) errs.push(`${r.cellId} thresholdClass`);
      if (!(r.repeats >= 3)) errs.push(`${r.cellId} repeats<3`);
      if (!Array.isArray(r.auxMetrics)) errs.push(`${r.cellId} auxMetrics missing`);
    }
    const need = ['L1-M1-001','L1-M2-001','L1-M3-001','L1-M4-001','L1-M5-001',
      'L1-M5-002','L1-M6-001','L1-M7-001','L1-M7-002','L1-M7-003','L1-M8-001',
      'L1-P1-001','L1-P2-001','L1-P3-001','L1-P4-001','L1-P5-001','L1-P6-001',
      'L1-P7-001','L1-P8-001','L1-P9-001'];
    for (const id of need) if (!byId.has(id)) errs.push(`missing cell ${id}`);
    const m5a = byId.get('L1-M5-001'), m5b = byId.get('L1-M5-002');
    if (m5a && m5a.expectation !== 'move') errs.push('M5-001 ground burst must expect move');
    if (m5b && m5b.expectation !== 'reject') errs.push('M5-002 air burst must expect reject');
    if (m5a && m5b && m5a.expectation === m5b.expectation) errs.push('M5 cells share expectation');
    const pExpect = { 'L1-P1-001':'still','L1-P2-001':'validate','L1-P3-001':'validate',
      'L1-P4-001':'validate','L1-P5-001':'validate','L1-P6-001':'validate',
      'L1-P7-001':'move','L1-P8-001':'validate','L1-P9-001':'calibrate' };
    for (const [id, exp] of Object.entries(pExpect)) {
      const r = byId.get(id);
      if (r && r.expectation !== exp) errs.push(`${id} expectation ${r.expectation}!=${exp}`);
    }
    const pRows = need.filter(id => id.startsWith('L1-P')).map(id => byId.get(id)).filter(Boolean);
    if (pRows.length && pRows.every(r => r.expectation === 'move'))
      errs.push('P cells uniformly move');
    for (const id of ['L1-M7-001','L1-M7-002','L1-M7-003']) {
      const r = byId.get(id);
      if (r && r.primaryMetric !== '离地边沿步误差') errs.push(`${id} primaryMetric!=离地边沿步误差`);
      if (r && !r.auxMetrics.includes('相对漂移')) errs.push(`${id} 相对漂移 not aux`);
    }
    const m1 = byId.get('L1-M1-001');
    if (m1 && m1.primaryMetric !== '急停距离') errs.push('M1 primaryMetric!=急停距离');
    if (m1 && !m1.auxMetrics.includes('尾速')) errs.push('M1 尾速 not aux');
    for (const r of rows)
      if (/尾速|相对漂移/.test(r.primaryMetric || ''))
        errs.push(`${r.cellId} aux metric leaked into primaryMetric`);
    return errs;
  };
  const mods = L1_MATRIX.map(r => r.module);
  ok('L1 matrix covers M1-M8', ['M1','M2','M3','M4','M5','M6','M7','M8']
    .every(m => mods.includes(m)), mods.join(','));
  ok('L1 matrix one row per cellId (20 cells, unique)',
    L1_MATRIX.length === 20
    && new Set(L1_MATRIX.map(r => r.cellId)).size === 20
    && L1_MATRIX.every(r => typeof r.cellId === 'string'));
  const errs = validateMatrix(L1_MATRIX);
  ok('L1 matrix per-cell semantics valid', errs.length === 0, errs.join(';'));
  const byId = Object.fromEntries(L1_MATRIX.map(r => [r.cellId, r]));
  ok('M5 ground move vs air reject split',
    byId['L1-M5-001'].expectation === 'move'
    && byId['L1-M5-002'].expectation === 'reject');
  ok('P1-P8 not uniformly move (validate/still/move by purpose)',
    !['L1-P1-001','L1-P2-001','L1-P3-001','L1-P4-001','L1-P5-001',
       'L1-P6-001','L1-P7-001','L1-P8-001']
      .every(id => byId[id].expectation === 'move')
    && byId['L1-P1-001'].expectation === 'still'
    && byId['L1-P7-001'].expectation === 'move');
  ok('M7 three cells separately registered',
    ['L1-M7-001','L1-M7-002','L1-M7-003'].every(id => byId[id]?.module === 'M7'));
  ok('M1 primaryMetric strictly 急停距离, 尾速 aux only',
    byId['L1-M1-001'].primaryMetric === '急停距离'
    && byId['L1-M1-001'].auxMetrics.includes('尾速'));
  ok('M7 primaryMetric strictly 离地边沿步误差, 相对漂移 aux only',
    ['L1-M7-001','L1-M7-002','L1-M7-003'].every(id =>
      byId[id].primaryMetric === '离地边沿步误差'
      && byId[id].auxMetrics.includes('相对漂移')));
  // Negative tests: restoring each old merged/wrong definition must fail.
  const clone = () => L1_MATRIX.map(r => ({ ...r, auxMetrics: [...r.auxMetrics] }));
  const neg1 = clone(); neg1.find(r => r.cellId === 'L1-M5-001').expectation = 'reject';
  ok('NEG old M5 merged reject intercepted', validateMatrix(neg1).length > 0,
    validateMatrix(neg1).join(';'));
  const neg2 = clone();
  for (const r of neg2) if (r.cellId.startsWith('L1-P')) r.expectation = 'move';
  ok('NEG old P1-P8 uniform move intercepted', validateMatrix(neg2).length > 0,
    validateMatrix(neg2).join(';'));
  const neg3 = clone(); neg3.find(r => r.cellId === 'L1-M1-001').primaryMetric = '急停距离/尾速';
  ok('NEG old M1 dual primary intercepted', validateMatrix(neg3).length > 0,
    validateMatrix(neg3).join(';'));
  const neg4 = clone();
  for (const r of neg4) if (r.module === 'M7') r.primaryMetric = '离地边沿步误差/相对漂移';
  ok('NEG old M7 dual primary intercepted', validateMatrix(neg4).length > 0,
    validateMatrix(neg4).join(';'));
  const neg5 = clone().filter(r => r.cellId !== 'L1-M7-002' && r.cellId !== 'L1-M7-003');
  ok('NEG old M7 merged single row intercepted', validateMatrix(neg5).length > 0,
    validateMatrix(neg5).join(';'));
  const rerrs = validateRuntimeRegistry(L1_MATRIX, L1_CELLS, CELL_DEFS);
  ok('runtime registry aligned with matrix (expectation/kind/primary)',
    rerrs.length === 0, rerrs.join(';'));
  const negRt = CELL_DEFS.map(d => ({ ...d, auxMetrics: [...d.auxMetrics] }));
  negRt.find(d => d.id === 'L1-P2-001').expectation = 'move';
  ok('NEG runtime P2=move intercepted by registry validator',
    validateRuntimeRegistry(L1_MATRIX, L1_CELLS, negRt).length > 0);
  const src = readFileSync(new URL('../assets/scripts/fixture/TestDefinitions.ts', import.meta.url), 'utf8');
  ok('L1 matrix no C-prime fields', !/MotionCPrime|accelCmd|guardId/.test(src));
}

console.log(`\nE2 RESULT: ${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
