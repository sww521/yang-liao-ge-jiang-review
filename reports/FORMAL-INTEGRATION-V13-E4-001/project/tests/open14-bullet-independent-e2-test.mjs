// OPEN-14 Bullet independent position verification E2.
// Production BulletPhysicsPort code path is exercised; only the Cocos/Bullet
// boundary (Node/RigidBody/bt/PhysicsSystem) is doubled via dependency
// injection. restoreState/snapshotState/hardReset are NEVER overridden here.
import { register } from 'node:module';
register('data:text/javascript,'+encodeURIComponent(`
export async function resolve(spec,ctx,next){
  if(spec==='cc')return{url:'data:text/javascript,export class Vec3{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}}export class Node{}export class RigidBody{}export const PhysicsSystem={instance:null};',shortCircuit:true};
  if((spec.startsWith('./')||spec.startsWith('../'))&&!spec.endsWith('.ts')){try{return await next(spec+'.ts',ctx);}catch(e){}}
  return next(spec,ctx);}`));
const { BulletPhysicsPort, verifyPhysicsState } =
  await import('../assets/scripts/d1/BulletPhysicsPort.ts');
let pass=0,fail=0; const ok=(n,c)=>{c?pass++:fail++;console.log((c?'PASS':'FAIL'),n)};
const eq=(a,b)=>!!a&&Math.abs(a.x-b.x)<1e-6&&Math.abs(a.y-b.y)<1e-6&&Math.abs(a.z-b.z)<1e-6;

// Fake Bullet heap: origin pointer 16 -> HEAPF32[4..6] is the Bullet body
// position, deliberately independent from the Node scene position.
function mk(opt={}){
  const heap=new Float32Array(64);
  const bulletPos=opt.bulletPos??{x:9,y:8,z:7};
  heap[4]=bulletPos.x;heap[5]=bulletPos.y;heap[6]=bulletPos.z;
  const bt=opt.bt===undefined?{
    HEAPF32:heap,
    CollisionObject_getWorldTransform(impl){ if(opt.btThrow)throw new Error('bt'); return 100; },
    Transform_getOrigin(t){ return 16; },
  }:opt.bt;
  const root={worldPosition:{...(opt.nodePos??{x:1,y:2,z:3})},hasChangedFlags:0,
    setWorldPosition(x,y,z){this.worldPosition={x,y,z};
      if(opt.setFlag!==false)this.hasChangedFlags=1;}};
  const state={velWrites:0,vel:{...(opt.vel??{x:0.5,y:0,z:-0.5})},ang:{...(opt.ang??{x:0.1,y:0.2,z:0.3})}};
  const rb={body:{impl:4242},
    getLinearVelocity(v){if(opt.velReadThrow)throw new Error('vel');v.x=state.vel.x;v.y=state.vel.y;v.z=state.vel.z;},
    getAngularVelocity(v){if(opt.angReadThrow)throw new Error('ang');v.x=state.ang.x;v.y=state.ang.y;v.z=state.ang.z;},
    setLinearVelocity(v){state.velWrites++;if(!opt.velWriteNoop)state.vel={x:v.x,y:v.y,z:v.z};},
    setAngularVelocity(v){if(!opt.angWriteNoop)state.ang={x:v.x,y:v.y,z:v.z};},
    wakeUp(){}};
  const ps=opt.ps===undefined?{syncSceneToPhysics(){
      if(opt.syncThrow)throw new Error('sync');
      if(root.hasChangedFlags){const p=root.worldPosition;
        heap[4]=p.x+(opt.syncOffsetX??0);heap[5]=p.y;heap[6]=p.z;root.hasChangedFlags=0;}
    }}:opt.ps;
  const port=new BulletPhysicsPort(root,rb,()=>{},{bt,physicsSystem:ps});
  return {port,root,rb,heap,state,
    bullet:()=>({x:heap[4],y:heap[5],z:heap[6]})};
}
const target={position:{x:1,y:0,z:2},velocity:{x:0.5,y:0,z:-0.5},angularVelocity:{x:0.1,y:0.2,z:0.3}};

// B1 Node != Bullet: snapshot must report the Bullet position, not Node.
{const m=mk();const s=m.port.snapshotState();
 ok('B1 snapshot reads Bullet pos not Node pos',!!s&&eq(s.position,{x:9,y:8,z:7})
   &&eq(s.velocity,target.velocity)&&eq(s.angularVelocity,target.angularVelocity));}
// B2 restore success through production path: Bullet ends at target.
{const m=mk();const r=m.port.restoreState(target,'Motion');
 ok('B2 restore success verified on Bullet state',r===true&&eq(m.bullet(),target.position)
   &&eq(m.state.vel,target.velocity)&&eq(m.state.ang,target.angularVelocity));}
// B3 sync interface missing -> fail closed.
{const m=mk({ps:null});ok('B3 sync missing restore fails',m.port.restoreState(target,'Motion')===false);}
// B4 sync throws -> fail closed.
{const m=mk({syncThrow:true});ok('B4 sync throws restore fails',m.port.restoreState(target,'Motion')===false);}
// B5 hasChangedFlags not set -> sync is a no-op -> must be detected.
{const m=mk({setFlag:false});const r=m.port.restoreState(target,'Motion');
 ok('B5 sync no-op (hasChangedFlags) detected, no velocity write after',
   r===false&&eq(m.bullet(),{x:9,y:8,z:7})&&m.state.velWrites===0);}
// B6 sync runs but Bullet position still wrong -> detected.
{const m=mk({syncOffsetX:5});const r=m.port.restoreState(target,'Motion');
 ok('B6 sync ineffective position mismatch detected',r===false&&eq(m.bullet(),{x:6,y:0,z:2}));}
// B7 Bullet position read unavailable/throwing -> snapshot null, restore false.
{const m=mk({bt:null});ok('B7a bt missing snapshot null restore false',
   m.port.snapshotState()===null&&m.port.restoreState(target,'Motion')===false);}
{const m=mk({btThrow:true});ok('B7b bt read throws snapshot null restore false',
   m.port.snapshotState()===null&&m.port.restoreState(target,'Motion')===false);}
// B8 velocity/angular read failure -> snapshot null, restore false.
{const m=mk({velReadThrow:true});ok('B8a linear vel read fail closed',
   m.port.snapshotState()===null&&m.port.restoreState(target,'Motion')===false);}
{const m=mk({angReadThrow:true});ok('B8b angular vel read fail closed',
   m.port.snapshotState()===null&&m.port.restoreState(target,'Motion')===false);}
// B9 post-restore velocity mismatch -> false.
{const m=mk({vel:{x:9,y:9,z:9},velWriteNoop:true});
 ok('B9 velocity mismatch after restore fails',m.port.restoreState(target,'Motion')===false);}
{const m=mk({ang:{x:9,y:9,z:9},angWriteNoop:true});
 ok('B9b angular mismatch after restore fails',m.port.restoreState(target,'Motion')===false);}
// B10 hardReset verified on Bullet state; ineffective sync / missing bt fail.
{const m=mk();const r=m.port.hardReset({x:0,y:0,z:3},'Motion');
 ok('B10a hardReset success verified on Bullet',r.syncOk===true&&eq(m.bullet(),{x:0,y:0,z:3})
   &&eq(r.after,{x:0,y:0,z:3}));}
{const m=mk({setFlag:false});const r=m.port.hardReset({x:0,y:0,z:3},'Motion');
 ok('B10b hardReset sync no-op syncOk=false',r.syncOk===false);}
{const m=mk({bt:null});const r=m.port.hardReset({x:0,y:0,z:3},'Motion');
 ok('B10c hardReset bt missing syncOk=false',r.syncOk===false);}
// B11 verifyPhysicsState: null Bullet position never passes.
ok('B11 verifyPhysicsState null bullet pos rejects',
  verifyPhysicsState({x:0,y:0,z:3},null,{x:0,y:0,z:0},true)===false
  &&verifyPhysicsState({x:0,y:0,z:3},{x:0,y:0,z:3},{x:0,y:0,z:0},true)===true);
// B12 non-Motion restore rejected without touching Bullet state.
{const m=mk();const r=m.port.restoreState(target,'Assembly');
 ok('B12 non-Motion restore rejected zero bullet change',r===false&&eq(m.bullet(),{x:9,y:8,z:7}));}

console.log(`OPEN14-BULLET-E2 TOTAL ${pass}/${pass+fail}`);
process.exit(fail?1:0);
