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
  try{
    const bt=btOverride!==undefined?btOverride:(globalThis as any).Bullet;
    const impl=rb?.body?.impl;
    if(!bt||typeof bt.CollisionObject_getWorldTransform!=='function'
      ||typeof bt.Transform_getOrigin!=='function'||!bt.HEAPF32
      ||typeof impl!=='number'||!Number.isFinite(impl))return null;
    const transform=bt.CollisionObject_getWorldTransform(impl);
    const origin=bt.Transform_getOrigin(transform);
    if(typeof origin!=='number'||!Number.isFinite(origin))return null;
    const p=bt.HEAPF32.subarray(origin/4,origin/4+3);
    const position={x:p[0],y:p[1],z:p[2]};
    if(!Object.values(position).every(Number.isFinite))return null;
    // R2 (E3 evidence 2026-12-28): Creator preview Bullet binding has no
    // Transform_getRotation, so rotation is null here and the caller
    // verifies node worldRotation instead; position stays Bullet-proof.
    let rotation:any=null;
    if(typeof bt.Transform_getRotation==='function'){
      const rp=bt.Transform_getRotation(transform);
      if(typeof rp==='number'&&Number.isFinite(rp)){
        const q=bt.HEAPF32.subarray(rp/4,rp/4+4);
        const cand={x:q[0],y:q[1],z:q[2],w:q[3]};
        if(Object.values(cand).every(Number.isFinite))rotation=cand;
      }
    }
    return {position,rotation};
  }catch(e){return null;}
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
    return {before,after,syncOk};
  }
}
// bulletPos MUST come from the independent Bullet read; null never passes.
export function verifyPhysicsState(target:any,bulletPos:any,velocity:any,readOk:boolean):boolean{
  if(!readOk||!bulletPos||!velocity)return false;
  const posOk=Math.abs(bulletPos.x-target.x)<0.05&&Math.abs(bulletPos.y-target.y)<0.05&&Math.abs(bulletPos.z-target.z)<0.05;
  const velOk=Math.hypot(velocity.x,velocity.y,velocity.z)<0.05;
  return posOk&&velOk;
}
