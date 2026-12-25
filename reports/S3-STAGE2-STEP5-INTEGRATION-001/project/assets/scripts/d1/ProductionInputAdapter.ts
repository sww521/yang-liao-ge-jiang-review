// Production input adapter (R2 split): unique listener, multitouch, dedup, TOUCH_CANCEL, lifecycle.
export interface Emitter{on:(t:string,cb:any)=>void;off:(t:string,cb:any)=>void}
export interface AdapterHooks{
  // return true if the point hit a UI button (AUTO/LOG/RESET) and was consumed
  onUiTap?:(x:number,y:number)=>boolean;
  onKey?:(code:string,down:boolean)=>void;
  toInput:(x:number,y:number)=>{x:number;y:number}|null; // screen -> 1280x720 layout space
  nowMs?:()=>number;
}

export class ProductionInputAdapter{
  system:any=null; suspended=false;
  private attached=false; private registrations:{em:Emitter;type:string;cb:any}[]=[];
  private pointerIds=new Map<string,number>(); private nextPointer=1;
  private lastVectorLog=''; lastMoveDir={x:0,y:-1}; private lastTouchAt=-1e9; private fedDir=false;
  ready=false; epoch=0; private log:LogFn; private hooks:AdapterHooks;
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
    reg(inputEm,types.KEY_DOWN,(e:any)=>this.hooks.onKey?.(String(e.keyCode),true));
    if(types.KEY_UP)reg(inputEm,types.KEY_UP,(e:any)=>this.hooks.onKey?.(String(e.keyCode),false));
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
    this.feedBurstDir(inp.x,inp.y);
    const nid=this.nextPointer++; this.pointerIds.set(id,nid);
    const r:any=this.system.touchStart(nid,inp.x,inp.y,nowMs);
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
    return r;
  }
  // direct layout-space entry for robot/E2 (same gate path, no UI/coords)
  directBegin(nid:number,x:number,y:number,nowMs:number){
    if(!this.gateCheck('direct-begin'))return{ok:false,reason:'not-ready'};
    this.feedBurstDir(x,y);
    const r:any=this.system.touchStart(nid,x,y,nowMs);
    if(this.fedDir&&r.control==='burst'&&r.action&&!r.action.ok){
      this.system.am.setMoveVector(0,0); this.fedDir=false;
      this.log('BURST-DIR','burst rejected, fed direction cleared immediately');
    }
    this.log('INPUT',`direct-begin nid=${nid} at=(${x.toFixed(0)},${y.toFixed(0)}) result=${JSON.stringify(r)} mode=${this.system.am.mode} qi=${this.system.am.qi}`);
    return r;
  }
  directMove(nid:number,x:number,y:number){
    if(!this.gateCheck('direct-move'))return{ok:false,reason:'not-ready'};
    const r=this.system.touchMove(nid,x,y);
    const v=this.system.input.vector;
    if(v.x||v.y){const m=Math.hypot(v.x,v.y);this.lastMoveDir={x:v.x/m,y:v.y/m};}
    return r;
  }
  // burst with no current move: feed last facing dir through input layer so
  // the frozen core bursts toward facing, not its default east.
  private feedBurstDir(x:number,y:number){
    const am=this.system.am;
    if((am.move.x||am.move.y))return;
    const c=this.system.input.layout.burst;
    const vp=this.system.input.viewport;
    if(Math.hypot(x-c.x*vp.w,y-c.y*vp.h)<=c.r*vp.h*1.6){
      am.setMoveVector(this.lastMoveDir.x,this.lastMoveDir.y); this.fedDir=true;
      this.log('BURST-DIR',`fed lastMoveDir=(${this.lastMoveDir.x.toFixed(2)},${this.lastMoveDir.y.toFixed(2)})`);
    }
  }
  directEnd(nid:number,cancelled:boolean,nowMs:number){
    const r:any=cancelled?this.system.touchCancel(nid,nowMs):this.system.touchEnd(nid,nowMs);
    this.log('INPUT',`direct-${cancelled?'cancel':'end'} nid=${nid} result=${JSON.stringify(r)}`);
    return r;
  }
  onHide(){
    if(!this.system)return;
    const am=this.system.am;
    this.log('LIFECYCLE',`EVENT_HIDE before mode=${am.mode} qi=${am.qi} touches=${this.system.input.activeCount} vector=(${this.system.input.vector.x},${this.system.input.vector.y}) pending=${JSON.stringify(am.pendingImpulse)}`);
    this.suspended=true; this.pointerIds.clear();
    this.system.onFocusLost('hide');
    const snap=am.ledgerSnapshot();
    this.log('LIFECYCLE',`EVENT_HIDE after mode=${am.mode} brace=${am.brace} move=(${am.move.x},${am.move.y}) pending=${JSON.stringify(am.pendingImpulse)} touches=${this.system.input.activeCount} qi=${am.qi} lastBurstAt=${snap.lastBurstAt} burstCooldownUntil=${snap.burstCooldownUntil}`);
  }
  onShow(){
    if(!this.system)return;
    const am=this.system.am;
    this.system.input.clearAll(); this.pointerIds.clear();
    if(am.mode==='safeStop'||am.mode==='reset')am.endReset(true);
    this.suspended=false;
    this.log('LIFECYCLE',`EVENT_SHOW mode=${am.mode} touches=${this.system.input.activeCount} oldInputResumed=false ready=${this.ready}`);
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
    this.pointerIds.clear();
    if(this.system)this.system.input.clearAll();
  }
}

export function keyVector(keys:Set<string>):{x:number;y:number}{
  let x=0,y=0;
  if(keys.has('A')||keys.has('LEFT'))x-=1;
  if(keys.has('D')||keys.has('RIGHT'))x+=1;
  if(keys.has('W')||keys.has('UP'))y-=1;
  if(keys.has('S')||keys.has('DOWN'))y+=1;
  const m=Math.hypot(x,y); if(m>1){x/=m;y/=m;}
  return{x,y};
}

// (appended method via prototype-free helper below)
