// FixtureCPrimeAdapter — C′单独E2隔离接入（YLJ-CPRIME-E2-001）
// 独立分支：只调用 MotionCPrime，不调用 MotionA/MotionB/L1Core，不改夹具核心。
// 映射固化：夹具水平面 (x,z) -> C′ 2D (x,y:=z)，同号不翻转；vy 独立透传，
// 适配器不覆写 vy、不做摩擦/阻力代偿。积分：半隐式欧拉 v+=output*dt 后 pos+=v*dt，
// dt 固化 1/60（非此值拒绝，防数值漂移）。E2 Node 自动化，非 Creator/Bullet。
import { MotionCPrime, validateLedger, type Vec2 } from './MotionCPrime.ts';
export const FIXTURE_DT = 1 / 60;
export interface Vec3 { x: number; y: number; z: number }
export interface FixtureStepRecord {
  branch: 'CPrime'; runId: string; physicsStep: number; dt: number;
  input: Vec2; velReal: Vec3; target: Vec2; err: Vec2; output: Vec2;
  intent: string; externalNet: Vec2; writerId: string;
  guardStates: { guardId: string; state: string; weight: number }[];
  velAfter: Vec3; posAfter: Vec3;
}
export function createFixtureBranch(name: string, runId: string, configVersion: string): FixtureCPrimeAdapter {
  if (name !== 'CPrime') throw new Error('unknown-fixture-branch:' + name);
  return new FixtureCPrimeAdapter(runId, configVersion);
}
export class FixtureCPrimeAdapter {
  readonly branch = 'CPrime' as const;
  readonly controller: MotionCPrime;
  records: FixtureStepRecord[] = [];
  pos: Vec3 = { x: 0, y: 0, z: 0 };
  private expectedStep: number | null = null;
  constructor(runId: string, configVersion: string) { this.controller = new MotionCPrime(runId, configVersion); }
  step(a: { physicsStep: number; input: Vec2; velReal: Vec3; dt?: number }): FixtureStepRecord {
    const dt = a.dt ?? FIXTURE_DT;
    if (dt !== FIXTURE_DT) throw new Error('dt-not-fixed:' + dt);
    if (!Number.isInteger(a.physicsStep)) throw new Error('step-not-integer');
    if (this.expectedStep !== null && a.physicsStep !== this.expectedStep)
      throw new Error(`step-not-consecutive:expected=${this.expectedStep},got=${a.physicsStep}`);
    if (![a.velReal.x, a.velReal.y, a.velReal.z, a.input.x, a.input.y].every(Number.isFinite))
      throw new Error('nonfinite-input');
    const e = this.controller.step({ physicsStep: a.physicsStep, inputVec: a.input,
      velReal: { x: a.velReal.x, y: a.velReal.z } });
    const velAfter: Vec3 = { x: a.velReal.x + e.output.x * dt, y: a.velReal.y, z: a.velReal.z + e.output.y * dt };
    this.pos = { x: this.pos.x + velAfter.x * dt, y: this.pos.y + velAfter.y * dt, z: this.pos.z + velAfter.z * dt };
    const rec: FixtureStepRecord = { branch: 'CPrime', runId: this.controller.runId,
      physicsStep: a.physicsStep, dt, input: { ...a.input }, velReal: { ...a.velReal },
      target: e.target, err: { x: e.target.x - a.velReal.x, y: e.target.y - a.velReal.z },
      output: e.output, intent: e.intent, externalNet: e.externalNet, writerId: e.writerId,
      guardStates: this.controller.guards.map(g => ({ guardId: g.guardId, state: g.state, weight: g.weight })),
      velAfter, posAfter: { ...this.pos } };
    this.records.push(rec); this.expectedStep = a.physicsStep + 1; return rec;
  }
  validateRun(): { complete: boolean; reasons: string[] } {
    return validateRunRecords(this.records, this.controller);
  }
}
export function validateRunRecords(records: FixtureStepRecord[], c: MotionCPrime): { complete: boolean; reasons: string[] } {
  const reasons: string[] = [];
  if (!Array.isArray(records) || records.length === 0) reasons.push('records-empty');
  records.forEach((r, i) => {
    if (r.branch !== 'CPrime') reasons.push(`branch-mismatch@${i}`);
    if (r.runId !== c.runId) reasons.push(`runId-mismatch@${i}`);
    if (r.writerId !== 'cprime-controller') reasons.push(`writer-mismatch@${i}`);
    if (r.dt !== FIXTURE_DT) reasons.push(`dt-mismatch@${i}`);
    if (i > 0 && r.physicsStep !== records[i - 1].physicsStep + 1) reasons.push(`step-gap@${i}`);
    const e = c.ledger[i];
    if (!e || e.physicsStep !== r.physicsStep) { reasons.push(`ledger-step-mismatch@${i}`); return; }
    if (JSON.stringify(e.target) !== JSON.stringify(r.target)) reasons.push(`target-tamper@${i}`);
    if (JSON.stringify(e.output) !== JSON.stringify(r.output)) reasons.push(`output-tamper@${i}`);
    if (Math.abs(r.err.x - (r.target.x - r.velReal.x)) > 1e-12 ||
        Math.abs(r.err.y - (r.target.y - r.velReal.z)) > 1e-12) reasons.push(`err-mismatch@${i}`);
    if (Math.abs(r.velAfter.x - (r.velReal.x + r.output.x * r.dt)) > 1e-12 ||
        Math.abs(r.velAfter.z - (r.velReal.z + r.output.y * r.dt)) > 1e-12 ||
        r.velAfter.y !== r.velReal.y) reasons.push(`integration-mismatch@${i}`);
  });
  if (records.length !== c.ledger.length) reasons.push('ledger-length-mismatch');
  const led = validateLedger(c.ledger, c.sources, c.summary(), c.eventBundle());
  if (!led.complete) reasons.push('ledger-incomplete:' + led.reasons.join(','));
  return { complete: reasons.length === 0, reasons };
}
