// CocosBulletCPrimeAdapter — Creator 3.8.6 + Bullet 真实物理接线（YLJ-CPRIME-E3-PREP-001）
// 只接线不含算法：建场景、真实接触回调→SupportContactAdapter、PhysicsPort 真实实现、
// 日志自动下载（真实 SHA256 + Blob 同进程读回）。本轮只准备，未运行 Creator，全部 UNVERIFIED。
import { _decorator, Component, Node, Vec3, MeshRenderer, RigidBody, BoxCollider,
  CapsuleCollider, PhysicsMaterial, PhysicsSystem, input, Input, KeyCode, EventKeyboard } from 'cc';
import { PrepDriver, summarizeApplyForce, type StepInput } from './PrepDriver.ts';
import { prepAInput, formalInput, gapInput, GAP_M5_01_QUEUE, FORMAL_RUN_AUTHORIZED, formalStartDecision, type FormalScenario, type GapScenario } from './PrepSceneInput.ts';
import { sha256HexAsync } from './Sha256.ts';
const { ccclass } = _decorator;

const GROUND = 1, CHAR = 2, PROP = 4;
type Scenario = 'A-m5' | 'B-m6' | 'C-support'; // 旧准备场景（FIX-001：与正式场景明确区分）
const SCENARIOS: { id: Scenario; steps: number }[] = [
  { id: 'A-m5', steps: 140 }, { id: 'B-m6', steps: 220 }, { id: 'C-support', steps: 300 }];
// GAP-M5-01 正常Recover收敛专项四轮队列（正常3+反向1，CPrime，每轮240步，
// runId独立命名空间GAP-M5-01-*）。用户已授权夹具实施，按 F 启动4轮；
// 按 G 跑旧准备场景（勿按）。历史队列定义保留在PrepSceneInput供对照。
interface RunItem { id: string; steps: number; architecture: 'B' | 'CPrime';
  formal?: FormalScenario | GapScenario; runId?: string; trial?: number;
  kind?: string; queueIndex?: number }
const FORMAL_RUNS: RunItem[] = GAP_M5_01_QUEUE.map(r => ({ id: r.scenario, steps: r.steps,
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
  private currentStep = 0; private scenario: string = 'A-m5';
  private resetting = false; // 场景间物理分离复位期：接触事件只记录不喂任何 driver（报告111）

  onLoad() {
    const ps = PhysicsSystem.instance;
    ps.autoSimulation = false; ps.fixedTimeStep = 1 / 60;
    ps.maxSubSteps = 1; ps.gravity = new Vec3(0, -9.8, 0);
    this.buildScene();
    input.on(Input.EventType.KEY_DOWN, this.onKey, this);
    this.emit({ t: 'PREP-STANDBY', note: 'GAP-M5-01专项：按 F 只按一次启动4轮(正常收敛x3+反向超阈x1,CPrime,每轮240步)；不要按G；B 导出；X 中止。未自动运行，日志自动下载。',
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
          note: '未授权：GAP-M5-01四轮队列禁止启动，须用户另行明确授权' });
      else if (decision === 'start') { this.started = true; void this.runAll(true); }
    }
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
    const plat2 = this.box('Platform2', new Vec3(6, 0.2, 0), new Vec3(3, 0.4, 3), RigidBody.Type.KINEMATIC, PROP);
    this.plat2Rb = plat2.rb;
    const char = new Node('FixtureChar'); char.setPosition(0, 1.05, 0); this.node.addChild(char);
    char.addComponent(MeshRenderer);
    this.charRb = char.addComponent(RigidBody);
    this.charRb.type = RigidBody.Type.DYNAMIC; this.charRb.mass = 5;
    this.charRb.useGravity = true; this.charRb.allowSleep = false;
    this.charRb.angularFactor = new Vec3(0, 0, 0);
    const cap = char.addComponent(CapsuleCollider);
    cap.radius = 0.35; cap.cylinderHeight = 0.6;
    const mat = new PhysicsMaterial(); mat.friction = 0.5; mat.restitution = 0.1;
    cap.sharedMaterial = mat; cap.setGroup(CHAR); cap.setMask(GROUND | PROP);
    // 平台注册表：colliderId 实读 uuid，idSource=collider.uuid；node.name 不作身份
    this.registered.set(plat.col.uuid, { platformId: 'platform-1', rb: plat.rb });
    this.registered.set(plat2.col.uuid, { platformId: 'platform-2', rb: plat2.rb });
    for (const kind of ['onCollisionEnter', 'onCollisionStay', 'onCollisionExit'] as const)
      cap.on(kind, (e: any) => this.onContact(kind, e));
  }
  private onContact(kind: string, e: any) {
    const other = e?.otherCollider; if (!other) return;
    if (this.resetting) { this.emit({ t: 'RESET-CONTACT', kind,
      otherUuid: other.uuid, otherName: other.node?.name }); return; }
    const reg = this.registered.get(other.uuid);
    if (!reg) { this.emit({ t: 'CONTACT-UNREGISTERED', kind, step: this.currentStep,
      otherUuid: other.uuid, otherName: other.node?.name }); return; } // 不喂适配器，防 anomaly 毒化
    let normal = null, point = null;
    const c = e.contacts?.[0]; // IContactEquation 无 .normal，须 getWorldNormalOnA（报告93实证）
    if (c?.getWorldNormalOnA) { const o = new Vec3(); c.getWorldNormalOnA(o);
      normal = { x: o.x, y: o.y, z: o.z }; }
    if (c?.getWorldPointOnA) { const o = new Vec3(); c.getWorldPointOnA(o);
      point = { x: o.x, y: o.y, z: o.z }; }
    const pv = new Vec3(); reg.rb.getLinearVelocity(pv); // 出参写法：getLinearVelocity 无返回值（报告109实测）
    const type = kind === 'onCollisionEnter' ? 'enter' : kind === 'onCollisionStay' ? 'stay' : 'exit';
    const r = this.driver?.support.contactEvent({ type, colliderId: other.uuid,
      idSource: 'collider.uuid', physicsStep: this.currentStep, normal,
      contactPoint: point, platformVel: { x: pv.x, y: pv.z } });
    this.emit({ t: 'CONTACT', kind: type, step: this.currentStep, platformId: reg.platformId,
      normal, point, platformVel: { x: pv.x, z: pv.z }, result: r });
  }
  private inputFor(s: number, formal?: FormalScenario | GapScenario): StepInput {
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
      const registry = { sceneId: 'cprime-prep-scene', sceneVersion: 'v1', registryVersion: 'registry-v1',
        platforms: [...this.registered.entries()].map(([colliderId, r]) =>
          ({ platformId: r.platformId, colliders: [{ colliderId, idSource: 'collider.uuid' as const }] })) };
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
        drivePlatform: (s: number) => { // C 场景平台恒速1m/s，位置速度一致后 sync
          if (this.scenario !== 'C-support') return;
          this.platRb.setLinearVelocity(new Vec3(1, 0, 0));
          this.platNode.setPosition(s / 60, 0.2, 0);
          PhysicsSystem.instance.syncSceneToPhysics();
          this.platRb.setLinearVelocity(new Vec3(1, 0, 0));
        },
        stepPhysics: (s: number) => { this.currentStep = s; this.rawStep(); },
      };
      this.driver = new PrepDriver(runId, 'prep-cfg1', registry, port, o => this.emit(o),
        { architecture: sc.architecture, scenario: sc.id });
      this.emit({ t: 'RUN-BEGIN', runId, scenario: sc.id, architecture: sc.architecture,
        formal: !!sc.formal, steps: sc.steps, trial: sc.trial ?? null,
        kind: sc.kind ?? 'prep', queueIndex: sc.queueIndex ?? null,
        queueTotal: sc.formal ? FORMAL_RUNS.length : null,
        initialState: { pos: { x: 0, y: 1.05, z: 0 }, vel: { x: 0, y: 0, z: 0 }, mass: this.charRb.mass },
        config: { fixedTimeStep: 1 / 60, gravityY: -9.8, configVersion: 'prep-cfg1' }, registry,
        impulseMask: 'B历史0.85未启用-报告79预登记/99登记架构差异,外部冲量B/C同dv直加',
        testOnlyCfg: 'burstMaxSteps=5,recoverMaxSteps=10,velocityEpsilon=0.1,recoverConvergeSteps=3,guardStrength=4',
        cooldown650ms: 'UNVERIFIED-布尔门控输入驱动,非真实650ms计时' });
      try {
        let s = 0;
        for (; s < sc.steps && !this.aborted; s++) this.driver.step(s + 1, this.inputFor(s + 1, sc.formal));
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
    await this.exportLog(); // 自动下载，不让用户手动另存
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
      a.href = URL.createObjectURL(blob); a.download = 'CPRIME-GAPM501-log.txt';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    } catch (e) { console.error('EXPORT-FAILED', e); }
  }
}
