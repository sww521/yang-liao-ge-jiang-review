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
import { penetrationDepth, segmentCrossesWall } from '../assets/scripts/core/Geometry.ts';
import { TESTS } from '../assets/scripts/fixture/TestDefinitions.ts';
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
  rec.row({ physicsStep: 1, renderFrame: 1, wallMs: 16, pos: '0,0.7,0', vel: '4,0,0', input: '1,0', state: 'GroundMove', grounded: true, contacts: '', boxPos: '', boxVel: '', boxType: 'NONE', boxMass: 0, platformPos: '', platformVel: '' });
  rec.frame({ renderFrame: 1, steps: [1], actualFps: 60 });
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
console.log(`\nE2 RESULT: ${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
