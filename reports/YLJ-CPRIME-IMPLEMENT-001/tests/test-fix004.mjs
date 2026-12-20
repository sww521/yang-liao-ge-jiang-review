// FIX-004 两项定点补修专项 E2（YLJ-CPRIME-M5M6-FIX-004）Node 纯逻辑，非 Creator/Bullet。
// 负例真调 MotionCPrime.step 连续性验证 / validateLedger 独立重放。
import { MotionCPrime, validateLedger } from '../src/MotionCPrime.ts';
import { ActionManager } from '../src/ActionManager.ts';
import { createFixtureBranch } from '../src/FixtureCPrimeAdapter.ts';
let pass=0,fail=0;const fails=[];
const t=(n,c)=>{if(c)pass++;else{fail++;fails.push(n);}console.log(`${c?'PASS':'FAIL'} ${n}`);};
const clone=v=>JSON.parse(JSON.stringify(v));
const throws=fn=>{try{fn();return false;}catch{return true;}};
const CFG={burstMaxSteps:5,recoverMaxSteps:10,velocityEpsilon:0.1,recoverConvergeSteps:3,testOnly:true};
const mkAM=()=>new ActionManager({...CFG});
const stepC=(c,step,action)=>c.step({physicsStep:step,inputVec:{x:0,y:0},velReal:{x:0,y:0},action});
const burstRun=()=>{const am=mkAM(),c=new MotionCPrime('run1','cfg1');
  stepC(c,1,am.snapshot(1));
  am.tryBurst(2,{joystick:{x:1,y:0},grounded:true,cooldownReady:true});
  stepC(c,2,am.snapshot(2)); return{am,c};};
// 问题1 正例
{const{am,c}=burstRun();t('f4-1p1-legal-burst-continue',!throws(()=>{stepC(c,3,am.snapshot(3));stepC(c,4,am.snapshot(4));}));}
{const am=mkAM(),c=new MotionCPrime('run1','cfg1');stepC(c,1,am.snapshot(1));
  am.tryBurst(2,{joystick:{x:1,y:0},grounded:true,cooldownReady:true});
  for(let i=2;i<=8;i++)stepC(c,i,am.snapshot(i)); // Burst->Recover at 7, continue 8
  const s9=am.snapshot(9);t('f4-1p2-legal-recover-continue',s9.state==='Recover'&&!throws(()=>stepC(c,9,s9)));}
// 问题1 负例：同状态单字段篡改
const tamper=(name,mut)=>{const{am,c}=burstRun();const bad=clone(am.snapshot(3));mut(bad.lastTransition);
  t(name,throws(()=>stepC(c,3,bad)));};
tamper('f4-1n1-from-only-tamper',tr=>{tr.from='Recover';});
tamper('f4-1n2-to-tamper',tr=>{tr.to='Recover';});
tamper('f4-1n3-reason-tamper',tr=>{tr.reason='forged';});
tamper('f4-1n4-seq-tamper',tr=>{tr.seq=99;});
tamper('f4-1n5-physicsStep-tamper',tr=>{tr.physicsStep=1;});
tamper('f4-1n6-stateStartStep-tamper',tr=>{tr.stateStartStep=1;});
{const{am,c}=burstRun();const good=am.snapshot(3);const bad=clone(good);bad.lastTransition.from='Recover';
  const rejected=throws(()=>stepC(c,3,bad));
  t('f4-1n7-mirror-not-polluted',rejected&&!throws(()=>stepC(c,3,good)));}
// 问题2 Guard register directionValid
const guardRun=()=>{const a=createFixtureBranch('CPrime','run1','cfg1',mkAM());
  const H=(x,y)=>({held:true,dir:{x,y}}),HC={held:true,dir:null},R={held:false,dir:null};
  [H(-1,0),H(1,0),HC,H(0,1),R,R,R,R,R,R].forEach((b,i)=>a.step({physicsStep:i+1,input:{x:0,y:0},velReal:{x:0,y:0,z:0},brace:b}));
  return a;};
{const a=guardRun();t('f4-2p1-legal-register-replay-pass',
  validateLedger(a.controller.ledger,a.controller.sources,a.controller.summary(),a.controller.eventBundle()).complete);}
{const a=guardRun();t('f4-2p2-center-valid-false-replay-pass',
  a.controller.guardEvents.some(e=>e.type==='guard-sample'&&e.data.directionValid===false)
  &&validateLedger(a.controller.ledger,a.controller.sources,a.controller.summary(),a.controller.eventBundle()).complete);}
const neg=(name,mut)=>{const a=guardRun();const bundle=clone(a.controller.eventBundle());
  const reg=bundle.guardEvents.find(e=>e.type==='guard-register');mut(reg.data);
  t(name,!validateLedger(clone(a.controller.ledger),a.controller.sources,a.controller.summary(),bundle).complete);};
neg('f4-2n1-no-direction-valid-string',d=>{delete d.direction;d.directionValid='true';});
neg('f4-2n2-no-direction-valid-null',d=>{delete d.direction;d.directionValid=null;});
neg('f4-2n3-no-direction-valid-number',d=>{delete d.direction;d.directionValid=1;});
neg('f4-2n4-direction-valid-string',d=>{d.directionValid='true';});
neg('f4-2n5-direction-valid-null',d=>{d.directionValid=null;});
neg('f4-2n6-direction-valid-number',d=>{d.directionValid=1;});
neg('f4-2n7-directionValid-missing',d=>{delete d.directionValid;});
neg('f4-2n8-valid-value-vs-replay',d=>{d.directionValid=false;});
console.log(`\nFIX004 E2: ${pass} PASS, ${fail} FAIL${fails.length?' fails='+fails.join(','):''}`);
process.exit(fail?1:0);
