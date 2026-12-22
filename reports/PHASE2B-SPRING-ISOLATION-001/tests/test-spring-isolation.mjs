// E2 YLJ-PHASE2B-SPRING-ISOLATION-001 round1: pure-logic + same-source
// fixture parse. NOT Bullet/E3 evidence. Exit 0 only if all pass.
import { SpringCore, SPRING_CONFIG } from '../project/assets/scripts/SpringCore.ts';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const fixture = readFileSync(join(root, 'project/assets/scripts/SpringIsolation.ts'), 'utf8');
const pkg = JSON.parse(readFileSync(join(root, 'project/package.json'), 'utf8'));
let pass = 0, fail = 0;
const t = (n, c, x = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n} ${x}`); };
const drive = (core, dt = 0.05, from = [0, 0.7, 0]) => {
  let rel = null;
  for (let i = 0; i < 40 && !rel; i++) { const r = core.tick(dt, ...from); if (r.release) rel = r; }
  return rel;
};
// E2-01 identity: creator version, scene+scripts exist, fixture Bullet markers
t('E2-01 identity', pkg.creator.version === '3.8.6'
  && existsSync(join(root, 'project/assets/scenes/SpringIsolation.scene'))
  && fixture.includes('PhysicsSystem') && fixture.includes('ERigidBodyType.DYNAMIC')
  && fixture.includes('CapsuleCollider'));
// E2-02 initial READY, no auto launch over 5s of ticks
{ const c = new SpringCore(); let rel = 0;
  for (let i = 0; i < 100; i++) if (c.tick(0.05, 0, 0.7, 0).release) rel++;
  t('E2-02 initial READY no auto', c.state === 'READY' && rel === 0 && c.triggerCount === 0); }
// E2-03 valid contact compresses once; dup enter rejected
{ const c = new SpringCore(); const r1 = c.enter(0, 0.7, 0); const r2 = c.enter(0, 0.7, 0);
  t('E2-03 compress once', r1.ok && !r2.ok && c.triggerCount === 1 && c.state === 'COMPRESSING'); }
// E2-04 one compress -> exactly one release over long ticking
{ const c = new SpringCore(); c.enter(0, 0.7, 0); let rel = 0;
  for (let i = 0; i < 200; i++) if (c.tick(0.05, 0, 0.7, 0).release) rel++;
  t('E2-04 release once', rel === 1 && c.releaseCount === 1); }
// E2-05 A: velocity inverse-solved to target centre in flightTime
{ const c = new SpringCore(); c.setScheme('A'); c.enter(0, 0.7, 0.4);
  const r = drive(c, 0.05, [0, 0.7, 0.4]); const T = SPRING_CONFIG.flightTimeSec;
  const lx = 0 + r.vx * T, lz = 0.4 + r.vz * T;
  const ly = 0.7 + r.vy * T - 0.5 * SPRING_CONFIG.gravity * T * T;
  t('E2-05 A velocity once+inverse', r.kind === 'SET_VELOCITY_ONCE'
    && Math.abs(lx - 5) < 1e-9 && Math.abs(lz) < 1e-9 && Math.abs(ly - 0.7) < 1e-9,
    `land=(${lx.toFixed(3)},${ly.toFixed(3)},${lz.toFixed(3)})`);
  t('E2-05b fixture A single setVelocity site', (fixture.match(/setLinearVelocity\(new Vec3\(rel\.vx/g) || []).length === 1); }
// E2-06 B: one impulse, magnitude = mass * nominal velocity, vz=0
{ const c = new SpringCore(); c.setScheme('B'); c.enter(0, 0.7, 0);
  const r = drive(c); const T = SPRING_CONFIG.flightTimeSec;
  t('E2-06 B impulse once', r.kind === 'APPLY_IMPULSE_ONCE'
    && Math.abs(r.vx - 5 * 5 / T) < 1e-9 && Math.abs(r.vy - 5 * 5.5) < 1e-9 && r.vz === 0,
    `impulse=(${r.vx.toFixed(2)},${r.vy.toFixed(2)},0)`);
  t('E2-06b fixture single applyImpulse site', (fixture.match(/applyImpulse\(/g) || []).length === 1); }
// E2-07 staying in zone: no repeat release, rearm blocked while inside
{ const c = new SpringCore(); c.enter(0, 0.7, 0); drive(c); c.airborne();
  c.land(5, 0); for (let i = 0; i < 40; i++) c.tick(0.05, 5, 0.7, 0);
  const r = c.enter(0, 0.7, 0);
  t('E2-07 stay no repeat', c.releaseCount === 1 && !r.ok && c.state === 'COOLDOWN'); }
// E2-08 leave + re-enter retriggers
{ const c = new SpringCore(); c.enter(0, 0.7, 0); drive(c); c.airborne(); c.land(5, 0);
  c.exit(); for (let i = 0; i < 40; i++) c.tick(0.05, 5, 0.7, 0);
  const r = c.enter(0, 0.7, 0); const rel = drive(c);
  t('E2-08 leave-reenter', r.ok && !!rel && c.releaseCount === 2); }
// E2-09 invalid contacts: side graze, from height, NaN
{ const c = new SpringCore();
  // R1: z=0.8 truly overlaps trigger (0.8 < triggerHalf 0.95 + radius 0.35)
  // yet centre is outside valid zone (0.8 > 0.6): real side graze.
  const overlap = 0.8 < SPRING_CONFIG.spring.triggerHalfZ + SPRING_CONFIG.capsuleRadius
    && 0.8 > SPRING_CONFIG.spring.halfZ;
  t('E2-09 invalid contacts+real graze overlap', overlap && !c.enter(0, 0.7, 0.8).ok
    && !c.enter(0, 0.7, -0.8).ok && !c.enter(0, 2.5, 0).ok
    && !c.enter(NaN, 0.7, 0).ok && c.triggerCount === 0 && c.state === 'READY'); }
// E2-09b R1 walk-in: Enter at capsule-edge (centre x=-0.9 invalid), Stay
// re-evaluates as centre crosses valid zone -> compress exactly once;
// repeated invalid Stay records rejection only once per entry.
{ const c = new SpringCore();
  const e = c.enter(-0.9, 0.7, 0);
  c.stay(-0.8, 0.7, 0); c.stay(-0.7, 0.7, 0);
  const rejAfterInvalid = c.rejected.length;
  const st = c.stay(-0.5, 0.7, 0); const st2 = c.stay(-0.4, 0.7, 0);
  t('E2-09b stay walk-in compress once', !e.ok && rejAfterInvalid === 1 && st.ok && !st2.ok
    && c.triggerCount === 1 && c.state === 'COMPRESSING');
  const c2 = new SpringCore(); c2.enter(0, 0.7, 0.8);
  for (let i = 0; i < 20; i++) c2.stay(0.1 * i, 0.7, 0.8);
  t('E2-09c graze stay never releases, reject once', c2.triggerCount === 0
    && c2.rejected.length === 1 && c2.state === 'READY'); }
// E2-10 airborne: gravity trajectory finite, apex above release
{ const c = new SpringCore(); c.enter(0, 0.7, 0); const r = drive(c); c.airborne();
  let y = 0.7, vy = r.vy, apex = y, finite = true;
  for (let i = 0; i < 66; i++) { vy -= SPRING_CONFIG.gravity / 60; y += vy / 60; apex = Math.max(apex, y); finite &&= Number.isFinite(y); }
  t('E2-10 airborne gravity finite', finite && apex > 2.0 && c.state === 'AIRBORNE', `apex~${apex.toFixed(2)}`); }
// E2-11 landing classification target vs safety vs outside; land only airborne
{ const mk = () => { const c = new SpringCore(); c.enter(0, 0.7, 0); drive(c); c.airborne(); return c; };
  t('E2-11 landing classes', mk().land(5, 0) === 'TARGET' && mk().land(8, 3) === 'SAFETY'
    && mk().land(20, 0) === 'OUTSIDE' && new SpringCore().land(5, 0) === 'REJECTED'); }
// E2-12 reset restores state machine fully
{ const c = new SpringCore(); c.enter(0, 0.7, 0); drive(c); c.airborne(); c.reset();
  t('E2-12 reset', c.state === 'READY' && !c.inside && c.enter(0, 0.7, 0).ok); }
// E2-13 repeat 20 cycles no residual / exactly 20 releases
{ const c = new SpringCore(); let ok = true;
  for (let i = 0; i < 20; i++) { c.setScheme(i % 2 ? 'B' : 'A');
    ok &&= c.enter(0, 0.7, 0).ok && !!drive(c); c.airborne(); ok &&= c.land(5, 0) === 'TARGET';
    c.exit(); for (let k = 0; k < 20; k++) c.tick(0.05, 5, 0.7, 0); ok &&= c.state === 'READY'; }
  t('E2-13 repeat x20', ok && c.releaseCount === 20 && c.triggerCount === 20); }
// E2-14 A/B config isolation: A corrects lateral, B fixed; params distinct kinds
{ const a = new SpringCore(); a.setScheme('A'); const av = a.releaseVector(0, 0.7, 0.4);
  const b = new SpringCore(); b.setScheme('B'); const bv = b.releaseVector(0, 0.7, 0.4);
  t('E2-14 AB isolation', av.kind !== bv.kind && av.vz < 0 && bv.vz === 0
    && Math.abs(bv.vx / SPRING_CONFIG.mass - av.vx) < 1e-9); }
// E2-15 FINAL write-point inventory guard on ACTUAL code (comments
// stripped): every sheep rigidbody/node write site must be in the
// registered allowlist with exact multiplicity. Any extra unconditional,
// airborne, timer or indirect write fails. Allowed: place() setup/reset
// (worldPos+linVel0+angVel0), release A setVel once, release B impulse
// once, READY walk, COMPRESSING brake, S7 manual-return walk (READY/
// COOLDOWN only), manual WASD (not AIRBORNE/RELEASE). Pad visual only.
{ const code = fixture.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  const count = re => (code.match(re) || []).length;
  const inv = {
    setLinearVelocity: count(/sheepRb\.setLinearVelocity\(/g),
    applyImpulse: count(/sheepRb\.applyImpulse\(/g),
    applyForce: count(/applyForce\(/g),
    sheepWorldPos: count(/sheep\.setWorldPosition\(/g),
    sheepSetPos: count(/sheep\.setPosition\(/g),
    setAngularVelocity: count(/sheepRb\.setAngularVelocity\(/g),
    timers: count(/setTimeout|setInterval|\.schedule\(|tween\(/g),
    directAssign: count(/\.(position|velocity|linearVelocity)\s*=[^=]/g),
  };
  const expect = { setLinearVelocity: 6, applyImpulse: 1, applyForce: 0,
    sheepWorldPos: 1, sheepSetPos: 1, setAngularVelocity: 1, timers: 0, directAssign: 0 };
  const invOk = Object.keys(expect).every(k => inv[k] === expect[k]);
  const guardsOk = code.includes("state === 'READY'") && code.includes("state === 'COMPRESSING'")
    && code.includes("state !== 'AIRBORNE' && this.core.state !== 'RELEASE'")
    && code.includes("phase === 'manual-return'");
  const bad = { ...SPRING_CONFIG, target: { ...SPRING_CONFIG.target, x: -5 } };
  const c = new SpringCore(bad); c.enter(0, 0.7, 0); const r = drive(c);
  t('E2-15 write inventory guard', invOk && guardsOk && SPRING_CONFIG.target.x === 5 && r.vx < 0,
    `inv=${JSON.stringify(inv)}`);
  t('E2-15b geometry+specials same-source', code.includes("SpringBase', 0, 0, 0, 1.2, 0.04, 1.2")
    && code.includes('onTriggerStay') && SPRING_CONFIG.spring.triggerHalfX === 0.95
    && SPRING_CONFIG.spring.halfX === 0.6 && code.includes('LAND-REJECT')
    && code.includes('AirObstacle') && code.includes('SAFETY-RETURN-BEGIN')
    && code.includes('RESET-BEGIN') && code.includes('normalYB'));
}
// E2-16 rejected per-trial slicing (global retained, trial view isolated)
{ const c = new SpringCore(); c.enter(0, 0.7, 0.8);
  const start = c.rejected.length; c.exit(); c.enter(0, 0.7, 0);
  t('E2-16 rejected per-trial', c.rejected.length === 1
    && c.rejectedSince(start).length === 0 && c.rejectedSince(0).length === 1); }
// E2-17 cross-trial rejected isolation + reset no residual
{ const c = new SpringCore(); c.enter(0, 0.7, 0.8); const start = c.rejected.length;
  c.exit(); const okEnter = c.enter(0, 0.7, 0).ok; drive(c); c.airborne(); c.reset();
  t('E2-17 cross-trial+reset clean', okEnter && c.rejectedSince(start).length === 0
    && c.state === 'READY' && c.lastLanding === '' && c.enter(0, 0.7, 0).ok); }
// E2-18 safety classification + obstacle reject logic markers
{ const c = new SpringCore(); c.enter(0, 0.7, 0); drive(c); c.airborne();
  t('E2-18 safety landing class', c.land(2.8, 0) === 'SAFETY'); }
console.log(`E2 RESULT ${pass}/${pass + fail} ${fail === 0 ? 'PASS' : 'FAIL'}`);
process.exit(fail === 0 ? 0 : 1);
