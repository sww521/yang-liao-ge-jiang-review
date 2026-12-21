// PrepDriver — Creator/Bullet 隔离实测的纯逻辑步进编排（YLJ-CPRIME-E3-PREP-001）
// 不 import 'cc'：物理读写经 PhysicsPort 注入，Node E2 可测编排逻辑；
// Creator 侧由 CocosBulletCPrimeAdapter 提供真实 Bullet 实现。E2 通过 ≠ Creator 实测。
// 时序（报告102）：读输入 → tryBurst/updateBrace（同一步 snapshot 前）→
// Support pre-step 快照（callbackStep<supportPhysicsStep）→ ActionSnapshot →
// 读真实速度（世界系）→ MotionCPrime.step → Recover 反馈 → 唯一 applyForce →
// 平台驱动 → 物理求解（接触回调在此期间登记，callbackStep=本步）。
import { ActionManager } from '../core/ActionManager.ts';
import { MotionCPrime, validateLedger } from '../core/MotionCPrime.ts';
import { SupportContactAdapter, validateContactLedger, validateSupportReplay } from '../core/SupportContactAdapter.ts';
import { MotionB } from './MotionB.ts'; // 历史B原始实现逐字节迁入（FIXTURE-001阻断1）

export interface Vec3Like { x: number; y: number; z: number }
export interface PhysicsPort {
  readVelocity(): Vec3Like;              // Rigidbody 真实世界系速度
  readPosition(): Vec3Like;
  applyForce(f: Vec3Like, step: number): void; // 唯一控制输出写入点；step=本物理步（FIX-002 真实计数归属）
  // 真实刚体冲量口（FIXTURE-001阻断3）：Creator侧 charRb.applyImpulse(J=m*dv)，记录前后速度/质量/次数
  applyImpulse?(imp: { dir: { x: number; y: number }; dv: number; kind: string }, step: number): void;
  readMass?(): number;
  drivePlatform(step: number): void;     // 平台运动学驱动（求解前）
  stepPhysics(step: number): void;       // Bullet 求解一步；接触回调在此期间触发
}
export interface StepInput {
  move: { x: number; y: number };        // 左摇杆（y:=世界 z）
  burst?: boolean;
  braceHeld?: boolean;
  braceDir?: { x: number; y: number } | null;
  facing?: { x: number; y: number } | null;
  cooldownReady?: boolean; // 输入驱动布尔门控（缺省true兼容旧场景；非真实650ms）
  jump?: boolean;
  impulse?: { dir: { x: number; y: number }; dv: number } | null;
}
export const TEST_ONLY_ACTION_CFG = { burstMaxSteps: 5, recoverMaxSteps: 10, velocityEpsilon: 0.1, recoverConvergeSteps: 3, testOnly: true };
export const CHAR_MASS = 5; // 既有夹具基线（FixtureMain FIXED.mass）

// FIX-002：真实 Rigidbody.applyForce 逐歩账本汇总（纯函数，Creator 适配层与 Node E2 共用）。
// calls 为真实 API 执行后记录的 {physicsStep} 列表；期望步域 1..endStep（含 drain 步）。
// 重复/漏调用如实列出，不补齐、不伪装 PASS。
export function summarizeApplyForce(calls: { physicsStep: number }[], endStep: number) {
  const count = new Map<number, number>();
  for (const c of calls) count.set(c.physicsStep, (count.get(c.physicsStep) ?? 0) + 1);
  const duplicateSteps: number[] = [], missingSteps: number[] = [];
  for (let s = 1; s <= endStep; s++) {
    const n = count.get(s) ?? 0;
    if (n === 0) missingSteps.push(s); else if (n > 1) duplicateSteps.push(s);
  }
  return { total: calls.length, endStep, duplicateSteps, missingSteps,
    ok: duplicateSteps.length === 0 && missingSteps.length === 0 && calls.length === endStep };
}

export class PrepDriver {
  readonly am: ActionManager;
  readonly cp: MotionCPrime;
  readonly support: SupportContactAdapter;
  readonly snapshots: unknown[] = [];
  readonly lines: string[] = [];
  failed: string | null = null;
  readonly architecture: 'B' | 'CPrime';
  readonly scenario: string; // FIX-001：逐歩日志场景归属（正式/准备场景均必填）
  private motionB = new MotionB();
  // RETEST-009 B分支Recover夹具状态（报告124 §6.2）：计数/起点/单发守卫，
  // 离开Recover即清理，不跨轮继承（每轮新PrepDriver亦天然隔离）。
  private recoverConvergeCount = 0;
  private recoverStartSeen: number | null = null;
  private recoverFeedbackSentFor: number | null = null;
  // grounded 真实接触证据（FIXTURE-001阻断5）：上一 pre-step SupportSnapshot，
  // 含 contactState/normal/platformId/步号，不再是裸布尔代理。
  private groundedEvidence: { grounded: boolean; supportValid: boolean;
    contactState: string; normalY: number | null; platformId: string | null;
    snapshotStep: number | null; reason: string } =
    { grounded: false, supportValid: false, contactState: 'none', normalY: null,
      platformId: null, snapshotStep: null, reason: 'no-snapshot-yet' };
  readonly runId: string; readonly configVersion: string;
  private port: PhysicsPort; private emit: (o: unknown) => void;
  constructor(runId: string, configVersion: string,
    registry: ConstructorParameters<typeof SupportContactAdapter>[0],
    port: PhysicsPort, emit: (o: unknown) => void,
    opts?: { architecture?: 'B' | 'CPrime'; scenario?: string }) {
    this.architecture = opts?.architecture ?? 'CPrime';
    this.scenario = opts?.scenario ?? 'unspecified';
    this.runId = runId; this.configVersion = configVersion; this.port = port; this.emit = emit;
    this.am = new ActionManager({ ...TEST_ONLY_ACTION_CFG });
    this.cp = new MotionCPrime(runId, configVersion);
    this.support = new SupportContactAdapter(registry,
      { runId, epochId: runId + ':epoch1', configVersion });
  }
  private guardStatus() {
    const fading = this.cp.guards.find(g => g.state === 'fading');
    const terminal = [...this.cp.guards].reverse().find(g => g.endStep !== null);
    return { activeGuardId: this.cp.activeGuard()?.guardId ?? null,
      fadingGuardId: fading?.guardId ?? null, lastTerminalStep: terminal?.endStep ?? null };
  }
  step(s: number, input: StepInput): void {
    if (this.failed) throw new Error('run-sealed:' + this.failed);
    try {
      // 1 输入 → ActionManager（唯一生命周期权威；tryBurst/updateBrace 在 snapshot 前）
      const burstResult = input.burst ? this.am.tryBurst(s, { joystick: input.move,
        facing: input.facing ?? null, grounded: this.groundedEvidence.grounded,
        cooldownReady: input.cooldownReady ?? true }) : null; // 布尔门控由输入驱动；650ms真实计时仍UNVERIFIED
      const cmds = this.am.updateBrace(s,
        { held: !!input.braceHeld, dir: input.braceDir ?? null }, this.guardStatus());
      for (const c of cmds) {
        if (c.type === 'register-guard') this.cp.setGuard(c.dir, c.strength, s);
        else if (c.type === 'update-guard-direction') this.cp.updateGuardDirection(c.dir, s);
        else if (c.type === 'set-guard-direction-valid') this.cp.setGuardDirectionValid(c.valid, s);
        else if (c.type === 'clear-guard') this.cp.clearGuard(s);
      }
      // 2 Support pre-step 快照 + ActionSnapshot
      const sup = this.support.snapshotFor(s);
      this.snapshots.push(sup);
      this.groundedEvidence = { grounded: sup.supportValid && (sup.contactNormal?.y ?? 0) > 0,
        supportValid: sup.supportValid, contactState: sup.contactState,
        normalY: sup.contactNormal?.y ?? null, platformId: sup.platformId,
        snapshotStep: s, reason: sup.reason };
      const action = this.am.snapshot(s);
      // 3 外部冲量/跳跃：真实刚体冲量口，输出计算前注入使本步可见（Gemini参谋采纳）
      // 外部冲量同条件直加 dv（报告79预登记/99：B impulseMask=0.85 未启用，登记架构差异，
      // 不经 MotionB.onImpulse 折减；启用将破坏 B/C′ 同刺激对照，见报告120 FIX-001 说明）
      if (input.impulse) { if (!this.port.applyImpulse) throw new Error('impulse-port-missing');
        this.port.applyImpulse({ ...input.impulse, kind: 'external' }, s); }
      if (input.jump && this.groundedEvidence.grounded) {
        if (!this.port.applyImpulse) throw new Error('impulse-port-missing');
        this.port.applyImpulse({ dir: { x: 0, y: 0 }, dv: 5.6, kind: 'jump' }, s); }
      // 4 真实速度（世界系，不预减 supportVel）→ 架构唯一输出
      const v = this.port.readVelocity();
      let entry: any; let force: Vec3Like;
      if (this.architecture === 'B') {
        // B原始实现：stepForce 阻尼力；Burst delta-v 经真实冲量口（不用setLinearVelocity）
        if (burstResult?.ok) { const after = this.motionB.onBurst(
            { move: { x: input.move.x, z: input.move.y }, jump: false, burst: true,
              burstDir: { x: action.lockedDir?.x ?? 1, z: action.lockedDir?.y ?? 0 },
              burstSpeed: 9, brace: false }, v);
          const dvx = after.x - v.x, dvz = after.z - v.z, dv = Math.hypot(dvx, dvz);
          if (dv > 0 && this.port.applyImpulse)
            this.port.applyImpulse({ dir: { x: dvx / dv, y: dvz / dv }, dv, kind: 'b-burst' }, s); }
        // RETEST-009（报告124 §6.2）：Recover期effectiveMove归零（原始input照常入日志），
        // 支撑完整四项判断与MotionCPrime:450-455同口径，否则目标与相对速度均按无支撑。
        const inRecover = action.state === 'Recover' && !!action.recover;
        const supportOk = !!sup && sup.physicsStep === s && sup.supportValid === true
          && Number.isFinite(sup.supportVel.x) && Number.isFinite(sup.supportVel.y);
        const supportReason = !sup ? 'no-support-snapshot'
          : sup.physicsStep !== s ? 'support-step-mismatch'
          : supportOk ? 'ok' : (sup.reason ?? 'support-invalid');
        const effectiveSupportVel = inRecover
          ? (supportOk ? { x: sup.supportVel.x, y: sup.supportVel.y } : { x: 0, y: 0 })
          : { x: sup.supportVel.x, y: sup.supportVel.y }; // 非Recover行为不变
        // BURST-TARGET-FIX-001：Burst期有效运动方向用ActionManager.lockedDir，
        // 忽略反向摇杆（原始input.move照常入STEP日志，不篡改输入证据）；
        // Recover期继续effectiveMove=(0,0)，普通Move保持原输入。
        const inBurst = action.state === 'Burst' && !!action.lockedDir;
        const burstEffectiveMove = inBurst
          ? { x: action.lockedDir!.x, y: action.lockedDir!.y } : null;
        const effectiveMove = inRecover ? { x: 0, y: 0 }
          : burstEffectiveMove ? { ...burstEffectiveMove } : { ...input.move };
        const recoverTarget = inRecover ? { ...effectiveSupportVel } : null;
        const relativeVel = { x: v.x - effectiveSupportVel.x, y: v.z - effectiveSupportVel.y };
        // B运动目标留证（targetSpeed=4.0，MotionB.stepForce同公式）：原始输入、
        // Burst有效方向与最终bTarget分字段记录，逐步可复算锁向。
        const bTarget = { x: effectiveSupportVel.x + effectiveMove.x * 4.0,
          y: effectiveSupportVel.y + effectiveMove.y * 4.0 };
        const f = this.motionB.stepForce(
          { move: { x: effectiveMove.x, z: effectiveMove.y }, jump: !!input.jump, burst: false,
            burstDir: { x: 1, z: 0 }, burstSpeed: 0, brace: !!input.braceHeld },
          v, this.groundedEvidence.grounded, [],
          { x: effectiveSupportVel.x, z: effectiveSupportVel.y });
        // 生命周期反馈：计数公式与MotionCPrime:468-474逐字一致；单发守卫防重复反馈，
        // feedback返回false如实记录判FAIL、不重发掩盖（报告124 §6.2第4项）。
        let recoverConverged = false, recoverTimeout = false;
        let feedbackAccepted: boolean | null = null, feedbackStep: number | null = null;
        let feedbackEvent: string | null = null;
        if (inRecover && action.recover) {
          const rs = action.recoverStartStep ?? null;
          if (rs !== this.recoverStartSeen) { this.recoverStartSeen = rs; this.recoverConvergeCount = 0; }
          if (Math.hypot(relativeVel.x, relativeVel.y) <= action.recover.velocityEpsilon)
            this.recoverConvergeCount++;
          else this.recoverConvergeCount = 0;
          recoverConverged = this.recoverConvergeCount >= action.recover.convergeSteps;
          recoverTimeout = rs !== null && (s - rs + 1) >= action.recover.maxSteps && !recoverConverged;
          if ((recoverConverged || recoverTimeout) && this.recoverFeedbackSentFor !== rs) {
            this.recoverFeedbackSentFor = rs;
            feedbackStep = s;
            feedbackAccepted = this.am.feedback(s,
              { converged: recoverConverged, timeout: recoverTimeout });
            feedbackEvent = feedbackAccepted
              ? (recoverConverged ? 'recover-converged-feedback' : 'recover-timeout-feedback')
              : 'recover-feedback-rejected-or-no-event';
          }
        } else { // 离开Recover清理，与MotionCPrime:475一致
          this.recoverConvergeCount = 0; this.recoverStartSeen = null;
          this.recoverFeedbackSentFor = null;
        }
        entry = { architecture: 'B', output: { x: f.x / CHAR_MASS, y: f.z / CHAR_MASS },
          bState: this.motionB.state, bParams: this.motionB.params(),
          rawMove: { ...input.move }, burstEffectiveMove,
          lockedDir: action.lockedDir ? { ...action.lockedDir } : null,
          effectiveMove, bTarget, supportOk, supportReason, effectiveSupportVel,
          recoverTarget, relativeVel,
          recoverConvergeCount: this.recoverConvergeCount,
          recoverStartSeen: this.recoverStartSeen,
          recoverConverged, recoverTimeout, feedbackAccepted, feedbackStep, feedbackEvent };
        force = { x: f.x, y: 0, z: f.z };
      } else {
        entry = this.cp.step({ physicsStep: s, inputVec: input.move,
          velReal: { x: v.x, y: v.z }, action,
          support: { physicsStep: s, supportValid: sup.supportValid,
            supportVel: { x: sup.supportVel.x, y: sup.supportVel.y }, reason: sup.reason } });
        if (entry.recoverConverged || entry.recoverTimeout) {
          entry.feedbackStep = s;
          entry.feedbackAccepted = this.am.feedback(s,
            { converged: !!entry.recoverConverged, timeout: !!entry.recoverTimeout });
          entry.feedbackEvent = entry.feedbackAccepted
            ? (entry.recoverConverged ? 'recover-converged-feedback' : 'recover-timeout-feedback')
            : 'recover-feedback-rejected-or-no-event';
        } else { entry.feedbackAccepted = null; entry.feedbackStep = null; entry.feedbackEvent = null; }
        force = { x: entry.output.x * CHAR_MASS, y: 0, z: entry.output.y * CHAR_MASS };
      }
      // 5 唯一写入点 → 平台驱动 → 求解（回调登记 callbackStep=s，下一步 pre-step 可见）
      this.port.applyForce(force, s);
      this.port.drivePlatform(s);
      this.port.stepPhysics(s);
      const pos = this.port.readPosition();
      this.emit({ t: 'STEP', runId: this.runId, scenario: this.scenario, architecture: this.architecture, physicsStep: s, step: s, input, burstResult, groundedEvidence: this.groundedEvidence, action, support: sup,
        velReal: v, pos, entry, braceCmds: cmds });
    } catch (e) {
      this.failed = String((e as Error)?.message ?? e);
      const seal = this.cp.sealWithEvidence(this.failed, { runId: this.runId, step: s });
      this.emit({ t: 'FAIL-SEAL', runId: this.runId, step: s, reason: this.failed, sealState: seal });
      throw e;
    }
  }
  // drain：松开犟住后继续步进至 Guard 全终态，validateLedger 才可能 complete
  drain(fromStep: number, maxSteps = 30): number {
    let s = fromStep;
    while (this.architecture === 'CPrime' && s < fromStep + maxSteps &&
      this.cp.guards.some(g => g.state !== 'completed' && g.state !== 'superseded')) {
      this.step(++s, { move: { x: 0, y: 0 }, braceHeld: false });
    }
    return s;
  }
  validate() {
    return {
      ledger: validateLedger(this.cp.ledger, this.cp.sources, this.cp.summary(), this.cp.eventBundle()),
      contact: validateContactLedger(this.support.events, this.support.registry),
      supportReplay: validateSupportReplay(this.support.events, this.support.registry,
        this.snapshots as never[]),
      transitions: this.am.transitions, actionEvents: this.am.events,
      summary: this.cp.summary(),
    };
  }
}
