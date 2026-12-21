// CocosBulletCPrimeAdapter — Creator 3.8.6 + Bullet 真实物理接线（YLJ-CPRIME-E3-PREP-001）
// 只接线不含算法：建场景、真实接触回调→SupportContactAdapter、PhysicsPort 真实实现、
// 日志自动下载（真实 SHA256 + Blob 同进程读回）。本轮只准备，未运行 Creator，全部 UNVERIFIED。
import { _decorator, Component, Node, Vec3, MeshRenderer, RigidBody, BoxCollider,
  CapsuleCollider, PhysicsMaterial, PhysicsSystem, input, Input, KeyCode, EventKeyboard, sys, VERSION, game, Game } from 'cc';
import { PrepDriver, summarizeApplyForce, type StepInput } from './PrepDriver.ts';
import { prepAInput, formalInput, gapInput, remainingInput, REMAINING_QUEUE, COOLDOWN650_EVENTS, Cooldown650Tracker, FORMAL_RUN_AUTHORIZED, formalStartDecision, type FormalScenario, type GapScenario, type RemainingScenario } from './PrepSceneInput.ts';
import { sha256HexAsync } from './Sha256.ts';
import { CallbackSourceGate, type GenerationIdentity } from '../core/CallbackIdentityGate.ts';
import { deliverContactEvent } from '../core/ContactDelivery.ts';
import { SupportContactAdapter } from '../core/SupportContactAdapter.ts';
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
  // E3回调验证（YLJ-CPRIME-CREATOR-BULLET-CALLBACK-E3-001）：J键独立入口，
  // cbSupport 为本验证专用接收端（无 PrepDriver 运动），boundHandlers 保存
  // 本代次闭包供旧闭包受控注入（标注 controlled-injection，非真实迟到回调）。
  private cbSupport: SupportContactAdapter | null = null;
  private boundHandlers: { kind: string; handler: (ev: any) => any }[] = [];
  private cbRunning = false; private logFileName: string | null = null;
  // E4微信验证（YLJ-CPRIME-WECHAT-E4-001）：触摸启动/前后台/环境/剪贴板导出，
  // 只加适配层，不改核心运动与身份链语义。phase: standby->running->wait-bg->done
  private e4Phase: 'standby' | 'running' | 'wait-bg' | 'done' = 'standby';
  private e4HideSeen = false; private e4ShowAfterHide = false; private e4Verdicts: Record<string,string> = {};
  private currentStep = 0; private scenario: string = 'A-m5';
  private resetting = false; private flowReadMode = false; // 场景间物理分离复位期：接触事件只记录不喂任何 driver（报告111）

  onLoad() {
    const ps = PhysicsSystem.instance;
    ps.autoSimulation = false; ps.fixedTimeStep = 1 / 60;
    ps.maxSubSteps = 1; ps.gravity = new Vec3(0, -9.8, 0);
    this.buildScene();
    input.on(Input.EventType.KEY_DOWN, this.onKey, this);
    input.on(Input.EventType.TOUCH_START, this.onTouch, this);
    game.on(Game.EVENT_HIDE, this.onGameHide, this);
    game.on(Game.EVENT_SHOW, this.onGameShow, this);
    this.emit({ t: 'E4-ENV', ...this.envInfo() });
    this.emit({ t: 'PREP-STANDBY', note: 'E4微信回调验证：点一下屏幕(或按J)自动跑A-D；跑完切后台再回来再点一下屏幕收尾并复制日志；不要按F/G/H。',
      physicsReadback: { autoSimulation: ps.autoSimulation, fixedTimeStep: ps.fixedTimeStep,
        maxSubSteps: ps.maxSubSteps, gravity: ps.gravity },
      bulletBackend: 'UNVERIFIED-请在项目设置确认物理引擎=Bullet 并记录' });
  }
  private emit(o: unknown) { const s = '[PREP] ' + JSON.stringify(o); this.log.push(s); console.log(s); }
  private wxApi(): any { return (globalThis as any).wx ?? null; }
  private envInfo() {
    const wx = this.wxApi(); let wxInfo: any = null, account: any = null;
    try { wxInfo = wx?.getSystemInfoSync?.() ?? null; } catch (e) { wxInfo = { error: String(e) }; }
    try { account = wx?.getAccountInfoSync?.() ?? null; } catch (e) { account = { error: String(e) }; }
    return { creatorVersion: VERSION, sysPlatform: sys.platform, sysOS: sys.os,
      sysOSVersion: (sys as any).osVersion ?? null, isNative: sys.isNative,
      isBrowser: sys.isBrowser, language: sys.language,
      wxPresent: !!wx, wxSystemInfo: wxInfo, wxAccountInfo: account,
      note: 'wxSystemInfo含model/system/version/SDKVersion；无wx即Creator/浏览器环境' };
  }
  private onTouch() { // 防抖：phase状态机，运行中点屏不重入（Gemini采纳）
    if (this.e4Phase === 'standby' && !this.started) { this.started = true; void this.runCallbackE3(); }
    else if (this.e4Phase === 'wait-bg') { void this.finishE4(); }
    else if (this.e4Phase === 'done') { void this.exportLog(); }
  }
  private onGameHide() { if (this.e4Phase === 'wait-bg' || this.e4Phase === 'running') this.e4HideSeen = true;
    this.emit({ t: 'E4-LIFECYCLE', event: 'hide', phase: this.e4Phase, atMs: Date.now(),
      state: this.cbSupport ? { ...this.cbSupport.stateSnapshot(this.currentStep + 1), physicsStep: this.currentStep } : null }); }
  private onGameShow() { if (this.e4HideSeen) this.e4ShowAfterHide = true;
    this.emit({ t: 'E4-LIFECYCLE', event: 'show', phase: this.e4Phase, atMs: Date.now(),
      hideSeen: this.e4HideSeen,
      state: this.cbSupport ? { ...this.cbSupport.stateSnapshot(this.currentStep + 1), physicsStep: this.currentStep } : null }); }
  private wxModal(title: string, content: string) {
    try { this.wxApi()?.showModal?.({ title, content, showCancel: false }); } catch (e) { /* 非微信环境忽略 */ }
  }
  private onKey(e: EventKeyboard) {
    if (e.keyCode === KeyCode.KEY_J && !this.started) { this.started = true; void this.runCallbackE3(); }
    else if (e.keyCode === KeyCode.KEY_G && !this.started) { this.started = true; void this.runAll(false); }
    else if (e.keyCode === KeyCode.KEY_F) {
      // 授权门（FIX-001）：未授权只输出 FORMAL-BLOCKED，不置 started、不调用 runAll(true)
      const decision = formalStartDecision(FORMAL_RUN_AUTHORIZED, this.started);
      if (decision === 'FORMAL-BLOCKED')
        this.emit({ t: 'FORMAL-BLOCKED', authorized: FORMAL_RUN_AUTHORIZED,
          note: '未授权：剩余9轮队列禁止启动，须用户另行明确授权' });
      else if (decision === 'start') { this.started = true; void this.runAll(true); }
    }
    else if (e.keyCode === KeyCode.KEY_H && !this.started) { this.started = true; void this.flowRead(); }
    else if (e.keyCode === KeyCode.KEY_B && !this.cbRunning) void this.exportLog();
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
    this.cbSupport?.deactivate(); this.cbSupport = null;
    this.driver = null; this.gate = null;
  }
  onDestroy() { this.teardownGeneration(); input.off(Input.EventType.KEY_DOWN, this.onKey, this);
    input.off(Input.EventType.TOUCH_START, this.onTouch, this);
    game.off(Game.EVENT_HIDE, this.onGameHide, this);
    game.off(Game.EVENT_SHOW, this.onGameShow, this); }
  // 建新代次：新 registryVersion→注册表→绑定捕获新身份回调→最后 active。
  private beginGeneration(identity: GenerationIdentity) {
    const gate = new CallbackSourceGate<{ x: number; y: number }>(identity);
    // E4修复(报告142)：微信构建下Map解构迭代取到undefined值致platformId抛错，
    // 全适配层改forEach回调取键值，不用entries解构/for-of解构。
    this.registered.forEach((r, colliderId) => {
      gate.register(colliderId, { platformId: r.platformId, readVel: () => {
        const pv = new Vec3(); r.rb.getLinearVelocity(pv); // 出参写法（报告109）
        return { x: pv.x, y: pv.z }; } }); });
    this.gate = gate; this.boundHandlers = [];
    for (const kind of ['onCollisionEnter', 'onCollisionStay', 'onCollisionExit'] as const) {
      const handler = gate.bindHandler(identity, (ev: any) => this.deliverContact(kind, ev, gate));
      this.boundHandlers.push({ kind, handler });
      const fn = (e: any) => { const other = e?.otherCollider; if (!other) return;
        if (this.resetting) { this.emit({ t: 'RESET-CONTACT', kind,
          otherUuid: other.uuid, otherName: other.node?.name }); return; }
        const type = kind === 'onCollisionEnter' ? 'enter'
          : kind === 'onCollisionStay' ? 'stay' : 'exit';
        // 拒绝日志标志位以真实计数差为准，不写死（REVISE-001 问题二/日志）。
        const g0 = { ...gate.diagnostics };
        const sup = this.activeSupport();
        const s0 = sup ? { ...sup.diagnostics } : null;
        const stateBefore = sup ? { ...sup.stateSnapshot(this.currentStep + 1),
          physicsStep: this.currentStep } : null;
        const r: any = handler({ type, colliderId: other.uuid,
          idSource: 'collider.uuid', physicsStep: this.currentStep, rawEvent: e });
        // 源头门拒绝（未进 deliverContact）在此记；接收端拒绝已由
        // deliverContactEvent 记 CONTACT-REJECTED（delivered=true），不重复记。
        if (!r?.ok && !r?.delivered) this.emit({ t: 'CONTACT-REJECTED',
          kind: type, step: this.currentStep, colliderId: other.uuid, platformId: null,
          callbackIdentity: identity,
          currentIdentity: sup ? { sceneId: sup.registry.sceneId,
            sceneVersion: sup.registry.sceneVersion,
            registryVersion: sup.registry.registryVersion } : { ...gate.identity },
          rejectReason: r?.reason ?? 'no-driver',
          flags: { registeredQueried: gate.diagnostics.registeredQueries > g0.registeredQueries,
            platformVelRead: gate.diagnostics.platformVelReads > g0.platformVelReads,
            colliderMapQueried: !!s0 && !!sup
              && sup.diagnostics.colliderMapQueries > s0.colliderMapQueries,
            platformIdMapped: !!s0 && !!sup
              && sup.diagnostics.platformIdMappings > s0.platformIdMappings },
          stateBefore,
          stateAfter: sup ? { ...sup.stateSnapshot(this.currentStep + 1),
            physicsStep: this.currentStep } : null,
          gateDiagnostics: { ...gate.diagnostics },
          supportDiagnostics: sup ? { ...sup.diagnostics } : null });
      };
      this.contactHandlers.push({ kind, fn });
      this.capCollider!.on(kind as any, fn);
    }
    gate.activate();
  }
  // 身份已通过源头门后才执行：提取法线/接触点→deliverContactEvent 接收端再验。
  // REVISE-001 问题一：接收端拒绝即终点，本函数不查 this.registered、
  // platformId 只取接收端真实映射返回值，拒绝日志由 ContactDelivery 统一记。
  private activeSupport() { return this.driver?.support ?? this.cbSupport; }
  private deliverContact(kind: string, ev: any, gate: CallbackSourceGate<{ x: number; y: number }>) {
    const sup = this.activeSupport();
    if (!sup) return { ok: false, reason: 'no-driver', contactId: null, platformId: null };
    let normal = null, point = null;
    const c = ev.rawEvent?.contacts?.[0]; // IContactEquation 无 .normal，须 getWorldNormalOnA（报告93）
    if (c?.getWorldNormalOnA) { const o = new Vec3(); c.getWorldNormalOnA(o);
      normal = { x: o.x, y: o.y, z: o.z }; }
    if (c?.getWorldPointOnA) { const o = new Vec3(); c.getWorldPointOnA(o);
      point = { x: o.x, y: o.y, z: o.z }; }
    const { result, log } = deliverContactEvent(sup,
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
        platforms: this.registeredPlatforms() };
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
    return this.registeredPlatforms().map(p =>
      ({ platformId: p.platformId, colliderId: p.colliders[0].colliderId, idSource: 'collider.uuid' }));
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

  // ===== E3真实回调链验证（YLJ-CPRIME-CREATOR-BULLET-CALLBACK-E3-001）=====
  // J键一键：A当前代次真实Enter/Stay/Exit x3循环；B代次切换旧闭包受控注入
  // （controlled-injection，非Bullet真实排队迟到回调）拒绝不污染+新合法真实接触；
  // C源头通过接收端拒绝（错位support受控dispatch，标注mock-mismatched-support）；
  // D拒绝后合法真实接触恢复。不用PrepDriver运动，只验接触身份链。
  private registeredPlatforms() {
    const out: { platformId: string; colliders: { colliderId: string; idSource: 'collider.uuid' }[] }[] = [];
    this.registered.forEach((r, colliderId) => out.push(
      { platformId: r.platformId, colliders: [{ colliderId, idSource: 'collider.uuid' as const }] }));
    return out; }
  private cbPlatformColliderId() {
    let found = '';
    this.registered.forEach((r, id) => { if (r.platformId === 'platform-1') found = id; });
    return found; }
  private cbRegistry(identity: GenerationIdentity) {
    return { ...identity, platforms: this.registeredPlatforms() }; }
  private cbNewGeneration(scenario: string, mismatchSupport = false) {
    const oldHandlers = this.boundHandlers; const oldIdentity = this.gate ? { ...this.gate.identity } : null;
    this.teardownGeneration(); this.resetContacts();
    // 分离起始位（不步进）：防无enter先exit的orphan污染新代次账本
    this.charRb.node.setPosition(0, 2.5, 0);
    this.charRb.setLinearVelocity(new Vec3(0, 0, 0)); this.charRb.wakeUp();
    PhysicsSystem.instance.syncSceneToPhysics();
    const identity: GenerationIdentity = { sceneId: 'cprime-prep-scene', sceneVersion: 'v1',
      registryVersion: 'registry-' + (++this.generationSeq) };
    const supportIdentity = mismatchSupport
      ? { ...identity, registryVersion: identity.registryVersion + '-mismatch' } : identity;
    this.emit({ t: 'CB-REGISTERED', scenario, size: this.registered.size, platforms: this.registeredPlatforms() });
    this.cbSupport = new SupportContactAdapter(this.cbRegistry(supportIdentity),
      { runId: 'CB-E3-' + scenario, epochId: 'cb-e3', configVersion: 'prep-cfg1' });
    this.beginGeneration(identity);
    this.emit({ t: 'CB-GENERATION', scenario, identity, supportIdentity,
      mismatchSupport, colliderId: this.cbPlatformColliderId(), idSource: 'collider.uuid',
      note: mismatchSupport ? 'mock-mismatched-support:接收端代次故意错位受控条件' : 'matched' });
    return { identity, support: this.cbSupport, oldHandlers, oldIdentity };
  }
  private cbCounts(sup: SupportContactAdapter) {
    const ok = (k: string) => sup.events.filter(e => e.type === k && e.reason === 'ok').length;
    return { enter: ok('enter'), stay: ok('stay'), exit: ok('exit'),
      anomaly: sup.events.filter(e => e.type === 'anomaly').length }; }
  private cbStep(n: number) { for (let i = 0; i < n && !this.aborted; i++) {
    this.currentStep++; this.rawStep(); } }
  private cbTeleport(y: number) { this.charRb.node.setPosition(0, y, 0);
    this.charRb.setLinearVelocity(new Vec3(0, 0, 0)); this.charRb.wakeUp();
    PhysicsSystem.instance.syncSceneToPhysics(); }
  // 真实物理循环：分离→落下等Enter(上限90步)→Stay12步→快照→抬离等Exit(上限30步)
  private cbDropCycle(scenario: string, trial: number, sup: SupportContactAdapter) {
    this.cbTeleport(3); this.cbStep(8);
    const before = this.cbCounts(sup);
    this.cbTeleport(1.8);
    let waited = 0;
    while (this.cbCounts(sup).enter <= before.enter && waited < 90 && !this.aborted) {
      this.cbStep(1); waited++; }
    this.cbStep(12);
    const snapMid = { ...sup.stateSnapshot(this.currentStep + 1), physicsStep: this.currentStep };
    const mid = this.cbCounts(sup);
    this.cbTeleport(3); let waitedExit = 0;
    while (this.cbCounts(sup).exit <= mid.exit && waitedExit < 30 && !this.aborted) {
      this.cbStep(1); waitedExit++; }
    this.cbStep(3);
    const after = this.cbCounts(sup);
    const delta = { enter: after.enter - before.enter, stay: after.stay - before.stay,
      exit: after.exit - before.exit, anomaly: after.anomaly - before.anomaly };
    const pass = delta.enter >= 1 && delta.stay >= 1 && delta.exit >= 1
      && snapMid.supportValid && snapMid.platformId === 'platform-1';
    this.emit({ t: 'CB-CYCLE', scenario, trial, source: 'real-physics',
      colliderId: this.cbPlatformColliderId(), waitedEnterSteps: waited,
      waitedExitSteps: waitedExit, delta, snapMid,
      stateAfter: { ...sup.stateSnapshot(this.currentStep + 1), physicsStep: this.currentStep },
      gateDiagnostics: this.gate ? { ...this.gate.diagnostics } : null,
      supportDiagnostics: { ...sup.diagnostics }, verdict: pass ? 'PASS' : 'FAIL' });
    return pass;
  }
  private cbInject(label: string, scenario: string, invoke: () => any) {
    const sup = this.activeSupport(); const gate = this.gate;
    const g0 = gate ? { ...gate.diagnostics } : null;
    const s0 = sup ? { ...sup.diagnostics } : null;
    const stateBefore = sup ? { ...sup.stateSnapshot(this.currentStep + 1),
      physicsStep: this.currentStep } : null;
    const result = invoke();
    const stateAfter = sup ? { ...sup.stateSnapshot(this.currentStep + 1),
      physicsStep: this.currentStep } : null;
    const flags = { registeredQueried: !!g0 && !!gate && gate.diagnostics.registeredQueries > g0.registeredQueries,
      platformVelRead: !!g0 && !!gate && gate.diagnostics.platformVelReads > g0.platformVelReads,
      colliderMapQueried: !!s0 && !!sup && sup.diagnostics.colliderMapQueries > s0.colliderMapQueries,
      platformIdMapped: !!s0 && !!sup && sup.diagnostics.platformIdMappings > s0.platformIdMappings };
    const stateUnchanged = JSON.stringify(stateBefore) === JSON.stringify(stateAfter);
    this.emit({ t: 'CB-INJECT', label, scenario, source: 'controlled-injection',
      note: '受控注入非Bullet真实排队迟到回调', step: this.currentStep,
      colliderId: this.cbPlatformColliderId(), result, flags, stateUnchanged,
      stateBefore, stateAfter,
      gateDiagnostics: gate ? { ...gate.diagnostics } : null,
      supportDiagnostics: sup ? { ...sup.diagnostics } : null });
    return { result, flags, stateUnchanged };
  }
  private async runCallbackE3() {
    this.cbRunning = true; this.e4Phase = 'running'; this.logFileName = 'CPRIME-CALLBACK-E4-log.txt';
    const verdicts: Record<string, string> = {};
    try {
      const ps = PhysicsSystem.instance;
      this.emit({ t: 'CB-BEGIN', task: 'YLJ-CPRIME-WECHAT-E4-001',
        runId: 'CB-E4-' + Date.now(), creatorVersion: VERSION, env: this.envInfo(),
        physics: { autoSimulation: ps.autoSimulation, fixedTimeStep: ps.fixedTimeStep,
          maxSubSteps: ps.maxSubSteps, gravity: ps.gravity },
        bulletBackend: 'UNVERIFIED-须项目设置截图确认物理引擎=Bullet',
        entry: 'TOUCH_OR_KEY_J', forbidden: 'F=39轮正式矩阵禁按,G/H不属于本任务' });
      // A：当前代次真实接触3循环
      const a = this.cbNewGeneration('A');
      const aResults = [1, 2, 3].map(trial => this.cbDropCycle('A', trial, a.support));
      verdicts.A = aResults.every(Boolean) ? 'PASS' : 'FAIL';
      await new Promise(r => setTimeout(r, 50));
      // B：代次切换（同collider uuid、registryVersion切换）旧闭包受控注入
      const b = this.cbNewGeneration('B');
      const colId = this.cbPlatformColliderId();
      const injEv = (type: string) => ({ type, colliderId: colId, idSource: 'collider.uuid',
        physicsStep: this.currentStep, normal: { x: 0, y: 1, z: 0 },
        contactPoint: { x: 0, y: 0.4, z: 0 } });
      const oldEnter = b.oldHandlers.find(h => h.kind === 'onCollisionEnter')!.handler;
      const oldExit = b.oldHandlers.find(h => h.kind === 'onCollisionExit')!.handler;
      const b1 = this.cbInject('B-old-closure-enter', 'B', () => oldEnter(injEv('enter')));
      const b2 = this.cbInject('B-old-identity-dispatch-new-gate', 'B',
        () => this.gate!.dispatch(b.oldIdentity, injEv('enter'),
          (ev: any) => this.deliverContact('onCollisionEnter', ev, this.gate!)));
      // 新代次合法真实接触建立支撑（drop不抬离，保留支撑供旧exit注入对照）
      const bBefore = this.cbCounts(b.support);
      this.cbTeleport(1.8); let w = 0;
      while (this.cbCounts(b.support).enter <= bBefore.enter && w < 90 && !this.aborted) {
        this.cbStep(1); w++; }
      this.cbStep(12);
      const bSnap = { ...b.support.stateSnapshot(this.currentStep + 1), physicsStep: this.currentStep };
      const b3 = this.cbInject('B-old-closure-exit-after-established', 'B', () => oldExit(injEv('exit')));
      const bLegal = this.cbCounts(b.support).enter > bBefore.enter
        && bSnap.supportValid && bSnap.platformId === 'platform-1';
      this.cbTeleport(3); this.cbStep(10); // 真实分离收尾
      const bRejectOk = [b1, b2, b3].every(x => !x.result?.ok && x.stateUnchanged
        && !x.flags.registeredQueried && !x.flags.platformVelRead
        && !x.flags.colliderMapQueried && !x.flags.platformIdMapped);
      verdicts.B = bRejectOk && bLegal ? 'PASS' : 'FAIL';
      this.emit({ t: 'CB-SCENARIO', scenario: 'B', verdict: verdicts.B, bLegal, bSnap,
        oldIdentity: b.oldIdentity, newIdentity: b.identity, colliderId: colId });
      await new Promise(r => setTimeout(r, 50));
      // C：源头通过、接收端拒绝（错位support受控dispatch）
      const c = this.cbNewGeneration('C', true);
      const curEnter = this.boundHandlers.find(h => h.kind === 'onCollisionEnter')!.handler;
      const c1 = this.cbInject('C-source-pass-receiver-rejects', 'C', () => curEnter(injEv('enter')));
      verdicts.C = !c1.result?.ok && c1.stateUnchanged && c1.flags.registeredQueried
        && c1.flags.platformVelRead && !c1.flags.colliderMapQueried
        && !c1.flags.platformIdMapped ? 'PASS' : 'FAIL';
      this.emit({ t: 'CB-SCENARIO', scenario: 'C', verdict: verdicts.C,
        source: 'mock-mismatched-support-controlled-dispatch' });
      await new Promise(r => setTimeout(r, 50));
      // D：换回与gate同代次support（test-only），合法真实接触恢复
      this.cbSupport?.deactivate();
      this.cbSupport = new SupportContactAdapter(this.cbRegistry(c.identity),
        { runId: 'CB-E3-D', epochId: 'cb-e3', configVersion: 'prep-cfg1' });
      this.emit({ t: 'CB-D-SWAP', note: 'test-only:接收端换回与源头同代次support',
        identity: c.identity });
      verdicts.D = this.cbDropCycle('D', 1, this.cbSupport) ? 'PASS' : 'FAIL';
    } catch (err) {
      this.emit({ t: 'CB-FAILED', error: String(err), stack: (err as any)?.stack ?? null, verdicts });
    }
    this.e4Verdicts = verdicts;
    this.emit({ t: 'CB-END', verdicts, aborted: this.aborted,
      evidenceBoundary: 'A/B合法/D为真实物理回调；B旧闭包与C为受控注入，不等于Bullet真实排队迟到回调；E5玩家未验证',
      bulletBackend: 'UNVERIFIED-须项目设置截图确认' });
    this.cbRunning = false; this.e4Phase = 'wait-bg';
    this.emit({ t: 'E4-WAIT-BACKGROUND', verdicts,
      note: '请切到后台(按Home/切微信)等2秒再切回来，然后点一下屏幕收尾' });
    this.wxModal('A-D跑完', '判定 ' + JSON.stringify(verdicts) + '。请切后台等2秒再回来，点屏幕收尾复制日志。');
    await this.exportLog(); // 先存一份，收尾再导完整版
  }
  private async finishE4() {
    if (this.e4Phase !== 'wait-bg') return; this.e4Phase = 'done';
    const lifecycle = this.e4HideSeen && this.e4ShowAfterHide ? 'PASS' : 'UNVERIFIED';
    this.emit({ t: 'E4-END', verdicts: this.e4Verdicts, lifecycle,
      hideSeen: this.e4HideSeen, showAfterHide: this.e4ShowAfterHide, env: this.envInfo(),
      note: lifecycle === 'PASS' ? '前后台切换已观测' : '未观测到完整hide->show，lifecycle不判PASS' });
    await this.exportLog();
    this.wxModal('E4收尾', 'A-D ' + JSON.stringify(this.e4Verdicts) + ' 前后台 ' + lifecycle + '。日志已复制，粘贴发回；没复制成功再点屏幕重试。');
  }
  private async exportLog() {
    try {
      const payload = this.log.join('\n');
      const sha = (await sha256HexAsync(new TextEncoder().encode(payload))).hash;
      const fileText = payload + '\n[PREP] ' + JSON.stringify({ t: 'EXPORT-SHA256', sha256: sha });
      const wx = this.wxApi();
      if (wx) { // 微信环境：全量存storage+剪贴板复制（失败降级摘要），console全量
        let clip = 'not-tried';
        try { sys.localStorage.setItem('YLJ-CPRIME-E4-LOG', fileText); } catch (e) { /* 记录于下行 */ }
        try { await new Promise<void>((res, rej) => wx.setClipboardData({ data: fileText,
          success: () => res(), fail: (e: any) => rej(e) })); clip = 'full-ok'; }
        catch (e) { clip = 'full-fail:' + JSON.stringify(e);
          try { await new Promise<void>((res, rej) => wx.setClipboardData({
            data: 'E4日志摘要 sha256=' + sha + ' bytes=' + fileText.length + ' verdicts=' + JSON.stringify(this.e4Verdicts),
            success: () => res(), fail: (e2: any) => rej(e2) })); clip += '|summary-ok'; }
          catch (e2) { clip += '|summary-fail'; } }
        console.log('[PREP] ' + JSON.stringify({ t: 'E4-LOG-EXPORT', sha256: sha,
          bytes: fileText.length, clipboard: clip, storageKey: 'YLJ-CPRIME-E4-LOG' }));
        return;
      }
      const blob = new Blob([fileText], { type: 'text/plain;charset=utf-8' });
      const back = await blob.text(); // Blob 同进程读回 ≠ 真实持久化独立读回（仍 UNVERIFIED）
      const backSha = (await sha256HexAsync(new TextEncoder().encode(back.split('\n[PREP] {"t":"EXPORT-SHA256"')[0]))).hash;
      if (backSha !== sha) { console.error('EXPORT-FAILED blob-readback-mismatch'); return; }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = this.logFileName ?? (this.flowReadMode ? 'CPRIME-REMAINING-READ-log.txt' : 'CPRIME-REMAINING001-log.txt');
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    } catch (e) { console.error('EXPORT-FAILED', e); }
  }
}
