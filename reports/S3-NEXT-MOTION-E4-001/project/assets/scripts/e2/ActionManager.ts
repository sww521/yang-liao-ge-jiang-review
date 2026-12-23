
// Sole action-state authority + qi ledger + arbitration. No physics writes.
export const PARAMS=Object.freeze({testOnly:true,qiMax:100,qiInitial:30,topHitGain:8,
  burstCost:40,braceDrainPerSec:10,cooldownMs:650,burstMs:320,recoverMs:400,moveSpeed:3.2,jumpVel:6.5,burstSpeed:8});
export type Mode='idle'|'move'|'air'|'burst'|'recover'|'reset'|'safeStop';
export class ActionManager{
  params=PARAMS; mode:Mode='idle'; brace=false; qi:number=PARAMS.qiInitial; q12=0; // E3 adaptation: qi widened from literal type for Creator tsc
  move={x:0,y:0}; jumpCount=0; burstCount=0; rejections:any[]=[];
  private modeUntil=0; private lastBurstAt=-1e9; private lastTopHitAt=-1e9;
  private activeContacts=new Set<string>(); private lastBurstStep=-1;
  pendingImpulse:any=null; burstDir={x:1,y:0}; lastTopHit:any=null;
  private reject(action:string,reason:string){this.rejections.push({action,reason});return{ok:false,reason};}
  setMoveVector(x:number,y:number){ if(this.mode==='safeStop'||this.mode==='reset'){this.move={x:0,y:0};return;} this.move={x,y};
    if(this.mode==='idle'&&(x||y))this.mode='move';
    if(this.mode==='move'&&!x&&!y)this.mode='idle'; }
  setBrace(on:boolean,_now:number){
    if(this.mode==='reset'||this.mode==='safeStop') return this.reject('brace',this.mode);
    this.brace=on; return {ok:true};
  }
  requestJump(step:number,_now:number){
    if(this.mode==='reset')return this.reject('jump','reset');
    if(this.mode==='safeStop')return this.reject('jump','safeStop');
    if(this.mode==='burst')return this.reject('jump','burst-active');
    if(this.mode==='air')return this.reject('jump','airborne');
    if(this.brace)return this.reject('jump','brace-active-release-first');
    if(this.mode==='recover')return this.reject('jump','recover');
    this.mode='air'; this.jumpCount++;
    this.pendingImpulse={kind:'jump',vy:PARAMS.jumpVel,step};
    return {ok:true};
  }
  requestBurst(step:number,now:number){
    if(this.mode==='reset')return this.reject('burst','reset');
    if(this.mode==='safeStop')return this.reject('burst','safeStop');
    if(this.mode==='air')return this.reject('burst','airborne');
    if(this.mode==='recover')return this.reject('burst','recover');
    if(this.mode==='burst')return this.reject('burst','burst-active');
    if(step===this.lastBurstStep)return this.reject('burst','duplicate-step');
    if(now-this.lastBurstAt<PARAMS.cooldownMs)return this.reject('burst','cooldown-650ms');
    if(this.qi<PARAMS.burstCost)return this.reject('burst','insufficient-qi');
    this.qi-=PARAMS.burstCost; this.lastBurstAt=now; this.lastBurstStep=step;
    this.mode='burst'; this.modeUntil=now+PARAMS.burstMs; this.burstCount++;
    const d=(this.move.x||this.move.y)?this.move:{x:1,y:0};
    const m=Math.hypot(d.x,d.y)||1; this.burstDir={x:d.x/m,y:d.y/m};
    this.pendingImpulse={kind:'burst',vx:d.x/m*PARAMS.burstSpeed,vz:d.y/m*PARAMS.burstSpeed,step};
    return {ok:true};
  }
  topHit(contactId:string,now:number,ctx:any){
    // FIX-003-A: evidence admission. No default-filled evidence; every invalid
    // input rejects BEFORE any ledger write (qi/q12/cooldown/contacts unchanged).
    if(this.mode==='safeStop')return this.reject('topHit','safeStop');
    if(this.mode==='reset')return this.reject('topHit','reset');
    if(typeof contactId!=='string'||contactId.trim().length===0)return this.reject('topHit','invalid-contact-id');
    if(typeof now!=='number'||!Number.isFinite(now)||now<0)return this.reject('topHit','invalid-timestamp');
    if(!ctx||typeof ctx!=='object'||Array.isArray(ctx))return this.reject('topHit','missing-context');
    if(this.mode==='burst'||ctx.source==='burst')return this.reject('topHit','burst-contact-no-refund');
    if(this.mode!=='move')return this.reject('topHit','not-move-'+this.mode);
    if(ctx.source!=='move')return this.reject('topHit','invalid-source');
    const v=ctx.moveVector;
    if(!v||typeof v!=='object'||Array.isArray(v)||typeof v.x!=='number'||typeof v.y!=='number'
      ||!Number.isFinite(v.x)||!Number.isFinite(v.y)||(v.x===0&&v.y===0))
      return this.reject('topHit','invalid-move-vector');
    if(!Number.isFinite(this.move.x)||!Number.isFinite(this.move.y)||(this.move.x===0&&this.move.y===0))
      return this.reject('topHit','stationary-contact');
    if(v.x*this.move.x+v.y*this.move.y<=0)return this.reject('topHit','invalid-direction');
    if(ctx.moving!==true)return this.reject('topHit','stationary-contact');
    if(ctx.validDirection!==true)return this.reject('topHit','invalid-direction');
    if(this.activeContacts.has(contactId))return this.reject('topHit','same-contact');
    if(now-this.lastTopHitAt<PARAMS.cooldownMs)return this.reject('topHit','cooldown-650ms');
    this.activeContacts.add(contactId); this.lastTopHitAt=now;
    this.qi=Math.min(PARAMS.qiMax,this.qi+PARAMS.topHitGain); this.q12++; this.lastTopHit={contactId,at:now,source:ctx.source??'move'};
    return {ok:true};
  }
  topHitExit(contactId:string){this.activeContacts.delete(contactId);}
  onLand(){ if(this.mode==='air')this.mode=(this.move.x||this.move.y)?'move':'idle'; }
  tick(now:number,dtMs:number){
    if(this.brace&&this.qi>0)this.qi=Math.max(0,this.qi-PARAMS.braceDrainPerSec*dtMs/1000);
    if(this.mode==='burst'&&now>=this.modeUntil){this.mode='recover';this.modeUntil=now+PARAMS.recoverMs;}
    else if(this.mode==='recover'&&now>=this.modeUntil){this.mode=(this.move.x||this.move.y)?'move':'idle';}
  }
  beginReset(){this.mode='reset';}
  endReset(ok:boolean){this.mode=ok?'idle':'safeStop';this.brace=false;this.move={x:0,y:0};}
  clearTransient(){this.brace=false;this.move={x:0,y:0};this.pendingImpulse=null;this.activeContacts.clear();}
  takeImpulse(){const i=this.pendingImpulse;this.pendingImpulse=null;return i;}
  ledgerSnapshot(){return {qi:this.qi,q12:this.q12,burstResource:this.qi,
    burstCooldownUntil:this.lastBurstAt+PARAMS.cooldownMs,
    topHitCooldownUntil:this.lastTopHitAt+PARAMS.cooldownMs,
    lastBurstAt:this.lastBurstAt,lastTopHitAt:this.lastTopHitAt,
    activeContacts:[...this.activeContacts],lastTopHit:this.lastTopHit?{...this.lastTopHit}:null};}
  restoreLedger(s:any){this.qi=s.qi;this.q12=s.q12;this.lastBurstAt=s.lastBurstAt;
    this.lastTopHitAt=s.lastTopHitAt;this.activeContacts=new Set(s.activeContacts??[]);
    this.lastTopHit=s.lastTopHit?{...s.lastTopHit}:null;}
  clearLedger(){this.qi=PARAMS.qiInitial;this.q12=0;this.lastBurstAt=-1e9;
    this.lastTopHitAt=-1e9;this.activeContacts.clear();this.lastTopHit=null;this.lastBurstStep=-1;}
}
