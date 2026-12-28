// R1: path adapted only (../project/ -> ../../../formal-merge-candidate-001/) so the test runs against the final candidate; assertions unchanged.
import { register } from 'node:module';
import fs from 'node:fs';
import crypto from 'node:crypto';
register('data:text/javascript,'+encodeURIComponent(`
export async function resolve(spec,ctx,next){
  if(spec==='cc')return{url:'data:text/javascript,export class Vec3{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}}export class Node{}export class RigidBody{}export const PhysicsSystem={instance:{syncSceneToPhysics(){}}};',shortCircuit:true};
  if((spec.startsWith('./')||spec.startsWith('../'))&&!spec.endsWith('.ts')){try{return await next(spec+'.ts',ctx);}catch(e){}}
  return next(spec,ctx);}`));
const { MotionSystem } = await import('../../../formal-merge-candidate-001/assets/scripts/d1/MotionSystem.ts');
const { ProductionInputAdapter, ResetGate, bindPhysicsFault } = await import('../../../formal-merge-candidate-001/assets/scripts/d1/ProductionInputAdapter.ts');
const cfgMod = await import('../../../formal-merge-candidate-001/assets/scripts/production/ProductionConfig.ts');
const { classifyTarget } = await import('../../../formal-merge-candidate-001/assets/scripts/d1/TopHitPolicy.ts');
let pass=0,fail=0; const ok=(n,c)=>{c?pass++:fail++;console.log((c?'PASS':'FAIL'),n)};
const baseParams={qiMax:100,qiInitial:60,topHitEnabled:false,topHitGains:[0],gainFloor:0,burstCost:60,lightDirDotExclusive:0,mediumDirDotMin:0.5,mediumSpeedMin:3.0,braceDrainPerSec:10,cooldownMs:650,burstMs:320,recoverMs:400,moveSpeed:3.2,jumpVel:6.5,burstSpeed:8};
class StubPhysics{
  constructor(){this.position={x:1,y:0.66,z:3};this.velocity={x:0,y:0,z:0};this.angularVelocity={x:0,y:0,z:0};
    this.failTimes=0;this.throwTimes=0;this.mismatchTimes=0;this.velMismatchTimes=0;this.resetCalls=0;this.onReset=null;}
  applyCommand(cmd){this.velocity={x:cmd.vx,y:cmd.impulse?.kind==='jump'?cmd.impulse.vy:this.velocity.y,z:cmd.vz};
    if(cmd.impulse?.kind==='burst'){this.velocity.x=cmd.impulse.vx;this.velocity.z=cmd.impulse.vz;}
    this.position.x+=this.velocity.x/60;this.position.z+=this.velocity.z/60;return[];}
  stop(){this.velocity={x:0,y:0,z:0};}
  hardReset(pos){this.resetCalls++; if(this.onReset)this.onReset();
    if(this.throwTimes>0){this.throwTimes--;throw new Error('stub-throw');}
    if(this.failTimes>0){this.failTimes--;return{syncOk:false,after:{...this.position}};}
    if(this.mismatchTimes>0){this.mismatchTimes--;this.position={x:99,y:99,z:99};return{syncOk:true,after:{...this.position}};}
    this.position={...pos};this.velocity={x:0,y:0,z:0};
    if(this.velMismatchTimes>0){this.velMismatchTimes--;this.velocity={x:0,y:100,z:0};}
    return{syncOk:true,after:{...this.position},velocity:{...this.velocity}};}
}
function make(params=baseParams){
  const physics=new StubPhysics();
  const system=new MotionSystem({viewport:{w:1280,h:720},actionParams:params,physics});
  const logs=[]; const log=(t,m)=>logs.push(t+' '+m);
  const adapter=new ProductionInputAdapter(log,{toInput:(x,y)=>({x,y}),nowMs:()=>0});
  adapter.bind(system); adapter.ready=true; bindPhysicsFault(system,adapter,log);
  return {physics,system,adapter,logs,log,gate:new ResetGate(adapter)};
}
// B1-1 first sync failure: closed, safeStop, no half commit
{
  const {physics,system,adapter,gate,log}=make();
  system.am.qi=77; system.world.crates.c1='settled'; system.world.progress=3;
  physics.failTimes=1;
  const r=gate.run(system,log);
  ok('B1 first reset sync failure returns false',r===false);
  ok('B1 first failure ready closed + safeStop',adapter.ready===false&&system.am.mode==='safeStop');
  ok('B1 first failure no physicsFault disguise',system.physicsFault===false);
  ok('B1 first failure ledger/world rolled back',system.am.qi===77&&system.world.crates.c1==='settled'&&system.world.progress===3);
  // B1-2 explicit retry allowed and succeeds
  const r2=gate.run(system,log);
  ok('B1 second explicit reset retry allowed+succeeds',r2===true&&adapter.ready===true&&system.am.mode==='idle');
  ok('B1 retry success state consistent',system.am.qi===60&&system.world.progress===1&&physics.position.x===0&&physics.position.z===3);
}
// B1-3 retry still fails: stays closed
{
  const {physics,system,adapter,gate,log}=make();
  physics.failTimes=10;
  ok('B1 fail#1 closed',gate.run(system,log)===false&&adapter.ready===false);
  ok('B1 retry still fails closed+safeStop',gate.run(system,log)===false&&adapter.ready===false&&system.am.mode==='safeStop');
  physics.failTimes=0;
  ok('B1 later retry recovers',gate.run(system,log)===true&&adapter.ready===true);
}
// B1-4 hide/show does not auto-open, explicit reset does
{
  const {physics,system,adapter,gate,log}=make();
  physics.failTimes=1; gate.run(system,log);
  adapter.onHide(); adapter.onShow();
  ok('B1 onShow does not auto-open after failure',adapter.ready===false&&system.am.mode==='safeStop');
  ok('B1 explicit reset after show recovers',gate.run(system,log)===true&&adapter.ready===true);
}
// B1-5 ready=false but not recoverable state: reject, no reset call
{
  const {physics,system,adapter,gate,log}=make();
  adapter.ready=false; system.am.mode='idle';
  const before=physics.resetCalls;
  ok('B1 not-ready idle reset rejected',gate.run(system,log)===false&&physics.resetCalls===before);
}
// B1-6 physicsFault path no regression
{
  const {system,adapter,gate,log}=make();
  system.physicsFault=true; adapter.ready=false; system.am.endReset(false);
  adapter.onShow();
  ok('B1 physicsFault onShow no clear',system.physicsFault===true&&adapter.ready===false);
  ok('B1 physicsFault explicit reset recovers',gate.run(system,log)===true&&system.physicsFault===false&&adapter.ready===true);
}
// B1-7 exception + validation mismatch fail closed, retry recovers
{
  const {physics,system,adapter,gate,log}=make();
  physics.throwTimes=1;
  ok('B1 reset exception fail-closed',gate.run(system,log)===false&&adapter.ready===false&&system.am.mode==='safeStop');
  ok('B1 exception retry recovers',gate.run(system,log)===true&&adapter.ready===true);
  physics.mismatchTimes=1;
  ok('B1 sync verify mismatch fail-closed',gate.run(system,log)===false&&adapter.ready===false&&system.am.mode==='safeStop');
  ok('B1 mismatch retry recovers',gate.run(system,log)===true&&adapter.ready===true);
}
// B1-8 reentrancy: inner reset rejected, outer succeeds once
{
  const {physics,system,adapter,gate,log}=make();
  let inner=null; physics.onReset=()=>{physics.onReset=null;inner=gate.run(system,log);};
  const outer=gate.run(system,log);
  ok('B1 reentrant reset rejected',inner===false&&outer===true&&adapter.ready===true);
}
// B1-9 suspended+physicsFault: show clears suspension, explicit reset recovers
{
  const {system,adapter,gate,log}=make();
  system.physicsFault=true; adapter.ready=false; system.am.endReset(false);
  adapter.onHide(); adapter.onShow();
  ok('B1 suspended fault show keeps closed',adapter.ready===false&&system.physicsFault===true);
  ok('B1 suspended fault explicit reset recovers',gate.run(system,log)===true&&adapter.ready===true);
}
// B1-10 residual velocity after reset is not fake success
{
  const {physics,system,adapter,gate,log}=make();
  physics.velMismatchTimes=1;
  ok('B1 velocity verify mismatch fail-closed',gate.run(system,log)===false&&adapter.ready===false);
  ok('B1 velocity mismatch retry recovers',gate.run(system,log)===true&&adapter.ready===true);
}
// Config separation
{
  ok('CFG createBaseProductionConfig exists',typeof cfgMod.createBaseProductionConfig==='function');
  const cfg=cfgMod.createBaseProductionConfig();
  ok('CFG base topHit null',cfg.topHit===null&&cfg.source==='production');
  let threw=false; try{cfgMod.requireTopHitConfig(cfg);}catch(e){threw=true;}
  ok('CFG requireTopHit still blocks null',threw);
  const open=cfgMod.createOpen14ProductionConfig();
  ok('CFG OPEN14 adjudicated retained separate',open.topHit.cooldownMs===650&&open.topHit.qiInitial===30&&open.topHit.gains.join('/')==='8/7.5/7/6.5/6/5.5');
  ok('CFG baseActionParams exists',typeof cfgMod.baseActionParams==='function');
  const p=cfgMod.baseActionParams(cfg);
  ok('CFG base params topHit disabled qiInitial formal 30',p.topHitEnabled===false&&p.qiInitial===30&&p.burstCost===60);
}
// Base movement with topHit disabled: zero side effects, burst no refund, brace no fake drain
{
  const {system}=make();
  system.am.setMoveVector(1,0);
  const qi0=system.am.qi;
  const r=system.topHitContact('c1',1000,{source:'move',moving:true,validDirection:true,targetClass:'light',targetId:'c1',crateId:'c1',dirDot:1,speed:3.2,moveVector:{x:1,y:0}});
  ok('BASE topHit disabled zero gain/impulse/crate',r.ok===false&&r.reason==='top-hit-disabled'&&system.am.qi===qi0&&system.world.crates.c1==='initial');
  const b=system.am.requestBurst(1,2000);
  ok('BASE burst runs, Q12 no refund',b.ok===true&&system.am.qi===qi0-60);
  system.am.tick(3000,1000);
  ok('BASE burst qi never refunds',system.am.qi===qi0-60);
  const {system:s2}=make();
  s2.am.setBrace(true,0); s2.am.tick(1000,1000);
  ok('BASE brace without external force no drain',s2.am.qi===60&&s2.am.braceEffective===false);
  const {system:s3,physics:p3}=make();
  s3.am.setMoveVector(1,0); s3.step(16,100);
  ok('BASE joystick move steps physics',p3.position.x>1);
  const j=s3.am.requestJump(2,200);
  ok('BASE jump accepted',j.ok===true);
}
// Boundaries retained
{
  ok('BOUND DynamicCube unclassified',classifyTarget('DynamicCube')==='unclassified');
  const {system}=make();
  const r=system.reset('checkpoint');
  ok('BOUND checkpoint still blocked open',r.ok===false&&String(r.reason).includes('checkpoint'));
}
// Assembly static contract
{
  const src=fs.readFileSync(new URL('../../../formal-merge-candidate-001/assets/scripts/d1/ProductionAssembly.ts',import.meta.url),'utf8');
  ok('ASM no BoxPlaceholder',!src.includes('BoxPlaceholder'));
  ok('ASM no OPEN14 injection',!src.includes('createOpen14ProductionConfig')&&!src.includes('requireTopHitConfig'));
  ok('ASM base config used',src.includes('createBaseProductionConfig')&&src.includes('topHit:null')||src.includes('TOPHIT-DISABLED'));
  ok('ASM roots separated',src.includes('PhysicsRoot')&&src.includes('VisualRoot')&&src.includes('AnimationRoot')&&src.includes('BackMount'));
  ok('ASM formal sheep loaded',src.includes('fluffy-sheep-v2')&&src.includes('resources.load'));
  const glb=new URL('../../../formal-merge-candidate-001/assets/resources/sheep/fluffy-sheep-v2.glb',import.meta.url);
  const bytes=fs.readFileSync(glb);
  const sha=crypto.createHash('sha256').update(bytes).digest('hex');
  ok('ASM sheep glb hash matches formal package',sha==='96e75c594c38ae778f6a0aae687806dcdea12fda029620681d0ae64e868a316d'&&bytes.length===415784);
  const meta=JSON.parse(fs.readFileSync(new URL('../../../formal-merge-candidate-001/assets/resources/sheep/fluffy-sheep-v2.glb.meta',import.meta.url),'utf8'));
  ok('ASM sheep meta uuid preserved',meta.uuid==='d75aa880-ac13-4097-9c69-d9e8eec82271');
}
console.log(`TOTAL ${pass}/${pass+fail}`);
process.exit(fail?1:0);
