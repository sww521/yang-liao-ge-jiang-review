// PREP-001 静态检查：核心三模块与基线逐字节一致、工程结构、禁止项扫描
import fs from 'node:fs'; import crypto from 'node:crypto';
let pass=0,fail=0; const t=(n,c)=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}`);};
const R='reports/YLJ-CPRIME-E3-PREP-001/', B='reports/YLJ-CPRIME-IMPLEMENT-001/src/';
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
for (const f of ['ActionManager.ts','MotionCPrime.ts'])
  t('core-identical-'+f, sha(R+'project/assets/scripts/core/'+f)===sha(B+f));
// ISOLATED-INTEGRATION-001：SupportContactAdapter 已按报告134接入身份门，与 IMPLEMENT 基线有意分叉
t('support-diverged-identity-gate', sha(R+'project/assets/scripts/core/SupportContactAdapter.ts')!==sha(B+'SupportContactAdapter.ts'));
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
t('rv-queue-in-adapter', adapter.includes('REMAINING_QUEUE') && adapter.includes('remainingInput') &&
  adapter.includes('CPRIME-REMAINING001-log.txt'));
t('stageA-queue-builder', sceneInput.includes('buildFormalQueue') &&
  sceneInput.includes('extra-outlier') && sceneInput.includes('M5M6-'));
t('stageA-formal-no-drain-over-240', adapter.includes('sc.formal ? s : this.driver.drain(s)'));
t('stageA-run-begin-fields', adapter.includes('queueIndex') && adapter.includes('initialState') &&
  adapter.includes('stepsExecuted'));
// 阶段B授权开启：开关true；未授权分支仍不置started不runAll、恒真断言已删
t('stageB-gate-authorized-true', sceneInput.includes('export const FORMAL_RUN_AUTHORIZED = true') &&
  sceneInput.includes('formalStartDecision'));
t('fix001-adapter-gate-wired', adapter.includes('formalStartDecision(FORMAL_RUN_AUTHORIZED, this.started)') &&
  adapter.includes("t: 'FORMAL-BLOCKED'"));
t('fix001-blocked-no-start', (()=>{ const i=adapter.indexOf("decision === 'FORMAL-BLOCKED'");
  const j=adapter.indexOf("decision === 'start'");
  const seg=adapter.slice(i,j); return i>0 && j>i && !seg.includes('this.started = true') && !seg.includes('runAll'); })());
t('fix002-no-tautology', (()=>{ const tst=fs.readFileSync(R+'tests/test-prep-driver.mjs','utf8');
  return tst.includes('stageA-input-identical-b-cprime') && tst.includes('byKey') &&
    !tst.includes('FORMAL_SCENARIO_IDS.every(sc =>'); })());

// RETEST-009 静态门
t('r009-driver-recover-effectiveMove', driver.includes('effectiveMove') &&
  driver.includes("action.state === 'Recover'") && driver.includes('recoverFeedbackSentFor'));
t('r009-driver-support-four-conditions', driver.includes('sup.physicsStep === s') &&
  driver.includes('sup.supportValid === true') && driver.includes('Number.isFinite(sup.supportVel.x)'));
t('r009-driver-feedback-recorded', driver.includes('feedbackAccepted') &&
  driver.includes('recover-feedback-rejected-or-no-event'));
t('r009-a3-move-zero', sceneInput.includes("sc === '99-A3'") &&
  sceneInput.includes('move: {x:0,y:0}, burst: s === 30 || s === 60'));
t('r009-queue-builder', sceneInput.includes('buildRetest009Queue') &&
  sceneInput.includes('M5M6-R009-'));
t('r009-no-core-touch-marker', !driver.includes('.setLinearVelocity('));

t('bf001-driver-burst-locked-effective', driver.includes('burstEffectiveMove') &&
  driver.includes("action.state === 'Burst'") && driver.includes('action.lockedDir'));
t('bf001-driver-raw-input-preserved', driver.includes('rawMove') &&
  driver.includes('input, burstResult'));

t('gap-scene-input-builder', sceneInput.includes('buildGapM501Queue') &&
  sceneInput.includes('GAP-M5-01-NORMAL') && sceneInput.includes('GAP-M5-01-REVERSE'));
t('gap-normal-move-zero-burst30', sceneInput.includes("burst: s === 30, facing: {x:1,y:0}, cooldownReady: true"));

t('rv-real-monotonic-timer', adapter.includes('performance.now()') && adapter.includes('COOLDOWN-EVENT') && adapter.includes('Cooldown650Tracker'));
t('rv-flow-write-read', adapter.includes('FLOW-WRITE') && adapter.includes('FLOW-READ') && adapter.includes('sys.localStorage') && adapter.includes('KEY_H'));
t('rv-moving-platform-drive', adapter.includes('RV-MOVING-RECOVER') && adapter.includes('RV-CONTACT-CLEAR'));
t('rv-queue-builder', sceneInput.includes('buildRemainingQueue') && sceneInput.includes('COOLDOWN650_EVENTS') && sceneInput.includes('RV001-'));
// ISOLATED-INTEGRATION-001 身份门静态门
const gate=fs.readFileSync(R+'project/assets/scripts/core/CallbackIdentityGate.ts','utf8');
const support=fs.readFileSync(R+'project/assets/scripts/core/SupportContactAdapter.ts','utf8');
t('gate-no-cc', !gate.includes("from 'cc'") && gate.includes('checkGenerationIdentity'));
t('gate-order-active-identity-registered', gate.indexOf('adapter-inactive') < gate.indexOf('const chk = checkGenerationIdentity(captured') && gate.indexOf('const chk = checkGenerationIdentity(captured') < gate.indexOf('this.registered.get'));
t('gate-meta', fs.existsSync(R+'project/assets/scripts/core/CallbackIdentityGate.ts.meta'));
t('support-identity-before-collidermap', support.indexOf('checkGenerationIdentity(identity') < support.indexOf('this.colliderMap.get'));
t('support-identity-required', support.includes('sceneId: string; sceneVersion: string; registryVersion: string }'));
t('adapter-generation-lifecycle', adapter.includes('beginGeneration(registry)') && adapter.includes('teardownGeneration()') && adapter.includes('bindHandler(identity'));
t('adapter-no-direct-contactEvent-identityless', adapter.includes('registryVersion: ev.registryVersion'));
// REVISE-001 三处修正静态门
const delivery=fs.readFileSync(R+'project/assets/scripts/core/ContactDelivery.ts','utf8');
t('r136r1-deliver-no-registered-query', (()=>{ const i=adapter.indexOf('private deliverContact');
  const j=adapter.indexOf('private inputFor'); const seg=adapter.slice(i,j);
  return i>0 && j>i && !seg.includes('this.registered') && seg.includes('deliverContactEvent'); })());
t('r136r1-gate-no-platformIdMappings', !gate.includes('platformIdMappings++') && !gate.includes('platformIdMappings:'));
t('r136r1-mapping-counter-real-point', support.indexOf('this.colliderMap.get') < support.indexOf('this.diagnostics.platformIdMappings++'));
t('r136r1-delivery-dual-identity-flags', delivery.includes('callbackIdentity') && delivery.includes('currentIdentity')
  && delivery.includes('registeredQueried') && delivery.includes('platformIdMapped')
  && delivery.includes('stateBefore') && delivery.includes('stateAfter') && !delivery.includes("from 'cc'"));
t('r136r1-delivery-meta', fs.existsSync(R+'project/assets/scripts/core/ContactDelivery.ts.meta'));
t('r136r1-g-diff-evidence', (()=>{ const tst=fs.readFileSync(R+'tests/test-callback-identity.mjs','utf8');
  return tst.includes('G-sink-not-executed') && tst.includes('G-receiver-events-unchanged')
    && tst.includes('R1-source-pass-receiver-rejects'); })());
// E3回调链J键入口静态门（YLJ-CPRIME-CREATOR-BULLET-CALLBACK-E3-001）
t('cb-j-entry', adapter.includes('KEY_J') && adapter.includes('runCallbackE3'));
t('cb-scenarios-abcd', ['CB-CYCLE','CB-INJECT','CB-BEGIN','CB-END','controlled-injection','mock-mismatched-support'].every(x=>adapter.includes(x)));
t('cb-log-name', adapter.includes('CPRIME-CALLBACK-E4-log.txt'));
t('cb-no-formal-change', sceneInput.includes('export const FORMAL_RUN_AUTHORIZED = true'));
t('cb-real-cycle-wait-caps', adapter.includes('waited < 90') && adapter.includes('waitedExit < 30'));
// 报告139：getter与字段同名在Creator赋值语义转译下构造即抛错（Node define语义测不出）
// 全工程扫描：任一文件 getter 名与 private/protected/public 字段名不得重叠。
t('cb-no-getter-field-collision', (()=>{ const walk=d=>fs.readdirSync(d,{withFileTypes:true})
    .flatMap(e=>e.isDirectory()?walk(d+e.name+'/'):[d+e.name]);
  return walk(R+'project/assets/scripts/').filter(p=>p.endsWith('.ts')).every(p=>{ const s=fs.readFileSync(p,'utf8');
    const getters=new Set([...s.matchAll(/^\s*get\s+([A-Za-z_$][\w$]*)\s*\(/gm)].map(m=>m[1]));
    const fields=new Set([...s.matchAll(/^\s*(?:private|protected|public)\s+(?:readonly\s+)?([A-Za-z_$][\w$]*)\s*(?::|=|;)/gm)].map(m=>m[1]));
    return ![...getters].some(g=>fields.has(g)); }); })());
// E4微信适配静态门（YLJ-CPRIME-WECHAT-E4-001）
t('e4-touch-entry', adapter.includes('TOUCH_START') && adapter.includes('onTouch') && adapter.includes('KEY_J'));
t('e4-env-info', adapter.includes('getSystemInfoSync') && adapter.includes('E4-ENV'));
t('e4-lifecycle', adapter.includes('EVENT_HIDE') && adapter.includes('EVENT_SHOW') && adapter.includes('E4-WAIT-BACKGROUND'));
t('e4-export-wechat', adapter.includes('setClipboardData') && adapter.includes('YLJ-CPRIME-E4-LOG'));
t('e4-phase-debounce', adapter.includes("e4Phase === 'standby'") && adapter.includes("e4Phase === 'wait-bg'"));
t('e4-no-map-destructuring', !adapter.includes('registered.entries') && !adapter.includes('for (const [') && adapter.includes('registered.forEach'));
t('e4-failed-stack', adapter.includes('CB-REGISTERED') && adapter.includes('stack:'));
console.log(`PREP STATIC: ${pass} PASS, ${fail} FAIL`); process.exit(fail?1:0);
