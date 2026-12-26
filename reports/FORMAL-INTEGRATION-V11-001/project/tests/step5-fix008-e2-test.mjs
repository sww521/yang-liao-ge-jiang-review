import { register } from 'node:module';
register('data:text/javascript,'+encodeURIComponent(`
export async function resolve(spec,ctx,next){
  if(spec==='cc')return{url:'data:text/javascript,export class Vec3{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}}export class Node{}export class RigidBody{}export const PhysicsSystem={instance:{syncSceneToPhysics(){if(globalThis.__advanceFrameOnSync)globalThis.__frameVersion=(globalThis.__frameVersion??0)+1;const r=globalThis.__root,h=globalThis.__heap;if(r&&h&&r.hasChangedFlags){h[4]=r.worldPosition.x;h[5]=r.worldPosition.y;h[6]=r.worldPosition.z;}}}};',shortCircuit:true};
  if((spec.startsWith('./')||spec.startsWith('../'))&&!spec.endsWith('.ts')){try{return await next(spec+'.ts',ctx);}catch(e){}}
  return next(spec,ctx);}`));
const { MotionSystem } = await import('../assets/scripts/d1/MotionSystem.ts');
const { BulletPhysicsPort } = await import('../assets/scripts/d1/BulletPhysicsPort.ts');
const { ProductionInputAdapter, ResetGate, bindPhysicsFault } = await import('../assets/scripts/d1/ProductionInputAdapter.ts');
let pass=0,fail=0; const ok=(n,c)=>{c?pass++:fail++;console.log((c?'PASS':'FAIL'),n)};
const params={qiMax:100,qiInitial:80,topHitEnabled:true,topHitGains:[8,7.5,7,6.5,6,5.5],gainFloor:5,burstCost:60,lightDirDotExclusive:0,mediumDirDotMin:0.5,mediumSpeedMin:3.0,braceDrainPerSec:10,cooldownMs:650,burstMs:320,recoverMs:400,moveSpeed:3.2,jumpVel:6.5,burstSpeed:8};
let velFail=true;
globalThis.__frameVersion=0;
const root={worldPosition:{x:0,y:0,z:3},_flagVersion:-1,_flags:0,
 get hasChangedFlags(){return this._flagVersion===globalThis.__frameVersion?this._flags:0;},
 set hasChangedFlags(v){this._flagVersion=globalThis.__frameVersion;this._flags=v;},
 setWorldPosition(x,y,z){this.worldPosition={x,y,z};this.hasChangedFlags=1;}};
const rb={body:{impl:4242},getLinearVelocity(v){if(velFail)throw new Error('vel');v.x=0;v.y=0;v.z=0;},
 getAngularVelocity(v){v.x=0;v.y=0;v.z=0;},
 setLinearVelocity(){},setAngularVelocity(){},wakeUp(){}};
// OPEN-14 bullet-independent contract: boundary double only, assertions unchanged
globalThis.__heap=new Float32Array(64);globalThis.__heap[6]=3;globalThis.__root=root;
globalThis.Bullet={HEAPF32:globalThis.__heap,CollisionObject_getWorldTransform:()=>100,Transform_getOrigin:()=>16};
const port=new BulletPhysicsPort(root,rb,()=>{});
const s=new MotionSystem({viewport:{w:1280,h:720},actionParams:params,physics:port});
const ad=new ProductionInputAdapter(()=>{},{toInput:(x,y)=>({x,y}),nowMs:()=>0});
ad.bind(s); ad.ready=true; bindPhysicsFault(s,ad,()=>{}); // setup-ready
s.step(16,1000);
ok('combo fault latched',s.physicsFault===true&&ad.ready===false);
ad.onHide(); ad.onShow();
ok('hide/show fault stays',s.physicsFault===true&&ad.ready===false);
velFail=false; s.step(16,1016);
ok('next frame ok no auto clear',s.physicsFault===true&&ad.ready===false);
const gate=new ResetGate(ad);
const r=gate.run(s,()=>{});
ok('reset success clears+ready',r===true&&s.physicsFault===false&&ad.ready===true);
// OPEN-14 hasChangedFlags semantics: invalid sync must not fake Reset success
let newPass=0,newFail=0; const okNew=(n,c)=>{c?newPass++:newFail++;console.log((c?'PASS':'FAIL'),n)};
globalThis.__heap[4]=9; globalThis.__advanceFrameOnSync=true; s.physicsFault=true; ad.ready=false;
const rBad=gate.run(s,()=>{});
okNew('stale flag (frame advanced before sync): reset not faked, gate stays closed',
  rBad===false&&s.physicsFault===true&&ad.ready===false&&globalThis.__heap[4]===9);
globalThis.__advanceFrameOnSync=false;
const rGood=gate.run(s,()=>{});
okNew('flag set by setWorldPosition same frame: reset recovers',
  rGood===true&&s.physicsFault===false&&ad.ready===true
  &&globalThis.__heap[4]===0);
let framePass=0,frameFail=0; const okFrame=(n,c)=>{c?framePass++:frameFail++;console.log((c?'PASS':'FAIL'),n)};
okFrame('same-frame flag still valid after sync (no immediate clear)',
  root.hasChangedFlags!==0&&globalThis.__heap[4]===0);
globalThis.__frameVersion=(globalThis.__frameVersion??0)+1;
okFrame('frame version advance invalidates old flag naturally',
  root.hasChangedFlags===0);
console.log(`FRAME-TOTAL ${framePass}/${framePass+frameFail}`);
console.log(`NEW-TOTAL ${newPass}/${newPass+newFail}`);
console.log(`TOTAL ${pass}/${pass+fail}`); process.exit(fail||newFail||frameFail?1:0);
