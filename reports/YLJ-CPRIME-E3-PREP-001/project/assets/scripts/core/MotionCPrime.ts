// MotionCPrime — C′ 独立纯逻辑模块（YLJ-CPRIME-IMPLEMENT-001）
// 集中状态仲裁 + 唯一 target + 唯一控制器输出 + 外部源登记/合成/注销 + 逐源账本。
// 不依赖 Cocos/Bullet，不接入夹具；数值档位为待标定候选，不冻结。
export interface Vec2 { x: number; y: number }
export type IntentState = 'Move' | 'Burst' | 'Brace' | 'Recover';
export type SourceType = 'impulse' | 'continuous';
export type SourceStatus = 'registered' | 'active' | 'fading' | 'superseded' | 'cancelled' | 'expired' | 'completed';
export interface CPrimeConfig {
  gain: Record<IntentState, number>; cap: Record<IntentState, number>;
  targetSpeed: Record<IntentState, number>;
  singleSourceCap: number; groupCap: number; fadeSteps: number;
  deferBudget: number; cancelEps: number; authorityFloor: number; externalAuthority: number;
}
export const DEFAULT_CONFIG: CPrimeConfig = {
  gain: { Move: 8, Burst: 4, Brace: 12, Recover: 4 },
  cap: { Move: 30, Burst: 20, Brace: 45, Recover: 15 },
  targetSpeed: { Move: 4, Burst: 9, Brace: 1.5, Recover: 2 },
  singleSourceCap: 6, groupCap: 9, fadeSteps: 3, deferBudget: 39,
  cancelEps: 1e-4, authorityFloor: 0.15, externalAuthority: 0.25,
};
export interface SourceRecord {
  sourceId: string; runId: string; configVersion: string; type: SourceType; group: string;
  dir: Vec2; mag: number; createdStep: number; ttlSteps: number; age: number;
  status: SourceStatus; cancelReason: string | null; supersededBy: string | null;
  fadeLeft: number; weight: number; deferLeft: number;
}
export interface SourceEvent { eventSeq:number; type:string; sourceId:string; runId:string; configVersion:string; epochId:string; physicsStep:number; data?:Record<string,unknown> }
export interface GuardRecord { guardId:string; runId:string; configVersion:string; epochId:string; createStep:number; startStep:number|null; endStep:number|null; direction:Vec2; strength:number; state:string; supersededBy:string|null; cancelReason:string|null; fadeStartStep:number|null; fadeEndStep:number|null; weight:number; terminalReason:string|null; guardFadeItemId:string; fadeLeft:number; supersedesGuardId:string|null; supersedesFadeItemId:string|null; directionValid:boolean; directionValidAtClear:boolean|null }
export interface FadeItem { fadeItemId:string; ownerId:string; kind:'source'|'guard'; runId:string; configVersion:string; epochId:string; createStep:number; plannedEndStep:number; actualEndStep:number|null; weightBeforeClear:number; fadeStartWeight:number; finalWeight:number|null; fadeStartStep:number; fadeEndStep:number|null; clearEventSeq:number; fadeCreateEventSeq:number; fadeEndEventSeq:number|null; terminalReason:string|null; supersedesGuardId?:string|null; supersedesFadeItemId?:string|null }
export interface WeightSample { ownerId:string; kind:'source'|'guard'; runId:string; configVersion:string; epochId:string; physicsStep:number; eventSeq:number; weight:number; sampleReason:string }
export interface FadeConfigEntry { runId:string; configVersion:number; fadeR:number; effectiveFromStep:number; eventSeq:number }
export interface GuardEvent { eventSeq:number; type:string; guardId:string; runId:string; configVersion:string; epochId:string; physicsStep:number; data?:Record<string,unknown> }
export type SealState='running'|'fail-pending-seal'|'fail-sealed'|'fail-seal-incomplete';
export interface LedgerEntry {
  seq: number; runId: string; configVersion: string; physicsStep: number;
  intent: IntentState; target: Vec2; output: Vec2; writerId: string;
  epochId: string; contributions: { sourceId: string; vec: Vec2; status: string; kind?: 'source'|'guard' }[];
  externalNet: Vec2; capApplied: boolean; complete: boolean; failReason: string | null;
  actionState?: IntentState; lockedDir?: Vec2 | null; dirSource?: string | null;
  supportValid?: boolean; supportVel?: Vec2; relativeVel?: Vec2; supportReason?: string;
  recoverConvergeCount?: number; recoverConverged?: boolean; recoverTimeout?: boolean;
}
export interface ActionSnapshotLike { physicsStep:number; state:IntentState; lockedDir:Vec2|null; dirSource?:string|null;
  burstStartStep?:number|null; recoverStartStep?:number|null;
  recover?:{velocityEpsilon:number;convergeSteps:number;maxSteps:number}|null;
  stateStartStep?:number; cooldownReady?:boolean; transitionSeq?:number;
  lastTransition?:{seq:number;from:IntentState;to:IntentState;physicsStep:number;reason:string;stateStartStep:number}|null }
export interface SupportSnapshotLike { physicsStep:number; supportValid:boolean; supportVel:Vec2; reason?:string }
const finite2 = (v: Vec2): boolean => !!v && Number.isFinite(v.x) && Number.isFinite(v.y);
const len = (v: Vec2): number => Math.hypot(v.x, v.y);
const TYPE_ORDER: Record<SourceType, number> = { impulse: 1, continuous: 2 };
const checksum=(txt:string):string=>{let h=0x811c9dc5;for(let i=0;i<txt.length;i++){h^=txt.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0;}return 'fnv1a:'+h.toString(16).padStart(8,'0');};
export const sealChecksum=checksum;

export class MotionCPrime {
  readonly runId: string; readonly configVersion: string; readonly cfg: CPrimeConfig;
  intent: IntentState = 'Move';
  sources: SourceRecord[] = []; ledger: LedgerEntry[] = [];
  sealed = false; sealReason: string | null = null;
  readonly epochId: string; sourceEvents: SourceEvent[] = []; guardEvents: GuardEvent[] = []; guards: GuardRecord[] = [];
  sealState: SealState = 'running'; sealEvidence: Record<string, unknown> | null = null;
  fadeConfigRegistry: FadeConfigEntry[] = []; fadeItems: FadeItem[] = []; guardFadeItems: FadeItem[] = [];
  sourceWeightSamples: WeightSample[] = []; guardWeightSamples: WeightSample[] = [];
  sealStore: string | null = null; newRunAuthorization: Record<string,unknown> | null = null;
  private sSeq = 0; private gSeq = 0; private guardCounter = 0;
  private lastStep = -1; private seq = 0; private guardId: string | null = null;
  private recoverConvergeCount = 0; private recoverStartSeen: number | null = null;
  private lastAction: { step:number; state:IntentState; stateStartStep:number|null;
    lockedDir:Vec2|null; transitionSeq:number|null; burstStartStep:number|null;
    transition:{seq:number;from:IntentState;to:IntentState;physicsStep:number;reason:string;stateStartStep:number}|null } | null = null;
  constructor(runId: string, configVersion: string, cfg: CPrimeConfig = DEFAULT_CONFIG) {
    if (!runId || !configVersion) throw new Error('runId/configVersion required');
    this.runId = runId; this.configVersion = configVersion; this.cfg = cfg; this.epochId = runId + ':epoch1';
    this.fadeConfigRegistry.push({runId,configVersion:0,fadeR:cfg.fadeSteps,effectiveFromStep:0,eventSeq:0});
  }
  private emitSource(type:string, r:SourceRecord, step:number, data?:Record<string,unknown>):void{
    this.sourceEvents.push({eventSeq:++this.sSeq,type,sourceId:r.sourceId,runId:this.runId,configVersion:this.configVersion,epochId:this.epochId,physicsStep:step,data});}
  private emitGuard(type:string, g:GuardRecord, step:number, data?:Record<string,unknown>):void{
    this.guardEvents.push({eventSeq:++this.gSeq,type,guardId:g.guardId,runId:this.runId,configVersion:this.configVersion,epochId:this.epochId,physicsStep:step,data});}
  private terminalSource(r:SourceRecord, step:number):void{ this.emitSource('source-terminal',r,step,{status:r.status,reason:r.cancelReason}); }
  // 注销前采样：先独立emit占seq，紧接着注销事件占下一seq，采样严格早于注销（同步原子段）
  private sampleSource(r:SourceRecord, step:number, weight:number, reason:string):WeightSample{
    this.emitSource('source-weight-sample',r,step,{weight,sampleReason:reason});
    const sm:WeightSample={ownerId:r.sourceId,kind:'source',runId:this.runId,configVersion:this.configVersion,epochId:this.epochId,physicsStep:step,eventSeq:this.sSeq,weight,sampleReason:reason};
    this.sourceWeightSamples.push(sm); return sm; }
  private sampleGuard(g:GuardRecord, step:number, weight:number, reason:string):WeightSample{
    this.emitGuard('guard-weight-sample',g,step,{weight,sampleReason:reason,direction:{...g.direction},strength:g.strength,directionValid:g.directionValid});
    const sm:WeightSample={ownerId:g.guardId,kind:'guard',runId:this.runId,configVersion:this.configVersion,epochId:this.epochId,physicsStep:step,eventSeq:this.gSeq,weight,sampleReason:reason};
    this.guardWeightSamples.push(sm); return sm; }
  // 失败封存（报告72）：纯逻辑模块无真实持久化，六项证据逐项与真实账本交叉核验后
  // 仍因无独立存储/读回保持 fail-seal-incomplete；不接受调用者ledgerComplete声明，
  // 不以mem://引用或内存序列化冒充独立读回。真实持久化接入后才可能fail-sealed。
  sealEvidenceItems: Record<string,unknown>[] = [];
  sealWithEvidence(reason:string, evidence:Record<string,unknown>|null):SealState{
    if(this.sealState==='fail-sealed'||this.sealState==='fail-seal-incomplete') return this.sealState;
    this.sealed=true; this.sealReason=reason; this.sealState='fail-pending-seal';
    const derivedComplete=validateLedger(this.ledger,this.sources,this.summary(),this.eventBundle()).complete;
    const last=this.ledger[this.ledger.length-1];
    const expect:Record<string,unknown>={log:this.ledger,
      ledgerSnapshot:{sources:this.sources,guards:this.guards,sourceEvents:this.sourceEvents,guardEvents:this.guardEvents},
      parameterSnapshot:{cfg:this.cfg,fadeConfigRegistry:this.fadeConfigRegistry},
      failRecord:{failReason:reason,physicsStep:Math.max(0,this.lastStep)},
      runEpochEventRef:{runId:this.runId,epochId:this.epochId,sourceEventSeq:this.sSeq,guardEventSeq:this.gSeq},
      integrityRefs:{ledgerComplete:derivedComplete}};
    const items=Array.isArray((evidence as any)?.evidenceItems)?(evidence as any).evidenceItems:[];
    this.sealEvidenceItems=Object.keys(expect).map((name,i)=>{
      const it=items.find((x:any)=>x?.name===name);
      const payloadOk=!!it&&JSON.stringify(it.payload??null)===JSON.stringify(expect[name]??null);
      const refOk=!!it&&typeof it.ref==='string'&&!!it.ref&&!it.ref.startsWith('mem://');
      const checksumOk=!!it&&it.checksum===checksum(JSON.stringify(it.payload??null));
      return {evidenceId:this.runId+':evidence:'+(i+1),evidenceType:name,runId:this.runId,ref:it?.ref??null,
        payloadMatchesLedger:payloadOk,refIsPersistent:refOk,checksumOk,
        saved:false,readbackVerified:false,complete:false,
        unverifiedReason:!it?'evidence-missing':!payloadOk?'payload-mismatch-ledger':!refOk?'ref-not-persistent':'no-real-persistence-in-pure-logic'};});
    const identityOk=!!evidence&&evidence.runId===this.runId&&evidence.configVersion===this.configVersion
      &&evidence.epochId===this.epochId&&evidence.failReason===reason
      &&Number.isFinite(evidence.physicsStep as number)&&Number.isFinite(evidence.lastEventSeq as number)
      &&!!last&&JSON.stringify(evidence.target)===JSON.stringify(last.target)
      &&JSON.stringify(evidence.output)===JSON.stringify(last.output)&&evidence.writerId===last.writerId
      &&JSON.stringify(evidence.sources)===JSON.stringify(this.sources)
      &&JSON.stringify(evidence.guards)===JSON.stringify(this.guards);
    this.sealEvidence={...(evidence??{}),ledgerComplete:derivedComplete,identityOk,
      evidenceItems:this.sealEvidenceItems,persistenceVerified:false};
    this.sealStore=null;
    this.sealState='fail-seal-incomplete'; return this.sealState; }
  private seal(reason: string): void {
    const last=this.ledger[this.ledger.length-1];
    const snap=(name:string,payload:unknown)=>({name,ref:null,payload:JSON.parse(JSON.stringify(payload??null)),checksum:checksum(JSON.stringify(payload??null)),complete:false});
    const derivedComplete=validateLedger(this.ledger,this.sources,this.summary(),this.eventBundle()).complete;
    this.sealWithEvidence(reason,{runId:this.runId,configVersion:this.configVersion,epochId:this.epochId,physicsStep:Math.max(0,this.lastStep),
      intent:this.intent,target:last?last.target:null,output:last?last.output:null,writerId:last?last.writerId:null,
      sources:JSON.parse(JSON.stringify(this.sources)),guards:JSON.parse(JSON.stringify(this.guards)),
      ledgerComplete:derivedComplete,lastEventSeq:this.sSeq+this.gSeq,failReason:reason,
      evidenceItems:[snap('log',this.ledger),snap('ledgerSnapshot',{sources:this.sources,guards:this.guards,sourceEvents:this.sourceEvents,guardEvents:this.guardEvents}),
        snap('parameterSnapshot',{cfg:this.cfg,fadeConfigRegistry:this.fadeConfigRegistry}),
        snap('failRecord',{failReason:reason,physicsStep:Math.max(0,this.lastStep)}),
        snap('runEpochEventRef',{runId:this.runId,epochId:this.epochId,sourceEventSeq:this.sSeq,guardEventSeq:this.gSeq}),
        snap('integrityRefs',{ledgerComplete:derivedComplete})]}); }
  authorizeNewRun(auth:Record<string,unknown>):boolean{
    if(this.sealState!=='fail-sealed'||!auth||auth.approved!==true||!auth.reviewer||auth.prevRunId!==this.runId) return false;
    this.newRunAuthorization=auth; return true; }
  canStartNewRun():boolean{ return this.sealState==='running'
    || (this.sealState==='fail-sealed' && !!this.newRunAuthorization); }
  // 外部模块绕过控制器直写：一律封存失败证据，不清零
  tryExternalWrite(writerId: string): boolean { this.seal('external-write:' + writerId); return false; }

  requestIntent(next: IntentState, opts: { grounded?: boolean; cooldownReady?: boolean } = {}): { ok: boolean; reason: string } {
    if (this.sealed) return { ok: false, reason: 'sealed' };
    if (next === 'Burst') {
      if (this.intent === 'Recover') return { ok: false, reason: 'recover-no-burst' };
      if (this.intent === 'Brace') return { ok: false, reason: 'brace-must-release-first' };
      if (!opts.grounded) return { ok: false, reason: 'air-burst-forbidden' };
      if (!opts.cooldownReady) return { ok: false, reason: 'cooldown' };
    }
    if (next === 'Brace' && this.intent === 'Burst') return { ok: false, reason: 'burst-brace-mutex' };
    this.intent = next; return { ok: true, reason: 'ok' };
  }

  registerSource(s: { sourceId: string; type: SourceType; group?: string; dir: Vec2; mag: number; ttlSteps: number; step: number; supersedes?: string }): { ok: boolean; reason: string } {
    if (this.sealed) return { ok: false, reason: 'sealed' };
    if (!s.sourceId || !finite2(s.dir) || !Number.isFinite(s.mag) || !Number.isFinite(s.ttlSteps) || s.ttlSteps <= 0)
      return { ok: false, reason: 'invalid-fields' };
    if (this.sources.some((x) => x.sourceId === s.sourceId)) return { ok: false, reason: 'duplicate-sourceId' };
    const d = len(s.dir); if (d === 0) return { ok: false, reason: 'zero-dir' };
    if (s.supersedes) {
      const old = this.sources.find((x) => x.sourceId === s.supersedes);
      if (!old || (old.status !== 'active' && old.status !== 'registered' && old.status !== 'fading'))
        return { ok: false, reason: 'supersedes-not-active' };
      old.status = 'superseded'; old.supersededBy = s.sourceId; old.cancelReason = 'superseded'; old.weight = 0;
      this.emitSource('source-replace',old,s.step,{supersededBy:s.sourceId}); this.terminalSource(old,s.step);
    }
    const mag = Math.min(Math.abs(s.mag), this.cfg.singleSourceCap);
    this.sources.push({
      sourceId: s.sourceId, runId: this.runId, configVersion: this.configVersion, type: s.type,
      group: s.group ?? s.type, dir: { x: s.dir.x / d, y: s.dir.y / d }, mag,
      createdStep: s.step, ttlSteps: s.ttlSteps, age: 0, status: 'active',
      cancelReason: null, supersededBy: null, fadeLeft: 0, weight: mag === 0 ? 0 : 1,
      deferLeft: this.cfg.deferBudget,
    });
    const rec=this.sources[this.sources.length-1];
    this.emitSource('source-register',rec,s.step,{type:rec.type,group:rec.group,mag:rec.mag});
    if (mag === 0) { rec.status = 'cancelled'; rec.cancelReason = 'zero-weight'; this.sampleSource(rec,s.step,0,'before-clear'); const cfgE=this.fadeConfigRegistry.filter(e=>e.runId===this.runId&&e.effectiveFromStep<=s.step).sort((a,b)=>b.configVersion-a.configVersion)[0]; this.emitSource('source-cancel',rec,s.step,{reason:'zero-weight',weightBeforeClear:0,fadeR:cfgE?cfgE.fadeR:0,fadeConfigVersion:cfgE?cfgE.configVersion:null,fadeCreateExpected:0,fadeCreateActual:0,clearStep:s.step,terminalKind:'normal-clear'}); this.terminalSource(rec,s.step); }
    else this.emitSource('source-activate',rec,s.step);
    return { ok: true, reason: 'ok' };
  }

  cancelSource(sourceId: string, reason = 'cancelled'): { ok: boolean; reason: string } {
    const r = this.sources.find((x) => x.sourceId === sourceId);
    if (!r) return { ok: false, reason: 'not-found' };
    if (r.status !== 'active' && r.status !== 'registered') return { ok: false, reason: 'not-active' };
    r.cancelReason = reason; const st=Math.max(0,this.lastStep);
    const cfgE=this.fadeConfigRegistry.filter(e=>e.runId===this.runId&&e.effectiveFromStep<=st).sort((a,b)=>b.configVersion-a.configVersion)[0];
    const fadeR=cfgE?cfgE.fadeR:0; const wbc=r.weight;
    this.sampleSource(r,st,wbc,'before-clear');
    const expected=(fadeR>0&&wbc>0)?1:0;
    this.emitSource('source-cancel',r,st,{reason,weightBeforeClear:wbc,fadeR,fadeConfigVersion:cfgE?cfgE.configVersion:null,fadeCreateExpected:expected,fadeCreateActual:expected,clearStep:st,terminalKind:'normal-clear'});
    const clearSeq=this.sSeq;
    if (expected===0) { r.status = 'cancelled'; r.weight = 0; this.terminalSource(r,st); }
    else { r.status = 'fading'; r.fadeLeft = fadeR;
      this.emitSource('source-fade-create',r,st,{fadeSteps:fadeR});
      this.fadeItems.push({fadeItemId:r.sourceId+':fade',ownerId:r.sourceId,kind:'source',runId:this.runId,configVersion:this.configVersion,epochId:this.epochId,createStep:st,plannedEndStep:st+fadeR,actualEndStep:null,weightBeforeClear:wbc,fadeStartWeight:wbc,finalWeight:null,fadeStartStep:st,fadeEndStep:null,clearEventSeq:clearSeq,fadeCreateEventSeq:this.sSeq,fadeEndEventSeq:null,terminalReason:null}); }
    return { ok: true, reason: 'ok' };
  }

  refreshSource(sourceId:string, ttlSteps:number, step:number):{ok:boolean;reason:string}{
    const r=this.sources.find(x=>x.sourceId===sourceId);
    if(!r||r.status!=='active') return {ok:false,reason:'not-active'};
    if(!Number.isFinite(ttlSteps)||ttlSteps<=0) return {ok:false,reason:'invalid-fields'};
    r.ttlSteps=ttlSteps; r.age=0; this.emitSource('source-refresh',r,step,{ttlSteps}); return {ok:true,reason:'ok'}; }
  private replacingGuard=false;
  setGuard(dir: Vec2, mag: number, step: number): { ok: boolean; reason: string } {
    if (this.sealed) return { ok: false, reason: 'sealed' };
    if (this.guardId) return { ok: false, reason: 'guard-already-registered' };
    if(!this.replacingGuard&&this.guards.some(g=>g.state==='fading')) return {ok:false,reason:'guard-fading-exists-use-replace'};
    if (!finite2(dir) || !Number.isFinite(mag)) return { ok: false, reason: 'invalid-fields' };
    const d=len(dir); if(d===0) return {ok:false,reason:'zero-dir'};
    const id = this.runId + ':guard:' + (++this.guardCounter);
    const g:GuardRecord={guardId:id,runId:this.runId,configVersion:this.configVersion,epochId:this.epochId,
      createStep:step,startStep:step,endStep:null,direction:{x:dir.x/d,y:dir.y/d},strength:Math.min(Math.abs(mag),this.cfg.singleSourceCap),state:'active',
      supersededBy:null,cancelReason:null,fadeStartStep:null,fadeEndStep:null,weight:mag===0?0:1,terminalReason:null,
      guardFadeItemId:id+':fade',fadeLeft:0,supersedesGuardId:null,supersedesFadeItemId:null,directionValid:true,directionValidAtClear:null};
    this.guards.push(g); this.guardId=id;
    this.emitGuard('guard-register',g,step,{registerStep:step,direction:{...g.direction},strength:g.strength,directionValid:true}); this.emitGuard('guard-activate',g,step);
    this.sampleGuard(g,step,g.weight,'activate');
    return { ok: true, reason: 'ok' };
  }
  private clearGuardInternal(g:GuardRecord, step:number, supersedes:{guardId:string;fadeItemId:string}|null):void{
    const cfgE=this.fadeConfigRegistry.filter(e=>e.runId===this.runId&&e.effectiveFromStep<=step).sort((a,b)=>b.configVersion-a.configVersion)[0];
    const fadeR=cfgE?cfgE.fadeR:0; const wbc=g.weight;
    this.sampleGuard(g,step,wbc,'before-clear');
    const expected=(fadeR>0&&wbc>0)?1:0;
    g.cancelReason='guard-clear'; g.fadeStartStep=step; g.directionValidAtClear=g.directionValid; g.supersedesGuardId=supersedes?.guardId??null; g.supersedesFadeItemId=supersedes?.fadeItemId??null;
    this.emitGuard('guard-clear',g,step,{clearStep:step,weightBeforeClear:wbc,fadeR,fadeConfigVersion:cfgE?cfgE.configVersion:null,
      fadeCreateExpected:expected,fadeCreateActual:expected,supersedesGuardId:g.supersedesGuardId,supersedesFadeItemId:g.supersedesFadeItemId});
    const clearSeq=this.gSeq;
    if(expected===0){ g.state='completed'; g.weight=0; g.endStep=step; g.terminalReason='guard-clear';
      this.emitGuard('guard-terminal',g,step,{reason:'guard-clear'}); }
    else { g.state='fading'; g.fadeLeft=fadeR;
      this.emitGuard('guard-fade-create',g,step,{guardFadeItemId:g.guardFadeItemId,clearStep:step,plannedFadeSteps:fadeR,
        supersedesGuardId:g.supersedesGuardId,supersedesFadeItemId:g.supersedesFadeItemId});
      this.guardFadeItems.push({fadeItemId:g.guardFadeItemId,ownerId:g.guardId,kind:'guard',runId:this.runId,configVersion:this.configVersion,epochId:this.epochId,
        createStep:step,plannedEndStep:step+fadeR+1,actualEndStep:null,weightBeforeClear:wbc,fadeStartWeight:wbc,finalWeight:null,
        fadeStartStep:step,fadeEndStep:null,clearEventSeq:clearSeq,fadeCreateEventSeq:this.gSeq,fadeEndEventSeq:null,terminalReason:null,
        supersedesGuardId:g.supersedesGuardId,supersedesFadeItemId:g.supersedesFadeItemId}); }
    if(this.guardId===g.guardId) this.guardId=null;
  }
  replaceGuard(dir:Vec2, mag:number, step:number):{ok:boolean;reason:string}{
    if(this.sealed) return {ok:false,reason:'sealed'};
    if(!finite2(dir)||!Number.isFinite(mag)||len(dir)===0) return {ok:false,reason:'invalid-fields'};
    const fading=this.guards.filter(g=>g.state==='fading');
    if(fading.length>1) return {ok:false,reason:'multiple-fading-guards'};
    const old=this.guardId?this.guards.find(g=>g.guardId===this.guardId):fading[0];
    if(!old) return this.setGuard(dir,mag,step);
    const oldId=old.guardId; const wasFading=old.state==='fading';
    let oldItem=this.guardFadeItems.find(f=>f.ownerId===oldId&&f.actualEndStep===null);
    if(wasFading){
      const items=this.guardFadeItems.filter(f=>f.fadeItemId===old.guardFadeItemId);
      if(items.length!==1||!oldItem||oldItem.ownerId!==oldId||oldItem.runId!==this.runId||oldItem.epochId!==this.epochId)
        return {ok:false,reason:'fading-guard-item-invalid'};
      if(step<oldItem.createStep||step>oldItem.plannedEndStep)
        return {ok:false,reason:'fading-guard-cover-step-invalid'};
    } else {
      this.clearGuardInternal(old,step,null);
      oldItem=this.guardFadeItems.find(f=>f.ownerId===oldId&&f.actualEndStep===null);
    }
    this.replacingGuard=true;
    const r=this.setGuard(dir,mag,step); this.replacingGuard=false;
    if(!r.ok) return r;
    const neu=this.guards.find(g=>g.guardId===this.guardId)!;
    // 无真实旧淡出项（fadeR=0/权重0）：不伪造fade-create/end；新Guard正常clear，
    // supersedes字段保留替换因果，旧/新均以guard-terminal闭合。
    this.clearGuardInternal(neu,step,{guardId:oldId,fadeItemId:oldItem?old.guardFadeItemId:''});
    if(!oldItem) return r;
    const nc=this.guardEvents.filter(e=>e.guardId===neu.guardId&&e.type==='guard-clear').pop()!;
    const nf=this.guardEvents.filter(e=>e.guardId===neu.guardId&&e.type==='guard-fade-create').pop();
    if(!nf) return {ok:false,reason:'new-guard-fade-create-missing'};
    // 终止权重按覆盖步重算（报告75）：绑定权威fadeR/planned/wbc，不用上一步缓存old.weight，
    // 不用全局cfg.fadeSteps。active路径oldItem同步创建，公式给出wbc，与旧行为一致。
    const fadeR=oldItem.plannedEndStep-oldItem.createStep-1;
    const oldWeight=step>=oldItem.plannedEndStep?0:oldItem.weightBeforeClear*(oldItem.plannedEndStep-step)/(fadeR+1);
    this.sampleGuard(old,step,oldWeight,'fade-end');
    old.state='superseded'; old.supersededBy=neu.guardId; old.cancelReason='superseded'; old.terminalReason='superseded';
    old.endStep=step; old.fadeEndStep=step; old.weight=0; old.fadeLeft=0;
    this.emitGuard('guard-supersede',old,step,{supersededBy:neu.guardId,supersedesFadeItemId:old.guardFadeItemId});
    this.emitGuard('guard-fade-end',old,step,{guardFadeItemId:old.guardFadeItemId,endStep:step,
      plannedEndStep:oldItem.plannedEndStep,
      endReason:'superseded',finalWeight:oldWeight,supersededBy:neu.guardId,
      supersededByClearEventSeq:nc.eventSeq,supersededByFadeCreateEventSeq:nf.eventSeq});
    oldItem.actualEndStep=step;oldItem.fadeEndStep=step;oldItem.finalWeight=oldWeight;
    oldItem.fadeEndEventSeq=this.gSeq;oldItem.terminalReason='superseded';
    oldItem.supersedesGuardId=neu.guardId;oldItem.supersedesFadeItemId=neu.guardFadeItemId;
    this.emitGuard('guard-terminal',old,step,{reason:'superseded'});
    return r; }
  clearGuard(step?:number): void { if (this.guardId) { const st=step??Math.max(0,this.lastStep);
    const g=this.guards.find(x=>x.guardId===this.guardId)!; this.clearGuardInternal(g,st,null); } }
  // M6 实时抵抗方向原地更新（禁 replaceGuard 作方向更新）：同 guardId、强度不变。
  updateGuardDirection(dir:Vec2, step:number):{ok:boolean;reason:string}{
    if(this.sealed) return {ok:false,reason:'sealed'};
    const g=this.guardId?this.guards.find(x=>x.guardId===this.guardId):undefined;
    if(!g||g.state!=='active') return {ok:false,reason:'no-active-guard'};
    if(!finite2(dir)||len(dir)===0) return {ok:false,reason:'invalid-direction'};
    const d=len(dir); const old={...g.direction};
    g.direction={x:dir.x/d,y:dir.y/d};
    const wasValid=g.directionValid; g.directionValid=true;
    this.emitGuard('guard-direction-update',g,step,{oldDirection:old,newDirection:{...g.direction}});
    if(!wasValid) this.emitGuard('guard-direction-valid-change',g,step,{directionValid:true});
    return {ok:true,reason:'ok'}; }
  setGuardDirectionValid(valid:boolean, step:number):{ok:boolean;reason:string}{
    if(this.sealed) return {ok:false,reason:'sealed'};
    const g=this.guardId?this.guards.find(x=>x.guardId===this.guardId):undefined;
    if(!g||g.state!=='active') return {ok:false,reason:'no-active-guard'};
    if(g.directionValid!==valid){ g.directionValid=valid;
      this.emitGuard('guard-direction-valid-change',g,step,{directionValid:valid,direction:{...g.direction}}); }
    return {ok:true,reason:'ok'}; }
  activeGuard():GuardRecord|null{ return this.guardId?this.guards.find(x=>x.guardId===this.guardId)??null:null; }
  private ageGuards(step:number):void{
    for(const g of this.guards){ if(g.state!=='fading') continue;
      const item=this.guardFadeItems.find(f=>f.ownerId===g.guardId&&f.actualEndStep===null);
      if(!item||step<=item.createStep) continue;
      // 权威fadeR绑定淡出项（planned=clear+fadeR+1），不用可能已变的cfg.fadeSteps；
      // 线性曲线 wbc*(planned-step)/(fadeR+1)：planned前恒>0，planned当步才归零。
      const fadeR=item.plannedEndStep-item.createStep-1;
      g.fadeLeft=Math.max(0,item.plannedEndStep-step);
      g.weight=step>=item.plannedEndStep?0:item.weightBeforeClear*(item.plannedEndStep-step)/(fadeR+1);
      this.sampleGuard(g,step,g.weight,'fade');
      if(step>=item.plannedEndStep){ g.state='completed'; g.weight=0; g.fadeEndStep=step; g.endStep=step; g.terminalReason=g.cancelReason??'completed';
        this.emitGuard('guard-fade-end',g,step,{guardFadeItemId:g.guardFadeItemId,endStep:step,
          plannedEndStep:item.plannedEndStep,endReason:'weight-zero',finalWeight:0,supersededBy:null,
          supersededByClearEventSeq:null,supersededByFadeCreateEventSeq:null});
        item.actualEndStep=step;item.fadeEndStep=step;item.finalWeight=0;item.fadeEndEventSeq=this.gSeq;item.terminalReason='weight-zero';
        this.emitGuard('guard-terminal',g,step,{reason:g.terminalReason}); } } }

  // 顺延：来源存活超 ttl 时消耗有限预算，预算耗尽强制过期（不无限顺延）
  private ageSources(): void {
    for (const r of this.sources) {
      if (r.status === 'active') {
        r.age++;
        if (r.age > r.ttlSteps) {
          if (r.deferLeft > 0 && r.type === 'continuous') r.deferLeft--;
          else { r.status = 'expired'; r.cancelReason = 'ttl'; r.weight = 0; this.sampleSource(r,Math.max(0,this.lastStep),0,'before-clear'); this.emitSource('source-cancel',r,Math.max(0,this.lastStep),{reason:'ttl',weightBeforeClear:0,fadeR:this.cfg.fadeSteps,fadeConfigVersion:0,fadeCreateExpected:0,fadeCreateActual:0,clearStep:Math.max(0,this.lastStep),terminalKind:'timeout'}); this.terminalSource(r,Math.max(0,this.lastStep)); }
        }
      } else if (r.status === 'fading') {
        r.fadeLeft--; r.weight = Math.max(0, r.fadeLeft / this.cfg.fadeSteps);
        this.emitSource('source-fade-sample',r,Math.max(0,this.lastStep),{weight:r.weight});
        this.sourceWeightSamples.push({ownerId:r.sourceId,kind:'source',runId:this.runId,configVersion:this.configVersion,epochId:this.epochId,physicsStep:Math.max(0,this.lastStep),eventSeq:this.sSeq,weight:r.weight,sampleReason:'fade'});
        if (r.fadeLeft <= 0) { r.status = 'completed'; r.weight = 0; const st=Math.max(0,this.lastStep);
          const item=this.fadeItems.find(f=>f.ownerId===r.sourceId&&f.actualEndStep===null);
          this.emitSource('source-fade-end',r,st,{fadeItemId:r.sourceId+':fade',endStep:st,plannedEndStep:item?item.plannedEndStep:st,finalWeight:0});
          if(item){item.actualEndStep=st;item.fadeEndStep=st;item.finalWeight=0;item.fadeEndEventSeq=this.sSeq;item.terminalReason='weight-zero';}
          this.terminalSource(r,st); }
      }
    }
  }

  step(input: { physicsStep: number; inputVec: Vec2; velReal: Vec2; action?: ActionSnapshotLike; support?: SupportSnapshotLike }): LedgerEntry {
    if (this.sealed) throw new Error('sealed:' + this.sealReason);
    if (!Number.isFinite(input.physicsStep) || !finite2(input.inputVec) || !finite2(input.velReal)) {
      this.seal('invalid-step-input'); throw new Error('invalid-step-input');
    }
    if (input.physicsStep <= this.lastStep) { this.seal('duplicate-step'); throw new Error('duplicate-step'); }
    if (input.action && input.action.physicsStep !== input.physicsStep) throw new Error('action-step-mismatch');
    if (input.action && !['Move','Burst','Brace','Recover'].includes(input.action.state)) throw new Error('action-state-invalid');
    if (input.action?.state==='Burst' && (!input.action.lockedDir || !finite2(input.action.lockedDir) || len(input.action.lockedDir)===0))
      throw new Error('burst-locked-dir-invalid');
    // FIX-002 问题5 + FIX-003 问题2：ActionSnapshot 状态连续性与合法转移验证
    // （不自维护生命周期，只拒绝非法/篡改快照）。首次快照须为合法初始 Move，
    // 或带 Move→Burst/Brace 转移记录且当步进入（可验证来源）；无依据非 Move 拒绝。
    // Burst 期间 burstStartStep=stateStartStep 且不变；Recover 保留原 burstStartStep。
    if (input.action) {
      const a=input.action, prev=this.lastAction;
      const sss=a.stateStartStep ?? null;
      const bss=a.burstStartStep ?? null;
      if (!Number.isInteger(sss) || (sss as number)>a.physicsStep) throw new Error('action-stateStartStep-invalid');
      if (!Number.isInteger(a.transitionSeq) || (a.transitionSeq as number)<0) throw new Error('action-transitionSeq-invalid');
      if (typeof a.cooldownReady!=='boolean') throw new Error('action-cooldownReady-invalid');
      if (a.state==='Burst' && bss!==sss) throw new Error('action-burstStartStep-mismatch');
      if ((a.state==='Move'||a.state==='Brace') && bss!==null) throw new Error('action-burstStartStep-unexpected');
      const tr=a.lastTransition ?? null;
      if (prev) {
        if (a.physicsStep !== prev.step+1) throw new Error('action-step-not-consecutive');
        const legal: Record<string,string[]>={Move:['Move','Burst','Brace'],Burst:['Burst','Recover'],
          Recover:['Recover','Move'],Brace:['Brace','Move']};
        if (!legal[prev.state].includes(a.state)) throw new Error('action-transition-illegal:'+prev.state+'->'+a.state);
        if (a.state===prev.state) {
          if (sss!==prev.stateStartStep) throw new Error('action-stateStartStep-tamper');
          if (bss!==prev.burstStartStep) throw new Error('action-burstStartStep-tamper');
          if (a.transitionSeq!==prev.transitionSeq) throw new Error('action-transitionSeq-tamper');
          const ld=a.lockedDir??null, pld=prev.lockedDir;
          if ((ld===null)!==(pld===null)||(ld&&pld&&(Math.abs(ld.x-pld.x)>1e-12||Math.abs(ld.y-pld.y)>1e-12)))
            throw new Error('action-lockedDir-tamper');
          const pt=prev.transition;
          if ((tr===null)!==(pt===null)||(tr&&pt&&(tr.from!==pt.from||tr.to!==pt.to||tr.reason!==pt.reason
            ||tr.seq!==pt.seq||tr.physicsStep!==pt.physicsStep||tr.stateStartStep!==pt.stateStartStep)))
            throw new Error('action-transition-ledger-mismatch');
        } else {
          if (!tr||tr.from!==prev.state||tr.to!==a.state||!tr.reason
            ||tr.physicsStep!==sss||tr.stateStartStep!==sss||sss!==a.physicsStep)
            throw new Error('action-transition-ledger-mismatch');
          if (a.transitionSeq!==(prev.transitionSeq as number)+1 || tr.seq!==a.transitionSeq)
            throw new Error('action-transitionSeq-mismatch');
          if (a.state==='Recover' && bss!==prev.burstStartStep)
            throw new Error('action-burstStartStep-tamper');
          if (a.state==='Move' && (a.lockedDir??null)!==null) throw new Error('action-lockedDir-unexpected');
        }
      } else {
        // 首次快照：合法初始 Move，或当步由 Move 合法转入 Burst/Brace（转移记录为据）
        if (a.state==='Move') {
          if (a.transitionSeq!==0 || tr!==null || (a.lockedDir??null)!==null)
            throw new Error('action-initial-state-invalid');
        } else if (a.state==='Burst' || a.state==='Brace') {
          if (!tr||tr.from!=='Move'||tr.to!==a.state||!tr.reason||tr.seq!==1||a.transitionSeq!==1
            ||tr.physicsStep!==sss||tr.stateStartStep!==sss||sss!==a.physicsStep)
            throw new Error('action-initial-state-invalid');
        } else throw new Error('action-initial-state-invalid');
      }
      this.lastAction={step:a.physicsStep,state:a.state,stateStartStep:sss,
        lockedDir:a.lockedDir?{...a.lockedDir}:null,transitionSeq:a.transitionSeq??null,burstStartStep:bss,transition:tr?{...tr}:null};
    }
    if (input.action) this.intent = input.action.state; // 镜像上层快照，不自维护生命周期
    this.lastStep = input.physicsStep;
    this.ageSources(); this.ageGuards(input.physicsStep);
    // 确定性合成：类型优先级 → 创建步 → sourceId 字典序；单源 cap 已在登记钳制，组 cap 部分截断
    const active = this.sources
      .filter((r) => r.status === 'active' || r.status === 'fading')
      .sort((a, b) => TYPE_ORDER[a.type] - TYPE_ORDER[b.type] || a.createdStep - b.createdStep || (a.sourceId < b.sourceId ? -1 : 1));
    const groupUsed = new Map<string, number>(); const contributions: LedgerEntry['contributions'] = [];
    let net: Vec2 = { x: 0, y: 0 };
    for (const r of active) {
      let m = r.mag * r.weight;
      const used = groupUsed.get(r.group) ?? 0;
      if (used + m > this.cfg.groupCap) m = Math.max(0, this.cfg.groupCap - used);
      groupUsed.set(r.group, used + m);
      const vec = { x: r.dir.x * m, y: r.dir.y * m };
      contributions.push({ sourceId: r.sourceId, vec, status: r.status, kind: 'source' });
      this.emitSource('source-contribution',r,input.physicsStep,{vec});
      net = { x: net.x + vec.x, y: net.y + vec.y };
    }
    for (const g of this.guards.filter(x=>x.state==='active'||x.state==='fading')) {
      const contribValid=g.state==='active'?g.directionValid:(g.directionValidAtClear??true);
      const vec=contribValid?{x:g.direction.x*g.strength*g.weight,y:g.direction.y*g.strength*g.weight}:{x:0,y:0};
      contributions.push({sourceId:g.guardId,vec,status:g.state,kind:'guard'});
      this.guardWeightSamples.push({ownerId:g.guardId,kind:'guard',runId:this.runId,configVersion:this.configVersion,epochId:this.epochId,physicsStep:input.physicsStep,eventSeq:this.gSeq+1,weight:g.weight,sampleReason:'contribution'});
      this.emitGuard('guard-sample',g,input.physicsStep,{weight:g.weight,vec,direction:{...g.direction},strength:g.strength,directionValid:contribValid});
      net={x:net.x+vec.x,y:net.y+vec.y};
    }
    if (len(net) < this.cfg.cancelEps) net = { x: 0, y: 0 }; // 近反向相消残余截断
    // 唯一 target（意图维度）+ 外部维度只调制 err∥ 权威（正交合成）
    const il = len(input.inputVec);
    const ts = this.cfg.targetSpeed[this.intent];
    const supportOk = !!input.support && input.support.physicsStep===input.physicsStep
      && input.support.supportValid===true && finite2(input.support.supportVel);
    const supportVel: Vec2 = supportOk ? {...input.support!.supportVel} : {x:0,y:0};
    const supportReason = !input.support ? 'no-support-snapshot'
      : input.support.physicsStep!==input.physicsStep ? 'support-step-mismatch'
      : supportOk ? 'ok' : (input.support.reason ?? 'support-invalid');
    const relativeVel: Vec2 = { x: input.velReal.x - supportVel.x, y: input.velReal.y - supportVel.y };
    let target: Vec2;
    if (this.intent==='Burst' && input.action?.lockedDir) {
      const ld=input.action.lockedDir, ll=len(ld);
      target={x:ld.x/ll*ts,y:ld.y/ll*ts}; // 锁定方向，不跟随实时摇杆反转
    } else if (this.intent==='Recover') {
      target={...supportVel}; // 相对支撑收敛，不清零 velReal
    } else {
      target = il === 0 ? { x: 0, y: 0 } : { x: (input.inputVec.x / il) * ts * Math.min(1, il), y: (input.inputVec.y / il) * ts * Math.min(1, il) };
    }
    // Recover 收敛谓词（连续计数，中途超阈清零；退出确认归 ActionManager 下一步）
    let recoverConverged=false, recoverTimeout=false;
    if (this.intent==='Recover' && input.action?.recover) {
      const rs=input.action.recoverStartStep ?? null;
      if (rs!==this.recoverStartSeen){ this.recoverStartSeen=rs; this.recoverConvergeCount=0; }
      if (len(relativeVel) <= input.action.recover.velocityEpsilon) this.recoverConvergeCount++;
      else this.recoverConvergeCount=0;
      recoverConverged = this.recoverConvergeCount >= input.action.recover.convergeSteps;
      recoverTimeout = rs!==null && (input.physicsStep - rs + 1) >= input.action.recover.maxSteps && !recoverConverged;
    } else { this.recoverConvergeCount=0; this.recoverStartSeen=null; }
    let err: Vec2 = { x: target.x - input.velReal.x, y: target.y - input.velReal.y };
    const nl = len(net);
    if (nl > 0) {
      const ux = net.x / nl, uy = net.y / nl;
      const par = err.x * ux + err.y * uy;
      const auth = Math.max(this.cfg.authorityFloor, this.cfg.externalAuthority);
      err = { x: err.x - ux * par * (1 - auth), y: err.y - uy * par * (1 - auth) };
    }
    let out: Vec2 = { x: err.x * this.cfg.gain[this.intent], y: err.y * this.cfg.gain[this.intent] };
    const ol = len(out); const cap = this.cfg.cap[this.intent]; let capApplied = false;
    if (ol > cap) { out = { x: (out.x / ol) * cap, y: (out.y / ol) * cap }; capApplied = true; }
    if (!finite2(out)) { this.seal('nonfinite-output'); throw new Error('nonfinite-output'); }
    const entry: LedgerEntry = {
      seq: ++this.seq, runId: this.runId, configVersion: this.configVersion, epochId: this.epochId,
      physicsStep: input.physicsStep, intent: this.intent, target, output: out,
      writerId: 'cprime-controller', contributions, externalNet: net, capApplied,
      complete: true, failReason: null,
      actionState: this.intent, lockedDir: input.action?.lockedDir ? {...input.action.lockedDir} : null,
      dirSource: input.action?.dirSource ?? null,
      supportValid: supportOk, supportVel, relativeVel, supportReason,
      recoverConvergeCount: this.recoverConvergeCount, recoverConverged, recoverTimeout,
    };
    this.ledger.push(entry);
    return entry;
  }

  summary() {
    const term=['superseded','cancelled','expired','completed'];
    return { entries: this.ledger.length, sources: this.sources.length,
      terminal: this.sources.filter((s) => term.includes(s.status)).length,
      sourceEvents:this.sourceEvents.length, guardEvents:this.guardEvents.length,
      guards:this.guards.length, guardTerminal:this.guards.filter(g=>['completed','superseded'].includes(g.state)).length,
      contributions:this.ledger.reduce((a,e)=>a+e.contributions.length,0),
      fadeCreate:this.sourceEvents.filter(e=>e.type==='source-fade-create').length,
      fadeEnd:this.sourceEvents.filter(e=>e.type==='source-fade-end').length,
      replaces:this.sourceEvents.filter(e=>e.type==='source-replace').length,
      sourceWeightSamples:this.sourceWeightSamples.length, guardWeightSamples:this.guardWeightSamples.length,
      fadeConfigRegistry:this.fadeConfigRegistry.length, fadeItems:this.fadeItems.length,
      guardFadeItems:this.guardFadeItems.length,
      fadeExpected:this.sourceEvents.filter(e=>e.type==='source-cancel'&&(e.data as any)?.fadeCreateExpected===1).length,
      fadeCreated:this.fadeItems.length, fadeEnded:this.fadeItems.filter(f=>f.actualEndStep!==null).length };
  }
  eventBundle(){ return { sourceEvents:this.sourceEvents, guardEvents:this.guardEvents, guards:this.guards, sourceWeightSamples:this.sourceWeightSamples, guardWeightSamples:this.guardWeightSamples, fadeConfigRegistry:this.fadeConfigRegistry, fadeItems:this.fadeItems, guardFadeItems:this.guardFadeItems }; }
}

// 字段级账本核验主入口（报告70严格化）：缺字段不补默认、complete强制、身份逐项、
// 逐源/逐Guard事件链闭合、supersededBy真实事件、summary由原始记录重算逐字段核对。
export function validateLedger(entries: LedgerEntry[], sources: SourceRecord[],
  summary: Record<string, unknown>,
  bundle?: { sourceEvents: SourceEvent[]; guardEvents: GuardEvent[]; guards: GuardRecord[];
    sourceWeightSamples?: WeightSample[]; guardWeightSamples?: WeightSample[];
    fadeConfigRegistry?: FadeConfigEntry[]; fadeItems?: FadeItem[]; guardFadeItems?: FadeItem[] }): { complete: boolean; reasons: string[] } {
  const reasons: string[] = [];
  if (!Array.isArray(entries) || !Array.isArray(sources) || !summary || typeof summary !== 'object')
    return { complete: false, reasons: ['missing-input'] };
  if (!bundle || !Array.isArray(bundle.sourceEvents) || !Array.isArray(bundle.guardEvents) || !Array.isArray(bundle.guards)
    || !Array.isArray(bundle.sourceWeightSamples) || !Array.isArray(bundle.guardWeightSamples)
    || !Array.isArray(bundle.fadeConfigRegistry) || !Array.isArray(bundle.fadeItems) || !Array.isArray(bundle.guardFadeItems))
    reasons.push('events-missing');
  const runId = entries[0]?.runId, cfg = entries[0]?.configVersion, epoch = entries[0]?.epochId;
  const se = bundle?.sourceEvents ?? [], ge = bundle?.guardEvents ?? [], guards = bundle?.guards ?? [];
  const sws = bundle?.sourceWeightSamples ?? [], gws = bundle?.guardWeightSamples ?? [];
  const fcr = bundle?.fadeConfigRegistry ?? [], fis = bundle?.fadeItems ?? [], gfis = bundle?.guardFadeItems ?? [];
  // fadeConfigRegistry: 本run独立登记、version单调、初始version0
  if (!fcr.length || fcr[0].configVersion!==0) reasons.push('fade-config-missing');
  fcr.forEach((e,i)=>{ if(!e||e.runId!==runId||!Number.isFinite(e.fadeR)||e.fadeR<0||!Number.isFinite(e.effectiveFromStep)) reasons.push('fade-config-fields');
    if(i>0&&e.configVersion<=fcr[i-1].configVersion) reasons.push('fade-config-version'); });
  const cfgAt=(step:number)=>fcr.filter(e=>e.runId===runId&&e.effectiveFromStep<=step).sort((a,b)=>b.configVersion-a.configVersion)[0];
  const srcById = new Map<string, SourceRecord>();
  for (const src of sources) {
    if (!src || typeof src.sourceId !== 'string' || !src.sourceId || !src.runId || !src.configVersion
      || !Number.isFinite(src.mag) || !finite2(src.dir) || typeof src.status !== 'string') { reasons.push('source-fields'); continue; }
    if (srcById.has(src.sourceId)) reasons.push('duplicate-sourceId'); srcById.set(src.sourceId, src);
    if (runId && src.runId !== runId) reasons.push('source-run-mismatch:' + src.sourceId);
    if (cfg && src.configVersion !== cfg) reasons.push('source-config-mismatch:' + src.sourceId);
    if (!['superseded', 'cancelled', 'expired', 'completed'].includes(src.status)) reasons.push('source-no-terminal:' + src.sourceId);
  }
  let prevSeq = 0; const seenStep = new Set<number>(); let contribCount = 0;
  for (const e of entries) {
    if (!e || typeof e !== 'object') { reasons.push('entry-fields'); continue; }
    if (e.complete !== true) reasons.push('entry-not-complete');
    if (!e.runId || !e.configVersion || !e.epochId || !Number.isFinite(e.physicsStep) || !e.writerId
      || !finite2(e.target) || !finite2(e.output) || !finite2(e.externalNet) || typeof e.capApplied !== 'boolean'
      || !['Move','Burst','Brace','Recover'].includes(e.intent)) { reasons.push('entry-fields'); continue; }
    if (e.runId !== runId || e.configVersion !== cfg || e.epochId !== epoch) reasons.push('entry-identity-mismatch');
    if (!Array.isArray(e.contributions)) { reasons.push('contributions-missing'); continue; }
    if (e.seq !== prevSeq + 1) reasons.push('seq-gap'); prevSeq = e.seq;
    if (seenStep.has(e.physicsStep)) reasons.push('duplicate-step'); seenStep.add(e.physicsStep);
    let sx = 0, sy = 0; const seenC = new Set<string>();
    for (const c of e.contributions) {
      contribCount++;
      if (!c || typeof c.sourceId !== 'string' || !c.sourceId || !finite2(c.vec)) { reasons.push('contribution-fields'); continue; }
      if (seenC.has(c.sourceId)) reasons.push('contribution-duplicate:' + c.sourceId); seenC.add(c.sourceId);
      if (c.kind==='guard') { const g=guards.find(x=>x.guardId===c.sourceId);
        if(!g) reasons.push('contribution-unknown-guard:'+c.sourceId);
        else if(g.runId!==e.runId||g.configVersion!==e.configVersion) reasons.push('contribution-identity-mismatch:'+c.sourceId);
        else if(g.endStep!==null&&e.physicsStep>g.endStep) reasons.push('guard-contrib-after-terminal:'+c.sourceId); }
      else { const src = srcById.get(c.sourceId);
        if (!src) reasons.push('contribution-unknown-source:' + c.sourceId);
        else if (src.runId !== e.runId || src.configVersion !== e.configVersion) reasons.push('contribution-identity-mismatch:' + c.sourceId); }
      sx += c.vec.x; sy += c.vec.y;
    }
    const zero = Math.abs(sx) < 1e-4 && Math.abs(sy) < 1e-4;
    if (Math.abs((zero ? 0 : sx) - e.externalNet.x) > 1e-9 || Math.abs((zero ? 0 : sy) - e.externalNet.y) > 1e-9)
      reasons.push('contribution-recompute');
  }
  // 事件流：eventSeq 连续、身份一致
  const checkStream = (evs: {eventSeq:number;runId:string;configVersion:string;epochId:string;physicsStep:number;type:string}[], tag:string) => {
    let prev = 0;
    for (const ev of evs) {
      if (!ev || typeof ev.type !== 'string' || !ev.type || !Number.isFinite(ev.physicsStep)) { reasons.push(tag+'-event-fields'); continue; }
      if (ev.eventSeq !== prev + 1) reasons.push(tag+'-eventSeq'); prev = ev.eventSeq;
      if (runId && (ev.runId !== runId || ev.configVersion !== cfg || ev.epochId !== epoch)) reasons.push(tag+'-event-identity');
    }
  };
  checkStream(se, 'source'); checkStream(ge, 'guard');
  // 逐源闭合
  for (const src of sources) {
    if (!src?.sourceId) continue;
    const evs = se.filter(e => e.sourceId === src.sourceId);
    const count = (ty:string) => evs.filter(e => e.type === ty).length;
    if (count('source-register') !== 1) reasons.push('source-register-count:' + src.sourceId);
    if (count('source-terminal') !== 1) reasons.push('source-terminal-count:' + src.sourceId);
    if (count('source-fade-create') !== count('source-fade-end')) reasons.push('source-fade-unclosed:' + src.sourceId);
    const termSeq = evs.find(e => e.type === 'source-terminal')?.eventSeq ?? Infinity;
    if (evs.some(e => e.type === 'source-contribution' && e.eventSeq > termSeq)) reasons.push('source-contrib-after-terminal:' + src.sourceId);
    if (src.status === 'superseded') {
      if (!src.supersededBy || !srcById.has(src.supersededBy)) reasons.push('supersededBy-missing:' + src.sourceId);
      else if (!evs.some(e => e.type === 'source-replace' && (e.data as any)?.supersededBy === src.supersededBy))
        reasons.push('supersede-event-missing:' + src.sourceId);
    }
    // 注销对账：独立配置+注销前采样推导expected，逐fadeItem匹配
    for (const ce of evs.filter(e=>e.type==='source-cancel')) {
      const d:any=ce.data??{}; const cfgE=cfgAt(ce.physicsStep);
      if(!cfgE||d.fadeR!==cfgE.fadeR||d.fadeConfigVersion!==cfgE.configVersion) reasons.push('source-fade-config:'+src.sourceId);
      const cand=sws.filter(x=>x.ownerId===src.sourceId&&x.sampleReason==='before-clear'&&x.eventSeq<ce.eventSeq);
      const sample=cand[cand.length-1];
      if(!sample||sample.weight!==d.weightBeforeClear||sample.runId!==runId||sample.configVersion!==cfg
        ||sample.epochId!==epoch||sample.physicsStep!==ce.physicsStep
        ||sws.some(x=>x.ownerId===src.sourceId&&x.sampleReason==='before-clear'&&x.eventSeq>sample.eventSeq&&x.eventSeq<ce.eventSeq)
        ||!se.some(e=>e.type==='source-weight-sample'&&e.eventSeq===sample.eventSeq&&e.sourceId===src.sourceId))
        reasons.push('source-weight-sample:'+src.sourceId);
      if(sws.some(x=>x.ownerId===src.sourceId&&x.sampleReason==='before-clear'&&x.eventSeq>=ce.eventSeq&&x.physicsStep===ce.physicsStep))
        reasons.push('source-sample-not-before-cancel:'+src.sourceId);
      const exp=(cfgE&&cfgE.fadeR>0&&sample&&sample.weight>0)?1:0;
      if(d.fadeCreateExpected!==exp||d.fadeCreateActual!==exp) reasons.push('source-fade-expected:'+src.sourceId);
      const items=fis.filter(f=>f.ownerId===src.sourceId);
      if(items.length!==exp) reasons.push('source-fade-item-count:'+src.sourceId);
      for(const it of items){ if(it.clearEventSeq!==ce.eventSeq||it.actualEndStep===null||it.finalWeight!==0
        ||it.actualEndStep!==it.plannedEndStep||it.runId!==runId||it.configVersion!==cfg) reasons.push('source-fade-item:'+it.fadeItemId); }
    }
  }
  for (const src of sources) { if(!src?.sourceId) continue;
    const evs=se.filter(e=>e.sourceId===src.sourceId);
    for(const fe of evs.filter(e=>e.type==='source-fade-end')){ const d:any=fe.data??{};
      const items=fis.filter(f=>f.fadeItemId===d.fadeItemId);
      if(items.length!==1||items[0].ownerId!==src.sourceId||items[0].fadeEndEventSeq!==fe.eventSeq
        ||items[0].actualEndStep!==fe.physicsStep||items[0].plannedEndStep!==d.plannedEndStep)
        reasons.push('source-fade-end-item:'+src.sourceId); }
    const termSeq=evs.find(e=>e.type==='source-terminal')?.eventSeq??Infinity;
    if(sws.some(x=>x.ownerId===src.sourceId&&x.eventSeq>termSeq)) reasons.push('source-sample-after-terminal:'+src.sourceId); }
  for (const ev of se) if (!srcById.has(ev.sourceId)) reasons.push('source-event-unknown:' + ev.sourceId);
  for (const it of fis) if (!srcById.has(it.ownerId)) reasons.push('fade-item-orphan:'+it.fadeItemId);
  if (new Set(fis.map(f=>f.fadeItemId)).size!==fis.length) reasons.push('fade-item-duplicate');
  for (const x of sws) if (!srcById.has(x.ownerId)||x.runId!==runId||x.configVersion!==cfg||x.epochId!==epoch||!Number.isFinite(x.weight)||!Number.isFinite(x.eventSeq)) reasons.push('source-sample-orphan:'+x.ownerId);
  // 逐 Guard 闭合
  const guardIds = new Set<string>();
  for (const g of guards) {
    if (!g || !g.guardId || !g.runId || !g.configVersion || !g.epochId) { reasons.push('guard-fields'); continue; }
    if (guardIds.has(g.guardId)) reasons.push('duplicate-guardId'); guardIds.add(g.guardId);
    if (runId && (g.runId !== runId || g.configVersion !== cfg || g.epochId !== epoch)) reasons.push('guard-identity-mismatch:' + g.guardId);
    const evs = ge.filter(e => e.guardId === g.guardId);
    const count = (ty:string) => evs.filter(e => e.type === ty).length;
    if (count('guard-register') !== 1) reasons.push('guard-register-count:' + g.guardId);
    if (count('guard-activate') !== 1) reasons.push('guard-activate-count:' + g.guardId);
    if (count('guard-terminal') !== 1) reasons.push('guard-terminal-count:' + g.guardId);
    if (count('guard-fade-create') !== count('guard-fade-end')) reasons.push('guard-fade-unclosed:' + g.guardId);
    if (count('guard-clear') > 1) reasons.push('guard-clear-duplicate:' + g.guardId);
    if (count('guard-fade-end') > 1) reasons.push('guard-fade-end-duplicate:' + g.guardId);
    for(const e of evs.filter(x=>x.type==='guard-supersede')) if((e.data as any)?.supersededBy!==g.supersededBy) reasons.push('guard-supersede-ghost:'+g.guardId);
    if (!['completed','superseded'].includes(g.state)) reasons.push('guard-no-terminal:' + g.guardId);
    // Guard clear 对账（独立配置+采样+expected）
    for (const ce of evs.filter(e=>e.type==='guard-clear')) { const d:any=ce.data??{}; const cfgE=cfgAt(ce.physicsStep);
      if(!cfgE||d.fadeR!==cfgE.fadeR||d.fadeConfigVersion!==cfgE.configVersion) reasons.push('guard-fade-config:'+g.guardId);
      const cand=gws.filter(x=>x.ownerId===g.guardId&&x.sampleReason==='before-clear'&&x.eventSeq<ce.eventSeq);
      const sample=cand[cand.length-1];
      if(!sample||sample.weight!==d.weightBeforeClear||sample.runId!==runId||sample.configVersion!==cfg
        ||sample.epochId!==epoch||sample.physicsStep!==ce.physicsStep
        ||gws.some(x=>x.ownerId===g.guardId&&x.sampleReason==='before-clear'&&x.eventSeq>sample.eventSeq&&x.eventSeq<ce.eventSeq)
        ||!ge.some(e=>e.type==='guard-weight-sample'&&e.eventSeq===sample.eventSeq&&e.guardId===g.guardId))
        reasons.push('guard-weight-sample:'+g.guardId);
      if(gws.some(x=>x.ownerId===g.guardId&&x.sampleReason==='before-clear'&&x.eventSeq>=ce.eventSeq&&x.physicsStep===ce.physicsStep))
        reasons.push('guard-sample-not-before-clear:'+g.guardId);
      const exp=(cfgE&&cfgE.fadeR>0&&sample&&sample.weight>0)?1:0;
      if(d.fadeCreateExpected!==exp||d.fadeCreateActual!==exp) reasons.push('guard-fade-expected:'+g.guardId); }
    // 每条guard-fade-end必须对应真实唯一淡出项
    for(const fe of evs.filter(e=>e.type==='guard-fade-end')){ const d:any=fe.data??{};
      const items=gfis.filter(f=>f.fadeItemId===d.guardFadeItemId);
      const it=items[0]; const ce=evs.find(e=>e.type==='guard-clear'); const cd:any=ce?.data??{};
      const samples=gws.filter(x=>x.ownerId===g.guardId&&x.eventSeq<fe.eventSeq);
      const lastSample=samples[samples.length-1];
      const planned=ce&&Number.isFinite(cd.fadeR)?ce.physicsStep+cd.fadeR+1:null;
      if(items.length!==1||!it||it.ownerId!==g.guardId||it.runId!==runId||it.epochId!==epoch||it.configVersion!==cfg
        ||fe.runId!==runId||fe.epochId!==epoch||fe.configVersion!==cfg
        ||it.fadeEndEventSeq!==fe.eventSeq||it.actualEndStep!==fe.physicsStep||it.fadeEndStep!==fe.physicsStep
        ||d.endStep!==fe.physicsStep||d.endStep!==it.actualEndStep
        ||!Number.isFinite(d.finalWeight)||d.finalWeight!==it.finalWeight
        ||!lastSample||lastSample.weight!==d.finalWeight||lastSample.physicsStep!==fe.physicsStep
        ||!(lastSample.eventSeq<fe.eventSeq)
        ||it.plannedEndStep!==d.plannedEndStep||it.plannedEndStep!==planned
        ||!(ce&&ce.eventSeq<fe.eventSeq)||!(it.fadeCreateEventSeq<fe.eventSeq)
        ||(d.endReason==='weight-zero'&&(d.finalWeight!==0||fe.physicsStep!==it.plannedEndStep))
        ||(d.endReason==='superseded'&&fe.physicsStep>it.plannedEndStep)
        ||!['weight-zero','superseded'].includes(d.endReason)
        ||gws.some(x=>x.ownerId===g.guardId&&x.eventSeq>fe.eventSeq))
        reasons.push('guard-fade-end-item:'+g.guardId); }
    // 无淡出项合法终态：expected=0不得有fade-create/end/item；expected=1必须唯一item
    for(const ce of evs.filter(e=>e.type==='guard-clear')){ const d:any=ce.data??{};
      const items=gfis.filter(f=>f.ownerId===g.guardId);
      if(d.fadeCreateExpected===0&&(count('guard-fade-create')!==0||count('guard-fade-end')!==0||items.length!==0))
        reasons.push('guard-zero-fade-ghost:'+g.guardId);
      if(d.fadeCreateExpected===1&&items.length!==1) reasons.push('guard-fade-item-count:'+g.guardId); }
    for(const it of gfis.filter(f=>f.ownerId===g.guardId)){
      if(it.actualEndStep===null||it.fadeEndEventSeq===null) reasons.push('guard-fade-item-unended:'+it.fadeItemId);
      if(!evs.some(e=>e.type==='guard-fade-create'&&e.eventSeq===it.fadeCreateEventSeq)) reasons.push('guard-fade-item-create:'+it.fadeItemId);
      if(!evs.some(e=>e.type==='guard-clear'&&e.eventSeq===it.clearEventSeq)) reasons.push('guard-fade-item-clear:'+it.fadeItemId); }
    // 淡出权重曲线独立重算：权威fadeR取clear事件并与登记簿核对，
    // 每步fade/contribution采样须等于 wbc*(planned-step)/(fadeR+1)，planned前不得归零。
    for(const it of gfis.filter(f=>f.ownerId===g.guardId)){
      const ce=evs.find(e=>e.type==='guard-clear'&&e.eventSeq===it.clearEventSeq); const cd:any=ce?.data??{};
      const cfgE=ce?cfgAt(ce.physicsStep):undefined;
      if(!ce||!cfgE||cd.fadeR!==cfgE.fadeR||cd.fadeConfigVersion!==cfgE.configVersion
        ||it.plannedEndStep!==ce.physicsStep+cd.fadeR+1||it.createStep!==ce.physicsStep
        ||it.weightBeforeClear!==cd.weightBeforeClear||it.fadeStartWeight!==cd.weightBeforeClear)
        reasons.push('guard-fade-curve-config:'+it.fadeItemId);
      else { const fadeR=cd.fadeR, wbc=cd.weightBeforeClear;
        const expectW=(s:number)=>s>=it.plannedEndStep?0:wbc*(it.plannedEndStep-s)/(fadeR+1);
        const fadeSamples=gws.filter(x=>x.ownerId===g.guardId&&x.sampleReason==='fade');
        for(const x of gws.filter(x=>x.ownerId===g.guardId&&(x.sampleReason==='fade'||x.sampleReason==='contribution')
          &&x.physicsStep>ce.physicsStep&&x.physicsStep<=it.plannedEndStep)){
          if(Math.abs(x.weight-expectW(x.physicsStep))>1e-12||(x.physicsStep<it.plannedEndStep&&x.weight<=0))
            reasons.push('guard-fade-curve:'+it.fadeItemId+'@'+x.physicsStep); }
        // fade采样步连续：自create+1起无跳步；weight-zero须覆盖到planned，superseded至少连续到末次fade采样
        const steps=fadeSamples.map(x=>x.physicsStep).sort((a,b)=>a-b);
        if(new Set(steps).size!==steps.length) reasons.push('guard-fade-curve-dup-step:'+it.fadeItemId);
        steps.forEach((s,i)=>{ if(s!==ce.physicsStep+1+i) reasons.push('guard-fade-curve-gap:'+it.fadeItemId+'@'+s); });
        if(it.terminalReason==='weight-zero'&&steps[steps.length-1]!==it.plannedEndStep)
          reasons.push('guard-fade-curve-incomplete:'+it.fadeItemId);
        if(it.terminalReason==='superseded'&&steps.some(s=>s>(it.actualEndStep??Infinity)))
          reasons.push('guard-fade-curve-after-supersede:'+it.fadeItemId);
        // fade-end终止采样独立重算（报告75）：superseded恰一条、步=actualEndStep、
        // 权重=覆盖步曲线重算值（防采样/事件/finalWeight三字段同篡改），序号早于结束事件；
        // weight-zero不得有fade-end采样。finalWeight亦须等于重算值。
        const fe=evs.find(e=>e.type==='guard-fade-end');
        const endSamples=gws.filter(x=>x.ownerId===g.guardId&&x.sampleReason==='fade-end');
        if(it.actualEndStep!==null&&Math.abs((it.finalWeight??NaN)-expectW(it.actualEndStep))>1e-12)
          reasons.push('guard-fade-end-weight-recompute:'+it.fadeItemId);
        if(it.terminalReason==='superseded'){
          const es=endSamples[0];
          if(endSamples.length!==1||!es||es.physicsStep!==it.actualEndStep
            ||Math.abs(es.weight-expectW(it.actualEndStep??-1))>1e-12
            ||es.runId!==runId||es.configVersion!==cfg||es.epochId!==epoch
            ||!fe||!(es.eventSeq<fe.eventSeq)
            ||!ge.some(e=>e.type==='guard-weight-sample'&&e.eventSeq===es.eventSeq&&e.guardId===g.guardId&&e.physicsStep===es.physicsStep))
            reasons.push('guard-fade-end-sample:'+it.fadeItemId);
        } else if(endSamples.length!==0) reasons.push('guard-fade-end-sample-ghost:'+it.fadeItemId);
      } }
    { const termSeq=evs.find(e=>e.type==='guard-terminal')?.eventSeq??Infinity;
      if(gws.some(x=>x.ownerId===g.guardId&&x.eventSeq>termSeq)) reasons.push('guard-sample-after-terminal:'+g.guardId); }
    if (g.state==='completed') { const items=gfis.filter(f=>f.ownerId===g.guardId);
      const clears=evs.filter(e=>e.type==='guard-clear');
      if(clears.length&&((clears[0].data as any)?.fadeCreateExpected===1)){
        if(items.length!==1||items[0].actualEndStep!==items[0].plannedEndStep||items[0].finalWeight!==0) reasons.push('guard-fade-item:'+g.guardId); } }
    if (g.state === 'superseded') {
      const end=evs.find(e=>e.type==='guard-fade-end'&&(e.data as any)?.endReason==='superseded');
      const neu=guards.find(x=>x.guardId===g.supersededBy);
      if(!end||!neu) reasons.push('guard-supersede-chain:'+g.guardId);
      else { const d:any=end.data; const nevs=ge.filter(e=>e.guardId===neu.guardId);
        const nr=nevs.find(e=>e.type==='guard-register'), nc=nevs.find(e=>e.type==='guard-clear'), nf=nevs.find(e=>e.type==='guard-fade-create');
        if(!nr||!nc||!nf) reasons.push('guard-supersede-chain-missing:'+g.guardId);
        else {
          if((nc.data as any)?.supersedesGuardId!==g.guardId||(nc.data as any)?.supersedesFadeItemId!==g.guardFadeItemId
            ||(nf.data as any)?.supersedesGuardId!==g.guardId||(nf.data as any)?.supersedesFadeItemId!==g.guardFadeItemId)
            reasons.push('guard-supersedes-fields:'+g.guardId);
          if(d.supersededBy!==neu.guardId||d.supersededByClearEventSeq!==nc.eventSeq||d.supersededByFadeCreateEventSeq!==nf.eventSeq)
            reasons.push('guard-supersede-backref:'+g.guardId);
          if(nc.physicsStep!==nf.physicsStep||nf.physicsStep!==end.physicsStep) reasons.push('guard-cover-step:'+g.guardId);
          if((nr.data as any)?.registerStep>end.physicsStep||!(nr.eventSeq<nc.eventSeq&&nc.eventSeq<nf.eventSeq&&nf.eventSeq<end.eventSeq))
            reasons.push('guard-supersede-order:'+g.guardId);
          if(nr.runId!==runId||nr.epochId!==epoch||nc.epochId!==epoch||nf.epochId!==epoch||end.epochId!==epoch)
            reasons.push('guard-supersede-identity:'+g.guardId);
          if(ge.filter(e=>(e.data as any)?.supersedesGuardId===g.guardId&&e.type==='guard-clear').length!==1)
            reasons.push('guard-supersede-not-unique:'+g.guardId);
          const oldItems=gfis.filter(f=>f.fadeItemId===g.guardFadeItemId);
          if(oldItems.length!==1||oldItems[0].ownerId!==g.guardId||oldItems[0].terminalReason!=='superseded'
            ||oldItems[0].supersedesGuardId!==neu.guardId||oldItems[0].supersedesFadeItemId!==neu.guardFadeItemId)
            reasons.push('guard-supersede-old-item:'+g.guardId);
        } } }
  }
  for (const ev of ge) if (!guardIds.has(ev.guardId)) reasons.push('guard-event-unknown:' + ev.guardId);
  for (const it of gfis) if (!guardIds.has(it.ownerId)) reasons.push('guard-fade-item-orphan:'+it.fadeItemId);
  if (new Set(gfis.map(f=>f.fadeItemId)).size!==gfis.length) reasons.push('guard-fade-item-duplicate');
  for (const x of gws) if (!guardIds.has(x.ownerId)||x.runId!==runId||x.configVersion!==cfg||x.epochId!==epoch||!Number.isFinite(x.weight)||!Number.isFinite(x.eventSeq)) reasons.push('guard-sample-orphan:'+x.ownerId);
  // Guard采样记录↔事件载荷逐字段双向唯一对应（报告76）：contribution采样对应
  // guard-sample事件（data{weight,vec}，reason由type隐含），其余对应guard-weight-sample
  // （data{weight,sampleReason}）。只篡改事件载荷、删/复制事件、身份/step/seq错配均拒绝；
  // 曲线独立重算仍保留，双篡改等值但权重错仍被曲线核验拒绝。
  { const sampleEvents=ge.filter(e=>e.type==='guard-weight-sample'||e.type==='guard-sample');
    for(const x of gws){ const evs2=ge.filter(e=>e.eventSeq===x.eventSeq); const ev=evs2[0]; const d:any=ev?.data??{};
      const wantType=x.sampleReason==='contribution'?'guard-sample':'guard-weight-sample';
      if(x.kind!=='guard'||evs2.length!==1||!ev||ev.type!==wantType||ev.guardId!==x.ownerId
        ||ev.runId!==x.runId||ev.configVersion!==x.configVersion||ev.epochId!==x.epochId
        ||ev.physicsStep!==x.physicsStep||!Number.isFinite(d.weight)||Math.abs(d.weight-x.weight)>1e-12
        ||(wantType==='guard-weight-sample'&&d.sampleReason!==x.sampleReason))
        reasons.push('guard-sample-event-payload:'+x.ownerId+'@'+x.eventSeq);
      if(wantType==='guard-sample'){ const ent=entries.find(e=>e.physicsStep===x.physicsStep);
        const con=ent?.contributions.find(c=>c.kind==='guard'&&c.sourceId===x.ownerId);
        if(!con||!finite2(d.vec)||Math.abs(d.vec.x-con.vec.x)>1e-12||Math.abs(d.vec.y-con.vec.y)>1e-12)
          reasons.push('guard-sample-event-vec:'+x.ownerId+'@'+x.eventSeq); } }
    for(const ev of sampleEvents){ const ms=gws.filter(x=>x.eventSeq===ev.eventSeq);
      if(ms.length!==1) reasons.push('guard-sample-event-orphan:'+ev.guardId+'@'+ev.eventSeq); } }
  // Guard 方向账本真正独立重放（FIX-002 问题6）：从 register 独立维护
  // direction/directionValid/strength/weight/生命周期，sample 逐字段与重放状态比对，
  // 不用 sample 自带 direction/strength/weight 证明自身。weight 由 fade 曲线重建
  // （planned=clearStep+fadeR+1，wbc*(planned-step)/(fadeR+1)）。
  for (const g of guards) { if(!g?.guardId) continue;
    const evs=ge.filter(e=>e.guardId===g.guardId);
    const reg=evs.find(e=>e.type==='guard-register'); const rd:any=reg?.data??{};
    // FIX-004: directionValid 类型检查先于 direction 缺失的 continue，存在即严格布尔
    if(rd.directionValid!==undefined&&typeof rd.directionValid!=='boolean')
      reasons.push('guard-register-valid-malformed:'+g.guardId);
    if (rd.direction===undefined) {
      if(rd.directionValid!==undefined) reasons.push('guard-register-direction-missing:'+g.guardId);
      continue; // 历史账本无方向字段：不冒充已重放
    }
    if(typeof rd.directionValid!=='boolean')
      reasons.push('guard-register-valid-malformed:'+g.guardId);
    if(!finite2(rd.direction)||Math.abs(len(rd.direction)-1)>1e-9||!Number.isFinite(rd.strength))
      reasons.push('guard-register-direction:'+g.guardId);
    let cur:Vec2=finite2(rd.direction)?{...rd.direction}:{x:0,y:0};
    let valid=rd.directionValid===true;
    const strength=rd.strength;
    let lifecycle:'active'|'fading'|'terminal'='active';
    let clearStep:number|null=null, fadeR=0, wbc=strength===0?0:1, validAtClear:boolean|null=null;
    let prevStep:number|null=null, prevSeq=0;
    const expectedWeight=(step:number):number=>{
      if(lifecycle==='active') return wbc;
      if(clearStep===null) return wbc;
      const planned=clearStep+fadeR+1;
      return step>=planned?0:wbc*(planned-step)/(fadeR+1);
    };
    for(const e of evs){ const d:any=e.data??{};
      if(e.eventSeq<=prevSeq) reasons.push('guard-eventSeq-disorder:'+g.guardId+'@'+e.eventSeq);
      prevSeq=e.eventSeq;
      if(prevStep!==null&&e.physicsStep<prevStep) reasons.push('guard-step-disorder:'+g.guardId+'@'+e.eventSeq);
      prevStep=e.physicsStep;
      if(lifecycle==='terminal'&&(e.type==='guard-direction-update'||e.type==='guard-sample'
        ||e.type==='guard-direction-valid-change'))
        reasons.push('guard-after-terminal:'+g.guardId+'@'+e.eventSeq);
      if(e.type==='guard-direction-update'){
        if(lifecycle!=='active') reasons.push('guard-direction-after-clear:'+g.guardId+'@'+e.eventSeq);
        if(!finite2(d.oldDirection)||!finite2(d.newDirection)
          ||Math.abs(d.oldDirection.x-cur.x)>1e-12||Math.abs(d.oldDirection.y-cur.y)>1e-12
          ||Math.abs(len(d.newDirection)-1)>1e-9) reasons.push('guard-direction-chain:'+g.guardId+'@'+e.eventSeq);
        else cur={...d.newDirection};
        valid=true;
      } else if(e.type==='guard-direction-valid-change'){
        if(typeof d.directionValid!=='boolean') reasons.push('guard-valid-change-malformed:'+g.guardId+'@'+e.eventSeq);
        else valid=d.directionValid;
        if(d.direction!==undefined&&(!finite2(d.direction)
          ||Math.abs(d.direction.x-cur.x)>1e-12||Math.abs(d.direction.y-cur.y)>1e-12))
          reasons.push('guard-valid-change-direction:'+g.guardId+'@'+e.eventSeq);
      } else if(e.type==='guard-clear'){
        clearStep=e.physicsStep; fadeR=Number.isFinite(d.fadeR)?d.fadeR:0;
        wbc=Number.isFinite(d.weightBeforeClear)?d.weightBeforeClear:1;
        validAtClear=valid; lifecycle=(fadeR>0&&wbc>0)?'fading':'terminal';
      } else if(e.type==='guard-terminal'){
        lifecycle='terminal';
      } else if(e.type==='guard-sample'||e.type==='guard-weight-sample'){
        const expW=e.type==='guard-sample'?expectedWeight(e.physicsStep)
          : d.sampleReason==='activate'?wbc
          : d.sampleReason==='before-clear'?wbc
          : (d.sampleReason==='fade'||d.sampleReason==='fade-end')?expectedWeight(e.physicsStep)
          : null;
        const expValid=lifecycle==='active'?valid:(validAtClear??valid);
        if(d.direction===undefined||!finite2(d.direction)
          ||Math.abs(d.direction.x-cur.x)>1e-12||Math.abs(d.direction.y-cur.y)>1e-12)
          reasons.push('guard-sample-direction-replay:'+g.guardId+'@'+e.eventSeq);
        if(d.strength!==strength) reasons.push('guard-sample-strength-replay:'+g.guardId+'@'+e.eventSeq);
        if(typeof d.directionValid!=='boolean'||d.directionValid!==expValid) reasons.push('guard-sample-valid-replay:'+g.guardId+'@'+e.eventSeq);
        if(expW===null||!Number.isFinite(d.weight)||Math.abs(d.weight-expW)>1e-12)
          reasons.push('guard-sample-weight-replay:'+g.guardId+'@'+e.eventSeq);
        if(e.type==='guard-sample'){
          const exp=expValid&&expW!==null?{x:cur.x*strength*expW,y:cur.y*strength*expW}:{x:0,y:0};
          if(!finite2(d.vec)||Math.abs(d.vec.x-exp.x)>1e-12||Math.abs(d.vec.y-exp.y)>1e-12)
            reasons.push('guard-sample-vec-recompute:'+g.guardId+'@'+e.eventSeq);
        }
      }
    }
  }
  // summary 由原始记录重算逐字段核对（缺字段/类型错一律拒绝）
  const term = ['superseded','cancelled','expired','completed'];
  const expect: Record<string, number> = {
    entries: entries.length, sources: sources.length,
    terminal: sources.filter(x => term.includes(x?.status)).length,
    sourceEvents: se.length, guardEvents: ge.length, guards: guards.length,
    guardTerminal: guards.filter(g => ['completed','superseded'].includes(g?.state)).length,
    contributions: contribCount,
    fadeCreate: se.filter(e => e.type === 'source-fade-create').length,
    fadeEnd: se.filter(e => e.type === 'source-fade-end').length,
    replaces: se.filter(e => e.type === 'source-replace').length,
    sourceWeightSamples: sws.length, guardWeightSamples: gws.length,
    fadeConfigRegistry: fcr.length, fadeItems: fis.length, guardFadeItems: gfis.length,
    fadeExpected: se.filter(e=>e.type==='source-cancel'&&(e.data as any)?.fadeCreateExpected===1).length,
    fadeCreated: fis.length, fadeEnded: fis.filter(f=>f.actualEndStep!==null).length,
  };
  for (const k of Object.keys(expect)) {
    if (typeof summary[k] !== 'number' || !Number.isFinite(summary[k] as number)) reasons.push('summary-field:' + k);
    else if (summary[k] !== expect[k]) reasons.push('summary-mismatch:' + k);
  }
  return { complete: reasons.length === 0, reasons };
}
