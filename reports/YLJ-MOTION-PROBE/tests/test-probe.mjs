import assert from 'node:assert';
import { buildMatrix, judgeRun, judgeRunV2, evidenceOf, evidenceOfV2, contrastC, contrastSummary, RunLifecycle, snap, expected, FIXED, paramKeyOf, validateInitSequence, simulateAutoFrames, validateInitEvents, validatePositionEvidence, PRE_CONTACT_PHASES, gateVerdict, isValidRun }
  from '../assets/scripts/ProbeCore.ts';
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
    'add-collider','add-rigidbody','add-to-scene','activate'];
  assert.equal(validateInitSequence(ok),true);
  assert.equal(validateInitSequence(['create-node','add-to-scene',
    'add-collider','add-rigidbody','set-position','set-rotation',
    'set-scale','activate']),false);
  assert.equal(validateInitSequence(ok.slice(0,5)),false); });

// ---- R2.1.1 init events / position / G seq-phase ----
const evs = names => names.map((event,i)=>({seq:i,event,timestampMs:1000+i}));
const presetOk=['preset-node-loaded','onload-add-collider','onload-add-rigidbody','set-position','set-rotation','set-scale','activate'];
const runtimeOk=['create-node','set-position','set-rotation','set-scale','add-collider','add-rigidbody','add-to-scene','activate'];
t('R2.1.1 preset/runtime truthful init PASS, cross-mode FAIL',()=>{
  assert.equal(validateInitEvents(evs(presetOk),'preset-node-onload-components').verdict,'PASS');
  assert.equal(validateInitEvents(evs(runtimeOk),'runtime-created').verdict,'PASS');
  assert.notEqual(validateInitEvents(evs(runtimeOk),'preset-node-onload-components').verdict,'PASS');
  assert.notEqual(validateInitEvents(evs(presetOk),'runtime-created').verdict,'PASS');});
t('R2.1.1 init negatives all not PASS',()=>{
  const cases=[
    evs(['create-node','add-collider','set-position','set-rotation','set-scale','add-rigidbody','add-to-scene','activate']),
    evs(['create-node','set-position','add-rigidbody','set-rotation','set-scale','add-collider','add-to-scene','activate']),
    evs(runtimeOk.filter(e=>e!=='set-scale')),
    evs([...runtimeOk.slice(0,5),'add-collider',...runtimeOk.slice(5)]),
    evs(runtimeOk.filter(e=>e!=='add-rigidbody')),
    evs(runtimeOk).map((e,i)=>i===3?{...e,seq:1}:e),
    evs(runtimeOk).map((e,i)=>i===3?{...e,timestampMs:1}:e),
    evs([...runtimeOk,'physics-registered'])];
  for(const c of cases) assert.notEqual(validateInitEvents(c,'runtime-created').verdict,'PASS');});
t('R2.1.1 planned vs actual position evidence',()=>{
  const planned={x:0,y:2,z:0};
  const rd=(v,phase,seq=1,isWorld=true)=>({value:v,source:'node.worldPosition',seq,phase,isWorld});
  const ap=rd({x:5,y:2,z:0},'after-physics-end',3);
  assert.equal(validatePositionEvidence(planned,rd(planned,'before-activation'),rd(planned,'after-activation',2),ap).verdict,'PASS');
  assert.equal(validatePositionEvidence(planned,rd({x:9,y:2,z:0},'before-activation'),rd(planned,'after-activation',2),ap).verdict,'FAIL');
  assert.equal(validatePositionEvidence(planned,null,rd(planned,'after-activation',2),ap).verdict,'UNVERIFIED');
  assert.equal(validatePositionEvidence(planned,rd(planned,'before-activation'),null,ap).verdict,'UNVERIFIED');
  assert.equal(validatePositionEvidence(planned,rd(planned,'???'),rd(planned,'after-activation',2),ap).verdict,'UNVERIFIED');
  assert.equal(validatePositionEvidence(planned,rd(planned,'before-activation',1,false),rd(planned,'after-activation',2),ap).verdict,'UNVERIFIED');});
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
  const base={plannedInitialPos:{x:0,y:2,z:0},
    actualWorldPosBeforeActivation:{x:0,y:2,z:0},
    actualWorldPosAfterActivation:{x:0,y:2,z:0}};
  const k=paramKeyOf('G',base);
  assert.notEqual(paramKeyOf('G',{...base,actualWorldPosAfterActivation:{x:1,y:2,z:0}}),k);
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
t('R2.1.2 position source/finite/seq/phase negatives',()=>{
  const planned={x:0,y:2,z:0};
  const rd=(v,phase,seq=1,extra={})=>({value:v,source:'node.worldPosition',seq,phase,isWorld:true,...extra});
  const B=()=>rd(planned,'before-activation',1), A=()=>rd(planned,'after-activation',2),
    P=()=>rd({x:5,y:2,z:0},'after-physics-end',3);
  assert.equal(validatePositionEvidence(planned,B(),A(),P()).verdict,'PASS');
  const cases=[
    [ {...B(),source:undefined},A(),P()],[ {...B(),source:'planned'},A(),P()],
    [ {...B(),source:'node.position'},A(),P()],
    [ rd({x:0,y:2},'before-activation',1),A(),P()],
    [ rd({x:NaN,y:2,z:0},'before-activation',1),A(),P()],
    [ rd({x:Infinity,y:2,z:0},'before-activation',1),A(),P()],
    [ B(),rd(planned,'after-activation',1),P()],
    [ B(),A(),rd({x:5,y:2,z:0},'after-physics-end',2)],
    [ rd(planned,'after-activation',1),A(),P()],
    [ B(),A(),rd({x:5,y:2,z:0},'after-activation',3)],
    [ B(),A(),null],[ B(),A(),undefined],
    [ {...B(),isWorld:false},A(),P()],
    [ rd(planned,'before-activation',1),rd({x:1,y:2,z:0},'after-activation',2),P()],
    [ B(),rd(planned,'after-activation',5),P()],
    [ {...P(),source:'planned'} && B(),A(),{...P(),source:'planned'}]];
  for(const [b,a,p] of cases)
    assert.notEqual(validatePositionEvidence(planned,b,a,p).verdict,'PASS',
      JSON.stringify([b,a,p]));
  // after-physics moved far from planned is expected, not a mismatch
  assert.equal(validatePositionEvidence(planned,B(),A(),
    rd({x:99,y:2,z:0},'after-physics-end',3)).verdict,'PASS');});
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

console.log(`E2 ${n}/${n} PASS`);
