import { register } from 'node:module';
register('data:text/javascript,'+encodeURIComponent(`
export async function resolve(spec,ctx,next){
  if(spec==='cc')return{url:'data:text/javascript,export class Vec3{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}}export class Node{}export class RigidBody{}export const PhysicsSystem={instance:null};',shortCircuit:true};
  if((spec.startsWith('./')||spec.startsWith('../'))&&!spec.endsWith('.ts')){try{return await next(spec+'.ts',ctx);}catch(e){}}
  return next(spec,ctx);}`));
const { BulletPhysicsPort } = await import('../assets/scripts/d1/BulletPhysicsPort.ts');
let pass=0,fail=0; const ok=(n,c)=>{c?pass++:fail++;console.log((c?'PASS':'FAIL'),n)};
function port(failFirst){
 let reads=0,setCalls=0;
 const root={worldPosition:{x:0,y:0,z:3},setWorldPosition(x,y,z){this.worldPosition={x,y,z};}};
 const rb={getLinearVelocity(v){reads++;if(failFirst&&reads<=2)throw new Error('vel');v.x=0;v.y=0;v.z=0;},
  setLinearVelocity(){setCalls++;},setAngularVelocity(){},wakeUp(){}};
 const p=new BulletPhysicsPort(root,rb,()=>{});
 return {p,get setCalls(){return setCalls;}};
}
{const w=port(true); const before=w.setCalls;
 const r=w.p.applyCommand({vx:1,vz:0},16,'Motion');
 ok('apply read-fail aborts',Array.isArray(r)&&r[0]?.type==='physics-read-failed'&&w.setCalls===before);}
{const w=port(false); const r=w.p.applyCommand({vx:1,vz:0},16,'Motion');
 ok('apply normal ok',Array.isArray(r)&&r.length===0&&w.setCalls>0);}
console.log(`TOTAL ${pass}/${pass+fail}`); process.exit(fail?1:0);
