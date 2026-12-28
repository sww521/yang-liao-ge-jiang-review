
// Facade wiring Input -> ActionManager -> Motion -> PhysicsPort.
// E3 copy: physics port injectable (BulletPhysicsPort); logic otherwise E2-identical.
import { STANDARD_LAYOUT, LayoutEditor, serializeLayout, parseLayout } from './LayoutCore';
import type { Layout } from './LayoutCore';
import { InputCore } from './InputCore';
import { ActionManager } from './ActionManager';
import type { ActionParams } from './ActionManager';
import { MotionCore } from './MotionCore';
import { PhysicsPort } from './PhysicsPort';
import { visualSignal } from './VisualSignal';
const clone=(o:any)=>JSON.parse(JSON.stringify(o));
// FIX-04: validate the WHOLE checkpoint snapshot before any restore commit.
// Production bounds; invalid -> safeStop, no partial restore.
const isPlain=(o:any)=>!!o&&typeof o==='object'&&!Array.isArray(o);
const isFin=(v:any)=>typeof v==='number'&&Number.isFinite(v);
const isStrMap=(o:any)=>isPlain(o)&&Object.values(o).every(v=>typeof v==='string'&&v.length>0);
export function validateCheckpointSnapshot(c:any):string|null{
  if(!isPlain(c))return 'snapshot-not-object';
  if(c.version!==2)return 'snapshot-version';
  if(!isFin(c.qi)||c.qi<0||c.qi>100)return 'snapshot-qi';
  if(!Number.isInteger(c.q12)||c.q12<0||c.q12>1e6)return 'snapshot-q12';
  if(!isFin(c.burstResource)||c.burstResource<0||c.burstResource>100)return 'snapshot-burstResource';
  for(const k of ['burstCooldownUntil','topHitCooldownUntil','lastBurstAt','lastTopHitAt'])
    if(!isFin(c[k])||c[k]<-1e9||c[k]>1e15)return 'snapshot-'+k;
  if(!Array.isArray(c.activeContacts)||!c.activeContacts.every((v:any)=>typeof v==='string'&&v.length>0))return 'snapshot-activeContacts';
  if(c.lastTopHit!==null&&!(isPlain(c.lastTopHit)&&typeof c.lastTopHit.contactId==='string'&&c.lastTopHit.contactId.length>0&&isFin(c.lastTopHit.at)&&c.lastTopHit.source==='move'))return 'snapshot-lastTopHit';
  if(!Array.isArray(c.roads)||!c.roads.every((v:any)=>typeof v==='string'&&v.length>0))return 'snapshot-roads';
  if(!isStrMap(c.crates))return 'snapshot-crates';
  if(!isStrMap(c.mechanisms))return 'snapshot-mechanisms';
  if(!['pending','done','lost'].includes(c.rescue))return 'snapshot-rescue';
  if(!Number.isInteger(c.progress)||c.progress<1||c.progress>100)return 'snapshot-progress';
  const p=c.position;
  if(!isPlain(p)||!isFin(p.x)||!isFin(p.y)||!isFin(p.z)||Math.abs(p.x)>50||p.y<-10||p.y>50||Math.abs(p.z)>50)return 'snapshot-position';
  // FIX-003-B cross-field consistency, per ledgerSnapshot() generation code
  // (ActionManager.ts): burstResource is literally qi; both *CooldownUntil are
  // last*At+650 (PARAMS.cooldownMs, frozen); lastTopHit.at is the same now
  // written to lastTopHitAt, and null only with the -1e9 sentinel.
  if(c.burstResource!==c.qi)return 'snapshot-cross-burstResource-qi';
  if(c.burstCooldownUntil!==c.lastBurstAt)return 'snapshot-cross-burstCooldown'; // OPEN-14:爆发无650ms冷却
  if(c.topHitCooldownUntil!==c.lastTopHitAt+650)return 'snapshot-cross-topHitCooldown';
  if(c.lastTopHit===null){ if(c.lastTopHitAt!==-1e9)return 'snapshot-cross-lastTopHit-null'; }
  else if(c.lastTopHit.at!==c.lastTopHitAt||c.lastTopHit.contactId.trim().length===0||c.lastTopHit.at<0)
    return 'snapshot-cross-lastTopHit-at';
  const uniq=(a:any[])=>new Set(a).size===a.length&&a.every(v=>typeof v==='string'&&v.trim().length>0);
  if(!uniq(c.activeContacts))return 'snapshot-cross-activeContacts';
  if(!uniq(c.roads))return 'snapshot-cross-roads';
  return null;
}
export class MotionSystem{
  layoutEditor:LayoutEditor; input:InputCore; am:ActionManager;
  motion=new MotionCore(); physics=new PhysicsPort();
  stepCount=0; physicsFault=false; onPhysicsFault:(()=>void)|null=null; lastResetSequence:string[]=[]; checkpoint:any=null;
  // R1: world.phase is the authoritative stage state ('OUTBOUND' initial;
  // full restart restores it, local recover preserves it). progress is a
  // numeric counter and never proves the stage.
  world:any={roads:new Set<string>(),crates:{c1:'initial'},mechanisms:{gate:'closed'},
    rescue:'pending',carrying:false,progress:1,phase:'OUTBOUND',history:{runs:0},safePoint:{x:0,y:0.66,z:3},start:{x:0,y:0.66,z:3}};
  constructor(opts:{viewport:{w:number;h:number};layout?:Layout;layoutText?:string;physics?:any;actionParams:ActionParams}){
    this.am=new ActionManager(opts.actionParams);
    if(opts.physics)this.physics=opts.physics; // E3 adaptation: injected BulletPhysicsPort
    const layout=opts.layoutText!==undefined
      ? parseLayout(opts.layoutText,opts.viewport).layout
      : (opts.layout??STANDARD_LAYOUT);
    this.layoutEditor=new LayoutEditor(layout,opts.viewport);
    this.input=new InputCore(layout,opts.viewport);
  }
  private syncLayout(){ this.input.setLayout(this.layoutEditor.current); }
  saveLayout(){ const saved=this.layoutEditor.save(); this.syncLayout(); return saved; }
  cancelLayoutEdit(){ this.layoutEditor.cancel(); this.syncLayout(); }
  restoreStandardLayout(){ this.layoutEditor.restoreStandard(); this.syncLayout(); }
  serializeLayout(){ return serializeLayout(this.layoutEditor.current); }
  loadLayout(text:string){ const r=parseLayout(text,this.input.viewport);
    this.layoutEditor.current=clone(r.layout); this.layoutEditor.cancel(); this.syncLayout(); return r; }
  // 普通顶撞事务:650ms门控先行;拒绝时冲量/收益/木箱副作用全零;
  // 通过时Motion执行冲量、账本收益已结算、木箱状态同步结算。
  // R1: explicit target->crate-state registration. Only registered
  // crateIds can settle; registration is idempotent and never resets
  // an already-settled crate.
  registerCrateTarget(crateId:string):boolean{
    if(typeof crateId!=='string'||crateId.trim().length===0)return false;
    if(!(crateId in this.world.crates))this.world.crates[crateId]='initial';
    return true;
  }
  topHitContact(contactId:string,now:number,ctx:any){
    // 事务闭环:门控预提交后执行物理;物理失败全量回滚(收益/计数/冷却/接触)+安全停止,绝不假成功。
    if(this.physicsFault)return {ok:false,reason:'physics-fault-latched',impulseExecuted:false,crateSettled:false,gain:0};
    // R1 crate settlement is part of the same transaction: settleable
    // classes must carry a registered crateId, fixed/unclassified must
    // carry none. Validation precedes any ledger write.
    const cls=ctx?.targetClass;
    if(cls==='light'||cls==='medium'){
      if(typeof ctx.crateId!=='string'||!(ctx.crateId in this.world.crates))
        return {ok:false,reason:'crate-not-registered',impulseExecuted:false,crateSettled:false,gain:0};
    }else if(ctx&&ctx.crateId!==undefined){
      return {ok:false,reason:'crate-settlement-not-allowed',impulseExecuted:false,crateSettled:false,gain:0};
    }
    const snap=this.am.txSnapshot();
    const r:any=this.am.topHit(contactId,now,ctx);
    if(!r.ok)return {...r,impulseExecuted:false,crateSettled:false};
    let imp:any;
    try{imp=this.motion.executeTopHitImpulse(this.physics,
      {x:this.am.move.x,y:this.am.move.y},this.am.params.moveSpeed);}
    catch(e){imp={ok:false,reason:'physics-write-failed'};}
    if(!imp||imp.ok!==true){
      this.am.txRestore(snap); this.am.enterSafeStop(); this.physicsFault=true;
      return {ok:false,reason:(imp&&imp.reason)||'physics-failed',rollbackOk:imp?.rollbackOk===true,physicsFault:true,impulseExecuted:false,crateSettled:false,gain:0};
    }
    let crateSettled=false;
    if(cls==='light'||cls==='medium'){
      this.world.crates[ctx.crateId]='settled'; crateSettled=true;
    }
    return {...r,impulseExecuted:true,crateSettled,
      crateId:crateSettled?ctx.crateId:undefined,
      crateState:crateSettled?this.world.crates[ctx.crateId]:undefined,
      velocity:imp.velocity};
  }
  touchStart(id:number,x:number,y:number,now:number){
    if(this.layoutEditor.editing)return{ok:false,ignored:'editing'};
    const r:any=this.input.touchStart(id,x,y); if(!r.ok)return r;
    if(r.control==='jump')return{...r,action:this.am.requestJump(this.stepCount,now)};
    if(r.control==='burst')return{...r,action:this.am.requestBurst(this.stepCount,now)};
    if(r.control==='brace')return{...r,action:this.am.setBrace(true,now)};
    return r;
  }
  touchMove(id:number,x:number,y:number){const r:any=this.input.touchMove(id,x,y);
    if(r.ok&&r.control==='joystick')if(this.input.ownerOf('joystick')!==null)this.am.setMoveVector(this.input.vector.x,this.input.vector.y);return r;}
  touchEnd(id:number,_now:number){const r:any=this.input.touchEnd(id);
    if(r.ok&&r.control==='brace')this.am.setBrace(false,_now);
    if(r.ok&&r.control==='joystick')this.am.setMoveVector(0,0);return r;}
  touchCancel(id:number,_now:number){const r:any=this.input.touchCancel(id);
    if(r.ok&&r.control==='brace')this.am.setBrace(false,_now);
    if(r.ok&&r.control==='joystick')this.am.setMoveVector(0,0);return r;}
  // STEP2-INPUT-001 (only permitted MotionSystem change): lifecycle safe stop.
  // Order per V1.1 §6.1; qi/cooldown ledger untouched.
  onFocusLost(_reason:string){
    this.am.beginReset();
    this.input.clearAll();
    this.am.clearTransient();
    this.motion.executeStop(this.physics);
    this.am.endReset(false); // safeStop; adapter onShow -> endReset(true)
  }
  step(dtMs:number,now:number){
    this.stepCount++; this.am.tick(now,dtMs);
    if(this.input.ownerOf('joystick')!==null)this.am.setMoveVector(this.input.vector.x,this.input.vector.y);
    const events=this.motion.executeStep(this.physics,this.am,dtMs);
    for(const e of events){
      if(e.type==='land')this.am.onLand();
      if(e.type==='physics-read-failed'){
        // fail-closed propagation: impulse already consumed must not leave
        // action state running; enter safeStop, clear input, no queue/retry.
        this.physicsFault=true;
        this.input.clearAll();
        this.am.clearTransient();
        this.am.endReset(false);
        if(this.onPhysicsFault)this.onPhysicsFault();
      }
    }
    return events;
  }
  visualSignal(){return visualSignal(this.am);}
  saveCheckpoint(){
    this.checkpoint=clone({version:2,...this.am.ledgerSnapshot(),roads:[...this.world.roads],
      crates:this.world.crates,mechanisms:this.world.mechanisms,rescue:this.world.rescue,
      progress:this.world.progress,position:this.physics.position});
    return clone(this.checkpoint);
  }
  reset(type:'local'|'checkpoint'|'full',opts:any={}){
    const seq:string[]=[]; this.lastResetSequence=seq;
    // FIX-003-B: checkpoint snapshot fully validated (incl. cross-field) and
    // restore result built in a temp object BEFORE any ledger/world/position
    // write; invalid -> safeStop with input/action cleared, zero partial write.
    let prepared:any=null;
    if(type==='checkpoint'){
      // OPEN-14:检查点快照具体字段仍OPEN,无已批准字段定义。
      // 保持明确未开放:不伪装成功,不用整关重开替代,不扩大快照范围。
      seq.push('checkpoint-open-blocked');
      this.input.clearAll();this.am.brace=false;this.am.move={x:0,y:0};this.am.pendingImpulse=null;
      this.am.endReset(false);
      return{ok:false,reason:'checkpoint-snapshot-fields-open-unadjudicated',sequence:seq};
    }
    if(false){
      if(opts.corruptSnapshot||!this.checkpoint){seq.push('validateSnapshot');this.input.clearAll();this.am.brace=false;this.am.move={x:0,y:0};this.am.pendingImpulse=null;this.am.endReset(false);return{ok:false,reason:'checkpoint-snapshot-missing-or-corrupt',sequence:seq};}
      // FIX-004: clone/validate/temp-build inside one exception boundary.
      // Circular refs, BigInt, throwing getter/toJSON/Proxy must safeStop
      // with a clear failure result, never throw through or partial-write.
      try{
        const c=clone(this.checkpoint);
        const invalid=validateCheckpointSnapshot(c);
        seq.push('validateSnapshot');
        if(invalid){this.input.clearAll();this.am.brace=false;this.am.move={x:0,y:0};this.am.pendingImpulse=null;this.am.endReset(false);return{ok:false,reason:'checkpoint-snapshot-invalid:'+invalid,sequence:seq};}
        prepared={ledger:c,roads:new Set(c.roads),crates:clone(c.crates),mechanisms:clone(c.mechanisms),
          rescue:c.rescue,progress:c.progress,position:clone(c.position)};
      }catch(e:any){
        seq.push('validateSnapshot');
        this.input.clearAll();this.am.brace=false;this.am.move={x:0,y:0};this.am.pendingImpulse=null;
        // FIX-005: fixed reason only; never read e.message / String(e) here,
        // an evil exception object could rethrow from getter/toPrimitive.
        this.am.endReset(false);
        return{ok:false,reason:'checkpoint-snapshot-exception',sequence:seq};
      }
    }
    seq.push('lockInput'); this.am.beginReset();
    seq.push('clearTouches'); this.input.clearAll();
    seq.push('clearBuffer'); this.am.clearTransient();
    seq.push('clearVelocityContacts'); this.motion.executeStop(this.physics);
    seq.push('readType');
    const backup={ledger:this.am.ledgerSnapshot(),qi:this.am.qi,world:clone({...this.world,roads:[...this.world.roads]}),physicsPos:clone(this.physics.position)};
    try{
      seq.push('restore');
      let targetPosition:any=null;
      if(type==='local'){
        targetPosition=clone(this.world.safePoint);
        for(const k of Object.keys(this.world.crates))
          if(this.world.crates[k]==='softlock')this.world.crates[k]='safe';
      }else if(type==='checkpoint'){
        this.am.restoreLedger(prepared.ledger);this.world.roads=prepared.roads;
        this.world.crates=prepared.crates;this.world.mechanisms=prepared.mechanisms;
        this.world.rescue=prepared.rescue;this.world.progress=prepared.progress;
        targetPosition=prepared.position;
      }else{
        this.am.clearLedger();
        this.world.roads=new Set();for(const k of Object.keys(this.world.crates))this.world.crates[k]='initial';
        this.world.mechanisms={gate:'closed'};this.world.rescue='pending';this.world.carrying=false;
        this.world.progress=1;this.world.phase='OUTBOUND';targetPosition=clone(this.world.start);
      }
      seq.push('syncPhysics');
      const physResult:any=this.motion.executeReset(this.physics,{position:targetPosition});
      if(!physResult||physResult.syncOk!==true){
        // rollback: no half-committed ledger/world, stay safeStop, input closed
        try{this.am.restoreLedger(backup.ledger);}catch(e){this.am.qi=backup.qi;}
        this.world={...backup.world,roads:new Set(backup.world.roads)};
        let physRestored=false;
        try{const rr:any=this.motion.executeReset(this.physics,{position:backup.physicsPos});physRestored=!!rr&&rr.syncOk===true;}catch(e){physRestored=false;}
        seq.push('rollback');
        this.am.endReset(false);
        return {ok:false,reason:physRestored?'physics-sync-failed':'physics-sync-and-restore-failed',sequence:seq};
      }
      seq.push('validate');
      // V1.1: syncOk alone is not success. The independently read-back
      // physics position (physResult.after, falling back to the port's
      // verified cache) must be finite and at the reset target; a
      // mismatch throws into the rollback path below, never opens input.
      const after=(physResult&&physResult.after)||this.physics.position;
      const posOk=!!after&&[after.x,after.y,after.z].every(Number.isFinite)
        &&Math.abs(after.x-targetPosition.x)<0.05
        &&Math.abs(after.y-targetPosition.y)<0.05
        &&Math.abs(after.z-targetPosition.z)<0.05;
      const vel=(physResult&&physResult.velocity)||this.physics.velocity;
      // RESTART-001: unreadable velocity fails closed (no missing-pass).
      const velOk=!!vel&&([vel.x,vel.y,vel.z].every(Number.isFinite)
        &&Math.hypot(vel.x,vel.y,vel.z)<0.05);
      if(!posOk||!velOk)throw new Error('reset-physics-verify-failed');
      seq.push('openInput'); this.physicsFault=false; this.am.endReset(true);
      return {ok:true,sequence:seq};
    }catch(e:any){
      try{this.am.restoreLedger(backup.ledger);}catch(_e){this.am.qi=backup.qi;}
      this.world={...backup.world,roads:new Set(backup.world.roads)};
      let physRestored=false;
      try{const rr:any=this.motion.executeReset(this.physics,{position:backup.physicsPos});physRestored=!!rr&&rr.syncOk===true;}catch(_e){physRestored=false;}
      seq.push('rollback');
      this.am.endReset(false);
      return {ok:false,reason:physRestored?'reset-exception':'reset-exception-restore-failed',sequence:seq};
    }
  }
}
