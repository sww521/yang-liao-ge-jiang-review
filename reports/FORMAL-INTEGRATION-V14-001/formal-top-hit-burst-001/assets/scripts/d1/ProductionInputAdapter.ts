// Production input adapter (R2 split): unique listener, multitouch, dedup, TOUCH_CANCEL, lifecycle.
export type LogFn=(tag:string,msg:string)=>void;
// V1.2: keyboard routing shared by ProductionAssembly and E2 entry test.
// Reset key always reaches ResetGate (which alone decides recoverability);
// ordinary keys require ready. R never bypasses ResetGate.
export function routeKeyboardEvent(isResetKey:boolean,ready:boolean):'reset'|'input'|'reject'{
  if(isResetKey)return 'reset';
  return ready?'input':'reject';
}
// V1.3 full production keyboard dispatch, shared verbatim by
// ProductionAssembly.onKeyDown and the E2 entry test. Includes keyCode
// mapping, OS key-repeat debounce, ready gate, ResetGate entry and
// ordinary action dispatch. Assembly only supplies cc KeyCode constants,
// the pressed-key set, and the visual-reset callback.
export interface KeyboardCodes{reset:number;jump:number;burst:number[];brace:number}
export interface KeyboardDispatchCtx{
  adapter:ProductionInputAdapter;system:any;log:LogFn;nowMs:number;
  codes:KeyboardCodes;pressed:Set<number>;onResetSuccess?:()=>void;onResetBeforeReady?:()=>boolean;
}
export function dispatchKeyboardEvent(ctx:KeyboardDispatchCtx,keyCode:number):boolean|'input'|'rejected'|'repeat'{
  if(ctx.pressed.has(keyCode))return 'repeat';
  const isReset=keyCode===ctx.codes.reset;
  const route=routeKeyboardEvent(isReset,ctx.adapter.ready);
  if(route==='reject')return 'rejected';
  ctx.pressed.add(keyCode);
  if(route==='reset'){
    const ok=new ResetGate(ctx.adapter).run(ctx.system,ctx.log,ctx.onResetBeforeReady);
    if(ok&&ctx.onResetSuccess)ctx.onResetSuccess();
    return ok;
  }
  const am=ctx.system.am;
  if(keyCode===ctx.codes.jump)am.requestJump(ctx.system.stepCount,ctx.nowMs);
  else if(ctx.codes.burst.includes(keyCode))am.requestBurst(ctx.system.stepCount,ctx.nowMs);
  else if(keyCode===ctx.codes.brace)am.setBrace(true,ctx.nowMs);
  return 'input';
}
export interface Emitter{on:(t:string,cb:any)=>void;off:(t:string,cb:any)=>void}
export interface AdapterHooks{
  // return true if the point hit a UI button (AUTO/LOG/RESET) and was consumed
  onUiTap?:(x:number,y:number)=>boolean;
  toInput:(x:number,y:number)=>{x:number;y:number}|null; // screen -> 1280x720 layout space
  nowMs?:()=>number;
  onSafeStop?:(reason:string)=>void; // assembly clears keys/latch/contacts
  onBraceEnd?:(nowMs:number)=>void; // synthetic-KEYUP race anchor
}

export class ProductionInputAdapter{
  system:any=null; suspended=false;
  private attached=false; private registrations:{em:Emitter;type:string;cb:any}[]=[];
  private pointerIds=new Map<string,number>(); private nextPointer=1;
  private lastVectorLog=''; lastMoveDir={x:0,y:-1}; private lastTouchAt=-1e9; private fedDir=false;
  ready=false; epoch=0; resetInProgress=false; fallRecoverFailed=false; private log:LogFn; private hooks:AdapterHooks;
  constructor(log:LogFn,hooks:AdapterHooks){this.log=log;this.hooks=hooks;}
  bind(system:any){ this.system=system; }
  get boundSystem(){return this.system;}

  attach(inputEm:Emitter,gameEm:Emitter,types:Record<string,string>){
    if(this.attached)throw new Error('InputAdapter duplicate attach');
    const reg=(em:Emitter,type:string,cb:any)=>{em.on(type,cb);
      this.registrations.push({em,type,cb});};
    // stable callback references, removed 1:1 in detach()
    reg(inputEm,types.TOUCH_START,(e:any)=>this.pointerBegin('touch'+e.getID(),e.getUILocation().x,e.getUILocation().y));
    reg(inputEm,types.TOUCH_MOVE,(e:any)=>this.pointerMove('touch'+e.getID(),e.getUILocation().x,e.getUILocation().y));
    reg(inputEm,types.TOUCH_END,(e:any)=>this.pointerEnd('touch'+e.getID(),false));
    reg(inputEm,types.TOUCH_CANCEL,(e:any)=>this.pointerEnd('touch'+e.getID(),true));
    reg(inputEm,types.MOUSE_DOWN,(e:any)=>{if(e.getButton()===0)this.pointerBegin('mouse',e.getUILocation().x,e.getUILocation().y);});
    reg(inputEm,types.MOUSE_MOVE,(e:any)=>this.pointerMove('mouse',e.getUILocation().x,e.getUILocation().y));
    reg(inputEm,types.MOUSE_UP,(e:any)=>{if(e.getButton()===0)this.pointerEnd('mouse',false);});
    reg(gameEm,types.EVENT_HIDE,()=>this.onHide());
    reg(gameEm,types.EVENT_SHOW,()=>this.onShow());
    this.attached=true;
    this.log('LISTEN',`attached count=${this.registrations.length}`);
  }
  detach(){
    for(const r of this.registrations)r.em.off(r.type,r.cb);
    const n=this.registrations.length; this.registrations=[]; this.attached=false;
    this.pointerIds.clear();
    if(this.system)this.system.input.clearAll();
    this.log('LISTEN',`detached count=${n} touchesCleared=true`);
  }
  get registrationCount(){return this.registrations.length;}

  private gateCheck(kind:string):boolean{
    if(this.suspended){this.log('INPUT-REJECT',`${kind} suspended=background`);return false;}
    if(!this.ready){this.log('INPUT-REJECT',`${kind} not-ready`);return false;}
    return true;
  }
  // x,y are screen/UI coords; hooks.toInput converts to layout space.
  pointerBegin(id:string,sx:number,sy:number,nowMs=this.hooks.nowMs?.()??0){
    if(id.startsWith('touch'))this.lastTouchAt=nowMs;
    else if(id==='mouse'&&nowMs-this.lastTouchAt<500)return{ok:false,reason:'mouse-duplicate-of-touch'};
    if(this.hooks.onUiTap?.(sx,sy))return{ok:true,ui:true};
    if(!this.gateCheck('begin'))return{ok:false,reason:'not-ready'};
    const inp=this.hooks.toInput(sx,sy); if(!inp)return{ok:false,reason:'no-input-coord'};
    // CLOSURE-003 item1: only a real burst-button hit may enter burst
    // direction preprocessing; other controls never run burst precheck.
    if(this.system.input.peekControl(inp.x,inp.y)==='burst')this.feedBurstDir(inp.x,inp.y);
    const nid=this.nextPointer++; this.pointerIds.set(id,nid);
    const r:any=this.system.touchStart(nid,inp.x,inp.y,nowMs);
    if(!r.ok)this.pointerIds.delete(id); // no-control/occupied: end must not forward unbound
    this.log('INPUT',`begin id=${id} nid=${nid} at=(${inp.x.toFixed(0)},${inp.y.toFixed(0)}) result=${JSON.stringify(r)} mode=${this.system.am.mode} qi=${this.system.am.qi}`);
    return r;
  }
  pointerMove(id:string,sx:number,sy:number){
    const nid=this.pointerIds.get(id); if(nid===undefined)return{ok:false,reason:'unbound'};
    if(!this.gateCheck('move'))return{ok:false,reason:'not-ready'};
    const inp=this.hooks.toInput(sx,sy); if(!inp)return{ok:false,reason:'no-input-coord'};
    const r:any=this.system.touchMove(nid,inp.x,inp.y);
    const v=this.system.input.vector;
    if(v.x||v.y){const m=Math.hypot(v.x,v.y);this.lastMoveDir={x:v.x/m,y:v.y/m};}
    const key=`${v.x.toFixed(2)},${v.y.toFixed(2)}`;
    if(key!==this.lastVectorLog){this.lastVectorLog=key;
      this.log('VECTOR',`id=${id} vector=(${key}) control=${r.control??'-'}`);}
    return r;
  }
  pointerEnd(id:string,cancelled:boolean,nowMs=this.hooks.nowMs?.()??0){
    const nid=this.pointerIds.get(id); if(nid===undefined)return{ok:false,reason:'unbound'};
    this.pointerIds.delete(id);
    // end/cancel always forwarded so a held brace/joystick can never stick,
    // even if the gate closed mid-touch; it cannot start a new action.
    const r:any=cancelled?this.system.touchCancel(nid,nowMs):this.system.touchEnd(nid,nowMs);
    this.log('INPUT',`${cancelled?'cancel':'end'} id=${id} nid=${nid} result=${JSON.stringify(r)} mode=${this.system.am.mode}`);
    if(r&&r.control==='brace')this.hooks.onBraceEnd?.(nowMs);
    return r;
  }
  burstRejectReason():string|null{const am=this.system.am;
    if(am.qi<am.params.burstCost)return 'insufficient-qi';
    if(am.mode==='air')return 'airborne';
    if(am.mode==='burst')return 'burst-active';
    if(am.mode==='recover')return 'recover';
    if(am.mode==='reset'||am.mode==='safeStop')return am.mode;
    return null;}
  burstPrecheck(){return this.burstRejectReason()===null;}
  private feedBurstDir(x:number,y:number){
    const am=this.system.am; const rej=this.burstRejectReason();
    // Rejection is side-effect free: pending/move/qi untouched.
    if(rej){this.log('BURST-REJECT','precheck reason='+rej+' qi='+am.qi+' mode='+am.mode+' pendingPreserved=true');return;}
    if((am.move.x||am.move.y))return;
    const c=this.system.input.layout.burst;
    const vp=this.system.input.viewport;
    if(Math.hypot(x-c.x*vp.w,y-c.y*vp.h)<=c.r*vp.h*1.6){
      am.setMoveVector(this.lastMoveDir.x,this.lastMoveDir.y); this.fedDir=true;
      this.log('BURST-DIR',`fed lastMoveDir=(${this.lastMoveDir.x.toFixed(2)},${this.lastMoveDir.y.toFixed(2)})`);
    }
  }
  // CLOSURE-003 item4: ONE safe-stop path for EVENT_HIDE and native blur.
  safeStop(reason:string){
    if(!this.system)return;
    if(this.suspended){this.log('LIFECYCLE',`SAFE-STOP duplicate-ignored reason=${reason}`);return;}
    const am=this.system.am;
    this.log('LIFECYCLE',`SAFE-STOP reason=${reason} before mode=${am.mode} qi=${am.qi} touches=${this.system.input.activeCount} pending=${JSON.stringify(am.pendingImpulse)}`);
    this.suspended=true; this.pointerIds.clear(); this.fedDir=false;
    try{this.hooks.onSafeStop?.(reason);}catch(_e){}
    this.system.onFocusLost(reason);
    const snap=am.ledgerSnapshot();
    this.log('LIFECYCLE',`SAFE-STOP done reason=${reason} mode=${am.mode} brace=${am.brace} move=(${am.move.x},${am.move.y}) pending=${JSON.stringify(am.pendingImpulse)} touches=${this.system.input.activeCount} qi=${am.qi} lastBurstAt=${snap.lastBurstAt} burstCooldownUntil=${snap.burstCooldownUntil}`);
  }
  onHide(){this.safeStop('hide');}
  // Shared recovery gate for EVENT_SHOW and native focus. Idempotent:
  // a second recovery signal never repeats endReset.
  recoverFocus(source:string){
    if(!this.system)return;
    if(!this.suspended){this.log('LIFECYCLE',`RECOVER source=${source} already-foreground ready=${this.ready}`);return;}
    const am=this.system.am;
    this.system.input.clearAll(); this.pointerIds.clear(); this.fedDir=false;
    if(this.ready&&!this.system.physicsFault&&!this.resetInProgress
      &&(am.mode==='safeStop'||am.mode==='reset'))am.endReset(true);
    this.suspended=false;
    this.log('LIFECYCLE',`RECOVER source=${source} mode=${am.mode} touches=${this.system.input.activeCount} oldInputResumed=false ready=${this.ready}`);
  }
  onShow(){this.recoverFocus('show');}
  // CLOSURE-003 item2: fall recovery through the same ready/fault/reentry
  // gates as ResetGate, local reset only, failure latches closed and does
  // not resubmit every frame while below threshold.
  recoverLocal(reason:string):boolean{
    if(this.resetInProgress){this.log('FALL-RECOVER-REJECT','reset-in-progress');return false;}
    if(this.fallRecoverFailed){this.log('FALL-RECOVER-REJECT','failed-latched');return false;}
    if(this.suspended){this.log('FALL-RECOVER-REJECT','suspended');return false;}
    if(!this.ready){this.log('FALL-RECOVER-REJECT','not-ready');return false;}
    this.resetInProgress=true; this.ready=false; this.epoch++;
    this.clearTouches(); this.fedDir=false;
    try{this.hooks.onSafeStop?.(reason);}catch(_e){}
    try{
      const r:any=this.system.reset('local');
      if(r&&r.ok===true&&!this.system.physicsFault){
        this.ready=true;this.log('FALL-RECOVER-RESULT','ok ready=true');return true;}
      this.fallRecoverFailed=true;
      this.log('FALL-RECOVER-RESULT','failed ready=false latched=true');return false;
    }catch(_e){this.fallRecoverFailed=true;
      this.log('FALL-RECOVER-RESULT','exception ready=false latched=true');return false;}
    finally{this.resetInProgress=false;}
  }
  // clear fed burst direction once burst ends, else sheep keeps walking
  pollFedDir(){
    if(!this.fedDir||!this.system)return;
    if(this.system.am.mode==='burst')return;
    if(this.system.input.ownerOf('joystick')!==null){this.fedDir=false;return;}
    this.system.am.setMoveVector(0,0); this.fedDir=false;
    this.log('BURST-DIR','fed direction cleared after burst');
  }
  clearTouches(){
    this.pointerIds.clear(); this.fedDir=false;
    if(this.system)this.system.input.clearAll();
  }
}


// (appended method via prototype-free helper below)
export class ResetGate{
  private adapter:ProductionInputAdapter; constructor(adapter:ProductionInputAdapter){this.adapter=adapter;}
  run(system:any,log:(t:string,m:string)=>void,extraReset?:()=>boolean):boolean{
    // V1.1 B1 controlled retry: a failed reset leaves ready=false +
    // safeStop (physicsFault only for real physics faults). An explicit
    // reset request may retry from that recoverable state, or from a
    // latched physicsFault. Any other not-ready state still rejects, so
    // the ready gate is never generally bypassed. Reentrant requests
    // during a running reset reject without touching state.
    if(this.adapter.resetInProgress){log('RESET-REJECT','reset-in-progress');return false;}
    if(this.adapter.suspended){log('RESET-REJECT','suspended-background');return false;}
    const mode=system?.am?.mode;
    const recoverable=!!(system&&(system.physicsFault||mode==='safeStop'||mode==='reset'));
    if(!this.adapter.ready&&!recoverable){log('RESET-REJECT','not-ready');return false;}
    this.adapter.resetInProgress=true;
    this.adapter.ready=false; this.adapter.epoch++; this.adapter.clearTouches();
    try{(this.adapter as any).hooks?.onSafeStop?.('reset');}catch(_e){}
    try{
      const r:any=system.reset('full');
      if(r&&r.ok===true&&!system.physicsFault){
        // R1: fixture/world physical reset runs inside the gate, before
        // READY reopens. Failure keeps ready closed in safeStop so the
        // explicit reset retry path remains available.
        if(extraReset&&extraReset()!==true){
          try{system.am.enterSafeStop();}catch(_e){}
          log('RESET-FAILED','fixture physical reset failed, ready stays closed');return false;
        }
        this.adapter.ready=true;this.adapter.fallRecoverFailed=false;log('READY','after-reset');return true;}
      log('RESET-FAILED','ready stays closed'); return false;
    }catch(e){ log('RESET-FAILED','exception ready stays closed'); return false; }
    finally{ this.adapter.resetInProgress=false; }
  }
}
export function bindPhysicsFault(system:any,adapter:ProductionInputAdapter,log:(t:string,m:string)=>void){
  system.onPhysicsFault=()=>{adapter.ready=false;adapter.clearTouches();log('PHYSICS-FAULT','latched ready closed');};
}
