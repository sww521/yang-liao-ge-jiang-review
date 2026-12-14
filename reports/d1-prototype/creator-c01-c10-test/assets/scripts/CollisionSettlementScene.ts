// creator-c01-c10-test stage 1: skeleton + C01/C07 fixture preparation.
// Independent package; does NOT modify A-E / C11-C12 passed packages, formal
// project, v1.1.4 or old sandbox. C02-C06/C08-C10 are NOT implemented in
// this stage and stay UNVERIFIED. C07 is DATA-ONLY (tolerance unapproved).
// All speeds/masses/impulses/gap below are FIXTURE CANDIDATES, not product
// values. UNVERIFIED until Windows Creator 3.8.6 + Bullet run after review;
// do not run before ChatGPT review of this stage.
// Manual fixed step skeleton same pattern as verified packages:
// pre-step -> syncSceneToPhysics -> step(FIXED,FIXED,1) -> emitEvents -> post.
// Groups reuse C11/C12 measured values: ground1 sheep2 box4 sense8,
// masks 6/9/5/2. BoxEntity(Dynamic)+BoxSense(Trigger child, no RigidBody).
// APIs removed in 3.8.6 (measured undefined in C11/C12) are never touched.
// DIAGNOSTIC BUILD (2026-12-14): DIAG-* buffered read-only sampling
// (velocity timing chain, writers, trigger/overlap, max-intrusion step).
// INTERNAL-TARGET FIX (2026-12-14, after A/B ground-contact run -02):
// control limit aims at CLAMP_INTERNAL_TARGET=0.015m; verdict standard
// stays scriptGeomMaxIntrusion <= CLAMP_GAP=0.02m (not relaxed, no
// failure condition removed). No physics parameter, grouping, impulse
// or verdict logic changed. scriptGeomIntrusion is Node-coordinate
// geometry under script clamp, NOT Bullet penetration.
import { _decorator, Component, Node, Vec3, RigidBody, BoxCollider,
  CapsuleCollider, PhysicsSystem, ERigidBodyType, Label, Canvas, Camera,
  DirectionalLight, MeshRenderer, utils, Material, Color } from 'cc';
import { DiagLog } from './DiagLog';
import { SettlementLedger, theoreticalDeltaV, threePointDeltas, planFixedSteps } from './SettlementLedger';
const { ccclass } = _decorator;
const FIXED = 1 / 60; const MAX_SUB = 4;
const G = { GROUND: 1, SHEEP: 2, BOX: 4, SENSE: 8 };
// Fixture candidates (待标定, not product numbers):
// C01 impulse candidate =1 (dv=1m/s < sheep 2m/s): with dv=3 the box
// would outrun the sheep and continuous contact to cooldown expiry
// would be physically impossible to verify. Fixture candidates only.
// CLAMP_GAP=0.02 is the frozen verdict standard. The control limit
// aims 5mm inside it (CLAMP_INTERNAL_TARGET=0.015): Creator/Bullet
// diag run e9de6b4d measured max intrusion 0.020107 (creep past a
// limit aimed exactly at 0.02; position integrates at pre-write
// velocity and ground contact swallows small negative commands,
// A/B run -02). Margin 0.005 >> measured exceedance 0.000107.
// Internal target only tightens control; it never relaxes verdict.
const C01_SHEEP_SPEED = 2, C01_BOX_MASS = 1, C01_IMPULSE_X = 1, CLAMP_GAP = 0.02;
const CLAMP_INTERNAL_TARGET = 0.015;
const C07_MASSES = [1, 4], C07_SPEEDS = [1, 2, 3]; // impulse Jx = 1.5*speed candidate
// Diagnostic run id: unique per preview start, owned by DiagLog
// (this.diag.runId); no fixed id, no cross-run log accumulation.
interface Rec { node: Node; rb: RigidBody | null; col: any; id: string }

@ccclass('CollisionSettlementScene')
export class CollisionSettlementScene extends Component {
  private diag = new DiagLog();
  private simStep = 0; private phase = 'boot'; private phaseStep = 0;
  private accumulator = 0; private manualOk = false; private eventSeq = 0;
  private droppedMs = 0; private truncatedMs = 0; // MAX_SUB drop vs dt-cap truncation, separate
  private label: Label | null = null;
  private sheep!: Rec; private ground!: Rec; private box!: Rec; private sense!: Rec;
  private ledger = new SettlementLedger();
  private targetId = 'box-light-1';
  private pending: { targetId: string; enterStep: number } | null = null;
  private counts: Record<string, number> = {};
  private impulseCount = 0; private settleGain = 0; private cooldownSetMs = 0;
  private scriptGeomMaxIntrusion = 0; // Node-coordinate geometry under script Motor clamp; NOT Bullet penetration evidence
  private clampCount = 0;
  private configOkBuild = false;
  private c01EnterStep = -1; private c01ExitStep = -1; private c01SettleStep = -1;
  private c01StayCount = 0; private c01OverlapSteps = 0;
  private c01OverlapBrokenStep = -1; private c01CooldownExpiryStep = -1;
  private c01OverlapEstablishedStep = -1; // geometric overlap first true (stage 2)
  private c07Group = 0; private c07Rows: string[] = [];
  private sample: any = null; // three-point sampling in flight
  // --- diagnostic-only state (read-only sampling, buffered to avoid
  // per-step console cost; flushed at C01 verdict) ---
  private diagLines: [string, string][] = [];
  private diagWriteSeq = 0; private diagPending: any = null;
  private diagPrevOverlap: boolean | null = null;
  private diagFirstStayLogged = false;
  private diagMaxPen = -Infinity; private diagMaxInfo = '';
  private diagFirstExceedStep = -1;

  onLoad() {
    const ps: any = PhysicsSystem.instance;
    this.manualOk = !!ps && typeof ps.step === 'function' &&
      typeof ps.syncSceneToPhysics === 'function' && typeof ps.emitEvents === 'function';
    this.diag.log('ENV', `PhysicsSystem exists=${!!ps} step=${typeof ps?.step} ` +
      `sync=${typeof ps?.syncSceneToPhysics} emit=${typeof ps?.emitEvents} manualOk=${this.manualOk} stage=1(C01/C07 prepared,C02-C06/C08-C10 UNVERIFIED)`);
    this.diag.log('ENV', 'Backend must be Bullet; builtin run is INVALID. Fixture candidates only, not product values.');
    if (ps) { ps.fixedTimeStep = FIXED; ps.maxSubSteps = MAX_SUB; ps.autoSimulation = false;
      if (typeof ps.resetAccumulator === 'function') ps.resetAccumulator(0); }
    this.buildWorld(); this.readBackAll('after-build'); this.configOkBuild = this.verifyConfig('after-build');
    if (!this.manualOk) { this.diag.log('ENV', 'BLOCKED manual step APIs missing; all UNVERIFIED'); this.finish(); return; }
    this.startC01();
  }

  private mat(r: number, g: number, b: number): Material {
    const m = new Material(); m.initialize({ effectName: 'builtin-standard' });
    m.setProperty('mainColor', new Color(r, g, b, 255)); return m;
  }
  private boxMesh(sx: number, sy: number, sz: number): any {
    const u: any = utils as any; const fn = u?.MeshUtils?.createMesh ?? u?.createMesh;
    if (typeof fn !== 'function') { this.diag.log('ENV', 'BLOCKED mesh API missing'); return null; }
    const x = sx / 2, y = sy / 2, z = sz / 2;
    const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
    const faces: [number[][], number[]][] = [
      [[[-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z]],[0,0,1]], [[[x,-y,-z],[-x,-y,-z],[-x,y,-z],[x,y,-z]],[0,0,-1]],
      [[[x,-y,z],[x,-y,-z],[x,y,-z],[x,y,z]],[1,0,0]], [[[-x,-y,-z],[-x,-y,z],[-x,y,z],[-x,y,-z]],[-1,0,0]],
      [[[-x,y,z],[x,y,z],[x,y,-z],[-x,y,-z]],[0,1,0]], [[[-x,-y,-z],[x,-y,-z],[x,-y,z],[-x,-y,z]],[0,-1,0]]];
    faces.forEach(([verts, n], f) => { verts.forEach(v => { pos.push(v[0],v[1],v[2]); nor.push(n[0],n[1],n[2]); });
      uv.push(0,0,1,0,1,1,0,1); const b = f * 4; idx.push(b,b+1,b+2,b,b+2,b+3); });
    return fn.call(u?.MeshUtils ?? u, { positions: pos, normals: nor, uvs: uv, indices: idx,
      minPos: {x:-x,y:-y,z:-z}, maxPos: {x,y,z} });
  }
  private setGM(col: any, group: number, mask: number, id: string) {
    try { col.setGroup(group); } catch (e) { this.diag.log('GM', `${id} setGroup threw ${e}`); }
    try { col.setMask(mask); } catch (e) { this.diag.log('GM', `${id} setMask threw ${e}`); }
    this.diag.log('GM', `${id} intended(group=${group} mask=${mask}) readBack(group=${col.getGroup?.()} mask=${col.getMask?.()}) match=${col.getGroup?.() === group && col.getMask?.() === mask}`);
  }
  private watch(col: any, id: string) {
    const kinds: [string, string][] = [['onCollisionEnter','collision-enter'],
      ['onCollisionExit','collision-exit'],['onTriggerEnter','trigger-enter'],
      ['onTriggerStay','trigger-stay'],['onTriggerExit','trigger-exit']];
    kinds.forEach(([ev, kind]) => col.on(ev, (e: any) => this.onEvent(kind, id, e), this));
  }
  private onEvent(kind: string, id: string, e: any) {
    const other = e?.otherCollider?.node?.name ?? '?';
    const key = `${this.phase}|${kind}|${id}<->${other}`;
    this.counts[key] = (this.counts[key] ?? 0) + 1;
    // Diagnostic: trigger/collision events with coordinates. Events fire
    // inside emitEvents() BEFORE simStep++ in runSimStep, so raw simStep
    // here equals the executing diagStep; step-end STEP-C01 logs diagStep+1.
    if (this.phase === 'C01' && id === 'sheep' &&
        (other === 'box-sense' || other === 'box-entity')) {
      const sp = this.sheep.node.worldPosition, bp = this.box.node.worldPosition;
      const overlapNow = sp.x + 0.35 >= bp.x - 0.7 && sp.x - 0.35 <= bp.x + 0.7;
      if (kind !== 'trigger-stay' || !this.diagFirstStayLogged) {
        if (kind === 'trigger-stay') this.diagFirstStayLogged = true;
        this.diagNow('DIAG-TRIGGER', kind, this.simStep,
          `pair=${id}<->${other} overlapNow=${overlapNow} stayCountBeforeThisEvent=${this.c01StayCount} enterStep=${this.c01EnterStep} overlapEstablishedStep=${this.c01OverlapEstablishedStep} note=trigger-enter-is-not-geometric-overlap`);
      }
    }
    if (kind === 'trigger-stay') { // counted every step, logged sampled
      if (this.phase === 'C01' && id === 'sheep' && other === 'box-sense') this.c01StayCount++;
      if (this.simStep % 60 !== 0) return;
    }
    this.diag.log('EVENT', `seq=${++this.eventSeq} simStep=${this.simStep} simTimeMs=${(this.simStep * FIXED * 1000).toFixed(1)} phase=${this.phase} ${kind} ${id}(nodeId=${e?.selfCollider?.node?.uuid ?? '?'})<->${other}(nodeId=${e?.otherCollider?.node?.uuid ?? '?'}) targetId=${this.targetId} cooldownRemainingMs=${this.ledger.cooldownRemainingMs(this.simStep * FIXED * 1000).toFixed(1)}`);
    const sensePair = (id === 'sheep' && other === 'box-sense') || (id === 'box-sense' && other === 'sheep');
    if (sensePair && kind === 'trigger-enter') {
      if (this.phase === 'C01' && this.c01EnterStep < 0) this.c01EnterStep = this.simStep;
      const fresh = this.ledger.enter(this.targetId);
      if (fresh && !this.pending) this.pending = { targetId: this.targetId, enterStep: this.simStep };
      this.diag.log('EPISODE', `enter targetId=${this.targetId} fresh=${fresh} queued=${!!this.pending} simStep=${this.simStep}`);
    }
    if (sensePair && kind === 'trigger-exit') {
      if (this.phase === 'C01' && this.c01ExitStep < 0) this.c01ExitStep = this.simStep;
      this.ledger.exit(this.targetId);
      this.diag.log('EPISODE', `exit targetId=${this.targetId} simStep=${this.simStep}`);
    }
  }
  private count(phase: string, kind: string, a: string, b: string): number {
    return (this.counts[`${phase}|${kind}|${a}<->${b}`] ?? 0) +
           (this.counts[`${phase}|${kind}|${b}<->${a}`] ?? 0);
  }
  private makeBox(id: string, parent: Node, pos: Vec3, size: Vec3,
      color: [number,number,number], type: ERigidBodyType | null,
      group: number, mask: number, isTrigger = false, mass = 1): Rec {
    const n = new Node(id); n.setPosition(pos); parent.addChild(n);
    if (!isTrigger) { const mr = n.addComponent(MeshRenderer);
      mr.mesh = this.boxMesh(size.x, size.y, size.z); mr.setMaterial(this.mat(...color), 0); }
    const col = n.addComponent(BoxCollider);
    col.size = new Vec3(size.x, size.y, size.z); // setter, never size.set()
    col.isTrigger = isTrigger;
    let rb: RigidBody | null = null;
    if (type !== null) { rb = n.addComponent(RigidBody); rb.type = type; rb.mass = mass;
      rb.useGravity = type === ERigidBodyType.DYNAMIC; }
    this.setGM(col, group, mask, id); this.watch(col, id);
    this.diag.log('BUILD', `${id} nodeId=${n.uuid} pos=(${pos.x},${pos.y},${pos.z}) size=(${size.x},${size.y},${size.z}) isTrigger=${isTrigger} rigidBody=${type === null ? 'none' : ERigidBodyType[type]} mass=${mass} parent=${parent.name}`);
    return { node: n, rb, col, id };
  }
  private buildWorld() {
    const cam = new Node('Camera'); cam.setPosition(0, 8, 12);
    cam.lookAt(new Vec3(0, 0.5, 0)); this.node.addChild(cam); cam.addComponent(Camera);
    const light = new Node('Light'); light.setRotationFromEuler(-50, -30, 0);
    this.node.addChild(light); light.addComponent(DirectionalLight);
    this.ground = this.makeBox('ground', this.node, new Vec3(0,-0.5,0),
      new Vec3(30,1,12), [90,160,90], ERigidBodyType.STATIC, G.GROUND, G.SHEEP|G.BOX);
    const sn = new Node('sheep'); sn.setPosition(-3, 1.0, 0); this.node.addChild(sn);
    const mr = sn.addComponent(MeshRenderer);
    mr.mesh = this.boxMesh(0.7, 1.3, 0.7); mr.setMaterial(this.mat(255,240,220), 0);
    const cap = sn.addComponent(CapsuleCollider); cap.radius = 0.35; cap.cylinderHeight = 0.6;
    const srb = sn.addComponent(RigidBody); srb.type = ERigidBodyType.DYNAMIC;
    srb.mass = 5; srb.useGravity = true; srb.angularDamping = 0.9;
    this.setGM(cap, G.SHEEP, G.GROUND|G.SENSE, 'sheep'); this.watch(cap, 'sheep');
    this.sheep = { node: sn, rb: srb, col: cap, id: 'sheep' };
    this.diag.log('BUILD', `sheep nodeId=${sn.uuid} capsule r=0.35 cylH=0.6 rigidBody=DYNAMIC`);
    this.box = this.makeBox('box-entity', this.node, new Vec3(0,0.45,0),
      new Vec3(0.8,0.8,0.8), [200,150,80], ERigidBodyType.DYNAMIC, G.BOX, G.GROUND|G.BOX, false, C01_BOX_MASS);
    this.sense = this.makeBox('box-sense', this.box.node, new Vec3(0,0,0),
      new Vec3(1.4,1.4,1.4), [255,255,0], null, G.SENSE, G.SHEEP, true);
    const canvas = new Node('Canvas'); this.node.addChild(canvas); canvas.addComponent(Canvas);
    const ln = new Node('StatusLabel'); canvas.addChild(ln); ln.setPosition(-520, 320, 0);
    this.label = ln.addComponent(Label); this.label.fontSize = 20;
    this.label.string = 'C01/C07 stage1: UNVERIFIED (running...)';
  }
  private attachedName(col: any): string {
    const ab = col?.attachedRigidBody;
    return ab ? `${ab.node?.name ?? '?'}(${ERigidBodyType[ab.type] ?? ab.type})` : 'null';
  }
  private readBackAll(when: string) {
    const rows: [string, Rec][] = [['ground',this.ground],['sheep',this.sheep],
      ['box-entity',this.box],['box-sense(child)',this.sense]];
    rows.forEach(([id, r]) => this.diag.log('GM-READBACK',
      `${when} ${id} group=${r.col?.getGroup?.()} mask=${r.col?.getMask?.()} isTrigger=${r.col?.isTrigger} size=(${r.col?.size?.x},${r.col?.size?.y},${r.col?.size?.z}) parent=${r.node.parent?.name} rigidBody=${r.rb ? ERigidBodyType[r.rb.type] : 'none'} massReadBack=${r.rb?.mass ?? 'none'} attachedRigidBody=${this.attachedName(r.col)}`));
  }
  // C01 config gate: exact readbacks PARTICIPATE in PASS, not just logged.
  private verifyConfig(when: string): boolean {
    const eq = (a: number, b: number) => Math.abs(a - b) < 1e-6;
    const sizeOk = (col: any, x: number, y: number, z: number) =>
      !!col?.size && eq(col.size.x, x) && eq(col.size.y, y) && eq(col.size.z, z);
    const gmOk = (col: any, g: number, m: number) => col?.getGroup?.() === g && col?.getMask?.() === m;
    const items: [string, boolean][] = [
      ['groundGM1/6', gmOk(this.ground.col, 1, 6)],
      ['groundSize30x1x12', sizeOk(this.ground.col, 30, 1, 12)],
      ['groundNotTrigger', this.ground.col.isTrigger === false],
      ['groundStatic', this.ground.rb?.type === ERigidBodyType.STATIC],
      ['sheepGM2/9', gmOk(this.sheep.col, 2, 9)],
      ['sheepCapsuleR.35H.6', eq(this.sheep.col.radius, 0.35) && eq(this.sheep.col.cylinderHeight, 0.6)],
      ['sheepNotTrigger', this.sheep.col.isTrigger === false],
      ['sheepDynamic', this.sheep.rb?.type === ERigidBodyType.DYNAMIC],
      ['sheepAttachedIsOwnRb', this.sheep.col.attachedRigidBody === this.sheep.rb],
      ['boxGM4/5', gmOk(this.box.col, 4, 5)],
      ['boxSize.8', sizeOk(this.box.col, 0.8, 0.8, 0.8)],
      ['boxNotTrigger', this.box.col.isTrigger === false],
      ['boxDynamic', this.box.rb?.type === ERigidBodyType.DYNAMIC],
      ['boxMassExpected', Math.abs((this.box.rb?.mass ?? NaN) - C01_BOX_MASS) < 1e-6],
      ['boxAttachedIsOwnRb', this.box.col.attachedRigidBody === this.box.rb],
      ['senseGM8/2', gmOk(this.sense.col, 8, 2)],
      ['senseSize1.4', sizeOk(this.sense.col, 1.4, 1.4, 1.4)],
      ['senseIsTrigger', this.sense.col.isTrigger === true],
      ['senseParentIsBox', this.sense.node.parent === this.box.node],
      ['senseNoOwnRigidBody', this.sense.rb === null && !this.sense.node.getComponent(RigidBody)],
      // measured null in C11/C12; parent-rb attachment also acceptable if recorded
      ['senseAttachedNullOrParentRb', !this.sense.col.attachedRigidBody ||
        this.sense.col.attachedRigidBody === this.box.rb],
    ];
    const ok = items.every(([, v]) => v);
    this.diag.log('CONFIG-GATE', `${when} ok=${ok} ` +
      items.map(([k, v]) => `${k}=${v}`).join(' ') +
      ` senseAttached=${this.attachedName(this.sense.col)} boxMassReadBack=${this.box.rb?.mass}`);
    return ok;
  }
  private vel(rb: RigidBody): Vec3 { const v = new Vec3(); rb.getLinearVelocity(v); return v; }
  private fmt(v: Vec3): string { return `(${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)})`; }
  private awake(rb: RigidBody | null): string { return String((rb as any)?.isAwake ?? 'unknown'); }
  // --- diagnostic helpers: read-only, never write physics state ---
  private f6(n: number): string { return Number.isFinite(n) ? n.toFixed(6) : String(n); }
  private v6(v: Vec3): string { return `(${this.f6(v.x)},${this.f6(v.y)},${this.f6(v.z)})`; }
  private diagLimitX(boxX: number): number { return boxX - 0.4 - 0.35 + CLAMP_INTERNAL_TARGET; } // control limit (internal target), not verdict gap
  private diagPen(sheepX: number, boxX: number): number { return sheepX + 0.35 - (boxX - 0.4); }
  private diagBuf(tag: string, msg: string) { this.diagLines.push([tag, msg]); }
  private flushDiag() {
    this.diag.log('DIAG-FLUSH', `runId=${this.diag.runId} bufferedLines=${this.diagLines.length} note=lines buffered during C01 to avoid per-step console cost; diagStep inside each line is event step, flush timestamp is not`);
    for (const [tag, msg] of this.diagLines) this.diag.log(tag, msg);
    this.diagLines = [];
  }
  // One structured diagnostic record: runId/step/event/positions/velocities/
  // limit/intrusion always present, same physics-step numbering throughout.
  private diagRec(tag: string, event: string, diagStep: number,
      sp: Vec3, bp: Vec3, sv: Vec3, bv: Vec3, extra = '') {
    const limitX = this.diagLimitX(bp.x); const pen = this.diagPen(sp.x, bp.x);
    this.diagBuf(tag, `runId=${this.diag.runId} diagStep=${diagStep} simStep=${this.simStep} event=${event} sheepPos=${this.v6(sp)} boxPos=${this.v6(bp)} sheepVel=${this.v6(sv)} boxVel=${this.v6(bv)} limitX=${this.f6(limitX)} distToLimit=${this.f6(limitX - sp.x)} scriptGeomIntrusion=${this.f6(pen)} ${extra}`);
  }
  private diagNow(tag: string, event: string, diagStep: number, extra = '') {
    this.diagRec(tag, event, diagStep, this.sheep.node.worldPosition,
      this.box.node.worldPosition, this.vel(this.sheep.rb!),
      this.vel(this.box.rb!), extra);
  }

  private resetFixture(mass: number, targetId: string) {
    this.targetId = targetId; this.ledger = new SettlementLedger();
    this.pending = null; this.sample = null;
    this.box.rb!.mass = mass;
    this.box.node.setPosition(0, 0.45, 0);
    this.box.rb!.setLinearVelocity(new Vec3(0,0,0));
    this.box.rb!.setAngularVelocity(new Vec3(0,0,0));
    this.sheep.node.setPosition(-3, 1.0, 0);
    this.sheep.rb!.setLinearVelocity(new Vec3(0,0,0));
    this.sheep.rb!.setAngularVelocity(new Vec3(0,0,0));
    (PhysicsSystem.instance as any)?.syncSceneToPhysics?.();
    this.diag.log('FIXTURE', `reset targetId=${targetId} boxMassReadBack=${this.box.rb!.mass} boxPos=${this.fmt(this.box.node.worldPosition)} sheepPos=${this.fmt(this.sheep.node.worldPosition)} qi=0 cooldownRemainingMs=0`);
  }
  private startC01() {
    this.phase = 'C01'; this.phaseStep = 0;
    this.impulseCount = 0; this.settleGain = 0; this.cooldownSetMs = 0;
    this.scriptGeomMaxIntrusion = 0; this.clampCount = 0;
    this.c01EnterStep = -1; this.c01ExitStep = -1; this.c01SettleStep = -1;
    this.c01StayCount = 0; this.c01OverlapSteps = 0;
    this.c01OverlapBrokenStep = -1; this.c01CooldownExpiryStep = -1;
    this.c01OverlapEstablishedStep = -1;
    this.diagLines = []; this.diagWriteSeq = 0; this.diagPending = null;
    this.diagPrevOverlap = null; this.diagFirstStayLogged = false;
    this.diagMaxPen = -Infinity; this.diagMaxInfo = ''; this.diagFirstExceedStep = -1;
    this.resetFixture(C01_BOX_MASS, 'box-light-1');
    this.diagNow('DIAG-HEADER', 'c01-diagnostic-start', this.simStep,
      `observeOnly=false internalTargetFix=true clampGap=${CLAMP_GAP} clampInternalTarget=${CLAMP_INTERNAL_TARGET} fixedDt=${FIXED} sheepSpeed=${C01_SHEEP_SPEED} impulseX=${C01_IMPULSE_X} boxMass=${C01_BOX_MASS} bulletPenetration=UNAVAILABLE`);
    // Static writer audit (grep of assets/scripts, 2026-12-14): every code
    // path that can write sheep/box velocity or sheep position. DiagLog and
    // SettlementLedger write none. Actual writes during C01 are seq-logged.
    this.diagBuf('DIAG-WRITERS', `runId=${this.diag.runId} diagStep=${this.simStep} simStep=${this.simStep} event=static-writer-audit sheepPos=${this.v6(this.sheep.node.worldPosition)} boxPos=${this.v6(this.box.node.worldPosition)} sheepVel=${this.v6(this.vel(this.sheep.rb!))} boxVel=${this.v6(this.vel(this.box.rb!))} limitX=${this.f6(this.diagLimitX(this.box.node.worldPosition.x))} distToLimit=${this.f6(this.diagLimitX(this.box.node.worldPosition.x) - this.sheep.node.worldPosition.x)} scriptGeomIntrusion=${this.f6(this.diagPen(this.sheep.node.worldPosition.x, this.box.node.worldPosition.x))} writers=[CollisionSettlementScene.resetFixture:box.setLinearVelocity+setAngularVelocity+sheep.setLinearVelocity+setAngularVelocity(before-phase-only) | CollisionSettlementScene.processPending:box.applyImpulse(pre-step) | CollisionSettlementScene.runSimStep:sheep.setPosition-clamp-pullback-only-when-past-limit + sheep.setLinearVelocity + sheep.setAngularVelocity(pre-step,that-order) | PhysicsSystem.step:Bullet-integration+ground-contact] otherScriptsWritingVelocity=none-found`);
    this.diag.log('PHASE', `enter C01 simStep=${this.simStep} sheepSpeedCandidate=${C01_SHEEP_SPEED} impulseXCandidate=${C01_IMPULSE_X} clampGapCandidate=${CLAMP_GAP} clampInternalTarget=${CLAMP_INTERNAL_TARGET}`);
  }
  private startC07Group() {
    const mass = C07_MASSES[Math.floor(this.c07Group / C07_SPEEDS.length)];
    const speed = C07_SPEEDS[this.c07Group % C07_SPEEDS.length];
    this.phase = 'C07'; this.phaseStep = 0;
    this.resetFixture(mass, `box-m${mass}-s${speed}`);
    this.diag.log('PHASE', `enter C07 group=${this.c07Group + 1}/6 massCandidate=${mass} sheepSpeedCandidate=${speed} impulseXCandidate=${1.5 * speed} simStep=${this.simStep}`);
  }

  update(dt: number) {
    if (!this.manualOk || this.phase === 'done' || this.phase === 'boot') return;
    const plan = planFixedSteps(this.accumulator, dt, FIXED, MAX_SUB);
    this.truncatedMs += plan.truncatedMs; // dt>0.25s cap loss
    this.droppedMs += plan.droppedMs;     // MAX_SUB leftover loss (separate)
    this.accumulator = plan.remainderSec;
    for (let i = 0; i < plan.steps; i++) {
      this.runSimStep();
      if (this.phase === 'done') {
        this.droppedMs += (plan.steps - i - 1) * FIXED * 1000; break;
      }
    }
  }

  // Next pre-step after enter: recheck ledger/cooldown, then ONE script impulse.
  private processPending(impulseX: number) {
    if (!this.pending) return;
    const p = this.pending; this.pending = null;
    const simTimeMs = this.simStep * FIXED * 1000;
    const before = this.vel(this.box.rb!);
    const rec = this.ledger.trySettle(p.targetId, this.simStep, simTimeMs);
    this.diag.log('SETTLE-CHECK', `phase=${this.phase} targetId=${p.targetId} enterStep=${p.enterStep} simStep=${this.simStep} simTimeMs=${simTimeMs.toFixed(1)} ok=${rec.ok} reason=${rec.reason} qiBefore=${rec.qiBefore} qiAfter=${rec.qiAfter} gain=${rec.gain} count=${rec.countBefore}->${rec.countAfter} cooldownRemainingBeforeMs=${rec.cooldownRemainingBeforeMs.toFixed(1)} sheepVel=${this.fmt(this.vel(this.sheep.rb!))} boxVelBefore=${this.fmt(before)} boxAwakeBefore=${this.awake(this.box.rb)}`);
    if (!rec.ok) return;
    const j = new Vec3(impulseX, 0, 0);
    const awakeBefore = this.awake(this.box.rb); // sampled BEFORE applyImpulse
    if (this.phase === 'C01') this.diagNow('DIAG-WRITE', 'box-applyImpulse-before', this.simStep,
      `writeSeq=${++this.diagWriteSeq} source=CollisionSettlementScene.processPending J=${this.v6(j)}`);
    this.box.rb!.applyImpulse(j);
    if (this.phase === 'C01') this.diagNow('DIAG-WRITE', 'box-applyImpulse-after', this.simStep,
      `writeSeq=${this.diagWriteSeq} source=CollisionSettlementScene.processPending`);
    this.impulseCount++; this.settleGain = rec.gain;
    if (this.phase === 'C01') { this.c01SettleStep = this.simStep;
      this.c01CooldownExpiryStep = this.simStep + Math.round(650 / (FIXED * 1000)); }
    this.cooldownSetMs = this.ledger.cooldownRemainingMs(simTimeMs);
    const immediate = this.vel(this.box.rb!);
    const theo = theoreticalDeltaV(j, this.box.rb!.mass);
    const massCandidate = this.phase === 'C01' ? C01_BOX_MASS
      : C07_MASSES[Math.floor(this.c07Group / C07_SPEEDS.length)];
    this.sample = { phase: this.phase, targetId: p.targetId, simStep: this.simStep,
      j, mass: this.box.rb!.mass, massCandidate, before, immediate, theo,
      awakeBefore, sheepVel: this.vel(this.sheep.rb!) };
    this.diag.log('IMPULSE', `phase=${this.phase} targetId=${p.targetId} simStep=${this.simStep} J=${this.fmt(j)} massCandidate=${massCandidate} massReadBack=${this.box.rb!.mass} theoreticalDv=(${theo.x.toFixed(3)},${theo.y.toFixed(3)},${theo.z.toFixed(3)}) velBefore=${this.fmt(before)} velImmediate=${this.fmt(immediate)} boxAwakeAfter=${this.awake(this.box.rb)} cooldownSetMs=${this.cooldownSetMs.toFixed(1)}`);
  }

  private runSimStep() {
    const ps: any = PhysicsSystem.instance;
    const diagStep = this.simStep; // executing physics step; simStep++ after emitEvents
    // Diagnostic: state at start of this step, before ANY write this step,
    // vs after-emit state of previous step -> detects between-step overwrites.
    let diagNextPreInfo = 'nextPre=first-step';
    if (this.phase === 'C01' && this.diagPending) {
      const q = this.diagPending; this.diagPending = null;
      const cv = this.vel(this.sheep.rb!), cp = this.sheep.node.worldPosition;
      const dvx = cv.x - q.afterEmitVel.x, dvy = cv.y - q.afterEmitVel.y;
      const dpx = cp.x - q.afterEmitPos.x, dpy = cp.y - q.afterEmitPos.y;
      diagNextPreInfo = `nextPreVel=${this.v6(cv)} nextPrePos=${this.v6(cp)} velDiffVsPrevAfterEmit=(${this.f6(dvx)},${this.f6(dvy)}) posDiffVsPrevAfterEmit=(${this.f6(dpx)},${this.f6(dpy)}) overwriteSuspect=${Math.abs(dvx) > 1e-4 || Math.abs(dpx) > 1e-4}`;
    }
    const speed = this.phase === 'C01' ? C01_SHEEP_SPEED
      : C07_SPEEDS[this.c07Group % C07_SPEEDS.length];
    const impulseX = this.phase === 'C01' ? C01_IMPULSE_X : 1.5 * speed;
    this.processPending(impulseX);
    // Drive sheep +x (preserve vy) with PREDICTIVE Motor clamp (C01):
    // old code set vx=speed then only clamped when already past limitX,
    // so at the boundary each step re-penetrated then got pulled back.
    // Now: if current or predicted (x+speed*FIXED) position reaches the
    // limit, pin to limitX and cap vx to the box velocity (follow), so
    // the step integrates both bodies together without re-penetration.
    const sv = this.vel(this.sheep.rb!);
    let driveVx = speed; let clampApplied = false; let limitX = NaN;
    let clampBranch = 'none'; // diagnostic label only
    const spPre = this.sheep.node.worldPosition;
    const diagSpEntry = new Vec3(spPre.x, spPre.y, spPre.z); // before any clamp teleport
    const penPre = spPre.x + 0.35 - (this.box.node.worldPosition.x - 0.4);
    if (this.phase === 'C01') {
      limitX = this.box.node.worldPosition.x - 0.4 - 0.35 + CLAMP_INTERNAL_TARGET; // aim inside frozen gap
      const boxVx = this.vel(this.box.rb!).x;
      if (spPre.x > limitX + 1e-4) { // already past: pull back, follow box
        clampApplied = true; this.clampCount++; clampBranch = 'past-limit-pullback';
        if (this.phase === 'C01') this.diagNow('DIAG-WRITE', 'sheep-setPosition-clamp-before', diagStep,
          `writeSeq=${++this.diagWriteSeq} source=CollisionSettlementScene.runSimStep targetX=${this.f6(limitX)}`);
        this.sheep.node.setPosition(limitX, spPre.y, spPre.z);
        if (this.phase === 'C01') this.diagNow('DIAG-WRITE', 'sheep-setPosition-clamp-after', diagStep,
          `writeSeq=${this.diagWriteSeq} source=CollisionSettlementScene.runSimStep`);
        driveVx = Math.max(-speed, Math.min(speed, boxVx));
      } else if (spPre.x + sv.x * FIXED + speed * FIXED >
          limitX + boxVx * 2 * FIXED) {
        // Measured 2026-12-14 (931bf86f): setLinearVelocity takes effect
        // with one-step lag in Bullet integration (step80 driveVx=1.324
        // yet sheep still moved 1.89*dt, intrusion 0.0294 > 0.02).
        // Two-step lookahead: this step integrates at current sv.x, the
        // velocity set now integrates next step. Cap driveVx so the
        // position after BOTH steps lands on the (moving) limit.
        // Limit aims at internal target 0.015; CLAMP_GAP verdict
        // standard stays 0.02, not relaxed.
        clampApplied = true; this.clampCount++; clampBranch = 'two-step-lookahead-cap';
        driveVx = Math.max(-speed, Math.min(speed,
          (limitX + boxVx * 2 * FIXED - (spPre.x + sv.x * FIXED)) / FIXED));
      }
    }
    const velBeforeSet = sv.x;
    // Diagnostic captures (copies; worldPosition refs may mutate in place).
    const diagSpPre = new Vec3(spPre.x, spPre.y, spPre.z);
    const diagBpPre = new Vec3(this.box.node.worldPosition.x,
      this.box.node.worldPosition.y, this.box.node.worldPosition.z);
    const diagBoxVelPre = this.vel(this.box.rb!);
    const diagTarget = new Vec3(driveVx, sv.y, 0);
    const diagWriteSeqLinear = this.phase === 'C01' ? ++this.diagWriteSeq : -1;
    this.sheep.rb!.setLinearVelocity(diagTarget);
    const velAfterSetReadBack = this.vel(this.sheep.rb!).x;
    const diagVelImmediate = this.vel(this.sheep.rb!);
    const diagWriteSeqAngular = this.phase === 'C01' ? ++this.diagWriteSeq : -1;
    this.sheep.rb!.setAngularVelocity(new Vec3(0,0,0));
    const diagVelAfterAngular = this.vel(this.sheep.rb!);
    ps.syncSceneToPhysics();
    const diagVelBeforeStep = this.vel(this.sheep.rb!); // after sync, before step
    const diagPosBeforeStep = new Vec3(this.sheep.node.worldPosition.x,
      this.sheep.node.worldPosition.y, this.sheep.node.worldPosition.z);
    ps.step(FIXED, FIXED, 1);
    const diagVelAfterStep = this.vel(this.sheep.rb!); // after step, before emit
    const diagPosAfterStep = new Vec3(this.sheep.node.worldPosition.x,
      this.sheep.node.worldPosition.y, this.sheep.node.worldPosition.z);
    ps.emitEvents();
    const diagVelAfterEmit = this.vel(this.sheep.rb!);
    const diagPosAfterEmit = new Vec3(this.sheep.node.worldPosition.x,
      this.sheep.node.worldPosition.y, this.sheep.node.worldPosition.z);
    this.simStep++; this.phaseStep++;
    if (this.sample && this.sample.simStep === this.simStep - 1) {
      const nextEnd = this.vel(this.box.rb!);
      const d = threePointDeltas(this.sample.before, this.sample.immediate, nextEnd);
      const row = `phase=${this.sample.phase} targetId=${this.sample.targetId} massCandidate=${this.sample.massCandidate} massReadBack=${this.sample.mass} massMatch=${Math.abs(this.sample.mass - this.sample.massCandidate) < 1e-6} awakeBefore=${this.sample.awakeBefore} sheepVel=${this.fmt(this.sample.sheepVel)} J=${this.fmt(this.sample.j)} theoreticalDv=(${this.sample.theo.x.toFixed(3)},${this.sample.theo.y.toFixed(3)},${this.sample.theo.z.toFixed(3)}) velBefore=${this.fmt(this.sample.before)} velImmediate=${this.fmt(this.sample.immediate)} velNextStepEnd=${this.fmt(nextEnd)} scriptDelta=(${d.scriptDelta.x.toFixed(3)},${d.scriptDelta.y.toFixed(3)},${d.scriptDelta.z.toFixed(3)}) physicsDelta=(${d.physicsDelta.x.toFixed(3)},${d.physicsDelta.y.toFixed(3)},${d.physicsDelta.z.toFixed(3)}) deviationX=${(d.scriptDelta.x - this.sample.theo.x).toFixed(3)} boxAwake=${this.awake(this.box.rb)}`;
      this.diag.log('THREE-POINT', row);
      if (this.sample.phase === 'C07') this.c07Rows.push(row);
      this.sample = null;
    }
    if (this.phase === 'C01') {
      const sheepX = this.sheep.node.worldPosition.x;
      const boxX = this.box.node.worldPosition.x;
      const pen = sheepX + 0.35 - (boxX - 0.4);
      if (pen > this.scriptGeomMaxIntrusion) this.scriptGeomMaxIntrusion = pen;
      // Independent geometric overlap sample (not Trigger-dependent):
      // sheep capsule x-interval vs sense box x-interval (half 0.7).
      const overlap = sheepX + 0.35 >= boxX - 0.7 && sheepX - 0.35 <= boxX + 0.7;
      if (overlap) { this.c01OverlapSteps++;
        if (this.c01OverlapEstablishedStep < 0)
          this.c01OverlapEstablishedStep = this.simStep; }
      // Contact stages: (1) Trigger enter, (2) geometric overlap first
      // established, (3) overlap sustained. Trigger range is wider than
      // the geometric definition, so overlap is legitimately false for
      // a few steps after enter (measured enter64, overlap true at 69);
      // only a break AFTER establishment counts as broken.
      if (this.c01OverlapEstablishedStep >= 0 &&
          this.c01CooldownExpiryStep >= 0 &&
          this.simStep <= this.c01CooldownExpiryStep && !overlap &&
          this.c01OverlapBrokenStep < 0) this.c01OverlapBrokenStep = this.simStep;
      const contactStage = this.c01EnterStep < 0 ? 'pre-enter'
        : this.c01OverlapEstablishedStep < 0 ? 'trigger-entered-overlap-pending'
        : overlap ? 'overlap-sustained' : 'overlap-broken';
      // Diagnostic per-step records (buffered). Predictions use pre-step
      // box velocity; actuals are post-step Node coordinates.
      {
        const bpPost = this.box.node.worldPosition;
        const bvPost = this.vel(this.box.rb!);
        const dxSheep = diagPosAfterEmit.x - diagSpPre.x;
        const dxBox = bpPost.x - diagBpPre.x;
        const predPenOldVel = this.diagPen(diagSpPre.x + sv.x * FIXED,
          diagBpPre.x + diagBoxVelPre.x * FIXED);
        const predPenTargetVel = this.diagPen(diagSpPre.x + driveVx * FIXED,
          diagBpPre.x + diagBoxVelPre.x * FIXED);
        const extra = `clampBranch=${clampBranch} clampApplied=${clampApplied} penPre=${this.f6(penPre)} predPenIfOldVel=${this.f6(predPenOldVel)} predPenIfTargetVel=${this.f6(predPenTargetVel)} actualPen=${this.f6(pen)} overlap=${overlap} contactStage=${contactStage} stayCount=${this.c01StayCount} enterStep=${this.c01EnterStep} overlapEstablishedStep=${this.c01OverlapEstablishedStep} overlapBrokenStep=${this.c01OverlapBrokenStep} cooldownRemainingMs=${this.ledger.cooldownRemainingMs(this.simStep * FIXED * 1000).toFixed(1)}`;
        this.diagRec('DIAG-VEL-TIMING', 'velocity-timing-chain+step-end', diagStep,
          this.sheep.node.worldPosition, bpPost, diagVelAfterEmit, bvPost,
          `source=CollisionSettlementScene.runSimStep writeSeqLinear=${diagWriteSeqLinear} writeSeqAngular=${diagWriteSeqAngular} sheepPosEntry=${this.v6(diagSpEntry)} sheepPosPrePostClamp=${this.v6(diagSpPre)} clampTeleportDx=${this.f6(diagSpPre.x - diagSpEntry.x)} ${diagNextPreInfo} boxPosPre=${this.v6(diagBpPre)} boxVelPre=${this.v6(diagBoxVelPre)} velBeforeSet=${this.v6(sv)} targetVel=${this.v6(diagTarget)} velImmediateReadBack=${this.v6(diagVelImmediate)} velAfterAngularSet=${this.v6(diagVelAfterAngular)} velBeforeStepAfterSync=${this.v6(diagVelBeforeStep)} posBeforeStepAfterSync=${this.v6(diagPosBeforeStep)} velAfterStepBeforeEmit=${this.v6(diagVelAfterStep)} posAfterStepBeforeEmit=${this.v6(diagPosAfterStep)} velAfterEmit=${this.v6(diagVelAfterEmit)} dxSheepPostClamp=${this.f6(dxSheep)} dxSheepTotalFromEntry=${this.f6(diagPosAfterEmit.x - diagSpEntry.x)} impliedVx=${this.f6(dxSheep / FIXED)} dxBox=${this.f6(dxBox)} impliedBoxVx=${this.f6(dxBox / FIXED)} dxMinusTargetDt=${this.f6(dxSheep - driveVx * FIXED)} dxMinusOldVelDt=${this.f6(dxSheep - sv.x * FIXED)} dxMinusBeforeStepVelDt=${this.f6(dxSheep - diagVelBeforeStep.x * FIXED)} ${extra}`);
        if (this.diagPrevOverlap !== null && overlap !== this.diagPrevOverlap)
          this.diagRec('DIAG-OVERLAP', overlap ? 'geometric-overlap-established-or-reestablished' : 'geometric-overlap-broken',
            diagStep, this.sheep.node.worldPosition, bpPost, diagVelAfterEmit, bvPost, extra);
        else if (this.diagPrevOverlap === null && overlap)
          this.diagRec('DIAG-OVERLAP', 'geometric-overlap-first-true', diagStep,
            this.sheep.node.worldPosition, bpPost, diagVelAfterEmit, bvPost, extra);
        this.diagPrevOverlap = overlap;
        if (pen > this.diagMaxPen) {
          this.diagMaxPen = pen;
          this.diagMaxInfo = `diagStep=${diagStep} simStep=${this.simStep} pen=${this.f6(pen)} clampBranch=${clampBranch} velBeforeSetX=${this.f6(sv.x)} targetVx=${this.f6(driveVx)} velImmediateX=${this.f6(diagVelImmediate.x)} velBeforeStepX=${this.f6(diagVelBeforeStep.x)} impliedVx=${this.f6(dxSheep / FIXED)} dxSheep=${this.f6(dxSheep)} dxBox=${this.f6(dxBox)} boxVelPreX=${this.f6(diagBoxVelPre.x)} predPenIfOldVel=${this.f6(predPenOldVel)} predPenIfTargetVel=${this.f6(predPenTargetVel)}`;
          if (pen > 0) this.diagRec('DIAG-MAX-NEW', 'new-max-intrusion', diagStep,
            this.sheep.node.worldPosition, bpPost, diagVelAfterEmit, bvPost, this.diagMaxInfo);
        }
        if (pen > CLAMP_GAP && this.diagFirstExceedStep < 0) {
          this.diagFirstExceedStep = diagStep;
          this.diagRec('DIAG-EXCEED', 'first-exceed-clamp-gap', diagStep,
            this.sheep.node.worldPosition, bpPost, diagVelAfterEmit, bvPost,
            `clampGap=${CLAMP_GAP} ${this.diagMaxInfo}`);
        }
        this.diagPending = { diagStep, afterEmitVel: diagVelAfterEmit,
          afterEmitPos: diagPosAfterEmit };
      }
      this.diag.log('STEP-C01',
        `simStep=${this.simStep} phaseStep=${this.phaseStep} clampInternalTarget=${CLAMP_INTERNAL_TARGET} clampGap=${CLAMP_GAP} sheepX=${sheepX.toFixed(4)} sheepVx=${this.vel(this.sheep.rb!).x.toFixed(3)} driveVx=${driveVx.toFixed(3)} velBeforeSet=${velBeforeSet.toFixed(3)} velAfterSetReadBack=${velAfterSetReadBack.toFixed(3)} sheepXPre=${spPre.x.toFixed(4)} contactStage=${contactStage} overlapEstablishedStep=${this.c01OverlapEstablishedStep} boxX=${boxX.toFixed(4)} boxVx=${this.vel(this.box.rb!).x.toFixed(3)} limitX=${limitX.toFixed(4)} clampApplied=${clampApplied} penPre=${penPre.toFixed(4)} scriptGeomIntrusion=${pen.toFixed(4)}(nodeCoords,scriptClamp) bulletPenetration=UNAVAILABLE overlap=${overlap} stayCount=${this.c01StayCount} cooldownRemainingMs=${this.ledger.cooldownRemainingMs(this.simStep * FIXED * 1000).toFixed(1)}`);
    }
    if (this.phaseStep % 60 === 0)
      this.diag.log('STATE', `phase=${this.phase} simStep=${this.simStep} simTimeMs=${(this.simStep * FIXED * 1000).toFixed(1)} sheep=${this.fmt(this.sheep.node.worldPosition)} sheepVel=${this.fmt(this.vel(this.sheep.rb!))} box=${this.fmt(this.box.node.worldPosition)} boxVel=${this.fmt(this.vel(this.box.rb!))} qi=${this.ledger.qi} cooldownRemainingMs=${this.ledger.cooldownRemainingMs(this.simStep * FIXED * 1000).toFixed(1)}`);
    if (this.phase === 'C01' && this.phaseStep >= 360) { this.verdictC01(); this.c07Group = 0; this.startC07Group(); }
    else if (this.phase === 'C07' && this.phaseStep >= 180) {
      this.c07Group++;
      if (this.c07Group < 6) this.startC07Group(); else { this.verdictC07(); this.finish(); }
    }
  }

  private verdictC01() {
    this.flushDiag();
    this.diag.log('DIAG-MAX', `runId=${this.diag.runId} event=c01-max-intrusion-summary maxPen=${this.f6(this.diagMaxPen)} clampGap=${CLAMP_GAP} clampInternalTarget=${CLAMP_INTERNAL_TARGET} firstExceedDiagStep=${this.diagFirstExceedStep} ${this.diagMaxInfo} note=scriptGeomIntrusion-not-bullet-penetration`);
    const entityEnter = this.count('C01', 'collision-enter', 'sheep', 'box-entity');
    const trigEnter = this.count('C01', 'trigger-enter', 'sheep', 'box-sense');
    const configOkEnd = this.verifyConfig('after-C01');
    // Sustained contact: enter happened, no exit at/before cooldown
    // expiry, geometric overlap never broke through expiry, stay seen.
    const sustained = this.c01EnterStep >= 0 && this.c01SettleStep >= 0 &&
      this.c01OverlapEstablishedStep >= 0 &&
      this.c01OverlapEstablishedStep <= this.c01CooldownExpiryStep &&
      (this.c01ExitStep < 0 || this.c01ExitStep > this.c01CooldownExpiryStep) &&
      this.c01OverlapBrokenStep < 0 && this.c01StayCount > 0;
    // Script-clamp geometry standard retained, but it is NOT Bullet
    // penetration evidence: sheep/box are collision-separated by
    // group/mask (no Bullet contact manifold between them) and Creator
    // 3.8.6 exposes no reliable contact-depth API here. Without Bullet
    // penetration evidence C01 cannot PASS: script criteria failing =
    // FAIL, all script criteria met = UNVERIFIED (bullet item open).
    const scriptOk = this.configOkBuild && configOkEnd &&
      this.impulseCount === 1 && this.settleGain === 8 &&
      Math.abs(this.cooldownSetMs - 650) < 1 && entityEnter === 0 &&
      trigEnter >= 1 && sustained &&
      this.scriptGeomMaxIntrusion <= CLAMP_GAP;
    this.diag.setVerdict('C01', scriptOk ? 'UNVERIFIED' : 'FAIL',
      `configOkBuild=${this.configOkBuild} configOkEnd=${configOkEnd} boxMassReadBack=${this.box.rb?.mass}(expect${C01_BOX_MASS}) impulseCount=${this.impulseCount}(expect1) gain=${this.settleGain}(expect8) cooldownSetMs=${this.cooldownSetMs.toFixed(1)}(expect650) sheepBoxEntityEnter=${entityEnter}(expect0) triggerEnter=${trigEnter} enterStep=${this.c01EnterStep} settleStep=${this.c01SettleStep} cooldownExpiryStep=${this.c01CooldownExpiryStep} exitStep=${this.c01ExitStep} stayCount=${this.c01StayCount} overlapSteps=${this.c01OverlapSteps} overlapEstablishedStep=${this.c01OverlapEstablishedStep} overlapBrokenStep=${this.c01OverlapBrokenStep} sustained=${sustained} scriptGeomMaxIntrusion=${this.scriptGeomMaxIntrusion.toFixed(4)}(nodeCoordsScriptClamp expect<=CLAMP_GAP=${CLAMP_GAP} clampInternalTarget=${CLAMP_INTERNAL_TARGET}) bulletPenetrationEvidence=UNAVAILABLE(no sheep-box Bullet contact by group/mask separation,no reliable contact-depth API) bulletPenetration=UNVERIFIED-not-PASS clampCount=${this.clampCount} qi=${this.ledger.qi} boxEnd=${this.fmt(this.box.node.worldPosition)}`);
    this.readBackAll('after-C01');
  }
  private verdictC07() {
    // Tolerance unapproved: DATA-ONLY when all 6 groups sampled, never PASS.
    const complete = this.c07Rows.length === 6 &&
      this.c07Rows.every(r => r.includes('massMatch=true'));
    this.diag.setVerdict('C07', complete ? 'DATA-ONLY' : 'UNVERIFIED',
      `groupsSampled=${this.c07Rows.length}/6 tolerance=UNAPPROVED rows=[${this.c07Rows.join(' | ')}]`);
    this.readBackAll('after-C07');
  }
  private finish() {
    if (this.diagLines.length) this.flushDiag();
    this.phase = 'done';
    this.diag.log('DONE', `${this.diag.summary()} simSteps=${this.simStep} events=${this.eventSeq} droppedMs=${this.droppedMs.toFixed(1)} truncatedMs=${this.truncatedMs.toFixed(1)} stage1Only=C01/C07 C02-C06/C08-C10=UNVERIFIED-not-implemented`);
    console.log(this.diag.summaryText()); // concise only; raw = RUN-BEGIN..RUN-END lines above
    if (this.label) this.label.string = `C01-C10 stage1: ${this.diag.summary()}\nCopy console log + screenshot for review.`;
  }
}
