// PREP-001 静态检查：核心三模块与基线逐字节一致、工程结构、禁止项扫描
import fs from 'node:fs'; import crypto from 'node:crypto';
let pass=0,fail=0; const t=(n,c)=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}`);};
const R='reports/YLJ-CPRIME-E3-PREP-001/', B='reports/YLJ-CPRIME-IMPLEMENT-001/src/';
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
for (const f of ['ActionManager.ts','MotionCPrime.ts','SupportContactAdapter.ts'])
  t('core-identical-'+f, sha(R+'project/assets/scripts/core/'+f)===sha(B+f));
const adapter=fs.readFileSync(R+'project/assets/scripts/adapter/CocosBulletCPrimeAdapter.ts','utf8');
const driver=fs.readFileSync(R+'project/assets/scripts/adapter/PrepDriver.ts','utf8');
t('no-requestIntent', !adapter.includes('requestIntent') && !driver.includes('requestIntent'));
t('no-replaceGuard', !adapter.includes('replaceGuard') && !driver.includes('replaceGuard'));
t('no-setLinearVelocity-char', !/charRb\.setLinearVelocity\(new Vec3\(9/.test(adapter));
t('single-applyForce-site', (adapter.match(/charRb.applyForce/g)||[]).length===1);
t('real-contact-api', adapter.includes('getWorldNormalOnA') && adapter.includes('onCollisionStay'));
t('no-node-name-identity', !adapter.includes("node.name ===") && adapter.includes("'collider.uuid'"));
t('auto-download', adapter.includes('a.download') && adapter.includes('EXPORT-SHA256'));
t('manual-step', adapter.includes('autoSimulation = false') && adapter.includes('ps.step(1 / 60)'));
t('test-only-cfg', driver.includes('testOnly: true') && driver.includes('burstMaxSteps: 5'));
const pkg=JSON.parse(fs.readFileSync(R+'project/package.json','utf8'));
t('creator-386', pkg.creator.version==='3.8.6');
const scene=JSON.parse(fs.readFileSync(R+'project/assets/scenes/CPrimePrep.scene','utf8'));
t('scene-parse', Array.isArray(scene) && scene.length>10);
for (const f of ['ActionManager','MotionCPrime','SupportContactAdapter','PrepDriver','CocosBulletCPrimeAdapter','Sha256','PrepSceneInput'])
  t('meta-'+f, fs.existsSync(R+`project/assets/scripts/${['PrepDriver','CocosBulletCPrimeAdapter','Sha256','PrepSceneInput'].includes(f)?'adapter':'core'}/${f}.ts.meta`));
const sceneInput=fs.readFileSync(R+'project/assets/scripts/adapter/PrepSceneInput.ts','utf8');
t('prep-input-no-cc', !sceneInput.includes("from 'cc'"));
t('adapter-uses-prep-input', adapter.includes('prepAInput(s)'));
t('no-getLinearVelocity-return-value', !/=\s*[\w.]+\.getLinearVelocity\(/.test(adapter));
t('getLinearVelocity-out-param-x2', (adapter.match(/\.getLinearVelocity\((pv|v)\)/g)||[]).length===2);
t('emit-events-after-manual-step', adapter.includes('ps.emitEvents()'));
t('sync-after-events', adapter.includes('ps.syncAfterEvents()'));
t('reset-separation', adapter.includes('resetContacts()') && adapter.includes('setPosition(0, 3, 0)'));
t('reset-events-not-fed', adapter.includes('RESET-CONTACT') && adapter.includes('this.driver = null'));
t('force-record-after-real-api', adapter.indexOf('this.charRb.applyForce') <
  adapter.indexOf("t: 'APPLY-FORCE'") && adapter.includes('forceCalls.push(rec)'));
t('force-record-fields', adapter.includes('runId, scenario: sc.id') &&
  adapter.includes('seq: forceCalls.length + 1') && adapter.includes('physicsStep: step'));
t('force-summary-in-run-end', adapter.includes('applyForceSummary: summarizeApplyForce(forceCalls, end)'));
t('driver-passes-step-to-force', driver.includes('}, s);') &&
  driver.includes('applyForce(f: Vec3Like, step: number)'));
// FIXTURE-001 五项
const motionB=fs.readFileSync(R+'project/assets/scripts/adapter/MotionB.ts','utf8');
const motionBorig=fs.readFileSync('reports/YLJ-MOTION-FIXTURE/assets/scripts/motion/MotionB.ts','utf8');
t('fx-B-provenance-only-import-ext-diff',
  motionB.replaceAll("types.ts'","types'")===motionBorig);
t('fx-B-types-identical', sha(R+'project/assets/scripts/core/types.ts')===
  sha('reports/YLJ-MOTION-FIXTURE/assets/scripts/core/types.ts'));
t('fx-no-cooldown-hardcode', !driver.includes('cooldownReady: true') &&
  driver.includes('input.cooldownReady ?? true'));
t('fx-real-impulse-api', adapter.includes('this.charRb.applyImpulse(j)') &&
  adapter.includes('mass * imp.dv') && adapter.includes('APPLY-IMPULSE'));
t('fx-no-setvel-impulse', !/applyImpulse[\s\S]{0,200}setLinearVelocity/.test(adapter));
t('fx-formal-input-shared', sceneInput.includes('export function formalInput') &&
  sceneInput.includes('A2_PROPOSAL') && sceneInput.includes('APPROVED'));
t('fx-grounded-evidence', driver.includes('groundedEvidence') &&
  !driver.includes('lastSupportValid'));
t('fx-arch-option', driver.includes("architecture: 'B' | 'CPrime'") &&
  driver.includes('new MotionB()'));
// FIX-001 三项
t('fix001-creator-formal-input', adapter.includes('formalInput(formal, s)') &&
  adapter.includes('FORMAL_RUNS') && adapter.includes('KEY_F'));
t('stageA-formal-ids-with-a2', sceneInput.includes("['99-A1','99-A2','99-A3','M6b','M6c','M6d']"));
t('fix001-arch-scenario-logged', adapter.includes('architecture: sc.architecture') &&
  driver.includes('scenario: this.scenario') && driver.includes('physicsStep: s'));
t('fix001-old-scenes-distinguished', adapter.includes("'A-m5'") &&
  adapter.includes('旧准备场景'));
t('fix001-impulseMask-registered', adapter.includes('impulseMask') &&
  driver.includes('未启用') && !driver.includes('motionB.onImpulse'));
t('stageA-queue-in-adapter', adapter.includes('FORMAL_QUEUE') && adapter.includes('39轮正式队列'));
t('stageA-queue-builder', sceneInput.includes('buildFormalQueue') &&
  sceneInput.includes('extra-outlier') && sceneInput.includes('M5M6-'));
t('stageA-formal-no-drain-over-240', adapter.includes('sc.formal ? s : this.driver.drain(s)'));
t('stageA-run-begin-fields', adapter.includes('queueIndex') && adapter.includes('initialState') &&
  adapter.includes('stepsExecuted'));
// 阶段A复审FIX-001/002：授权门默认关、未授权不置started不runAll、恒真断言已删
t('fix001-gate-default-false', sceneInput.includes('export const FORMAL_RUN_AUTHORIZED = false') &&
  sceneInput.includes('formalStartDecision'));
t('fix001-adapter-gate-wired', adapter.includes('formalStartDecision(FORMAL_RUN_AUTHORIZED, this.started)') &&
  adapter.includes("t: 'FORMAL-BLOCKED'"));
t('fix001-blocked-no-start', (()=>{ const i=adapter.indexOf("decision === 'FORMAL-BLOCKED'");
  const j=adapter.indexOf("decision === 'start'");
  const seg=adapter.slice(i,j); return i>0 && j>i && !seg.includes('this.started = true') && !seg.includes('runAll'); })());
t('fix002-no-tautology', (()=>{ const tst=fs.readFileSync(R+'tests/test-prep-driver.mjs','utf8');
  return tst.includes('stageA-input-identical-b-cprime') && tst.includes('byKey') &&
    !tst.includes('FORMAL_SCENARIO_IDS.every(sc =>'); })());
console.log(`PREP STATIC: ${pass} PASS, ${fail} FAIL`); process.exit(fail?1:0);
