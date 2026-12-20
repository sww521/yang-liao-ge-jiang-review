// MotionCPrime — C′ 独立纯逻辑模块（YLJ-CPRIME-IMPLEMENT-001）
// 集中状态仲裁 + 唯一 target + 唯一控制器输出 + 外部源登记/合成/注销 + 逐源账本。
// 不依赖 Cocos/Bullet，不接入夹具；数值档位为待标定候选，不冻结。
export interface Vec2 { x: number; y: number }
export type IntentState = 'Move' | 'Burst' | 'Brace' | 'Recover';
export type SourceType = 'impulse' | 'continuous' | 'guard';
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
export interface GuardRecord { guardId:string; runId:string; configVersion:string; epochId:string; createStep:number; startStep:number|null; endStep:number|null; direction:Vec2; strength:number; state:string; supersededBy:string|null; cancelReason:string|null; fadeStartStep:number|null; fadeEndStep:number|null; weight:number; terminalReason:string|null }
export interface GuardEvent { eventSeq:number; type:string; guardId:string; runId:string; configVersion:string; epochId:string; physicsStep:number; data?:Record<string,unknown> }
export type SealState='running'|'fail-pending-seal'|'fail-sealed'|'fail-seal-incomplete';
export interface LedgerEntry {
  seq: number; runId: string; configVersion: string; physicsStep: number;
  intent: IntentState; target: Vec2; output: Vec2; writerId: string;
  epochId: string; contributions: { sourceId: string; vec: Vec2; status: SourceStatus }[];
  externalNet: Vec2; capApplied: boolean; complete: boolean; failReason: string | null;
}
const finite2 = (v: Vec2): boolean => !!v && Number.isFinite(v.x) && Number.isFinite(v.y);
const len = (v: Vec2): number => Math.hypot(v.x, v.y);
const TYPE_ORDER: Record<SourceType, number> = { guard: 0, impulse: 1, continuous: 2 };

export class MotionCPrime {
  readonly runId: string; readonly configVersion: string; readonly cfg: CPrimeConfig;
  intent: IntentState = 'Move';
  sources: SourceRecord[] = []; ledger: LedgerEntry[] = [];
  sealed = false; sealReason: string | null = null;
  readonly epochId: string; sourceEvents: SourceEvent[] = []; guardEvents: GuardEvent[] = []; guards: GuardRecord[] = [];
  sealState: SealState = 'running'; sealEvidence: Record<string, unknown> | null = null;
  private sSeq = 0; private gSeq = 0; private guardCounter = 0;
  private lastStep = -1; private seq = 0; private guardId: string | null = null;
  constructor(runId: string, configVersion: string, cfg: CPrimeConfig = DEFAULT_CONFIG) {
    if (!runId || !configVersion) throw new Error('runId/configVersion required');
    this.runId = runId; this.configVersion = configVersion; this.cfg = cfg; this.epochId = runId + ':epoch1';
  }
  private emitSource(type:string, r:SourceRecord, step:number, data?:Record<string,unknown>):void{
    this.sourceEvents.push({eventSeq:++this.sSeq,type,sourceId:r.sourceId,runId:this.runId,configVersion:this.configVersion,epochId:this.epochId,physicsStep:step,data});}
  private emitGuard(type:string, g:GuardRecord, step:number, data?:Record<string,unknown>):void{
    this.guardEvents.push({eventSeq:++this.gSeq,type,guardId:g.guardId,runId:this.runId,configVersion:this.configVersion,epochId:this.epochId,physicsStep:step,data});}
  private terminalSource(r:SourceRecord, step:number):void{ this.emitSource('source-terminal',r,step,{status:r.status,reason:r.cancelReason}); }
  sealWithEvidence(reason:string, evidence:Record<string,unknown>|null):SealState{
    if(this.sealState==='fail-sealed'||this.sealState==='fail-seal-incomplete') return this.sealState;
    this.sealed=true; this.sealReason=reason; this.sealState='fail-pending-seal';
    const required=['runId','configVersion','physicsStep','intent','target','output','writerId','sources','guards','ledgerComplete','lastEventSeq','failReason'];
    const ok=!!evidence && required.every(k=>k in evidence && evidence[k]!==null && evidence[k]!==undefined && evidence[k]!=='')
      && evidence.runId===this.runId && evidence.configVersion===this.configVersion && evidence.failReason===reason;
    this.sealEvidence=evidence; this.sealState=ok?'fail-sealed':'fail-seal-incomplete'; return this.sealState; }
  private seal(reason: string): void {
    const last=this.ledger[this.ledger.length-1];
    this.sealWithEvidence(reason,{runId:this.runId,configVersion:this.configVersion,physicsStep:Math.max(0,this.lastStep),
      intent:this.intent,target:last?last.target:{x:0,y:0},output:last?last.output:{x:0,y:0},writerId:'cprime-controller',
      sources:JSON.parse(JSON.stringify(this.sources)),guards:JSON.parse(JSON.stringify(this.guards)),
      ledgerComplete:false,lastEventSeq:this.sSeq,failReason:reason}); }
  canStartNewRun():boolean{ return this.sealState!=='fail-seal-incomplete' && this.sealState!=='fail-pending-seal'; }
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
    if (mag === 0) { rec.status = 'cancelled'; rec.cancelReason = 'zero-weight'; this.emitSource('source-cancel',rec,s.step,{reason:'zero-weight'}); this.terminalSource(rec,s.step); }
    else this.emitSource('source-activate',rec,s.step);
    return { ok: true, reason: 'ok' };
  }

  cancelSource(sourceId: string, reason = 'cancelled'): { ok: boolean; reason: string } {
    const r = this.sources.find((x) => x.sourceId === sourceId);
    if (!r) return { ok: false, reason: 'not-found' };
    if (r.status !== 'active' && r.status !== 'registered') return { ok: false, reason: 'not-active' };
    r.cancelReason = reason;
    this.emitSource('source-cancel',r,Math.max(0,this.lastStep),{reason});
    if (r.weight <= 0 || this.cfg.fadeSteps <= 0) { r.status = 'cancelled'; r.weight = 0; this.terminalSource(r,Math.max(0,this.lastStep)); }
    else { r.status = 'fading'; r.fadeLeft = this.cfg.fadeSteps; this.emitSource('source-fade-create',r,Math.max(0,this.lastStep),{fadeSteps:this.cfg.fadeSteps}); }
    return { ok: true, reason: 'ok' };
  }

  refreshSource(sourceId:string, ttlSteps:number, step:number):{ok:boolean;reason:string}{
    const r=this.sources.find(x=>x.sourceId===sourceId);
    if(!r||r.status!=='active') return {ok:false,reason:'not-active'};
    if(!Number.isFinite(ttlSteps)||ttlSteps<=0) return {ok:false,reason:'invalid-fields'};
    r.ttlSteps=ttlSteps; r.age=0; this.emitSource('source-refresh',r,step,{ttlSteps}); return {ok:true,reason:'ok'}; }
  setGuard(dir: Vec2, mag: number, step: number): { ok: boolean; reason: string } {
    if (this.guardId) return { ok: false, reason: 'guard-already-registered' };
    const id = 'guard-' + this.runId + '-' + (++this.guardCounter);
    const r = this.registerSource({ sourceId: id, type: 'guard', dir, mag, ttlSteps: 100000, step });
    if (!r.ok) return r;
    this.guardId = id;
    const d=len(dir); const g:GuardRecord={guardId:id,runId:this.runId,configVersion:this.configVersion,epochId:this.epochId,
      createStep:step,startStep:step,endStep:null,direction:{x:dir.x/d,y:dir.y/d},strength:mag,state:'active',
      supersededBy:null,cancelReason:null,fadeStartStep:null,fadeEndStep:null,weight:1,terminalReason:null};
    this.guards.push(g); this.emitGuard('guard-register',g,step); this.emitGuard('guard-activate',g,step);
    return r;
  }
  replaceGuard(dir:Vec2, mag:number, step:number):{ok:boolean;reason:string}{
    if(!this.guardId) return this.setGuard(dir,mag,step);
    const old=this.guards.find(g=>g.guardId===this.guardId)!; const oldId=this.guardId; this.guardId=null;
    const r=this.setGuard(dir,mag,step); if(!r.ok){this.guardId=oldId;return r;}
    old.state='superseded'; old.supersededBy=this.guardId; old.cancelReason='superseded'; old.terminalReason='superseded'; old.endStep=step; old.weight=0;
    this.emitGuard('guard-supersede',old,step,{supersededBy:this.guardId}); this.emitGuard('guard-terminal',old,step,{reason:'superseded'});
    const src=this.sources.find(x=>x.sourceId===oldId);
    if(src&&(src.status==='active'||src.status==='fading')){src.status='superseded';src.supersededBy=this.guardId;src.cancelReason='superseded';src.weight=0;
      this.emitSource('source-replace',src,step,{supersededBy:this.guardId}); this.terminalSource(src,step);}
    return r; }
  clearGuard(step?:number): void { if (this.guardId) { const st=step??Math.max(0,this.lastStep);
    const g=this.guards.find(x=>x.guardId===this.guardId)!;
    this.emitGuard('guard-clear',g,st); g.cancelReason='guard-clear'; g.fadeStartStep=st; g.state='fading';
    this.emitGuard('guard-fade-create',g,st,{fadeSteps:this.cfg.fadeSteps});
    this.cancelSource(this.guardId, 'guard-clear'); this.guardId = null; } }

  // 顺延：来源存活超 ttl 时消耗有限预算，预算耗尽强制过期（不无限顺延）
  private ageSources(): void {
    for (const r of this.sources) {
      if (r.status === 'active') {
        r.age++;
        if (r.age > r.ttlSteps) {
          if (r.deferLeft > 0 && r.type === 'continuous') r.deferLeft--;
          else { r.status = 'expired'; r.cancelReason = 'ttl'; r.weight = 0; this.emitSource('source-cancel',r,Math.max(0,this.lastStep),{reason:'ttl'}); this.terminalSource(r,Math.max(0,this.lastStep)); }
        }
      } else if (r.status === 'fading') {
        r.fadeLeft--; r.weight = Math.max(0, r.fadeLeft / this.cfg.fadeSteps);
        this.emitSource('source-fade-sample',r,Math.max(0,this.lastStep),{weight:r.weight});
        if (r.type==='guard'){ const g=this.guards.find(x=>x.guardId===r.sourceId); if(g){g.weight=r.weight; this.emitGuard('guard-sample',g,Math.max(0,this.lastStep),{weight:r.weight});} }
        if (r.fadeLeft <= 0) { r.status = 'completed'; r.weight = 0;
          this.emitSource('source-fade-end',r,Math.max(0,this.lastStep)); this.terminalSource(r,Math.max(0,this.lastStep));
          if (r.type==='guard'){ const g=this.guards.find(x=>x.guardId===r.sourceId);
            if(g&&g.state!=='completed'){ g.state='completed'; g.fadeEndStep=Math.max(0,this.lastStep); g.endStep=g.fadeEndStep; g.terminalReason=g.cancelReason??'completed';
              this.emitGuard('guard-fade-end',g,g.fadeEndStep); this.emitGuard('guard-terminal',g,g.fadeEndStep,{reason:g.terminalReason}); } } }
      }
    }
  }

  step(input: { physicsStep: number; inputVec: Vec2; velReal: Vec2 }): LedgerEntry {
    if (this.sealed) throw new Error('sealed:' + this.sealReason);
    if (!Number.isFinite(input.physicsStep) || !finite2(input.inputVec) || !finite2(input.velReal)) {
      this.seal('invalid-step-input'); throw new Error('invalid-step-input');
    }
    if (input.physicsStep <= this.lastStep) { this.seal('duplicate-step'); throw new Error('duplicate-step'); }
    this.lastStep = input.physicsStep;
    this.ageSources();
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
      contributions.push({ sourceId: r.sourceId, vec, status: r.status });
      this.emitSource('source-contribution',r,input.physicsStep,{vec});
      if(r.type==='guard'){const g=this.guards.find(x=>x.guardId===r.sourceId); if(g) this.emitGuard('guard-sample',g,input.physicsStep,{weight:r.weight,vec});}
      net = { x: net.x + vec.x, y: net.y + vec.y };
    }
    if (len(net) < this.cfg.cancelEps) net = { x: 0, y: 0 }; // 近反向相消残余截断
    // 唯一 target（意图维度）+ 外部维度只调制 err∥ 权威（正交合成）
    const il = len(input.inputVec);
    const ts = this.cfg.targetSpeed[this.intent];
    const target: Vec2 = il === 0 ? { x: 0, y: 0 } : { x: (input.inputVec.x / il) * ts * Math.min(1, il), y: (input.inputVec.y / il) * ts * Math.min(1, il) };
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
      replaces:this.sourceEvents.filter(e=>e.type==='source-replace').length };
  }
  eventBundle(){ return { sourceEvents:this.sourceEvents, guardEvents:this.guardEvents, guards:this.guards }; }
}

// 字段级账本核验主入口（报告70严格化）：缺字段不补默认、complete强制、身份逐项、
// 逐源/逐Guard事件链闭合、supersededBy真实事件、summary由原始记录重算逐字段核对。
export function validateLedger(entries: LedgerEntry[], sources: SourceRecord[],
  summary: Record<string, unknown>,
  bundle?: { sourceEvents: SourceEvent[]; guardEvents: GuardEvent[]; guards: GuardRecord[] }): { complete: boolean; reasons: string[] } {
  const reasons: string[] = [];
  if (!Array.isArray(entries) || !Array.isArray(sources) || !summary || typeof summary !== 'object')
    return { complete: false, reasons: ['missing-input'] };
  if (!bundle || !Array.isArray(bundle.sourceEvents) || !Array.isArray(bundle.guardEvents) || !Array.isArray(bundle.guards))
    reasons.push('events-missing');
  const se = bundle?.sourceEvents ?? [], ge = bundle?.guardEvents ?? [], guards = bundle?.guards ?? [];
  const runId = entries[0]?.runId, cfg = entries[0]?.configVersion, epoch = entries[0]?.epochId;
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
      const src = srcById.get(c.sourceId);
      if (!src) reasons.push('contribution-unknown-source:' + c.sourceId);
      else if (src.runId !== e.runId || src.configVersion !== e.configVersion) reasons.push('contribution-identity-mismatch:' + c.sourceId);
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
  }
  for (const ev of se) if (!srcById.has(ev.sourceId)) reasons.push('source-event-unknown:' + ev.sourceId);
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
    if (!['completed','superseded'].includes(g.state)) reasons.push('guard-no-terminal:' + g.guardId);
    if (g.state === 'superseded' && (!g.supersededBy || !guards.some(x => x.guardId === g.supersededBy)
      || !evs.some(e => e.type === 'guard-supersede' && (e.data as any)?.supersededBy === g.supersededBy)))
      reasons.push('guard-supersede-event-missing:' + g.guardId);
  }
  for (const ev of ge) if (!guardIds.has(ev.guardId)) reasons.push('guard-event-unknown:' + ev.guardId);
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
  };
  for (const k of Object.keys(expect)) {
    if (typeof summary[k] !== 'number' || !Number.isFinite(summary[k] as number)) reasons.push('summary-field:' + k);
    else if (summary[k] !== expect[k]) reasons.push('summary-mismatch:' + k);
  }
  return { complete: reasons.length === 0, reasons };
}
