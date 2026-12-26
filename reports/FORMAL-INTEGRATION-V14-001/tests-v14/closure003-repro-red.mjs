import { register } from 'node:module';
register('data:text/javascript,'+encodeURIComponent(`
export async function resolve(spec,ctx,next){
  if(spec==='cc')return{url:'data:text/javascript,export class Vec3{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}}export class Node{}export class RigidBody{}export const PhysicsSystem={instance:{syncSceneToPhysics(){}}};',shortCircuit:true};
  if((spec.startsWith('./')||spec.startsWith('../'))&&!spec.endsWith('.ts')){try{return await next(spec+'.ts',ctx);}catch(e){}}
  return next(spec,ctx);}`));
const { MotionSystem } = await import('../project/assets/scripts/d1/MotionSystem.ts');
const { ProductionInputAdapter } = await import('../project/assets/scripts/d1/ProductionInputAdapter.ts');
const params={qiMax:100,qiInitial:30,topHitEnabled:false,topHitGains:[0],gainFloor:0,burstCost:60,lightDirDotExclusive:0,mediumDirDotMin:0.5,mediumSpeedMin:3.0,braceDrainPerSec:10,cooldownMs:650,burstMs:320,recoverMs:400,moveSpeed:3.2,jumpVel:6.5,burstSpeed:8};
class Stub{constructor(){this.position={x:0,y:0.66,z:3};this.velocity={x:0,y:0,z:0};}
 applyCommand(c){return[];} stop(){this.velocity={x:0,y:0,z:0};}
 hardReset(p){this.position={...p};this.velocity={x:0,y:0,z:0};return{syncOk:true,after:{...p},velocity:{x:0,y:0,z:0}};}}
function make(qi=30){const physics=new Stub();const system=new MotionSystem({viewport:{w:1280,h:720},actionParams:params,physics});
 system.am.qi=qi;const logs=[];const adapter=new ProductionInputAdapter((t,m)=>logs.push(t+' '+m),{toInput:(x,y)=>({x,y}),nowMs:()=>0});
 adapter.bind(system);adapter.ready=true;return{physics,system,adapter,logs};}
let fail=0;const ok=(n,c)=>{console.log((c?'PASS':'FAIL'),n);if(!c)fail++;};
// R1 low qi, jump pending, tap joystick (layout joystick ~0.16,0.78 -> 205,562)
{const{system,adapter}=make(30);system.am.requestJump(1,0);
 const before=JSON.stringify(system.am.pendingImpulse);
 adapter.pointerBegin('touch1',230,518,10);
 ok('R1 jump pending survives low-qi joystick tap',JSON.stringify(system.am.pendingImpulse)===before);}
// R2 safePoint aligns HOME y=0.66
{const{system}=make();ok('R2 safePoint y=0.66',system.world.safePoint.y===0.66);}
// R3 adapter has shared safeStop + fall recover gate
{const{adapter}=make();ok('R3 adapter.safeStop exists',typeof adapter.safeStop==='function');
 ok('R3 adapter.recoverLocal exists',typeof adapter.recoverLocal==='function');}
console.log('REPRO fail='+fail);process.exit(fail?1:0);
