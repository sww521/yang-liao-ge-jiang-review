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
  codes:KeyboardCodes;pressed:Set<number>;onResetSuccess?:()=>void;onResetBeforeReady?:()=>boolean;onResetRequest?:()=>boolean;
}
export function dispatchKeyboardEvent(ctx:KeyboardDispatchCtx,keyCode:number):boolean|'input'|'rejected'|'repeat'{
  if(ctx.pressed.has(keyCode))return 'repeat';
  // RESTART-001: while paused every gameplay key incl. R is rejected;
  // restart is reachable only through pause -> confirm -> ResetGate.
  if(ctx.adapter.paused)return 'rejected';
  const isReset=keyCode===ctx.codes.reset;
  const route=routeKeyboardEvent(isReset,ctx.adapter.ready);
  if(route==='reject')return 'rejected';
  ctx.pressed.add(keyCode);
  if(route==='reset'){
    if(ctx.onResetRequest)return ctx.onResetRequest();
    const ok=ctx.adapter.gate().run(ctx.system,ctx.log,ctx.onResetBeforeReady);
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
  // RESTART-001 pause/reset lifecycle state. paused is owned by the
  // assembly pause UI; resetFailed/resetFailures by ResetGate. Failure
  // records are append-only: a later success never erases them.
  paused=false; resetFailed=false; resetFailures:{reason:string;epoch:number}[]=[];
  private gateInstance:ResetGate|null=null;
  gate():ResetGate{ if(!this.gateInstance)this.gateInstance=new ResetGate(this); return this.gateInstance; }
  interruptReset(reason:string){ this.gateInstance?.interrupt(reason); }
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
    if(this.paused){this.log('INPUT-REJECT',`${kind} paused`);return false;}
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
    // RESTART-001: backgrounding during the cross-frame reset wait breaks
    // the evidence chain; fail closed, explicit retry after return.
    if(this.resetInProgress)this.interruptReset('background-'+reason);
    this.log('LIFECYCLE',`SAFE-STOP reason=${reason} before mode=${am.mode} qi=${am.qi} touches=${this.system.input.activeCount} pending=${JSON.stringify(am.pendingImpulse)}`);
    this.suspended=true; this.pointerIds.clear(); this.fedDir=false;
    try{this.hooks.onSafeStop?.(reason);}catch(_e){}
    // RESTART-001: backgrounding while paused must preserve the frozen
    // physics state exactly (no velocity zeroing); return stays paused.
    if(this.paused){this.log('LIFECYCLE',`SAFE-STOP paused-preserved reason=${reason} mode=${am.mode}`);return;}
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
    if(this.paused){this.log('FALL-RECOVER-REJECT','paused');return false;}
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
export interface ResetGateHooks{
  counter:{available:boolean;snapshot():{count:number;untrustedSeq:number}};
  requiredSubsteps:number; timeoutMs:number;
  staticReset:()=>boolean; verifyAfterStep:()=>boolean;
  onSuccess?:()=>void; onFailure?:(reason:string)=>void;
}
// RESTART-001 pause/confirm UI state core (pure logic, E2-driven; the
// assembly only renders it). Cancel is the safe default: confirm needs an
// explicit hit after the anti-penetration window, tap-outside cancels to
// the pause layer, confirm never times out, failure offers retry only.
export class PauseRestartUiCore{
  state:'playing'|'paused'|'confirm'|'executing'|'failed'='playing';
  private confirmShownAt=0;
  // Implementation parameter (preset 350ms), NOT a frozen value:
  // to be measured/confirmed in E4 device testing.
  static readonly ANTI_PENETRATION_MS=350;
  openPause():boolean{ if(this.state!=='playing')return false; this.state='paused'; return true; }
  continueGame():boolean{ if(this.state!=='paused')return false; this.state='playing'; return true; }
  requestRestart(nowWallMs:number):boolean{
    if(this.state!=='paused')return false;
    this.state='confirm'; this.confirmShownAt=nowWallMs; return true; }
  cancelConfirm():boolean{ if(this.state!=='confirm')return false; this.state='paused'; return true; }
  confirmRestart(nowWallMs:number):boolean{
    if(this.state!=='confirm')return false;
    if(nowWallMs-this.confirmShownAt<PauseRestartUiCore.ANTI_PENETRATION_MS)return false;
    this.state='executing'; return true; }
  tapOutside():string{
    if(this.state==='confirm'){this.state='paused';return 'cancelled';}
    if(this.state==='executing'||this.state==='failed')return 'swallowed';
    return 'ignored'; }
  // R1: also from 'playing' — a success callback may markReady then throw;
  // failure must still surface the retry entry, never playing+ready=false.
  markFailed():boolean{ if(this.state!=='executing'&&this.state!=='playing')return false; this.state='failed'; return true; }
  retry():boolean{ if(this.state!=='failed')return false; this.state='executing'; return true; }
  markReady():boolean{
    if(this.state!=='executing'&&this.state!=='failed')return false;
    this.state='playing'; return true; }
}
// R2: production failure-UI guarantee. Marks failed, tries the normal
// refresh; if that refresh throws (it may be the very call that just
// failed), runs the assembly's independent minimal fallback render.
// Never reopens READY. Returns which path made the retry entry visible.
export function ensureRestartFailureUi(ui:PauseRestartUiCore,
  refresh:()=>void,fallback:()=>void):string{
  ui.markFailed();
  try{refresh();return 'refresh';}
  catch(_e){ try{fallback();}catch(_e2){} return 'fallback'; }
}
// R3: production fallback render shared by Assembly (Cocos prims) and
// E2 (recording prims). Sequencing/guards live here, not in tests.
// Hit area registers ONLY if a visible retry entry was created
// (button, else plain label); both failing => visible:false, no fake hit.
export interface RestartFailurePrims{
  activateOverlay():void; clearOverlay():void; addDim():void;
  addLabel(text:string):void; addRetryButton():void;
  addRetryPlainLabel():void; registerRetryHit():void; applyLayer():void;
}
export function renderRestartFailureFallback(p:RestartFailurePrims)
  :{visible:boolean;path:string}{
  try{p.activateOverlay();}catch(_e){}
  try{p.clearOverlay();}catch(_e){}
  try{p.addDim();}catch(_e){}
  try{p.addLabel('重开失败');}catch(_e){}
  let visible=false;let path='none';
  try{p.addRetryButton();visible=true;path='button';}
  catch(_e){ try{p.addRetryPlainLabel();visible=true;path='plain-label';}catch(_e2){} }
  if(visible){ try{p.registerRetryHit();}catch(_e){visible=false;path='hit-register-failed';} }
  try{p.applyLayer();}catch(_e){}
  return {visible,path};
}
// R3: production overlay tap hit/dispatch shared by Assembly and E2.
export function dispatchOverlayButtonTap(
  buttons:{name:string;x:number;y:number;w:number;h:number}[],
  x:number,y:number,handlers:Record<string,()=>void>):string|null{
  for(const b of buttons){
    if(Math.abs(x-b.x)<=b.w/2&&Math.abs(y-b.y)<=b.h/2){
      const h=handlers[b.name]; if(h)h();
      return b.name;
    }
  }
  return null;
}
// R3: begin-restart orchestration. Pre-gate steps (executing UI
// refresh, counter install) throwing must not escape or half-start:
// routes to onPreGateFailure (safe-stop + failure UI), gate untouched.
export function beginRestartSafely(deps:{
  refreshExecuting:()=>void; installCounter:()=>any;
  gateBegin:(counter:any)=>boolean;
  onPreGateFailure:(reason:string)=>void;
}):boolean{
  let counter:any;
  try{ deps.refreshExecuting(); counter=deps.installCounter(); }
  catch(_e){ try{deps.onPreGateFailure('pre-gate-exception');}catch(_e2){}
    return false; }
  return deps.gateBegin(counter);
}
// RESTART-001: the ONE reset transaction. Cross-frame state machine
// Idle -> SyncReset -> WaitPhysicsStep -> StabilityVerify -> Ready, any
// failure -> SafeStop with explicit-retry only. ready stays false and
// resetInProgress true from acceptance until Ready/SafeStop;
// MotionSystem endReset(true) alone never opens input. Gameplay stays
// frozen during the wait (assembly update guard); only Bullet physics
// advances and the counter/verify hooks observe it.
export class ResetGate{
  private adapter:ProductionInputAdapter; constructor(adapter:ProductionInputAdapter){this.adapter=adapter;}
  state:'idle'|'waiting'|'failed'|'ready'='idle';
  private hooks:ResetGateHooks|null=null; private system:any=null;
  private log:LogFn=()=>{}; private baseCount=0; private baseUntrusted=0;
  private waitedMs=0; private epochAtBegin=-1;
  begin(system:any,log:LogFn,hooks:ResetGateHooks):boolean{
    if(this.adapter.resetInProgress){log('RESET-REJECT','reset-in-progress');return false;}
    if(this.adapter.suspended){log('RESET-REJECT','suspended-background');return false;}
    const mode=system?.am?.mode;
    const recoverable=!!(system&&(system.physicsFault||mode==='safeStop'||mode==='reset'||this.adapter.resetFailed));
    if(!this.adapter.ready&&!recoverable){log('RESET-REJECT','not-ready');return false;}
    this.system=system; this.log=log; this.hooks=hooks; this.waitedMs=0;
    this.adapter.resetInProgress=true;
    this.adapter.ready=false; this.adapter.epoch++; this.adapter.clearTouches();
    this.epochAtBegin=this.adapter.epoch;
    try{(this.adapter as any).hooks?.onSafeStop?.('reset');}catch(_e){}
    // Counting source must exist before any state is touched further:
    // unavailable counter fails closed, never approximate counting.
    if(!hooks||!hooks.counter||hooks.counter.available!==true
      ||!(hooks.requiredSubsteps>=1)||!(hooks.timeoutMs>0)){
      this.fail('substep-counter-unavailable'); return false; }
    try{
      const r:any=system.reset('full');
      if(!r||r.ok!==true||system.physicsFault){this.fail('logic-reset-failed');return false;}
      if(hooks.staticReset()!==true){this.fail('static-physical-reset-failed');return false;}
    }catch(_e){this.fail('sync-reset-exception');return false;}
    const snap=hooks.counter.snapshot();
    this.baseCount=snap.count; this.baseUntrusted=snap.untrustedSeq;
    this.state='waiting';
    log('RESET-WAIT',`requiredSubsteps=${hooks.requiredSubsteps} baseCount=${this.baseCount} epoch=${this.epochAtBegin}`);
    return true;
  }
  poll(elapsedMs:number):string{
    if(this.state!=='waiting'||!this.hooks)return this.state;
    if(this.adapter.epoch!==this.epochAtBegin){this.fail('epoch-mismatch');return 'failed';}
    const snap=this.hooks.counter.snapshot();
    if(snap.untrustedSeq!==this.baseUntrusted){this.fail('untrusted-substep-evidence');return 'failed';}
    const done=snap.count-this.baseCount;
    if(done>=this.hooks.requiredSubsteps){
      let ok=false;
      try{ok=this.hooks.verifyAfterStep()===true;}catch(_e){ok=false;}
      if(!ok){
        // Bodies may still be settling (gravity velocity) after the
        // required substeps; keep waiting and re-verify until timeout
        // instead of failing on the first unsettled sample.
        this.waitedMs+=Math.max(0,elapsedMs||0);
        if(this.waitedMs>this.hooks.timeoutMs){this.fail('stability-verify-failed');return 'failed';}
        return 'waiting';}
      try{this.hooks.onSuccess?.();}catch(_e){this.fail('success-callback-exception');return 'failed';}
      this.state='ready';
      this.adapter.resetInProgress=false;
      this.adapter.resetFailed=false; this.adapter.fallRecoverFailed=false;
      this.adapter.ready=true; // READY opens last, after all verification
      this.log('READY',`after-reset substeps=${done}`);
      return 'ready';
    }
    this.waitedMs+=Math.max(0,elapsedMs||0);
    if(this.waitedMs>this.hooks.timeoutMs){this.fail('substep-wait-timeout');return 'failed';}
    return 'waiting';
  }
  interrupt(reason:string){
    if(this.state!=='waiting')return;
    this.fail('interrupted-'+reason);
  }
  private fail(reason:string){
    this.state='failed';
    this.adapter.resetInProgress=false;
    this.adapter.ready=false;
    this.adapter.resetFailed=true;
    this.adapter.resetFailures.push({reason,epoch:this.epochAtBegin});
    try{this.system?.am?.enterSafeStop();}catch(_e){}
    this.log('RESET-FAILED',`reason=${reason} ready stays closed explicit-retry-only`);
    try{this.hooks?.onFailure?.(reason);}catch(_e){}
  }
  // Legacy synchronous entry (diagnostic/keyboard fallback + old E2):
  // same gate instance and ready discipline, no second transaction.
  run(system:any,log:(t:string,m:string)=>void,extraReset?:()=>boolean):boolean{
    if(this.adapter.resetInProgress){log('RESET-REJECT','reset-in-progress');return false;}
    if(this.adapter.suspended){log('RESET-REJECT','suspended-background');return false;}
    const mode=system?.am?.mode;
    const recoverable=!!(system&&(system.physicsFault||mode==='safeStop'||mode==='reset'||this.adapter.resetFailed));
    if(!this.adapter.ready&&!recoverable){log('RESET-REJECT','not-ready');return false;}
    this.adapter.resetInProgress=true;
    this.adapter.ready=false; this.adapter.epoch++; this.adapter.clearTouches();
    try{(this.adapter as any).hooks?.onSafeStop?.('reset');}catch(_e){}
    try{
      const r:any=system.reset('full');
      if(r&&r.ok===true&&!system.physicsFault){
        if(extraReset&&extraReset()!==true){
          try{system.am.enterSafeStop();}catch(_e){}
          this.adapter.resetFailed=true;
          this.adapter.resetFailures.push({reason:'fixture-physical-reset-failed',epoch:this.adapter.epoch});
          log('RESET-FAILED','fixture physical reset failed, ready stays closed');return false;
        }
        this.adapter.ready=true;this.adapter.resetFailed=false;this.adapter.fallRecoverFailed=false;log('READY','after-reset');return true;}
      this.adapter.resetFailed=true;
      this.adapter.resetFailures.push({reason:'logic-reset-failed',epoch:this.adapter.epoch});
      log('RESET-FAILED','ready stays closed'); return false;
    }catch(e){
      this.adapter.resetFailed=true;
      this.adapter.resetFailures.push({reason:'reset-exception',epoch:this.adapter.epoch});
      log('RESET-FAILED','exception ready stays closed'); return false; }
    finally{ this.adapter.resetInProgress=false; }
  }
}
export function bindPhysicsFault(system:any,adapter:ProductionInputAdapter,log:(t:string,m:string)=>void){
  system.onPhysicsFault=()=>{adapter.ready=false;adapter.clearTouches();adapter.interruptReset('physics-fault');log('PHYSICS-FAULT','latched ready closed');};
}
