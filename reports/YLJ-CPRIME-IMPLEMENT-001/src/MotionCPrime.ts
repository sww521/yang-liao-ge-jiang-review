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
export interface LedgerEntry {
  seq: number; runId: string; configVersion: string; physicsStep: number;
  intent: IntentState; target: Vec2; output: Vec2; writerId: string;
  contributions: { sourceId: string; vec: Vec2; status: SourceStatus }[];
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
  private lastStep = -1; private seq = 0; private guardId: string | null = null;
  constructor(runId: string, configVersion: string, cfg: CPrimeConfig = DEFAULT_CONFIG) {
    if (!runId || !configVersion) throw new Error('runId/configVersion required');
    this.runId = runId; this.configVersion = configVersion; this.cfg = cfg;
  }
  private seal(reason: string): void { if (!this.sealed) { this.sealed = true; this.sealReason = reason; } }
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
    }
    const mag = Math.min(Math.abs(s.mag), this.cfg.singleSourceCap);
    this.sources.push({
      sourceId: s.sourceId, runId: this.runId, configVersion: this.configVersion, type: s.type,
      group: s.group ?? s.type, dir: { x: s.dir.x / d, y: s.dir.y / d }, mag,
      createdStep: s.step, ttlSteps: s.ttlSteps, age: 0, status: 'active',
      cancelReason: null, supersededBy: null, fadeLeft: 0, weight: mag === 0 ? 0 : 1,
      deferLeft: this.cfg.deferBudget,
    });
    if (mag === 0) { const r = this.sources[this.sources.length - 1]; r.status = 'cancelled'; r.cancelReason = 'zero-weight'; }
    return { ok: true, reason: 'ok' };
  }

  cancelSource(sourceId: string, reason = 'cancelled'): { ok: boolean; reason: string } {
    const r = this.sources.find((x) => x.sourceId === sourceId);
    if (!r) return { ok: false, reason: 'not-found' };
    if (r.status !== 'active' && r.status !== 'registered') return { ok: false, reason: 'not-active' };
    if (r.weight <= 0 || this.cfg.fadeSteps <= 0) { r.status = 'cancelled'; r.weight = 0; }
    else { r.status = 'fading'; r.fadeLeft = this.cfg.fadeSteps; }
    r.cancelReason = reason; return { ok: true, reason: 'ok' };
  }

  setGuard(dir: Vec2, mag: number, step: number): { ok: boolean; reason: string } {
    if (this.guardId) return { ok: false, reason: 'guard-already-registered' };
    const id = 'guard-' + this.runId;
    const r = this.registerSource({ sourceId: id, type: 'guard', dir, mag, ttlSteps: 100000, step });
    if (r.ok) this.guardId = id;
    return r;
  }
  clearGuard(): void { if (this.guardId) { this.cancelSource(this.guardId, 'guard-clear'); this.guardId = null; } }

  // 顺延：来源存活超 ttl 时消耗有限预算，预算耗尽强制过期（不无限顺延）
  private ageSources(): void {
    for (const r of this.sources) {
      if (r.status === 'active') {
        r.age++;
        if (r.age > r.ttlSteps) {
          if (r.deferLeft > 0 && r.type === 'continuous') r.deferLeft--;
          else { r.status = 'expired'; r.cancelReason = 'ttl'; r.weight = 0; }
        }
      } else if (r.status === 'fading') {
        r.fadeLeft--; r.weight = Math.max(0, r.fadeLeft / this.cfg.fadeSteps);
        if (r.fadeLeft <= 0) { r.status = 'completed'; r.weight = 0; }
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
      seq: ++this.seq, runId: this.runId, configVersion: this.configVersion,
      physicsStep: input.physicsStep, intent: this.intent, target, output: out,
      writerId: 'cprime-controller', contributions, externalNet: net, capApplied,
      complete: true, failReason: null,
    };
    this.ledger.push(entry);
    return entry;
  }

  summary(): { entries: number; sources: number; terminal: number } {
    return { entries: this.ledger.length, sources: this.sources.length,
      terminal: this.sources.filter((s) => ['superseded', 'cancelled', 'expired', 'completed'].includes(s.status)).length };
  }
}

// 字段级账本核验主入口：缺字段不跳过、逐源终态、summary 一致、贡献可复算
export function validateLedger(entries: LedgerEntry[], sources: SourceRecord[],
  summary: { entries: number; sources: number; terminal: number }): { complete: boolean; reasons: string[] } {
  const reasons: string[] = [];
  if (!Array.isArray(entries) || !Array.isArray(sources) || !summary) return { complete: false, reasons: ['missing-input'] };
  if (summary.entries !== entries.length) reasons.push('summary-entries');
  if (summary.sources !== sources.length) reasons.push('summary-sources');
  const seenStep = new Set<number>(); let prevSeq = 0;
  for (const e of entries) {
    if (!e || !e.runId || !e.configVersion || !Number.isFinite(e.physicsStep) || !e.writerId || !finite2(e.target) || !finite2(e.output) || !finite2(e.externalNet))
      { reasons.push('entry-fields'); continue; }
    if (e.seq !== prevSeq + 1) reasons.push('seq-gap'); prevSeq = e.seq;
    if (seenStep.has(e.physicsStep)) reasons.push('duplicate-step'); seenStep.add(e.physicsStep);
    let sx = 0, sy = 0;
    for (const c of e.contributions ?? []) {
      if (!c.sourceId || !finite2(c.vec)) reasons.push('contribution-fields');
      else { sx += c.vec.x; sy += c.vec.y; }
    }
    const rx = Math.abs(sx) < 1e-4 && Math.abs(sy) < 1e-4 ? 0 : sx;
    const ry = Math.abs(sx) < 1e-4 && Math.abs(sy) < 1e-4 ? 0 : sy;
    if (Math.abs(rx - e.externalNet.x) > 1e-9 || Math.abs(ry - e.externalNet.y) > 1e-9) reasons.push('contribution-recompute');
  }
  const ids = new Set<string>();
  for (const s of sources) {
    if (!s || !s.sourceId || !s.runId || !s.configVersion || !Number.isFinite(s.mag)) { reasons.push('source-fields'); continue; }
    if (ids.has(s.sourceId)) reasons.push('duplicate-sourceId'); ids.add(s.sourceId);
    if (!['superseded', 'cancelled', 'expired', 'completed'].includes(s.status)) reasons.push('source-no-terminal:' + s.sourceId);
    if (s.status === 'superseded' && (!s.supersededBy || !sources.some((x) => x.sourceId === s.supersededBy)))
      reasons.push('supersededBy-missing:' + s.sourceId);
  }
  if (summary.terminal !== sources.filter((s) => ['superseded', 'cancelled', 'expired', 'completed'].includes(s?.status)).length)
    reasons.push('summary-terminal');
  return { complete: reasons.length === 0, reasons };
}
