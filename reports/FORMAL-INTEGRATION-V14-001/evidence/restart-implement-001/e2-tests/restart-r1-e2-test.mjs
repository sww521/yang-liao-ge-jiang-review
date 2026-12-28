// YLJ-V14-TOPHIT-BURST-001-RESTART-IMPLEMENT-001-R1 E2 (new cases only;
// original 73/73 stays the baseline, results registered separately).
import { register } from 'node:module';
register('data:text/javascript,'+encodeURIComponent(`
export async function resolve(spec,ctx,next){
  if(spec==='cc')return{url:'data:text/javascript,export class Vec3{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}}export class Node{}export class RigidBody{}export const PhysicsSystem={instance:{syncSceneToPhysics(){}}};',shortCircuit:true};
  if((spec.startsWith('./')||spec.startsWith('../'))&&!spec.endsWith('.ts')){try{return await next(spec+'.ts',ctx);}catch(e){}}
  return next(spec,ctx);}`));
const CAND='../../../formal-top-hit-burst-001';
const { MotionSystem } = await import(CAND+'/assets/scripts/d1/MotionSystem.ts');
const A = await import(CAND+'/assets/scripts/d1/ProductionInputAdapter.ts');
const { ProductionInputAdapter, bindPhysicsFault, PauseRestartUiCore } = A;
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
 return {physics,system,adapter,logs,log};}
function hooks(counter,extra={}){return {counter,requiredSubsteps:2,timeoutMs:1000,
  staticReset:()=>true,verifyAfterStep:()=>true,
  onSuccess:extra.onSuccess,onFailure:extra.onFailure};}

// ---- A. Authoritative phase state ----
{const {system}=make();
 ok('A1 initial phase is OUTBOUND (explicit field, not progress)',system.world.phase==='OUTBOUND');
 system.world.phase='RETURN';system.world.rescue='done';system.world.carrying=true;
 system.world.progress=77;system.world.roads.add('r1');
 system.world.crates.c1='moved';system.world.mechanisms={gate:'open'};
 const r=system.reset('full');
 ok('A2 full restart ok',r.ok===true);
 ok('A3 full restart phase=OUTBOUND',system.world.phase==='OUTBOUND');
 ok('A4 rescue pending + carrying false',system.world.rescue==='pending'&&system.world.carrying===false);
 ok('A5 roads/crates/mechanisms initial',system.world.roads.size===0&&system.world.crates.c1==='initial'&&system.world.mechanisms.gate==='closed');}
{const {system}=make();
 system.world.phase='RETURN';system.world.rescue='done';system.world.carrying=true;system.world.progress=77;
 const r=system.reset('local');
 ok('A6 local recover ok',r.ok===true);
 ok('A7 local recover preserves phase/rescue/carrying/progress',
   system.world.phase==='RETURN'&&system.world.rescue==='done'&&system.world.carrying===true&&system.world.progress===77);}

// ---- B. epoch mismatch negative ----
{const {system,adapter,log}=make();const counter=fakeCounter();
 ok('B1 begin accepted',adapter.gate().begin(system,log,hooks(counter))===true);
 adapter.epoch++; // tamper after begin
 counter.count+=5; // physical count exceeds requirement
 ok('B2 epoch mismatch poll fails closed',adapter.gate().poll(16)==='failed');
 ok('B3 ready=false resetFailed=true',adapter.ready===false&&adapter.resetFailed===true);
 ok('B4 failure record epoch-mismatch',adapter.resetFailures.some(f=>f.reason==='epoch-mismatch'));
 ok('B5 poll again does not resurrect',adapter.gate().poll(16)==='failed'&&adapter.ready===false);
 // explicit retry full transaction succeeds
 const c2=fakeCounter();
 ok('B6 explicit retry begin',adapter.gate().begin(system,log,hooks(c2))===true);
 c2.count+=2;
 ok('B7 retry completes ready',adapter.gate().poll(16)==='ready'&&adapter.ready===true);
 ok('B8 old failure record retained',adapter.resetFailures.some(f=>f.reason==='epoch-mismatch'));}

// ---- C. success-callback exception fallback ----
{const {system,adapter,log}=make();const counter=fakeCounter();
 const ui=new PauseRestartUiCore();
 ui.openPause();ui.requestRestart(0);ui.confirmRestart(10000);
 ok('C1 ui executing',ui.state==='executing');
 let failUi=null;
 const h=hooks(counter,{
   // mirrors ProductionAssembly.onSuccess order: markReady then refresh throws
   onSuccess:()=>{ui.markReady();throw new Error('refresh-boom');},
   onFailure:()=>{ui.markFailed();failUi=ui.state;}});
 ok('C2 begin accepted',adapter.gate().begin(system,log,h)===true);
 counter.count+=2;
 ok('C3 poll failed on callback exception',adapter.gate().poll(16)==='failed');
 ok('C4 ready=false resetFailed=true',adapter.ready===false&&adapter.resetFailed===true);
 ok('C5 ui shows failed (retry entry), not playing',ui.state==='failed'&&failUi==='failed');
 ok('C6 failure record success-callback-exception',
   adapter.resetFailures.some(f=>f.reason==='success-callback-exception'));
 // explicit retry: ui failed -> executing, full transaction again
 ok('C7 ui retry to executing',ui.retry()===true&&ui.state==='executing');
 const c2=fakeCounter();
 const h2=hooks(c2,{onSuccess:()=>{ui.markReady();},onFailure:()=>{ui.markFailed();}});
 ok('C8 retry begin',adapter.gate().begin(system,log,h2)===true);
 c2.count+=2;
 ok('C9 retry ready + ui playing',adapter.gate().poll(16)==='ready'&&adapter.ready===true&&ui.state==='playing');}
{const ui=new PauseRestartUiCore();
 ok('C10 markFailed from playing allowed (failure path only)',ui.markFailed()===true&&ui.state==='failed');
 ok('C11 markFailed idempotent-safe from failed',ui.markFailed()===false&&ui.state==='failed');}

console.log(`R1-E2 ${pass}/${pass+fail}`);
process.exit(fail?1:0);
