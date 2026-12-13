// OLD-SANDBOX LOGIC REGRESSION PROBE (66 items) — NOT D1 new-system acceptance.
// Imports the REAL sandbox core.ts directly (Node 24 type-stripping). No source modified.
// Usage: CORE_TS_PATH=<path> [CORE_TS_SHA256=<expected>] node D1-NODE-TEST.mjs
// Default path is relative to this script; SHA mismatch exits 2 before any assertion.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
const here = path.dirname(fileURLToPath(import.meta.url));
const corePath = process.env.CORE_TS_PATH || process.argv[2] ||
  path.resolve(here, '../../../../../yang-liao-ge-jiang-v2-next-test/assets/scripts/core.ts');
const expectedSha = process.env.CORE_TS_SHA256 ||
  '5d6836a3c0daca8542155f8cdeaf44a496abe52b03aa45e07e643c9691cbfd0e';
const actualSha = createHash('sha256').update(readFileSync(corePath)).digest('hex');
console.log(`CORE_TS_PATH=${corePath}`);
console.log(`CORE_TS_SHA256 actual=${actualSha} expected=${expectedSha}`);
if (actualSha !== expectedSha) { console.error('SHA MISMATCH: refusing to report pass'); process.exit(2); }
const core = await import(pathToFileURL(corePath).href);
const { CFG, Qi, Sheep, InputController, ContactSettler, resistEffective, collideStep } = core;

let pass = 0, fail = 0; const gaps = [];
function eq(name, actual, expected, tol = 0) {
  const ok = tol === 0 ? actual === expected : Math.abs(actual - expected) <= tol;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name} actual=${actual} expected=${expected}${tol ? ` tol=${tol}` : ''}`);
  ok ? pass++ : fail++;
  return ok;
}
function gap(name, actual, note) { gaps.push(name); console.log(`GAP-OBSERVED ${name} actual=${actual} note=${note}`); }

console.log('== CFG frozen values ==');
eq('CFG.topCooldownMs', CFG.topCooldownMs, 650);
eq('CFG.friction', CFG.friction, 2.2);
eq('CFG.maxSpeed', CFG.maxSpeed, 18);
eq('CFG.qiMax', CFG.qiMax, 100);
eq('CFG.fieldQiCap', CFG.fieldQiCap, 40);
eq('CFG.burstImpulse', CFG.burstImpulse, 16);
eq('CFG.topImpulse', CFG.topImpulse, 6);

console.log('== Q12 contact edge / diminishing (InputController.topContact -> ContactSettler+Qi.topHit) ==');
{
  const c = new InputController();
  eq('Q12 first contact edge gain', c.topContact('crate', true), 8);
  eq('Q12 sustained contact gain #2', c.topContact('crate', true), 0);
  eq('Q12 sustained contact gain #3', c.topContact('crate', true), 0);
  eq('Q12 separation returns', c.topContact('crate', false), 0);
  eq('Q12 re-contact after separation gain', c.topContact('crate', true), 7.5);
  eq('Q12 total qi 8+7.5', c.sheep.qi.value, 15.5);
  const q = new Qi();
  const seq = [q.topHit('a'), q.topHit('a'), q.topHit('a')];
  console.log(`INFO topHit sequence same target=${seq.join(',')}`);
  eq('topHit 3rd diminishing', seq[2], 7);
}

console.log('== Burst: full-100 spend, no refund, unfull reject, repeat no double-spend ==');
{
  const s = new Sheep(); s.qi.add(100);
  eq('burst at qi=100 accepted', s.burst({ x: 1, z: 0 }, 1000), true);
  eq('qi after burst (100-100, no refund)', s.qi.value, 0);
  eq('burst vel.x = burstImpulse', s.vel.x, 16);
  eq('burstUntil = now+600', s.burstUntil, 1600);
  s.step(1 / 60); collideStep(s, 1 / 60, []);
  eq('qi still 0 after burst step (no refund path in core)', s.qi.value, 0);
  const vxBefore = s.vel.x;
  eq('repeat burst at qi=0 rejected', s.burst({ x: 1, z: 0 }, 1100), false);
  eq('qi unchanged after repeat burst', s.qi.value, 0);
  eq('vel.x unchanged after repeat burst', s.vel.x, vxBefore);
  const s2 = new Sheep(); s2.qi.add(99);
  eq('burst at qi=99 rejected', s2.burst({ x: 1, z: 0 }, 0), false);
  eq('qi=99 not consumed on reject', s2.qi.value, 99);
  eq('vel stays 0 on reject', s2.vel.x, 0);
  const s3 = new Sheep(); s3.qi.add(150);
  eq('qi capped at 100 on add(150)', s3.qi.value, 100);
}

console.log('== 650ms global top cooldown (Sheep.top; no target param => per-sheep global) ==');
{
  const s = new Sheep();
  eq('top t=1000 accepted', s.top({ x: 1, z: 0 }, 1000), true);
  eq('vel.x after top = topImpulse', s.vel.x, 6);
  eq('top t=1649 (649ms later, opposite dir) rejected', s.top({ x: -1, z: 0 }, 1649), false);
  eq('vel.x unchanged in cooldown', s.vel.x, 6);
  eq('top t=1650 (exactly 650ms) accepted', s.top({ x: 1, z: 0 }, 1650), true);
  eq('vel.x after 2nd top', s.vel.x, 12);
  // API-scope probe: topContact itself takes no timestamp and is not time-gated.
  const c = new InputController();
  c.topContact('crate', true); c.topContact('crate', false);
  const immediate = c.topContact('crate', true);
  gap('topContact-not-time-gated', immediate,
    'core topContact has no now/cooldown check; Sandbox.ts onUp gates qi via lastTop change (static read, not Node-executed). D1 §2.2 unified 650ms gate for qi/box is caller-dependent, not enforced in core API.');
}

console.log('== resistEffective direction judgement ==');
{
  eq('opposite input vs force (-7,0) input(+1,0)', resistEffective({ x: 1, z: 0 }, { x: -7, z: 0 }), true);
  eq('same-direction input (-1,0)', resistEffective({ x: -1, z: 0 }, { x: -7, z: 0 }), false);
  eq('no input direction (0,0)', resistEffective({ x: 0, z: 0 }, { x: -7, z: 0 }), false);
  eq('no force (0,0)', resistEffective({ x: 1, z: 0 }, { x: 0, z: 0 }), false);
  eq('perpendicular input (0,1)', resistEffective({ x: 0, z: 1 }, { x: -7, z: 0 }), false);
  eq('boundary cos=-0.5 exactly (strict <-0.5)', resistEffective({ x: 0.5, z: Math.sqrt(3) / 2 }, { x: -1, z: 0 }), false);
  eq('cos=-0.6', resistEffective({ x: 0.6, z: 0.8 }, { x: -1, z: 0 }), true);
}

console.log('== dt splitting consistency: Sheep.step+collideStep, v0=10, 1s, no force/boxes ==');
{
  const run = (fps) => {
    const s = new Sheep(); s.vel.x = 10; const dt = 1 / fps;
    for (let i = 0; i < fps; i++) { s.step(dt); collideStep(s, dt, []); }
    return s;
  };
  const s20 = run(20), s30 = run(30), s60 = run(60), s120 = run(120);
  const analyticPos = 10 * (1 - Math.exp(-CFG.friction)) / CFG.friction;
  for (const [fps, s] of [[20, s20], [30, s30], [60, s60], [120, s120]])
    console.log(`INFO fps=${fps} pos.x=${s.pos.x} vel.x=${s.vel.x}`);
  console.log(`INFO analytic pos.x=${analyticPos} vel.x=${10 * Math.exp(-CFG.friction)}`);
  eq('|pos30-pos60| <= 0.10 (unique tol)', Math.abs(s30.pos.x - s60.pos.x) <= 0.10, true);
  console.log(`INFO |pos30-pos60|=${Math.abs(s30.pos.x - s60.pos.x)} |pos20-pos60|=${Math.abs(s20.pos.x - s60.pos.x)} |pos60-pos120|=${Math.abs(s60.pos.x - s120.pos.x)}`);
  eq('|vel30-vel60| <= 1e-9 (exp friction exact)', Math.abs(s30.vel.x - s60.vel.x) <= 1e-9, true);
  eq('pos converges upward to analytic as dt halves (30<60<120<analytic)',
    s30.pos.x < s60.pos.x && s60.pos.x < s120.pos.x && s120.pos.x < analyticPos, true);
  gap('no-fixed-step-accumulator-in-core', 'exports=' + Object.keys(core).join(','),
    'core has no accumulator/clamp; Sandbox.ts update(dt) passes raw frame dt (static read). dt-split pos differs (20fps vs 60fps above), so fixed-step policy is NOT proven by this test.');
}

console.log('== collideStep anti-tunnelling (substepped AABB pushout, sheep radius 0.7) ==');
{
  // Burst speed 16, one huge dt=0.5s would move 8 units in one step without substeps.
  const s = new Sheep(); s.pos.x = 0; s.vel.x = CFG.burstImpulse;
  const box = { x: 4, z: 0, hx: 0.25, hz: 3, name: 'thin-crate' };
  collideStep(s, 0.5, [box]);
  console.log(`INFO burst-speed dt=0.5 final pos.x=${s.pos.x} vel.x=${s.vel.x} boxLeftFaceMinusRadius=${box.x - box.hx - 0.7}`);
  eq('stopped at box face x=3.05', s.pos.x, 3.05, 1e-9);
  eq('did not tunnel past box centre x=4', s.pos.x < box.x, true);
  eq('vel.x zeroed on hit', s.vel.x, 0);
  // Max speed 18, low fps dt=1/20, thin box
  const s2 = new Sheep(); s2.pos.x = 0; s2.vel.x = CFG.maxSpeed;
  const box2 = { x: 1.2, z: 0, hx: 0.1, hz: 2, name: 'thin2' };
  collideStep(s2, 1 / 20, [box2]);
  console.log(`INFO maxspeed dt=1/20 final pos.x=${s2.pos.x} vel.x=${s2.vel.x} face=${box2.x - box2.hx - 0.7}`);
  eq('max-speed stopped at face x=0.4', s2.pos.x, 0.4, 1e-9);
  eq('max-speed vel.x zeroed', s2.vel.x, 0);
  const s3 = new Sheep(); s3.vel.x = 10; collideStep(s3, 0, [box]);
  eq('dt=0 no movement', s3.pos.x, 0);
  gap('no-burst-sweep-function', 'collideStep=substep pushout only',
    'core has no swept-shape burst query / multi-target ordering / per-burst dedup; Sandbox tryTopHit checks contact only at release moment (static read). D1 §2.4 path sweep NOT proven.');
}

console.log('== Reset retains qi (LOGIC-LAYER SIMULATION ONLY: no reset fn in core) ==');
{
  const resetExports = Object.keys(core).filter(k => /reset|respawn/i.test(k));
  eq('core exports no reset/respawn function', resetExports.length, 0);
  const s = new Sheep(); s.qi.add(37.5); s.pos = { x: 9, z: -4 }; s.vel = { x: 5, z: 3 }; s.y = 2; s.burstUntil = 9999;
  // Simulated D1 §2.6 reset semantics applied manually to state; NOT a source function.
  s.pos = { x: 0, z: 0 }; s.vel = { x: 0, z: 0 }; s.y = 0; s.burstUntil = 0;
  eq('SIMULATED reset: qi retained 37.5', s.qi.value, 37.5);
  eq('SIMULATED reset: vel cleared', Math.hypot(s.vel.x, s.vel.z), 0);
  gap('reset-not-implemented-in-core', 'manual state edit',
    'above is logic-layer simulation of §2.6, not evidence of a source reset implementation.');
}

console.log('== fieldQiCap historical behaviour (per-field lifetime cap 40, 12/s) ==');
{
  const q = new Qi();
  eq('resist water dt=10 gain capped 40', q.resist('water', true, 10), 40);
  eq('qi=40 after cap', q.value, 40);
  eq('same field again gain 0 (lifetime cap)', q.resist('water', true, 10), 0);
  eq('different field slope gain 40 (per-field, not global)', q.resist('slope', true, 10), 40);
  eq('qi=80 from two fields', q.value, 80);
  eq('inactive resist gain 0', new Qi().resist('water', false, 1), 0);
  // Re-entry decay via InputController.resistTick gainScale=0.5^(entries-1)
  const c = new InputController(); c.setMode('dual');
  c.down(2, 900, 360, 0); c.move(2, 1000, 360); c.tick(400);
  eq('holding after 350ms (dual right)', c.holding, true);
  eq('isResisting opposite force', c.isResisting({ x: -7, z: 0 }), true);
  eq('resistTick 1st entry dt=1 gain 12', c.resistTick('water', { x: -7, z: 0 }, 1), 12);
  c.resistTick(null, { x: 0, z: 0 }, 0.016);
  eq('resistTick re-entry dt=1 gain 6 (0.5 decay)', c.resistTick('water', { x: -7, z: 0 }, 1), 6);
  console.log('INFO fieldQiCap=40 is historical sandbox rule per D1 §2.7; not a long-term formal rule.');
}

console.log('== Extra core invariants ==');
{
  const s = new Sheep(); s.vel.x = 100; s.step(1 / 60);
  eq('step clamps speed to maxSpeed 18', Math.hypot(s.vel.x, s.vel.z), 18, 1e-9);
  const settler = new ContactSettler();
  eq('ContactSettler edge1', settler.trySettle('a', true), true);
  eq('ContactSettler sustained', settler.trySettle('a', true), false);
  eq('ContactSettler other target independent', settler.trySettle('b', true), true);
  settler.trySettle('a', false);
  eq('ContactSettler re-edge after separation', settler.trySettle('a', true), true);
}

console.log(`SUMMARY pass=${pass} fail=${fail} gapsObserved=${gaps.length} [${gaps.join('; ')}]`);
console.log('NOT-VERIFIED Creator 3.8.6 / WeChat devtools / real device: no Creator on this machine; Node logic evidence only.');
process.exit(fail === 0 ? 0 : 1);
