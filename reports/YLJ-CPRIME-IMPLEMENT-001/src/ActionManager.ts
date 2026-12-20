// ActionManager — 上层动作生命周期唯一权威（YLJ-CPRIME-M5M6-IMPLEMENT-001）
// 职责：Burst 开始/方向锁定/持续上限/转 Recover、Recover 退出确认转 Move、
// Burst/Recover/Brace 互斥、每物理步产出不可变 ActionSnapshot。
// MotionCPrime 只镜像快照算 target/output 并反馈 converged 谓词，不维护第二套生命周期。
// 数值（burstMaxSteps/recoverMaxSteps/velocityEpsilon/recoverConvergeSteps）待标定：
// 本模块不提供生产默认值，构造必须显式注入；测试注入须标记 testOnly:true。
// 真实 650ms 冷却计时归上层输入/动作管理层，本模块只接收 cooldownReady 布尔门控结果。
import type { Vec2, IntentState } from './MotionCPrime.ts';

export interface ActionConfig {
  burstMaxSteps: number; recoverMaxSteps: number;
  velocityEpsilon: number; recoverConvergeSteps: number;
  testOnly?: boolean;
}
export interface ActionSnapshot {
  physicsStep: number; state: IntentState;
  lockedDir: Vec2 | null; dirSource: 'joystick' | 'facing' | null;
  burstStartStep: number | null; recoverStartStep: number | null;
  recover: { velocityEpsilon: number; convergeSteps: number; maxSteps: number } | null;
}
export interface ActionEvent { seq: number; type: string; physicsStep: number; data?: Record<string, unknown> }

const finite2 = (v?: Vec2 | null): v is Vec2 => !!v && Number.isFinite(v.x) && Number.isFinite(v.y);
const norm = (v: Vec2): Vec2 | null => { const d = Math.hypot(v.x, v.y); return d > 0 && Number.isFinite(d) ? { x: v.x / d, y: v.y / d } : null; };

export class ActionManager {
  readonly cfg: ActionConfig;
  state: IntentState = 'Move';
  events: ActionEvent[] = [];
  private seq = 0;
  private lockedDir: Vec2 | null = null;
  private dirSource: 'joystick' | 'facing' | null = null;
  private burstStartStep: number | null = null;
  private recoverStartStep: number | null = null;
  private pendingRecoverExit: { reason: 'converged' | 'timeout'; feedbackStep: number } | null = null;
  private lastSnapshotStep = -1;
  constructor(cfg: ActionConfig) {
    if (!cfg || !Number.isInteger(cfg.burstMaxSteps) || cfg.burstMaxSteps <= 0
      || !Number.isInteger(cfg.recoverMaxSteps) || cfg.recoverMaxSteps <= 0
      || !Number.isFinite(cfg.velocityEpsilon) || cfg.velocityEpsilon < 0
      || !Number.isInteger(cfg.recoverConvergeSteps) || cfg.recoverConvergeSteps <= 0)
      throw new Error('action-config-invalid:explicit-params-required');
    this.cfg = { ...cfg };
  }
  private emit(type: string, step: number, data?: Record<string, unknown>): void {
    this.events.push({ seq: ++this.seq, type, physicsStep: step, data });
  }
  tryBurst(step: number, opts: { joystick?: Vec2 | null; facing?: Vec2 | null; grounded?: boolean; cooldownReady?: boolean }): { ok: boolean; reason: string } {
    const reject = (reason: string) => { this.emit('burst-rejected', step, { reason, state: this.state }); return { ok: false, reason }; };
    if (this.state === 'Burst') return reject('burst-already-active');
    if (this.state === 'Recover') return reject('recover-no-burst');
    if (this.state === 'Brace') return reject('brace-must-release-first');
    if (!opts.grounded) return reject('air-burst-forbidden');
    if (!opts.cooldownReady) return reject('cooldown');
    const joy = finite2(opts.joystick) ? norm(opts.joystick) : null;
    const face = finite2(opts.facing) ? norm(opts.facing) : null;
    const dir = joy ?? face;
    if (!dir) return reject('no-valid-direction');
    this.lockedDir = dir; this.dirSource = joy ? 'joystick' : 'facing';
    this.burstStartStep = step; this.recoverStartStep = null; this.pendingRecoverExit = null;
    this.state = 'Burst';
    this.emit('burst-start', step, { lockedDir: { ...dir }, dirSource: this.dirSource });
    return { ok: true, reason: 'ok' };
  }
  tryBrace(step: number): { ok: boolean; reason: string } {
    if (this.state === 'Burst') { this.emit('brace-rejected', step, { reason: 'burst-brace-mutex' }); return { ok: false, reason: 'burst-brace-mutex' }; }
    if (this.state === 'Recover') { this.emit('brace-rejected', step, { reason: 'recover-brace-mutex' }); return { ok: false, reason: 'recover-brace-mutex' }; }
    if (this.state === 'Brace') return { ok: false, reason: 'brace-already-active' };
    this.state = 'Brace'; this.emit('brace-start', step); return { ok: true, reason: 'ok' };
  }
  releaseBrace(step: number): { ok: boolean; reason: string } {
    if (this.state !== 'Brace') return { ok: false, reason: 'not-bracing' };
    this.state = 'Move'; this.emit('brace-end', step); return { ok: true, reason: 'ok' };
  }
  // C′ 反馈只是谓词：本步记录，下一物理步 snapshot 才确认 Recover→Move，
  // 避免同一步既 Recover 又 Move 双重状态。
  feedback(step: number, fb: { converged?: boolean; timeout?: boolean }): void {
    if (this.state !== 'Recover' || this.pendingRecoverExit) return;
    if (fb.converged) { this.pendingRecoverExit = { reason: 'converged', feedbackStep: step }; this.emit('recover-converged-feedback', step); }
    else if (fb.timeout) { this.pendingRecoverExit = { reason: 'timeout', feedbackStep: step }; this.emit('recover-timeout-feedback', step); }
  }
  snapshot(step: number): ActionSnapshot {
    if (!Number.isInteger(step) || step <= this.lastSnapshotStep) throw new Error('action-snapshot-step-not-increasing');
    this.lastSnapshotStep = step;
    if (this.state === 'Recover' && this.pendingRecoverExit && step > this.pendingRecoverExit.feedbackStep) {
      this.emit('recover-exit', step, { reason: this.pendingRecoverExit.reason, feedbackStep: this.pendingRecoverExit.feedbackStep });
      this.state = 'Move'; this.pendingRecoverExit = null;
      this.lockedDir = null; this.dirSource = null; this.burstStartStep = null; this.recoverStartStep = null;
    }
    if (this.state === 'Burst' && this.burstStartStep !== null && step - this.burstStartStep >= this.cfg.burstMaxSteps) {
      this.state = 'Recover'; this.recoverStartStep = step;
      this.emit('burst-end', step, { reason: 'burst-max-steps', burstStartStep: this.burstStartStep });
      this.emit('recover-start', step, { lockedDir: this.lockedDir ? { ...this.lockedDir } : null });
    }
    const snap: ActionSnapshot = {
      physicsStep: step, state: this.state,
      lockedDir: this.lockedDir ? { ...this.lockedDir } : null, dirSource: this.dirSource,
      burstStartStep: this.burstStartStep, recoverStartStep: this.recoverStartStep,
      recover: this.state === 'Recover'
        ? { velocityEpsilon: this.cfg.velocityEpsilon, convergeSteps: this.cfg.recoverConvergeSteps, maxSteps: this.cfg.recoverMaxSteps }
        : null,
    };
    return Object.freeze(snap);
  }
}
