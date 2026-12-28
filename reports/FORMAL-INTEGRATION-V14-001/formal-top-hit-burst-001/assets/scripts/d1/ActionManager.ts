
// Sole action-state authority + qi ledger + arbitration. No physics writes.
export interface ActionParams{qiMax:number;qiInitial:number;topHitEnabled:boolean;topHitGains:readonly number[];
  gainFloor:number;burstCost:number;braceDrainPerSec:number;cooldownMs:number;
  lightDirDotExclusive:number;mediumDirDotMin:number;mediumSpeedMin:number;
  burstMs:number;recoverMs:number;moveSpeed:number;jumpVel:number;burstSpeed:number}
export type TopHitTargetClass='light'|'medium'|'fixed';
export function validateActionParams(p:any):ActionParams{
  if(!p||typeof p!=='object'||Array.isArray(p))throw new Error('action params missing: explicit production injection required');
  if('testOnly' in p)throw new Error('action params: testOnly must not enter production');
  if('topHitGain' in p)throw new Error('action params invalid: legacy topHitGain rejected; use topHitGains');
  // V1.1: top-hit enablement is explicit, never defaulted. Base movement
  // passes false (topHit:null gate); only a separately adjudicated
  // top-hit configuration may pass true.
  if(typeof p.topHitEnabled!=='boolean')throw new Error('action params invalid: topHitEnabled explicit boolean required');
  const keys=['qiMax','qiInitial','gainFloor','burstCost','braceDrainPerSec','cooldownMs','mediumSpeedMin','burstMs','recoverMs','moveSpeed','jumpVel','burstSpeed'];
  for(const k of keys)if(typeof p[k]!=='number'||!Number.isFinite(p[k])||p[k]<0)throw new Error('action params invalid: '+k);
  for(const k of ['lightDirDotExclusive','mediumDirDotMin'])
    if(typeof p[k]!=='number'||!Number.isFinite(p[k])||p[k]<-1||p[k]>1)throw new Error('action params invalid: '+k);
  if(!Array.isArray(p.topHitGains)||p.topHitGains.length===0
    ||!p.topHitGains.every((g:any)=>typeof g==='number'&&Number.isFinite(g)&&g>=p.gainFloor))
    throw new Error('action params invalid: topHitGains');
  for(let i=1;i<p.topHitGains.length;i++)if(p.topHitGains[i]>p.topHitGains[i-1])throw new Error('action params invalid: topHitGains non-increasing');
  if(p.qiInitial>p.qiMax||p.burstCost>p.qiMax)throw new Error('action params invalid: qi range');
  return Object.freeze({...p,topHitGains:Object.freeze([...p.topHitGains])}) as ActionParams;
}
export type Mode='idle'|'move'|'air'|'burst'|'recover'|'reset'|'safeStop';
export class ActionManager{
  constructor(params:ActionParams){this.params=validateActionParams(params);this.qi=this.params.qiInitial;}
  params:ActionParams; mode:Mode='idle'; brace=false; braceEffective=false; qi:number; q12=0; // E3 adaptation: qi widened from literal type for Creator tsc
  move={x:0,y:0}; jumpCount=0; burstCount=0; rejections:any[]=[];
  private modeUntil=0; private lastBurstAt=-1e9; private lastTopHitAt=-1e9;
  private activeContacts=new Set<string>(); private lastBurstStep=-1;
  private gainCounts=new Map<string,number>();
  pendingImpulse:any=null; burstDir={x:1,y:0}; lastTopHit:any=null;
  private reject(action:string,reason:string){this.rejections.push({action,reason});return{ok:false,reason};}
  setMoveVector(x:number,y:number){ if(this.mode==='safeStop'||this.mode==='reset'){this.move={x:0,y:0};return;} this.move={x,y};
    if(this.mode==='idle'&&(x||y))this.mode='move';
    if(this.mode==='move'&&!x&&!y)this.mode='idle'; }
  setBrace(on:boolean,_now:number){
    if(this.mode==='reset'||this.mode==='safeStop') return this.reject('brace',this.mode);
    this.brace=on; if(!on)this.braceEffective=false; return {ok:true};
  }
  // 有效抵抗须由外力上下文显式判定后注入;任意非零摇杆不等于有效抵抗。
  // 隔离工程暂无外力来源时保持false,耗气逻辑不触发(未实现/未验证,如实保留)。
  setBraceEffective(on:boolean){ this.braceEffective=on===true&&this.brace; return {ok:true,effective:this.braceEffective}; }
  requestJump(step:number,_now:number){
    if(this.mode==='reset')return this.reject('jump','reset');
    if(this.mode==='safeStop')return this.reject('jump','safeStop');
    if(this.mode==='burst')return this.reject('jump','burst-active');
    if(this.mode==='air')return this.reject('jump','airborne');
    if(this.brace)return this.reject('jump','brace-active-release-first');
    if(this.mode==='recover')return this.reject('jump','recover');
    this.mode='air'; this.jumpCount++;
    this.pendingImpulse={kind:'jump',vy:this.params.jumpVel,step};
    return {ok:true};
  }
  requestBurst(step:number,now:number){
    if(this.mode==='reset')return this.reject('burst','reset');
    if(this.mode==='safeStop')return this.reject('burst','safeStop');
    if(this.mode==='air')return this.reject('burst','airborne');
    if(this.mode==='recover')return this.reject('burst','recover');
    if(this.mode==='burst')return this.reject('burst','burst-active');
    if(step===this.lastBurstStep)return this.reject('burst','duplicate-step');
    // OPEN-14:650ms只属于普通顶撞门控;爆发不占用、不受其拒绝(Q12不返气)。
    if(this.qi<this.params.burstCost)return this.reject('burst','insufficient-qi');
    this.qi-=this.params.burstCost; this.lastBurstAt=now; this.lastBurstStep=step;
    this.mode='burst'; this.modeUntil=now+this.params.burstMs; this.burstCount++;
    const d=(this.move.x||this.move.y)?this.move:{x:1,y:0};
    const m=Math.hypot(d.x,d.y)||1; this.burstDir={x:d.x/m,y:d.y/m};
    this.pendingImpulse={kind:'burst',vx:d.x/m*this.params.burstSpeed,vz:d.y/m*this.params.burstSpeed,step};
    return {ok:true};
  }
  topHit(contactId:string,now:number,ctx:any){
    if(this.params.topHitEnabled!==true)return this.reject('topHit','top-hit-disabled');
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
    // V1.1: stable target identity required; never fall back to contactId.
    if(typeof ctx.targetId!=='string'||ctx.targetId.trim().length===0)return this.reject('topHit','missing-target-id');
    // OPEN-14分类型方向门槛:未分类明确拒绝,不得默认归类。
    const cls=ctx.targetClass;
    if(cls!=='light'&&cls!=='medium'&&cls!=='fixed')return this.reject('topHit','unclassified-target');
    const dot=ctx.dirDot, spd=ctx.speed;
    if(typeof dot!=='number'||!Number.isFinite(dot)||dot<-1||dot>1)return this.reject('topHit','invalid-dir-dot');
    if(typeof spd!=='number'||!Number.isFinite(spd)||spd<0)return this.reject('topHit','invalid-speed');
    if(cls==='light'&&!(dot>this.params.lightDirDotExclusive))return this.reject('topHit','light-direction-threshold');
    if(cls==='medium'&&(dot<this.params.mediumDirDotMin||spd<this.params.mediumSpeedMin))return this.reject('topHit','medium-direction-threshold');
    if(this.activeContacts.has(contactId))return this.reject('topHit','same-contact');
    // 650ms统一门控:冲量/收益/木箱结算同进同退,重复请求全拒绝。
    if(now-this.lastTopHitAt<this.params.cooldownMs)return this.reject('topHit','cooldown-650ms');
    const targetId=ctx.targetId;
    const settled=this.gainCounts.get(targetId)??0;
    const gain=cls==='fixed'?0:(settled<this.params.topHitGains.length
      ?this.params.topHitGains[settled]:this.params.gainFloor);
    this.activeContacts.add(contactId); this.lastTopHitAt=now;
    if(cls!=='fixed')this.gainCounts.set(targetId,settled+1);
    const qiBefore=this.qi;
    this.qi=Math.min(this.params.qiMax,this.qi+gain); // 满气溢出截断丢弃
    this.q12++; this.lastTopHit={contactId,at:now,source:ctx.source??'move'};
    return {ok:true,gain,qiBefore,qiAfter:this.qi,targetClass:cls,targetId,
      impulse:true,crateSettled:false /* settlement authority: MotionSystem transaction */};
  }
  topHitExit(contactId:string){this.activeContacts.delete(contactId);}
  onLand(){ if(this.mode==='air')this.mode=(this.move.x||this.move.y)?'move':'idle'; }
  // Walked/fell off support: grounded modes become air so a mid-fall
  // jump cannot be granted by a stale move/idle mode.
  onSupportLost(){ if(this.mode==='idle'||this.mode==='move')this.mode='air'; }
  tick(now:number,dtMs:number){
    // 犟住耗气:仅明确有效抵抗状态期间按真实时间扣10/s。
    if(this.brace&&this.braceEffective&&this.qi>0&&dtMs>0)
      this.qi=Math.max(0,this.qi-this.params.braceDrainPerSec*dtMs/1000);
    if(this.mode==='burst'&&now>=this.modeUntil){this.mode='recover';this.modeUntil=now+this.params.recoverMs;}
    else if(this.mode==='recover'&&now>=this.modeUntil){this.mode=(this.move.x||this.move.y)?'move':'idle';}
  }
  beginReset(){this.mode='reset';}
  txSnapshot(){return {qi:this.qi,q12:this.q12,lastTopHitAt:this.lastTopHitAt,
    gainCounts:new Map(this.gainCounts),activeContacts:new Set(this.activeContacts),lastTopHit:this.lastTopHit};}
  txRestore(s:any){this.qi=s.qi;this.q12=s.q12;this.lastTopHitAt=s.lastTopHitAt;
    this.gainCounts=new Map(s.gainCounts);this.activeContacts=new Set(s.activeContacts);this.lastTopHit=s.lastTopHit;}
  enterSafeStop(){this.mode='safeStop';this.brace=false;this.braceEffective=false;this.move={x:0,y:0};}
  endReset(ok:boolean){this.mode=ok?'idle':'safeStop';this.brace=false;this.braceEffective=false;this.move={x:0,y:0};}
  clearTransient(){this.brace=false;this.braceEffective=false;this.move={x:0,y:0};this.pendingImpulse=null;this.activeContacts.clear();}
  takeImpulse(){const i=this.pendingImpulse;this.pendingImpulse=null;return i;}
  ledgerSnapshot(){return {qi:this.qi,q12:this.q12,burstResource:this.qi,
    burstCooldownUntil:this.lastBurstAt, // 爆发无650ms冷却
    topHitCooldownUntil:this.lastTopHitAt+this.params.cooldownMs,
    lastBurstAt:this.lastBurstAt,lastTopHitAt:this.lastTopHitAt,
    activeContacts:[...this.activeContacts],gainCounts:Object.fromEntries(this.gainCounts),
    lastTopHit:this.lastTopHit?{...this.lastTopHit}:null};}
  restoreLedger(s:any){this.qi=s.qi;this.q12=s.q12;this.lastBurstAt=s.lastBurstAt;
    this.lastTopHitAt=s.lastTopHitAt;this.activeContacts=new Set(s.activeContacts??[]);
    this.gainCounts=new Map(Object.entries(s.gainCounts??{}).filter(([,v])=>Number.isInteger(v)&&(v as number)>=0) as [string,number][]);
    this.lastTopHit=s.lastTopHit?{...s.lastTopHit}:null;}
  clearLedger(){this.qi=this.params.qiInitial;this.q12=0;this.lastBurstAt=-1e9;
    this.lastTopHitAt=-1e9;this.activeContacts.clear();this.gainCounts.clear();this.lastTopHit=null;this.lastBurstStep=-1;}
}
