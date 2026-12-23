// E2 YLJ-PHASE2C-WATER-ISOLATION-001: pure-logic + static guard checks.
// Maps design 07/17 E2-01~14 + Reset-on-platform logic items.
// NOT Bullet/E3 evidence. Exit 0 only if all pass.
import { WaterCore, WATER_CONFIG, ResetSequencer, RESET_STEPS,
  checkPlatformPreconditions, checkStableStand, checkResetSafety,
  ContactStepCounter, checkStuck, SCENE_SOLIDS, SampleGate, resetWaitDecision, GearSoundGate } from '../project/assets/scripts/WaterCore.ts';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const fixture = readFileSync(join(root, 'project/assets/scripts/WaterIsolation.ts'), 'utf8');
const coreSrc = readFileSync(join(root, 'project/assets/scripts/WaterCore.ts'), 'utf8');
const pkg = JSON.parse(readFileSync(join(root, 'project/package.json'), 'utf8'));
let pass = 0, fail = 0;
const t = (n, c, x = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n} ${x}`); };
const G = WATER_CONFIG.gear;
const driveToW2 = (c, dt = 1 / 60) => { let n = 0; while (c.progress01 < 1 && n < 1000) { c.tick(dt); n++; } return n; };

// E2-01 identity + W1 initial (TEST FIXTURE): progress=0, derived all low.
t('E2-01 identity+W1 initial', pkg.creator.version === '3.8.6'
  && existsSync(join(root, 'project/assets/scenes/WaterIsolation.scene'))
  && fixture.includes('PhysicsSystem') && fixture.includes('ERigidBodyType.KINEMATIC')
  && fixture.includes('CapsuleCollider') && fixture.includes('STANDBY')
  && (() => { const c = new WaterCore(); return c.progress01 === 0 && c.state === 'W1'
    && c.waterY === WATER_CONFIG.waterLowY && c.platformTopY === WATER_CONFIG.platformLowTopY
    && c.gateOpen01 === 0 && c.triggerLocked === false; })());

// E2-02 valid ordinary contact -> request accepted, progress advances to W2.
{ const c = new WaterCore(); const r = c.enter(G.x, 0.7, G.z);
  const steps = driveToW2(c);
  t('E2-02 contact request+advance to W2', r.ok && c.progress01 === 1 && c.state === 'W2'
    && c.acceptedCount === 1 && steps > 430 && steps <= 500, `steps=${steps}`); }

// E2-03 invalid contacts: side graze (real trigger overlap), jump-over, NaN.
{ const c = new WaterCore();
  const grazeOverlap = 1.0 < G.triggerHalfZ + WATER_CONFIG.capsuleRadius && 1.0 > G.validHalfZ;
  t('E2-03 invalid contacts rejected', grazeOverlap
    && !c.enter(G.x, 0.7, 1.0).ok && !c.enter(G.x, 0.7, -1.0).ok
    && !c.enter(G.x, 1.8, 0).ok && !c.enter(NaN, 0.7, 0).ok
    && c.progress01 === 0 && c.acceptedCount === 0 && c.state === 'W1'); }

// E2-04 repeat requests during TRANSITION and W2 rejected, no restart/reverse.
{ const c = new WaterCore(); c.enter(G.x, 0.7, G.z);
  for (let i = 0; i < 60; i++) c.tick(1 / 60);
  const mid = c.progress01; const r1 = c.requestInflow('repeat-mid');
  const r2 = c.enter(G.x, 0.7, G.z);
  driveToW2(c); const r3 = c.requestInflow('repeat-w2');
  t('E2-04 repeat rejected no restart', !r1.ok && !r2.ok && !r3.ok
    && c.progress01 === 1 && c.acceptedCount === 1 && mid > 0 && mid < 1,
    `mid=${mid.toFixed(3)} rejected=${c.rejected.join(',')}`); }

// E2-05 bypass writes to derived quantities recognized + rejected, state intact.
{ const c = new WaterCore(); c.enter(G.x, 0.7, G.z);
  for (let i = 0; i < 30; i++) c.tick(1 / 60);
  const before = c.progress01;
  const results = ['waterY', 'platformTopY', 'state', 'gateOpen01', 'triggerLocked']
    .map(f => c.guardBypassAttempt(f, 999));
  t('E2-05 bypass writes rejected', results.every(r => !r.ok)
    && c.progress01 === before && c.rejected.filter(x => x.startsWith('BYPASS_')).length === 5); }

// E2-06 derived consistency: every derived quantity is f(progress01) sampled.
{ const c = new WaterCore(); c.enter(G.x, 0.7, G.z); let ok = true; let prevWater = -Infinity;
  for (let i = 0; i < 600 && c.progress01 < 1; i++) {
    c.tick(1 / 60); const p = c.progress01;
    ok &&= Math.abs(c.waterY - (WATER_CONFIG.waterLowY + p * (WATER_CONFIG.waterHighY - WATER_CONFIG.waterLowY))) < 1e-12
      && Math.abs(c.platformTopY - (WATER_CONFIG.platformLowTopY + p * (WATER_CONFIG.platformHighTopY - WATER_CONFIG.platformLowTopY))) < 1e-12
      && c.gateOpen01 === p && c.triggerLocked === (p > 0)
      && c.state === (p === 0 ? 'W1' : p >= 1 ? 'W2' : 'TRANSITION')
      && c.waterY >= prevWater; prevWater = c.waterY;
  }
  t('E2-06 derived single-source consistent', ok && c.progress01 === 1); }

// E2-07 transition timing: monotonic, no overshoot, tick after W2 no change.
{ const c = new WaterCore(); c.enter(G.x, 0.7, G.z); let prev = 0; let mono = true;
  for (let i = 0; i < 600; i++) { c.tick(1 / 60); mono &&= c.progress01 >= prev && c.progress01 <= 1; prev = c.progress01; }
  const evW2 = c.events.filter(e => e.includes('W2-REACHED')).length;
  t('E2-07 timing monotonic clamp', mono && c.progress01 === 1 && evW2 === 1); }

// E2-08 Reset nine-step order enforced; out-of-order halts (failure stop).
{ const s = new ResetSequencer(); s.begin(); let ok = true;
  for (const step of RESET_STEPS) ok &&= s.complete(step).ok;
  const s2 = new ResetSequencer(); s2.begin(); s2.complete('STOP-INPUT');
  const bad = s2.complete('WRITE-PROGRESS-ZERO');
  t('E2-08 reset order enforced', ok && s.done && s.inputOpen
    && RESET_STEPS.length === 9 && !bad.ok && s2.halted && !s2.inputOpen && !s2.done); }

// E2-09 Reset single write progress01=0, derived back W1, full retrigger.
{ const c = new WaterCore(); c.enter(G.x, 0.7, G.z); driveToW2(c);
  c.bumpGeneration(); c.resetWriteZero();
  const back = c.progress01 === 0 && c.state === 'W1' && c.waterY === WATER_CONFIG.waterLowY
    && c.platformTopY === WATER_CONFIG.platformLowTopY && !c.triggerLocked;
  const r = c.enter(G.x, 0.7, G.z); driveToW2(c);
  t('E2-09 reset zero+derived W1+retrigger', back && r.ok && c.progress01 === 1
    && c.acceptedCount === 2); }

// E2-10 stale generation callback discarded after Reset (old timer pollution).
{ const c = new WaterCore(); c.enter(G.x, 0.7, G.z);
  const oldGen = c.generation;
  for (let i = 0; i < 30; i++) c.tick(1 / 60, oldGen);
  c.bumpGeneration(); c.resetWriteZero();
  const stale = c.tick(1, oldGen);
  t('E2-10 stale callback discarded', stale.discarded === true && c.progress01 === 0
    && c.events.some(e => e.includes('STALE-CALLBACK-DISCARDED'))); }

// E2-11 Reset failure: sequencer fail halts, input stays closed, not done.
{ const s = new ResetSequencer(); s.begin();
  s.complete('STOP-INPUT'); s.complete('INVALIDATE-OLD');
  const f = s.fail('CLEAR-ACTION-STATE', 'injected-fault');
  const after = s.complete('CLEAR-ACTION-STATE');
  t('E2-11 reset failure halts', !f.ok && s.halted && !s.done && !s.inputOpen
    && !after.ok && s.failedStep === 'CLEAR-ACTION-STATE'); }

// E2-12 Reset-on-platform preconditions (five) incl. INVALID negatives.
{ const base = { progress01: 1, boardedNormally: true, contactNow: true, contactSec: 1.5,
    playerVel: { x: 0.05, y: 0.02, z: 0 }, platformVelY: 0,
    sheepBottomY: WATER_CONFIG.platformHighTopY + 0.01, platformTopY: WATER_CONFIG.platformHighTopY,
    sheepX: WATER_CONFIG.platform.x, sheepZ: 0, contactSteps: 90, readingsLogged: true };
  const good = checkPlatformPreconditions(base);
  const cases = [
    { ...base, progress01: 0.5 }, { ...base, boardedNormally: false },
    { ...base, contactNow: false }, { ...base, contactSec: 0.3 },
    { ...base, playerVel: { x: 0, y: -2, z: 0 } },
    { ...base, sheepBottomY: WATER_CONFIG.platformHighTopY - 0.8 },
    { ...base, sheepX: WATER_CONFIG.platform.x + 2 }, { ...base, readingsLogged: false }];
  t('E2-12 platform preconditions', good.ok && cases.every(c => !checkPlatformPreconditions(c).ok),
    `good=${good.ok} invalidCases=${cases.length}`); }

// E2-13 enter/stay walk-in triggers once; graze stay never; reject once/entry.
{ const c = new WaterCore();
  const e = c.enter(G.x - 1.1, 0.7, 0); c.stay(G.x - 1.0, 0.7, 0);
  const rejAfterInvalid = c.rejected.length;
  const st = c.stay(G.x - 0.5, 0.7, 0); const st2 = c.stay(G.x - 0.4, 0.7, 0);
  const c2 = new WaterCore(); c2.enter(G.x, 0.7, 1.0);
  for (let i = 0; i < 20; i++) c2.stay(G.x + 0.1 * i, 0.7, 1.0);
  t('E2-13 stay walk-in once, graze never', !e.ok && rejAfterInvalid === 1 && st.ok && !st2.ok
    && c.acceptedCount === 1 && c2.acceptedCount === 0 && c2.progress01 === 0
    && c2.rejected.length === 1); }

// E2-14 static guard: write-site registry, no fake carrying, frozen MATCH.
{ const writeSites = (coreSrc.match(/WRITE-SITE:/g) || []).length;
  const coreWrites = (coreSrc.match(/_progress01\s*=[^=]/g) || []).length;
  const fixtureWrites = (fixture.match(/core\.progress01\s*=[^=]/g) || []).length
    + (fixture.match(/_progress01/g) || []).length;
  const sheepTeleport = (fixture.match(/sheep\.setWorldPosition/g) || []).length;
  const platformMove = (fixture.match(/platform\.setWorldPosition/g) || []).length;
  const noParent = !/platform\.addChild\(this\.sheep/.test(fixture)
    && !/sheep\.parent\s*=/.test(fixture) && !fixture.includes('Tween');
  const derivedUse = fixture.includes('core.waterY') && fixture.includes('core.gateOpen01')
    && fixture.includes('core.platformCenterY') && !/platform\.position\.y\s*\+=/.test(fixture);
  const sha = f => createHash('sha256').update(readFileSync(join(root, f))).digest('hex');
  const frozenOk = sha('project/assets/scripts/TopHitCore.ts')
      === '17b097eabaac9f9a9471cbb3d130dcd51a1b16a1e928980ea4d8eeb995a22d6b'
    && sha('project/assets/scripts/CrateP0Core.ts')
      === 'b4be2c0dc14c551fb8a3daeb0bdb4d6958817b273b7de65fb9fde60a951b832c'
    && sha('project/assets/scripts/CrateP0.ts')
      === 'be8b8f5b60b3931012b400bd4d645c17a033bc2a0c7325907dd9d484e594270a';
  t('E2-14 static guard+frozen MATCH', writeSites === 4 && coreWrites === 4
    && fixtureWrites === 0 && sheepTeleport === 1 && platformMove === 1
    && noParent && derivedUse && frozenOk,
    `writeSites=${writeSites} coreWrites=${coreWrites} fixtureWrites=${fixtureWrites} sheepTeleport=${sheepTeleport} platformMove=${platformMove}`); }

// E2-15 three full cycles logic (trigger->W2->reset) no residual.
{ const c = new WaterCore(); let ok = true;
  for (let i = 0; i < 3; i++) {
    ok &&= c.enter(G.x, 0.7, G.z).ok; driveToW2(c); ok &&= c.progress01 === 1;
    c.bumpGeneration(); c.resetWriteZero(); ok &&= c.progress01 === 0 && c.state === 'W1';
  }
  t('E2-15 three cycles clean', ok && c.acceptedCount === 3); }

// E2-16 marks crossing order follows waterY derived from progress01.
{ const c = new WaterCore(); c.enter(G.x, 0.7, G.z);
  const crossedAt = WATER_CONFIG.marksY.map(() => -1);
  for (let i = 0; i < 600 && c.progress01 < 1; i++) { c.tick(1 / 60);
    WATER_CONFIG.marksY.forEach((m, k) => { if (crossedAt[k] < 0 && c.waterY >= m) crossedAt[k] = c.progress01; }); }
  t('E2-16 marks order', crossedAt.every(v => v > 0 && v < 1)
    && crossedAt[0] < crossedAt[1] && crossedAt[1] < crossedAt[2],
    `crossedAt=${crossedAt.map(v => v.toFixed(3)).join(',')}`); }

// E2-17 fixture E3-prep markers (STANDBY/G/T/R/B/ENV/SCRIPTED/INVALID/export).
{ const markers = ['SCRIPTED-INPUT', 'RESET-STEP', 'RESET-ON-PLATFORM-INVALID',
    'PRECONDITIONS', 'STABLE-STAND', 'exportLog', 'KeyCode.KEY_G', 'KeyCode.KEY_T',
    'KeyCode.KEY_R', 'KeyCode.KEY_B', 'KeyCode.SPACE', 'ENV', 'TEST FIXTURE',
    'RESET-FAILED', 'INPUT-BLOCKED'];
  const missing = markers.filter(m => !fixture.includes(m));
  t('E2-17 fixture markers', missing.length === 0, `missing=${missing.join(',') || 'none'}`); }


// E2-18 R1 P0-01 gear visual model aligned with trigger zone (coords in config).
{ const g = WATER_CONFIG.gear;
  const aligned = g.visualX === g.x && g.visualZ === g.z
    && Math.abs(g.visualHalfX - 0.55) < 1e-9 && g.triggerHalfX >= g.visualHalfX
    && g.triggerHalfX <= 0.9 && g.validHalfX <= g.triggerHalfX + WATER_CONFIG.capsuleRadius;
  const fixtureUsesCfg = fixture.includes('G.visualX') && fixture.includes('G.visualZ')
    && !fixture.includes('-1.5');
  const c = new WaterCore();
  t('E2-18 gear visual/trigger aligned', aligned && fixtureUsesCfg
    && c.enter(g.visualX, 0.7, g.visualZ).ok
    && !new WaterCore().enter(g.x, 0.7, 1.0).ok
    && !new WaterCore().enter(g.x, 1.8, g.z).ok,
    `visual=(${g.visualX},${g.visualY},${g.visualZ}) trigger=(${g.x},0.8,${g.z})`);
}

// E2-19 R1 P0-02 stable stand unified判定 + frozen thresholds + negatives.
{ const top = WATER_CONFIG.platformHighTopY;
  const base = { contactNow: true, contactSec: 1.5, contactSteps: 90,
    playerVel: { x: 0.05, y: 0.02, z: 0 }, platformVelY: 0,
    sheepBottomY: top + 0.01, platformTopY: top,
    sheepX: WATER_CONFIG.platform.x, sheepZ: 0 };
  const good = checkStableStand(base);
  const neg = [
    ['gap-high', { ...base, sheepBottomY: top + 0.30 }],
    ['gap-low-penetrate', { ...base, sheepBottomY: top - 0.30 }],
    ['side-contact', { ...base, sheepX: WATER_CONFIG.platform.x + 1.35, sheepBottomY: top - 0.5 }],
    ['outside-support', { ...base, sheepX: WATER_CONFIG.platform.x + 1.15 }],
    ['steps-short', { ...base, contactSteps: 30 }],
    ['sec-short', { ...base, contactSec: 0.5 }],
    ['vert-vel-out', { ...base, playerVel: { x: 0, y: -1.5, z: 0 } }],
    ['horiz-vel-out', { ...base, playerVel: { x: 1.2, y: 0, z: 0 } }],
    ['no-contact', { ...base, contactNow: false }],
  ];
  const negOk = neg.every(([n, o]) => { const r = checkStableStand(o);
    return !r.ok && r.reasons.length > 0; });
  const pre = checkPlatformPreconditions({ ...base, progress01: 1,
    boardedNormally: true, readingsLogged: true });
  const preNeg = checkPlatformPreconditions({ ...base, progress01: 1,
    boardedNormally: true, readingsLogged: true, sheepBottomY: top + 0.30 });
  const unified = fixture.includes('checkStableStand') && fixture.includes('checkPlatformPreconditions')
    && coreSrc.includes('checkStableStand(o');
  const frozen = WATER_CONFIG.stableBottomGapMin === -0.08
    && WATER_CONFIG.stableBottomGapMax === 0.10
    && WATER_CONFIG.stableSupportMargin === 0.10
    && WATER_CONFIG.stableMinContactSteps === 60
    && WATER_CONFIG.stableVelTol === 0.35;
  t('E2-19 stable stand unified+frozen+negatives', good.ok && negOk && pre.ok
    && !preNeg.ok && unified && frozen,
    `neg=${neg.map(([n]) => n).join(',')}`);
}

// E2-20 R1 P0-03 reset safety: every check enters final判定, any fail => unsafe.
{ const base = { playerPos: { x: WATER_CONFIG.home.x, y: WATER_CONFIG.home.y, z: 0 },
    playerVel: { x: 0, y: 0, z: 0 }, playerAngVel: { x: 0, y: 0, z: 0 },
    groundContact: true, platformCenterY: WATER_CONFIG.platformLowTopY - WATER_CONFIG.platform.thickness / 2,
    progress01: 0, waterY: WATER_CONFIG.waterLowY, gateOpen01: 0,
    platformTopY: WATER_CONFIG.platformLowTopY, staleDiscarded: true,
    generation: 2, oldGeneration: 1, inputOpen: false };
  const good = checkResetSafety(base);
  const neg = [
    ['pos-x', { ...base, playerPos: { ...base.playerPos, x: base.playerPos.x + 1 } }],
    ['pos-y-fall', { ...base, playerPos: { ...base.playerPos, y: base.playerPos.y - 1 } }],
    ['pos-z', { ...base, playerPos: { ...base.playerPos, z: 1 } }],
    ['lin-vel', { ...base, playerVel: { x: 1, y: 0, z: 0 } }],
    ['ang-vel', { ...base, playerAngVel: { x: 0, y: 2, z: 0 } }],
    ['no-ground', { ...base, groundContact: false }],
    ['platform-not-w1', { ...base, platformCenterY: base.platformCenterY + 1 }],
    ['progress-not-zero', { ...base, progress01: 0.5 }],
    ['derived-mismatch', { ...base, waterY: 1.8 }],
    ['stale-not-discarded', { ...base, staleDiscarded: false }],
    ['input-open-early', { ...base, inputOpen: true }],
  ];
  const negOk = neg.every(([n, o]) => { const r = checkResetSafety(o);
    return !r.safe && r.failedChecks.length > 0; });
  const fixtureUses = fixture.includes('checkResetSafety')
    && fixture.includes('RESET-FAILED') && fixture.includes('getAngularVelocity');
  t('E2-20 reset safety all-checks', good.safe && good.failedChecks.length === 0
    && negOk && fixtureUses, `neg=${neg.map(([n]) => n).join(',')}`);
}

// E2-21 R2-1 real physics-step counting + non-finite rejection.
{ const counter = new ContactStepCounter();
  for (let i = 0; i < 59; i++) counter.onPhysicsStep(true);
  const at59 = counter.steps;
  counter.onPhysicsStep(true);
  const at60 = counter.steps;
  counter.onPhysicsStep(false); // contact interrupted: clear, no accumulation
  const afterBreak = counter.steps;
  for (let i = 0; i < 10; i++) counter.onPhysicsStep(true);
  const top = WATER_CONFIG.platformHighTopY;
  const base = { contactNow: true, contactSec: 1.5, contactSteps: 90,
    playerVel: { x: 0.05, y: 0.02, z: 0 }, platformVelY: 0,
    sheepBottomY: top + 0.01, platformTopY: top,
    sheepX: WATER_CONFIG.platform.x, sheepZ: 0 };
  const nonFinite = [
    { ...base, contactSec: NaN }, { ...base, contactSteps: NaN },
    { ...base, contactSteps: Infinity },
    { ...base, playerVel: { x: NaN, y: 0, z: 0 } },
    { ...base, playerVel: { x: 0, y: Infinity, z: 0 } },
    { ...base, platformVelY: NaN }, { ...base, sheepBottomY: NaN },
    { ...base, platformTopY: Infinity }, { ...base, sheepX: NaN },
    { ...base, sheepZ: -Infinity },
  ];
  const nfOk = nonFinite.every(o => { const r = checkStableStand(o);
    return !r.ok && r.reasons.includes('NON-FINITE-READING'); });
  const preNf = checkPlatformPreconditions({ ...base, progress01: 1,
    boardedNormally: true, readingsLogged: true, sheepX: NaN });
  // Static source proof: steps increment ONLY in the manual physics-step
  // path, never from render update() counting.
  const manualStep = fixture.includes('autoSimulation = false')
    && fixture.includes('onPhysicsStep') && fixture.includes('.step(')
    && !fixture.includes('platformContactSteps++');
  t('E2-21 physics-step counting+non-finite', at59 === 59 && at60 === 60
    && afterBreak === 0 && counter.steps === 10 && nfOk && !preNf.ok
    && manualStep, `at59=${at59} at60=${at60} afterBreak=${afterBreak} nf=${nonFinite.length}`);
}

// E2-22 R2-2 real stuck check enters Reset safety判定.
{ const home = { x: WATER_CONFIG.home.x, y: WATER_CONFIG.home.y, z: 0 };
  const platLowCenterY = WATER_CONFIG.platformLowTopY - WATER_CONFIG.platform.thickness / 2;
  const normal = checkStuck(home, platLowCenterY);
  // Player centre embedded inside DockStep solid (x2.2, top0.7): stuck.
  const embedded = checkStuck({ x: 2.2, y: 0.35, z: 0 }, platLowCenterY);
  // Capsule side pushed into HighLedge wall (x edge 5.6) below its top.
  const walled = checkStuck({ x: 5.45, y: 0.7, z: 0 }, platLowCenterY);
  const nanStuck = checkStuck({ x: NaN, y: 0.7, z: 0 }, platLowCenterY);
  const base = { playerPos: home, playerVel: { x: 0, y: 0, z: 0 },
    playerAngVel: { x: 0, y: 0, z: 0 }, groundContact: true,
    platformCenterY: platLowCenterY, progress01: 0,
    waterY: WATER_CONFIG.waterLowY, gateOpen01: 0,
    platformTopY: WATER_CONFIG.platformLowTopY, staleDiscarded: true,
    generation: 2, oldGeneration: 1, inputOpen: false,
    stuck: normal.stuck, stuckDetail: normal.detail };
  const good = checkResetSafety(base);
  const stuckFail = checkResetSafety({ ...base, stuck: true, stuckDetail: 'DockStep' });
  const nanFail = checkResetSafety({ ...base,
    playerVel: { x: NaN, y: 0, z: 0 } });
  const fixtureUses = fixture.includes('checkStuck')
    && fixture.includes('stuck:') && !fixture.includes('no penetration/stuck');
  t('E2-22 stuck check in reset safety', !normal.stuck && embedded.stuck
    && walled.stuck && nanStuck.stuck && good.safe && !stuckFail.safe
    && stuckFail.failedChecks.includes('STUCK') && !nanFail.safe
    && fixtureUses && SCENE_SOLIDS.length >= 5,
    `normal=${normal.detail} embedded=${embedded.detail} walled=${walled.detail}`);
}

// E2-23 R3 manual-step pipeline (E3 2026-12-23 AUTO-TIMEOUT regression):
// autoSimulation=false step() alone neither dispatches contact events
// nor syncs node transforms (repo report 110); sheep node stayed at
// HOME and auto chain timed out. Per physics step the fixture must run
// syncSceneToPhysics -> step(fixed,fixed,1) -> emitEvents ->
// syncAfterEvents, with pre-step logic (auto keys + movement velocity)
// BEFORE stepping, and timeout/sample diagnostics must carry sheep
// pos/vel/physicsStepTotal so a stall is diagnosable from one log.
{ const stepBody = fixture.slice(fixture.indexOf('private stepPhysics'),
    fixture.indexOf('update(dt: number)'));
  const iSync = stepBody.indexOf('syncSceneToPhysics');
  const iStep = stepBody.indexOf('ps.step(fixed, fixed, 1)');
  const iEmit = stepBody.indexOf('emitEvents');
  const iAfter = stepBody.indexOf('syncAfterEvents');
  const orderOk = iSync >= 0 && iStep > iSync && iEmit > iStep && iAfter > iEmit;
  const updateBody = fixture.slice(fixture.indexOf('update(dt: number)'));
  const preStepOk = updateBody.indexOf('this.autoStep()') >= 0
    && updateBody.indexOf('this.autoStep()') < updateBody.indexOf('this.stepPhysics(dt)')
    && updateBody.indexOf('setLinearVelocity') < updateBody.indexOf('this.stepPhysics(dt)');
  const diagOk = fixture.includes('AUTO-TIMEOUT')
    && /AUTO-TIMEOUT[\s\S]{0,400}physicsStepTotal/.test(fixture)
    && /AUTO-TIMEOUT[\s\S]{0,400}sheep=/.test(fixture)
    && fixture.includes('this.autoActive ||');
  // R4: syncAfterEvents is NOT a public 3.8.6 API (E3 log undefined);
  // required gate = step/syncSceneToPhysics/emitEvents only, syncAfter
  // optional typeof-guarded call (old adapter precedent).
  const gateBody = fixture.slice(fixture.indexOf('this.manualStepOk ='),
    fixture.indexOf('if (!this.manualStepOk)'));
  const apiGateOk = gateBody.includes("typeof ps.step === 'function'")
    && gateBody.includes("typeof ps.syncSceneToPhysics === 'function'")
    && gateBody.includes("typeof ps.emitEvents === 'function'")
    && !gateBody.includes('syncAfterEvents')
    && stepBody.includes("typeof ps.syncAfterEvents === 'function'");
  t('E2-23 manual-step pipeline+diagnostics', orderOk && preStepOk && diagOk && apiGateOk,
    `order=${orderOk} preStep=${preStepOk} diag=${diagOk} apiGate=${apiGateOk}`);
}

// E2-24 R4 E3-failure regressions (2026-12-23 R3包亲测): (1) manual-step
// gate must not require non-public syncAfterEvents; (2) Reset wait must
// poll until ground contact AND velocities inside the SAME safety
// thresholds (lin<0.35, vy>-0.5, ang<0.35), bounded by physics steps,
// never relax thresholds or force-unlock on timeout; (3) REPEAT reject
// log dedupe per entry + heartbeat summary (no 4000-line flood, no lost
// evidence), AUTO parks west outside trigger before wait-w2.
{ const c = new WaterCore(); c.enter(G.x, 0.7, G.z);
  for (let i = 0; i < 130; i++) c.stay(G.x, 0.7, G.z);
  const repeatLogged = c.events.filter(e => e.startsWith('REJECT REPEAT')).length;
  const heartbeats = c.events.filter(e => e.includes('REJECT-SUMMARY heartbeat')).length;
  const suppressed = c.repeatSuppressedTotal;
  c.exit();
  const exitSummary = c.events.some(e => e.includes('REJECT-SUMMARY exit'));
  c.enter(G.x, 0.7, G.z); // new entry: first repeat recorded again
  const repeatLogged2 = c.events.filter(e => e.startsWith('REJECT REPEAT')).length;
  const dedupeOk = repeatLogged === 1 && heartbeats === 2 && suppressed === 129
    && exitSummary && repeatLogged2 === 2 && c.acceptedCount === 1;
  const settleOk = fixture.includes('resetSettled')
    && fixture.includes('Math.hypot(v.x, v.y, v.z) < 0.35')
    && fixture.includes('v.y > -0.5')
    && fixture.includes('resetWaitMaxSteps = 45')
    && fixture.includes('physicsStepTotal - this.resetWaitStartStep');
  const parkOk = fixture.includes("'park-west'")
    && fixture.includes('G.x - 1.6');
  t('E2-24 R4 gate/settle/dedupe/park', dedupeOk && settleOk && parkOk,
    `repeatLogged=${repeatLogged} heartbeats=${heartbeats} suppressed=${suppressed} exitSummary=${exitSummary} settle=${settleOk} park=${parkOk}`);
}

// E2-25 R5 E3 regressions (2026-12-23 R4包亲测 af82): (1) SAMPLE every
// 0.5s while standing still on raised platform = 151 lines flood; gate
// must heartbeat 5s when stationary, 0.5s while moving/transition,
// immediate on state-key change, and STOP after halted/done (evidence
// retained via suppressed count). (2) 3rd Reset-on-platform teleport
// intermittently did not reach Bullet (sheep stayed x=4.414, fell with
// platform, RESET-FAILED POS-X): teleport must syncSceneToPhysics
// immediately in the same synchronous block, log before/after/sync,
// first-step check, and bounded retry (<=2) inside the SAME 45-step
// wait if still far from HOME; safety thresholds unchanged fail-closed.
{ const g = new SampleGate(); let emitted = 0;
  // stationary W2 contact for 30s at 60fps polling: ~1 + 30/5 = 7
  for (let ms = 0; ms <= 30000; ms += 16.7)
    if (g.shouldSample(ms, 'W2|contact|stable|still', true, false, 5000)) emitted++;
  const stillOk = emitted >= 5 && emitted <= 9 && g.suppressed > 1000;
  const g2 = new SampleGate(); let moving = 0;
  for (let ms = 0; ms <= 10000; ms += 16.7)
    if (g2.shouldSample(ms, 'TRANSITION|contact|rising', true, false, 500)) moving++;
  const movingOk = moving >= 18 && moving <= 23;
  const g3 = new SampleGate();
  const first = g3.shouldSample(0, 'A', true, false, 5000);
  const sameKeySoon = g3.shouldSample(100, 'A', true, false, 5000);
  const keyChange = g3.shouldSample(200, 'B', true, false, 5000);
  const halted = g3.shouldSample(10000, 'C', true, true, 500);
  const inactive = g3.shouldSample(20000, 'C', false, false, 500);
  const gateOk = first && !sameKeySoon && keyChange && !halted && !inactive;
  const teleportOk = fixture.includes('teleportSheepHome')
    && fixture.includes('RESET-TELEPORT-SYNC')
    && fixture.includes('RESET-TELEPORT-RETRY')
    && fixture.includes('RESET-TELEPORT-CHECK')
    && /teleportSheepHome[\s\S]{0,900}syncSceneToPhysics/.test(fixture)
    && fixture.includes('resetTeleportRetries < 2')
    && (fixture.match(/sheep\.setWorldPosition/g) || []).length === 1;
  const sampleWired = fixture.includes('SampleGate')
    && fixture.includes('suppressedSamples=')
    && fixture.includes('this.resetHalted || this.done');
  t('E2-25 R5 sample-gate+teleport-sync-retry', stillOk && movingOk && gateOk
    && teleportOk && sampleWired,
    `stillEmitted=${emitted} suppressed=${g.suppressed} moving=${moving} gate=${gateOk} teleport=${teleportOk} sampleWired=${sampleWired}`);
}


// E2-26 R6 Reset wait bound = REAL physics steps in manual mode.
// Simulate render Hz vs 60Hz physics desync frame by frame: render
// frames reaching 45 must NOT finish while physics steps <45 and not
// settled (120Hz: ~22 steps, 240Hz: ~11 steps at frame 45).
{ const sim = (renderHz, settleAtStep) => {
    let steps = 0, acc = 0, finishedAt = null;
    for (let frame = 1; frame <= renderHz * 2; frame++) {
      acc += 60 / renderHz;
      while (acc >= 1) { acc -= 1; steps++; }
      const d = resetWaitDecision({ manualStepOk: true, waitedSteps: steps,
        waitedFrames: frame, settled: settleAtStep !== null && steps >= settleAtStep });
      if (d.finish) { finishedAt = { frame, steps, reason: d.reason }; break; }
    }
    return finishedAt;
  };
  const f60 = sim(60, null), f120 = sim(120, null), f240 = sim(240, null);
  const early = sim(120, 2);
  const at45frames120 = resetWaitDecision({ manualStepOk: true, waitedSteps: 22,
    waitedFrames: 45, settled: false });
  const fallback = resetWaitDecision({ manualStepOk: false, waitedSteps: 0,
    waitedFrames: 45, settled: false });
  const fallbackEarly = resetWaitDecision({ manualStepOk: false, waitedSteps: 0,
    waitedFrames: 2, settled: true });
  const wired = fixture.includes('resetWaitDecision')
    && !fixture.includes('this.resetWaitFrames === 0')
    && fixture.includes('resetWaitActive');
  t('E2-26 R6 reset wait real physics steps 60/120/240Hz',
    f60.steps === 45 && f120.steps === 45 && f240.steps === 45
    && f120.frame >= 89 && f240.frame >= 179
    && early.steps === 2 && !at45frames120.finish
    && fallback.finish && fallbackEarly.finish && wired,
    `60Hz=${JSON.stringify(f60)} 120Hz=${JSON.stringify(f120)} 240Hz=${JSON.stringify(f240)} early=${JSON.stringify(early)}`);
}

// E2-27 R6 gear mechanical sound: gate logic + real resource + wiring.
// E2 proves trigger condition/anti-overlap/resource guard only; real
// audible playback is E3 (human ear), never claimed from E2.
{ const gate = new GearSoundGate(600);
  const noLoad = gate.tryPlay(0, false);
  const first = gate.tryPlay(0, true);
  const overlap = gate.tryPlay(200, true);
  const afterEnd = gate.tryPlay(700, true);
  gate.clear();
  const afterReset = gate.tryPlay(750, true);
  const wavPath = join(root, 'project/assets/resources/audio/gear-mechanical.wav');
  const wavOk = existsSync(wavPath) && (() => { const b = readFileSync(wavPath);
    return b.length > 10000 && b.toString('ascii', 0, 4) === 'RIFF'
      && b.toString('ascii', 8, 12) === 'WAVE'; })();
  const metaOk = existsSync(wavPath + '.meta');
  const acceptedBlock = fixture.slice(fixture.indexOf('acceptedCount > before'),
    fixture.indexOf('private onTrigExit'));
  const wired = acceptedBlock.includes('playGearSound')
    && fixture.includes("resources.load('audio/gear-mechanical'")
    && fixture.includes('AUDIO-LOAD-OK') && fixture.includes('AUDIO-LOAD-FAIL')
    && fixture.includes('AUDIO-PLAY') && fixture.includes('AudioSource')
    && !/onTrigEnter[\s\S]{0,120}playGearSound/.test(fixture);
  // negative paths in core: graze/repeat never increase acceptedCount,
  // so the accepted-only sound hook can never fire for them.
  const c = new WaterCore(); c.enter(G.x, 0.7, 1.0);
  const grazeAccepted = c.acceptedCount;
  c.exit(); c.enter(G.x, 0.7, G.z); const acc1 = c.acceptedCount;
  c.stay(G.x, 0.7, G.z); c.requestInflow('repeat');
  t('E2-27 R6 gear sound gate+resource+wiring',
    !noLoad.ok && first.ok && !overlap.ok && afterEnd.ok && afterReset.ok
    && wavOk && metaOk && wired && grazeAccepted === 0 && acc1 === 1
    && c.acceptedCount === 1,
    `noLoad=${noLoad.reason} overlap=${overlap.reason} wav=${wavOk} meta=${metaOk} wired=${wired}`);
}

console.log(`E2 RESULT ${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
