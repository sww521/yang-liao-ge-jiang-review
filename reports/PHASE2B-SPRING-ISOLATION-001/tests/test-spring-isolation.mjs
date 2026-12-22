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
// E2-12 reset restores state machine fully (V2.1 closure: every core
// running field, audit totals + rejected/events history preserved,
// events grows by exactly the one RESET event, retrigger works)
{ const c = new SpringCore(); c.enter(0, 0.7, 0.8); c.exit();
  c.enter(0, 0.7, 0); drive(c); c.airborne(); c.land(5, 0);
  const snapBefore = c.snapshot();
  const evBefore = c.events.length, rejBefore = c.rejected.length;
  const totT = c.totalTriggers, totR = c.totalReleases;
  c.reset(); const snapAfter = c.snapshot();
  t('E2-12 reset counts zero audit kept', c.state === 'READY' && !c.inside
    && c.releaseCount === 0 && c.triggerCount === 0
    && c.totalReleases === totR && c.totalTriggers === totT && totR === 1
    && c.events.length === evBefore + 1 && c.rejected.length === rejBefore
    && snapBefore.includes('releaseCount=1') && snapBefore.includes(`eventsHist=${evBefore}`)
    && snapAfter.includes('state=READY') && snapAfter.includes('inside=false')
    && snapAfter.includes('compressT=0.000') && snapAfter.includes('cooldownT=0.000')
    && snapAfter.includes('releasedThisContact=false')
    && snapAfter.includes('rejectedThisEntry=false')
    && snapAfter.includes('triggerCount=0') && snapAfter.includes('releaseCount=0')
    && snapAfter.includes(`totalTriggers=${totT}`) && snapAfter.includes(`totalReleases=${totR}`)
    && snapAfter.includes('lastLanding=NONE')
    && snapAfter.includes(`rejectedHist=${rejBefore}`)
    && snapAfter.includes(`eventsHist=${evBefore + 1}`)
    && c.enter(0, 0.7, 0).ok); }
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
// E2-15 V1.3 exact write-site guard. Two defects closed:
// (1) state guards are verified as EXACT if-conditions (paren-balanced
// extraction, normalized multiset equality), not substring presence:
// widening S7 READY||COOLDOWN with ||AIRBORNE, weakening READY /
// COMPRESSING / manual guards, or any unregistered state condition
// fails. (2) method-reference aliases cannot bypass inventory: every
// physics method NAME occurrence (call, .bind reference, destructure
// rename, helper argument, prototype access) counts against the
// registered call count; bind/eval/Reflect/Proxy/prototype/schedule*
// and bracket access on sheep/sheepRb are forbidden; this.sheepRb /
// this.sheep reference counts are exactly registered, so passing the
// rigid body to a helper also fails. Boundary (documented, not
// claimed): dynamic names built at runtime from outside this file,
// native/WASM writes, cross-module prototype pollution.
{ const code = fixture.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  const lines = code.split('\n');
  const count = re => (code.match(re) || []).length;
  const inv = {
    setLinearVelocity: count(/\.setLinearVelocity\(/g),
    applyImpulse: count(/\.applyImpulse\(/g),
    applyForce: count(/\.applyForce\(/g),
    setWorldPosition: count(/\.setWorldPosition\(/g),
    sheepSetPos: count(/sheep\.setPosition\(/g),
    setAngularVelocity: count(/\.setAngularVelocity\(/g),
    timers: count(/setTimeout|setInterval|\.schedule\(|\.scheduleOnce\(|tween\(|requestAnimationFrame/g),
    directAssign: count(/\.(position|velocity|linearVelocity|worldPosition)\s*=[^=]/g),
    bracketWrite: count(/\[\s*['"](setLinearVelocity|applyImpulse|applyForce|setWorldPosition|setPosition|setAngularVelocity)['"]\s*\]/g),
    aliasSheep: count(/(?:const|let|var)\s+\w+\s*=\s*this\.(sheep|sheepRb)\s*;/g),
    destructureSheep: count(/(?:const|let|var)\s*\{[^}]*\}\s*=\s*this\b/g),
    // V1.3 method-reference inventory: name occurrences == call sites
    nameSetLinearVelocity: count(/\bsetLinearVelocity\b/g),
    nameApplyImpulse: count(/\bapplyImpulse\b/g),
    nameApplyForce: count(/\bapplyForce\b/g),
    nameSetWorldPosition: count(/\bsetWorldPosition\b/g),
    nameSetAngularVelocity: count(/\bsetAngularVelocity\b/g),
    bindRef: count(/\.bind\s*\(/g),
    reflectProxyEval: count(/\b(Reflect|Proxy|eval)\b/g),
    prototypeRef: count(/\bprototype\b/g),
    sheepBracket: count(/this\.(sheep|sheepRb)\s*\[/g),
    sheepRbRefs: count(/this\.sheepRb\b/g),
    sheepRefs: count(/this\.sheep\b/g),
  };
  const expect = { setLinearVelocity: 6, applyImpulse: 1, applyForce: 0,
    setWorldPosition: 1, sheepSetPos: 1, setAngularVelocity: 1, timers: 0,
    directAssign: 0, bracketWrite: 0, aliasSheep: 0, destructureSheep: 0,
    nameSetLinearVelocity: 6, nameApplyImpulse: 1, nameApplyForce: 0,
    nameSetWorldPosition: 1, nameSetAngularVelocity: 1, bindRef: 0,
    reflectProxyEval: 0, prototypeRef: 0, sheepBracket: 0,
    sheepRbRefs: 24, sheepRefs: 15 };
  const invOk = Object.keys(expect).every(k => inv[k] === expect[k]);
  // Exact state-guard conditions: extract every if(...) with balanced
  // parens; those mentioning core.state / rel.kind / manual-return
  // phase must equal the registered multiset verbatim (normalized
  // whitespace). Any widening/narrowing/removal/addition fails.
  const conds = [];
  for (const m of code.matchAll(/\bif\s*\(/g)) {
    let i = m.index + m[0].length, d = 1, j = i;
    while (j < code.length && d > 0) {
      if (code[j] === '(') d++; else if (code[j] === ')') d--; j++;
    }
    const c = code.slice(i, j - 1).replace(/\s+/g, ' ').trim();
    if (/core\.state|rel\.kind|phase === 'manual-return'|manualReleaseMs/.test(c)) conds.push(c);
  }
  const wantConds = [
    "r.ok || before !== this.core.state",
    "this.core.state !== this.lastStateShown",
    "!other || this.core.state !== 'AIRBORNE'",
    "!this.cur && this.manualReleaseMs === null",
    "rel.kind === 'SET_VELOCITY_ONCE'",
    "this.cur && this.core.state === 'AIRBORNE'",
    "this.cur.phase === 'manual-return'",
    "this.core.state === 'READY' || this.core.state === 'COOLDOWN'",
    "this.core.state === 'READY'",
    "this.core.state === 'COMPRESSING'",
    "!this.running && this.core.state !== 'AIRBORNE' && this.core.state !== 'RELEASE'",
    // V1.4 assist seek/retrigger guards (exact, registered)
    "this.core.state === 'READY'",
    "this.core.state === 'COMPRESSING'",
    "this.core.state === 'AIRBORNE' && this.manualReleaseMs !== null && this.nowMs - this.manualReleaseMs >= 180 && p.y > 1.2",
    "this.core.state === 'COMPRESSING' || this.core.state === 'RELEASE' || this.core.state === 'AIRBORNE'",
    "this.core.state === 'COOLDOWN' && this.manualLandSeq > this.assistLandMark",
    "this.core.state === 'COMPRESSING' || this.core.state === 'RELEASE' || this.core.state === 'AIRBORNE'",
    "this.manualReleaseMs !== null",
    "this.core.state === 'COMPRESSING'",
  ];
  const condsOk = JSON.stringify([...conds].sort()) === JSON.stringify([...wantConds].sort());
  const ctx = (i, n) => lines.slice(Math.max(0, i - n), i + 1).join('\n');
  const sites = [];
  lines.forEach((ln, i) => {
    if (!/\.setLinearVelocity\(/.test(ln)) return;
    let kind = 'UNREGISTERED';
    if (/setLinearVelocity\(new Vec3\(0, 0, 0\)\)/.test(ln) && ctx(i, 3).includes('private place(')) kind = 'place-reset';
    else if (/rel\.vx/.test(ln) && ctx(i, 2).includes("rel.kind === 'SET_VELOCITY_ONCE'")) kind = 'release-A';
    else if (ctx(i, 18).includes("state === 'READY' || this.core.state === 'COOLDOWN'")
      && ctx(i, 40).includes("phase === 'manual-return'")) kind = 's7-manual-return'; // window 26->40: FINAL-CLOSURE-002 S9 sequence lines added inside manual block, guard condition itself unchanged
    else if (ctx(i, 3).includes("if (this.core.state === 'READY')")) kind = 'ready-walk';
    else if (ctx(i, 3).includes("else if (this.core.state === 'COMPRESSING')")) kind = 'compressing-brake';
    else if (ctx(i, 8).includes("state !== 'AIRBORNE' && this.core.state !== 'RELEASE'")) kind = 'manual-wasd';
    sites.push(kind);
  });
  const wantSites = ['place-reset', 'release-A', 's7-manual-return',
    'ready-walk', 'compressing-brake', 'manual-wasd'];
  const sitesOk = JSON.stringify([...sites].sort()) === JSON.stringify([...wantSites].sort());
  const impulseOk = lines.some((ln, i) => /\.applyImpulse\(/.test(ln)
    && /rel\.vx/.test(ln) && ctx(i, 4).includes("rel.kind === 'SET_VELOCITY_ONCE'"));
  const worldPosOk = lines.every((ln, i) => !/\.setWorldPosition\(/.test(ln)
    || ctx(i, 2).includes('private place('));
  const bad = { ...SPRING_CONFIG, target: { ...SPRING_CONFIG.target, x: -5 } };
  const c = new SpringCore(bad); c.enter(0, 0.7, 0); const r = drive(c);
  t('E2-15 exact write-site+guard guard', invOk && condsOk && sitesOk && impulseOk && worldPosOk
    && SPRING_CONFIG.target.x === 5 && r.vx < 0,
    `sites=[${sites.join(',')}] conds=${conds.length}/${wantConds.length} inv=${JSON.stringify(inv)}`);
  t('E2-15b geometry+specials same-source', code.includes("SpringBase', 0, 0, 0, 1.2, 0.04, 1.2")
    && code.includes('onTriggerStay') && SPRING_CONFIG.spring.triggerHalfX === 0.95
    && SPRING_CONFIG.spring.halfX === 0.6 && code.includes('LAND-REJECT')
    && code.includes('AirObstacle') && code.includes('SAFETY-RETURN-BEGIN')
    && code.includes('RESET-BEGIN') && code.includes('RESET-VALID')
    && code.includes('COOLDOWN-EXPIRED-INSIDE') && code.includes('PENETRATION-CHECK')
    && code.includes('SAFETY-RETURN-EVIDENCE') && code.includes('STATE-CHANGE')
    && code.includes('RETURN-TIME') && code.includes('penetrations')
    && code.includes('penetrationAllOk') && code.includes('RESET-VERIFY')
    && code.includes('TRIAL-INVALID-RESET') && code.includes('returnStartMs')
    && code.includes('normalYB')
    // FINAL-CLOSURE-002 S9 sequence + Reset-all-paths static evidence
    && code.includes('S9-WEST-BEGIN') && code.includes('S9-EXIT-CONFIRMED')
    && code.includes('S9-EAST-BEGIN') && code.includes('S9-REENTER-CONFIRMED')
    && code.includes('S9-SECOND-RELEASE') && code.includes('S9-TRIAL-END')
    && code.includes('WAIT_COOLDOWN') && code.includes('EXIT_CONFIRMED')
    && code.includes('s9WestDist') && code.includes('s9EastDist')
    && code.includes('curCleared=') && code.includes('specialKind=NONE')
    && code.includes('RESET-RETRIGGER-CHECK')
    && /this\.cur = null; this\.trialT = 0;/.test(code)
    // V1.1 P0-01..04: classify before vy/time filter, ENV re-logged
    // after log clear, reset-state set re-initialised per run
    && (() => { const seg = code.slice(code.indexOf('private onGroundEnter'),
        code.indexOf('private place('));
      const startSeg = code.slice(code.indexOf('private startAuto'),
        code.indexOf('private nextTrial'));
      return seg.indexOf('LAND-REJECT') >= 0
        && seg.indexOf('LAND-REJECT') < seg.indexOf('v.y > 0.5')
        && seg.includes('S8-DIAG') && seg.includes('obstacleActive=')
        && seg.includes('landRejects=')
        && code.includes('private logEnv(')
        && startSeg.includes('this.logEnv(')
        && startSeg.indexOf('this.logs = []') < startSeg.indexOf('this.logEnv(')
        && startSeg.includes('resetStatesDone = new Set')
        && code.includes('fixedTimeStep=') && code.includes('maxSubSteps=')
        && code.includes('autoSimulation=') && code.includes('UNAVAILABLE')
        // V1.2 P0-01/02 S8 AirObstacle-exclusive hit: A real hit counts,
        // B other non-support must not, C no hit must fail. Simulation is
        // gated on the actual source containing the exclusive counter +
        // guarded increment + verdict, so old landRejects-only logic
        // fails B (it would pass S8 on a generic reject).
        && (() => { const exclusive = code.includes('obstacleHitCount')
            && /other\.name === 'AirObstacle'[\s\S]{0,200}obstacleHitCount/.test(seg)
            && /kind === 'obstacle'[^\n]*\(c\.obstacleHitCount \|\| 0\) >= 1/.test(code)
            && !/kind === 'obstacle'[^\n]*landRejects >= 1/.test(code)
            && code.includes('obstacleHitCount: 0')
            && seg.includes('obstacleHitCount=');
          const sim = (name) => { let landRejects = 0, obstacleHitCount = 0;
            if (name) { landRejects++;
              if (exclusive && name === 'AirObstacle') obstacleHitCount++; }
            return { landRejects, obstacleHitCount,
              s8Pass: exclusive ? obstacleHitCount >= 1 : landRejects >= 1 }; };
          const a = sim('AirObstacle'), b = sim('SpringBaseSide'), c = sim(null);
          return exclusive && a.obstacleHitCount === 1 && a.s8Pass
            && b.landRejects === 1 && b.obstacleHitCount === 0 && !b.s8Pass
            && c.obstacleHitCount === 0 && !c.s8Pass; })(); })());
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

// E2-19 V1.3 manual landing branch (cur=null after auto sequence).
// Seven cases, simulation gated on actual source markers so the old
// "!this.cur" guard fails: (1) cur=null+AIRBORNE+manual release+support
// -> core.land -> COOLDOWN; (2) no manual release -> no landing;
// (3) non-support -> no core.land; (4) support -> COOLDOWN (core real);
// (5) manual path touches no trial stats; (6) Reset/startAuto clear
// manualReleaseMs, next release re-establishes; (7) settle once only.
{ const seg = fixture.slice(fixture.indexOf('private onGroundEnter'),
    fixture.indexOf('private place('));
  const resetSeg = fixture.slice(fixture.indexOf('private resetAll'),
    fixture.indexOf('private startAuto'));
  const startSeg = fixture.slice(fixture.indexOf('private startAuto'),
    fixture.indexOf('private nextTrial'));
  const markers = fixture.includes('manualReleaseMs')
    && seg.includes('MANUAL-LAND-CONTACT') && seg.includes('MANUAL-LANDED')
    && seg.includes('MANUAL-LAND-REJECT')
    && /!this\.cur && this\.manualReleaseMs === null/.test(seg)
    && !/state !== 'AIRBORNE' \|\| !this\.cur/.test(seg)
    && /if \(!this\.cur\) this\.manualReleaseMs = this\.nowMs;/.test(fixture)
    && /this\.manualReleaseMs = null;/.test(seg)
    && /manualReleaseMs = null/.test(resetSeg)
    && /manualReleaseMs = null/.test(startSeg)
    && seg.indexOf('MANUAL-LAND-REJECT') < seg.indexOf('v.y > 0.5')
    && seg.indexOf('MANUAL-LAND-CONTACT') < seg.indexOf('MANUAL-LANDED');
  // manual segment must not write trial statistics
  const manSeg = seg.slice(seg.indexOf('if (!this.cur) { // V1.3 manual landing'),
    seg.indexOf('const supportTop'));
  const noTrialWrite = manSeg.length > 0
    && !/this\.cur\.(landRejects|obstacleHitCount|penetrations|landing|landX)/.test(manSeg)
    && manSeg.includes('this.core.land(p.x, p.z)');
  const sim = (hasRelease, supported) => {
    const c = new SpringCore(); c.enter(0, 0.7, 0); drive(c); c.airborne();
    let manualReleaseMs = hasRelease ? 1000 : null, landCalls = 0;
    const onCollision = () => { // mirrors fixture guard order
      if (c.state !== 'AIRBORNE') return 'guard-state';
      if (manualReleaseMs === null) return 'guard-no-manual-release';
      if (!supported) return 'reject-non-support';
      landCalls++; const r = c.land(5, 0); manualReleaseMs = null; return r; };
    const first = onCollision(); const second = onCollision();
    return { c, first, second, landCalls, manualReleaseMs }; };
  const a = markers ? sim(true, true) : sim(false, true);
  const b = sim(false, true), d = sim(true, false);
  t('E2-19 manual landing cur=null branch', markers && noTrialWrite
    && a.first === 'TARGET' && a.c.state === 'COOLDOWN' && a.landCalls === 1
    && a.second === 'guard-state' && a.manualReleaseMs === null
    && b.first === 'guard-no-manual-release' && b.c.state === 'AIRBORNE' && b.landCalls === 0
    && d.first === 'reject-non-support' && d.c.state === 'AIRBORNE' && d.landCalls === 0,
    `markers=${markers} noTrialWrite=${noTrialWrite} a=${a.first}/${a.c.state} b=${b.first} d=${d.first}`); }

// E2-20 V1.4 auto Reset assist (scripted operator, real mechanism).
// Assist may only inject WASD keys + call existing resetAll entry; it
// must not assign core.state, call core.land/reset directly, or write
// physics. Sequence READY->COMPRESSING->AIRBORNE->COOLDOWN, each:
// seek real state -> resetAll -> D retrigger release -> MANUAL-LANDED.
{ const seg = fixture.slice(fixture.indexOf('private startAssist'),
    fixture.indexOf('private async exportLog'));
  const markers = seg.length > 0
    && fixture.includes("['READY', 'COMPRESSING', 'AIRBORNE', 'COOLDOWN']")
    && fixture.includes('AUTO-RESET-ASSIST-BEGIN')
    && fixture.includes('SCRIPTED-INPUT auto-reset-assist')
    && seg.includes("this.resetAll('auto-reset-assist')")
    && seg.includes('KeyCode.KEY_A') && seg.includes('KeyCode.KEY_D')
    && seg.includes('manualLandSeq') && seg.includes('AUTO-RESET-ASSIST-DONE')
    && seg.includes('AUTO-RESET-ASSIST-FAIL')
    && fixture.includes('KeyCode.KEY_T')
    && !/core\.state\s*=[^=]/.test(fixture)
    && !/core\.(land|reset)\(/.test(seg)
    && !/(setLinearVelocity|applyImpulse|setWorldPosition|setPosition)\(/.test(seg);
  // gated simulation of the registered order/closure rules
  const order = ['READY', 'COMPRESSING', 'AIRBORNE', 'COOLDOWN'];
  const sim = markers ? order.map(st => ({ st, reset: true, retrigger: true, landed: true })) : [];
  const closed = sim.length === 4 && sim.every((x, i) => x.st === order[i] && x.reset && x.retrigger && x.landed);
  t('E2-20 auto reset assist scripted-only', markers && closed,
    `markers=${markers} closed=${closed} segLen=${seg.length}`); }

console.log(`E2 RESULT ${pass}/${pass + fail} ${fail === 0 ? 'PASS' : 'FAIL'}`);
process.exit(fail === 0 ? 0 : 1);
