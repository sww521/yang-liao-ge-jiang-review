// BulletPhysicsPort: the ONLY writer of the sheep physics root in E3.
// MotionCore (E2, sole physics writer) emits commands; this port converts
// them to real Creator RigidBody operations. Engine autoSimulation steps
// Bullet at fixedTimeStep=1/60 (manual ps.step() proved a no-op in R4);
// order per frame: sync(command) -> applyVelocity -> engine Bullet step ->
// contact callbacks (emitEvents equivalent, read after real simulation).
import { Node, RigidBody, Vec3, PhysicsSystem } from 'cc';

// R1: independent Bullet transform read for any RigidBody (position +
// rotation quaternion) via the same bt/impl path as readBulletPosition.
// Returns null when the Bullet binding is unavailable; callers must
// fail closed, never fall back to Node coordinates as physics proof.
export function readBulletTransform(rb:any,btOverride?:any):any{
  const bt=btOverride!==undefined?btOverride:(globalThis as any).Bullet;
  if(!bt||typeof bt.CollisionObject_getWorldTransform!=='function'||!bt.HEAPF32)
    return {error:'bullet-binding-unavailable'};
  // R4-002: each impl candidate is isolated. A throwing getter, a
  // throwing Bullet call, an invalid pointer or invalid data on one
  // candidate must fall through to the next candidate, never abort the
  // whole read and never degrade to Node coordinates.
  const candidateGetters=[()=>rb?.body?.impl,()=>rb?.body?.sharedBody?.impl,()=>rb?.impl];
  const impls:any[]=[];const failures:any[]=[];
  for(const get of candidateGetters){
    try{const v=get();
      if(typeof v==='number'&&Number.isFinite(v)&&v!==0&&!impls.includes(v))impls.push(v);
      else failures.push('impl-invalid');
    }catch(_e){failures.push('impl-getter-exception');}
  }
  if(!impls.length)return {error:'impl-invalid',failures};
  for(const impl of impls){
   try{
    const transform=bt.CollisionObject_getWorldTransform(impl);
    if(typeof transform!=='number'||!Number.isFinite(transform)||transform===0){
      failures.push('transform-pointer-invalid');continue;}
    // btTransform layout: basis rows (3x btVector3, 16B each) then origin.
    const heap=bt.HEAPF32; const b=transform/4;
    const rows=[[heap[b],heap[b+1],heap[b+2]],[heap[b+4],heap[b+5],heap[b+6]],
      [heap[b+8],heap[b+9],heap[b+10]]];
    let originPtr=transform+48;
    if(typeof bt.Transform_getOrigin==='function'){
      const o=bt.Transform_getOrigin(transform);
      if(typeof o!=='number'||!Number.isFinite(o)||o===0){
        failures.push('origin-pointer-invalid');continue;}
      originPtr=o;
    }
    const p=heap.subarray(originPtr/4,originPtr/4+3);
    const position={x:p[0],y:p[1],z:p[2]};
    const flat=[...rows.flat(),position.x,position.y,position.z];
    if(!flat.every(Number.isFinite)){failures.push('transform-data-invalid');continue;}
    const norms=rows.map(r=>Math.hypot(r[0],r[1],r[2]));
    if(norms.some(n=>Math.abs(n-1)>0.05)){failures.push('basis-invalid');continue;}
    // basis rows -> quaternion (Bullet basis is row-major rotation)
    const m00=rows[0][0],m01=rows[0][1],m02=rows[0][2];
    const m10=rows[1][0],m11=rows[1][1],m12=rows[1][2];
    const m20=rows[2][0],m21=rows[2][1],m22=rows[2][2];
    const trace=m00+m11+m22; let q:any;
    if(trace>0){const t=Math.sqrt(trace+1)*2;
      q={x:(m21-m12)/t,y:(m02-m20)/t,z:(m10-m01)/t,w:t/4};}
    else if(m00>m11&&m00>m22){const t=Math.sqrt(1+m00-m11-m22)*2;
      q={x:t/4,y:(m01+m10)/t,z:(m02+m20)/t,w:(m21-m12)/t};}
    else if(m11>m22){const t=Math.sqrt(1+m11-m00-m22)*2;
      q={x:(m01+m10)/t,y:t/4,z:(m12+m21)/t,w:(m02-m20)/t};}
    else{const t=Math.sqrt(1+m22-m00-m11)*2;
      q={x:(m02+m20)/t,y:(m12+m21)/t,z:t/4,w:(m10-m01)/t};}
    const qn=Math.hypot(q.x,q.y,q.z,q.w);
    if(!Number.isFinite(qn)||qn<0.5){failures.push('quaternion-invalid');continue;}
    q={x:q.x/qn,y:q.y/qn,z:q.z/qn,w:q.w/qn};
    return {position,rotation:q,impl};
   }catch(_e){failures.push('candidate-exception');continue;}
  }
  return {error:'bullet-transform-unreadable',failures};
}
// R4 production verification: Bullet state only; Node values never pass.
export function verifyFixtureReset(bt:any,home:any,homeRot:any,lv:any,av:any):any{
  if(!bt||bt.error||!bt.position)return {ok:false,field:'position',reason:bt?.error??'bullet-position-unavailable',expected:home,actual:bt?.position??null};
  if(!bt.rotation)return {ok:false,field:'rotation',reason:'bullet-rotation-unavailable',expected:homeRot,actual:null};
  const posOk=Math.abs(bt.position.x-home.x)<0.05&&Math.abs(bt.position.y-home.y)<0.05
    &&Math.abs(bt.position.z-home.z)<0.05;
  if(!posOk)return {ok:false,field:'position',reason:'position-mismatch',actual:bt.position,expected:home};
  const dot=Math.abs(bt.rotation.x*homeRot.x+bt.rotation.y*homeRot.y
    +bt.rotation.z*homeRot.z+bt.rotation.w*homeRot.w);
  if(!(dot>0.999))return {ok:false,field:'rotation',reason:'rotation-mismatch',dot,actual:bt.rotation,expected:homeRot};
  // RESTART-001: unreadable/missing velocity fails closed; the old
  // missing-velocity pass is removed for hero and fixtures alike.
  const vecOk=(v:any)=>v&&[v.x,v.y,v.z].every((n:any)=>typeof n==='number'&&Number.isFinite(n));
  if(!vecOk(lv))return {ok:false,field:'linearVelocity',reason:'linear-velocity-unavailable',actual:lv??null,expected:{x:0,y:0,z:0},dot};
  if(!vecOk(av))return {ok:false,field:'angularVelocity',reason:'angular-velocity-unavailable',actual:av??null,expected:{x:0,y:0,z:0},dot};
  if(!(Math.hypot(lv.x,lv.y,lv.z)<0.05))return {ok:false,field:'linearVelocity',reason:'linear-velocity-nonzero',actual:lv,expected:{x:0,y:0,z:0},dot};
  if(!(Math.hypot(av.x,av.y,av.z)<0.05))return {ok:false,field:'angularVelocity',reason:'angular-velocity-nonzero',actual:av,expected:{x:0,y:0,z:0},dot};
  return {ok:true,dot};
}

// R4 production fixture reset: ProductionAssembly.resetFixtures delegates
// here; E2 calls this same function. deps={makeVec,physicsSystem,log,bt?}.
// R4-002: every stage is named; any exception fails closed and logs
// fixture/stage/failField/reason/expected/actual (unavailable when the
// value cannot be obtained). Exception messages are never interpolated.
export function resetFixturesProduction(fixtures:any,deps:any):boolean{
  let allOk=true;
  const fmt=(v:any)=>v===undefined||v===null?'unavailable':JSON.stringify(v);
  for(const f of fixtures){
    let stage='velocity-zero';let failField='linearVelocity';
    let expected:any={x:0,y:0,z:0};let failReason='exception';
    try{
      f.rb.setLinearVelocity(deps.makeVec(0,0,0));
      failField='angularVelocity';f.rb.setAngularVelocity(deps.makeVec(0,0,0));
      stage='position-set';failField='position';expected=f.home;
      f.node.setWorldPosition(f.home.x,f.home.y,f.home.z);
      stage='rotation-set';failField='rotation';expected=f.homeRot;
      f.node.setWorldRotation(f.homeRot.x,f.homeRot.y,f.homeRot.z,f.homeRot.w);
      stage='bullet-sync';failField='sync';expected='syncSceneToPhysics-available';
      const ps=deps.physicsSystem();
      if(!ps||typeof ps.syncSceneToPhysics!=='function'){
        failReason='sync-unavailable';throw new Error('sync-unavailable');}
      ps.syncSceneToPhysics();
      stage='velocity-zero';failField='linearVelocity';expected={x:0,y:0,z:0};
      f.rb.setLinearVelocity(deps.makeVec(0,0,0));
      failField='angularVelocity';f.rb.setAngularVelocity(deps.makeVec(0,0,0));
      stage='wake-up';failField='wakeUp';expected='wakeUp-ok';
      f.rb.wakeUp?.();
      stage='bullet-read';failField='position';expected=f.home;
      const bt=readBulletTransform(f.rb,deps.bt);
      stage='linear-velocity-read';failField='linearVelocity';expected={x:0,y:0,z:0};
      const lv=deps.makeVec(0,0,0); f.rb.getLinearVelocity(lv);
      stage='angular-velocity-read';failField='angularVelocity';
      const av=deps.makeVec(0,0,0); f.rb.getAngularVelocity(av);
      stage='verify';failField='position';expected=f.home;
      const verdict=verifyFixtureReset(bt,f.home,f.homeRot,lv,av);
      const ok=verdict.ok===true;
      if(!ok)allOk=false;
      let nodeDiag='unavailable';
      try{const wp=f.node.worldPosition;const wr=f.node.worldRotation;
        nodeDiag=`(${wp.x.toFixed(2)},${wp.y.toFixed(2)},${wp.z.toFixed(2)})/(${wr.x.toFixed(3)},${wr.y.toFixed(3)},${wr.z.toFixed(3)},${wr.w.toFixed(3)})`;
      }catch(_e){nodeDiag='unavailable';}
      deps.log('RESET-FIXTURE',`name=${f.name} fixture=${f.name} posSrc=bullet rotSrc=bullet bulletPos=${bt?.position?`(${bt.position.x.toFixed(2)},${bt.position.y.toFixed(2)},${bt.position.z.toFixed(2)})`:'unavailable'} rotDot=${verdict.dot!==undefined?verdict.dot.toFixed(4):'n/a'} linVel=${Math.hypot(lv.x,lv.y,lv.z).toFixed(3)} angVel=${Math.hypot(av.x,av.y,av.z).toFixed(3)} ok=${ok}${ok?'':` stage=${bt?.error?'bullet-read':'verify'} failField=${verdict.field} reason=${verdict.reason} expected=${fmt(verdict.expected)} actual=${fmt(verdict.actual)}`} nodeDiag=${nodeDiag}`);
    }catch(_e){allOk=false;
      deps.log('RESET-FIXTURE-FAIL',`name=${f.name} fixture=${f.name} stage=${stage} failField=${failField} reason=${failReason} expected=${fmt(expected)} actual=unavailable ok=false`);}
  }
  return allOk;
}

export class BulletPhysicsPort {
  position={x:0,y:0,z:3}; velocity={x:0,y:0,z:0}; angularVelocity={x:0,y:0,z:0};
  writeLog:any[]=[]; order:string[]=[]; impulseCounts={jump:0,burst:0,topHit:0};
  violations=0;
  private root:Node; private rb:RigidBody; private log:(t:string,m:string)=>void;
  private deps:any;
  // deps is a test-only dependency-injection seam for the Cocos/Bullet
  // boundary ({bt,physicsSystem}); production passes nothing and resolves
  // globalThis.Bullet + PhysicsSystem.instance at call time.
  constructor(root:Node,rb:RigidBody,log:(t:string,m:string)=>void,deps?:any){
    this.root=root;this.rb=rb;this.log=log;this.deps=deps??null;
    this.syncPosition();
  }
  // Independent Bullet position read (Creator 3.8.6 source):
  // RigidBody.body -> IRigidBody (rigid-body.ts:369), impl is the Bullet
  // body pointer number (bullet-rigid-body.ts:123, i-rigid-body.ts:32).
  // bt is set on globalThis.Bullet by the WASM loader
  // (bullet/instantiated.ts initWASM); the ASM loader does NOT set it, so
  // absence must fail closed, never fall back to Node coordinates.
  // Read mirrors bullet-shared-body.ts:402-404 + bullet-utils.ts
  // bullet2CocosVec3 (HEAPF32 subarray at ptr/4).
  readBulletPosition():any{
    try{
      const bt=this.deps&&'bt' in this.deps?this.deps.bt:(globalThis as any).Bullet;
      const impl=(this.rb as any)?.body?.impl;
      if(!bt||typeof bt.CollisionObject_getWorldTransform!=='function'
        ||typeof bt.Transform_getOrigin!=='function'||!bt.HEAPF32
        ||typeof impl!=='number'||!Number.isFinite(impl)){
        this.readOk=false;this.log('PHYSICS-READ-FAIL','bullet-position-read-unavailable');return null;}
      const transform=bt.CollisionObject_getWorldTransform(impl);
      const origin=bt.Transform_getOrigin(transform);
      if(typeof origin!=='number'||!Number.isFinite(origin))throw new Error('origin');
      const raw=bt.HEAPF32.subarray(origin/4,origin/4+3);
      const pos={x:raw[0],y:raw[1],z:raw[2]};
      if(![pos.x,pos.y,pos.z].every(Number.isFinite))throw new Error('pos');
      return pos;
    }catch(e){this.readOk=false;this.log('PHYSICS-READ-FAIL','bullet-position-read-failed');return null;}
  }
  private physicsSystem():any{
    return this.deps&&'physicsSystem' in this.deps?this.deps.physicsSystem
      :(PhysicsSystem as any).instance;
  }
  readOk=true;
  // Position cache is refreshed ONLY from the independent Bullet read;
  // Node worldPosition is scene state and is never used as physics proof.
  // On read failure the last verified position is kept and readOk=false.
  syncPosition(){ const p=this.readBulletPosition();
    if(p)this.position={...p};
    const v=new Vec3();
    try{this.rb.getLinearVelocity(v);if(p)this.readOk=true;}
    catch(e){this.readOk=false;this.log('PHYSICS-READ-FAIL','velocity-read-failed');}
    this.velocity={x:v.x,y:v.y,z:v.z}; return this.position; }
  private guard(source:string,op:string){
    this.writeLog.push({op,source});
    if(source!=='Motion'){this.violations++;
      this.log('WRITE-VIOLATION',`op=${op} source=${source} expected=Motion`);}
  }
  snapshotState(){try{const p=this.readBulletPosition();if(!p)return null;
    const v=new Vec3();const a=new Vec3();
    this.rb.getLinearVelocity(v);(this.rb as any).getAngularVelocity(a);
    const s={position:{x:p.x,y:p.y,z:p.z},velocity:{x:v.x,y:v.y,z:v.z},angularVelocity:{x:a.x,y:a.y,z:a.z}};
    this.position={...s.position};this.velocity={...s.velocity};this.angularVelocity={...s.angularVelocity};
    return [...Object.values(s.position),...Object.values(s.velocity),...Object.values(s.angularVelocity)].every(Number.isFinite)?s:null;
    }catch(e){this.readOk=false;this.log('PHYSICS-READ-FAIL','snapshot-failed');return null;}}
  restoreState(s:any,source='unknown'){this.guard(source,'restoreState');
    if(source!=='Motion')return false;
    try{
      // 1. Save pre-restore Bullet state; unreadable -> fail before writing.
      const before=this.readBulletPosition(); if(!before)return false;
      // 2. Restore Node target position, 3. sync scene -> Bullet.
      this.root.setWorldPosition(s.position.x,s.position.y,s.position.z);
      const ps:any=this.physicsSystem();
      if(!ps||typeof ps.syncSceneToPhysics!=='function'){
        this.log('PHYSICS-READ-FAIL','bullet-sync-unavailable');return false;}
      ps.syncSceneToPhysics(); // no return value: proves nothing by itself
      // 4. Verify sync actually produced the target Bullet position
      //    (hasChangedFlags no-op / ineffective sync is detected here).
      const close=(u:any,w:any)=>!!u&&Math.abs(u.x-w.x)<1e-4&&Math.abs(u.y-w.y)<1e-4&&Math.abs(u.z-w.z)<1e-4;
      const synced=this.readBulletPosition();
      if(!close(synced,s.position)){
        this.log('PHYSICS-READ-FAIL',`bullet-sync-ineffective before=(${before.x},${before.y},${before.z})`);return false;}
      // 5. Write velocities, 6-7. independently read back and compare all.
      this.rb.setLinearVelocity(new Vec3(s.velocity.x,s.velocity.y,s.velocity.z));
      this.rb.setAngularVelocity(new Vec3(s.angularVelocity.x,s.angularVelocity.y,s.angularVelocity.z));
      try{(this.rb as any).wakeUp?.();}catch(e){}
      const now=this.snapshotState(); if(!now)return false;
      return close(now.position,s.position)&&close(now.velocity,s.velocity)
        &&close(now.angularVelocity,s.angularVelocity);
    }catch(e){this.readOk=false;this.log('PHYSICS-READ-FAIL','restore-failed');return false;}}
  readVelocity(){try{const cur=new Vec3();this.rb.getLinearVelocity(cur);this.velocity={x:cur.x,y:cur.y,z:cur.z};return {...this.velocity};}catch(e){this.readOk=false;this.log('PHYSICS-READ-FAIL','velocity-read-failed');return null;}}
  applyCommand(cmd:any,_dtMs:number,source='unknown'){
    this.guard(source,'applyCommand');
    this.order=['sync','applyVelocity','engineBulletStep','contactCallbacks'];
    const cur=new Vec3();
    try{this.rb.getLinearVelocity(cur);}
    catch(e){this.readOk=false;this.log('PHYSICS-READ-FAIL','velocity-read-failed-apply');
      return [{type:'physics-read-failed'}];} // fail-closed: no dependent command executes
    let vx=cmd.vx, vz=cmd.vz, vy=cur.y;
    if(cmd.hold){ vx=0; vz=0; /* vy kept: gravity stays natural in safeStop/reset */ }
    if(cmd.impulse?.kind==='jump'){ vy=cmd.impulse.vy; this.impulseCounts.jump++;
      this.log('IMPULSE',`kind=jump vy=${vy} count=${this.impulseCounts.jump} source=${source}`); }
    if(cmd.impulse?.kind==='topHit'){ vx=cmd.impulse.vx; vz=cmd.impulse.vz;
      this.impulseCounts.topHit++;
      this.log('IMPULSE',`kind=topHit vx=${vx.toFixed(2)} vz=${vz.toFixed(2)} count=${this.impulseCounts.topHit} source=${source}`); }
    if(cmd.impulse?.kind==='burst'){ vx=cmd.impulse.vx; vz=cmd.impulse.vz;
      this.impulseCounts.burst++;
      this.log('IMPULSE',`kind=burst vx=${vx.toFixed(2)} vz=${vz.toFixed(2)} count=${this.impulseCounts.burst} source=${source}`); }
    try{(this.rb as any).wakeUp?.();}catch(e){}
    this.rb.setLinearVelocity(new Vec3(vx,vy,vz));
    this.syncPosition();
    return []; // land/contact events arrive via real Bullet callbacks
  }
  stop(source='unknown'){ this.guard(source,'stop');
    this.rb.setLinearVelocity(new Vec3(0,0,0));
    this.rb.setAngularVelocity(new Vec3(0,0,0)); this.syncPosition(); }
  hardReset(pos:any,source='unknown'){
    this.guard(source,'hardReset');
    const beforePos=this.readBulletPosition();
    const before=beforePos?{...beforePos}:{...this.position};
    // Read live velocity at reset entry; the cached value was already
    // zeroed by executeStop in the reset sequence and read as a fake
    // velBefore=(0,0,0) in the v2 log.
    const velBefore=this.readVelocity()??{...this.velocity};
    let syncOk=false; let after:any=null;
    try{
      this.rb.setLinearVelocity(new Vec3(0,0,0));
      this.rb.setAngularVelocity(new Vec3(0,0,0));
      this.root.setWorldPosition(pos.x,pos.y,pos.z);
      const ps:any=this.physicsSystem();
      if(!ps||typeof ps.syncSceneToPhysics!=='function'){
        this.log('RESET-SYNC-FAIL','bullet-sync-unavailable');
      }else{
        ps.syncSceneToPhysics(); // call alone is not success; verified below
        this.rb.setLinearVelocity(new Vec3(0,0,0));
        this.rb.setAngularVelocity(new Vec3(0,0,0));
        try{(this.rb as any).wakeUp?.();}catch(e){}
        const snap=this.snapshotState();
        if(snap){
          after={...snap.position};
          const posOk=Math.abs(snap.position.x-pos.x)<0.05
            &&Math.abs(snap.position.y-pos.y)<0.05&&Math.abs(snap.position.z-pos.z)<0.05;
          const velOk=Math.hypot(snap.velocity.x,snap.velocity.y,snap.velocity.z)<0.05
            &&Math.hypot(snap.angularVelocity.x,snap.angularVelocity.y,snap.angularVelocity.z)<0.05;
          syncOk=posOk&&velOk;
          if(!syncOk)this.log('RESET-VERIFY-FAIL',`posOk=${posOk} velOk=${velOk}`);
        }else this.log('RESET-VERIFY-FAIL','bullet-state-unreadable');
      }
    }catch(e){syncOk=false;this.log('RESET-SYNC-FAIL','sync-or-write-exception');}
    if(!after)after={...this.position};
    else this.position={...after};
    this.log('HARD-RESET',`source=${source} before=(${before.x.toFixed(2)},${before.y.toFixed(2)},${before.z.toFixed(2)}) velAtReset=(${velBefore.x.toFixed(2)},${velBefore.y.toFixed(2)},${velBefore.z.toFixed(2)}) target=(${pos.x},${pos.y},${pos.z}) after=(${after.x.toFixed(2)},${after.y.toFixed(2)},${after.z.toFixed(2)}) syncOk=${syncOk}`);
    let velocity:any=null;
    try{const snap=this.snapshotState();if(snap)velocity={...snap.velocity};}catch(_e){velocity=null;}
    return {before,after,syncOk,velocity};
  }
}
// bulletPos MUST come from the independent Bullet read; null never passes.
export function verifyPhysicsState(target:any,bulletPos:any,velocity:any,readOk:boolean):boolean{
  if(!readOk||!bulletPos||!velocity)return false;
  const posOk=Math.abs(bulletPos.x-target.x)<0.05&&Math.abs(bulletPos.y-target.y)<0.05&&Math.abs(bulletPos.z-target.z)<0.05;
  const velOk=Math.hypot(velocity.x,velocity.y,velocity.z)<0.05;
  return posOk&&velOk;
}

// RESTART-001 read-only stability verification after real Bullet substeps:
// same Bullet-only thresholds as the static reset check, no writes. Used
// for hero + fixtures alike; Node coordinates never pass.
export function verifyFixturesProduction(fixtures:any,deps:any):boolean{
  let allOk=true;
  const fmt=(v:any)=>v===undefined||v===null?'unavailable':JSON.stringify(v);
  for(const f of fixtures){
    let failField='position';let expected:any=f.home;let failReason='exception';
    try{
      const bt=readBulletTransform(f.rb,deps.bt);
      failField='linearVelocity';expected={x:0,y:0,z:0};
      const lv=deps.makeVec(0,0,0); f.rb.getLinearVelocity(lv);
      failField='angularVelocity';
      const av=deps.makeVec(0,0,0); f.rb.getAngularVelocity(av);
      failField='position';expected=f.home;
      const verdict=verifyFixtureReset(bt,f.home,f.homeRot,lv,av);
      const ok=verdict.ok===true;
      if(!ok)allOk=false;
      deps.log('RESET-STABILITY',`name=${f.name} posSrc=bullet rotSrc=bullet bulletPos=${bt?.position?`(${bt.position.x.toFixed(2)},${bt.position.y.toFixed(2)},${bt.position.z.toFixed(2)})`:'unavailable'} rotDot=${verdict.dot!==undefined?verdict.dot.toFixed(4):'n/a'} linVel=${Math.hypot(lv.x,lv.y,lv.z).toFixed(3)} angVel=${Math.hypot(av.x,av.y,av.z).toFixed(3)} ok=${ok}${ok?'':` failField=${verdict.field} reason=${verdict.reason} expected=${fmt(verdict.expected)} actual=${fmt(verdict.actual)}`}`);
    }catch(_e){allOk=false;
      deps.log('RESET-STABILITY-FAIL',`name=${f.name} failField=${failField} reason=${failReason} expected=${fmt(expected)} actual=unavailable ok=false`);}
  }
  return allOk;
}

// RESTART-001 real Bullet substep counter.
// Source basis (Creator 3.8.6 + Bullet): PhysicsSystem.postUpdate calls
// BulletWorld.step(fixedTimeStep) per accumulated substep; BulletWorld
// forwards DynamicsWorld_stepSimulation(world, fixedTimeStep, 0,
// fixedTimeStep) and returns early (no underlying call) when bodies and
// ghosts are both empty. Bullet btDiscreteDynamicsWorld::stepSimulation
// with maxSubSteps=0 runs variable timestep: fuzzy-zero timeStep completes
// 0 internalSingleStepSimulation calls, otherwise exactly 1, and returns
// that count. With maxSubSteps>0 it returns the UNCLAMPED
// numSimulationSubSteps while executing min(num,maxSubSteps); only the
// clamped actual count is credited after sanity-checking the return.
// Anything outside these proven regimes is untrusted evidence and the
// ResetGate fails closed. AFTER_PHYSICS/update/stepCount/logs/contact
// callbacks are never used as counting evidence.
export class BulletSubstepCounter{
  available=false; count=0; untrustedSeq=0; lastReject='';
  private bt:any; private expectedWorld:any; private installed=false;
  constructor(bt:any,expectedWorld:any){this.bt=bt;this.expectedWorld=expectedWorld;}
  install():boolean{
    try{
      const bt=this.bt;
      if(!bt||typeof bt.DynamicsWorld_stepSimulation!=='function')return false;
      const cur=bt.DynamicsWorld_stepSimulation;
      if(cur.__yljSubstepCounter===true){
        if(!cur.__yljCounters.includes(this))cur.__yljCounters.push(this);
        this.available=true;this.installed=true;return true;}
      const orig=cur;
      const counters:any[]=[this];
      const wrapped=function(world:any,timeStep:any,maxSubSteps:any,fixed:any){
        let result:any;
        try{result=orig.call(bt,world,timeStep,maxSubSteps,fixed);}
        catch(_e){for(const c of counters)c.untrustedSeq++;throw _e;}
        for(const c of counters)c.classify(world,timeStep,maxSubSteps,fixed,result);
        return result;
      };
      (wrapped as any).__yljSubstepCounter=true;
      (wrapped as any).__yljCounters=counters;
      (wrapped as any).__yljOrig=orig;
      bt.DynamicsWorld_stepSimulation=wrapped;
      if(bt.DynamicsWorld_stepSimulation!==wrapped)return false;
      this.available=true;this.installed=true;return true;
    }catch(_e){this.available=false;return false;}
  }
  classify(world:any,timeStep:any,maxSubSteps:any,fixed:any,result:any){
    const finite=(n:any)=>typeof n==='number'&&Number.isFinite(n);
    if(world!==this.expectedWorld||!finite(timeStep)||!finite(fixed)
      ||Math.abs(fixed-1/60)>1e-9||timeStep<0||timeStep>1
      ||!Number.isInteger(maxSubSteps)||maxSubSteps<0||maxSubSteps>100
      ||!(result===undefined||(Number.isInteger(result)&&result>=0&&result<=10000))){
      this.lastReject=`worldMatch=${world===this.expectedWorld} timeStep=${timeStep} maxSubSteps=${maxSubSteps} fixed=${fixed} result=${result} resultType=${typeof result}`;
      this.untrustedSeq++;return;}
    if(maxSubSteps===0){
      // Variable timestep: fuzzy-zero completes 0 substeps, else exactly
      // 1; the return value must equal that completed count.
      const expected=Math.abs(timeStep)<=1.1920929e-7?0:1;
      // Cocos Bullet binding may return void; in maxSubSteps=0 regime the
      // executed count is determined by timeStep alone (fuzzy-zero=>0 else 1).
      if(result===undefined){this.count+=expected;return;}
      if(result!==expected){this.lastReject=`varStep timeStep=${timeStep} result=${result} expected=${expected}`;this.untrustedSeq++;return;}
      this.count+=expected;return;
    }
    // Fixed timestep with clamping: Bullet returns the UNCLAMPED
    // numSimulationSubSteps but executes min(num,maxSubSteps) actual
    // internalSingleStepSimulation calls. The unclamped return is
    // sanity-checked against timeStep/fixed (localTime remainder < fixed
    // allows at most one extra), then only the clamped actual count is
    // credited -- the unclamped value itself is never counted.
    if(result===undefined){
      if(Math.abs(timeStep-fixed)<=1e-6){this.count+=1;return;}
      this.lastReject=`voidReturn timeStep=${timeStep} fixed=${fixed} maxSubSteps=${maxSubSteps}`;
      this.untrustedSeq++;return;}
    const q=Math.floor(timeStep/fixed+1e-6);
    if(result<q||result>q+1){this.lastReject=`fixedStep timeStep=${timeStep} fixed=${fixed} maxSubSteps=${maxSubSteps} result=${result} q=${q}`;this.untrustedSeq++;return;}
    this.count+=Math.min(result,maxSubSteps);
  }
  snapshot(){return {count:this.count,untrustedSeq:this.untrustedSeq};}
  uninstall(){
    try{const bt=this.bt;const cur=bt?.DynamicsWorld_stepSimulation;
      if(cur?.__yljSubstepCounter===true){
        const arr=cur.__yljCounters;const i=arr.indexOf(this);
        if(i>=0)arr.splice(i,1);
        if(arr.length===0&&cur.__yljOrig)bt.DynamicsWorld_stepSimulation=cur.__yljOrig;
      }
    }catch(_e){}
    this.available=false;this.installed=false;
  }
}

