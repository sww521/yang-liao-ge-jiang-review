// Static checks (E1): structure, isolation, discipline. Not Creator proof.
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
let pass = 0, fail = 0;
const ok = (n, c, e = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n} ${c ? '' : e}`); };
const root = new URL('..', import.meta.url).pathname;
const read = p => readFileSync(join(root, p), 'utf8');
const walk = d => readdirSync(join(root, d), { withFileTypes: true })
  .flatMap(e => e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]);
const tsFiles = walk('assets/scripts').filter(f => f.endsWith('.ts'));
ok('all scripts have .meta imported=false', tsFiles.every(f =>
  existsSync(join(root, f + '.meta')) && JSON.parse(read(f + '.meta')).imported === false));
const uuids = tsFiles.map(f => JSON.parse(read(f + '.meta')).uuid);
ok('script uuids unique', new Set(uuids).size === uuids.length);
const scene = JSON.parse(read('assets/scenes/MotionFixture.scene'));
ok('scene parses, named MotionFixture', scene[0]._name === 'MotionFixture');
const mainMeta = JSON.parse(read('assets/scripts/fixture/FixtureMain.ts.meta'));
const keys = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const compress = u => { const h = u.replace(/-/g, ''); let o = h.slice(0, 5);
  for (let i = 5; i < h.length; i += 3) { const v = parseInt(h.slice(i, i + 3), 16);
    o += keys[v >> 6] + keys[v & 63]; } return o; };
ok('scene mounts FixtureMain by compressed uuid',
  scene.some(o => o.__type__ === compress(mainMeta.uuid)));
const pkg = JSON.parse(read('package.json'));
ok('package.json Creator 3.8.6', pkg.creator.version === '3.8.6');
const all = tsFiles.map(read).join('\n');
const code = all.replace(/\/\/.*$/gm, '');
ok('no YLJ-001/YLJ-006/formal asset references in code',
  !/fluffy|SheepAnimController|resources\.load|Level1RingIsland/.test(code));
ok('ExternalForceSource holds no rigidbody writes',
  !/setLinearVelocity|applyImpulse|applyForce/.test(
    read('assets/scripts/forces/ExternalForceSource.ts').replace(/\/\/.*$/gm, '')));
ok('MotionA overwrites per render frame, no retention channel',
  /onRenderFrame/.test(read('assets/scripts/motion/MotionA.ts'))
  && !/extVel|decay/.test(read('assets/scripts/motion/MotionA.ts')));
ok('only FixtureMain/TestBox/Platform touch cc physics writes',
  tsFiles.filter(f => /\.setLinearVelocity\(|\.applyForce\(/.test(read(f).replace(/\/\/.*$/gm, '')))
    .every(f => /FixtureMain|TestBox|KinematicPlatform/.test(f)));
ok('manual stepping + autoSimulation off declared',
  /autoSimulation = false/.test(read('assets/scripts/fixture/FixtureMain.ts'))
  && /ps\?\.step\(/.test(read('assets/scripts/fixture/FixtureMain.ts')));
ok('UNVERIFIED markers present for API capabilities',
  (read('assets/scripts/fixture/ApiProbe.ts').match(/UNVERIFIED/g) || []).length >= 3);
ok('braces balanced in every ts file', tsFiles.every(f => {
  const t = read(f); return (t.match(/{/g) || []).length === (t.match(/}/g) || []).length;
}));

ok('R1 start gate standby/Enter/abort in FixtureMain',
  /STANDBY/.test(read('assets/scripts/fixture/FixtureMain.ts'))
  && /KeyCode\.ENTER/.test(read('assets/scripts/fixture/FixtureMain.ts'))
  && /recorder\.abort/.test(read('assets/scripts/fixture/FixtureMain.ts')));
ok('R1 wall45 + platformY variants defined',
  /wall45/.test(read('assets/scripts/fixture/TestDefinitions.ts'))
  && /platformY-vertical/.test(read('assets/scripts/fixture/TestDefinitions.ts')));
ok('manual stepping equivalence UNVERIFIED documented',
  /UNVERIFIED/.test(read('assets/scripts/fixture/FixtureMain.ts')));
// L1-R2: char RigidBody before CapsuleCollider; wall timer per-job; R queue 54.
const fm = read('assets/scripts/fixture/FixtureMain.ts');
ok('R2 char RB before capsule', fm.indexOf("this.charRb = this.char.addComponent(RigidBody)")
  < fm.indexOf("const cap = this.char.addComponent(CapsuleCollider)"));
ok('R2 wall input uses jobRenderFrame reset in startJob',
  /jobRenderFrame \/ job\.l1\.m8\.fps < 2/.test(fm) && /this\.jobRenderFrame = 0/.test(fm));
ok('R2 queue key R + bodyEvidence readback', /KEY_R/.test(fm) && /bodyEvidence/.test(fm));
ok('R3 probe queue T + drive modes + free skip', /KEY_T/.test(fm) && /probe-free/.test(fm)
  && /driveMode/.test(read('assets/scripts/platform/KinematicPlatform.ts')));
ok('R4 supportVel wiring A/B + tracker + sampling',
  /onRenderFrame\(input, this\.vel\(\), gA, this\.supportVel\)/.test(fm)
  && /stepForce\(input, this\.vel\(\), grounded, continuous, this\.supportVel\)/.test(fm)
  && /updateSupport\(\)/.test(fm) && /supportEvidence: this\.supportInfo\.evidence/.test(fm)
  && /class SupportTracker/.test(read('assets/scripts/l1/L1Core.ts')));
ok('R4 no hardcoded profile speed in MotionA/B',
  !/1\.2/.test(read('assets/scripts/motion/MotionA.ts'))
  && !/1\.2/.test(read('assets/scripts/motion/MotionB.ts')));
ok('R4-E3 U queue 30 runs cells', /KEY_U/.test(fm) && /startR4E3Queue/.test(fm)
  && /L1-M7-002/.test(fm) && /L1-M7-003/.test(fm) && /jumpInput/.test(fm));
ok('R5 reset isolation + event attribution wiring',
  /RESET_SEPARATION_TARGET/.test(fm) && /drainInterRun/.test(fm)
  && /phase: 'reset'/.test(fm) && /phase: 'formal'/.test(fm)
  && !/this\.eventSeq = 0/.test(fm)
  && /platNode\.setPosition\(0, 0\.2, 0\)/.test(fm));
ok('R5 pseudo guard + unavailable fields + relVel redefined',
  /pseudoVelocity\(this\.rbVel3/.test(fm)
  && /penetrationMm: 'UNAVAILABLE'/.test(fm)
  && /contacts: 'UNAVAILABLE'/.test(fm)
  && !/group: 'PROP'/.test(fm));
ok('R5 storage get/keys + backup key Y + matrix queue V',
  /get: \(k\) => sys\.localStorage\.getItem/.test(fm)
  && /KEY_Y/.test(fm) && /KEY_V/.test(fm) && /startMatrixQueue/.test(fm) && /KEY_J/.test(fm) && /startM7FixQueue/.test(fm) && /evaluateSupportGuard/.test(fm)
  && /frameStep11: true/.test(fm) && /planFrameSteps/.test(fm) && /validateFrameStep11/.test(fm)
  && /backupHistory/.test(read('assets/scripts/core/Metrics.ts')));
ok('R5 frozen support constants unchanged in L1Core',
  /SUPPORT_N = 2, SUPPORT_M = 2/.test(read('assets/scripts/l1/L1Core.ts'))
  && /CONTACT_GAP_MIN = -0\.03, CONTACT_GAP_MAX = 0\.02/.test(read('assets/scripts/l1/L1Core.ts'))
  && /PSEUDO_VEL_TOLERANCE = 0\.02/.test(read('assets/scripts/l1/L1Core.ts')));
ok('R26 export-confirm + isolation-chain + boundary wiring',
  /confirmExportSaved/.test(read('assets/scripts/core/Metrics.ts'))
  && /judgeResetIsolation/.test(read('assets/scripts/l1/L1Core.ts'))
  && /boundaryConverged/.test(read('assets/scripts/l1/L1Core.ts'))
  && /UNVERIFIED-boundary-unproven/.test(fm)
  && /VERIFIED_ID_SOURCES/.test(read('assets/scripts/l1/L1Core.ts')));
ok('R26R2 credential binding + frozen isolation gates wiring',
  /sha256Hex/.test(read('assets/scripts/core/Metrics.ts'))
  && /batchId required/.test(read('assets/scripts/core/Metrics.ts'))
  && /changed since backup/.test(read('assets/scripts/core/Metrics.ts'))
  && /below frozen/.test(read('assets/scripts/l1/L1Core.ts'))
  && /RESET_ISOLATION_STEPS = 2/.test(read('assets/scripts/l1/L1Core.ts'))
  && /RESET_MIN_SEPARATION = 0\.50/.test(read('assets/scripts/l1/L1Core.ts')));
ok('R22 saved-artifact independent verification wiring',
  /saveAndVerifyBackup/.test(read('assets/scripts/core/Metrics.ts'))
  && /verifyManualBackupArtifact/.test(read('assets/scripts/core/Metrics.ts'))
  && /confirmBackupSaved alone cannot authorise/.test(read('assets/scripts/core/Metrics.ts'))
  && /memory SHA256 alone cannot authorise eviction/.test(read('assets/scripts/core/Metrics.ts'))
  && /MANUAL flow/.test(read('assets/scripts/fixture/FixtureMain.ts')));
ok('R23 storage E3 probe W wiring + dedicated namespace',
  /KEY_W/.test(fm) && /runStorageE3Probe/.test(fm)
  && /e3store-/.test(read('assets/scripts/fixture/StorageE3Probe.ts'))
  && /E3-HISTORY-UNCHANGED/.test(read('assets/scripts/fixture/StorageE3Probe.ts')));
ok('R23R1 residual cleanup verification + postDeleteReadFail wiring',
  /E3-RESIDUAL-CLEANUP/.test(read('assets/scripts/fixture/StorageE3Probe.ts'))
  && /clearNsVerified/.test(read('assets/scripts/fixture/StorageE3Probe.ts'))
  && /postDeleteReadFail/.test(read('assets/scripts/fixture/StorageE3Probe.ts'))
  && /failGetAfterRemoveKey/.test(read('assets/scripts/fixture/StorageE3Probe.ts')));
ok('R23 final M1 end-log semantics + O1 enumeration audit wiring',
  /storageE3EndSummary\(r\.rows\)/.test(fm)
  && !/residualRemoved/.test(fm)
  && /residualOrUnknown/.test(read('assets/scripts/fixture/StorageE3Probe.ts'))
  && /historyEnumerationAnomalies/.test(read('assets/scripts/fixture/StorageE3Probe.ts'))
  && /historySnapshotComplete/.test(read('assets/scripts/fixture/StorageE3Probe.ts')));
ok('P9 friction runtime readback wiring FixtureMain->StepSample->judge',
  /frictionReadback/.test(read('assets/scripts/fixture/FixtureMain.ts'))
  && /collider\.sharedMaterial\.friction/.test(read('assets/scripts/fixture/FixtureMain.ts'))
  && /frictionReadback/.test(read('assets/scripts/l1/L1Core.ts'))
  && /massSource/.test(read('assets/scripts/fixture/FixtureMain.ts')));
ok('ITEM1 guard gate fix wiring: evaluate always, 3 semantics, fields',
  /evaluateSupportGuard\(supportId/.test(read('assets/scripts/fixture/FixtureMain.ts'))
  && !/supportId\s*\?\s*guardSupportVel/.test(read('assets/scripts/fixture/FixtureMain.ts'))
  && /no-support-gate/.test(read('assets/scripts/l1/L1Core.ts'))
  && /guardEvaluated/.test(read('assets/scripts/fixture/FixtureMain.ts'))
  && /supportVelWriteBlockedBy/.test(read('assets/scripts/fixture/FixtureMain.ts'))
  && /captureStep: this\.step/.test(read('assets/scripts/fixture/FixtureMain.ts')));
ok('ITEM1 isolation differential + sync readback wiring',
  /emitSecondNewEvents/.test(read('assets/scripts/fixture/FixtureMain.ts'))
  && /syncReadback/.test(read('assets/scripts/fixture/FixtureMain.ts'))
  && /converged:/.test(read('assets/scripts/fixture/FixtureMain.ts')));
ok('ITEM1-FIX guard/isolation judge wiring retained',
  /validateGuardEventsAgainstSamples/.test(read('assets/scripts/l1/L1Core.ts'))
  && /emitSecond.emit === 'called'/.test(read('assets/scripts/fixture/FixtureMain.ts'))
  && read('assets/scripts/l1/L1Core.ts').includes('syncReadback missing (mandatory)'));
{ // J queue 12-run ruling: parse actual group spec from FixtureMain
  const fmJ = read('assets/scripts/fixture/FixtureMain.ts');
  const seg = fmJ.slice(fmJ.indexOf('private startM7FixQueue'), fmJ.indexOf('private startQueue'));
  const spec = [...seg.matchAll(/arch: '([AB])', cellId: '([^']+)', repeats: (\d+), extra: \{([^}]*)\}/g)]
    .map(m => ({ arch: m[1], cellId: m[2], repeats: +m[3], extra: m[4] }));
  const total = spec.reduce((a, g) => a + g.repeats, 0);
  ok('ITEM1 J queue spec 2+2+2+3+3=12 generated and validated in code',
    spec.length === 5 && total === 12
    && spec[0].arch === 'A' && spec[0].cellId === 'L1-M7-001-frame11' && spec[0].repeats === 2 && /frameStep11/.test(spec[0].extra) && !/timeline/.test(spec[0].extra)
    && spec[1].arch === 'A' && spec[1].cellId === 'L1-M7-001-timeline' && spec[1].repeats === 2 && /timeline/.test(spec[1].extra) && !/frameStep11/.test(spec[1].extra)
    && spec[2].arch === 'B' && spec[2].cellId === 'L1-M7-001-timeline' && spec[2].repeats === 2 && /timeline/.test(spec[2].extra) && !/frameStep11/.test(spec[2].extra)
    && spec[3].arch === 'A' && spec[3].cellId === 'L1-M7-001' && spec[3].repeats === 3
    && spec[4].arch === 'B' && spec[4].cellId === 'L1-M7-001' && spec[4].repeats === 3
    && /queue\.length !== 12/.test(seg) && !/grouped=15/.test(seg),
    JSON.stringify(spec));
}

ok('ITEM1 multi gate only on timeline:true, frame11 suffix stripped',
  /opts\.timeline === true/.test(read('assets/scripts/l1/L1Core.ts'))
  && !read('assets/scripts/l1/L1Core.ts').includes("endsWith('-timeline')")
  && /timeline\|frame11/.test(read('assets/scripts/l1/L1Core.ts'))
  && /timeline: r\.header\.l1\?\.timeline === true/.test(read('tools/l1-judge.mjs')));

ok('R43 S3 baseline is S2 end, frame11 event judged offline',
  /s2LastAfter/.test(read('assets/scripts/fixture/FixtureMain.ts'))
  && !read('assets/scripts/fixture/FixtureMain.ts').includes(
    'syncReadback({ ...RESET_SEPARATION_TARGET },\n          { x: 0, y: 0.2, z: 0 })')
  && /s3VsS2EndErr/.test(read('assets/scripts/l1/L1Core.ts'))
  && /validateFrameStep11Event/.test(read('assets/scripts/l1/L1Core.ts'))
  && /frameStep11Events: r\.events\.filter/.test(read('tools/l1-judge.mjs'))
  && /kind: 'frame-step-11-check', runId:/.test(read('assets/scripts/fixture/FixtureMain.ts')));

ok('R43 frame11 identity x marker dual check, raw marker passed offline',
  /frame11Identity = String\(cellId\)/.test(read('assets/scripts/l1/L1Core.ts'))
  && /endsWith\('-frame11'\)/.test(read('assets/scripts/l1/L1Core.ts'))
  && /frame11Identity && opts\.frameStep11 !== true/.test(read('assets/scripts/l1/L1Core.ts'))
  && /!frame11Identity && opts\.frameStep11 === true/.test(read('assets/scripts/l1/L1Core.ts'))
  && /if \(frame11Identity\) \{/.test(read('assets/scripts/l1/L1Core.ts'))
  && /frameStep11: r\.header\.l1\?\.frameStep11,/.test(read('tools/l1-judge.mjs'))
  && !/frameStep11: r\.header\.l1\?\.frameStep11 === true/.test(read('tools/l1-judge.mjs')));

// P9 static assignment check: single reusable logic for positive + negatives (R1).
function checkP9Assignment(f) {
  const assigns = [...f.matchAll(/(\w+)\.sharedMaterial = charMaterial/g)];
  const reasons = [];
  if (assigns.length !== 1) reasons.push(`missing-character-assignment: count=${assigns.length}`);
  else if (assigns[0][1] !== 'cap') reasons.push(`wrong-collider-target: ${assigns[0][1]}`);
  if (!/charMaterial\.friction = 0\.5/.test(f)) reasons.push('friction!=0.5');
  if (!/charMaterial\.restitution = 0\.1/.test(f)) reasons.push('restitution!=0.1');
  if (/rollingFriction|spinningFriction/.test(f)) reasons.push('rolling/spinning set');
  if (!/KEY_P\) this\.startP9Queue/.test(f)) reasons.push('P queue missing');
  if (!/queue\.length !== 9/.test(f)) reasons.push('queue!=9');
  return { ok: reasons.length === 0, reasons };
}
{
  const f = read('assets/scripts/fixture/FixtureMain.ts');
  const pos = checkP9Assignment(f);
  console.log(`P9-STATIC positive: ok=${pos.ok} reasons=[${pos.reasons.join(';')}]`);
  ok('P9 candidate A assignment on character cap only, P queue 3+3+3=9', pos.ok, pos.reasons.join(';'));
  // Negative A: delete character assignment -> same logic must fail.
  const negA = checkP9Assignment(f.replace('cap.sharedMaterial = charMaterial;', ''));
  console.log(`P9-STATIC negative-A missing-character-assignment: ok=${negA.ok} reasons=[${negA.reasons.join(';')}]`);
  ok('P9 negative A deleted assignment intercepted', !negA.ok
    && negA.reasons.some(r => r.startsWith('missing-character-assignment')), JSON.stringify(negA));
  // Negative B: retarget to non-character collider -> same logic must fail.
  const negB = checkP9Assignment(f.replace('cap.sharedMaterial = charMaterial;',
    'groundCol.sharedMaterial = charMaterial;'));
  console.log(`P9-STATIC negative-B wrong-collider-target: ok=${negB.ok} reasons=[${negB.reasons.join(';')}]`);
  ok('P9 negative B wrong collider intercepted', !negB.ok
    && negB.reasons.some(r => r.startsWith('wrong-collider-target')), JSON.stringify(negB));
}

{ // Report48 resample Q queue 24 + guard candidate defaults frozen
  const f = read('assets/scripts/fixture/FixtureMain.ts');
  const core = read('assets/scripts/l1/L1Core.ts');
  ok('RESAMPLE Q queue 24 groups frame11+timeline',
    /KEY_Q\) this\.startResampleQueue/.test(f)
    && /queue\.length !== 24/.test(f)
    && /L1-M1-001-frame11/.test(f) && /L1-M1-001-timeline/.test(f)
    && /frame11/.test(f) && /L1-M7-002/.test(f) && /L1-M7-003/.test(f));
  ok('R63 guard defaults frozen 0.10/vmax+1.0, candidates injection only',
    /GUARD_WINDOW_LINE = 0\.10/.test(core) && /GUARD_MAG_MARGIN = 1\.0/.test(core) && /windowLine = GUARD_WINDOW_LINE, magMargin = GUARD_MAG_MARGIN/.test(core)
    && !/guardSupportVel\([^)]*,[^)]*,[^)]*,/.test(f));
}

{ const f=read('assets/scripts/fixture/FixtureMain.ts');
  ok('R51 jump alignment + G single retest queue', /decideJumpDelivery/.test(f)&&/JUMP-DELIVERY/.test(f)&&/KEY_G\) this\.startM7003RetestQueue/.test(f)&&/queue=1/.test(f));
}
{ const f=read('assets/scripts/fixture/FixtureMain.ts');
  const core=read('assets/scripts/l1/L1Core.ts');
  ok('R56 A sentinel real dispatch wiring', /InterRunSentinelTarget/.test(f)
    && /judgeInterRunBoundary/.test(f) && /sentinel: true/.test(f)
    && /SENTINEL_PROBE = 8/.test(f));
  ok('R63 B tolerance 0.02 wired + carry filter', /PSEUDO_VEL_TOLERANCE = 0\.02/.test(core)
    && /judgePseudoVelTolerance/.test(core));
  ok('R56 C guard full export no 20 cap + chain', !/supportGuardEventsEmitted < 20/.test(f)
    && /guardEventHash/.test(f) && /guardChainHead/.test(f));
  ok('R56 D gap queue H 6 runs', /KEY_H\) this\.startM7GapQueue/.test(f)
    && /m7001StartY\(\)/.test(f) && /queue\.length !== 6/.test(f));
}
{
  const core=read('assets/scripts/l1/L1Core.ts');
  const judge=read('tools/l1-judge.mjs');
  ok('R57 D window in judgeCell main flow + JSONL wiring',
    /judgeM7001Window\(collisions/.test(core) && /m7001Window/.test(judge));
  ok('R57 B pseudoVel vector mandatory completeness',
    /!finite3\(x\.pseudoVel\)/.test(core));
  ok('R57 C summary five fields mandatory',
    /five summary fields mandatory/.test(core)
    && /guard summary guardChainHead missing/.test(core));
}
{ const f=read('assets/scripts/fixture/FixtureMain.ts');
  const core=read('assets/scripts/l1/L1Core.ts');
  ok('R59 sentinel lifecycle no toggle, pair+drain wiring',
    !/sentinelOverlapping = !/.test(f) && /runSentinelLifecycle\(driver\)/.test(f)
    && /runSentinelLifecycle/.test(core) && /final drain/.test(core)
    && /SENTINEL_MAX_ATTEMPTS = 4/.test(core));
}
{ const f=read('assets/scripts/fixture/FixtureMain.ts');
  const core=read('assets/scripts/l1/L1Core.ts');
  ok('R61 bootstrap preflight wiring before inter-run',
    /runBootstrapDrain/.test(core) && /judgeBootstrap/.test(core)
    && /BOOTSTRAP_MAX_ATTEMPTS = 4/.test(core)
    && /phase: 'bootstrap'/.test(f) && /runBootstrap\(\)/.test(f)
    && /bootstrap\.proven === true/.test(f)
    && f.indexOf('this.runBootstrap()') > f.indexOf('drainInterRun(runId'));
  ok('R61 bootstrap events recorded not filtered',
    /bootstrapEvents\.push\(ev\)/.test(f) && /eventNames/.test(f)
    && !/cleanupEvents\.filter/.test(f));
}
{ const core=read('assets/scripts/l1/L1Core.ts'); const f=read('assets/scripts/fixture/FixtureMain.ts');
  ok('R63 frozen edge + M7-001 n/a + header thresholds',
    /M7_LEAVE_EDGE_MAX_STEPS = 2/.test(core) && /leave-edge n\/a/.test(core)
    && /guardWindowLine: GUARD_WINDOW_LINE/.test(f)
    && /pseudoVelTolerance: PSEUDO_VEL_TOLERANCE/.test(f));
}
{ const f=read('assets/scripts/fixture/FixtureMain.ts');
  ok('R65 M7-003 frozen queue O 3 timeline rounds', /KEY_O\) this\.startM7003FrozenQueue/.test(f)
    && /L1-M7-003-frozen/.test(f) && /queue\.length !== 3/.test(f)
    && /jumpDeliveredStep/.test(f) && /jumpRenderAppliedStep/.test(f));
}
console.log(`\nSTATIC RESULT: ${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
