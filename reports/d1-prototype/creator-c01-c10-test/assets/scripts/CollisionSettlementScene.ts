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
import { _decorator, Component, Node, Vec3, RigidBody, BoxCollider,
  CapsuleCollider, PhysicsSystem, ERigidBodyType, Label, Canvas, Camera,
  DirectionalLight, MeshRenderer, utils, Material, Color } from 'cc';
import { DiagLog } from './DiagLog';
import { SettlementLedger, theoreticalDeltaV, threePointDeltas } from './SettlementLedger';
const { ccclass } = _decorator;
const FIXED = 1 / 60; const MAX_SUB = 4;
const G = { GROUND: 1, SHEEP: 2, BOX: 4, SENSE: 8 };
// Fixture candidates (待标定, not product numbers):
const C01_SHEEP_SPEED = 2, C01_BOX_MASS = 1, C01_IMPULSE_X = 3, CLAMP_GAP = 0.02;
const C07_MASSES = [1, 4], C07_SPEEDS = [1, 2, 3]; // impulse Jx = 1.5*speed candidate
interface Rec { node: Node; rb: RigidBody | null; col: any; id: string }

@ccclass('CollisionSettlementScene')
export class CollisionSettlementScene extends Component {
  private diag = new DiagLog();
  private simStep = 0; private phase = 'boot'; private phaseStep = 0;
  private accumulator = 0; private manualOk = false; private eventSeq = 0;
  private droppedMs = 0;
  private label: Label | null = null;
  private sheep!: Rec; private ground!: Rec; private box!: Rec; private sense!: Rec;
  private ledger = new SettlementLedger();
  private targetId = 'box-light-1';
  private pending: { targetId: string; enterStep: number } | null = null;
  private counts: Record<string, number> = {};
  private impulseCount = 0; private settleGain = 0; private cooldownSetMs = 0;
  private maxPenetration = 0; private clampCount = 0;
  private c07Group = 0; private c07Rows: string[] = [];
  private sample: any = null; // three-point sampling in flight

  onLoad() {
    const ps: any = PhysicsSystem.instance;
    this.manualOk = !!ps && typeof ps.step === 'function' &&
      typeof ps.syncSceneToPhysics === 'function' && typeof ps.emitEvents === 'function';
    this.diag.log('ENV', `PhysicsSystem exists=${!!ps} step=${typeof ps?.step} ` +
      `sync=${typeof ps?.syncSceneToPhysics} emit=${typeof ps?.emitEvents} manualOk=${this.manualOk} stage=1(C01/C07 prepared,C02-C06/C08-C10 UNVERIFIED)`);
    this.diag.log('ENV', 'Backend must be Bullet; builtin run is INVALID. Fixture candidates only, not product values.');
    if (ps) { ps.fixedTimeStep = FIXED; ps.maxSubSteps = MAX_SUB; ps.autoSimulation = false;
      if (typeof ps.resetAccumulator === 'function') ps.resetAccumulator(0); }
    this.buildWorld(); this.readBackAll('after-build');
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
      ['onTriggerExit','trigger-exit']];
    kinds.forEach(([ev, kind]) => col.on(ev, (e: any) => this.onEvent(kind, id, e), this));
  }
  private onEvent(kind: string, id: string, e: any) {
    const other = e?.otherCollider?.node?.name ?? '?';
    const key = `${this.phase}|${kind}|${id}<->${other}`;
    this.counts[key] = (this.counts[key] ?? 0) + 1;
    this.diag.log('EVENT', `seq=${++this.eventSeq} simStep=${this.simStep} simTimeMs=${(this.simStep * FIXED * 1000).toFixed(1)} phase=${this.phase} ${kind} ${id}(nodeId=${e?.selfCollider?.node?.uuid ?? '?'})<->${other}(nodeId=${e?.otherCollider?.node?.uuid ?? '?'}) targetId=${this.targetId} cooldownRemainingMs=${this.ledger.cooldownRemainingMs(this.simStep * FIXED * 1000).toFixed(1)}`);
    const sensePair = (id === 'sheep' && other === 'box-sense') || (id === 'box-sense' && other === 'sheep');
    if (sensePair && kind === 'trigger-enter') {
      const fresh = this.ledger.enter(this.targetId);
      if (fresh && !this.pending) this.pending = { targetId: this.targetId, enterStep: this.simStep };
      this.diag.log('EPISODE', `enter targetId=${this.targetId} fresh=${fresh} queued=${!!this.pending} simStep=${this.simStep}`);
    }
    if (sensePair && kind === 'trigger-exit') {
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
  private readBackAll(when: string) {
    const rows: [string, any][] = [['ground',this.ground.col],['sheep',this.sheep.col],
      ['box-entity',this.box.col],['box-sense(child)',this.sense.col]];
    rows.forEach(([id, col]) => this.diag.log('GM-READBACK',
      `${when} ${id} group=${col?.getGroup?.()} mask=${col?.getMask?.()} isTrigger=${col?.isTrigger} size=(${col?.size?.x},${col?.size?.y},${col?.size?.z})`));
  }
  private vel(rb: RigidBody): Vec3 { const v = new Vec3(); rb.getLinearVelocity(v); return v; }
  private fmt(v: Vec3): string { return `(${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)})`; }
  private awake(rb: RigidBody | null): string { return String((rb as any)?.isAwake ?? 'unknown'); }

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
    this.maxPenetration = 0; this.clampCount = 0;
    this.resetFixture(C01_BOX_MASS, 'box-light-1');
    this.diag.log('PHASE', `enter C01 simStep=${this.simStep} sheepSpeedCandidate=${C01_SHEEP_SPEED} impulseXCandidate=${C01_IMPULSE_X} clampGapCandidate=${CLAMP_GAP}`);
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
    this.accumulator += Math.min(dt, 0.25);
    let sub = 0;
    while (this.accumulator >= FIXED && sub < MAX_SUB) {
      this.runSimStep(); this.accumulator -= FIXED; sub++;
      if (this.phase === 'done') break;
    }
    if (this.accumulator >= FIXED) { this.droppedMs += this.accumulator * 1000; this.accumulator = 0; }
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
    this.box.rb!.applyImpulse(j);
    this.impulseCount++; this.settleGain = rec.gain;
    this.cooldownSetMs = this.ledger.cooldownRemainingMs(simTimeMs);
    const immediate = this.vel(this.box.rb!);
    const theo = theoreticalDeltaV(j, this.box.rb!.mass);
    this.sample = { phase: this.phase, targetId: p.targetId, simStep: this.simStep,
      j, mass: this.box.rb!.mass, before, immediate, theo,
      sheepVel: this.vel(this.sheep.rb!) };
    this.diag.log('IMPULSE', `phase=${this.phase} targetId=${p.targetId} simStep=${this.simStep} J=${this.fmt(j)} mass=${this.box.rb!.mass} theoreticalDv=(${theo.x.toFixed(3)},${theo.y.toFixed(3)},${theo.z.toFixed(3)}) velBefore=${this.fmt(before)} velImmediate=${this.fmt(immediate)} boxAwakeAfter=${this.awake(this.box.rb)} cooldownSetMs=${this.cooldownSetMs.toFixed(1)}`);
  }

  private runSimStep() {
    const ps: any = PhysicsSystem.instance;
    const speed = this.phase === 'C01' ? C01_SHEEP_SPEED
      : C07_SPEEDS[this.c07Group % C07_SPEEDS.length];
    const impulseX = this.phase === 'C01' ? C01_IMPULSE_X : 1.5 * speed;
    this.processPending(impulseX);
    // drive sheep +x (preserve vy)
    const sv = this.vel(this.sheep.rb!);
    this.sheep.rb!.setLinearVelocity(new Vec3(speed, sv.y, 0));
    this.sheep.rb!.setAngularVelocity(new Vec3(0,0,0));
    if (this.phase === 'C01') { // minimal Motor clamp candidate (C01 only)
      const limitX = this.box.node.worldPosition.x - 0.4 - 0.35 + CLAMP_GAP;
      const sp = this.sheep.node.worldPosition;
      if (sp.x > limitX) {
        this.sheep.node.setPosition(limitX, sp.y, sp.z);
        const v = this.vel(this.sheep.rb!);
        this.sheep.rb!.setLinearVelocity(new Vec3(Math.min(v.x, 0), v.y, 0));
        this.clampCount++;
      }
    }
    ps.syncSceneToPhysics(); ps.step(FIXED, FIXED, 1); ps.emitEvents();
    this.simStep++; this.phaseStep++;
    if (this.sample && this.sample.simStep === this.simStep - 1) {
      const nextEnd = this.vel(this.box.rb!);
      const d = threePointDeltas(this.sample.before, this.sample.immediate, nextEnd);
      const row = `phase=${this.sample.phase} targetId=${this.sample.targetId} mass=${this.sample.mass} sheepVel=${this.fmt(this.sample.sheepVel)} J=${this.fmt(this.sample.j)} theoreticalDv=(${this.sample.theo.x.toFixed(3)},${this.sample.theo.y.toFixed(3)},${this.sample.theo.z.toFixed(3)}) velBefore=${this.fmt(this.sample.before)} velImmediate=${this.fmt(this.sample.immediate)} velNextStepEnd=${this.fmt(nextEnd)} scriptDelta=(${d.scriptDelta.x.toFixed(3)},${d.scriptDelta.y.toFixed(3)},${d.scriptDelta.z.toFixed(3)}) physicsDelta=(${d.physicsDelta.x.toFixed(3)},${d.physicsDelta.y.toFixed(3)},${d.physicsDelta.z.toFixed(3)}) deviationX=${(d.scriptDelta.x - this.sample.theo.x).toFixed(3)} boxAwake=${this.awake(this.box.rb)}`;
      this.diag.log('THREE-POINT', row);
      if (this.sample.phase === 'C07') this.c07Rows.push(row);
      this.sample = null;
    }
    if (this.phase === 'C01') {
      const pen = this.sheep.node.worldPosition.x + 0.35 - (this.box.node.worldPosition.x - 0.4);
      if (pen > this.maxPenetration) this.maxPenetration = pen;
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
    const entityEnter = this.count('C01', 'collision-enter', 'sheep', 'box-entity');
    const trigEnter = this.count('C01', 'trigger-enter', 'sheep', 'box-sense');
    const passed = this.impulseCount === 1 && this.settleGain === 8 &&
      Math.abs(this.cooldownSetMs - 650) < 1 && entityEnter === 0 &&
      this.maxPenetration <= CLAMP_GAP + 0.001;
    this.diag.setVerdict('C01', passed ? 'PASS' : 'FAIL',
      `impulseCount=${this.impulseCount}(expect1) gain=${this.settleGain}(expect8) cooldownSetMs=${this.cooldownSetMs.toFixed(1)}(expect650) sheepBoxEntityEnter=${entityEnter}(expect0) triggerEnter=${trigEnter} maxPenetration=${this.maxPenetration.toFixed(4)}(expect<=gapCandidate${CLAMP_GAP}) clampCount=${this.clampCount} qi=${this.ledger.qi} boxEnd=${this.fmt(this.box.node.worldPosition)}`);
    this.readBackAll('after-C01');
  }
  private verdictC07() {
    // Tolerance unapproved: DATA-ONLY when all 6 groups sampled, never PASS.
    const complete = this.c07Rows.length === 6;
    this.diag.setVerdict('C07', complete ? 'DATA-ONLY' : 'UNVERIFIED',
      `groupsSampled=${this.c07Rows.length}/6 tolerance=UNAPPROVED rows=[${this.c07Rows.join(' | ')}]`);
    this.readBackAll('after-C07');
  }
  private finish() {
    this.phase = 'done';
    this.diag.log('DONE', `${this.diag.summary()} simSteps=${this.simStep} events=${this.eventSeq} droppedMs=${this.droppedMs.toFixed(1)} stage1Only=C01/C07 C02-C06/C08-C10=UNVERIFIED-not-implemented`);
    console.log(this.diag.exportText());
    if (this.label) this.label.string = `C01-C10 stage1: ${this.diag.summary()}\nCopy console log + screenshot for review.`;
  }
}
