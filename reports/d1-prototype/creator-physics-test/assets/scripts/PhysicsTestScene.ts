// D1-PROTOTYPE-18 Creator 3.8.6 isolated physics verification.
// UNVERIFIED: authored on Linux without Creator; never compiled/run here.
// Attach this ONE component to an empty node in a new empty scene; it builds
// everything at runtime (no hand-written .scene/.meta, no protected assets).
//
// FIXED-STEP DESIGN (task 1): rendering update(dt) does NOT count test steps.
// PhysicsSystem.autoSimulation is disabled and this component owns an
// accumulator: each accumulated FIXED=1/60s runs exactly one manual physics
// step, capped at MAX_SUB=4 sub-steps per rendered frame (excess time is
// dropped and logged, never silently simulated). Per simulation step the
// order is: (1) pre-step logic (motor velocity, kinematic transform move,
// burst sweep+settle, scheduled script force) -> (2) syncSceneToPhysics()
// -> (3) PhysicsSystem.step(FIXED, FIXED, 1) -> (4) emitEvents() ->
// (5) post-step sampling/verdicts. API existence (autoSimulation,
// fixedTimeStep, maxSubSteps, syncSceneToPhysics, step, emitEvents) is
// CONFIRMED in the Creator 3.8 API docs; PhysicsSystem.update normally runs
// between component update and lateUpdate. The exact internal order of
// sync/step/event-dispatch/sync-back inside step() is UNVERIFIED until a
// real Creator run: every collision event is logged with a global sequence
// number and simulation-step number so the true order can be read from log.
// If manual-step APIs are missing at runtime, all verdicts stay UNVERIFIED
// and phases do not run (no fallback claiming fixed-step evidence).
// Character drive rule: Dynamic RigidBody + setLinearVelocity ONLY.
// setPosition is used solely for fixture teleport/reset between cases and
// for the Kinematic platform transform (official kinematic control method),
// never to drive the sheep.
import { _decorator, Component, Node, Vec3, Quat, RigidBody, BoxCollider,
  CapsuleCollider, PhysicsSystem, ERigidBodyType, geometry, Label, Canvas,
  UITransform, Camera, DirectionalLight, MeshRenderer, utils, Material,
  Color } from 'cc';
import { DiagLog } from './DiagLog';
import { checkFinalStats, settleAbandoned, STATS_EPS } from './StatsCheck';
const { ccclass } = _decorator;

const FIXED = 1 / 60;
const MAX_SUB = 4;
interface BoxRec { node: Node; rb: RigidBody; id: string; mass: number }

@ccclass('PhysicsTestScene')
export class PhysicsTestScene extends Component {
  private diag = new DiagLog();
  private sheep!: Node; private sheepRb!: RigidBody;
  private boxes: BoxRec[] = [];
  private platform!: Node; private platformRb!: RigidBody;
  private label: Label | null = null;
  private simStep = 0; private phase = 'boot'; private phaseStep = 0;
  private accumulator = 0; private droppedTime = 0; private manualOk = false;
  private abandonedTime = 0; // task 17-1: whole FIXED steps left unexecuted at done
  private eventSeq = 0;
  private brace = { active: false, joyX: 0, joyY: 0 };
  private burst = { active: false, dirX: 1, dirZ: 0, hit: new Set<string>(),
    deferred: [] as string[], settledOrder: [] as string[],
    discoveredOrder: [] as string[], maxDiscoveredInStep: 0,
    deferredEver: false, stepsLeft: 0, source: 'none' };
  private startPos = new Vec3();
  private braceCases: any[] = []; private braceIdx = 0;
  // A slope sampling
  private slopeRec: any = null;
  // C state
  private cIdx = 0; private cMode = 'collision'; private cBoxStart = new Vec3();
  private cCounts = { enter: 0, stay: 0, exit: 0 };
  // C contact-round milestones (task 15-1): PASS requires the full ordered
  // round firstEnter -> firstExit -> secondEnter, recorded by simStep.
  private cRound = { firstEnterStep: -1, firstExitStep: -1, secondEnterStep: -1 };
  private cResults: any[] = []; private cScriptVelBefore = 0;
  // D state
  private dPlatformStartX = 0; private dPrevPlatformX = 0; private dMaxStepDelta = 0;
  private dCounts = { enter: 0, stay: 0, exit: 0 };
  private dOnPlatformSteps = 0; private dMoveSteps = 0; private dFell = false;
  private dFirstEnterStep = -1;
  // fixed-step diagnostics (task 15-3)
  private stepCallCount = 0; private syncCallCount = 0; private emitCallCount = 0;
  private callSeq = 0; private lastSyncSeq = 0; private lastStepSeq = 0; private lastEmitSeq = 0;
  private frameCount = 0; private substepHist = [0,0,0,0,0]; private truncatedTime = 0;
  private finishPending = false; // task 16-2: finish() deferred until frame settlement

  onLoad() {
    const ps: any = PhysicsSystem.instance;
    this.manualOk = !!ps && typeof ps.step === 'function' &&
      typeof ps.syncSceneToPhysics === 'function' && typeof ps.emitEvents === 'function';
    this.diag.log('ENV', `PhysicsSystem exists=${!!ps} fixedTimeStep=${ps?.fixedTimeStep} ` +
      `maxSubSteps=${ps?.maxSubSteps} autoSimulation(before)=${ps?.autoSimulation} ` +
      `step=${typeof ps?.step} syncSceneToPhysics=${typeof ps?.syncSceneToPhysics} ` +
      `emitEvents=${typeof ps?.emitEvents} sweepCapsule=${typeof ps?.sweepCapsule} ` +
      `sweepCastResults=${Array.isArray(ps?.sweepCastResults)} manualStepOk=${this.manualOk} meshUtilsCreateMesh=${typeof (utils as any)?.MeshUtils?.createMesh} utilsCreateMesh=${typeof (utils as any)?.createMesh}`);
    this.diag.log('ENV', 'Backend must be Bullet (Project Settings > Feature Cropping > Physics). ' +
      'If backend is builtin/cannon this run is INVALID for Bullet verdicts.');
    if (ps) {
      ps.fixedTimeStep = FIXED;
      ps.maxSubSteps = MAX_SUB;
      ps.autoSimulation = false; // manual stepping only; see header order
      if (typeof ps.resetAccumulator === 'function') ps.resetAccumulator(0);
      this.diag.log('ENV', `configured fixedTimeStep=${ps.fixedTimeStep} maxSubSteps=${ps.maxSubSteps} ` +
        `autoSimulation(after)=${ps.autoSimulation} (read-back values; UNVERIFIED until run)`);
    }
    this.buildWorld();
    if (!this.manualOk) {
      this.diag.log('ENV', 'BLOCKED: manual physics step APIs missing; phases NOT run, all UNVERIFIED.');
      this.setPhase('done');
      return;
    }
    this.setPhase('A-motor');
  }

  // ---------- world construction (runtime, primitive meshes only) ----------
  private mat(r: number, g: number, b: number): Material {
    const m = new Material();
    m.initialize({ effectName: 'builtin-standard' });
    m.setProperty('mainColor', new Color(r, g, b, 255));
    return m;
  }
  // Creator 3.8.6 mesh creation (fix 2026-12-14): the old box-primitive /
  // capsule-primitive calls do NOT exist (real Windows run TypeError).
  // Official 3.8 path: utils.MeshUtils.createMesh(IGeometry) -> Mesh.
  // Geometry built explicitly here; missing API logged BLOCKED, not silent.
  private meshFrom(geo: any, label: string): any {
    const u: any = utils as any;
    const fn = u?.MeshUtils?.createMesh ?? u?.createMesh;
    if (typeof fn !== 'function') {
      this.diag.log('ENV', `BLOCKED mesh API missing for ${label}`);
      return null;
    }
    return fn.call(u?.MeshUtils ?? u, geo);
  }
  private boxMesh(sx: number, sy: number, sz: number): any {
    const x = sx / 2, y = sy / 2, z = sz / 2;
    const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
    const faces: [number[][], number[]][] = [
      [[[-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z]],[0,0,1]],
      [[[x,-y,-z],[-x,-y,-z],[-x,y,-z],[x,y,-z]],[0,0,-1]],
      [[[x,-y,z],[x,-y,-z],[x,y,-z],[x,y,z]],[1,0,0]],
      [[[-x,-y,-z],[-x,-y,z],[-x,y,z],[-x,y,-z]],[-1,0,0]],
      [[[-x,y,z],[x,y,z],[x,y,-z],[-x,y,-z]],[0,1,0]],
      [[[-x,-y,-z],[x,-y,-z],[x,-y,z],[-x,-y,z]],[0,-1,0]]];
    faces.forEach(([verts, n], f) => {
      verts.forEach(v => { pos.push(v[0], v[1], v[2]); nor.push(n[0], n[1], n[2]); });
      uv.push(0,0, 1,0, 1,1, 0,1);
      const b = f * 4; idx.push(b, b+1, b+2, b, b+2, b+3);
    });
    return this.meshFrom({ positions: pos, normals: nor, uvs: uv, indices: idx,
      minPos: { x: -x, y: -y, z: -z }, maxPos: { x, y, z } }, 'box');
  }
  private capsuleMesh(radius: number, cylH: number): any {
    const seg = 16, rings = 8;
    const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
    const prof: [number, number, number, number][] = [];
    for (let i = 0; i <= rings; i++) { const a = -Math.PI/2 + Math.PI*i/rings;
      prof.push([radius*Math.cos(a), -cylH/2 + radius*Math.sin(a), Math.cos(a), Math.sin(a)]); }
    for (let i = 1; i <= rings; i++) { const a = Math.PI*i/rings;
      prof.push([radius*Math.sin(a), cylH/2 + radius*Math.cos(a), Math.sin(a), Math.cos(a)]); }
    prof.forEach(([r, y, nr, ny], j) => {
      for (let i = 0; i <= seg; i++) { const t = 2*Math.PI*i/seg, c = Math.cos(t), sn = Math.sin(t);
        pos.push(r*c, y, r*sn); nor.push(nr*c, ny, nr*sn); uv.push(i/seg, j/(prof.length-1)); }
    });
    for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < seg; i++) {
      const a = j*(seg+1)+i, b = a+seg+1; idx.push(a, b, a+1, b, b+1, a+1);
    }
    const h = cylH/2 + radius;
    return this.meshFrom({ positions: pos, normals: nor, uvs: uv, indices: idx,
      minPos: { x: -radius, y: -h, z: -radius }, maxPos: { x: radius, y: h, z: radius } }, 'capsule');
  }
  private cube(name: string, pos: Vec3, size: Vec3, color: [number, number, number],
    type: ERigidBodyType, mass = 1): BoxRec {
    const n = new Node(name); n.setPosition(pos); this.node.addChild(n);
    const mr = n.addComponent(MeshRenderer);
    mr.mesh = this.boxMesh(size.x, size.y, size.z);
    mr.setMaterial(this.mat(...color), 0);
    const col = n.addComponent(BoxCollider);
    // Assign a NEW Vec3 so the size setter runs updateSize(); col.size.set()
    // mutates in place, bypasses the setter and leaves the Bullet shape at
    // the default 1x1x1 (root cause of A-motor FAIL, 2026-12-14 run).
    col.size = new Vec3(size.x, size.y, size.z);
    const rbSize = col.size;
    this.diag.log('BUILD', `collider ${name} designSize=(${size.x},${size.y},${size.z}) ` +
      `readBackSize=(${rbSize.x},${rbSize.y},${rbSize.z}) ` +
      `match=${rbSize.x === size.x && rbSize.y === size.y && rbSize.z === size.z}`);
    const rb = n.addComponent(RigidBody); rb.type = type; rb.mass = mass;
    rb.useGravity = type === ERigidBodyType.DYNAMIC;
    this.watchContacts(n, name);
    return { node: n, rb, id: name, mass };
  }
  private watchContacts(n: Node, id: string) {
    const col = n.getComponent(BoxCollider) ?? n.getComponent(CapsuleCollider);
    if (!col) return;
    col.on('onCollisionEnter', (e: any) => this.onEvent('enter', id, e), this);
    col.on('onCollisionStay', (e: any) => this.onEvent('stay', id, e), this);
    col.on('onCollisionExit', (e: any) => this.onEvent('exit', id, e), this);
  }
  private onEvent(kind: string, id: string, e: any) {
    const other = e?.otherCollider?.node?.name ?? '?';
    const p = this.sheep?.worldPosition;
    const msg = `seq=${++this.eventSeq} simStep=${this.simStep} phase=${this.phase} ${kind} ${id}<->${other} ` +
      `sheepPos=(${p?.x.toFixed(3)},${p?.y.toFixed(3)},${p?.z.toFixed(3)})`;
    this.diag.log('EVENT', msg);
    // C contact-round counting: only sheep<->current-box pairs, counted once
    // from the sheep side to avoid double-counting both colliders' events.
    if (this.phase === 'C-dynamic-box' && id === 'sheep-proxy') {
      const cur = this.boxes[this.cIdx]?.id;
      if (other === cur) {
        (this.cCounts as any)[kind]++;
        const r = this.cRound;
        if (kind === 'enter' && r.firstEnterStep < 0) {
          r.firstEnterStep = this.simStep;
          this.diag.log('C', `ROUND first-enter ${cur} simStep=${this.simStep}`);
        } else if (kind === 'exit' && r.firstEnterStep >= 0 && r.firstExitStep < 0) {
          r.firstExitStep = this.simStep;
          this.diag.log('C', `ROUND first-exit ${cur} simStep=${this.simStep}`);
        } else if (kind === 'enter' && r.firstExitStep >= 0 && r.secondEnterStep < 0) {
          r.secondEnterStep = this.simStep;
          this.diag.log('C', `ROUND second-enter ${cur} simStep=${this.simStep} (full round complete)`);
        }
      }
    }
    if (this.phase === 'D-kinematic-platform' && id === 'sheep-proxy' && other === 'kinematic-platform') {
      (this.dCounts as any)[kind]++;
      if (kind === 'enter' && this.dFirstEnterStep < 0) this.dFirstEnterStep = this.simStep;
      this.diag.log('D', `platform-contact ${kind} simStep=${this.simStep} counts=${JSON.stringify(this.dCounts)}`);
    }
  }
  private buildWorld() {
    const cam = new Node('Camera'); cam.setPosition(0, 9, 13);
    cam.lookAt(new Vec3(0, 0.5, 0)); this.node.addChild(cam);
    cam.addComponent(Camera);
    const light = new Node('Light'); light.setRotationFromEuler(-50, -30, 0);
    this.node.addChild(light); light.addComponent(DirectionalLight);
    // Ground split with a PIT under the D platform lane (task 15-2): no floor
    // at x in (-2,5.5), z in (-5,-3), so a sheep that is NOT carried by the
    // platform falls below y=0 and cannot false-PASS on a ground landing.
    // Slope lane west of the pit keeps its floor for test A.
    this.cube('ground-main', new Vec3(0, -0.5, 4), new Vec3(44, 1, 14), [90, 160, 90], ERigidBodyType.STATIC);
    this.cube('ground-south', new Vec3(0, -0.5, -8), new Vec3(44, 1, 6), [90, 160, 90], ERigidBodyType.STATIC);
    this.cube('ground-west-lane', new Vec3(-12, -0.5, -4), new Vec3(20, 1, 2), [90, 160, 90], ERigidBodyType.STATIC);
    this.cube('ground-east-lane', new Vec3(14, -0.5, -4), new Vec3(17, 1, 2), [90, 160, 90], ERigidBodyType.STATIC);
    // slope lane z=-4: ramp rotated +20deg about Z, +x end is the crest.
    const slope = this.cube('slope', new Vec3(-8, 0.8, -4), new Vec3(6, 0.4, 4), [120, 180, 120], ERigidBodyType.STATIC);
    slope.node.setRotationFromEuler(0, 0, 20);
    // capsule character proxy: Dynamic, motor = setLinearVelocity only
    this.sheep = new Node('sheep-proxy'); this.sheep.setPosition(-6, 1.2, -2);
    this.node.addChild(this.sheep);
    const mr = this.sheep.addComponent(MeshRenderer);
    mr.mesh = this.capsuleMesh(0.35, 0.6);
    mr.setMaterial(this.mat(255, 240, 220), 0);
    const cap = this.sheep.addComponent(CapsuleCollider);
    cap.radius = 0.35; cap.cylinderHeight = 0.6;
    this.sheepRb = this.sheep.addComponent(RigidBody);
    this.sheepRb.type = ERigidBodyType.DYNAMIC; this.sheepRb.mass = 5;
    this.sheepRb.useGravity = true; this.sheepRb.linearDamping = 0.05;
    this.sheepRb.angularDamping = 0.9;
    this.watchContacts(this.sheep, 'sheep-proxy');
    // dynamic boxes: 2kg light, 8kg medium (adjudicated fixtures), lane z=0
    this.boxes.push(this.cube('box2', new Vec3(2, 0.45, 0), new Vec3(0.8, 0.8, 0.8), [200, 150, 80], ERigidBodyType.DYNAMIC, 2));
    this.boxes.push(this.cube('box8', new Vec3(5, 0.45, 0), new Vec3(0.8, 0.8, 0.8), [160, 110, 60], ERigidBodyType.DYNAMIC, 8));
    // Burst sweep targets (task E): 5 STATIC thin fixtures clustered within
    // one burst step of travel (16m/s * 1/60 = 0.267m) so a single sweep
    // query discovers >3 and the deferred queue is really exercised.
    // Static on purpose: settlement here is the sweep/queue logic; dynamic
    // box response is tested separately in C. Centres x=2.00..2.20 step .05,
    // thickness .04, staggered z. Sheep starts x=1.60 (capsule front 1.95).
    for (let i = 0; i < 5; i++)
      this.boxes.push(this.cube(`sweepT${i + 1}`, new Vec3(2 + i * 0.05, 0.45, 3 + (i % 2) * 0.15),
        new Vec3(0.04, 0.8, 0.8), [220, 90, 90], ERigidBodyType.STATIC, 2));
    // kinematic platform (test D), lane z=-4
    const plat = this.cube('kinematic-platform', new Vec3(0, 0.4, -4), new Vec3(3, 0.4, 2),
      [90, 120, 220], ERigidBodyType.KINEMATIC, 1);
    this.platform = plat.node; this.platformRb = plat.rb;
    const canvas = new Node('Canvas'); this.node.addChild(canvas);
    canvas.addComponent(Canvas); // Canvas auto-adds UITransform in 3.8
    const ln = new Node('StatusLabel'); canvas.addChild(ln);
    ln.setPosition(-520, 320, 0);
    this.label = ln.addComponent(Label); this.label.fontSize = 20;
    this.label.string = 'D1 physics test: UNVERIFIED (running...)';
    this.diag.log('BUILD', 'world built: ground-split+pit(x-2..5.5,z-5..-3)/slope(z=-4)/sheep-capsule/box2/box8(z=0)/sweepT1-5(static clustered,z=3)/kinematic-platform-over-pit(z=-4)');
  }

  // ---------- helpers ----------
  private fmt(v: Vec3) { return `(${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)})`; }
  private velOf(rb: RigidBody): Vec3 { const v = new Vec3(); rb.getLinearVelocity(v); return v; }
  private vel(): Vec3 { return this.velOf(this.sheepRb); }
  private motor(vx: number, vz: number) { // preserve vertical velocity
    const v = this.vel();
    this.sheepRb.setLinearVelocity(new Vec3(vx, v.y, vz));
    this.sheepRb.setAngularVelocity(new Vec3(0, 0, 0));
  }
  private teleport(p: Vec3) { // fixture reset ONLY (documented exception)
    this.sheep.setPosition(p);
    this.sheepRb.setLinearVelocity(new Vec3(0, 0, 0));
    this.sheepRb.setAngularVelocity(new Vec3(0, 0, 0));
    this.startPos.set(p);
    const ps: any = PhysicsSystem.instance;
    if (ps && typeof ps.syncSceneToPhysics === 'function') ps.syncSceneToPhysics();
    this.diag.log('TELEPORT', `fixture reset sheep to ${this.fmt(p)} + syncSceneToPhysics (not a drive method)`);
  }
  private resetBox(b: BoxRec, p: Vec3) { // fixture reset ONLY
    b.node.setPosition(p);
    b.node.setRotationFromEuler(0, 0, 0);
    b.rb.setLinearVelocity(new Vec3(0, 0, 0));
    b.rb.setAngularVelocity(new Vec3(0, 0, 0));
    const ps: any = PhysicsSystem.instance;
    if (ps && typeof ps.syncSceneToPhysics === 'function') ps.syncSceneToPhysics();
    this.diag.log('TELEPORT', `fixture reset ${b.id} to ${this.fmt(p)} + syncSceneToPhysics`);
  }
  private setPhase(p: string) {
    this.phase = p; this.phaseStep = 0;
    this.diag.log('PHASE', `enter ${p} at simStep=${this.simStep}`);
    if (p === 'A-motor') this.teleport(new Vec3(-6, 1.2, -2));
    if (p === 'B-brace-script-force') {
      this.braceCases = [
        { name: 'no-brace', active: false, joyX: 0, joyY: 0, expectScale: 1 },
        { name: 'correct', active: true, joyX: -1, joyY: 0, expectScale: 0.2 },
        { name: 'opposite', active: true, joyX: 1, joyY: 0, expectScale: 1 },
        { name: 'perpendicular', active: true, joyX: 0, joyY: 1, expectScale: 1 },
        { name: 'no-direction', active: true, joyX: 0, joyY: 0, expectScale: 1 },
      ]; this.braceIdx = 0; this.setupBraceCase();
    }
    if (p === 'C-dynamic-box') { this.cIdx = 0; this.cResults = []; this.setupCCollision(); }
    if (p === 'D-kinematic-platform') {
      this.platform.setPosition(0, 0.4, -4);
      this.dPlatformStartX = 0; this.dPrevPlatformX = 0; this.dMaxStepDelta = 0;
      this.dCounts = { enter: 0, stay: 0, exit: 0 };
      this.dOnPlatformSteps = 0; this.dMoveSteps = 0; this.dFell = false;
      this.dFirstEnterStep = -1;
      this.teleport(new Vec3(0, 1.4, -4));
    }
    if (p === 'E-burst-sweep') {
      this.teleport(new Vec3(1.6, 1.0, 3.07));
      this.burst = { active: true, dirX: 1, dirZ: 0, hit: new Set(),
        deferred: [], settledOrder: [], discoveredOrder: [],
        maxDiscoveredInStep: 0, deferredEver: false, stepsLeft: 60, source: 'none' };
    }
    if (p === 'done') this.finishPending = true; // not finish(): accumulator not yet settled
  }
  private setupBraceCase() {
    const c = this.braceCases[this.braceIdx];
    this.teleport(new Vec3(-4, 1.0, 2));
    this.brace = { active: c.active, joyX: c.joyX, joyY: c.joyY };
    this.diag.log('B', `case ${c.name}: brace=${c.active} joy=(${c.joyX},${c.joyY}) expectScale=${c.expectScale} (candidate)`);
  }
  // Script-generated external force: judged BEFORE applying, applied exactly
  // once. Returns scale as LOGIC auxiliary evidence only; verdict uses the
  // measured velocity change after the physics step (task B).
  private applyScriptForce(fx: number, fz: number): number {
    const fm = Math.hypot(fx, fz), jm = Math.hypot(this.brace.joyX, this.brace.joyY);
    const cos = fm && jm >= 0.1 ? (fx * this.brace.joyX + fz * this.brace.joyY) / (fm * jm) : 1;
    const effective = this.brace.active && cos <= -0.5; // candidate threshold
    const scale = effective ? 0.2 : 1; // candidate coefficient, pending calibration
    this.sheepRb.applyImpulse(new Vec3(fx * scale, 0, fz * scale));
    this.diag.log('B', `scriptForce=(${fx},${fz}) cos=${cos.toFixed(3)} effective=${effective} scale=${scale} appliedOnce=true`);
    return scale;
  }
  private setupCCollision() {
    const b = this.boxes[this.cIdx];
    this.cMode = 'collision';
    this.resetBox(b, new Vec3(this.cIdx === 0 ? 2 : 5, 0.45, 0));
    this.cBoxStart.set(b.node.worldPosition);
    this.cCounts = { enter: 0, stay: 0, exit: 0 };
    this.cRound = { firstEnterStep: -1, firstExitStep: -1, secondEnterStep: -1 };
    this.teleport(new Vec3(b.node.worldPosition.x - 1.8, 1.0, 0));
    this.phaseStep = 0;
    this.diag.log('C', `PURE-COLLISION ${b.id} mass=${b.mass}: sheep drives into box, ` +
      'NO distance probe, NO script impulse in this mode');
  }
  private setupCScript() {
    const b = this.boxes[this.cIdx];
    this.cMode = 'script';
    this.resetBox(b, new Vec3(this.cIdx === 0 ? 2 : 5, 0.45, 0));
    this.cBoxStart.set(b.node.worldPosition);
    this.teleport(new Vec3(-4, 1.0, 6)); // sheep far away: no contact possible
    this.phaseStep = 0;
    this.diag.log('C', `SCRIPT-IMPULSE (separate) ${b.id} mass=${b.mass}: one applyImpulse, sheep not in contact`);
  }
  private finish() {
    // task 18: full final time/count consistency check (StatsCheck.ts);
    // any failed relation -> DIAGNOSTIC WARNING, never silent OK.
    const r = checkFinalStats({
      simStep: this.simStep, fixed: FIXED,
      stepCallCount: this.stepCallCount, syncCallCount: this.syncCallCount,
      emitCallCount: this.emitCallCount, droppedTime: this.droppedTime,
      abandonedTime: this.abandonedTime, accumulatorRemainder: this.accumulator,
      lastSyncSeq: this.lastSyncSeq, lastStepSeq: this.lastStepSeq,
      lastEmitSeq: this.lastEmitSeq,
    });
    const fields = `simStep=${this.simStep} FIXED=${FIXED} simTime=${r.simTime.toFixed(5)}s ` +
      `stepCallCount=${this.stepCallCount} syncCallCount=${this.syncCallCount} emitCallCount=${this.emitCallCount} ` +
      `droppedTime=${this.droppedTime.toFixed(5)}s abandonedTime=${this.abandonedTime.toFixed(5)}s ` +
      `accumulatorRemainder=${this.accumulator.toFixed(8)}s`;
    const checkLines = r.checks.map(c => `${c.ok ? 'OK' : 'FAIL'} ${c.name} (${c.detail})`).join('; ');
    if (!r.ok)
      this.diag.log('DIAGNOSTIC WARNING', `final stats inconsistency: ${r.problems.join('; ')} | ${fields} | checks: ${checkLines}`);
    else
      this.diag.log('STEP-DIAG', `consistency OK | ${fields} | checks: ${checkLines}`);
    this.diag.log('DONE', `${this.diag.summary()} simSteps=${this.simStep} droppedTime=${this.droppedTime.toFixed(3)}s ` +
      `abandonedTime=${this.abandonedTime.toFixed(3)}s`);
    this.diag.log('STEP-DIAG', `stepCalls=${this.stepCallCount} syncCalls=${this.syncCallCount} emitCalls=${this.emitCallCount} ` +
      `lastSeq sync=${this.lastSyncSeq} step=${this.lastStepSeq} emit=${this.lastEmitSeq} ` +
      `frames=${this.frameCount} substepHist[0..4]=${this.substepHist.join('/')} ` +
      `simTime=${r.simTime.toFixed(3)}s truncatedDt=${this.truncatedTime.toFixed(3)}s ` +
      `droppedTime=${this.droppedTime.toFixed(3)}s abandonedTime=${this.abandonedTime.toFixed(3)}s ` +
      `accumulatorRemainder=${this.accumulator.toFixed(5)}s ` +
      '(call order recorded; true event dispatch order UNVERIFIED until Creator run)');
    console.log(this.diag.exportText());
    if (this.label) this.label.string = `D1 physics: ${this.diag.summary()}\nCopy console log + screenshot for review.`;
  }

  // ---------- fixed-step driver (render frame only feeds accumulator) ----------
  update(dt: number) {
    if (!this.manualOk || this.phase === 'done' || this.phase === 'boot') return;
    this.frameCount++;
    if (dt > 0.25) { // truncated part counts as dropped, never silently lost
      this.truncatedTime += dt - 0.25;
      this.droppedTime += dt - 0.25;
      this.diag.log('STEP', `dt truncated ${dt.toFixed(4)}s -> 0.25s, excess ${(dt - 0.25).toFixed(4)}s added to droppedTime=${this.droppedTime.toFixed(3)}s`);
    }
    this.accumulator += Math.min(dt, 0.25);
    let sub = 0;
    while (this.accumulator >= FIXED && sub < MAX_SUB) {
      this.runSimStep();
      this.accumulator -= FIXED;
      sub++;
      if (this.phase === 'done') break; // keep true remainder for final stats
    }
    this.substepHist[Math.min(sub, MAX_SUB)]++;
    if (this.phase !== 'done' && this.accumulator >= FIXED) { // frame too slow: drop, never spiral
      this.droppedTime += this.accumulator;
      this.diag.log('STEP', `dropped ${this.accumulator.toFixed(4)}s beyond MAX_SUB=${MAX_SUB} (total dropped=${this.droppedTime.toFixed(3)}s)`);
      this.accumulator = 0;
    }
    if (this.phase === 'done' && this.accumulator >= FIXED - STATS_EPS) {
      // task 17-1/18: whole FIXED steps unexecuted at done (incl. float
      // residue a hair below FIXED) become abandonedTime, a component of
      // droppedTime (not double-counted); no extra physics runs; remainder
      // is clamped >= 0 and < FIXED by settleAbandoned.
      const settled = settleAbandoned(this.accumulator, FIXED);
      const abandonedSteps = settled.abandonedSteps;
      this.abandonedTime += settled.abandoned;
      this.droppedTime += settled.abandoned;
      this.accumulator = settled.remainder;
      this.diag.log('STEP', `done: ${abandonedSteps} whole FIXED step(s) unexecuted at termination, ` +
        `abandonedTime=${this.abandonedTime.toFixed(3)}s (included in droppedTime=${this.droppedTime.toFixed(3)}s), ` +
        `accumulatorRemainder=${this.accumulator.toFixed(5)}s`);
    }
    if (this.finishPending) { // frame fully settled: stats now consistent
      this.finishPending = false; this.finish(); return;
    }
    if (this.label) this.label.string =
      `D1 physics [${this.phase}] simStep=${this.simStep}\n${this.diag.summary()}`;
  }

  private runSimStep() {
    this.simStep++; this.phaseStep++;
    this.phasePreStep();
    const ps: any = PhysicsSystem.instance;
    this.lastSyncSeq = ++this.callSeq; this.syncCallCount++;
    ps.syncSceneToPhysics();
    this.lastStepSeq = ++this.callSeq; this.stepCallCount++;
    ps.step(FIXED, FIXED, 1); // exactly one simulation step of FIXED seconds
    this.lastEmitSeq = ++this.callSeq; this.emitCallCount++;
    ps.emitEvents();
    this.phasePostStep();
  }

  private phasePreStep() {
    const s = this.phaseStep;
    switch (this.phase) {
      case 'A-motor':
        if (s <= 120) this.motor(4, 0);            // flat drive 2s
        else if (s <= 180) this.motor(0, 0);       // settle 1s
        else if (s === 181) {                      // slope run setup
          this.teleport(new Vec3(-11.5, 1.0, -4));
          this.slopeRec = { minY: 99, maxY: -99, maxVyJump: 0, prevVy: 0,
            zones: {} as any, samples: [] as string[] };
          this.diag.log('A', 'slope run: drive +x up 20deg ramp (lane z=-4), crest near x=-5.2');
        } else if (s <= 321) this.motor(4, 0);     // up + over + down
        else this.motor(0, 0);
        break;
      case 'B-brace-script-force':
        if (s === 31) { // settled 30 steps; record pre-force velocity, apply once
          const c = this.braceCases[this.braceIdx];
          c.velBefore = this.vel().x;
          c.gotScale = this.applyScriptForce(10, 0); // mass 5 => expected dv = scale*2
          this.diag.log('B', `case ${c.name} velBeforeX=${c.velBefore.toFixed(3)}`);
        }
        break; // NO motor in B: velocity change must come from impulse+physics only
      case 'C-dynamic-box':
        if (this.cMode === 'collision') {
          if (s <= 150) this.motor(3, 0);          // drive into box (pure contact)
          else if (s <= 210) this.motor(-3, 0);    // retreat: expect exit
          else this.motor(3, 0);                   // re-approach: expect new enter
        } else {
          this.motor(0, 0);
          if (s === 31) {
            const b = this.boxes[this.cIdx];
            this.cScriptVelBefore = this.velOf(b.rb).x;
            b.rb.applyImpulse(new Vec3(6, 0, 0));
            this.diag.log('C', `script impulse 6 on ${b.id} mass=${b.mass} boxVelBeforeX=${this.cScriptVelBefore.toFixed(3)}`);
          }
        }
        break;
      case 'D-kinematic-platform':
        if (s > 30 && s <= 210) { // settle 30, then move platform +x at 1.2m/s
          const pp = this.platform.worldPosition;
          // Official kinematic control: move via Transform. Per-sim-step
          // increment = velocity * FIXED; measured displacement is logged
          // post-step, NOT assumed to equal a physics velocity.
          this.platform.setPosition(pp.x + 1.2 * FIXED, pp.y, pp.z);
        }
        break; // NO motor on sheep: carrying (if any) must come from contact
      case 'E-burst-sweep':
        this.burstPreStep();
        break;
    }
  }

  private phasePostStep() {
    const s = this.phaseStep;
    const p = this.sheep.worldPosition, v = this.vel();
    if (this.simStep % 60 === 0)
      this.diag.log('STATE', `phase=${this.phase} simStep=${this.simStep} pos=${this.fmt(p)} vel=${this.fmt(v)} rbType=${this.sheepRb.type} ` +
        `stepCalls=${this.stepCallCount} simTime=${(this.simStep * FIXED).toFixed(2)}s dropped=${this.droppedTime.toFixed(3)}s accRem=${this.accumulator.toFixed(5)}s`);
    switch (this.phase) {
      case 'A-motor': {
        if (s === 180) {
          const dx = 2 - (-6); // nominal; measured below from startPos is slope start, so log raw pos
          this.diag.log('A', `flat done pos=${this.fmt(p)} vel=${this.fmt(v)} nominalDx=${dx}`);
          (this as any).flatOk = p.x > 0 && Math.abs(v.x) < 1.5 && p.y > 0.3 && p.y < 1.6;
          (this as any).flatPos = this.fmt(p);
        }
        if (s > 181 && this.slopeRec) {
          const r = this.slopeRec;
          r.minY = Math.min(r.minY, p.y); r.maxY = Math.max(r.maxY, p.y);
          r.maxVyJump = Math.max(r.maxVyJump, Math.abs(v.y - r.prevVy)); r.prevVy = v.y;
          const zone = p.x < -10.8 ? 'pre' : p.x < -5.2 ? 'up' : p.x < -3 ? 'crest-down' : 'down';
          if (!r.zones[zone]) r.zones[zone] = `first simStep=${this.simStep} pos=${this.fmt(p)} vel=${this.fmt(v)}`;
          r.zones[zone + '-last'] = `last simStep=${this.simStep} pos=${this.fmt(p)} vel=${this.fmt(v)}`;
          if (s % 15 === 0) r.samples.push(`s${s} pos=${this.fmt(p)} vel=${this.fmt(v)}`);
        }
        if (s === 381) {
          const r = this.slopeRec;
          const slopeOk = r && r.maxY > 1.6 && p.x > -4 && r.minY > 0.25;
          this.diag.log('A', `slope samples: ${r?.samples.join(' | ')}`);
          this.diag.log('A', `slope zones: ${Object.entries(r?.zones ?? {}).map(([k, val]) => `${k} ${val}`).join(' ; ')}`);
          this.diag.setVerdict('A-motor', (this as any).flatOk && slopeOk ? 'PASS' : 'FAIL',
            `flatPos=${(this as any).flatPos} flatOk=${(this as any).flatOk} slopeMaxY=${r?.maxY.toFixed(3)} ` +
            `slopeMinY=${r?.minY.toFixed(3)} maxVyJump=${r?.maxVyJump.toFixed(3)} endPos=${this.fmt(p)}`);
          this.setPhase('B-brace-script-force');
        }
        break;
      }
      case 'B-brace-script-force': {
        const c = this.braceCases[this.braceIdx];
        if (s === 31) { // first post-step sample after impulse
          c.velAfter = v.x;
          c.dv = c.velAfter - c.velBefore;
          c.expectedDv = c.expectScale * 10 / 5;
          const tol = Math.max(0.25, Math.abs(c.expectedDv) * 0.35);
          c.ok = Math.abs(c.dv - c.expectedDv) <= tol;
          this.diag.log('B', `case ${c.name} velBeforeX=${c.velBefore.toFixed(3)} velAfterX=${c.velAfter.toFixed(3)} ` +
            `measuredDv=${c.dv.toFixed(3)} expectedDv=${c.expectedDv.toFixed(3)} tol=${tol.toFixed(3)} scale(aux)=${c.gotScale} ok=${c.ok}`);
        }
        if (s === 91) {
          c.disp = p.x - this.startPos.x;
          this.diag.log('B', `case ${c.name} displacement=${c.disp.toFixed(3)} velX=${v.x.toFixed(3)}`);
          this.braceIdx++;
          if (this.braceIdx < this.braceCases.length) { this.phaseStep = 0; this.setupBraceCase(); }
          else {
            const ok = this.braceCases.every((x: any) => x.ok);
            this.diag.setVerdict('B-brace-script-force', ok ? 'PASS' : 'FAIL',
              this.braceCases.map((x: any) =>
                `${x.name}:dv=${x.dv?.toFixed(3)}/exp${x.expectedDv?.toFixed(3)}`).join(',') +
              ' (verdict from measured dv, scale is auxiliary; 0.2/threshold candidate)');
            this.setPhase('C-dynamic-box');
          }
        }
        break;
      }
      case 'C-dynamic-box': {
        const b = this.boxes[this.cIdx];
        if (this.cMode === 'collision' && s === 300) {
          const disp = b.node.worldPosition.x - this.cBoxStart.x;
          const bv = this.velOf(b.rb);
          const round = { ...this.cRound };
          const roundComplete = round.firstEnterStep >= 0 &&
            round.firstExitStep > round.firstEnterStep &&
            round.secondEnterStep > round.firstExitStep;
          const rec = { id: b.id, mass: b.mass, disp, counts: { ...this.cCounts },
            round, roundComplete, boxVel: this.fmt(bv), sheepVel: this.fmt(v) };
          this.cResults.push(rec);
          this.diag.log('C', `PURE-COLLISION result ${b.id} mass=${b.mass} boxDisp=${disp.toFixed(3)} ` +
            `boxVel=${rec.boxVel} sheepVel=${rec.sheepVel} enter=${this.cCounts.enter} stay=${this.cCounts.stay} exit=${this.cCounts.exit} ` +
            `round firstEnter=${round.firstEnterStep} firstExit=${round.firstExitStep} secondEnter=${round.secondEnterStep} complete=${roundComplete}`);
          this.setupCScript();
        } else if (this.cMode === 'script' && s === 31) {
          const bv = this.velOf(b.rb).x;
          const dv = bv - this.cScriptVelBefore;
          const expected = 6 / b.mass;
          const tol = Math.max(0.2, expected * 0.35);
          const rec = this.cResults[this.cIdx];
          rec.scriptDv = dv; rec.scriptExpectedDv = expected;
          rec.scriptOk = Math.abs(dv - expected) <= tol;
          this.diag.log('C', `SCRIPT result ${b.id} boxVelBeforeX=${this.cScriptVelBefore.toFixed(3)} ` +
            `boxVelAfterX=${bv.toFixed(3)} measuredDv=${dv.toFixed(3)} expectedDv=${expected.toFixed(3)} ok=${rec.scriptOk}`);
        } else if (this.cMode === 'script' && s === 91) {
          const disp = b.node.worldPosition.x - this.cBoxStart.x;
          this.cResults[this.cIdx].scriptDisp = disp;
          this.diag.log('C', `SCRIPT displacement ${b.id} disp=${disp.toFixed(3)}`);
          this.cIdx++;
          if (this.cIdx < 2) this.setupCCollision();
          else {
            // Full ordered round required per box; first contact alone never PASSes.
            const ok = this.cResults.every((r: any) =>
              r.disp > 0.1 && r.roundComplete && r.scriptOk);
            this.diag.setVerdict('C-dynamic-box', ok ? 'PASS' : 'FAIL',
              this.cResults.map((r: any) =>
                `${r.id}(m${r.mass}):collDisp=${r.disp.toFixed(3)},round=${r.round.firstEnterStep}->${r.round.firstExitStep}->${r.round.secondEnterStep},complete=${r.roundComplete},enter=${r.counts.enter},stay=${r.counts.stay},exit=${r.counts.exit},scriptDv=${r.scriptDv?.toFixed(3)}/exp${r.scriptExpectedDv?.toFixed(3)}`).join(' '));
            this.setPhase('D-kinematic-platform');
          }
        }
        break;
      }
      case 'D-kinematic-platform': {
        const pp = this.platform.worldPosition;
        const delta = pp.x - this.dPrevPlatformX;
        if (s > 30) this.dMaxStepDelta = Math.max(this.dMaxStepDelta, Math.abs(delta));
        this.dPrevPlatformX = pp.x;
        // Relative geometry distinguishes carried-on-platform from pit fall:
        // platform half extents (1.5,0.2,1.0); sheep centre on top ~= relY 0.85.
        const relX = p.x - pp.x, relY = p.y - pp.y, relZ = p.z - pp.z;
        const onPlatform = Math.abs(relX) <= 1.85 && Math.abs(relZ) <= 1.35 &&
          relY > 0.5 && relY < 1.3;
        if (s > 30 && s <= 210) { this.dMoveSteps++; if (onPlatform) this.dOnPlatformSteps++; }
        if (p.y < 0) this.dFell = true; // below platform centre: into the pit
        if (s % 30 === 0)
          this.diag.log('D', `simStep=${this.simStep} platformPos=${this.fmt(pp)} platformStepDelta=${delta.toFixed(4)} ` +
            `measuredPlatformVel=${(delta / FIXED).toFixed(3)} sheepPos=${this.fmt(p)} sheepVel=${this.fmt(v)} ` +
            `rel=(${relX.toFixed(3)},${relY.toFixed(3)},${relZ.toFixed(3)}) onPlatform=${onPlatform} ` +
            `contactCounts=${JSON.stringify(this.dCounts)} fell=${this.dFell} events=${this.eventSeq}`);
        if (s === 270) {
          const platDisp = pp.x - this.dPlatformStartX;
          const carried = p.x - this.startPos.x;
          const platMoved = Math.abs(platDisp - 1.2 * 3) < 0.25;
          const contacted = this.dCounts.enter >= 1;
          const sustained = this.dMoveSteps > 0 &&
            this.dOnPlatformSteps >= this.dMoveSteps * 0.8;
          const endRelX = p.x - pp.x, endRelY = p.y - pp.y, endRelZ = p.z - pp.z;
          const endOnPlatform = Math.abs(endRelX) <= 1.85 && endRelY > 0.5 && endRelY < 1.3 && Math.abs(endRelZ) <= 1.35; // Z within platform carrying range (half-depth 1.0 + capsule radius margin, same as sustained check)
          const carriedOk = contacted && sustained && endOnPlatform && !this.dFell;
          // Platform moving alone is NOT carrying success; pit below removes
          // the old ground-landing false PASS. Carrying is measured, not assumed.
          this.diag.setVerdict('D-kinematic-platform', platMoved && carriedOk ? 'PASS' : 'FAIL',
            `platformMoved=${platMoved} platformDisp=${platDisp.toFixed(3)}(expect~3.6) maxStepDelta=${this.dMaxStepDelta.toFixed(4)} ` +
            `contacted=${contacted} firstEnter=${this.dFirstEnterStep} counts=${JSON.stringify(this.dCounts)} ` +
            `sustainedOnPlatform=${this.dOnPlatformSteps}/${this.dMoveSteps} endOnPlatform=${endOnPlatform} ` +
            `endRel=(${endRelX.toFixed(3)},${endRelY.toFixed(3)},${endRelZ.toFixed(3)}) fellIntoPit=${this.dFell} ` +
            `sheepCarriedDx=${carried.toFixed(3)} sheepY=${p.y.toFixed(3)} ` +
            '(no pre-solve intercept claimed; carrying decided by measured data)');
          this.setPhase('E-burst-sweep');
        }
        break;
      }
      case 'E-burst-sweep': {
        if (s % 5 === 0 || !this.burst.active)
          this.diag.log('E', `simStep=${this.simStep} sheepPos=${this.fmt(p)} vel=${this.fmt(v)} ` +
            `settled=${this.burst.settledOrder.join('>')} deferred=[${this.burst.deferred.join(',')}]`);
        if (!this.burst.active) {
          const ok = this.burst.source === 'sweepCapsule' &&
            this.burst.settledOrder.length === 5 && this.burst.deferredEver;
          this.diag.setVerdict('E-burst-sweep',
            this.burst.source !== 'sweepCapsule' ? 'UNVERIFIED' : (ok ? 'PASS' : 'FAIL'),
            `source=${this.burst.source} discovered=${this.burst.discoveredOrder.join('>')} ` +
            `settled=${this.burst.settledOrder.join('>')} maxDiscoveredInStep=${this.burst.maxDiscoveredInStep} ` +
            `deferredExercised=${this.burst.deferredEver} dedupSize=${this.burst.hit.size}`);
          this.setPhase('done');
        }
        break;
      }
    }
  }

  // Burst sweep, executed in PRE-STEP of each simulation step (task E):
  // 1) settle persistent deferred queue first (quota 3/step shared), even if
  //    the sheep has already passed those targets - they are never dropped;
  // 2) sweep this step's segment (origin=current pos, maxDistance =
  //    burstSpeed*FIXED = actual per-step travel) with real sweepCapsule;
  // 3) settle newly discovered in travel order up to quota, excess -> deferred.
  // Fallback if API absent: analytic probe, verdict forced UNVERIFIED.
  private burstPreStep() {
    if (!this.burst.active) return;
    const p = this.sheep.worldPosition;
    this.motor(this.burst.dirX * 16, this.burst.dirZ * 16);
    let quota = 3;
    const settle = (id: string, via: string) => {
      this.burst.hit.add(id);
      this.burst.settledOrder.push(id);
      quota--;
      this.diag.log('E', `settled ${id} via=${via} simStep=${this.simStep} order=${this.burst.settledOrder.join('>')}`);
    };
    while (quota > 0 && this.burst.deferred.length) {
      const id = this.burst.deferred.shift()!;
      this.diag.log('E', `deferred-exit ${id} simStep=${this.simStep} queueLeft=[${this.burst.deferred.join(',')}]`);
      if (!this.burst.hit.has(id)) settle(id, 'deferred-queue');
    }
    const ps: any = PhysicsSystem.instance;
    let found: { id: string; travel: number }[] = [];
    if (ps && typeof ps.sweepCapsule === 'function') {
      this.burst.source = 'sweepCapsule';
      const ray = new geometry.Ray(p.x, p.y, p.z, this.burst.dirX, 0, this.burst.dirZ);
      const hit = ps.sweepCapsule(ray, 0.35, 0.6, Quat.IDENTITY, 0xffffffff, 16 * FIXED, false);
      const results = hit ? [...(ps.sweepCastResults ?? [])] : []; // copy: invalid after next query
      found = results.map((r: any) => {
        const hp = r.hitPoint ?? p;
        const travel = (hp.x - p.x) * this.burst.dirX + (hp.z - p.z) * this.burst.dirZ;
        this.diag.log('E', `sweep raw ${r.collider?.node?.name} distance=${r.distance} computedTravel=${travel.toFixed(4)} simStep=${this.simStep}`);
        return { id: r.collider?.node?.name ?? '?', travel };
      }).filter(t => t.id.startsWith('sweepT'));
    } else {
      this.burst.source = 'analytic-fallback(NOT-physics)';
      for (const b of this.boxes.filter(b => b.id.startsWith('sweepT'))) {
        const bp = b.node.worldPosition;
        const along = (bp.x - p.x) * this.burst.dirX + (bp.z - p.z) * this.burst.dirZ;
        const side = Math.abs((bp.x - p.x) * this.burst.dirZ - (bp.z - p.z) * this.burst.dirX);
        if (along > 0 && along < 16 * FIXED + 0.4 && side < 0.75)
          found.push({ id: b.id, travel: along });
      }
    }
    found.sort((a, b) => a.travel - b.travel || a.id.localeCompare(b.id));
    const fresh = found.filter(t => !this.burst.hit.has(t.id) && !this.burst.deferred.includes(t.id));
    this.burst.maxDiscoveredInStep = Math.max(this.burst.maxDiscoveredInStep, fresh.length);
    if (fresh.length)
      this.diag.log('E', `discovered simStep=${this.simStep} [${fresh.map(t => `${t.id}@${t.travel.toFixed(3)}`).join(',')}] source=${this.burst.source}`);
    for (const t of fresh) {
      this.burst.discoveredOrder.push(t.id);
      if (quota > 0) settle(t.id, 'sweep');
      else {
        this.burst.deferred.push(t.id);
        this.burst.deferredEver = true;
        this.diag.log('E', `deferred-enter ${t.id} simStep=${this.simStep} queue=[${this.burst.deferred.join(',')}]`);
      }
    }
    if ((this.burst.settledOrder.length >= 5 && !this.burst.deferred.length) ||
        --this.burst.stepsLeft <= 0) {
      this.burst.active = false;
      this.diag.log('E', `burst end simStep=${this.simStep} settled=${this.burst.settledOrder.join('>')} ` +
        `deferredLeft=[${this.burst.deferred.join(',')}] stepsLeft=${this.burst.stepsLeft}`);
    }
  }
}
