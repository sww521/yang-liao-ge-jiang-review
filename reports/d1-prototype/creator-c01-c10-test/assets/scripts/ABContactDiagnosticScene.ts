// C01 root-cause A/B contact diagnostic (2026-12-14). Observation only:
// does NOT fix the clamp, does NOT declare C01 PASS, does NOT change any
// C01 acceptance threshold / mass / impulse / friction / damping / group.
// Single variable: ground contact.
//   Group A: sheep resting on ground (contact throughout experiment).
//   Group B: sheep suspended above ground (gravity retained; if it
//            touches ground during the experiment, group B is INVALID).
// Both groups: same initial horizontal velocity vx0=+0.0006 m/s, same
// target sequence (targetVx=-0.001 m/s every step, 60 steps), same
// FIXED=1/60, same sheep capsule/mass/angularDamping, same ground,
// same groups/masks as C01 (ground=1 mask=6, sheep=2 mask=9), same
// call order per step as CollisionSettlementScene.runSimStep:
//   setLinearVelocity -> setAngularVelocity -> syncSceneToPhysics
//   -> step(FIXED,FIXED,1) -> emitEvents.
// No box/sense in this scene (they are not part of the contact question);
// masks keep their C01 values unchanged. No physics material is set,
// exactly as in the C01 fixture (engine default), so friction/damping
// values are identical between groups by construction.
// Mount THIS component instead of CollisionSettlementScene to run A/B.
import { makeRunId } from './DiagLog';
import { _decorator, Component, Node, Vec3, RigidBody, BoxCollider,
  CapsuleCollider, PhysicsSystem, ERigidBodyType, Label, Canvas, Camera,
  DirectionalLight, MeshRenderer, utils, Material, Color } from 'cc';
const { ccclass } = _decorator;
const FIXED = 1 / 60; const MAX_SUB = 4;
const G = { GROUND: 1, SHEEP: 2 };
// Unique per preview start (was fixed C01-AB-2026-12-14-02).
const VX0 = 0.0006;          // initial horizontal velocity, both groups
const TARGET_VX = -0.001;    // target sequence: constant, both groups
const EXP_STEPS = 60;        // experiment steps per group
const SETTLE_STEPS = 120;    // group A pre-settle on ground (not experiment)
const SHEEP_HALF_H = 0.65;   // capsule r=0.35 + cylH/2=0.3
const A_Y = 1.0;             // same spawn height as C01 fixture; settles onto ground
                             // (exact-touch spawn y=0.65 gave NaN vel/pos in run -01)
const B_Y = 6.65;            // suspended: bottom 6.0 above ground; 60 steps
                             // of gravity fall ~4.9m, still no contact
const CONTACT_GAP_EPS = 0.002; // geometric contact tolerance (diagnostic)

@ccclass('ABContactDiagnosticScene')
export class ABContactDiagnosticScene extends Component {
  private readonly runId = makeRunId('C01AB');
  private simStep = 0; private accumulator = 0; private manualOk = false;
  private droppedMs = 0;
  private label: Label | null = null;
  private sheepNode!: Node; private sheepRb!: RigidBody; private sheepCol: any;
  private groundCol: any;
  private phase = 'boot'; // settleA -> expA -> expB -> done
  private phaseStep = 0;
  private lines: string[] = []; // buffered, flushed at end
  private writeSeq = 0;
  // contact events observed during current step's emitEvents()
  private stepContactEnter = 0; private stepContactStay = 0;
  private stepContactExit = 0;
  private totalContactEnter = 0; private totalContactStay = 0;
  private totalContactExit = 0;
  private prevAfterEmitVel: Vec3 | null = null;
  private prevAfterEmitPos: Vec3 | null = null;
  // per-group summary accumulators
  private stats: Record<string, any> = {};

  onLoad() {
    this.log('RUN-BEGIN', `runId=${this.runId} saveAs=creator-run-${this.runId}.log note=copy-only-this-run; clear-console-before-preview`);
    const ps: any = PhysicsSystem.instance;
    this.manualOk = !!ps && typeof ps.step === 'function' &&
      typeof ps.syncSceneToPhysics === 'function' &&
      typeof ps.emitEvents === 'function';
    this.log('AB-ENV', `runId=${this.runId} PhysicsSystem exists=${!!ps} ` +
      `step=${typeof ps?.step} sync=${typeof ps?.syncSceneToPhysics} ` +
      `emit=${typeof ps?.emitEvents} manualOk=${this.manualOk} ` +
      `backendMustBe=Bullet builtinRun=INVALID observeOnly=true ` +
      `c01Verdict=NOT-DECLARED-HERE clampGapUnchanged=0.02`);
    if (ps) { ps.fixedTimeStep = FIXED; ps.maxSubSteps = MAX_SUB;
      ps.autoSimulation = false;
      if (typeof ps.resetAccumulator === 'function') ps.resetAccumulator(0); }
    this.buildWorld();
    this.log('AB-HEADER', `runId=${this.runId} vx0=${VX0} targetVx=${TARGET_VX} ` +
      `expSteps=${EXP_STEPS} settleStepsA=${SETTLE_STEPS} fixedDt=${FIXED} ` +
      `aY=${A_Y} bY=${B_Y} gravityRetainedBothGroups=true ` +
      `singleVariable=ground-contact sheepMassReadBack=${this.sheepRb.mass} ` +
      `linearDampingReadBack=${(this.sheepRb as any).linearDamping} ` +
      `angularDampingReadBack=${(this.sheepRb as any).angularDamping} ` +
      `useGravity=${(this.sheepRb as any).useGravity} ` +
      `sheepGroup=${this.sheepCol.getGroup?.()} sheepMask=${this.sheepCol.getMask?.()} ` +
      `groundGroup=${this.groundCol.getGroup?.()} groundMask=${this.groundCol.getMask?.()} ` +
      `physicsMaterialSetByScript=none(engine-default-both-groups)`);
    if (!this.manualOk) {
      this.log('AB-DONE', `runId=${this.runId} BLOCKED manual step APIs missing; ` +
        `A=UNVERIFIED B=UNVERIFIED`);
      this.flush(); return;
    }
    this.setupGroup('A');
  }

  private log(tag: string, msg: string) {
    const line = `[C01AB][runId=${this.runId}][${tag}] ${msg}`;
    this.lines.push(line); console.log(line);
  }
  private flush() {
    // Concise summary only; raw log = this run's RUN-BEGIN..RUN-END
    // lines already in console (old flush re-dumped every line).
    const key = this.lines.filter(l =>
      /\[(AB-ENV|AB-HEADER|AB-GROUP-SUMMARY|AB-DONE)\]/.test(l));
    console.log([`=== C01 A/B run summary runId=${this.runId} (concise; raw separate) ===`,
      `saveRawAs=creator-run-${this.runId}.log NOTE: observation only; C01 not declared PASS here.`,
      ...key,
      `[C01AB][runId=${this.runId}][RUN-END]`].join('\n'));
  }
  private f6(n: number): string {
    return Number.isFinite(n) ? n.toFixed(6) : String(n);
  }
  private v6(v: Vec3): string {
    return `(${this.f6(v.x)},${this.f6(v.y)},${this.f6(v.z)})`;
  }
  private vel(): Vec3 { const v = new Vec3(); this.sheepRb.getLinearVelocity(v); return v; }
  private pos(): Vec3 {
    const p = this.sheepNode.worldPosition;
    return new Vec3(p.x, p.y, p.z);
  }
  private gapY(): number { return this.sheepNode.worldPosition.y - SHEEP_HALF_H; }

  private mat(r: number, g: number, b: number): Material {
    const m = new Material(); m.initialize({ effectName: 'builtin-standard' });
    m.setProperty('mainColor', new Color(r, g, b, 255)); return m;
  }
  private boxMesh(sx: number, sy: number, sz: number): any {
    const u: any = utils as any;
    const fn = u?.MeshUtils?.createMesh ?? u?.createMesh;
    if (typeof fn !== 'function') { this.log('AB-ENV', 'BLOCKED mesh API missing'); return null; }
    const x = sx / 2, y = sy / 2, z = sz / 2;
    const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
    const faces: [number[][], number[]][] = [
      [[[-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z]],[0,0,1]], [[[x,-y,-z],[-x,-y,-z],[-x,y,-z],[x,y,-z]],[0,0,-1]],
      [[[x,-y,z],[x,-y,-z],[x,y,-z],[x,y,z]],[1,0,0]], [[[-x,-y,-z],[-x,-y,z],[-x,y,z],[-x,y,-z]],[-1,0,0]],
      [[[-x,y,z],[x,y,z],[x,y,-z],[-x,y,-z]],[0,1,0]], [[[-x,-y,-z],[x,-y,-z],[x,-y,z],[-x,-y,z]],[0,-1,0]]];
    faces.forEach(([verts, n], f) => {
      verts.forEach(v => { pos.push(v[0], v[1], v[2]); nor.push(n[0], n[1], n[2]); });
      uv.push(0, 0, 1, 0, 1, 1, 0, 1); const b = f * 4;
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    });
    return fn.call(u?.MeshUtils ?? u, { positions: pos, normals: nor, uvs: uv,
      indices: idx, minPos: { x: -x, y: -y, z: -z }, maxPos: { x, y, z } });
  }
  private setGM(col: any, group: number, mask: number, id: string) {
    try { col.setGroup(group); } catch (e) { this.log('AB-GM', `${id} setGroup threw ${e}`); }
    try { col.setMask(mask); } catch (e) { this.log('AB-GM', `${id} setMask threw ${e}`); }
    this.log('AB-GM', `${id} intended(group=${group} mask=${mask}) ` +
      `readBack(group=${col.getGroup?.()} mask=${col.getMask?.()}) ` +
      `match=${col.getGroup?.() === group && col.getMask?.() === mask}`);
  }

  private buildWorld() {
    const cam = new Node('Camera'); cam.setPosition(0, 8, 12);
    cam.lookAt(new Vec3(0, 0.5, 0)); this.node.addChild(cam);
    cam.addComponent(Camera);
    const light = new Node('Light'); light.setRotationFromEuler(-50, -30, 0);
    this.node.addChild(light); light.addComponent(DirectionalLight);
    // Ground identical to C01 fixture: center (0,-0.5,0) size 30x1x12,
    // STATIC, group=1 mask=6 (SHEEP|BOX), top surface y=0.
    const gn = new Node('ground'); gn.setPosition(0, -0.5, 0);
    this.node.addChild(gn);
    const gmr = gn.addComponent(MeshRenderer);
    gmr.mesh = this.boxMesh(30, 1, 12);
    gmr.setMaterial(this.mat(90, 160, 90), 0);
    const gcol = gn.addComponent(BoxCollider);
    gcol.size = new Vec3(30, 1, 12); gcol.isTrigger = false;
    const grb = gn.addComponent(RigidBody);
    grb.type = ERigidBodyType.STATIC; grb.mass = 1; grb.useGravity = false;
    this.setGM(gcol, G.GROUND, 6, 'ground');
    this.groundCol = gcol;
    // Sheep identical to C01 fixture: capsule r=0.35 cylH=0.6, DYNAMIC,
    // mass=5, useGravity=true, angularDamping=0.9, group=2 mask=9.
    const sn = new Node('sheep'); sn.setPosition(0, A_Y, 0);
    this.node.addChild(sn);
    const mr = sn.addComponent(MeshRenderer);
    mr.mesh = this.boxMesh(0.7, 1.3, 0.7);
    mr.setMaterial(this.mat(255, 240, 220), 0);
    const cap = sn.addComponent(CapsuleCollider);
    cap.radius = 0.35; cap.cylinderHeight = 0.6;
    const srb = sn.addComponent(RigidBody);
    srb.type = ERigidBodyType.DYNAMIC; srb.mass = 5;
    srb.useGravity = true; srb.angularDamping = 0.9;
    // Run -01: body slept (awake=false, pos frozen, A vel=NaN) at tiny
    // velocities, so no integration happened. Disable sleep both groups
    // (identical, diagnostic only; no mass/friction/damping change).
    (srb as any).allowSleep = false;
    this.setGM(cap, G.SHEEP, 9, 'sheep');
    this.sheepNode = sn; this.sheepRb = srb; this.sheepCol = cap;
    // Contact event counters (read-only observation).
    const watch = (ev: string, kind: string) => {
      try {
        cap.on(ev, (e: any) => {
          const other = e?.otherCollider?.node?.name ?? '?';
          if (other !== 'ground') return;
          if (kind === 'enter') { this.stepContactEnter++; this.totalContactEnter++; }
          if (kind === 'stay') { this.stepContactStay++; this.totalContactStay++; }
          if (kind === 'exit') { this.stepContactExit++; this.totalContactExit++; }
        }, this);
      } catch (err) { this.log('AB-ENV', `watch ${ev} threw ${err}`); }
    };
    watch('onCollisionEnter', 'enter');
    watch('onCollisionStay', 'stay');
    watch('onCollisionExit', 'exit');
    const canvas = new Node('Canvas'); this.node.addChild(canvas);
    canvas.addComponent(Canvas);
    const ln = new Node('StatusLabel'); canvas.addChild(ln);
    ln.setPosition(-520, 320, 0);
    this.label = ln.addComponent(Label); this.label.fontSize = 20;
    this.label.string = 'C01 A/B diagnostic: running (observation only)...';
    this.log('AB-BUILD', `ground pos=(0,-0.5,0) size=(30,1,12) STATIC ` +
      `sheep capsule r=0.35 cylH=0.6 DYNAMIC mass=5 angularDamping=0.9 ` +
      `note=same-geometry-mass-groups-as-C01-fixture`);
  }

  private setupGroup(group: 'A' | 'B') {
    const y = group === 'A' ? A_Y : B_Y;
    this.sheepNode.setPosition(0, y, 0);
    this.sheepRb.setLinearVelocity(new Vec3(0, 0, 0));
    this.sheepRb.setAngularVelocity(new Vec3(0, 0, 0));
    (PhysicsSystem.instance as any)?.syncSceneToPhysics?.();
    this.totalContactEnter = 0; this.totalContactStay = 0;
    this.totalContactExit = 0;
    this.prevAfterEmitVel = null; this.prevAfterEmitPos = null;
    this.stats[group] = { steps: 0, contactSteps: 0, noContactSteps: 0,
      sumImpliedMinusOld: 0, sumImpliedMinusTarget: 0,
      sumAfterStepMinusTarget: 0, firstAfterStepVx: NaN,
      lastAfterStepVx: NaN, minGapY: Infinity, maxGapY: -Infinity,
      overwriteSuspects: 0 };
    this.phase = group === 'A' ? 'settleA' : 'expB';
    this.phaseStep = 0;
    this.log('AB-SETUP', `runId=${this.runId} group=${group} simStep=${this.simStep} ` +
      `pos=${this.v6(this.pos())} gapY=${this.f6(this.gapY())} ` +
      `writeSeq=${this.writeSeq} note=${group === 'A'
        ? `settle-${SETTLE_STEPS}-steps-on-ground-before-experiment`
        : 'suspended-gravity-retained-touch-invalidates-group'}`);
    if (group === 'B') this.beginExperiment('B');
  }

  private beginExperiment(group: 'A' | 'B') {
    // Identical initial horizontal velocity for both groups. Preserve
    // current vy (A: ~0 after settle; B: 0 at suspension start).
    const sv = this.vel();
    const writeSeqInit = ++this.writeSeq;
    this.sheepRb.setLinearVelocity(new Vec3(VX0, sv.y, 0));
    const readBack = this.vel();
    this.sheepRb.setAngularVelocity(new Vec3(0, 0, 0));
    (PhysicsSystem.instance as any)?.syncSceneToPhysics?.();
    this.phase = group === 'A' ? 'expA' : 'expB';
    this.phaseStep = 0;
    this.prevAfterEmitVel = null; this.prevAfterEmitPos = null;
    this.log('AB-EXP-BEGIN', `runId=${this.runId} group=${group} simStep=${this.simStep} ` +
      `writeSeqInit=${writeSeqInit} vx0=${VX0} vyPreserved=${this.f6(sv.y)} ` +
      `velReadBack=${this.v6(readBack)} pos=${this.v6(this.pos())} ` +
      `gapY=${this.f6(this.gapY())} targetVx=${TARGET_VX} expSteps=${EXP_STEPS}`);
  }

  update(dt: number) {
    if (!this.manualOk || this.phase === 'done' || this.phase === 'boot') return;
    // Same accumulator discipline as C01 fixture (cap dt, max substeps).
    let acc = this.accumulator + Math.min(dt, 0.25);
    let steps = 0;
    while (acc >= FIXED && steps < MAX_SUB) { acc -= FIXED; steps++; }
    if (acc >= FIXED) { this.droppedMs += acc * 1000; acc = 0; }
    this.accumulator = acc;
    for (let i = 0; i < steps; i++) {
      this.runStep();
      if (this.phase === 'done') break;
    }
  }

  private runStep() {
    const ps: any = PhysicsSystem.instance;
    const diagStep = this.simStep;
    this.stepContactEnter = 0; this.stepContactStay = 0;
    this.stepContactExit = 0;
    if (this.phase === 'settleA') {
      // Settle only: no horizontal velocity writes. Angular zeroing kept
      // so the capsule stays upright, same as experiment steps.
      this.sheepRb.setAngularVelocity(new Vec3(0, 0, 0));
      (this.sheepRb as any).wakeUp?.();
      ps.syncSceneToPhysics(); ps.step(FIXED, FIXED, 1); ps.emitEvents();
      this.simStep++; this.phaseStep++;
      if (this.phaseStep % 30 === 0 || this.phaseStep >= SETTLE_STEPS)
        this.log('AB-SETTLE', `runId=${this.runId} group=A diagStep=${diagStep} ` +
          `settleStep=${this.phaseStep}/${SETTLE_STEPS} pos=${this.v6(this.pos())} ` +
          `vel=${this.v6(this.vel())} gapY=${this.f6(this.gapY())} ` +
          `contactEnter=${this.stepContactEnter} contactStay=${this.stepContactStay} ` +
          `contactExit=${this.stepContactExit}`);
      if (this.phaseStep >= SETTLE_STEPS) this.beginExperiment('A');
      return;
    }
    const group = this.phase === 'expA' ? 'A' : 'B';
    const expStep = this.phaseStep; // 0-based experiment step
    // Between-step overwrite check (same as C01 diagnostic).
    let nextPreInfo = 'nextPre=first-exp-step';
    const velBeforeSet = this.vel();
    const posBeforeSet = this.pos();
    if (this.prevAfterEmitVel && this.prevAfterEmitPos) {
      const dvx = velBeforeSet.x - this.prevAfterEmitVel.x;
      const dpx = posBeforeSet.x - this.prevAfterEmitPos.x;
      const suspect = Math.abs(dvx) > 1e-4 || Math.abs(dpx) > 1e-4;
      if (suspect) this.stats[group].overwriteSuspects++;
      nextPreInfo = `nextPreVel=${this.v6(velBeforeSet)} ` +
        `velDiffVsPrevAfterEmitX=${this.f6(dvx)} ` +
        `posDiffVsPrevAfterEmitX=${this.f6(dpx)} overwriteSuspect=${suspect}`;
    }
    const gapYBefore = this.gapY();
    // --- identical call order to C01 runSimStep ---
    const writeSeqLinear = ++this.writeSeq;
    const target = new Vec3(TARGET_VX, velBeforeSet.y, 0);
    this.sheepRb.setLinearVelocity(target);
    const velImmediateReadBack = this.vel();
    const writeSeqAngular = ++this.writeSeq;
    this.sheepRb.setAngularVelocity(new Vec3(0, 0, 0));
    const velAfterAngularSet = this.vel();
    (this.sheepRb as any).wakeUp?.();
    ps.syncSceneToPhysics();
    const velBeforeStepAfterSync = this.vel();
    const posBeforeStepAfterSync = this.pos();
    ps.step(FIXED, FIXED, 1);
    const velAfterStepBeforeEmit = this.vel();
    const posAfterStepBeforeEmit = this.pos();
    ps.emitEvents();
    const velAfterEmit = this.vel();
    const posAfterEmit = this.pos();
    this.simStep++; this.phaseStep++;
    // --- derived quantities ---
    const dxSheep = posAfterEmit.x - posBeforeSet.x;
    const dySheep = posAfterEmit.y - posBeforeSet.y;
    const impliedVx = dxSheep / FIXED;
    const gapYAfter = this.gapY();
    const contactEvent = this.stepContactEnter + this.stepContactStay > 0;
    const finiteState = Number.isFinite(gapYAfter) &&
      Number.isFinite(posAfterEmit.x) && Number.isFinite(velAfterStepBeforeEmit.x);
    const contactGeom = finiteState && gapYAfter <= CONTACT_GAP_EPS;
    const contact = contactEvent || contactGeom;
    const st = this.stats[group];
    st.steps++;
    if (!finiteState) st.nanSteps = (st.nanSteps ?? 0) + 1;
    if (contact) st.contactSteps++; else st.noContactSteps++;
    st.sumImpliedMinusOld += impliedVx - velBeforeSet.x;
    st.sumImpliedMinusTarget += impliedVx - TARGET_VX;
    st.sumAfterStepMinusTarget += velAfterStepBeforeEmit.x - TARGET_VX;
    if (expStep === 0) st.firstAfterStepVx = velAfterStepBeforeEmit.x;
    st.lastAfterStepVx = velAfterStepBeforeEmit.x;
    st.minGapY = Math.min(st.minGapY, gapYAfter);
    st.maxGapY = Math.max(st.maxGapY, gapYAfter);
    this.log('AB-STEP', `runId=${this.runId} group=${group} diagStep=${diagStep} ` +
      `simStep=${this.simStep} expStep=${expStep} ` +
      `posBeforeSet=${this.v6(posBeforeSet)} gapYBefore=${this.f6(gapYBefore)} ` +
      `${nextPreInfo} ` +
      `velBeforeSet=${this.v6(velBeforeSet)} targetVx=${this.f6(TARGET_VX)} ` +
      `targetVel=${this.v6(target)} writeSeqLinear=${writeSeqLinear} ` +
      `velImmediateReadBack=${this.v6(velImmediateReadBack)} ` +
      `writeSeqAngular=${writeSeqAngular} ` +
      `velAfterAngularSet=${this.v6(velAfterAngularSet)} ` +
      `velBeforeStepAfterSync=${this.v6(velBeforeStepAfterSync)} ` +
      `posBeforeStepAfterSync=${this.v6(posBeforeStepAfterSync)} ` +
      `velAfterStepBeforeEmit=${this.v6(velAfterStepBeforeEmit)} ` +
      `posAfterStepBeforeEmit=${this.v6(posAfterStepBeforeEmit)} ` +
      `velAfterEmit=${this.v6(velAfterEmit)} posAfterEmit=${this.v6(posAfterEmit)} ` +
      `dxSheep=${this.f6(dxSheep)} dySheep=${this.f6(dySheep)} ` +
      `impliedVx=${this.f6(impliedVx)} ` +
      `impliedMinusOldVx=${this.f6(impliedVx - velBeforeSet.x)} ` +
      `impliedMinusTargetVx=${this.f6(impliedVx - TARGET_VX)} ` +
      `afterStepMinusTargetVx=${this.f6(velAfterStepBeforeEmit.x - TARGET_VX)} ` +
      `gapYAfter=${this.f6(gapYAfter)} finiteState=${finiteState} contact=${contact} ` +
      `contactEvent=${contactEvent} contactGeom=${contactGeom} ` +
      `contactEnter=${this.stepContactEnter} contactStay=${this.stepContactStay} ` +
      `contactExit=${this.stepContactExit} ` +
      `totalContactEnter=${this.totalContactEnter} totalContactStay=${this.totalContactStay} ` +
      `totalContactExit=${this.totalContactExit} awake=${String((this.sheepRb as any)?.isAwake ?? 'unknown')}`);
    this.prevAfterEmitVel = velAfterEmit;
    this.prevAfterEmitPos = posAfterEmit;
    if (this.phaseStep >= EXP_STEPS) {
      this.summarizeGroup(group);
      if (group === 'A') this.setupGroup('B');
      else this.finish();
    }
  }

  private summarizeGroup(group: 'A' | 'B') {
    const st = this.stats[group];
    const n = Math.max(1, st.steps);
    const validity = (st.nanSteps ?? 0) > 0 ? 'INVALID-NaN-state-data-void'
      : group === 'A'
      ? (st.contactSteps === st.steps ? 'VALID-contact-throughout'
        : 'INVALID-A-contact-not-throughout')
      : (st.contactSteps === 0 ? 'VALID-no-contact-throughout'
        : 'INVALID-B-touched-ground-data-void');
    this.log('AB-GROUP-SUMMARY', `runId=${this.runId} group=${group} ` +
      `validity=${validity} steps=${st.steps} contactSteps=${st.contactSteps} ` +
      `noContactSteps=${st.noContactSteps} ` +
      `meanImpliedMinusOldVx=${this.f6(st.sumImpliedMinusOld / n)} ` +
      `meanImpliedMinusTargetVx=${this.f6(st.sumImpliedMinusTarget / n)} ` +
      `meanAfterStepMinusTargetVx=${this.f6(st.sumAfterStepMinusTarget / n)} ` +
      `firstAfterStepVx=${this.f6(st.firstAfterStepVx)} ` +
      `lastAfterStepVx=${this.f6(st.lastAfterStepVx)} ` +
      `minGapY=${this.f6(st.minGapY)} maxGapY=${this.f6(st.maxGapY)} ` +
      `overwriteSuspects=${st.overwriteSuspects} nanSteps=${st.nanSteps ?? 0} ` +
      `totalContactEnter=${this.totalContactEnter} ` +
      `totalContactStay=${this.totalContactStay} ` +
      `totalContactExit=${this.totalContactExit} ` +
      `note=compare-A-vs-B-impliedVx-vs-old/target-and-afterStep-vs-target; ` +
      `readBack-is-not-integration-velocity`);
  }

  private finish() {
    this.phase = 'done';
    this.log('AB-DONE', `runId=${this.runId} simSteps=${this.simStep} ` +
      `droppedMs=${this.droppedMs.toFixed(1)} ` +
      `interpretation=if-B-afterStep-approaches-target-and-A-does-not:ground-contact/friction-supported; ` +
      `if-neither-approaches:write/step-timing; ` +
      `if-both-implied-equals-old:position-integration-uses-pre-write-velocity ` +
      `c01Verdict=NOT-DECLARED-HERE observationOnly=true`);
    if (this.label)
      this.label.string = 'C01 A/B diagnostic DONE.\nCopy console log + screenshot for review.';
    this.flush();
  }
}
