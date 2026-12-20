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
export interface ActionTransition { seq: number; from: IntentState; to: IntentState; physicsStep: number; reason: string; stateStartStep: number }
export interface ActionSnapshot {
  physicsStep: number; state: IntentState;
  lockedDir: Vec2 | null; dirSource: 'joystick' | 'facing' | null;
  burstStartStep: number | null; recoverStartStep: number | null;
  recover: { velocityEpsilon: number; convergeSteps: number; maxSteps: number } | null;
  stateStartStep: number; cooldownReady: boolean; transitionSeq: number;
  lastTransition: ActionTransition | null;
}
// M6 pending 归 ActionManager（FIX-002 问题1）：Fixture 只传输入与 Guard 状态反馈、
// 执行本模块产出的命令，不再自实现 pending 业务状态机。
export interface BraceGuardStatus { activeGuardId: string | null; fadingGuardId: string | null; lastTerminalStep: number | null }
export type BraceCommand =
  | { type: 'register-guard'; dir: Vec2; strength: number }
  | { type: 'update-guard-direction'; dir: Vec2 }
  | { type: 'set-guard-direction-valid'; valid: boolean }
  | { type: 'clear-guard' };
export const GUARD_STRENGTH_BASELINE = 4; // 既有测试基线，本轮不调整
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
  transitions: ActionTransition[] = [];
  private stateStartStep = 0;
  private cooldownReady = true;
  // M6 pending 状态（唯一权威在本模块）
  bracePending: { sinceStep: number; latestValidDir: Vec2 | null } | null = null;
  private braceHeld = false;
  private transition(to: IntentState, step: number, reason: string): void {
    const from = this.state; this.state = to; this.stateStartStep = step;
    this.transitions.push({ seq: this.transitions.length + 1, from, to, physicsStep: step, reason, stateStartStep: step });
  }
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
    this.cooldownReady = !!opts.cooldownReady;
    if (!opts.cooldownReady) return reject('cooldown');
    const joy = finite2(opts.joystick) ? norm(opts.joystick) : null;
    const face = finite2(opts.facing) ? norm(opts.facing) : null;
    const dir = joy ?? face;
    if (!dir) return reject('no-valid-direction');
    this.lockedDir = dir; this.dirSource = joy ? 'joystick' : 'facing';
    this.burstStartStep = step; this.recoverStartStep = null; this.pendingRecoverExit = null;
    this.transition('Burst', step, 'burst-start');
    this.emit('burst-start', step, { lockedDir: { ...dir }, dirSource: this.dirSource });
    return { ok: true, reason: 'ok' };
  }
  tryBrace(step: number): { ok: boolean; reason: string } {
    if (this.state === 'Burst') { this.emit('brace-rejected', step, { reason: 'burst-brace-mutex' }); return { ok: false, reason: 'burst-brace-mutex' }; }
    if (this.state === 'Recover') { this.emit('brace-rejected', step, { reason: 'recover-brace-mutex' }); return { ok: false, reason: 'recover-brace-mutex' }; }
    if (this.state === 'Brace') return { ok: false, reason: 'brace-already-active' };
    this.transition('Brace', step, 'brace-start'); this.emit('brace-start', step); return { ok: true, reason: 'ok' };
  }
  releaseBrace(step: number): { ok: boolean; reason: string } {
    if (this.state !== 'Brace') return { ok: false, reason: 'not-bracing' };
    this.transition('Move', step, 'brace-end'); this.emit('brace-end', step); return { ok: true, reason: 'ok' };
  }
  // C′ 反馈只是谓词：本步记录，下一物理步 snapshot 才确认 Recover→Move，
  // 避免同一步既 Recover 又 Move 双重状态。
  feedback(step: number, fb: { converged?: boolean; timeout?: boolean }): boolean {
    if (this.state !== 'Recover' || this.pendingRecoverExit) return false;
    if (step !== this.lastSnapshotStep) { this.emit('recover-feedback-rejected', step, { reason: 'feedback-step-mismatch', lastSnapshotStep: this.lastSnapshotStep }); return false; }
    if (fb.converged) { this.pendingRecoverExit = { reason: 'converged', feedbackStep: step }; this.emit('recover-converged-feedback', step); return true; }
    if (fb.timeout) { this.pendingRecoverExit = { reason: 'timeout', feedbackStep: step }; this.emit('recover-timeout-feedback', step); return true; }
    return false;
  }
  setCooldownReady(ready: boolean): void { this.cooldownReady = !!ready; }
  // M6 犟住驱动（pre-step，唯一权威）：输入=玩家 held/dir + C′ Guard 状态反馈；
  // 输出=命令列表，Fixture 只执行命令。fading 再按只登记 pending；回中 latestValidDir
  // 置空继续等待；松开取消；旧 Guard terminal 后 T+1 且仍按住+有效方向才 register。
  updateBrace(step: number, input: { held: boolean; dir: Vec2 | null }, guard: BraceGuardStatus): BraceCommand[] {
    const cmds: BraceCommand[] = [];
    const dir = finite2(input.dir) ? norm(input.dir) : null;
    if (!input.held) {
      if (this.bracePending) { this.emit('pending-cancel', step, { reason: 'released' }); this.bracePending = null; }
      if (guard.activeGuardId) cmds.push({ type: 'clear-guard' });
      if (this.braceHeld && this.state === 'Brace') this.transition('Move', step, 'brace-release');
      this.braceHeld = false;
      return cmds;
    }
    if (this.state === 'Burst' || this.state === 'Recover') {
      this.emit('brace-rejected', step, { reason: this.state === 'Burst' ? 'burst-brace-mutex' : 'recover-brace-mutex' });
      return cmds;
    }
    if (!this.braceHeld && this.state === 'Move') this.transition('Brace', step, 'brace-hold');
    this.braceHeld = true;
    if (guard.activeGuardId) {
      if (dir) cmds.push({ type: 'update-guard-direction', dir });
      else cmds.push({ type: 'set-guard-direction-valid', valid: false });
      return cmds;
    }
    if (guard.fadingGuardId) {
      if (!this.bracePending) {
        this.bracePending = { sinceStep: step, latestValidDir: dir };
        this.emit('pending-create', step, { fadingGuardId: guard.fadingGuardId });
      } else if (dir) {
        this.bracePending.latestValidDir = dir;
        this.emit('pending-direction-update', step, { dir: { ...dir } });
      } else if (this.bracePending.latestValidDir) {
        this.bracePending.latestValidDir = null;
        this.emit('pending-direction-invalid', step, { reason: 'joystick-centered' });
      }
      return cmds;
    }
    // 无 active/fading
    if (this.bracePending) {
      const available = guard.lastTerminalStep !== null ? guard.lastTerminalStep + 1 : step;
      if (!dir) { // 当前回中：清最新方向继续等待，不用旧方向激活
        if (this.bracePending.latestValidDir) {
          this.bracePending.latestValidDir = null;
          this.emit('pending-direction-invalid', step, { reason: 'joystick-centered' });
        }
        return cmds;
      }
      this.bracePending.latestValidDir = dir;
      if (step < available) return cmds; // terminal 当步不激活，T+1 才允许
      const useDir = dir;
      cmds.push({ type: 'register-guard', dir: useDir, strength: GUARD_STRENGTH_BASELINE });
      this.emit('pending-activate', step, { dir: { ...useDir } });
      this.bracePending = null;
      return cmds;
    }
    if (dir) {
      cmds.push({ type: 'register-guard', dir, strength: GUARD_STRENGTH_BASELINE });
      this.emit('brace-register', step, { dir: { ...dir } });
    }
    return cmds;
  }
  snapshot(step: number): ActionSnapshot {
    if (!Number.isInteger(step) || step <= this.lastSnapshotStep) throw new Error('action-snapshot-step-not-increasing');
    this.lastSnapshotStep = step;
    if (this.state === 'Recover' && this.pendingRecoverExit && step > this.pendingRecoverExit.feedbackStep) {
      this.emit('recover-exit', step, { reason: this.pendingRecoverExit.reason, feedbackStep: this.pendingRecoverExit.feedbackStep });
      this.transition('Move', step, 'recover-exit-' + this.pendingRecoverExit.reason); this.pendingRecoverExit = null;
      this.lockedDir = null; this.dirSource = null; this.burstStartStep = null; this.recoverStartStep = null;
    }
    if (this.state === 'Burst' && this.burstStartStep !== null && step - this.burstStartStep >= this.cfg.burstMaxSteps) {
      this.transition('Recover', step, 'burst-max-steps'); this.recoverStartStep = step;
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
      stateStartStep: this.stateStartStep, cooldownReady: this.cooldownReady,
      transitionSeq: this.transitions.length,
      lastTransition: this.transitions.length ? { ...this.transitions[this.transitions.length - 1] } : null,
    };
    return Object.freeze(snap);
  }
}
