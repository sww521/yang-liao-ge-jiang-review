import { readFileSync, existsSync } from 'node:fs';
import assert from 'node:assert';
const root = new URL('../', import.meta.url).pathname;
const read = p => readFileSync(root + p, 'utf8');
let n = 0; const t = (name, fn) => { fn(); n++; console.log('PASS', name); };
// R2-05: every check is a predicate; each has a negative example proving
// it can fail. No || true / tautologies.
const mainRaw = read('assets/scripts/ProbeMain.ts');
const main = mainRaw.split('\n').filter(l=>!l.trim().startsWith('//')).join('\n');
const core = read('assets/scripts/ProbeCore.ts');
const scene = read('assets/scenes/MotionProbe.scene');
const checks = [
 ['core no cc import', s => !s.includes("from 'cc'"), core, core + "\nfrom 'cc'"],
 ['no private physics handles', s => !/impl|_physicsWorld|DynamicsWorld|syncAfterEvents\(\)/.test(s), main, main + ' _physicsWorld'],
 ['no unverified APIs', s => !/\.wakeUp\(|\.isAwake|\.clearState\(|syncPositionToPhysics/.test(s), main, main + ' x.wakeUp()'],
 ['no formal refs', s => !/Greybox|SheepAnim|MotionA|MotionB|MotionC/.test(s), main+core, main+' Greybox'],
 ['standby gate E3-only keys', s => s.includes('STANDBY')
   && s.includes('KEY-IGNORED') && !s.includes('KeyCode.ENTER')
   && !s.includes('KeyCode.DIGIT_0') && !s.includes('KeyCode.KEY_S'),
   main, main + ' KeyCode.ENTER'],
 ['manual variants', s => s.includes('MANUAL-1') && s.includes('syncSceneToPhysics') && s.includes('emitEvents'), main+core, 'MANUAL-1'],
 ['T0 T1 T2', s => s.includes('T0-before-step') && s.includes('T1-immediately-after-step') && s.includes('T2-next-update'), main, 'T0-before-step'],
 ['scalar snapshot', s => s.includes('snap(this.body.worldPosition)'), main, 'worldPosition'],
 ['scene 60 preset no StaticLight', s => { const j=JSON.parse(s);
   return j.filter(o=>o._name?.startsWith('PresetBody')).length===60
     && !j.some(o=>o.__type__==='cc.StaticLightSettings'); }, scene, '[]'],
 ['metas imported=false', s => s.split(',').every(p=>JSON.parse(read(p)).imported===false),
   'assets/scripts/ProbeCore.ts.meta,assets/scripts/ProbeMain.ts.meta,assets/scenes/MotionProbe.scene.meta', 'package.json'],
 ['creator 3.8.6', s => JSON.parse(s).creator.version==='3.8.6', read('package.json'), '{"creator":{"version":"3.8.5"}}'],
 ['R2 callbacks not steps', s => s.includes('afterPhysicsCallbacks') && s.includes("confirmedFixedSteps") && s.includes("'UNVERIFIED'"), main+core, 'physicsSteps++'],
 ['R2 strict matrix', s => s.includes('field-mismatch') && s.includes('buildMatrix(repeats)'), core, 'hasAuto'],
 ['R2 collider from current body', s => s.includes('this.body?.getComponent(BoxCollider)') && !s.includes('this.collider'), main, 'this.collider'],
 ['R2 paramKeyOf used', s => s.includes('paramKeyOf(job.exp, params)'), main, 'JSON.stringify([job.exp])'],
 ['R2 G pre/event/post', s => s.includes('latestRecordedPreContactVelY') && s.includes('contactEventVelY') && s.includes("firstContactStep: 'UNVERIFIED'"), main, 'contactVelY'],
 ['R1 judge/evidence/contrast', s => s.includes('judgeRunV2') && s.includes('evidenceOfV2') && s.includes('contrastSummary'), main, 'judgeRun'],
 ['param fields', s => ['colliderSize','colliderGroup','colliderMask','friction','restitution','initialAngularVel','maxSubSteps','gravityGlobal','sleepThreshold','manualCallParams','timing'].every(k=>s.includes(k)), main, 'colliderSize'],
 ['api success only A', s => s.includes('A-evidence=false') && core.includes('api.attempted && api.succeeded'), main, 'apiLog='],
 ['R3 runtime scene-before-components order', s => { const i=k=>s.indexOf(k);
   return i("new Node('RuntimeBody')") < i('addChild(this.body)')
     && i('addChild(this.body)') < i('attachBody(this.body, rec)'); }, main,
   "attachBody(this.body, rec) addChild(this.body) new Node('RuntimeBody')"],
 ['R3 official Director constants, no wrong strings, no manual emit', s =>
   s.includes('Director.EVENT_BEFORE_PHYSICS')
   && s.includes('Director.EVENT_AFTER_PHYSICS')
   && s.includes('director.off(Director.EVENT_AFTER_PHYSICS')
   && !s.includes("'BEFORE_PHYSICS'") && !s.includes("'AFTER_PHYSICS'")
   && !s.includes('director.emit'), main,
   main.replace('Director.EVENT_AFTER_PHYSICS', "'AFTER_PHYSICS'")],
 ['R3 two-phase preset + readback + timeout + smoke', s =>
   ['setupPresetPool','activate-for-setup','deactivate-after-setup',
    'INIT-READBACK','BLOCKED-TIMEOUT','isRunTimedOut','startSmoke',
    'P1-AUTO-F-r1'].every(k=>s.includes(k))
   && !s.includes('setTimeout'), main+core,
   'setupPresetPool only'], 
 ['R2.1 param fields', s => ['physicsEngine','impulse','initialRotation',
   'initialScale','colliderCenter'].every(k=>s.includes(k)), main+core, 'mass'],
 ['R2.1 G sample meta', s => ['preContactSampleFrame','preContactSamplePhase',
   'contactEventFrame','exact pre-step UNVERIFIED'].every(k=>s.includes(k)), main, 'latestRecordedPreContactVelY'],
 ['R2.1 substep sim labelled', s => s.includes('LOGIC-SIMULATION-ONLY')
   && s.includes('simulateAutoFrames'), core, 'void sub'],
 ['R3 truthful preset events', s => s.includes('preset-node-loaded')
   && s.includes('activate-for-setup') && s.includes('validateInitEvents')
   && !s.includes("initSequence = ['create-node'"), main, "initSequence = ['create-node'"],
 ['R2.1.3 local/world pos spaces', s => ['plannedLocalPosition',
   'actualLocalPositionBeforeActivation','plannedWorldPosition',
   'parentTransformChain','worldMatrixValidity','node.position',
   'plannedWorldPosition(job.initialPos, this.parentChain)'].every(k=>s.includes(k)),
   main+core, 'plannedInitialPos'],
 ['R2.1.4 world compared + counts not sync evidence', s =>
   s.includes('planned-actual-world-mismatch')
   && s.includes('test-mock-only') && s.includes('syncEvidence: null')
   && s.includes('worldPrePhysics')
   && !s.includes('syncCount') && !s.includes('transformSync')
   && !s.includes('SYNC_STAGES'), main+core,
   'syncCount: this.afterCount transformSync: syncStage'],
 ['R2.1.1 G phase enum+shared seq', s => s.includes('PRE_CONTACT_PHASES')
   && s.includes('contactEventSeq = ++this.sampleSeq'), main+core, 'contactEventSeq = this.contactEvents'],
 ['R2.1.2 gate wired', s => s.includes('finalRunGate(') && core.includes('gateVerdict(raw, initVerdict, positionEvidence.verdict)')
   && s.includes('init-not-pass') && s.includes('position-not-pass')
   && s.includes('isValidRun'), main+core, 'verdict = judgeRunV2'],
 ['R2.1.2 pos source enum+afterPhysics', s => s.includes('POS_SOURCES')
   && s.includes('after-physics-end') && s.includes('seq-not-increasing'),
   main+core, 'initialPos'],
 ['R2.1.2 init ts/seq strict', s => s.includes('timestamp-missing-or-nonfinite')
   && s.includes('seq-not-consecutive'), core, 'timestamp-invalid'],
 ['R2.1.5/R2.1.6 finishRun wires worldPrePhysics into finalRunGate', s => {
   const i=s.indexOf('private finishRun'); if(i<0) return false;
   const block=s.slice(i, s.indexOf('private summary', i)>0?s.indexOf('private summary', i):undefined);
   const norm=block.replace(/\s+/g,' ');
   const gate=norm.indexOf('finalRunGate(');
   const field=norm.indexOf('worldPrePhysics: this.worldPrePhysics');
   return gate>=0 && field>gate
     && !norm.includes('worldPrePhysics: null')
     && !norm.includes('worldPrePhysics: this.posAfter')
     && !norm.includes('worldPrePhysics: this.posBefore'); }, main,
   main.replace('worldPrePhysics: this.worldPrePhysics',
     'worldPrePhysics: null')],
 ['R2.1.6 nextRun resets worldPrePhysics (cross-run)', s => {
   const i=s.indexOf('private nextRun'); if(i<0) return false;
   const j=s.indexOf('private paramSnapshot', i);
   const block=s.slice(i, j>0?j:undefined).replace(/\s+/g,' ');
   return block.includes('this.worldPrePhysics = null'); }, main,
   main.replace('this.worldPrePhysics = null', 'this.worldPrePhysics = this.worldPrePhysics')],
 ['R2.1.6 cc mock + exact decorator strip labelled test-only', s =>
   s.includes("specifier === 'cc'") && s.includes('cc-mock.mjs')
   && s.includes("@ccclass\\('ProbeMain'\\)")
   && s.includes('stripTypeScriptTypes')
   && s.includes('NOT Creator/Bullet')
   && s.includes('cc-mock-test-only'),
   read('tests/ts-resolve-hook.mjs') + read('tests/cc-mock.mjs'),
   'cc mock without labels'],
 ['R2.1.6 E2 executes real ProbeMain.finishRun A-H', s =>
   s.includes("from '../assets/scripts/ProbeMain.ts'")
   && s.includes('pm.finishRun(true)') && s.includes('pm.nextRun()')
   && s.includes('pm.update(1 / 60)')
   && ['R2.1.6-A','R2.1.6-B','R2.1.6-C','R2.1.6-D','R2.1.6-E',
     'R2.1.6-F','R2.1.6-G','R2.1.6-H'].every(k=>s.includes(k)),
   read('tests/test-probe.mjs'),
   read('tests/test-probe.mjs').replaceAll('pm.finishRun(true)', 'finalRunGate()')],
 ['003 causal cells/order/boundaries', s =>
   ['buildCausalScreening','CAUSAL-START runs=17','B3a','B3b',
    'combination-only','path-only','record-only','planCausalStage2',
    'filterMath','judgeCausalA','judgeCausalB','KeyCode.KEY_C',
    'KeyCode.KEY_V','CAUSAL-BLOCKED-TIMEOUT'].every(k=>s.includes(k))
   && !s.includes('setTimeout'), main+core, 'buildCausalScreening only'],
 ['003 frozen thresholds literal', s =>
   s.includes('[11.5, 12.5]') && s.includes('[4.7, 5.4]')
   && s.includes('[8.5, 9.3]') && s.includes('o.endY >= 0.2')
   && s.includes('o.minY > -0.1'), core, '[11.5, 12.5]'],
 ['003 stage2 cross covers A+B winners, B6 excluded', s =>
   s.includes('for (const c of CAUSAL_CELLS)')
   && s.includes("c === 'B6'") && s.includes('nominalDurationMs')
   && s.includes("confirmedFixedSteps: job.mode === 'AUTO' ? 'UNVERIFIED'")
   && !s.includes("c[0] !== 'A'"), main+core,
   "if (c[0] !== 'A' || !forks.includes(c)) continue;"],
 ['003 ruling gate split + mechanism separate + C once', s =>
   ['classifyReadback','causalMechanismVerdict','setupEvidence',
    'requiredFieldsPresent','configMismatches','mechanismVerdict',
    'causalScreeningStarted','CAUSAL-START-IGNORED','KEY-IGNORED']
     .every(k=>s.includes(k))
   && !s.includes('mutual !== true) verdict')
   && !s.includes('causalSetupOk'), main+core,
   (main+core).replaceAll('causalMechanismVerdict','mutualGate')],
 ['003 B-IMPULSE early +X velocity evidence, deltaX auxiliary only', s =>
   ['impulseVelocityEvidence','impulseEvidence','positiveX','velOk',
    'auxiliary-only','firstSamples'].every(k=>s.includes(k))
   && !s.includes('Math.abs(endPos.x - this.causalStartPos.x) < 0.01'),
   main+core, main+' Math.abs(endPos.x - this.causalStartPos.x) < 0.01'],
 ['lifecycle names: no start() auto-run, update intentional', s =>
   !/^\s+(private\s+)?start\s*\(/m.test(s)
   && s.includes('startLegacyBatch')
   && /^\s+update\(dt: number\)/m.test(s)
   && /^\s+onLoad\(\)/m.test(s) && /^\s+onDestroy\(\)/m.test(s)
   && !/^\s+(private\s+)?(lateUpdate|onEnable|onDisable)\s*\(/m.test(s),
   main, main + '\n  private start(): void {}'],
 ['README exists', s => existsSync(root+s), 'README.md', 'NOPE.md'],
];
for (const [name, pred, good, bad] of checks)
  t(name + ' (+negative fails)', () => {
    assert.equal(pred(good), true, name + ' should pass on real source');
    assert.equal(pred(bad), false, name + ' negative example must fail'); });
console.log(`STATIC ${n}/${n} PASS`);
