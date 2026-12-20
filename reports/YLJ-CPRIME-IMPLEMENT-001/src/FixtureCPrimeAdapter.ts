// FixtureCPrimeAdapter — C′单独E2隔离接入（YLJ-CPRIME-E2-001）+ 报告78记录完整性修正（YLJ-CPRIME-E2-FIX-001）
// 独立分支：只调用 MotionCPrime，不调用 MotionA/MotionB/L1Core，不改夹具核心。
// 映射固化：夹具水平面 (x,z) -> C′ 2D (x,y:=z)，同号不翻转；vy 独立透传，
// 适配器不覆写 vy、不做摩擦/阻力代偿。积分：半隐式欧拉 v+=output*dt 后 pos+=v*dt，
// dt 固化 1/60（非此值拒绝，防数值漂移）。E2 Node 自动化，非 Creator/Bullet。
// 报告78：每步先由真实接入数据（原始 input/velReal、controller ledger entry、
// guard 步后快照、积分结果）深拷贝生成 private shadow 独立预期记录，再生成公开
// records；shadow 不由公开记录反推。validate 逐字段比对六字段+身份/步序/数量，
// 并与 ledger intent/externalNet 交叉、posAfter 链式重算（首步基准 initialPos）。
// shadow 为 E2 运行内一致性证据，非真实持久化/独立存储/防篡改审计。
import { MotionCPrime, validateLedger, type Vec2, type ActionSnapshotLike, type SupportSnapshotLike } from './MotionCPrime.ts';
export const GUARD_STRENGTH_BASELINE = 4; // 既有测试基线，本轮不调整
export interface BraceInput { held: boolean; dir: Vec2 | null }
export const FIXTURE_DT = 1 / 60;
export interface Vec3 { x: number; y: number; z: number }
export interface FixtureStepRecord {
  branch: 'CPrime'; runId: string; configVersion: string; epochId: string;
  seq: number; physicsStep: number; dt: number;
  input: Vec2; velReal: Vec3; target: Vec2; err: Vec2; output: Vec2;
  intent: string; externalNet: Vec2; writerId: string;
  guardStates: { guardId: string; state: string; weight: number; direction: Vec2; directionValid: boolean }[];
  actionState?: string; supportValid?: boolean; supportVel?: Vec2; relativeVel?: Vec2;
  recoverConverged?: boolean; recoverTimeout?: boolean;
  velAfter: Vec3; posAfter: Vec3;
}
export type ShadowRecord = FixtureStepRecord;
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const eq2 = (a: Vec2, b: Vec2) => !!a && !!b && Math.abs(a.x - b.x) <= 1e-12 && Math.abs(a.y - b.y) <= 1e-12;
const eq3 = (a: Vec3, b: Vec3) => !!a && !!b && Math.abs(a.x - b.x) <= 1e-12 && Math.abs(a.y - b.y) <= 1e-12 && Math.abs(a.z - b.z) <= 1e-12;
export function createFixtureBranch(name: string, runId: string, configVersion: string): FixtureCPrimeAdapter {
  if (name !== 'CPrime') throw new Error('unknown-fixture-branch:' + name);
  return new FixtureCPrimeAdapter(runId, configVersion);
}
export class FixtureCPrimeAdapter {
  readonly branch = 'CPrime' as const;
  readonly controller: MotionCPrime;
  records: FixtureStepRecord[] = [];
  pos: Vec3 = { x: 0, y: 0, z: 0 };
  private readonly initialPos: Vec3 = { x: 0, y: 0, z: 0 };
  private shadow: ShadowRecord[] = [];
  private expectedStep: number | null = null;
  braceEvents: { seq: number; type: string; physicsStep: number; data?: Record<string, unknown> }[] = [];
  private braceSeq = 0;
  private pending: { sinceStep: number; latestValidDir: Vec2 | null } | null = null;
  private pendingAvailableStep: number | null = null;
  private emitBrace(type: string, step: number, data?: Record<string, unknown>): void {
    this.braceEvents.push({ seq: ++this.braceSeq, type, physicsStep: step, data }); }
  // M6 犟住驱动（pre-step）：同 Guard 原地更新方向；fading 再按只记 pending，
  // 旧 Guard terminal 后 T+1 步且仍按住+有效方向才建新 Guard；禁 replaceGuard。
  private driveBrace(step: number, brace: BraceInput): void {
    const c = this.controller;
    const active = c.activeGuard();
    const fading = c.guards.find(g => g.state === 'fading');
    const dirOk = !!brace.dir && Number.isFinite(brace.dir.x) && Number.isFinite(brace.dir.y)
      && Math.hypot(brace.dir.x, brace.dir.y) > 0;
    if (!brace.held) {
      if (this.pending) { this.emitBrace('pending-cancel', step, { reason: 'released' }); this.pending = null; this.pendingAvailableStep = null; }
      if (active) { c.clearGuard(step); this.emitBrace('brace-release-clear', step, { guardId: active.guardId }); }
      return;
    }
    if (active) {
      if (dirOk) c.updateGuardDirection(brace.dir!, step);
      else c.setGuardDirectionValid(false, step);
      return;
    }
    if (fading) {
      if (!this.pending) { this.pending = { sinceStep: step, latestValidDir: dirOk ? { ...brace.dir! } : null };
        this.emitBrace('pending-create', step, { fadingGuardId: fading.guardId }); }
      else if (dirOk) { this.pending.latestValidDir = { ...brace.dir! };
        this.emitBrace('pending-direction-update', step, { dir: { ...brace.dir! } }); }
      return;
    }
    // 无 active/fading：pending 须等 terminal 后 T+1
    if (this.pending) {
      if (this.pendingAvailableStep === null) {
        const term = [...c.guards].reverse().find(g => g.endStep !== null);
        this.pendingAvailableStep = term ? term.endStep! + 1 : step;
      }
      if (step < this.pendingAvailableStep) return;
      if (!dirOk) return; // 回中保持 pending，不凭空造方向
      const r = c.setGuard(brace.dir!, GUARD_STRENGTH_BASELINE, step);
      this.emitBrace('pending-activate', step, { ok: r.ok, guardId: c.activeGuard()?.guardId ?? null });
      if (r.ok) { this.pending = null; this.pendingAvailableStep = null; }
      return;
    }
    if (dirOk) { const r = c.setGuard(brace.dir!, GUARD_STRENGTH_BASELINE, step);
      this.emitBrace('brace-register', step, { ok: r.ok, guardId: c.activeGuard()?.guardId ?? null }); }
  }
  constructor(runId: string, configVersion: string) { this.controller = new MotionCPrime(runId, configVersion); }
  step(a: { physicsStep: number; input: Vec2; velReal: Vec3; dt?: number; action?: ActionSnapshotLike; support?: SupportSnapshotLike; brace?: BraceInput }): FixtureStepRecord {
    const dt = a.dt ?? FIXTURE_DT;
    if (dt !== FIXTURE_DT) throw new Error('dt-not-fixed:' + dt);
    if (!Number.isInteger(a.physicsStep)) throw new Error('step-not-integer');
    if (this.expectedStep !== null && a.physicsStep !== this.expectedStep)
      throw new Error(`step-not-consecutive:expected=${this.expectedStep},got=${a.physicsStep}`);
    if (![a.velReal.x, a.velReal.y, a.velReal.z, a.input.x, a.input.y].every(Number.isFinite))
      throw new Error('nonfinite-input');
    // 步前抓原始接入数据（深拷贝，防调用方事后改引用污染）
    const rawInput = clone(a.input), rawVel = clone(a.velReal);
    if (a.brace) this.driveBrace(a.physicsStep, a.brace);
    const e = this.controller.step({ physicsStep: a.physicsStep, inputVec: clone(rawInput),
      velReal: { x: rawVel.x, y: rawVel.z }, action: a.action, support: a.support });
    const velAfter: Vec3 = { x: rawVel.x + e.output.x * dt, y: rawVel.y, z: rawVel.z + e.output.y * dt };
    const posAfter: Vec3 = { x: this.pos.x + velAfter.x * dt, y: this.pos.y + velAfter.y * dt, z: this.pos.z + velAfter.z * dt };
    // 步后立即冻结独立预期（ledger entry + guard 快照），在公开记录生成之前
    const shadow: ShadowRecord = Object.freeze(clone({
      branch: 'CPrime' as const, runId: this.controller.runId,
      configVersion: this.controller.configVersion, epochId: this.controller.epochId,
      seq: this.shadow.length + 1, physicsStep: a.physicsStep, dt,
      input: rawInput, velReal: rawVel, target: e.target,
      err: { x: e.target.x - rawVel.x, y: e.target.y - rawVel.z },
      output: e.output, intent: e.intent, externalNet: e.externalNet, writerId: e.writerId,
      guardStates: this.controller.guards.map(g => ({ guardId: g.guardId, state: g.state, weight: g.weight,
        direction: { ...g.direction }, directionValid: g.directionValid })),
      actionState: e.actionState, supportValid: e.supportValid, supportVel: e.supportVel,
      relativeVel: e.relativeVel, recoverConverged: e.recoverConverged, recoverTimeout: e.recoverTimeout,
      velAfter, posAfter,
    }));
    this.shadow.push(shadow);
    this.pos = clone(posAfter);
    const rec: FixtureStepRecord = clone(shadow);
    this.records.push(rec); this.expectedStep = a.physicsStep + 1; return rec;
  }
  validateRun(): { complete: boolean; reasons: string[] } {
    return validateRunRecords(this.records, this.controller, this.shadow, this.initialPos);
  }
}
export function validateRunRecords(records: FixtureStepRecord[], c: MotionCPrime,
  shadow?: ShadowRecord[], initialPos: Vec3 = { x: 0, y: 0, z: 0 }): { complete: boolean; reasons: string[] } {
  const reasons: string[] = [];
  if (!Array.isArray(records) || records.length === 0) reasons.push('records-empty');
  if (!Array.isArray(shadow) || shadow.length === 0) reasons.push('shadow-missing');
  else if (Array.isArray(records) && records.length !== shadow.length) reasons.push('shadow-length-mismatch');
  let prevPos = initialPos;
  (records ?? []).forEach((r, i) => {
    if (!r || typeof r !== 'object') { reasons.push(`record-malformed@${i}`); return; }
    if (r.branch !== 'CPrime') reasons.push(`branch-mismatch@${i}`);
    if (r.runId !== c.runId) reasons.push(`runId-mismatch@${i}`);
    if (r.configVersion !== c.configVersion) reasons.push(`configVersion-mismatch@${i}`);
    if (r.epochId !== c.epochId) reasons.push(`epochId-mismatch@${i}`);
    if (r.seq !== i + 1) reasons.push(`seq-mismatch@${i}`);
    if (r.writerId !== 'cprime-controller') reasons.push(`writer-mismatch@${i}`);
    if (r.dt !== FIXTURE_DT) reasons.push(`dt-mismatch@${i}`);
    if (i > 0 && r.physicsStep !== records[i - 1].physicsStep + 1) reasons.push(`step-gap@${i}`);
    // 独立预期逐字段比对（六字段 + target/output/err/velAfter）
    const s = shadow?.[i];
    if (s) {
      if (s.runId !== r.runId || s.configVersion !== r.configVersion || s.epochId !== r.epochId ||
          s.seq !== r.seq || s.physicsStep !== r.physicsStep) reasons.push(`shadow-identity-mismatch@${i}`);
      if (!eq2(r.input, s.input)) reasons.push(`input-tamper@${i}`);
      if (!eq3(r.velReal, s.velReal)) reasons.push(`velReal-tamper@${i}`);
      if (r.intent !== s.intent) reasons.push(`intent-tamper@${i}`);
      if (!eq2(r.externalNet, s.externalNet)) reasons.push(`externalNet-tamper@${i}`);
      const gs = r.guardStates, ss = s.guardStates;
      if (!Array.isArray(gs) || gs.length !== ss.length ||
          gs.some((g, j) => g.guardId !== ss[j].guardId || g.state !== ss[j].state ||
            Math.abs(g.weight - ss[j].weight) > 1e-12)) reasons.push(`guardStates-tamper@${i}`);
      if (!eq3(r.posAfter, s.posAfter)) reasons.push(`posAfter-tamper@${i}`);
      if (!eq2(r.target, s.target)) reasons.push(`target-tamper@${i}`);
      if (!eq2(r.output, s.output)) reasons.push(`output-tamper@${i}`);
      if (!eq2(r.err, s.err)) reasons.push(`err-tamper@${i}`);
      if (!eq3(r.velAfter, s.velAfter)) reasons.push(`velAfter-tamper@${i}`);
      // posAfter 链式重算：prevPos(首步=initialPos) + shadow.velAfter*dt
      const expPos = { x: prevPos.x + s.velAfter.x * s.dt, y: prevPos.y + s.velAfter.y * s.dt, z: prevPos.z + s.velAfter.z * s.dt };
      if (!eq3(s.posAfter, expPos)) reasons.push(`posAfter-chain-broken@${i}`);
      prevPos = s.posAfter;
    }
    const e = c.ledger[i];
    if (!e || e.physicsStep !== r.physicsStep) { reasons.push(`ledger-step-mismatch@${i}`); return; }
    if (e.runId !== r.runId || e.configVersion !== r.configVersion || e.epochId !== r.epochId)
      reasons.push(`ledger-identity-mismatch@${i}`);
    if (!eq2(e.target, r.target)) reasons.push(`ledger-target-mismatch@${i}`);
    if (!eq2(e.output, r.output)) reasons.push(`ledger-output-mismatch@${i}`);
    if (e.intent !== r.intent) reasons.push(`ledger-intent-mismatch@${i}`);
    if (!eq2(e.externalNet, r.externalNet)) reasons.push(`ledger-externalNet-mismatch@${i}`);
    if (Math.abs(r.err.x - (r.target.x - r.velReal.x)) > 1e-12 ||
        Math.abs(r.err.y - (r.target.y - r.velReal.z)) > 1e-12) reasons.push(`err-mismatch@${i}`);
    if (Math.abs(r.velAfter.x - (r.velReal.x + r.output.x * r.dt)) > 1e-12 ||
        Math.abs(r.velAfter.z - (r.velReal.z + r.output.y * r.dt)) > 1e-12 ||
        r.velAfter.y !== r.velReal.y) reasons.push(`integration-mismatch@${i}`);
  });
  if (Array.isArray(records) && records.length !== c.ledger.length) reasons.push('ledger-length-mismatch');
  const led = validateLedger(c.ledger, c.sources, c.summary(), c.eventBundle());
  if (!led.complete) reasons.push('ledger-incomplete:' + led.reasons.join(','));
  return { complete: reasons.length === 0, reasons };
}
