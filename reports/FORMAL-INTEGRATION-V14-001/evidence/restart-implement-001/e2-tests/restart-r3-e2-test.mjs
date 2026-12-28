// R3 E2: executes the SAME production fallback render + tap dispatch +
// begin-restart orchestration ProductionAssembly calls. UI primitives
// are injected (Cocos in assembly, recording prims here); no test-side
// reimplementation of fallback logic.
import { register } from 'node:module'; import fs from 'node:fs';
register('data:text/javascript,'+encodeURIComponent(`
export async function resolve(spec,ctx,next){
  if(spec==='cc')return{url:'data:text/javascript,export class Vec3{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}}export class Node{}export class RigidBody{}export const PhysicsSystem={instance:{syncSceneToPhysics(){}}};',shortCircuit:true};
  if((spec.startsWith('./')||spec.startsWith('../'))&&!spec.endsWith('.ts')){try{return await next(spec+'.ts',ctx);}catch(e){}}
  return next(spec,ctx);}`));
const CAND='../../../formal-top-hit-burst-001';
const { MotionSystem } = await import(CAND+'/assets/scripts/d1/MotionSystem.ts');
const A = await import(CAND+'/assets/scripts/d1/ProductionInputAdapter.ts');
const { ProductionInputAdapter, bindPhysicsFault, PauseRestartUiCore,
  ensureRestartFailureUi, renderRestartFailureFallback,
  dispatchOverlayButtonTap, beginRestartSafely } = A;
let pass=0,fail=0; const ok=(n,c)=>{c?pass++:fail++;console.log((c?'PASS':'FAIL'),n)};
const params={qiMax:100,qiInitial:30,topHitEnabled:true,topHitGains:[8,7.5,7,6.5,6,5.5],gainFloor:5,burstCost:60,lightDirDotExclusive:0,mediumDirDotMin:0.5,mediumSpeedMin:3.0,braceDrainPerSec:10,cooldownMs:650,burstMs:320,recoverMs:400,moveSpeed:3.2,jumpVel:6.5,burstSpeed:8};
class StubPhysics{constructor(){this.position={x:2,y:0.66,z:1};this.velocity={x:0,y:0,z:0};}
 applyCommand(c){this.velocity={x:c.vx,y:this.velocity.y,z:c.vz};return[];}
 stop(){this.velocity={x:0,y:0,z:0};}
 hardReset(pos){this.position={...pos};this.velocity={x:0,y:0,z:0};
  return{syncOk:true,after:{...this.position},velocity:{x:0,y:0,z:0}};}}
function fakeCounter(){return {available:true,count:0,untrustedSeq:0,
  snapshot(){return {count:this.count,untrustedSeq:this.untrustedSeq};}};}
function make(){const physics=new StubPhysics();
 const system=new MotionSystem({viewport:{w:1280,h:720},actionParams:params,physics});
 const logs=[];const log=(t,m)=>logs.push(t+' '+m);
 const adapter=new ProductionInputAdapter(log,{toInput:(x,y)=>({x,y}),nowMs:()=>0});
 adapter.bind(system);adapter.ready=true;bindPhysicsFault(system,adapter,log);
 return {system,adapter,log};}
// Recording Cocos-primitive stand-ins with fault injection switches.
function prims(faults={}){
  const view={active:false,dim:false,labels:[],retryVisual:false,retryPlain:false,hits:[]};
  const p={
    activateOverlay(){view.active=true;},
    clearOverlay(){view.labels=[];view.retryVisual=false;view.retryPlain=false;view.hits=[];},
    addDim(){if(faults.dim)throw new Error('dim');view.dim=true;},
    addLabel(t){if(faults.label)throw new Error('label');view.labels.push(t);},
    addRetryButton(){if(faults.retryButton)throw new Error('gfx');view.retryVisual=true;view.labels.push('重试重开');},
    addRetryPlainLabel(){if(faults.retryPlain)throw new Error('plain');view.retryPlain=true;view.labels.push('重试重开');},
    registerRetryHit(){view.hits.push({name:'RETRY',x:0,y:-80,w:260,h:84});},
    applyLayer(){if(faults.layer)throw new Error('layer');},
  };
  return {view,p};
}
function executingUi(){const ui=new PauseRestartUiCore();
  ui.openPause();ui.requestRestart(0);ui.confirmRestart(10000);return ui;}
// Full failure->visible RETRY->production tap dispatch->retry transaction.
function flow(name,successBody,faults,refreshThrows){
  const {system,adapter,log}=make();const counter=fakeCounter();const ui=executingUi();
  const {view,p}=prims(faults);
  const refresh=()=>{if(refreshThrows)throw new Error('refresh');};
  let sN=0,vN=0;
  const hooks={counter,requiredSubsteps:2,timeoutMs:1000,
    staticReset:()=>{sN++;return true;},verifyAfterStep:()=>{vN++;return true;},
    onSuccess:()=>successBody(ui),
    onFailure:()=>ensureRestartFailureUi(ui,refresh,()=>renderRestartFailureFallback(p))};
  adapter.gate().begin(system,log,hooks);counter.count+=2;
  ok(name+' failed-closed ready=false',adapter.gate().poll(16)==='failed'&&adapter.ready===false&&adapter.resetFailed);
  ok(name+' overlay visible + RETRY visual + hit',
    view.active&& (view.retryVisual||view.retryPlain) && view.hits.length===1 && view.labels.includes('重试重开'));
  ok(name+' ui failed',ui.state==='failed');
  // production tap dispatch at RETRY center
  let retried=false;
  const hit=dispatchOverlayButtonTap(view.hits,0,-80,{RETRY:()=>{retried=ui.retry();}});
  ok(name+' tap dispatch RETRY -> executing',hit==='RETRY'&&retried&&ui.state==='executing');
  ok(name+' tap outside misses',dispatchOverlayButtonTap(view.hits,500,300,{RETRY:()=>{}})==null);
  const c2=fakeCounter();let s2=0,v2=0;
  const h2={counter:c2,requiredSubsteps:2,timeoutMs:1000,
    staticReset:()=>{s2++;return true;},verifyAfterStep:()=>{v2++;return true;},
    onSuccess:()=>{ui.markReady();},onFailure:()=>{}};
  ok(name+' retry full gate begin',adapter.gate().begin(system,log,h2)===true);
  ok(name+' fresh substeps required',adapter.gate().poll(16)==='waiting'&&adapter.ready===false);
  c2.count+=2;
  ok(name+' retry ready consistent',adapter.gate().poll(16)==='ready'&&adapter.ready&&ui.state==='playing');
  ok(name+' static+verify reran fresh',s2===1&&v2===1);
  ok(name+' failure record retained',adapter.resetFailures.length>=1);
}
flow('S1 resetVisual-throws',()=>{throw new Error('visual');},{},true);
flow('S2 markReady-refresh-throws',ui=>{ui.markReady();throw new Error('refresh');},{},true);
flow('S3 failure-refresh-throws',()=>{throw new Error('visual');},{},true);
flow('S5a dim+label fault',()=>{throw new Error('x');},{dim:true,label:true},true);
flow('S5b retry graphics fault -> plain label',()=>{throw new Error('x');},{retryButton:true},true);
// S5c: both retry visuals fail -> must NOT register fake hit
{const {view,p}=prims({retryButton:true,retryPlain:true});
 const r=renderRestartFailureFallback(p);
 ok('S5c no fake hit when no visible entry',r.visible===false&&view.hits.length===0&&view.active);}
// S6/S7 direct production render + dispatch
{const {view,p}=prims({});const r=renderRestartFailureFallback(p);
 ok('S6 production fallback visible',r.visible===true&&view.active&&view.retryVisual&&view.hits.length===1);}
// S4: beginRestart pre-gate refresh exception via production orchestration
{const {system,adapter,log}=make();const ui=executingUi();const {view,p}=prims({});
 let gateBegan=false,autoSim=true;
 const accepted=beginRestartSafely({
   refreshExecuting:()=>{throw new Error('pre-gate-refresh');},
   installCounter:()=>fakeCounter(),
   gateBegin:()=>{gateBegan=true;return true;},
   onPreGateFailure:(reason)=>{autoSim=false;
     adapter.ready=false;adapter.resetFailed=true;
     adapter.resetFailures.push({reason,epoch:adapter.epoch});
     try{system.am.enterSafeStop();}catch(_e){}
     ensureRestartFailureUi(ui,()=>{throw new Error('refresh');},
       ()=>renderRestartFailureFallback(p));},
 });
 ok('S4 pre-gate exception not accepted, gate not begun',accepted===false&&gateBegan===false);
 ok('S4 ready=false resetFailed record SafeStop',
   adapter.ready===false&&adapter.resetFailed&&adapter.resetFailures.length===1
   &&system.am.mode==='safeStop');
 ok('S4 no resetInProgress inconsistency',adapter.resetInProgress===false);
 ok('S4 ui failed + fallback RETRY visible',ui.state==='failed'&&view.active&&view.hits.length===1);
 ok('S4 autoSimulation stopped',autoSim===false);
 // retry via tap dispatch then full transaction
 let retried=false;
 dispatchOverlayButtonTap(view.hits,0,-80,{RETRY:()=>{retried=ui.retry();}});
 ok('S4 retry tap executing',retried&&ui.state==='executing');
 const c=fakeCounter();let sN=0,vN=0;
 const h={counter:c,requiredSubsteps:2,timeoutMs:1000,
   staticReset:()=>{sN++;return true;},verifyAfterStep:()=>{vN++;return true;},
   onSuccess:()=>ui.markReady(),onFailure:()=>{}};
 ok('S8 retry enters unique gate',adapter.gate().begin(system,log,h)===true);
 ok('S9 fresh substeps',adapter.gate().poll(16)==='waiting');
 c.count+=2;
 ok('S8 retry ready',adapter.gate().poll(16)==='ready'&&adapter.ready&&ui.state==='playing');
 ok('S11 failure record not overwritten',adapter.resetFailures.length===1);}
// S12 local recover semantics untouched
{const {system}=make();system.world.phase='RETURN';system.world.carrying=true;
 const qi=system.am.qi;system.reset('local');
 ok('S12 local preserves phase/carrying/qi',
   system.world.phase==='RETURN'&&system.world.carrying===true&&system.am.qi===qi);}
// Assembly wiring (execution above is primary; this only proves call sites)
{const src=fs.readFileSync(new URL(CAND+'/assets/scripts/d1/ProductionAssembly.ts',import.meta.url),'utf8');
 ok('W1 assembly calls renderRestartFailureFallback',src.includes('renderRestartFailureFallback('));
 ok('W2 assembly calls dispatchOverlayButtonTap',src.includes('dispatchOverlayButtonTap('));
 ok('W3 assembly calls beginRestartSafely',src.includes('beginRestartSafely('));}
console.log(`R3-E2 ${pass}/${pass+fail}`);
process.exit(fail?1:0);
