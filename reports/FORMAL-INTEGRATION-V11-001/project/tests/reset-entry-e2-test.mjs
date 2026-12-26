import { register } from 'node:module'; import fs from 'node:fs';
register('data:text/javascript,'+encodeURIComponent(`
export async function resolve(spec,ctx,next){
  if(spec==='cc')return{url:'data:text/javascript,export class Vec3{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}}export class Node{}export class RigidBody{}export const PhysicsSystem={instance:{syncSceneToPhysics(){}}};',shortCircuit:true};
  if((spec.startsWith('./')||spec.startsWith('../'))&&!spec.endsWith('.ts')){try{return await next(spec+'.ts',ctx);}catch(e){}}
  return next(spec,ctx);}`));
const { MotionSystem } = await import('../assets/scripts/d1/MotionSystem.ts');
const A = await import('../assets/scripts/d1/ProductionInputAdapter.ts');
const { ProductionInputAdapter, ResetGate, bindPhysicsFault, routeKeyboardEvent } = A;
let pass=0,fail=0; const ok=(n,c)=>{c?pass++:fail++;console.log((c?'PASS':'FAIL'),n)};
const params={qiMax:100,qiInitial:60,topHitEnabled:false,topHitGains:[0],gainFloor:0,burstCost:60,lightDirDotExclusive:0,mediumDirDotMin:0.5,mediumSpeedMin:3.0,braceDrainPerSec:10,cooldownMs:650,burstMs:320,recoverMs:400,moveSpeed:3.2,jumpVel:6.5,burstSpeed:8};
class StubPhysics{constructor(){this.position={x:1,y:0.66,z:3};this.velocity={x:0,y:0,z:0};this.failTimes=0;this.throwTimes=0;this.onReset=null;}
 applyCommand(c){this.velocity={x:c.vx,y:this.velocity.y,z:c.vz};this.position.x+=c.vx/60;this.position.z+=c.vz/60;return[];}
 stop(){this.velocity={x:0,y:0,z:0};}
 hardReset(pos){if(this.onReset)this.onReset();if(this.throwTimes>0){this.throwTimes--;throw new Error('stub');}
  if(this.failTimes>0){this.failTimes--;return{syncOk:false,after:{...this.position}};}
  this.position={...pos};this.velocity={x:0,y:0,z:0};return{syncOk:true,after:{...this.position},velocity:{...this.velocity}};}}
function make(){const physics=new StubPhysics();const system=new MotionSystem({viewport:{w:1280,h:720},actionParams:params,physics});
 const logs=[];const log=(t,m)=>logs.push(t+' '+m);
 const adapter=new ProductionInputAdapter(log,{toInput:(x,y)=>({x,y}),nowMs:()=>0});
 adapter.bind(system);adapter.ready=true;bindPhysicsFault(system,adapter,log);
 const gateEntries=[];const orig=ResetGate.prototype.run;
 // pressKey mirrors ProductionAssembly.onKeyDown dispatch: shared routeKeyboardEvent decides,
 // reset goes to ResetGate, input only when ready, reject does nothing.
 const pressKey=(isReset,action)=>{const route=routeKeyboardEvent(isReset,adapter.ready);
   logs.push(`KEY isReset=${isReset} route=${route} readyBefore=${adapter.ready}`);
   if(route==='reset'){gateEntries.push(1);const r=new ResetGate(adapter).run(system,log);
     logs.push(`GATE result=${r} readyAfter=${adapter.ready}`);return r;}
   if(route==='reject')return 'rejected';
   if(action)action();return 'input';};
 return {physics,system,adapter,logs,log,pressKey,gateEntries};}
// 1 normal R enters reset
{const m=make();ok('E1 normal R enters ResetGate+succeeds',m.pressKey(true)===true&&m.gateEntries.length===1&&m.adapter.ready===true);}
// 2-4 first fail ready=false, R reaches gate, second success ready=true
{const m=make();m.physics.failTimes=1;
 ok('E2 first R reset fails ready=false',m.pressKey(true)===false&&m.adapter.ready===false);
 const before=m.gateEntries.length;
 ok('E3 R after failure reaches ResetGate',m.pressKey(true)===true&&m.gateEntries.length===before+1);
 ok('E4 second success ready=true mode idle',m.adapter.ready===true&&m.system.am.mode==='idle');
 console.log(m.logs.join('\n'));}
// 5 second still fails
{const m=make();m.physics.failTimes=5;m.pressKey(true);
 ok('E5 retry still fails ready closed',m.pressKey(true)===false&&m.adapter.ready===false&&m.system.am.mode==='safeStop');}
// 6 exception
{const m=make();m.physics.throwTimes=1;
 ok('E6 reset exception ready closed',m.pressKey(true)===false&&m.adapter.ready===false);
 ok('E6b R after exception recovers',m.pressKey(true)===true&&m.adapter.ready===true);}
// 7 hide/show no auto recover
{const m=make();m.physics.failTimes=1;m.pressKey(true);m.adapter.onHide();m.adapter.onShow();
 ok('E7 hide/show does not auto-open',m.adapter.ready===false&&m.system.am.mode==='safeStop');
 ok('E7b explicit R after show recovers',m.pressKey(true)===true&&m.adapter.ready===true);}
// 8 physicsFault explicit R
{const m=make();m.system.physicsFault=true;m.adapter.ready=false;m.system.am.mode='safeStop';
 ok('E8 physicsFault R recovers',m.pressKey(true)===true&&m.adapter.ready===true&&m.system.physicsFault===false);}
// 9 ready=false non-recovery rejected by gate
{const m=make();m.adapter.ready=false;m.system.am.mode='idle';
 ok('E9 ready=false idle R rejected by gate',m.pressKey(true)===false&&m.adapter.ready===false);}
// 10 reentrant R rejected
{const m=make();let inner=null;m.physics.onReset=()=>{inner=m.pressKey(true);};
 const outer=m.pressKey(true);
 ok('E10 reentrant R rejected outer succeeds',inner===false&&outer===true&&m.adapter.ready===true);}
// 11 ready=false ordinary keys rejected
{const m=make();m.physics.failTimes=1;m.pressKey(true);let acted=0;
 const r1=m.pressKey(false,()=>acted++);const r2=m.pressKey(false,()=>acted++);
 ok('E11 ready=false move/jump/burst/brace keys rejected',r1==='rejected'&&r2==='rejected'&&acted===0);
 ok('E11b route table',routeKeyboardEvent(true,false)==='reset'&&routeKeyboardEvent(false,false)==='reject'&&routeKeyboardEvent(false,true)==='input'&&routeKeyboardEvent(true,true)==='reset');}
// 12 identity stable
{const m=make();const am=m.system.am;m.physics.failTimes=1;m.pressKey(true);m.pressKey(true);
 ok('E12 identity adapter/system/am stable',m.adapter.boundSystem===m.system&&m.system.am===am);}
// static: assembly uses shared route, no ready-return before R handling
{const src=fs.readFileSync(new URL('../assets/scripts/d1/ProductionAssembly.ts',import.meta.url),'utf8');
 const kd=src.slice(src.indexOf('private onKeyDown'),src.indexOf('private onKeyUp'));
 ok('E13 assembly onKeyDown uses routeKeyboardEvent',kd.includes('routeKeyboardEvent'));
 ok('E13b no ready early-return before reset route',!kd.includes('if(!this.adapter?.ready)return')); }
console.log(`TOTAL ${pass}/${pass+fail}`);process.exit(fail?1:0);
