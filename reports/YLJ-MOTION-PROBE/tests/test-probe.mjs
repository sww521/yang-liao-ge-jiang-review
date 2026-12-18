import assert from 'node:assert';
import { buildMatrix, judgeRun, judgeRunV2, evidenceOf, evidenceOfV2, contrastC, contrastSummary, RunLifecycle, snap, expected, FIXED, paramKeyOf, validateInitSequence, simulateAutoFrames, validateInitEvents, validatePositionEvidence, plannedWorldPosition, PRE_CONTACT_PHASES, gateVerdict, isValidRun, finalRunGate, isRunTimedOut, RUN_TIMEOUT_MS, buildCausalScreening, judgeCausalA, judgeCausalB, filterMath, planCausalStage2, CAUSAL_CELLS, classifyReadback, causalMechanismVerdict, causalStage2Eligible, impulseVelocityEvidence }
  from '../assets/scripts/ProbeCore.ts';
// R2.1.6: real ProbeMain method bodies execute in Node via cc mock +
// decorator-line strip (tests/ts-resolve-hook.mjs). Logic wiring only,
// NOT Creator/Bullet/matrix-sync evidence.
import { ProbeMain } from '../assets/scripts/ProbeMain.ts';
import { Node as MockNode, RigidBody as MockRigidBody, BoxCollider as MockBoxCollider, Director as MockDirector, director as mockDirector } from './cc-mock.mjs';
let n = 0; const t = (name, fn) => { fn(); n++; console.log('PASS', name); };
const m = buildMatrix(3);
t('matrix 120 runs', () => assert.equal(m.length, 120));
t('P1 15 AUTO preset', () => { const s = m.filter(r => r.cell === 'P1');
  assert.equal(s.length, 15); assert.ok(s.every(r => r.mode === 'AUTO')); });
t('P2 45 manual variants', () => assert.equal(m.filter(r => r.cell === 'P2').length, 45));
t('P3 15 P4 45', () => { assert.equal(m.filter(r => r.cell === 'P3').length, 15);
  assert.equal(m.filter(r => r.cell === 'P4').length, 45); });
t('preset runs 60 = pool', () => assert.equal(
  m.filter(r => r.creation.startsWith('preset')).length, 60));
t('F no ground G ground', () => { assert.ok(m.filter(r => r.exp === 'F').every(r => !r.ground));
  assert.ok(m.filter(r => r.exp === 'G').every(r => r.ground)); });
t('impulse theory J=15', () => { assert.equal(FIXED.impulseJ, FIXED.mass * 3);
  assert.ok(m.filter(r => r.exp === 'IMPULSE').every(r => r.impulse.x === 15)); });
t('expected values', () => { assert.equal(expected('HVEL').disp, 12);
  assert.equal(expected('F').disp, 5); assert.equal(expected('IMPULSE').disp, 9); });
t('judge PASS/FAIL/UNVERIFIED', () => { assert.equal(judgeRun('HVEL', 12, true), 'PASS');
  assert.equal(judgeRun('HVEL', 0, true), 'FAIL');
  assert.equal(judgeRun('HVEL', 12, false), 'UNVERIFIED');
  assert.equal(judgeRun('STATIC', 0.0005, true), 'PASS'); });
t('A/B never imply C', () => { const e = evidenceOf(true, {x:0,y:0,z:0},
  {x:4,y:0,z:0}, 'HVEL', 0, true); assert.equal(e.A_apiCalled, true);
  assert.equal(e.B_velocityChanged, true);
  assert.equal(e.C_effectiveIntegration, 'UNVERIFIED');
  assert.equal(e.D_nodeMovedAsExpected, false); });
t('snap scalar copy', () => { const v = {x:1,y:2,z:3}; const s = snap(v);
  v.x = 99; assert.equal(s.x, 1); });
const fullSummaries = (verdict='PASS') => buildMatrix(3).map(r => ({
  runKey:r.runKey, cell:r.cell, mode:r.mode, exp:r.exp, repeat:r.repeat,
  creation:r.creation, verdict, rawVerdict:verdict, initVerdict:'PASS', positionVerdict:'PASS', displacement:1, contactEvents:1,
  paramKey:paramKeyOf(r.exp,{mass:5}) }));
t('contrast full matrix supported, partial UNVERIFIED', () => {
  assert.equal(contrastSummary(fullSummaries()).completeMatrix, true);
  assert.equal(contrastSummary(fullSummaries()).contrastC['MANUAL-1'],'SUPPORTED-BY-CONTRAST');
  assert.equal(contrastSummary(fullSummaries().filter(x=>x.cell==='P1')).completeMatrix,false);
  assert.equal(contrastC(fullSummaries().filter(x=>x.mode!=='AUTO'))['MANUAL-1'],'UNVERIFIED'); });
// ---- R2-01 AUTO callbacks != fixed steps ----
t('AUTO 0/1/many substeps distinct, callbacks!=steps, UNVERIFIED', () => {
  const z=simulateAutoFrames([0]), o=simulateAutoFrames([1]),
    many=simulateAutoFrames([5]), mixed=simulateAutoFrames([0,1,5,2]);
  assert.equal(z.simulatedTrueSubsteps,0); assert.equal(o.simulatedTrueSubsteps,1);
  assert.equal(many.simulatedTrueSubsteps,5);
  assert.equal(mixed.renderFrames,4); assert.equal(mixed.afterPhysicsCallbacks,4);
  assert.equal(mixed.simulatedTrueSubsteps,8);
  for(const r of [z,o,many,mixed]) {
    assert.equal(r.confirmedFixedSteps,'UNVERIFIED');
    assert.equal(r.evidence,'LOGIC-SIMULATION-ONLY'); }
  assert.equal(many.callbacksEqualSubsteps,false);
  assert.equal(z.callbacksEqualSubsteps,false);
  const l=new RunLifecycle('a','AUTO',60); l.onRenderFrame(1000);
  l.onAfterPhysics('a'); assert.equal(l.confirmedFixedSteps,'UNVERIFIED'); });
t('AUTO ends on nominal duration + callback + T2, stale ignored', () => {
  const l=new RunLifecycle('P1-AUTO-F-r1','AUTO',60);
  for(let i=0;i<59;i++){l.onRenderFrame(1000/60);l.onAfterPhysics('P1-AUTO-F-r1');}
  assert.equal(l.targetReached,false);
  l.onRenderFrame(1000/60); assert.equal(l.onAfterPhysics('other'),false);
  assert.equal(l.targetReached,false); // no callback after crossing yet
  assert.equal(l.onAfterPhysics('P1-AUTO-F-r1'),true);
  assert.equal(l.targetReached,true); assert.equal(l.canFinish(),false);
  l.record('T2'); assert.equal(l.finish(),true);
  assert.deepEqual(l.order.slice(-3),['T1','T2','END']);
  assert.equal(l.onAfterPhysics('P1-AUTO-F-r1'),false); });
t('AUTO/MANUAL alternating, manual confirmed steps', () => {
  const m=new RunLifecycle('m1','MANUAL-1',2);
  assert.equal(m.onAfterPhysics('m1'),false);
  m.onManualStep(); m.onManualStep(); assert.equal(m.confirmedFixedSteps,2);
  m.record('T2'); assert.equal(m.finish(),true);
  const a=new RunLifecycle('a1','AUTO',1);
  assert.equal(a.onManualStep(),false); a.onRenderFrame(20); a.onAfterPhysics('a1');
  a.record('T2'); assert.equal(a.finish(),true); });
// ---- R1-02 direction judgement counterexamples ----
const obs = (sx,sy,ex,ey,extra={}) => ({ complete:true,
  startPos:{x:sx,y:sy,z:0}, endPos:{x:ex,y:ey,z:0}, ...extra });
t('HVEL correct +X PASS, wrong direction same distance FAIL', () => {
  assert.equal(judgeRunV2('HVEL', obs(0,2,12,2,{velEnd:{x:4,y:0,z:0}})), 'PASS');
  assert.equal(judgeRunV2('HVEL', obs(0,2,-12,2,{velEnd:{x:-4,y:0,z:0}})), 'FAIL');
  assert.equal(judgeRunV2('HVEL', obs(0,2,0,14,{velEnd:{x:0,y:4,z:0}})), 'FAIL'); });
t('HVEL displacement ok but velocity mismatch FAIL, missing vel UNVERIFIED', () => {
  assert.equal(judgeRunV2('HVEL', obs(0,2,12,2,{velEnd:{x:0,y:0,z:0}})), 'FAIL');
  assert.equal(judgeRunV2('HVEL', obs(0,2,12,2)), 'UNVERIFIED'); });
t('F -Y PASS, +Y same distance FAIL, no trend UNVERIFIED', () => {
  assert.equal(judgeRunV2('F', obs(0,5,0,0,{velEnd:{x:0,y:-10,z:0},velTrendOk:true})), 'PASS');
  assert.equal(judgeRunV2('F', obs(0,5,0,10,{velEnd:{x:0,y:10,z:0},velTrendOk:false})), 'FAIL');
  assert.equal(judgeRunV2('F', obs(0,5,0,0,{velEnd:{x:0,y:-10,z:0}})), 'UNVERIFIED'); });
t('G needs contact evidence and rest height', () => {
  const good = obs(0,2,0,0.3,{velEnd:{x:0,y:0,z:0},contactEvents:1,latestRecordedPreContactVelY:-5,preContactSampleFrame:10,preContactSamplePhase:'T1-immediately-after-step',preContactSampleSeq:9,contactEventFrame:11,contactEventSeq:10,contactEventVelY:-0.2,contactPostVelY:0});
  assert.equal(judgeRunV2('G', good), 'PASS');
  assert.equal(judgeRunV2('G', {...good, contactEvents:0}), 'FAIL');
  assert.equal(judgeRunV2('G', {...good, latestRecordedPreContactVelY:null}), 'UNVERIFIED');
  assert.equal(judgeRunV2('G', {...good, latestRecordedPreContactVelY:-0.2, contactEventVelY:-5}), 'FAIL'); // event vel not pre
  assert.equal(judgeRunV2('G', obs(0,2,0,0.9,{velEnd:{x:0,y:0,z:0},contactEvents:1,latestRecordedPreContactVelY:-5,preContactSampleFrame:10,preContactSamplePhase:'T1-immediately-after-step',preContactSampleSeq:9,contactEventFrame:11,contactEventSeq:10,contactPostVelY:-4})), 'FAIL');
  assert.equal(judgeRunV2('G', obs(0,2,0,0.3,{velEnd:{x:0,y:-4,z:0},contactEvents:1,latestRecordedPreContactVelY:-5,preContactSampleFrame:10,preContactSamplePhase:'T1-immediately-after-step',preContactSampleSeq:9,contactEventFrame:11,contactEventSeq:10,contactPostVelY:-4})), 'FAIL'); });
t('IMPULSE +X and dv, STATIC drift', () => {
  assert.equal(judgeRunV2('IMPULSE', obs(0,2,9,2,{velEnd:{x:3,y:0,z:0}})), 'PASS');
  assert.equal(judgeRunV2('IMPULSE', obs(0,2,9,2,{velEnd:{x:0,y:0,z:0}})), 'FAIL');
  assert.equal(judgeRunV2('STATIC', obs(0,2,0.01,2)), 'FAIL'); });
// ---- R2-02 strict matrix counterexamples ----
t('matrix counterexamples all incomplete', () => {
  const full=fullSummaries();
  const cases=[full.filter(x=>x.cell==='P1'), full.filter(x=>x.cell!=='P4'),
    full.filter(x=>x.mode!=='MANUAL-2'), full.filter(x=>x.exp!=='STATIC'),
    full.filter(x=>x.repeat!==2), [...full,full[0]],
    full.map((x,i)=>i===0?{...x,runKey:'P1-AUTO-STATIC-r9'}:x),
    full.map((x,i)=>i===0?{...x,cell:'P2'}:x),
    full.map((x,i)=>i===0?{...x,paramKey:'other'}:x),
    full.filter(x=>x.cell==='P2')];
  for(const c of cases){const r=contrastSummary(c);
    assert.equal(r.completeMatrix,false); assert.equal(r.scope,'local-only');
    assert.equal(r.contrastC['MANUAL-1'],'UNVERIFIED');} });
// ---- R2-03 paramKey sensitivity ----
t('paramKey detects friction/enabled/angularFactor/sleep, ignores mode fields', () => {
  const base={mass:5,friction:0.5,restitution:0,colliderEnabled:true,
    angularFactor:{x:0,y:0,z:0},allowSleep:false,autoSimulation:true};
  const k=paramKeyOf('G',base);
  for(const ch of [{friction:0.6},{restitution:0.1},{colliderEnabled:false},
    {angularFactor:{x:0,y:1,z:0}},{allowSleep:true},{colliderMask:3}])
    assert.notEqual(paramKeyOf('G',{...base,...ch}),k);
  assert.equal(paramKeyOf('G',{...base,autoSimulation:false}),k); });
// ---- R1-05 API evidence ----
t('API exception: A false; success no vel change: A true B false', () => {
  const o = obs(0,2,0,2,{velEnd:{x:0,y:0,z:0}});
  const e1 = evidenceOfV2({attempted:true,succeeded:false,error:'boom'},
    {x:0,y:0,z:0},{x:3,y:0,z:0},'IMPULSE',o);
  assert.equal(e1.A_apiCalled, false); assert.equal(e1.A_attempted, true);
  const e2 = evidenceOfV2({attempted:true,succeeded:true,error:null},
    {x:0,y:0,z:0},{x:0,y:0,z:0},'IMPULSE',o);
  assert.equal(e2.A_apiCalled, true); assert.equal(e2.B_velocityChanged, false);
  assert.equal(e2.C_effectiveIntegration, 'UNVERIFIED');
  assert.equal(e2.D_nodeMovedAsExpected, false); });
t('velocity changed but node unmoved: C/D not pass', () => {
  const e = evidenceOfV2({attempted:true,succeeded:true,error:null},
    {x:0,y:0,z:0},{x:3,y:0,z:0},'IMPULSE',obs(0,2,0,2,{velEnd:{x:3,y:0,z:0}}));
  assert.equal(e.B_velocityChanged, true);
  assert.equal(e.C_effectiveIntegration, 'UNVERIFIED');
  assert.equal(e.D_nodeMovedAsExpected, false); });
t('G stale/missing-phase sample UNVERIFIED, event vel not substitute', () => {
  const good = obs(0,2,0,0.3,{velEnd:{x:0,y:0,z:0},contactEvents:1,
    latestRecordedPreContactVelY:-5,preContactSampleFrame:10,
    preContactSamplePhase:'T1-immediately-after-step',preContactSampleSeq:9,contactEventFrame:11,contactEventSeq:10,contactPostVelY:0});
  assert.equal(judgeRunV2('G',good),'PASS');
  assert.equal(judgeRunV2('G',{...good,contactEventFrame:14}),'UNVERIFIED');
  assert.equal(judgeRunV2('G',{...good,preContactSamplePhase:null}),'UNVERIFIED');
  assert.equal(judgeRunV2('G',{...good,preContactSampleFrame:null}),'UNVERIFIED');
  assert.equal(judgeRunV2('G',{...good,latestRecordedPreContactVelY:null,
    contactEventVelY:-5}),'UNVERIFIED'); });
t('paramKey R2.1 fields detected', () => {
  const base={mass:5,physicsEngine:'bullet',impulse:{x:15,y:0,z:0},
    initialRotation:{x:0,y:0,z:0},initialScale:{x:1,y:1,z:1},
    colliderCenter:{x:0,y:0,z:0}};
  const k=paramKeyOf('IMPULSE',base);
  for(const ch of [{physicsEngine:'cannon'},{impulse:{x:14,y:0,z:0}},
    {initialRotation:{x:0,y:90,z:0}},{initialScale:{x:2,y:1,z:1}},
    {colliderCenter:{x:0,y:0.1,z:0}}])
    assert.notEqual(paramKeyOf('IMPULSE',{...base,...ch}),k);
  assert.equal(paramKeyOf('IMPULSE',{...base,creation:'runtime-created'}),k); });
t('init sequence order validated', () => {
  const ok=['create-node','set-position','set-rotation','set-scale',
    'add-to-scene','add-collider','add-rigidbody','set-props',
    'readback-props','activate'];
  assert.equal(validateInitSequence(ok),true);
  assert.equal(validateInitSequence(['create-node','add-to-scene',
    'add-collider','add-rigidbody','set-position','set-rotation',
    'set-scale','activate']),false);
  assert.equal(validateInitSequence(ok.slice(0,5)),false); });

// ---- R2.1.1 init events / position / G seq-phase ----
const evs = names => names.map((event,i)=>({seq:i,event,timestampMs:1000+i}));
const presetOk=['preset-node-loaded','activate-for-setup','add-collider','add-rigidbody','set-props','readback-props','deactivate-after-setup','set-position','set-rotation','set-scale','activate'];
const runtimeOk=['create-node','set-position','set-rotation','set-scale','add-to-scene','add-collider','add-rigidbody','set-props','readback-props','activate'];
t('R2.1.1 preset/runtime truthful init PASS, cross-mode FAIL',()=>{
  assert.equal(validateInitEvents(evs(presetOk),'preset-node-onload-components').verdict,'PASS');
  assert.equal(validateInitEvents(evs(runtimeOk),'runtime-created').verdict,'PASS');
  assert.notEqual(validateInitEvents(evs(runtimeOk),'preset-node-onload-components').verdict,'PASS');
  assert.notEqual(validateInitEvents(evs(presetOk),'runtime-created').verdict,'PASS');});
t('R2.1.1 init negatives all not PASS',()=>{
  const cases=[
    evs(['create-node','add-collider','set-position','set-rotation','set-scale','add-rigidbody','add-to-scene','set-props','readback-props','activate']),
    evs(['create-node','set-position','add-rigidbody','set-rotation','set-scale','add-collider','add-to-scene','set-props','readback-props','activate']),
    evs(runtimeOk.filter(e=>e!=='set-scale')),
    evs([...runtimeOk.slice(0,6),'add-collider',...runtimeOk.slice(6)]),
    evs(runtimeOk.filter(e=>e!=='add-rigidbody')),
    evs(runtimeOk).map((e,i)=>i===3?{...e,seq:1}:e),
    evs(runtimeOk).map((e,i)=>i===3?{...e,timestampMs:1}:e),
    evs([...runtimeOk,'physics-registered'])];
  for(const c of cases) assert.notEqual(validateInitEvents(c,'runtime-created').verdict,'PASS');});
const IDQ={x:0,y:0,z:0,w:1};
const chainOf=(pos={x:0,y:0,z:0},rot=IDQ,scale={x:1,y:1,z:1})=>[{position:pos,rotation:rot,scale}];
// test-mock sync evidence ONLY (production never constructs it)
const syncOk={kind:'verified-transform-sync',source:'test-mock-only',seq:0,timestampMs:999};
const lcOk={created:true,componentsAdded:true,attachedToScene:true,active:true,activeInHierarchy:true,afterPhysicsCallbacks:0,manualStepCalls:0,syncEvidence:syncOk};
const mkReads=(planned,end={x:5,y:2,z:0},worldPlanned=null)=>{
  const wp=worldPlanned??planned; let seq=0;
  const rd=(v,phase,space,lc=null)=>({value:v,seq:++seq,phase,space,
    isWorld:space==='world',source:space==='world'?'node.worldPosition':'node.position',
    timestampMs:1000+seq,lifecycle:lc});
  return {localBefore:rd(planned,'before-activation','local'),
    worldBefore:rd(wp,'before-activation','world'),
    localAfter:rd(planned,'after-activation','local'),
    worldAfter:rd(wp,'after-activation','world'),
    worldPrePhysics:rd(wp,'pre-physics','world',lcOk),
    worldAfterPhysics:rd(end,'after-physics-end','world',lcOk)};};
t('R2.1.3 planned vs actual local/world evidence',()=>{
  const planned={x:0,y:2,z:0};
  assert.equal(validatePositionEvidence(planned,chainOf(),mkReads(planned)).verdict,'PASS');
  const bad=mkReads(planned); bad.localBefore={...bad.localBefore,value:{x:9,y:2,z:0}};
  assert.equal(validatePositionEvidence(planned,chainOf(),bad).verdict,'FAIL');
  const miss=mkReads(planned); miss.localBefore=null;
  assert.equal(validatePositionEvidence(planned,chainOf(),miss).verdict,'UNVERIFIED');
  const miss2=mkReads(planned); miss2.localAfter=null;
  assert.equal(validatePositionEvidence(planned,chainOf(),miss2).verdict,'UNVERIFIED');
  const ph=mkReads(planned); ph.localBefore={...ph.localBefore,phase:'???'};
  assert.equal(validatePositionEvidence(planned,chainOf(),ph).verdict,'UNVERIFIED');
  const sp=mkReads(planned); sp.localBefore={...sp.localBefore,space:'world',isWorld:true};
  assert.equal(validatePositionEvidence(planned,chainOf(),sp).verdict,'UNVERIFIED');});
t('R2.1.1 G seq/phase strict negatives',()=>{
  const good=obs(0,2,0,0.3,{velEnd:{x:0,y:0,z:0},contactEvents:1,
    latestRecordedPreContactVelY:-5,preContactSampleFrame:10,
    preContactSamplePhase:'T1-immediately-after-step',preContactSampleSeq:9,
    contactEventFrame:11,contactEventSeq:10,contactPostVelY:0});
  assert.equal(judgeRunV2('G',good),'PASS');
  for(const ch of [{preContactSampleSeq:null},{preContactSampleSeq:-1},
    {preContactSampleSeq:1.5},{preContactSamplePhase:''},
    {preContactSamplePhase:'T1'},{preContactSamplePhase:'whatever'},
    {preContactSampleSeq:10},{preContactSampleSeq:11},
    {contactEventFrame:15},{latestRecordedPreContactVelY:null},
    {contactEvents:null}])
    assert.equal(judgeRunV2('G',{...good,...ch}),'UNVERIFIED',JSON.stringify(ch));
  assert.ok(PRE_CONTACT_PHASES.includes('T1-after-physics'));});
t('R2.1.1 paramKey uses actual pos, ignores seq-like fields',()=>{
  const base={plannedLocalPosition:{x:0,y:2,z:0},
    actualLocalPositionBeforeActivation:{x:0,y:2,z:0},
    actualLocalPositionAfterActivation:{x:0,y:2,z:0},
    plannedWorldPosition:{x:0,y:2,z:0},parentTransformChain:[]};
  const k=paramKeyOf('G',base);
  assert.notEqual(paramKeyOf('G',{...base,actualLocalPositionAfterActivation:{x:1,y:2,z:0}}),k);
  assert.notEqual(paramKeyOf('G',{...base,plannedWorldPosition:{x:1,y:2,z:0}}),k);
  assert.notEqual(paramKeyOf('G',{...base,parentTransformChain:[{position:{x:1,y:0,z:0}}]}),k);
  assert.equal(paramKeyOf('G',{...base,positionEvidence:{seq:99}}),k);});

// ---- R2.1.2 gate / position / init strict ----
t('R2.1.2 gateVerdict matrix',()=>{
  assert.equal(gateVerdict('PASS','PASS','PASS'),'PASS');
  assert.equal(gateVerdict('PASS','FAIL','PASS'),'FAIL');
  assert.equal(gateVerdict('PASS','PASS','FAIL'),'FAIL');
  assert.equal(gateVerdict('PASS','UNVERIFIED','PASS'),'UNVERIFIED');
  assert.equal(gateVerdict('PASS','PASS','UNVERIFIED'),'UNVERIFIED');
  assert.equal(gateVerdict('PASS',null,null),'UNVERIFIED');
  assert.equal(gateVerdict('PASS'),'UNVERIFIED');
  assert.equal(gateVerdict('FAIL','PASS','PASS'),'FAIL');
  assert.equal(gateVerdict('UNVERIFIED','PASS','PASS'),'UNVERIFIED');
  assert.equal(isValidRun({initVerdict:'PASS',positionVerdict:'PASS'}),true);
  assert.equal(isValidRun({initVerdict:'PASS'}),false);});
t('R2.1.2 contrast rejects invalid/missing-evidence runs',()=>{
  const full=fullSummaries();
  for(const ch of [{initVerdict:'FAIL'},{initVerdict:'UNVERIFIED'},
    {positionVerdict:'FAIL'},{positionVerdict:'UNVERIFIED'},
    {initVerdict:undefined},{positionVerdict:undefined}]){
    const c=contrastSummary(full.map((x,i)=>i===0?{...x,...ch}:x));
    assert.equal(c.completeMatrix,false,JSON.stringify(ch));
    assert.equal(c.scope,'local-only');
    assert.equal(c.contrastC['MANUAL-1'],'UNVERIFIED');}
  assert.equal(contrastSummary(full).completeMatrix,true);});
t('R2.1.3 position source/finite/seq/phase negatives',()=>{
  const planned={x:0,y:2,z:0};
  assert.equal(validatePositionEvidence(planned,chainOf(),mkReads(planned)).verdict,'PASS');
  const muts=[
    r=>r.localBefore.source=undefined, r=>r.localBefore.source='planned',
    r=>r.localBefore.source='node.worldPosition',
    r=>r.worldBefore.source='node.position',
    r=>r.localBefore.value={x:0,y:2},
    r=>r.localBefore.value={x:NaN,y:2,z:0},
    r=>r.localBefore.value={x:Infinity,y:2,z:0},
    r=>r.localBefore.value={x:'0',y:2,z:0},
    r=>r.localAfter.seq=r.worldBefore.seq,
    r=>r.worldAfterPhysics.seq=1,
    r=>r.localBefore.phase='after-activation',
    r=>r.worldAfterPhysics.phase='after-activation',
    r=>r.worldAfterPhysics=null, r=>r.worldBefore=null,
    r=>r.worldBefore.isWorld=false, r=>r.worldBefore.space='local',
    r=>r.localAfter.value={x:1,y:2,z:0},
    r=>r.localAfter.seq=99, r=>r.worldAfterPhysics.source='planned',
    r=>r.worldAfterPhysics.timestampMs=undefined,
    r=>r.worldAfterPhysics.timestampMs=1];
  for(const m of muts){const r=mkReads(planned); m(r);
    assert.notEqual(validatePositionEvidence(planned,chainOf(),r).verdict,'PASS');}
  assert.equal(validatePositionEvidence(planned,chainOf(),
    mkReads(planned,{x:99,y:2,z:0})).verdict,'PASS');});
t('R2.1.3 coordinate transform parent translate/rotate/scale',()=>{
  const planned={x:1,y:0,z:0};
  assert.deepEqual(plannedWorldPosition(planned,chainOf({x:10,y:0,z:0})),{x:11,y:0,z:0});
  const rotZ90={x:0,y:0,z:Math.SQRT1_2,w:Math.SQRT1_2};
  const w=plannedWorldPosition(planned,chainOf({x:0,y:0,z:0},rotZ90));
  assert.ok(Math.abs(w.x)<1e-9&&Math.abs(w.y-1)<1e-9);
  assert.deepEqual(plannedWorldPosition(planned,chainOf({x:0,y:0,z:0},IDQ,{x:2,y:3,z:4})),{x:2,y:0,z:0});
  const nested=[{position:{x:1,y:0,z:0},rotation:IDQ,scale:{x:1,y:1,z:1}},
                {position:{x:10,y:0,z:0},rotation:IDQ,scale:{x:2,y:1,z:1}}];
  assert.deepEqual(plannedWorldPosition({x:0,y:0,z:0},nested),{x:12,y:0,z:0});
  assert.deepEqual(plannedWorldPosition(planned,[]),planned);
  assert.equal(plannedWorldPosition(planned,null),null);
  assert.equal(plannedWorldPosition(planned,undefined),null);
  assert.equal(plannedWorldPosition(planned,chainOf({x:NaN,y:0,z:0})),null);
  assert.equal(plannedWorldPosition(planned,chainOf({x:0,y:0,z:0},{x:0,y:0,z:0,w:0})),null);
  const a=validatePositionEvidence(planned,chainOf(),mkReads(planned));
  const b=validatePositionEvidence(planned,chainOf({x:10,y:0,z:0}),
    mkReads(planned,{x:15,y:0,z:0},{x:11,y:0,z:0}));
  assert.equal(a.verdict,'PASS'); assert.equal(b.verdict,'PASS');
  assert.notDeepEqual(a.plannedWorldPosition,b.plannedWorldPosition);});
t('R2.1.3 world matrix validity negatives never PASS',()=>{
  const planned={x:0,y:2,z:0};
  const muts=[
    r=>r.worldPrePhysics.lifecycle=null,
    r=>r.worldPrePhysics.lifecycle={...lcOk,attachedToScene:false},
    r=>r.worldPrePhysics.lifecycle={...lcOk,active:false},
    r=>r.worldPrePhysics.lifecycle={...lcOk,syncEvidence:null},
    r=>r.worldPrePhysics.lifecycle={...lcOk,syncEvidence:null,afterPhysicsCallbacks:99},
    r=>r.worldPrePhysics.lifecycle={...lcOk,syncEvidence:null,manualStepCalls:99},
    r=>r.worldPrePhysics.lifecycle={...lcOk,created:false},
    r=>r.worldPrePhysics.lifecycle={...lcOk,componentsAdded:false},
    r=>r.worldPrePhysics.lifecycle={...lcOk,activeInHierarchy:false},
    r=>{r.worldPrePhysics.lifecycle={...lcOk,syncEvidence:null};
         r.worldPrePhysics.value={...planned};}];
  for(const m of muts){const r=mkReads(planned); m(r);
    const v=validatePositionEvidence(planned,chainOf(),r);
    assert.notEqual(v.verdict,'PASS'); assert.equal(v.worldMatrixValidity,'UNVERIFIED');}
  // shear: non-uniform parent scale + rotated child chain => UNVERIFIED
  const shearChain=[{position:{x:0,y:0,z:0},rotation:{x:0,y:0,z:0.3826834323650898,w:0.9238795325112867},scale:{x:1,y:1,z:1}},
    {position:{x:0,y:0,z:0},rotation:IDQ,scale:{x:2,y:1,z:1}}];
  const sv=validatePositionEvidence(planned,shearChain,mkReads(planned));
  assert.equal(sv.verdict,'UNVERIFIED'); assert.ok(sv.reasons.includes('transform-shear'));
  assert.equal(plannedWorldPosition(planned,chainOf({x:0,y:0,z:0},IDQ,{x:0,y:1,z:1})),null);
  assert.equal(gateVerdict('PASS','PASS','UNVERIFIED'),'UNVERIFIED');
  const full=fullSummaries();
  const c=contrastSummary(full.map((x,i)=>i===0?{...x,positionVerdict:'UNVERIFIED'}:x));
  assert.equal(c.completeMatrix,false); assert.equal(c.contrastC['MANUAL-1'],'UNVERIFIED');});
t('R2.1.2 init timestamp/seq strict negatives',()=>{
  const base=evs(runtimeOk);
  assert.equal(validateInitEvents(base,'runtime-created').verdict,'PASS');
  const mut=(i,ch)=>base.map((e,j)=>j===i?{...e,...ch}:e);
  const cases=[mut(2,{timestampMs:undefined}),mut(2,{timestampMs:'1002'}),
    mut(2,{timestampMs:NaN}),mut(2,{timestampMs:Infinity}),
    mut(3,{timestampMs:1}),mut(2,{seq:undefined}),mut(2,{seq:1}),
    mut(2,{seq:0}),mut(2,{seq:5}),mut(2,{seq:2.5}),
    mut(2,{event:'bogus-event'}),base.slice(0,7),
    [...base,{seq:8,event:'activate',timestampMs:2000}],
    evs([...runtimeOk.slice(0,7),'physics-registered'])];
  for(const c of cases)
    assert.notEqual(validateInitEvents(c,'runtime-created').verdict,'PASS',
      JSON.stringify(c));
  assert.notEqual(validateInitEvents(evs(presetOk),'runtime-created').verdict,'PASS');
  assert.notEqual(validateInitEvents(evs(runtimeOk),'preset-node-onload-components').verdict,'PASS');});

// ---- R2.1.4 world comparison + sync-evidence gate ----
t('R2.1.4 plannedWorld vs actualWorld: translate/rotate/scale/nested',()=>{
  const planned={x:1,y:0,z:0};
  assert.equal(validatePositionEvidence(planned,chainOf({x:10,y:0,z:0}),
    mkReads(planned,{x:15,y:0,z:0},{x:11,y:0,z:0})).verdict,'PASS');
  const rotZ90={x:0,y:0,z:Math.SQRT1_2,w:Math.SQRT1_2};
  assert.equal(validatePositionEvidence(planned,chainOf({x:0,y:0,z:0},rotZ90),
    mkReads(planned,{x:0,y:5,z:0},{x:0,y:1,z:0})).verdict,'PASS');
  assert.equal(validatePositionEvidence(planned,chainOf({x:0,y:0,z:0},IDQ,{x:2,y:3,z:4}),
    mkReads(planned,{x:9,y:0,z:0},{x:2,y:0,z:0})).verdict,'PASS');
  const nested=[{position:{x:1,y:0,z:0},rotation:IDQ,scale:{x:1,y:1,z:1}},
                {position:{x:10,y:0,z:0},rotation:IDQ,scale:{x:2,y:1,z:1}}];
  assert.equal(validatePositionEvidence({x:0,y:0,z:0},nested,
    mkReads({x:0,y:0,z:0},{x:12,y:3,z:0},{x:12,y:0,z:0})).verdict,'PASS');});
t('R2.1.4 local correct world wrong FAIL (verified sync), no-sync UNVERIFIED',()=>{
  const planned={x:0,y:2,z:0};
  const wrong=mkReads(planned,{x:5,y:2,z:0},{x:99,y:2,z:0});
  const v=validatePositionEvidence(planned,chainOf(),wrong);
  assert.equal(v.verdict,'FAIL');
  assert.ok(v.reasons.includes('planned-actual-world-mismatch'));
  assert.equal(v.worldDelta.x,99);
  const noSync=mkReads(planned,{x:5,y:2,z:0},{x:99,y:2,z:0});
  noSync.worldPrePhysics.lifecycle={...lcOk,syncEvidence:null,afterPhysicsCallbacks:99,manualStepCalls:99};
  const v2=validatePositionEvidence(planned,chainOf(),noSync);
  assert.equal(v2.verdict,'UNVERIFIED');
  assert.ok(v2.reasons.includes('world-mismatch-sync-unverified'));
  // numeric equality + counts/active alone still UNVERIFIED
  const eq=mkReads(planned);
  eq.worldPrePhysics.lifecycle={...lcOk,syncEvidence:null,afterPhysicsCallbacks:99};
  assert.equal(validatePositionEvidence(planned,chainOf(),eq).verdict,'UNVERIFIED');
  eq.worldPrePhysics.lifecycle={...lcOk,syncEvidence:null,manualStepCalls:99};
  assert.equal(validatePositionEvidence(planned,chainOf(),eq).verdict,'UNVERIFIED');});
t('R2.1.4 world read negatives never PASS',()=>{
  const planned={x:0,y:2,z:0};
  const muts=[
    r=>r.worldPrePhysics=null,
    r=>r.worldPrePhysics.source='node.position',
    r=>r.worldPrePhysics.space='local',
    r=>r.worldPrePhysics.value={x:NaN,y:2,z:0},
    r=>r.worldPrePhysics.value={x:Infinity,y:2,z:0},
    r=>r.worldPrePhysics.value={x:'0',y:2,z:0},
    r=>r.worldPrePhysics.lifecycle={...lcOk,syncEvidence:{...syncOk,kind:'callback'}},
    r=>r.worldPrePhysics.lifecycle={...lcOk,syncEvidence:{...syncOk,source:'after-physics-callback'}},
    r=>r.worldPrePhysics.lifecycle={...lcOk,syncEvidence:{...syncOk,source:'after-manual-step'}},
    r=>r.worldPrePhysics.lifecycle={...lcOk,syncEvidence:{...syncOk,seq:99}},
    r=>r.worldPrePhysics.lifecycle={...lcOk,syncEvidence:{...syncOk,timestampMs:99999}},
    r=>r.worldPrePhysics.lifecycle={...lcOk,syncEvidence:{...syncOk,seq:-1}},
    r=>r.worldPrePhysics.lifecycle={...lcOk,syncEvidence:{...syncOk,timestampMs:NaN}},
    r=>r.worldPrePhysics.lifecycle={...lcOk,syncEvidence:{}}];
  for(const m of muts){const r=mkReads(planned); m(r);
    assert.notEqual(validatePositionEvidence(planned,chainOf(),r).verdict,'PASS');}
  assert.equal(validatePositionEvidence(planned,null,mkReads(planned)).verdict,'UNVERIFIED');
  // gate/contrast: UNVERIFIED position cannot valid-PASS or complete matrix
  assert.equal(gateVerdict('PASS','PASS','UNVERIFIED'),'UNVERIFIED');
  const c=contrastSummary(fullSummaries().map((x,i)=>i===0?{...x,positionVerdict:'UNVERIFIED'}:x));
  assert.equal(c.completeMatrix,false); assert.equal(c.contrastC['MANUAL-1'],'UNVERIFIED');});

// ---- R2.1.5 finishRun final-path integration (mock sync only) ----
t('R2.1.5 finalRunGate worldPrePhysics PASS/FAIL/missing/no-sync/counts',()=>{
  const planned={x:0,y:2,z:0};
  const run=(reads)=>finalRunGate('PASS','PASS',planned,chainOf(),reads);
  assert.equal(run(mkReads(planned)).verdict,'PASS');
  assert.equal(run(mkReads(planned)).positionEvidence.verdict,'PASS');
  const wrong=mkReads(planned,{x:5,y:2,z:0},{x:99,y:2,z:0});
  assert.equal(run(wrong).verdict,'FAIL');
  assert.equal(run(wrong).positionEvidence.verdict,'FAIL');
  const miss=mkReads(planned); miss.worldPrePhysics=null;
  assert.equal(run(miss).verdict,'UNVERIFIED');
  const noSync=mkReads(planned);
  noSync.worldPrePhysics.lifecycle={...lcOk,syncEvidence:null};
  assert.equal(run(noSync).verdict,'UNVERIFIED');
  const auto=mkReads(planned);
  auto.worldPrePhysics.lifecycle={...lcOk,syncEvidence:null,afterPhysicsCallbacks:99};
  assert.equal(run(auto).verdict,'UNVERIFIED');
  const man=mkReads(planned);
  man.worldPrePhysics.lifecycle={...lcOk,syncEvidence:null,manualStepCalls:99};
  assert.equal(run(man).verdict,'UNVERIFIED');});
t('R2.1.5 two runs: second missing sample does not reuse first',()=>{
  const planned={x:0,y:2,z:0};
  // mirrors ProbeMain lifecycle: worldPrePhysics reset to null in nextRun
  let worldPrePhysics=mkReads(planned).worldPrePhysics;
  const reads1={...mkReads(planned),worldPrePhysics};
  assert.equal(finalRunGate('PASS','PASS',planned,chainOf(),reads1).verdict,'PASS');
  worldPrePhysics=null; // nextRun reset, second run captures nothing
  const reads2={...mkReads(planned),worldPrePhysics};
  const r2=finalRunGate('PASS','PASS',planned,chainOf(),reads2);
  assert.equal(r2.verdict,'UNVERIFIED');
  assert.ok(r2.positionEvidence.reasons.includes('missing:world-pre-physics'));
  const c=contrastSummary(fullSummaries().map((x,i)=>i===0?
    {...x,verdict:r2.verdict,positionVerdict:r2.positionEvidence.verdict}:x));
  assert.equal(c.completeMatrix,false);
  assert.equal(c.contrastC['MANUAL-1'],'UNVERIFIED');});

// ---- R2.1.6 real ProbeMain.finishRun() final path (A-H) ----
// Fields are injected as the run state nextRun/update would have built;
// finishRun itself is the production method, not a reimplementation.
// Mock sync evidence is test-mock-only (production stays null).
const makeFinishMain = (mutate, mode = 'MANUAL-1') => {
  const planned = { x: 0, y: 2, z: 0 };
  const pm = new ProbeMain();
  const root = new MockNode('SceneRoot');
  pm.node = new MockNode('ProbeRoot'); root.addChild(pm.node);
  const body = new MockNode('RuntimeBody'); root.addChild(body);
  body.setPosition(planned.x, planned.y, planned.z);
  pm.body = body; pm.rb = new MockRigidBody();
  pm.job = { runKey: `P4-${mode}-STATIC-r1`, cell: 'P4', mode,
    exp: 'STATIC', repeat: 1, creation: 'runtime-created', gravityY: 0,
    durationSteps: 30, initialPos: { ...planned }, initialVel: null,
    impulse: null, ground: false };
  pm.phase = 'standby'; pm.aborted = false;
  pm.runStartPos = { ...planned }; pm.parentChain = chainOf();
  const reads = mkReads(planned);
  pm.localBefore = reads.localBefore; pm.localAfter = reads.localAfter;
  pm.posBefore = reads.worldBefore; pm.posAfter = reads.worldAfter;
  pm.worldPrePhysics = reads.worldPrePhysics;
  pm.initEvents = evs(runtimeOk); pm.sampleSeq = 5;
  pm.lifecycle = new RunLifecycle(pm.job.runKey, mode, 30);
  pm.timing = {}; pm.rows = []; pm.summaries = []; pm.frameMs = [];
  pm.velSamplesY = []; pm.manualCallParams = []; pm.paramKey = 'test';
  pm.apiEvidence = { attempted: false, succeeded: false, error: null };
  pm.velBefore = { x: 0, y: 0, z: 0 };
  if (mutate) mutate(pm, reads, planned);
  pm.finishRun(true);
  assert.equal(pm.summaries.length, 1);
  const row = JSON.parse(pm.rows[pm.rows.length - 1]);
  return { pm, summary: pm.summaries[0], row };
};
t('R2.1.6-A finishRun world consistent + mock sync PASS', () => {
  const { summary, row } = makeFinishMain();
  assert.equal(summary.rawVerdict, 'PASS');
  assert.equal(summary.initVerdict, 'PASS');
  assert.equal(summary.positionVerdict, 'PASS');
  assert.equal(summary.verdict, 'PASS');
  assert.deepEqual(row.positionEvidence.worldDelta, { x: 0, y: 0, z: 0 }); });
t('R2.1.6-B finishRun world inconsistent + mock sync FAIL (sentinel consumed)', () => {
  const { summary, row } = makeFinishMain((pm, reads, planned) => {
    pm.worldPrePhysics = mkReads(planned, planned, { x: 99, y: 2, z: 0 })
      .worldPrePhysics; });
  assert.equal(summary.positionVerdict, 'FAIL');
  assert.equal(summary.verdict, 'FAIL');
  assert.equal(row.positionEvidence.worldDelta.x, 99);
  assert.ok(row.positionEvidence.reasons
    .includes('planned-actual-world-mismatch')); });
t('R2.1.6-C finishRun worldPrePhysics missing UNVERIFIED', () => {
  const { summary, row } = makeFinishMain(pm => { pm.worldPrePhysics = null; });
  assert.equal(summary.rawVerdict, 'PASS');
  assert.equal(summary.positionVerdict, 'UNVERIFIED');
  assert.equal(summary.verdict, 'UNVERIFIED');
  assert.ok(row.positionEvidence.reasons.includes('missing:world-pre-physics')); });
t('R2.1.6-D finishRun equal values but no sync evidence UNVERIFIED', () => {
  const { summary } = makeFinishMain(pm => {
    pm.worldPrePhysics.lifecycle = { ...lcOk, syncEvidence: null }; });
  assert.equal(summary.positionVerdict, 'UNVERIFIED');
  assert.equal(summary.verdict, 'UNVERIFIED'); });
t('R2.1.6-E finishRun AUTO callback count cannot replace sync', () => {
  const { summary } = makeFinishMain(pm => {
    pm.afterCount = 999;
    pm.worldPrePhysics.lifecycle = { ...lcOk, syncEvidence: null,
      afterPhysicsCallbacks: 999 }; }, 'AUTO');
  assert.equal(summary.positionVerdict, 'UNVERIFIED');
  assert.equal(summary.verdict, 'UNVERIFIED'); });
t('R2.1.6-F finishRun MANUAL step count cannot replace sync', () => {
  const { summary } = makeFinishMain(pm => {
    pm.manualCalls = 999;
    pm.worldPrePhysics.lifecycle = { ...lcOk, syncEvidence: null,
      manualStepCalls: 999 }; }, 'MANUAL-1');
  assert.equal(summary.positionVerdict, 'UNVERIFIED');
  assert.equal(summary.verdict, 'UNVERIFIED'); });
t('R2.1.6-G real nextRun/update capture, cross-run reset, no reuse', () => {
  const pm = new ProbeMain();
  const root = new MockNode('SceneRoot');
  pm.node = new MockNode('ProbeRoot'); root.addChild(pm.node);
  const jobs = buildMatrix(3).filter(r => r.cell === 'P4'
    && r.mode === 'MANUAL-1' && r.exp === 'STATIC' && r.repeat <= 2);
  assert.equal(jobs.length, 2);
  pm.queue = [...jobs]; pm.summaries = []; pm.rows = [];
  pm.phase = 'running'; pm.aborted = false;
  pm.nextRun();
  assert.equal(pm.job.runKey, jobs[0].runKey);
  assert.equal(pm.worldPrePhysics, null);
  pm.update(1 / 60); // production capture point: pre-physics readback
  assert.ok(pm.worldPrePhysics);
  assert.deepEqual(pm.worldPrePhysics.value, jobs[0].initialPos);
  assert.equal(pm.worldPrePhysics.lifecycle.syncEvidence, null);
  // Explicit test-mock sync only, to prove the PASS wiring; production
  // capture above had syncEvidence=null and would stay UNVERIFIED.
  pm.worldPrePhysics.lifecycle.syncEvidence =
    { kind: 'verified-transform-sync', source: 'test-mock-only',
      seq: 0, timestampMs: 0 };
  pm.finishRun(true); // auto-advances to run 2 via real nextRun()
  assert.equal(pm.summaries[0].verdict, 'PASS');
  assert.equal(pm.summaries[0].positionVerdict, 'PASS');
  assert.equal(pm.job.runKey, jobs[1].runKey);
  assert.equal(pm.worldPrePhysics, null); // reset, run 1 data not reused
  pm.finishRun(true); // run 2 captured nothing -> UNVERIFIED
  assert.equal(pm.summaries.length, 2);
  assert.equal(pm.summaries[1].positionVerdict, 'UNVERIFIED');
  assert.equal(pm.summaries[1].verdict, 'UNVERIFIED'); });
t('R2.1.6-H contrastSummary rejects finishRun FAIL/UNVERIFIED runs', () => {
  const bad = makeFinishMain((pm, reads, planned) => {
    pm.worldPrePhysics = mkReads(planned, planned, { x: 99, y: 2, z: 0 })
      .worldPrePhysics; }).summary;
  const unver = makeFinishMain(pm => { pm.worldPrePhysics = null; }).summary;
  for (const s of [bad, unver]) {
    assert.equal(isValidRun(s), false);
    const c = contrastSummary(fullSummaries()
      .map((x, i) => i === 0 ? { ...x, verdict: s.verdict,
        positionVerdict: s.positionVerdict } : x));
    assert.equal(c.completeMatrix, false);
    assert.equal(c.scope, 'local-only');
    assert.equal(c.contrastC['MANUAL-1'], 'UNVERIFIED'); } });

// ---- R3 first-E3-block fix: official events, two-phase init, timeout, smoke ----
// Mock director is a test double with the real constant VALUES; emitting
// through it proves ProbeMain subscribed the constant, not a wrong string.
// It is NOT Creator/Bullet evidence.
const captureLog = fn => { const lines = []; const orig = console.log;
  console.log = (...a) => lines.push(a.join(' '));
  try { fn(); } finally { console.log = orig; } return lines; };
const makeSceneMain = (presetCount = 1) => {
  mockDirector._handlers.clear();
  const root = new MockNode('SceneRoot');
  const pm = new ProbeMain();
  pm.node = new MockNode('ProbeRoot'); root.addChild(pm.node);
  const presets = [];
  for (let i = 0; i < presetCount; i++) {
    const b = new MockNode('PresetBody' + i); b.active = false;
    root.addChild(b); presets.push(b); }
  return { pm, root, presets };
};
t('R3 onLoad subscribes official Director constants only, onDestroy unsubscribes', () => {
  const { pm } = makeSceneMain(1);
  captureLog(() => pm.onLoad());
  assert.deepEqual([...mockDirector._handlers.keys()].sort(),
    [MockDirector.EVENT_AFTER_PHYSICS, MockDirector.EVENT_BEFORE_PHYSICS].sort());
  assert.equal(mockDirector._handlers.has('AFTER_PHYSICS'), false);
  assert.equal(mockDirector._handlers.has('BEFORE_PHYSICS'), false);
  pm.onDestroy();
  assert.equal(mockDirector._handlers.size, 0); });
t('R3 preset two-phase: onLoad adds no components, setup activates-sets-reads-deactivates', () => {
  const { pm, presets } = makeSceneMain(1);
  captureLog(() => pm.onLoad());
  assert.equal(presets[0].getComponent(MockBoxCollider), null);
  assert.equal(presets[0].getComponent(MockRigidBody), null);
  const lines = captureLog(() => pm.setupPresetPool());
  const col = presets[0].getComponent(MockBoxCollider);
  const rb = presets[0].getComponent(MockRigidBody);
  assert.ok(col && rb);
  assert.deepEqual({ x: col.size.x, y: col.size.y, z: col.size.z },
    { x: 0.6, y: 0.6, z: 0.6 });
  assert.equal(rb.mass, 5); assert.equal(presets[0].active, false);
  assert.ok(lines.some(l => l.includes('INIT-READBACK') && l.includes('"ok":true')));
  const ev = pm.presetEvents.get(presets[0]).map(e => e.event);
  assert.deepEqual(ev, presetOk.slice(0, 7)); });
t('R3 AUTO advances only on official after-physics event, wrong string does nothing', () => {
  const { pm } = makeSceneMain(1);
  captureLog(() => { pm.onLoad(); pm.startSmoke(); });
  assert.equal(pm.job.runKey, 'P1-AUTO-F-r1');
  mockDirector.emit('AFTER_PHYSICS');
  assert.equal(pm.afterCount, 0);
  mockDirector.emit(MockDirector.EVENT_AFTER_PHYSICS);
  assert.equal(pm.afterCount, 1);
  assert.equal(pm.lifecycle.afterPhysicsCallbacks, 1); });
t('R3 timeout logic boundaries', () => {
  assert.equal(RUN_TIMEOUT_MS, 3000);
  assert.equal(isRunTimedOut(3000, 0), false);
  assert.equal(isRunTimedOut(3001, 0), true);
  assert.equal(isRunTimedOut(9000, 8000), false);
  assert.equal(isRunTimedOut(11001, 8000), true); });
t('R3 callback missing >3s -> BLOCKED, batch stopped, log kept', () => {
  const { pm } = makeSceneMain(2);
  const lines = captureLog(() => { pm.onLoad(); pm.startSmoke();
    for (let i = 0; i < 4; i++) pm.update(1); });
  assert.equal(pm.summaries.length, 1);
  assert.equal(pm.summaries[0].verdict, 'BLOCKED');
  assert.equal(pm.queue.length, 0); assert.equal(pm.job, null);
  assert.equal(pm.phase, 'done');
  assert.ok(lines.some(l => l.includes('BLOCKED-TIMEOUT')
    && l.includes('P1-AUTO-F-r1')));
  const row = JSON.parse(pm.rows[pm.rows.length - 1]);
  assert.equal(row.kind, 'BLOCKED-TIMEOUT');
  assert.equal(row.afterPhysicsCallbacks, 0);
  assert.ok('lastSample' in row); });
t('R3 normal smoke round -> END + SUMMARY runs=1 (mock physics labelled)', () => {
  const { pm } = makeSceneMain(1);
  const lines = captureLog(() => { pm.onLoad(); pm.startSmoke();
    // Test double only: move body down each frame to stand in for Bullet
    // integration; proves END/SUMMARY wiring, not real physics.
    for (let i = 0; i < 90 && pm.job; i++) {
      pm.body.setPosition(0, 5 - (i + 1) * 0.08, 0);
      pm.update(1 / 60);
      mockDirector.emit(MockDirector.EVENT_AFTER_PHYSICS); }
    pm.summary(); });
  assert.equal(pm.summaries.length, 1);
  assert.ok(pm.rows.some(r => JSON.parse(r).kind === 'END'));
  const sum = lines.find(l => l.includes('[PROBE] SUMMARY'));
  assert.ok(sum && JSON.parse(sum.slice(sum.indexOf('{'))).runs === 1);
  assert.ok(lines.some(l => l.includes('[PROBE] END P1-AUTO-F-r1')));
  const end = JSON.parse(pm.rows.find(r => JSON.parse(r).kind === 'END'));
  assert.ok(end.displacement > 0, 'smoke displacement must be > 0'); });
t('R3 setup failure/readback mismatch gates batch start', () => {
  const { pm, presets } = makeSceneMain(1);
  presets[0].addComponent = () => { throw new Error('mock setup fail'); };
  const lines = captureLog(() => { pm.onLoad(); pm.startSmoke(); });
  assert.equal(pm.job, null); assert.equal(pm.summaries.length, 0);
  assert.ok(lines.some(l => l.includes('BLOCKED-SETUP'))); });
t('R3 pool shortage gates full batch, smoke evidence kept', () => {
  const { pm } = makeSceneMain(1);
  captureLog(() => { pm.onLoad(); pm.startSmoke();
    for (let i = 0; i < 90 && pm.job; i++) { pm.update(1 / 60);
      mockDirector.emit(MockDirector.EVENT_AFTER_PHYSICS); } });
  assert.equal(pm.summaries.length, 1);
  const lines = captureLog(() => { pm.selected = ['P1','P2','P3','P4'];
    pm.startLegacyBatch(); });
  assert.ok(lines.some(l => l.includes('BLOCKED-POOL')));
  assert.equal(pm.summaries.length, 1); });

// ---- YLJ-MOTION-PROBE-003 causal E2 (mock wiring only, NOT E3) ----
t('003 screening 17 cells exact order B3a-B3b-B3', () => {
  const q = buildCausalScreening();
  assert.equal(q.length, 17);
  assert.deepEqual(q.map(r=>r.cell),
    ['A0','A1','A2','A3','A4','A5','A6','B0','B1','B2','B3a','B3b','B3','B4','B5','B6','B7']);
  assert.deepEqual(CAUSAL_CELLS, q.map(r=>r.cell));
  assert.ok(q.filter(r=>r.group==='A').every(r=>r.exp==='HVEL'&&r.steps===180&&r.mode==='MANUAL'));
  assert.ok(q.filter(r=>r.group==='B').every(r=>r.exp==='G'&&r.steps===120&&r.mode==='AUTO'));
  assert.equal(q.find(r=>r.cell==='B4').conclusionBoundary,'path-only');
  assert.equal(q.find(r=>r.cell==='B6').conclusionBoundary,'record-only');
  assert.equal(q.find(r=>r.cell==='B3').conclusionBoundary,'combination-only'); });
t('003 judge A frozen thresholds boundaries', () => {
  assert.equal(judgeCausalA('HVEL',11.5,true,true),'PASS');
  assert.equal(judgeCausalA('HVEL',12.5,true,true),'PASS');
  assert.equal(judgeCausalA('HVEL',0.009,true,true),'FAIL');
  assert.equal(judgeCausalA('HVEL',5,true,true),'UNVERIFIED');
  assert.equal(judgeCausalA('HVEL',12,false,true),'UNVERIFIED');
  assert.equal(judgeCausalA('HVEL',12,true,false),'UNVERIFIED');
  assert.equal(judgeCausalA('F',4.7,true,true),'PASS');
  assert.equal(judgeCausalA('F',5.4,true,true),'PASS');
  assert.equal(judgeCausalA('IMPULSE',8.5,true,true),'PASS');
  assert.equal(judgeCausalA('IMPULSE',9.3,true,true),'PASS'); });
t('003 judge B frozen thresholds + B6 record only', () => {
  const ok={complete:true,evidenceOk:true,contacts:1,endY:0.3,velEndY:0.1,minY:0.2,displacement:1.7};
  assert.equal(judgeCausalB(ok),'PASS');
  assert.equal(judgeCausalB({...ok,contacts:0}),'UNVERIFIED');
  assert.equal(judgeCausalB({complete:true,evidenceOk:true,contacts:0,endY:-18,velEndY:-20,minY:-18,displacement:20}),'FAIL');
  assert.equal(judgeCausalB({...ok,endY:0.46}),'UNVERIFIED');
  assert.equal(judgeCausalB({...ok,minY:-0.11}),'UNVERIFIED');
  assert.equal(judgeCausalB({...ok,evidenceOk:false}),'UNVERIFIED'); });
t('003 filter math actual values no preset default', () => {
  assert.deepEqual(filterMath(2,3,1,2),{bodyToGround:true,groundToBody:true,mutual:true});
  assert.equal(filterMath(2,3,4,2).mutual,false);
  assert.equal(filterMath(0,0,0,0).mutual,false);
  assert.equal(filterMath('UNVERIFIED',3,1,2).mutual,'UNVERIFIED'); });
t('003 stage2 planner forks independent, baseline stop, cross A+B winners', () => {
  const base=buildCausalScreening().map(r=>({cell:r.cell,verdict:'FAIL'}));
  let plan=planCausalStage2(base,[]);
  assert.equal(plan.stop,false); assert.equal(plan.runs.length,0);
  const fork=base.map(x=>['A1','A4','B2'].includes(x.cell)?{...x,verdict:'PASS'}:x);
  plan=planCausalStage2(fork,['A1','B2']);
  // 3 forks x2 confirm + A1+B2 winners F/IMPULSE x3 each; no sharing
  assert.equal(plan.runs.length,6+12);
  assert.equal(plan.runs.filter(r=>r.cell==='A1'&&r.stage==='confirm').length,2);
  assert.equal(plan.runs.filter(r=>r.cell==='B2'&&r.stage==='confirm').length,2);
  for(const c of ['A1','B2']) for(const e of ['F','IMPULSE'])
    assert.equal(plan.runs.filter(r=>r.cell===c&&r.stage==='cross'&&r.exp===e).length,3,c+e);
  assert.ok(plan.runs.filter(r=>r.cell==='B2'&&r.stage==='cross')
    .every(r=>r.group==='B'&&r.mode==='AUTO'));
  const bad=base.map(x=>x.cell==='A0'?{...x,verdict:'PASS'}:x);
  assert.equal(planCausalStage2(bad,[]).stop,true);
  const badB=base.map(x=>x.cell==='B0'?{...x,verdict:'PASS'}:x);
  assert.equal(planCausalStage2(badB,[]).stop,true); });
t('003 main causal screening wiring order/log/destroy (mock)', () => {
  const { pm } = makeSceneMain(2);
  const lines=captureLog(()=>{ pm.onLoad(); pm.startCausal();
    for(let i=0;i<6000 && (pm.causalJob||pm.causalPendingNext);i++){ if(pm.causalJob?.group==='B'&&pm.causalBody) pm.causalBody.setPosition(0,pm.causalBody.worldPosition.y-0.2,0); pm.update(1/60);
      mockDirector.emit(MockDirector.EVENT_AFTER_PHYSICS); } });
  assert.equal(pm.causalSummaries.length,17);
  assert.deepEqual(pm.causalSummaries.map(x=>x.cell),
    ['A0','A1','A2','A3','A4','A5','A6','B0','B1','B2','B3a','B3b','B3','B4','B5','B6','B7']);
  assert.ok(lines.some(l=>l.includes('CAUSAL-START runs=17')));
  assert.ok(lines.some(l=>l.includes('CAUSAL-DONE')));
  const begins=pm.rows.map(r=>JSON.parse(r)).filter(r=>r.kind==='CAUSAL-BEGIN');
  assert.equal(begins.length,17);
  assert.ok(begins.every(r=>r.variable && r.events && r.bodyReadback));
  const b3a=begins.find(r=>r.cell==='B3a');
  assert.ok('filterMath' in b3a && 'groundReadback' in b3a);
  assert.equal(pm.causalJob,null); });

t('003 A3/A6 timing event order + AUTO no manual step (mock)', () => {
  const { pm } = makeSceneMain(2);
  captureLog(()=>{ pm.onLoad(); pm.startCausal();
    for(let i=0;i<6000 && (pm.causalJob||pm.causalPendingNext);i++){ if(pm.causalJob?.group==='B'&&pm.causalBody) pm.causalBody.setPosition(0,pm.causalBody.worldPosition.y-0.2,0); pm.update(1/60);
      mockDirector.emit(MockDirector.EVENT_AFTER_PHYSICS); } });
  const ends=pm.rows.map(r=>JSON.parse(r)).filter(r=>r.kind==='CAUSAL-END');
  const ev=c=>ends.find(r=>r.cell===c).events.map(e=>e.event);
  assert.ok(ev('A3').indexOf('step') < ev('A3').indexOf('write-velocity'));
  assert.ok(ev('A6').indexOf('cross-frame-wait-done')
    < ev('A6').indexOf('write-velocity'));
  assert.ok(ev('A6').indexOf('write-velocity') < ev('A6').indexOf('step'));
  assert.ok(!ev('B0').includes('step')); // AUTO: no manual step call
  assert.ok(ev('A4').includes('emit-events'));
  assert.ok(!ev('A0').includes('emit-events')); });

t('003 stage2 B winners not omitted, boundaries, no mixing', () => {
  const base=buildCausalScreening().map(r=>({cell:r.cell,verdict:'FAIL'}));
  const cells=['B1','B3a','B3b','B3','B4','B5','B7','B6'];
  const screen=base.map(x=>cells.includes(x.cell)?{...x,verdict:'PASS'}:x);
  const plan=planCausalStage2(screen,[...cells,'B6','A0','B0','B1']);
  assert.equal(plan.stop,false);
  assert.ok(!plan.forks.includes('B6'));
  for(const c of cells.filter(c=>c!=='B6')) {
    assert.equal(plan.runs.filter(r=>r.cell===c&&r.stage==='confirm').length,2,c);
    for(const e of ['F','IMPULSE'])
      assert.deepEqual(plan.runs.filter(r=>r.cell===c&&r.stage==='cross'&&r.exp===e)
        .map(r=>r.repeat),[1,2,3],c+e); }
  assert.equal(plan.runs.filter(r=>r.cell==='B6').length,0);
  assert.equal(plan.runs.find(r=>r.cell==='B3'&&r.stage==='cross').conclusionBoundary,'combination-only');
  assert.equal(plan.runs.find(r=>r.cell==='B4'&&r.stage==='cross').conclusionBoundary,'path-only');
  // each cross run carries exactly one cell/variable: no stacked mechanisms
  assert.ok(plan.runs.filter(r=>r.stage==='cross')
    .every(r=>r.runKey===`CAUSAL-${r.cell}-${r.exp}-r${r.repeat}`)); });
t('003 main stage2 wiring B winner cross + inconsistent confirm excluded (mock)', () => {
  const { pm } = makeSceneMain(4);
  captureLog(()=>{ pm.onLoad(); });
  const scr=buildCausalScreening().map(r=>({cell:r.cell,exp:r.exp,stage:'screen',runKey:r.runKey,
    verdict:['B2','B7'].includes(r.cell)?'PASS':'FAIL'}));
  const conf=[2,3].flatMap(r=>[
    {cell:'B2',exp:'G',stage:'confirm',repeat:r,runKey:`CAUSAL-B2-G-r${r}`,verdict:'PASS'},
    {cell:'B7',exp:'G',stage:'confirm',repeat:r,runKey:`CAUSAL-B7-G-r${r}`,verdict:r===2?'PASS':'FAIL'}]);
  pm.causalSummaries=[...scr,...conf]; pm.causalStage2Phase='confirm-done';
  const lines=captureLog(()=>{ pm.startCausalStage2();
    for(let i=0;i<9000 && (pm.causalJob||pm.causalPendingNext);i++){
      pm.update(1/60); mockDirector.emit(MockDirector.EVENT_AFTER_PHYSICS); } });
  const cross=pm.causalSummaries.filter(x=>x.stage==='cross');
  assert.equal(cross.length,6);
  assert.ok(cross.every(x=>x.cell==='B2'));
  assert.equal(cross.filter(x=>x.exp==='F').length,3);
  assert.equal(cross.filter(x=>x.exp==='IMPULSE').length,3);
  assert.ok(cross.every(x=>x.confirmedFixedSteps==='UNVERIFIED'
    && typeof x.callbacks==='number' && x.nominalSteps>0
    && x.nominalDurationMs>0 && x.fixedTimeStep>0 && 'maxSubSteps' in x));
  assert.ok(lines.some(l=>l.includes('CAUSAL-STAGE2'))); });
t('003 main stage2 baseline not reproduced stops (mock)', () => {
  const { pm } = makeSceneMain(2);
  captureLog(()=>{ pm.onLoad(); });
  pm.causalSummaries=buildCausalScreening().map(r=>({cell:r.cell,exp:r.exp,
    stage:'screen',verdict:r.cell==='B0'?'PASS':'FAIL'}));
  const lines=captureLog(()=>pm.startCausalStage2());
  assert.equal(pm.causalQueue.length,0);
  assert.ok(lines.some(l=>l.includes('baseline-not-reproduced'))); });


t('003 B4 preset ground exists at setup + stage2 abort-resume (mock)', () => {
  const { pm } = makeSceneMain(4);
  captureLog(()=>{ pm.onLoad(); pm.startCausal(); });
  assert.ok(pm.causalPresetGround);
  assert.equal(pm.causalPresetGround.active,false);
  // abort screening, inject screen results, V queues confirms; abort; V resumes missing only
  captureLog(()=>pm.abort());
  pm.causalSummaries=buildCausalScreening().map(r=>({cell:r.cell,exp:r.exp,
    stage:'screen',runKey:r.runKey,verdict:r.cell==='B2'?'PASS':'FAIL'}));
  captureLog(()=>pm.startCausalStage2());
  assert.deepEqual(pm.causalQueue.map(r=>r.runKey),
    ['CAUSAL-B2-G-r2','CAUSAL-B2-G-r3']);
  pm.causalSummaries.push({cell:'B2',exp:'G',stage:'confirm',repeat:2,
    runKey:'CAUSAL-B2-G-r2',verdict:'PASS'});
  pm.causalQueue=[]; pm.causalPendingNext=false; // simulate abort mid-confirm
  captureLog(()=>pm.startCausalStage2());
  assert.deepEqual(pm.causalQueue.map(r=>r.runKey),['CAUSAL-B2-G-r3']); });

t('003 ruling B0 kinematic FAIL despite mask config mismatch', () => {
  const b0={complete:true,evidenceOk:true,configMismatch:true,contacts:0,
    endY:-16.1667,velEndY:-20,minY:-18.1667,displacement:20.1667};
  assert.equal(judgeCausalB(b0),'FAIL');
  assert.equal(judgeCausalB({...b0,contacts:1,endY:0.3,velEndY:0.1,
    minY:0.2,displacement:1.7}),'PASS');
  assert.equal(judgeCausalB({...b0,evidenceOk:false}),'UNVERIFIED'); });
t('003 ruling readback mismatch is not missing field', () => {
  const c=classifyReadback({colliderGroup:1,colliderMask:1,rbType:2},
    {colliderGroup:1,colliderMask:2,rbType:2});
  assert.equal(c.requiredFieldsPresent,true);
  assert.deepEqual(c.missingFields,[]);
  assert.deepEqual(c.configMismatches,['colliderMask']);
  const m=classifyReadback({colliderGroup:1,colliderMask:'UNVERIFIED'},
    {colliderGroup:1,colliderMask:2,rbType:2});
  assert.equal(m.requiredFieldsPresent,false);
  assert.deepEqual(m.missingFields,['colliderMask','rbType']);
  assert.deepEqual(m.configMismatches,[]); });
t('003 ruling B3 mechanism UNVERIFIED, kinematic verdict kept', () => {
  for(const c of ['B3a','B3b','B3']) {
    assert.equal(causalMechanismVerdict(c,'PASS',false),'UNVERIFIED');
    assert.equal(causalMechanismVerdict(c,'FAIL','UNVERIFIED'),'UNVERIFIED');
    assert.equal(causalMechanismVerdict(c,'PASS',true),c==='B3'?'UNVERIFIED':'PASS'); }
  assert.equal(causalMechanismVerdict('B0','FAIL',false),'UNVERIFIED');
  assert.equal(causalMechanismVerdict('B6','UNVERIFIED',true),'UNVERIFIED');
  assert.equal(judgeCausalA('HVEL',12,true,true,true),'UNVERIFIED'); });
t('003 ruling main B0 mask readback 1 still FAIL, batch continues (mock)', () => {
  const orig=MockBoxCollider.prototype.setMask;
  MockBoxCollider.prototype.setMask=function(m){ this._mask=m===2?1:m; };
  try {
    const { pm } = makeSceneMain(2);
    captureLog(()=>{ pm.onLoad(); pm.startCausal();
      for(let i=0;i<6000 && (pm.causalJob||pm.causalPendingNext);i++){
        if(pm.causalJob?.group==='B'&&pm.causalBody)
          pm.causalBody.setPosition(0,pm.causalBody.worldPosition.y-0.2,0);
        pm.update(1/60);
        mockDirector.emit(MockDirector.EVENT_AFTER_PHYSICS); } });
    assert.equal(pm.causalSummaries.length,17);
    const b0=pm.causalSummaries.find(x=>x.cell==='B0');
    assert.equal(b0.verdict,'FAIL');
    assert.equal(b0.mechanismVerdict,'UNVERIFIED');
    assert.ok(b0.setupEvidence.configMismatches.includes('ground.colliderMask'));
    assert.equal(b0.setupEvidence.requiredFieldsPresent,true);
    assert.equal(b0.setupEvidence.initError,false);
    assert.equal(b0.filterMath.mutual,false);
  } finally { MockBoxCollider.prototype.setMask=orig; } });
t('003 ruling E3 keys: Enter/0/S/digits ignored, C once only (mock)', () => {
  const { pm } = makeSceneMain(2);
  const lines=captureLog(()=>{ pm.onLoad();
    for(const k of [13,48,83,49]) pm.onKey({keyCode:k});
    assert.equal(pm.job,null); assert.equal(pm.queue.length,0);
    assert.equal(pm.causalJob,null); assert.equal(pm.causalQueue.length,0);
    pm.onKey({keyCode:67}); pm.onKey({keyCode:67});
    pm.abort(); pm.onKey({keyCode:67}); });
  assert.equal(lines.filter(l=>l.includes('CAUSAL-START runs=17')).length,1);
  assert.equal(lines.filter(l=>l.includes('KEY-IGNORED')).length,4);
  assert.ok(lines.some(l=>l.includes('CAUSAL-START-IGNORED'))); });

t('003 ruling B3/B4 boundary + stage2 eligibility needs mutual', () => {
  assert.equal(causalMechanismVerdict('B3','PASS',true),'UNVERIFIED');
  assert.equal(causalMechanismVerdict('B4','PASS',true),'UNVERIFIED');
  assert.equal(causalStage2Eligible('B3','PASS',true),true);
  assert.equal(causalStage2Eligible('B3a','PASS',false),false);
  assert.equal(causalStage2Eligible('B1','PASS',false),false);
  assert.equal(causalStage2Eligible('B1','PASS',true),true);
  assert.equal(causalStage2Eligible('A1','PASS',null),true);
  const base=buildCausalScreening().map(r=>({cell:r.cell,
    verdict:['B1','B2'].includes(r.cell)?'PASS':'FAIL',
    eligible:r.cell==='B2'}));
  const plan=planCausalStage2(base,['B1','B2']);
  assert.deepEqual(plan.forks,['B2']);
  assert.equal(plan.runs.filter(r=>r.cell==='B1').length,0); });
t('003 ruling default-filter group/mask presence still required', () => {
  const c=classifyReadback({colliderGroup:'UNVERIFIED',colliderMask:0},
    {},['colliderGroup','colliderMask']);
  assert.equal(c.requiredFieldsPresent,false);
  assert.deepEqual(c.missingFields,['colliderGroup']);
  assert.deepEqual(c.configMismatches,[]); });
t('003 B-IMPULSE early-sample +X velocity evidence (core)', () => {
  const smp=(step,x,ok=true)=>({step,tag:'after-physics',velOk:ok,
    vel:ok?{x,y:-0.1,z:0}:null});
  const pos=impulseVelocityEvidence([smp(1,0),smp(2,3),smp(3,2.9)]);
  assert.equal(pos.positiveX,true); assert.equal(pos.maxVelX,3);
  assert.equal(pos.firstPositiveStep,2);
  const none=impulseVelocityEvidence([smp(1,0),smp(2,0.01),smp(3,-1)]);
  assert.equal(none.positiveX,false); assert.equal(none.readableCount,3);
  const unread=impulseVelocityEvidence([smp(1,null,false),smp(2,NaN),
    {step:3,tag:'after-physics',velOk:true,vel:{x:Infinity,y:0,z:0}}]);
  assert.equal(unread.positiveX,false); assert.equal(unread.readableCount,0);
  assert.equal(unread.unreadableCount,3);
  // late +X beyond first-5 window does not count as early evidence
  const late=impulseVelocityEvidence([smp(1,0),smp(2,0),smp(3,0),
    smp(4,0),smp(5,0),smp(6,3)]);
  assert.equal(late.positiveX,false); assert.equal(late.checkedCount,5);
  // one reliable +X among unreadable still evidences, counts recorded
  const mixed=impulseVelocityEvidence([smp(1,null,false),smp(2,3)]);
  assert.equal(mixed.positiveX,true); assert.equal(mixed.unreadableCount,1);
  assert.equal(impulseVelocityEvidence([]).positiveX,false); });
t('003 B-IMPULSE main wiring: displacement alone never PASS (mock)', () => {
  const run=(samples,velEnd)=>{ const { pm }=makeSceneMain(2);
    captureLog(()=>pm.onLoad());
    pm.causalJob={runKey:'CAUSAL-B2-IMPULSE-r1',group:'B',cell:'B2',
      variable:'sync-once-after-ground',exp:'IMPULSE',mode:'AUTO',
      steps:180,repeat:1,stage:'cross',conclusionBoundary:'mechanism'};
    pm.causalBody=new MockNode('CausalBody');
    pm.causalBody.setPosition(9,0.3,0); // final deltaX=9 auxiliary
    pm.causalGround=null; pm.causalPresetGround=null;
    pm.causalRb=new MockRigidBody(); pm.causalRb._vel={...velEnd};
    pm.causalStartPos={x:0,y:2,z:0}; pm.causalMinY=0.2;
    pm.causalContacts=1; pm.causalSteps=180; pm.causalSamples=samples;
    pm.causalEvents=[]; pm.causalQueue=[]; pm.causalSummaries=[];
    pm.causalSetupEvidence={requiredFieldsPresent:true,initError:false,
      configMismatches:[]};
    pm.causalFilterMath={mutual:true};
    captureLog(()=>pm.finishCausal(true));
    return pm.causalSummaries[0]; };
  const smp=(step,x,ok=true)=>({step,tag:'after-physics',velOk:ok,
    vel:ok?{x,y:0,z:0}:null});
  const pos=run([smp(1,3),smp(2,2.9)],{x:3,y:0,z:0});
  assert.equal(pos.verdict,'PASS');
  assert.equal(pos.impulseEvidence.positiveX,true);
  assert.equal(pos.impulseEvidence.finalDeltaX,9);
  assert.equal(pos.impulseEvidence.finalDeltaXRole,'auxiliary-only');
  assert.equal(pos.impulseEvidence.firstSamples.length,2);
  const none=run([smp(1,0),smp(2,0)],{x:0,y:0,z:0});
  assert.equal(none.verdict,'UNVERIFIED'); // deltaX=9 alone insufficient
  assert.equal(none.impulseEvidence.positiveX,false);
  const unread=run([smp(1,null,false),smp(2,null,false)],{x:3,y:0,z:0});
  assert.equal(unread.verdict,'UNVERIFIED');
  assert.equal(unread.impulseEvidence.unreadableCount,2); });
console.log(`E2 ${n}/${n} PASS`);
