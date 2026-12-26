import { register } from 'node:module';
register('data:text/javascript,'+encodeURIComponent(`
export async function resolve(spec,ctx,next){
  if(spec==='cc')return{url:'data:text/javascript,export class Vec3{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}}export class Node{}export class RigidBody{}export const PhysicsSystem={instance:null};',shortCircuit:true};
  if((spec.startsWith('./')||spec.startsWith('../'))&&!spec.endsWith('.ts')){try{return await next(spec+'.ts',ctx);}catch(e){}}
  return next(spec,ctx);}`));
const { BulletPhysicsPort, verifyPhysicsState } = await import('../assets/scripts/d1/BulletPhysicsPort.ts');
let pass=0,fail=0; const ok=(n,c)=>{c?pass++:fail++;console.log((c?'PASS':'FAIL'),n)};
ok('verify ok',verifyPhysicsState({x:0,y:0,z:3},{x:0,y:0,z:3},{x:0,y:0,z:0},true)===true);
ok('node ok body vel bad reject',verifyPhysicsState({x:0,y:0,z:3},{x:0,y:0,z:3},{x:2,y:0,z:0},true)===false);
ok('read fail reject',verifyPhysicsState({x:0,y:0,z:3},{x:0,y:0,z:3},{x:0,y:0,z:0},false)===false);
// adapter-level double: velocity read throws
function port(velThrow){
 const root={worldPosition:{x:0,y:0,z:3},setWorldPosition(x,y,z){this.worldPosition={x,y,z};}};
 const rb={getLinearVelocity(v){if(velThrow)throw new Error('vel');v.x=0;v.y=0;v.z=0;},
  setLinearVelocity(){},setAngularVelocity(){},wakeUp(){}};
 return new BulletPhysicsPort(root,rb,()=>{});
}
ok('adapter vel-throw syncOk false',port(true).hardReset({x:0,y:0,z:3},'Motion').syncOk===false);
console.log(`TOTAL ${pass}/${pass+fail}`); process.exit(fail?1:0);
// FIX-005 appended checks run via separate file
