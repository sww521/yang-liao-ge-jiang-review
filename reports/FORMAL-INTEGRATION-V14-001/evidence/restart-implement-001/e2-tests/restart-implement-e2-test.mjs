// YLJ-V14-TOPHIT-BURST-001-RESTART-IMPLEMENT-001 E2.
// Drives the REAL production modules (ResetGate/MotionSystem/adapter/
// Bullet counter/verify) with fakes only at the Bullet/Cocos boundary.
// E2 proves logic + counting classification; it does NOT prove real
// Bullet substeps in Creator (E3) or WeChat touch (E4).
import { register } from 'node:module'; import fs from 'node:fs';
register('data:text/javascript,'+encodeURIComponent(`
export async function resolve(spec,ctx,next){
  if(spec==='cc')return{url:'data:text/javascript,export class Vec3{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}}export class Node{}export class RigidBody{}export const PhysicsSystem={instance:{syncSceneToPhysics(){}}};',shortCircuit:true};
  if((spec.startsWith('./')||spec.startsWith('../'))&&!spec.endsWith('.ts')){try{return await next(spec+'.ts',ctx);}catch(e){}}
  return next(spec,ctx);}`));
const CAND='../../../formal-top-hit-burst-001';
const { MotionSystem } = await import(CAND+'/assets/scripts/d1/MotionSystem.ts');
const A = await import(CAND+'/assets/scripts/d1/ProductionInputAdapter.ts');
const B = await import(CAND+'/assets/scripts/d1/BulletPhysicsPort.ts');
const { ProductionInputAdapter, bindPhysicsFault, dispatchKeyboardEvent, PauseRestartUiCore } = A;
const { BulletSubstepCounter, verifyFixtureReset, verifyFixturesProduction, resetFixturesProduction } = B;
let pass=0,fail=0; const ok=(n,c)=>{c?pass++:fail++;console.log((c?'PASS':'FAIL'),n)};
const params={qiMax:100,qiInitial:30,topHitEnabled:true,topHitGains:[8,7.5,7,6.5,6,5.5],gainFloor:5,burstCost:60,lightDirDotExclusive:0,mediumDirDotMin:0.5,mediumSpeedMin:3.0,braceDrainPerSec:10,cooldownMs:650,burstMs:320,recoverMs:400,moveSpeed:3.2,jumpVel:6.5,burstSpeed:8};
class StubPhysics{constructor(){this.position={x:2,y:0.66,z:1};this.velocity={x:0,y:0,z:0};this.angularVelocity={x:0,y:0,z:0};this.failTimes=0;this.noVel=false;}
 applyCommand(c){this.velocity={x:c.vx,y:this.velocity.y,z:c.vz};return[];}
 stop(){this.velocity={x:0,y:0,z:0};}
 hardReset(pos){if(this.failTimes>0){this.failTimes--;return{syncOk:false,after:{...this.position}};}
  this.position={...pos}; if(this.noVel)delete this.velocity; else this.velocity={x:0,y:0,z:0};
  const r={syncOk:true,after:{...this.position}}; if(!this.noVel)r.velocity={x:0,y:0,z:0}; return r;}}
function fakeCounter(){return {available:true,count:0,untrustedSeq:0,
  snapshot(){return {count:this.count,untrustedSeq:this.untrustedSeq};}};}
function make(){const physics=new StubPhysics();
 const system=new MotionSystem({viewport:{w:1280,h:720},actionParams:params,physics});
 const logs=[];const log=(t,m)=>logs.push(t+' '+m);
 const adapter=new ProductionInputAdapter(log,{toInput:(x,y)=>({x,y}),nowMs:()=>0});
 adapter.bind(system);adapter.ready=true;bindPhysicsFault(system,adapter,log);
 return {physics,system,adapter,logs,log};}
function hooks(counter,extra={}){return {counter,requiredSubsteps:2,timeoutMs:1000,
  staticReset:extra.staticReset??(()=>true),verifyAfterStep:extra.verifyAfterStep??(()=>true),
  onSuccess:extra.onSuccess,onFailure:extra.onFailure};}

// ---- Pause/confirm UI core (N1/N2/N3/R1) ----
{const ui=new PauseRestartUiCore();
 ok('UI1 starts playing',ui.state==='playing');
 ok('UI2 open pause',ui.openPause()===true&&ui.state==='paused');
 ok('UI3 request restart -> confirm',ui.requestRestart(1000)===true&&ui.state==='confirm');
 ok('UI4 confirm inside anti-penetration window rejected',ui.confirmRestart(1100)===false&&ui.state==='confirm');
 ok('UI5 cancel returns to pause zero-reset',ui.cancelConfirm()===true&&ui.state==='paused');
 ok('UI6 continue returns playing',ui.continueGame()===true&&ui.state==='playing');
 ui.openPause();ui.requestRestart(2000);
 ok('UI7 tap outside confirm cancels to pause',ui.tapOutside()==='cancelled'&&ui.state==='paused');
 ui.requestRestart(3000);
 ok('UI8 confirm after window executing',ui.confirmRestart(3400)===true&&ui.state==='executing');
 ok('UI9 executing tap outside swallowed',ui.tapOutside()==='swallowed'&&ui.state==='executing');
 ok('UI10 executing cannot re-request',ui.requestRestart(4000)===false&&ui.confirmRestart(4000)===false);
 ok('UI11 failure state only retry',ui.markFailed()===true&&ui.state==='failed'&&ui.continueGame()===false);
 ok('UI12 retry executing again',ui.retry()===true&&ui.state==='executing');
 ok('UI13 success back to playing',ui.markReady()===true&&ui.state==='playing');
 ok('UI14 confirm has no timeout (long wait still confirmable)',(()=>{ui.openPause();ui.requestRestart(0);return ui.confirmRestart(600000)===true;})());}

// ---- Bullet substep counter classification (P8/X9/X11/X12/X13/X14) ----
// Fake bt mimics Bullet C++ return: maxSubSteps=0 -> fuzzyZero?0:1;
// maxSubSteps>0 -> unclamped numSimulationSubSteps (must NOT be counted).
function fakeBt(){const calls=[];return {calls,
  DynamicsWorld_stepSimulation(world,timeStep,maxSubSteps,fixed){
    calls.push([world,timeStep,maxSubSteps,fixed]);
    if(maxSubSteps===0)return Math.abs(timeStep)<=1.1920929e-7?0:1;
    return Math.floor(timeStep/fixed);}};}
{const bt=fakeBt();const c=new BulletSubstepCounter(bt,4242);
 ok('C1 install wraps underlying fn',c.install()===true&&c.available===true);
 bt.DynamicsWorld_stepSimulation(4242,1/60,0,1/60);
 ok('C2 one proven-regime call counts exactly one completed substep',c.snapshot().count===1);
 bt.DynamicsWorld_stepSimulation(4242,1/60,0,1/60);
 bt.DynamicsWorld_stepSimulation(4242,1/60,0,1/60);
 ok('C3 multiple calls count per completed substep',c.snapshot().count===3);
 const r=bt.DynamicsWorld_stepSimulation(4242,0,0,1/60);
 ok('C4/X14 zero timestep return0 counts zero',r===0&&c.snapshot().count===3&&c.snapshot().untrustedSeq===0);
 bt.DynamicsWorld_stepSimulation(4242,0.5,2,1/60); // clamps to 2 executed, returns 30 unclamped
 ok('C5/P8 maxSubSteps clamp credits actual executed substeps only, never unclamped return',
   c.snapshot().count===5&&c.snapshot().untrustedSeq===0);
 bt.DynamicsWorld_stepSimulation(9999,1/60,0,1/60);
 ok('C6 foreign world not counted, untrusted',c.snapshot().count===5&&c.snapshot().untrustedSeq===1);}
{const bt={DynamicsWorld_stepSimulation(){throw new Error('boom');}};
 const c=new BulletSubstepCounter(bt,1);c.install();
 let threw=false;try{bt.DynamicsWorld_stepSimulation(1,1/60,0,1/60);}catch(e){threw=true;}
 ok('C7/X12 underlying throw propagates, no count, untrusted',threw&&c.snapshot().count===0&&c.snapshot().untrustedSeq===1);}
{const bt={DynamicsWorld_stepSimulation(){return 7;}}; // lying return in proven regime
 const c=new BulletSubstepCounter(bt,1);c.install();bt.DynamicsWorld_stepSimulation(1,1/60,0,1/60);
 ok('C8 return mismatch not counted, untrusted',c.snapshot().count===0&&c.snapshot().untrustedSeq===1);}
{const c=new BulletSubstepCounter(null,1);
 ok('C9/X12 counter unavailable when binding missing',c.install()===false&&c.available===false);
 const bt2={};const c2=new BulletSubstepCounter(bt2,1);
 ok('C10 counter unavailable when fn missing',c2.install()===false&&c2.available===false);
 const bt3={};Object.defineProperty(bt3,'DynamicsWorld_stepSimulation',{value:()=>1,writable:false});
 const c3=new BulletSubstepCounter(bt3,1);
 ok('C11 counter unavailable when fn not writable (fail closed)',c3.install()===false&&c3.available===false);}
{const bt=fakeBt();const orig=bt.DynamicsWorld_stepSimulation;
 const c=new BulletSubstepCounter(bt,5);c.install();c.uninstall();
 ok('C13 uninstall restores original underlying fn',bt.DynamicsWorld_stepSimulation===orig&&c.available===false);}
{const bt=fakeBt();const c=new BulletSubstepCounter(bt,5);c.install();
 const c2=new BulletSubstepCounter(bt,5);
 ok('C12 second install reuses wrapper, no double count',c2.install()===true&&(()=>{bt.DynamicsWorld_stepSimulation(5,1/60,0,1/60);return c.snapshot().count===1;})());}

// ---- Cross-frame ResetGate (P1/P7/X8/X9/X10/R2/R3/R5) ----
{const m=make();m.system.am.qi=88;
 const counter=fakeCounter();let success=0;
 const accepted=m.adapter.gate().begin(m.system,m.log,hooks(counter,{onSuccess:()=>success++}));
 ok('G1 begin accepted, ready closed, in progress',accepted===true&&m.adapter.ready===false&&m.adapter.resetInProgress===true);
 ok('G2 qi back to 30 ledger cleared in sync phase',m.system.am.qi===30);
 ok('G3 endReset(true) mode idle but READY still closed before steps',m.system.am.mode==='idle'&&m.adapter.ready===false);
 ok('G4 poll with zero substeps does not open',m.adapter.gate().poll(100)==='waiting'&&m.adapter.ready===false);
 counter.count=1;
 ok('G5 poll below required substeps waits',m.adapter.gate().poll(100)==='waiting'&&m.adapter.ready===false);
 counter.count=2;
 ok('G6 required substeps + stability verify opens READY last',m.adapter.gate().poll(100)==='ready'&&m.adapter.ready===true&&success===1&&m.adapter.resetInProgress===false);}
{const m=make();const counter=fakeCounter();
 m.adapter.gate().begin(m.system,m.log,hooks(counter));
 ok('G7/R5 reentrant begin rejected in progress',m.adapter.gate().begin(m.system,m.log,hooks(counter))===false&&m.adapter.resetInProgress===true);
 ok('G8/X10 recoverLocal rejected during reset wait',m.adapter.recoverLocal('fall')===false);
 counter.count=2;m.adapter.gate().poll(10);
 ok('G9 completes after rejections',m.adapter.ready===true);}
{const m=make();const counter=fakeCounter();let failed='';
 m.adapter.gate().begin(m.system,m.log,hooks(counter,{onFailure:r=>failed=r}));
 ok('G10/X9 timeout with zero steps fails closed',m.adapter.gate().poll(1001)==='failed'&&m.adapter.ready===false&&m.adapter.resetFailed===true&&failed.length>0);
 ok('G11 failure recorded',m.adapter.resetFailures.length===1);
 const counter2=fakeCounter();
 ok('G12 explicit retry accepted from failed state',m.adapter.gate().begin(m.system,m.log,hooks(counter2))===true);
 counter2.count=2;m.adapter.gate().poll(10);
 ok('G13 retry success opens, failure record retained',m.adapter.ready===true&&m.adapter.resetFailures.length===1&&m.adapter.resetFailed===false);}
{const m=make();const counter=fakeCounter();
 m.adapter.gate().begin(m.system,m.log,hooks(counter));
 counter.untrustedSeq=1;counter.count=5;
 ok('G14/X12 untrusted counting evidence fails closed even with count',m.adapter.gate().poll(10)==='failed'&&m.adapter.ready===false);}
{const m=make();const counter=fakeCounter();counter.available=false;
 ok('G15 counter unavailable fails closed at begin',m.adapter.gate().begin(m.system,m.log,hooks(counter))===false&&m.adapter.ready===false&&m.adapter.resetFailed===true);}
{const m=make();const counter=fakeCounter();
 ok('G16/X1 static reset failure fails closed',m.adapter.gate().begin(m.system,m.log,hooks(counter,{staticReset:()=>false}))===false&&m.adapter.ready===false&&m.system.am.mode==='safeStop');}
{const m=make();const counter=fakeCounter();
 m.adapter.gate().begin(m.system,m.log,hooks(counter,{verifyAfterStep:()=>false}));
 counter.count=2;
 ok('G17/X6 stability verify retries while settling then fails closed at timeout',m.adapter.gate().poll(10)==='waiting'&&m.adapter.gate().poll(6000)==='failed'&&m.adapter.ready===false&&m.system.am.mode==='safeStop');}
{const m=make();const counter=fakeCounter();
 m.adapter.gate().begin(m.system,m.log,hooks(counter));
 m.adapter.onHide();
 ok('G18/X3/X10 hide during wait interrupts to failed, no auto unlock',m.adapter.ready===false&&m.adapter.resetInProgress===false&&m.adapter.resetFailed===true);
 m.adapter.onShow();
 ok('G19 show does not auto-open after interrupted reset',m.adapter.ready===false);
 const counter2=fakeCounter();
 ok('G20 explicit retry after show accepted',m.adapter.gate().begin(m.system,m.log,hooks(counter2))===true);
 counter2.count=2;m.adapter.gate().poll(10);
 ok('G21 retry after interruption succeeds',m.adapter.ready===true);}
{const m=make();m.adapter.ready=false; // not-ready non-recoverable
 ok('G22 not-ready idle begin rejected',m.adapter.gate().begin(m.system,m.log,hooks(fakeCounter()))===false);}
{const m=make();const counter=fakeCounter();
 m.adapter.gate().begin(m.system,m.log,hooks(counter));
 const before=m.system.stepCount;
 ok('G23/X8 gate poll never advances gameplay stepCount',m.adapter.gate().poll(500)==='waiting'&&m.system.stepCount===before);
 counter.count=2;m.adapter.gate().poll(10);}

// ---- Pause gate on adapter input + keyboard (P5/P6/N3) ----
{const m=make();m.adapter.paused=true;
 const r=m.adapter.pointerBegin('touch1',100,100,0);
 ok('PA1 paused pointer begin rejected',r.ok===false);
 const pressed=new Set();const codes={reset:82,jump:32,burst:[16],brace:70};
 const kr=dispatchKeyboardEvent({adapter:m.adapter,system:m.system,log:m.log,nowMs:0,codes,pressed,
   onResetRequest:()=>true},82);
 ok('PA2 paused keyboard R cannot bypass confirm',kr==='rejected');
 const kj=dispatchKeyboardEvent({adapter:m.adapter,system:m.system,log:m.log,nowMs:0,codes,pressed},32);
 ok('PA3 paused jump rejected',kj==='rejected');
 m.adapter.paused=false;
 let req=0;const kr2=dispatchKeyboardEvent({adapter:m.adapter,system:m.system,log:m.log,nowMs:0,codes,pressed,
   onResetRequest:()=>{req++;return true;}},82);
 ok('PA4 unpaused R routes to same reset request hook',kr2===true&&req===1);}

// ---- Hero+fixture Bullet verify (P1/X2) ----
{const home={x:0,y:0.66,z:3},rot={x:0,y:0,z:0,w:1};
 ok('V1 verify ok',verifyFixtureReset({position:home,rotation:rot},home,rot,{x:0,y:0,z:0},{x:0,y:0,z:0}).ok===true);
 ok('V2/X2 missing linear velocity fails (no missing-pass)',verifyFixtureReset({position:home,rotation:rot},home,rot,null,{x:0,y:0,z:0}).ok===false);
 ok('V3/X2 missing angular velocity fails',verifyFixtureReset({position:home,rotation:rot},home,rot,{x:0,y:0,z:0},null).ok===false);
 ok('V4/X2 hero rotation mismatch fails',verifyFixtureReset({position:home,rotation:{x:0,y:1,z:0,w:0}},home,rot,{x:0,y:0,z:0},{x:0,y:0,z:0}).ok===false);
 ok('V5/X2 angular velocity nonzero fails',verifyFixtureReset({position:home,rotation:rot},home,rot,{x:0,y:0,z:0},{x:0,y:1,z:0}).ok===false);}
function fakeFixture(name,btPos){return {name,home:{x:0,y:0.51,z:0},homeRot:{x:0,y:0,z:0,w:1},
  node:{worldPosition:{x:9,y:9,z:9},worldRotation:{x:0,y:0,z:0,w:1},setWorldPosition(){},setWorldRotation(){}},
  rb:{body:{impl:100},setLinearVelocity(){},setAngularVelocity(){},wakeUp(){},
    getLinearVelocity(v){v.x=0;v.y=0;v.z=0;},getAngularVelocity(v){v.x=0;v.y=0;v.z=0;}}};}
function fakeBtHeap(pos){const heap=new Float32Array(128);
 // transform ptr 64: basis identity rows at float idx 16,20,24; origin ptr 112 (idx 28)
 heap[16]=1;heap[21]=1;heap[26]=1;heap[28]=pos.x;heap[29]=pos.y;heap[30]=pos.z;
 return {HEAPF32:heap,CollisionObject_getWorldTransform:()=>64,Transform_getOrigin:()=>112};}
{const deps={makeVec:(x,y,z)=>({x,y,z}),physicsSystem:()=>({syncSceneToPhysics(){}}),log:()=>{},bt:fakeBtHeap({x:0,y:0.51,z:0})};
 ok('V6 after-step verify read-only passes at home',verifyFixturesProduction([fakeFixture('Sheep')],deps)===true);
 const deps2={...deps,bt:fakeBtHeap({x:2,y:0.51,z:0})};
 ok('V7/X6 after-step verify fails when pushed out of threshold',verifyFixturesProduction([fakeFixture('Sheep')],deps2)===false);
 const deps3={...deps,bt:null};
 ok('V8/X2 after-step verify fails when Bullet unavailable, no Node fallback',verifyFixturesProduction([fakeFixture('Sheep')],deps3)===false);}

// ---- MotionSystem velocity-missing no longer passes ----
{const m=make();m.physics.noVel=true;delete m.physics.velocity;
 const r=m.system.reset('full');
 ok('M1 reset with velocity unreadable fails, no missing-pass',r.ok===false);}

// ---- Ordinary failure + checkpoint boundaries unchanged (N4/N5) ----
{const m=make();m.system.am.qi=81.5;
 const okLocal=m.adapter.recoverLocal('fall');
 ok('B1/N4 ordinary failure local recover keeps qi',okLocal===true&&m.system.am.qi===81.5&&m.adapter.ready===true);
 const r=m.system.reset('checkpoint');
 ok('B2/N5 checkpoint still blocked OPEN',r.ok===false&&String(r.reason).includes('checkpoint'));}

// ---- Assembly static wiring ----
{const src=fs.readFileSync(new URL(CAND+'/assets/scripts/d1/ProductionAssembly.ts',import.meta.url),'utf8');
 const upd=src.slice(src.indexOf('update(dt:number)'));
 ok('S1 pause button + overlay texts present',src.includes('暂停')&&src.includes('继续游戏')&&src.includes('重开本关')&&src.includes('确认重开')&&src.includes('正在重开')&&src.includes('重试重开'));
 ok('S2 pause freezes physics autoSimulation off/on',src.includes('autoSimulation=false')&&src.includes('autoSimulation=true'));
 ok('S3 update freeze guard before nowMs accumulation',upd.indexOf('gameplayFrozen')>=0&&upd.indexOf('gameplayFrozen')<upd.indexOf('this.nowMs+='));
 ok('S4 contact settlement guarded while paused/resetting',src.includes('contactFrozen'));
 ok('S5 single gate instance via adapter.gate()',src.includes('this.adapter.gate()')&&!src.includes('new ResetGate('));
 ok('S6 substep counter installed from Bullet binding',src.includes('BulletSubstepCounter')&&src.includes('physicsWorld'));
 ok('S7 hero included in reset verify set',src.includes("name:'Sheep'")||src.includes('name:"Sheep"'));
 ok('S8 confirm consequence text qi30',src.includes('犟气回到 30'));}
console.log(`TOTAL ${pass}/${pass+fail}`);process.exit(fail?1:0);
