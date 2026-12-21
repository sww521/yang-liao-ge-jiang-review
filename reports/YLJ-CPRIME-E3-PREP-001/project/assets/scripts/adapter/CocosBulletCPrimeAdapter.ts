// CocosBulletCPrimeAdapter — Creator 3.8.6 + Bullet 真实物理接线（YLJ-CPRIME-E3-PREP-001）
// 只接线不含算法：建场景、真实接触回调→SupportContactAdapter、PhysicsPort 真实实现、
// 日志自动下载（真实 SHA256 + Blob 同进程读回）。本轮只准备，未运行 Creator，全部 UNVERIFIED。
import { _decorator, Component, Node, Vec3, MeshRenderer, RigidBody, BoxCollider,
  CapsuleCollider, PhysicsMaterial, PhysicsSystem, input, Input, KeyCode, EventKeyboard, sys } from 'cc';
import { PrepDriver, summarizeApplyForce, type StepInput } from './PrepDriver.ts';
import { prepAInput, formalInput, gapInput, remainingInput, REMAINING_QUEUE, COOLDOWN650_EVENTS, Cooldown650Tracker, FORMAL_RUN_AUTHORIZED, formalStartDecision, type FormalScenario, type GapScenario, type RemainingScenario } from './PrepSceneInput.ts';
import { sha256HexAsync } from './Sha256.ts';
import { CallbackSourceGate, type GenerationIdentity } from '../core/CallbackIdentityGate.ts';
import { deliverContactEvent } from '../core/ContactDelivery.ts';
const { ccclass } = _decorator;

const GROUND = 1, CHAR = 2, PROP = 4;
type Scenario = 'A-m5' | 'B-m6' | 'C-support'; // 旧准备场景（FIX-001：与正式场景明确区分）
const SCENARIOS: { id: Scenario; steps: number }[] = [
  { id: 'A-m5', steps: 140 }, { id: 'B-m6', steps: 220 }, { id: 'C-support', steps: 300 }];
// REMAINING-VALIDATION-001 剩余9轮队列（650ms冷却x3+移动平台Recover x3+
// 接触清零x3，CPrime，每轮240步，runId RV001-*）。按 F 启动9轮并写入
// UUID/持久化流程记录；停预览重启后按 H 独立读回。按 G 旧场景勿按。
interface RunItem { id: string; steps: number; architecture: 'B' | 'CPrime';
  formal?: FormalScenario | GapScenario | RemainingScenario; runId?: string; trial?: number;
  kind?: string; queueIndex?: number }
const FORMAL_RUNS: RunItem[] = REMAINING_QUEUE.map(r => ({ id: r.scenario, steps: r.steps,
  architecture: r.architecture, formal: r.scenario, runId: r.runId,
  trial: r.trial, kind: r.kind, queueIndex: r.queueIndex }));

@ccclass('CocosBulletCPrimeAdapter')
export class CocosBulletCPrimeAdapter extends Component {
  private log: string[] = [];
  private started = false; private aborted = false;
  private charRb!: RigidBody; private platRb!: RigidBody; private platNode!: Node;
  private plat2Rb: RigidBody | null = null;
  private driver: PrepDriver | null = null;
  private registered = new Map<string, { platformId: string; rb: RigidBody }>();
  // 代次身份门（YLJ-CPRIME-ISOLATED-INTEGRATION-001）：每 run 一代次，
  // 回调闭包捕获三字段，身份校验先于 registered 查询/读速/platformId/状态变更。
  private gate: CallbackSourceGate<{ x: number; y: number }> | null = null;
  private capCollider: CapsuleCollider | null = null;
  private contactHandlers: { kind: string; fn: (e: any) => void }[] = [];
  private generationSeq = 0;
  private currentStep = 0; private scenario: string = 'A-m5';
  private resetting = false; private flowReadMode = false; // 场景间物理分离复位期：接触事件只记录不喂任何 driver（报告111）

  onLoad() {
    const ps = PhysicsSystem.instance;
    ps.autoSimulation = false; ps.fixedTimeStep = 1 / 60;
    ps.maxSubSteps = 1; ps.gravity = new Vec3(0, -9.8, 0);
    this.buildScene();
    input.on(Input.EventType.KEY_DOWN, this.onKey, this);
    this.emit({ t: 'PREP-STANDBY', note: '剩余验证9轮：按 F 只按一次启动(650ms冷却x3+移动平台Recover x3+接触清零x3,每轮240步,约半分钟含真实计时等待)；不要按G；跑完自动下载日志并写入流程记录，停预览重启后按H读回；B导出；X中止。',
      physicsReadback: { autoSimulation: ps.autoSimulation, fixedTimeStep: ps.fixedTimeStep,
        maxSubSteps: ps.maxSubSteps, gravity: ps.gravity },
      bulletBackend: 'UNVERIFIED-请在项目设置确认物理引擎=Bullet 并记录' });
  }
  private emit(o: unknown) { const s = '[PREP] ' + JSON.stringify(o); this.log.push(s); console.log(s); }
  private onKey(e: EventKeyboard) {
    if (e.keyCode === KeyCode.KEY_G && !this.started) { this.started = true; void this.runAll(false); }
    else if (e.keyCode === KeyCode.KEY_F) {
      // 授权门（FIX-001）：未授权只输出 FORMAL-BLOCKED，不置 started、不调用 runAll(true)
      const decision = formalStartDecision(FORMAL_RUN_AUTHORIZED, this.started);
      if (decision === 'FORMAL-BLOCKED')
        this.emit({ t: 'FORMAL-BLOCKED', authorized: FORMAL_RUN_AUTHORIZED,
          note: '未授权：剩余9轮队列禁止启动，须用户另行明确授权' });
      else if (decision === 'start') { this.started = true; void this.runAll(true); }
    }
    else if (e.keyCode === KeyCode.KEY_H && !this.started) { this.started = true; void this.flowRead(); }
    else if (e.keyCode === KeyCode.KEY_B) void this.exportLog();
    else if (e.keyCode === KeyCode.KEY_X) this.aborted = true;
  }
  private box(name: string, pos: Vec3, size: Vec3, type: RigidBody['type'], group: number) {
    const n = new Node(name); n.setPosition(pos); this.node.addChild(n);
    n.addComponent(MeshRenderer);
    const rb = n.addComponent(RigidBody); rb.type = type; // RB 先于 Collider（B7 顺序）
    rb.useGravity = type === RigidBody.Type.DYNAMIC; rb.allowSleep = false;
    const col = n.addComponent(BoxCollider); col.size = size;
    col.setGroup(group); col.setMask(GROUND | CHAR | PROP);
    return { n, rb, col };
  }
  private buildScene() {
    this.box('Ground', new Vec3(0, -0.5, 0), new Vec3(60, 1, 30), RigidBody.Type.STATIC, GROUND);
    const plat = this.box('Platform', new Vec3(0, 0.2, 0), new Vec3(3, 0.4, 3), RigidBody.Type.KINEMATIC, PROP);
    this.platNode = plat.n; this.platRb = plat.rb;
    const plat2 = this.box('Platform2', new Vec3(20, 0.2, 0), new Vec3(3, 0.4, 3), RigidBody.Type.KINEMATIC, PROP);
    this.plat2Rb = plat2.rb;
    const char = new Node('FixtureChar'); char.setPosition(0, 1.05, 0); this.node.addChild(char);
    char.addComponent(MeshRenderer);
    this.charRb = char.addComponent(RigidBody);
    this.charRb.type = RigidBody.Type.DYNAMIC; this.charRb.mass = 5;
    this.charRb.useGravity = true; this.charRb.allowSleep = false;
    this.charRb.angularFactor = new Vec3(0, 0, 0);
    const cap = char.addComponent(CapsuleCollider); this.capCollider = cap;
    cap.radius = 0.35; cap.cylinderHeight = 0.6;
    const mat = new PhysicsMaterial(); mat.friction = 0.5; mat.restitution = 0.1;
    cap.sharedMaterial = mat; cap.setGroup(CHAR); cap.setMask(GROUND | PROP);
    // 平台注册表：colliderId 实读 uuid，idSource=collider.uuid；node.name 不作身份
    this.registered.set(plat.col.uuid, { platformId: 'platform-1', rb: plat.rb });
    this.registered.set(plat2.col.uuid, { platformId: 'platform-2', rb: plat2.rb });
    // 不在此绑定回调：每 run beginGeneration 绑定捕获本代次身份的闭包（报告134 §1.6）。
  }
  // 卸载旧代次（报告134 §1.7）：inactive 硬拦截→解绑→清 Driver 引用→清映射；
  // 排队旧回调靠 inactive+旧身份拒绝，不靠解绑假设。
  private teardownGeneration() {
    this.gate?.deactivate();
    if (this.capCollider) for (const h of this.contactHandlers)
      (this.capCollider as any).off(h.kind, h.fn);
    this.contactHandlers = [];
    this.driver?.support.deactivate();
    this.driver = null; this.gate = null;
  }
  onDestroy() { this.teardownGeneration(); input.off(Input.EventType.KEY_DOWN, this.onKey, this); }
  // 建新代次：新 registryVersion→注册表→绑定捕获新身份回调→最后 active。
  private beginGeneration(identity: GenerationIdentity) {
    const gate = new CallbackSourceGate<{ x: number; y: number }>(identity);
    for (const [colliderId, r] of this.registered)
      gate.register(colliderId, { platformId: r.platformId, readVel: () => {
        const pv = new Vec3(); r.rb.getLinearVelocity(pv); // 出参写法（报告109）
        return { x: pv.x, y: pv.z }; } });
    this.gate = gate;
    for (const kind of ['onCollisionEnter', 'onCollisionStay', 'onCollisionExit'] as const) {
      const handler = gate.bindHandler(identity, (ev: any) => this.deliverContact(kind, ev, gate));
      const fn = (e: any) => { const other = e?.otherCollider; if (!other) return;
        if (this.resetting) { this.emit({ t: 'RESET-CONTACT', kind,
          otherUuid: other.uuid, otherName: other.node?.name }); return; }
        const type = kind === 'onCollisionEnter' ? 'enter'
          : kind === 'onCollisionStay' ? 'stay' : 'exit';
        // 拒绝日志标志位以真实计数差为准，不写死（REVISE-001 问题二/日志）。
        const g0 = { ...gate.diagnostics };
        const s0 = this.driver ? { ...this.driver.support.diagnostics } : null;
        const stateBefore = this.driver ? { ...this.driver.support.stateSnapshot(this.currentStep + 1),
          physicsStep: this.currentStep } : null;
        const r: any = handler({ type, colliderId: other.uuid,
          idSource: 'collider.uuid', physicsStep: this.currentStep, rawEvent: e });
        // 源头门拒绝（未进 deliverContact）在此记；接收端拒绝已由
        // deliverContactEvent 记 CONTACT-REJECTED（delivered=true），不重复记。
        if (!r?.ok && !r?.delivered) this.emit({ t: 'CONTACT-REJECTED',
          kind: type, step: this.currentStep, colliderId: other.uuid, platformId: null,
          callbackIdentity: identity,
          currentIdentity: this.driver ? { sceneId: this.driver.support.registry.sceneId,
            sceneVersion: this.driver.support.registry.sceneVersion,
            registryVersion: this.driver.support.registry.registryVersion } : { ...gate.identity },
          rejectReason: r?.reason ?? 'no-driver',
          flags: { registeredQueried: gate.diagnostics.registeredQueries > g0.registeredQueries,
            platformVelRead: gate.diagnostics.platformVelReads > g0.platformVelReads,
            colliderMapQueried: !!s0 && !!this.driver
              && this.driver.support.diagnostics.colliderMapQueries > s0.colliderMapQueries,
            platformIdMapped: !!s0 && !!this.driver
              && this.driver.support.diagnostics.platformIdMappings > s0.platformIdMappings },
          stateBefore,
          stateAfter: this.driver ? { ...this.driver.support.stateSnapshot(this.currentStep + 1),
            physicsStep: this.currentStep } : null,
          gateDiagnostics: { ...gate.diagnostics },
          supportDiagnostics: this.driver ? { ...this.driver.support.diagnostics } : null });
      };
      this.contactHandlers.push({ kind, fn });
      this.capCollider!.on(kind as any, fn);
    }
    gate.activate();
  }
  // 身份已通过源头门后才执行：提取法线/接触点→deliverContactEvent 接收端再验。
  // REVISE-001 问题一：接收端拒绝即终点，本函数不查 this.registered、
  // platformId 只取接收端真实映射返回值，拒绝日志由 ContactDelivery 统一记。
  private deliverContact(kind: string, ev: any, gate: CallbackSourceGate<{ x: number; y: number }>) {
    if (!this.driver) return { ok: false, reason: 'no-driver', contactId: null, platformId: null };
    let normal = null, point = null;
    const c = ev.rawEvent?.contacts?.[0]; // IContactEquation 无 .normal，须 getWorldNormalOnA（报告93）
    if (c?.getWorldNormalOnA) { const o = new Vec3(); c.getWorldNormalOnA(o);
      normal = { x: o.x, y: o.y, z: o.z }; }
    if (c?.getWorldPointOnA) { const o = new Vec3(); c.getWorldPointOnA(o);
      point = { x: o.x, y: o.y, z: o.z }; }
    const { result, log } = deliverContactEvent(this.driver.support,
      { type: ev.type, colliderId: ev.colliderId, idSource: ev.idSource,
        physicsStep: ev.physicsStep, normal, contactPoint: point,
        platformVel: ev.platformVel, sceneId: ev.sceneId, sceneVersion: ev.sceneVersion,
        registryVersion: ev.registryVersion, sourceDiagnosticsBefore: ev.sourceDiagnosticsBefore },
      () => gate.diagnostics);
    this.emit(log);
    return { ...result, delivered: true };
  }
  private inputFor(s: number, formal?: FormalScenario | GapScenario | RemainingScenario): StepInput {
    if (formal === 'RV-COOLDOWN650' || formal === 'RV-MOVING-RECOVER' || formal === 'RV-CONTACT-CLEAR')
      return remainingInput(formal, s);
    if (formal === 'GAP-M5-01-NORMAL' || formal === 'GAP-M5-01-REVERSE') return gapInput(formal, s);
    if (formal) return formalInput(formal, s); // FIX-001：Creator 正式输入链与 E2 共用同一函数
    if (this.scenario === 'A-m5') return prepAInput(s); // 纯输入序列与 Node E2 共用同一份（FIX-001 H1）
    if (this.scenario === 'B-m6') // 犟住变向→回中→恢复→松开淡出→fading再按pending→T+1激活→松开
      return { move: { x: 0, y: 0 }, braceHeld: s >= 10 && s < 90 || s >= 92 && s < 160,
        braceDir: s < 40 ? { x: -1, y: 0 } : s < 60 ? null : s < 90 ? { x: 1, y: 0 }
          : s < 120 ? { x: 0, y: -1 } : { x: 0, y: 1 } };
    return { move: { x: 0, y: 0 } }; // C：站平台随行，平台驶离后接触解除
  }
  private rawStep() { // 手动步进三件套：step→emitEvents→syncAfterEvents（报告110）
    const ps: any = PhysicsSystem.instance;
    ps.step(1 / 60);
    if (typeof ps.emitEvents === 'function') ps.emitEvents();
    if (typeof ps.syncAfterEvents === 'function') ps.syncAfterEvents();
  }
  private resetContacts() {
    // 报告111：上一场景结束时角色可能仍与平台接触（如 B 站平台），新 driver 若直接
    // 开始只会收到 stay 无 enter → orphan-stay 全程、supportValid 恒 false。
    // 先把角色物理抬离接触面步进两步让旧接触真实 exit，再放回起始位，
    // 使新场景 step1 产生真实 enter。复位期事件只记 RESET-CONTACT，不喂 driver。
    this.driver = null; this.resetting = true; this.currentStep = 0;
    this.platNode.setPosition(0, 0.2, 0);
    this.charRb.node.setPosition(0, 3, 0);
    this.charRb.setLinearVelocity(new Vec3(0, 0, 0)); this.charRb.wakeUp();
    PhysicsSystem.instance.syncSceneToPhysics();
    this.rawStep(); this.rawStep();
    this.charRb.node.setPosition(0, 1.05, 0);
    this.charRb.setLinearVelocity(new Vec3(0, 0, 0)); this.charRb.wakeUp();
    PhysicsSystem.instance.syncSceneToPhysics();
    this.resetting = false;
  }
  private async runAll(formalMode: boolean) {
    const runs: RunItem[] = formalMode ? FORMAL_RUNS
      : SCENARIOS.map(sc => ({ ...sc, architecture: 'CPrime' as const }));
    for (const sc of runs) {
      if (this.aborted) break;
      this.scenario = sc.id;
      const runId = sc.runId ?? ('prep-' + sc.id + '-' + sc.architecture);
      const registry = { sceneId: 'cprime-prep-scene', sceneVersion: 'v1',
        registryVersion: 'registry-' + (++this.generationSeq),
        platforms: [...this.registered.entries()].map(([colliderId, r]) =>
          ({ platformId: r.platformId, colliders: [{ colliderId, idSource: 'collider.uuid' as const }] })) };
      this.teardownGeneration(); // 旧代次失效：inactive+解绑+清 Driver/映射（报告134 §1.7）
      this.resetContacts(); // 场景间物理分离，防跨场景残留接触 orphan-stay（报告111）
      // FIX-002：真实 Rigidbody.applyForce 逐歩账本（本 run 独立，seq 从 1 起）
      const forceCalls: { seq: number; physicsStep: number }[] = [];
      const impulseCalls: unknown[] = []; // FIXTURE-001 真实冲量逐次账本
      const port = {
        readVelocity: () => { const v = new Vec3(); this.charRb.getLinearVelocity(v);
          return { x: v.x, y: v.y, z: v.z }; },
        readPosition: () => { const p = this.charRb.node.worldPosition;
          return { x: p.x, y: p.y, z: p.z }; },
        // 唯一控制写入点：真实 API 成功执行后才记账（FIX-002 H1/H2），
        // 不以 PrepDriver 入口次数/writerId/静态搜索代替运行时证据。
        applyForce: (f: { x: number; y: number; z: number }, step: number) => {
          this.charRb.applyForce(new Vec3(f.x, f.y, f.z));
          const rec = { seq: forceCalls.length + 1, physicsStep: step };
          forceCalls.push(rec);
          this.emit({ t: 'APPLY-FORCE', runId, scenario: sc.id, architecture: sc.architecture, ...rec, force: f });
        },
        readMass: () => this.charRb.mass,
        // 真实刚体冲量：J=m*dv（m 实读防质量漂移），API 成功后记账前后速度
        applyImpulse: (imp: { dir: { x: number; y: number }; dv: number; kind: string }, step: number) => {
          const mass = this.charRb.mass;
          const before = new Vec3(); this.charRb.getLinearVelocity(before);
          const j = imp.kind === 'jump' ? new Vec3(0, mass * imp.dv, 0)
            : new Vec3(imp.dir.x * mass * imp.dv, 0, imp.dir.y * mass * imp.dv);
          this.charRb.applyImpulse(j);
          const after = new Vec3(); this.charRb.getLinearVelocity(after);
          const rec = { seq: impulseCalls.length + 1, physicsStep: step, kind: imp.kind,
            dir: imp.dir, dvTarget: imp.dv, mass, impulse: { x: j.x, y: j.y, z: j.z },
            velBefore: { x: before.x, y: before.y, z: before.z },
            velAfter: { x: after.x, y: after.y, z: after.z } };
          impulseCalls.push(rec);
          this.emit({ t: 'APPLY-IMPULSE', runId, scenario: sc.id, architecture: sc.architecture, ...rec });
        },
        drivePlatform: (s: number) => { // 平台恒速1m/s，位置速度一致后 sync
          if (this.scenario !== 'C-support' && this.scenario !== 'RV-MOVING-RECOVER'
            && this.scenario !== 'RV-CONTACT-CLEAR') return;
          this.platRb.setLinearVelocity(new Vec3(1, 0, 0));
          this.platNode.setPosition(s / 60, 0.2, 0);
          PhysicsSystem.instance.syncSceneToPhysics();
          this.platRb.setLinearVelocity(new Vec3(1, 0, 0));
        },
        stepPhysics: (s: number) => { this.currentStep = s; this.rawStep(); },
      };
      this.driver = new PrepDriver(runId, 'prep-cfg1', registry, port, o => this.emit(o),
        { architecture: sc.architecture, scenario: sc.id });
      this.beginGeneration(registry); // 绑定捕获本代次身份回调，注册完成才 active
      this.emit({ t: 'RUN-BEGIN', runId, scenario: sc.id, architecture: sc.architecture,
        formal: !!sc.formal, steps: sc.steps, trial: sc.trial ?? null,
        kind: sc.kind ?? 'prep', queueIndex: sc.queueIndex ?? null,
        queueTotal: sc.formal ? FORMAL_RUNS.length : null,
        initialState: { pos: { x: 0, y: 1.05, z: 0 }, vel: { x: 0, y: 0, z: 0 }, mass: this.charRb.mass },
        config: { fixedTimeStep: 1 / 60, gravityY: -9.8, configVersion: 'prep-cfg1' }, registry,
        impulseMask: 'B历史0.85未启用-报告79预登记/99登记架构差异,外部冲量B/C同dv直加',
        testOnlyCfg: 'burstMaxSteps=5,recoverMaxSteps=10,velocityEpsilon=0.1,recoverConvergeSteps=3,guardStrength=4',
        cooldown650ms: sc.id === 'RV-COOLDOWN650' ? 'REAL-performance.now-650ms-tracker' : 'n/a' });
      try {
        let s = 0;
        const cd = sc.id === 'RV-COOLDOWN650' ? new Cooldown650Tracker() : null;
        let cdT0: number | null = null;
        for (; s < sc.steps && !this.aborted; s++) {
          const inp = this.inputFor(s + 1, sc.formal);
          if (cd && inp.burst) { // 真实单调计时：等到预登记offset，判定以实际elapsed为准
            const ev = COOLDOWN650_EVENTS.find(e => e.step === s + 1)!;
            if (cdT0 !== null) { const wait = cdT0 + ev.offsetMs - performance.now();
              if (wait > 0) await new Promise(r => setTimeout(r, wait)); }
            const now = performance.now();
            inp.cooldownReady = cd.ready(now);
            const before = this.driver.am.events.length;
            this.driver.step(s + 1, inp);
            const stepEv = this.driver.am.events.slice(before);
            const accepted = stepEv.some(e => e.type === 'burst-start');
            if (accepted) { cd.noteAccepted(now); if (cdT0 === null) cdT0 = now; }
            this.emit({ t: 'COOLDOWN-EVENT', runId, eventId: ev.id, step: s + 1,
              scheduledOffsetMs: ev.offsetMs, expect: ev.expect,
              actualElapsedMs: cdT0 === null ? 0 : now - cdT0,
              elapsedSinceAcceptMs: accepted ? 0 : cd.elapsedSinceAccept(now),
              cooldownReady: inp.cooldownReady, accepted,
              monotonicNowMs: now, timer: 'performance.now' });
            continue;
          }
          this.driver.step(s + 1, inp);
        }
        const end = sc.formal ? s : this.driver.drain(s); // 正式轮严格240步不drain超步
        this.emit({ t: 'RUN-END', runId, scenario: sc.id, architecture: sc.architecture, trial: sc.trial ?? null, kind: sc.kind ?? 'prep', stepsExecuted: s, endStep: end, validate: this.driver.validate(),
          applyForceSummary: summarizeApplyForce(forceCalls, end), impulseTotal: impulseCalls.length });
      } catch (err) {
        this.emit({ t: 'RUN-FAILED', runId, scenario: sc.id, architecture: sc.architecture,
          trial: sc.trial ?? null, kind: sc.kind ?? 'prep', error: String(err),
          applyForceSummary: summarizeApplyForce(forceCalls,
            forceCalls.length ? forceCalls[forceCalls.length - 1].physicsStep : 0) }); break;
      }
      await new Promise(r => setTimeout(r, 50));
    }
    this.emit({ t: 'PREP-DONE', aborted: this.aborted, formalMode,
      queueTotal: runs.length });
    if (formalMode) this.flowWrite();
    await this.exportLog(); // 自动下载，不让用户手动另存
  }
  private identityRecord() {
    return [...this.registered.entries()].map(([colliderId, r]) =>
      ({ platformId: r.platformId, colliderId, idSource: 'collider.uuid' }));
  }
  private flowWrite() { // UUID/持久化流程写入：sys.localStorage，重启后H读回比对
    try {
      const payload = { task: 'YLJ-CPrime-REMAINING-VALIDATION-001',
        writtenAtIso: new Date().toISOString(), identities: this.identityRecord(),
        marker: 'RV001-PERSIST-' + Math.floor(performance.now()) };
      const text = JSON.stringify(payload);
      sys.localStorage.setItem('YLJ-REMAINING-VALIDATION-001', text);
      const back = sys.localStorage.getItem('YLJ-REMAINING-VALIDATION-001');
      this.emit({ t: 'FLOW-WRITE', storage: 'sys.localStorage',
        key: 'YLJ-REMAINING-VALIDATION-001', payload,
        sameProcessReadbackMatch: back === text,
        note: '同进程读回不算独立验证；停预览重启后按H读回才算' });
    } catch (e) { this.emit({ t: 'FLOW-WRITE-FAILED', error: String(e) }); }
  }
  private async flowRead() { // 独立运行读回（新预览进程）：不写入，只读比对
    this.flowReadMode = true;
    try {
      const text = sys.localStorage.getItem('YLJ-REMAINING-VALIDATION-001');
      const payload = text ? JSON.parse(text) : null;
      const nowIds = this.identityRecord();
      const uuidStable = !!payload && JSON.stringify(payload.identities) === JSON.stringify(nowIds);
      this.emit({ t: 'FLOW-READ', storage: 'sys.localStorage',
        key: 'YLJ-REMAINING-VALIDATION-001', found: !!text, payload,
        currentIdentities: nowIds, uuidStable,
        note: '持久化以payload完整读回为准；UUID稳定性以identities逐项一致为准，运行时生成uuid可能变化如实判定' });
    } catch (e) { this.emit({ t: 'FLOW-READ-FAILED', error: String(e) }); }
    await this.exportLog();
  }
  private async exportLog() {
    try {
      const payload = this.log.join('\n');
      const sha = (await sha256HexAsync(new TextEncoder().encode(payload))).hash;
      const fileText = payload + '\n[PREP] ' + JSON.stringify({ t: 'EXPORT-SHA256', sha256: sha });
      const blob = new Blob([fileText], { type: 'text/plain;charset=utf-8' });
      const back = await blob.text(); // Blob 同进程读回 ≠ 真实持久化独立读回（仍 UNVERIFIED）
      const backSha = (await sha256HexAsync(new TextEncoder().encode(back.split('\n[PREP] {"t":"EXPORT-SHA256"')[0]))).hash;
      if (backSha !== sha) { console.error('EXPORT-FAILED blob-readback-mismatch'); return; }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = this.flowReadMode ? 'CPRIME-REMAINING-READ-log.txt' : 'CPRIME-REMAINING001-log.txt';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    } catch (e) { console.error('EXPORT-FAILED', e); }
  }
}
