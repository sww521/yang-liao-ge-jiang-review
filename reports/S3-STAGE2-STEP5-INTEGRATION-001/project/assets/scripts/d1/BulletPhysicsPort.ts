// BulletPhysicsPort: the ONLY writer of the sheep physics root in E3.
// MotionCore (E2, sole physics writer) emits commands; this port converts
// them to real Creator RigidBody operations. Engine autoSimulation steps
// Bullet at fixedTimeStep=1/60 (manual ps.step() proved a no-op in R4);
// order per frame: sync(command) -> applyVelocity -> engine Bullet step ->
// contact callbacks (emitEvents equivalent, read after real simulation).
import { Node, RigidBody, Vec3, PhysicsSystem } from 'cc';
export class BulletPhysicsPort {
  position={x:0,y:0,z:3}; velocity={x:0,y:0,z:0}; angularVelocity={x:0,y:0,z:0};
  writeLog:any[]=[]; order:string[]=[]; impulseCounts={jump:0,burst:0,topHit:0};
  violations=0;
  private root:Node; private rb:RigidBody; private log:(t:string,m:string)=>void;
  constructor(root:Node,rb:RigidBody,log:(t:string,m:string)=>void){this.root=root;this.rb=rb;this.log=log;
    this.syncPosition();
  }
  readOk=true;
  // Node worldPosition is scene state, NOT Bullet body proof. Velocity comes
  // from RigidBody.getLinearVelocity (Bullet-backed); read failure = not ok,
  // never silently zero-filled (FIX-004).
  syncPosition(){ const p=this.root.worldPosition;
    this.position={x:p.x,y:p.y,z:p.z};
    const v=new Vec3();
    try{this.rb.getLinearVelocity(v);this.readOk=true;}
    catch(e){this.readOk=false;this.log('PHYSICS-READ-FAIL','velocity-read-failed');}
    this.velocity={x:v.x,y:v.y,z:v.z}; return this.position; }
  private guard(source:string,op:string){
    this.writeLog.push({op,source});
    if(source!=='Motion'){this.violations++;
      this.log('WRITE-VIOLATION',`op=${op} source=${source} expected=Motion`);}
  }
  snapshotState(){try{const p=this.root.worldPosition;const v=new Vec3();const a=new Vec3();
    this.rb.getLinearVelocity(v);(this.rb as any).getAngularVelocity(a);
    const s={position:{x:p.x,y:p.y,z:p.z},velocity:{x:v.x,y:v.y,z:v.z},angularVelocity:{x:a.x,y:a.y,z:a.z}};
    this.position={...s.position};this.velocity={...s.velocity};this.angularVelocity={...s.angularVelocity};
    return [...Object.values(s.position),...Object.values(s.velocity),...Object.values(s.angularVelocity)].every(Number.isFinite)?s:null;
    }catch(e){this.readOk=false;this.log('PHYSICS-READ-FAIL','snapshot-failed');return null;}}
  restoreState(s:any,source='unknown'){this.guard(source,'restoreState');
    if(source!=='Motion')return false;
    try{this.root.setWorldPosition(s.position.x,s.position.y,s.position.z);
      // 场景->Bullet同步:无同步API或同步抛错即失败关闭,不得用Node读回冒充Bullet恢复。
      const ps:any=(PhysicsSystem as any).instance;
      if(!ps||typeof ps.syncSceneToPhysics!=='function'){
        this.log('PHYSICS-READ-FAIL','bullet-sync-unavailable');return false;}
      ps.syncSceneToPhysics();
      this.rb.setLinearVelocity(new Vec3(s.velocity.x,s.velocity.y,s.velocity.z));
      this.rb.setAngularVelocity(new Vec3(s.angularVelocity.x,s.angularVelocity.y,s.angularVelocity.z));
      try{(this.rb as any).wakeUp?.();}catch(e){}
      // 独立核验:速度/角速度读自Bullet刚体;位置经同步后读回并与目标比对。
      const now=this.snapshotState(); if(!now)return false;
      const close=(u:any,w:any)=>Math.abs(u.x-w.x)<1e-4&&Math.abs(u.y-w.y)<1e-4&&Math.abs(u.z-w.z)<1e-4;
      return close(now.position,s.position)&&close(now.velocity,s.velocity)&&close(now.angularVelocity,s.angularVelocity);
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
    const before={...this.syncPosition()};
    const velBefore={...this.velocity};
    this.rb.setLinearVelocity(new Vec3(0,0,0));
    this.rb.setAngularVelocity(new Vec3(0,0,0));
    this.root.setWorldPosition(pos.x,pos.y,pos.z);
    let syncOk=false;
    const ps:any=PhysicsSystem.instance;
    if(typeof ps?.syncSceneToPhysics==='function'){
      try{ps.syncSceneToPhysics();syncOk=true;}
      catch(e){this.log('RESET-SYNC-FAIL','sync-exception');}
    }
    this.rb.setLinearVelocity(new Vec3(0,0,0));
    this.rb.setAngularVelocity(new Vec3(0,0,0));
    try{(this.rb as any).wakeUp?.();}catch(e){}
    const after={...this.syncPosition()};
    const posOk=Math.abs(after.x-pos.x)<0.05&&Math.abs(after.y-pos.y)<0.05&&Math.abs(after.z-pos.z)<0.05;
    const velOk=Math.hypot(this.velocity.x,this.velocity.y,this.velocity.z)<0.05;
    if(syncOk&&(!this.readOk||!posOk||!velOk)){syncOk=false;this.log('RESET-VERIFY-FAIL',`readOk=${this.readOk} posOk=${posOk} velOk=${velOk}`);}
    this.log('HARD-RESET',`source=${source} before=(${before.x.toFixed(2)},${before.y.toFixed(2)},${before.z.toFixed(2)}) velBefore=(${velBefore.x.toFixed(2)},${velBefore.y.toFixed(2)},${velBefore.z.toFixed(2)}) target=(${pos.x},${pos.y},${pos.z}) after=(${after.x.toFixed(2)},${after.y.toFixed(2)},${after.z.toFixed(2)}) syncOk=${syncOk}`);
    return {before,after,syncOk};
  }
}
export function verifyPhysicsState(target:any,nodePos:any,velocity:any,readOk:boolean):boolean{
  if(!readOk)return false;
  const posOk=Math.abs(nodePos.x-target.x)<0.05&&Math.abs(nodePos.y-target.y)<0.05&&Math.abs(nodePos.z-target.z)<0.05;
  const velOk=Math.hypot(velocity.x,velocity.y,velocity.z)<0.05;
  return posOk&&velOk;
}
