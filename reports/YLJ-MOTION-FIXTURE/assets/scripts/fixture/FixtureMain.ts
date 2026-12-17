// YLJ-MOTION-FIXTURE controller (Creator adapter).
// Independent fixture: no formal game controller, no YLJ-001/YLJ-006
// references, no formal model/animation. Character is a capsule rigidbody
// placeholder identical in fixed conditions for A/B/C.
//
// Physics stepping is MANUAL: autoSimulation=false and this controller
// calls PhysicsSystem.step(fixedTimeStep) N times per render frame.
// That makes physicsStep / renderFrame / substep-count N exact and
// recordable (plan R1.1). Equivalence with auto simulation is UNVERIFIED
// until Creator E3. MotionA overwrites once per render frame BEFORE the
// substeps of that frame, exactly like greybox update() ordering intent.
//
// Controls (E3, after separate authorization): auto-runs queue A->B->C,
// T1-T10 with variants and repeats. Keys: 1/2/3 select arch only,
// 0 all archs, Space pause/resume, E export last run JSONL to console.
import { _decorator, Component, Node, Vec3, RigidBody, BoxCollider,
  CapsuleCollider, PhysicsSystem, ERigidBodyType, Camera, DirectionalLight,
  MeshRenderer, utils, Material, Color, input, Input, EventKeyboard,
  KeyCode, geometry, game, sys } from 'cc';
import { MotionA } from '../motion/MotionA';
import { MotionB } from '../motion/MotionB';
import { MotionC } from '../motion/MotionC';
import { FixtureInput } from '../input/FixtureInput';
import { ExternalForceSource } from '../forces/ExternalForceSource';
import { Recorder, v3s } from '../recorder/Recorder';
import { TESTS, TestDef } from './TestDefinitions';
import { TestBox } from '../box/TestBox';
import { KinematicPlatform } from '../platform/KinematicPlatform';
import { FixtureHUD } from '../ui/FixtureHUD';
import { runApiProbe } from './ApiProbe';
import { FIXED, B_PARAMS, C_PARAMS } from '../core/types';
import type { ArchId, InputSignal } from '../core/types';

const { ccclass } = _decorator;
const GROUND = 1, CHAR = 2, PROP = 4;

interface RunJob { arch: ArchId; test: TestDef; variant: string; repeat: number;
  mutate?: (t: TestDef) => TestDef }

@ccclass('FixtureMain')
export class FixtureMain extends Component {
  private char!: Node; private charRb!: RigidBody;
  private box!: TestBox; private platform!: KinematicPlatform;
  private wallNode!: Node; private stepNode!: Node; private hud!: FixtureHUD;
  private queue: RunJob[] = []; private job: RunJob | null = null;
  private motionA = new MotionA(); private motionB = new MotionB();
  private motionC = new MotionC();
  private fixtureInput: FixtureInput | null = null;
  private forceSource: ExternalForceSource | null = null;
  private recorder: Recorder | null = null;
  private step = 0; private renderFrame = 0; private accumulator = 0;
  private paused = false; private contacts = new Set<string>();
  private fpsEma = 60; private lastExport = '';
  private wallPlane: { nx: number; nz: number; d: number } | null = null;
  private maxPenetrationMm = 0; private tunnelEvents = 0;
  private prevPos: Vec3 | null = null;

  onLoad(): void {
    const ps: any = PhysicsSystem.instance;
    if (ps) {
      ps.autoSimulation = false; // manual stepping, see header
      ps.fixedTimeStep = FIXED.fixedTimeStep;
      ps.maxSubSteps = 8;
      try { ps.gravity = new Vec3(0, FIXED.gravityY, 0); } catch (e) { /* recorded by probe */ }
    }
    this.buildScene();
    for (const line of runApiProbe(this.charRb)) console.log(line);
    input.on(Input.EventType.KEY_DOWN, this.onKey, this);
    this.buildQueue(['A', 'B', 'C']);
    console.log(`[FIXTURE] queue=${this.queue.length} runs; auto-start. ` +
      'UNVERIFIED until Creator E3. Keys 1/2/3 arch, 0 all, Space pause, E export.');
  }

  private mat(r: number, g: number, b: number): Material {
    const m = new Material(); m.initialize({ effectName: 'builtin-standard' });
    m.setProperty('mainColor', new Color(r, g, b, 255)); return m;
  }
  private boxMesh(sx: number, sy: number, sz: number): any {
    const u: any = utils as any;
    const fn = u?.MeshUtils?.createMesh ?? u?.createMesh;
    if (typeof fn !== 'function') return null;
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
      uv.push(0, 0, 1, 0, 1, 1, 0, 1);
      const b = f * 4; idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    });
    return fn.call(u?.MeshUtils ?? u, { positions: pos, normals: nor, uvs: uv,
      indices: idx, minPos: { x: -x, y: -y, z: -z }, maxPos: { x, y, z } });
  }
  private staticBox(name: string, pos: Vec3, size: Vec3,
                    color: [number, number, number], group: number): Node {
    const n = new Node(name); n.setPosition(pos); this.node.addChild(n);
    const mr = n.addComponent(MeshRenderer);
    mr.mesh = this.boxMesh(size.x, size.y, size.z);
    mr.setMaterial(this.mat(...color), 0);
    const col = n.addComponent(BoxCollider); col.size = size.clone();
    const rb = n.addComponent(RigidBody);
    rb.type = ERigidBodyType.STATIC; rb.useGravity = false;
    try { col.setGroup(group); col.setMask(CHAR | PROP | GROUND); } catch (e) { /* probe */ }
    return n;
  }
  private buildScene(): void {
    const scene = this.node.parent;
    if (!scene?.getChildByName('Main Camera')) {
      const cam = new Node('Main Camera'); this.node.addChild(cam);
      cam.setPosition(0, 13, 11); cam.lookAt(new Vec3(0, 0.5, 0));
      cam.addComponent(Camera);
    }
    if (!scene?.getChildByName('Main Light')) {
      const light = new Node('Main Light'); this.node.addChild(light);
      light.setRotationFromEuler(-50, -30, 0);
      light.addComponent(DirectionalLight);
    }
    this.staticBox('Ground', new Vec3(0, -0.5, 0), new Vec3(60, 1, 30),
      [110, 160, 110], GROUND);
    this.wallNode = this.staticBox('Wall', new Vec3(0.5, 1.5, 0),
      new Vec3(1, 3, 12), [170, 170, 178], PROP);
    this.stepNode = this.staticBox('StepBlock', new Vec3(2, 0.25, 0),
      new Vec3(4, 0.5, 4), [140, 190, 120], GROUND);
    const boxNode = new Node('TestBox'); this.node.addChild(boxNode);
    const bmr = boxNode.addComponent(MeshRenderer);
    bmr.mesh = this.boxMesh(0.9, 0.9, 0.9);
    bmr.setMaterial(this.mat(200, 150, 80), 0);
    this.box = new TestBox(boxNode);
    const platNode = new Node('Platform'); this.node.addChild(platNode);
    const pmr = platNode.addComponent(MeshRenderer);
    pmr.mesh = this.boxMesh(3, 0.4, 3);
    pmr.setMaterial(this.mat(120, 140, 200), 0);
    this.platform = new KinematicPlatform(platNode);

    this.char = new Node('FixtureChar'); this.node.addChild(this.char);
    const visual = new Node('visual'); this.char.addChild(visual);
    const vmr = visual.addComponent(MeshRenderer);
    vmr.mesh = this.boxMesh(0.6, 1.1, 0.6);
    vmr.setMaterial(this.mat(250, 244, 230), 0);
    const nose = new Node('nose'); nose.setPosition(0.4, 0.25, 0);
    visual.addChild(nose);
    const nmr = nose.addComponent(MeshRenderer);
    nmr.mesh = this.boxMesh(0.25, 0.25, 0.25);
    nmr.setMaterial(this.mat(220, 80, 80), 0);
    const cap = this.char.addComponent(CapsuleCollider);
    cap.radius = FIXED.capsuleRadius;
    cap.cylinderHeight = FIXED.capsuleCylinderHeight;
    try { cap.setGroup(CHAR); cap.setMask(GROUND | PROP); } catch (e) { /* probe */ }
    this.charRb = this.char.addComponent(RigidBody);
    this.charRb.type = ERigidBodyType.DYNAMIC;
    this.charRb.mass = FIXED.mass;
    this.charRb.useGravity = true;
    this.charRb.angularDamping = 0.99;
    this.charRb.angularFactor = new Vec3(0, 0, 0);
    (this.charRb as any).allowSleep = false;
    cap.on('onCollisionEnter', (e: any) => this.contacts.add(e.otherCollider?.node?.name ?? '?'));
    cap.on('onCollisionExit', (e: any) => this.contacts.delete(e.otherCollider?.node?.name ?? '?'));
    this.hud = new FixtureHUD(this.node);
  }

  private buildQueue(archs: ArchId[]): void {
    this.queue = [];
    for (const arch of archs) for (const test of TESTS) {
      const variants: { label: string; mutate?: (t: TestDef) => TestDef }[] =
        [{ label: 'base' }];
      if (test.id === 'T3') {
        variants.push({ label: 'box-STATIC', mutate: t => ({ ...t,
          setup: { ...t.setup, box: { ...t.setup.box!, mode: 'STATIC' as const } } }) });
        variants.push({ label: 'box-mass2', mutate: t => ({ ...t,
          setup: { ...t.setup, box: { ...t.setup.box!, mass: 2 } } }) });
        variants.push({ label: 'box-mass10', mutate: t => ({ ...t,
          setup: { ...t.setup, box: { ...t.setup.box!, mass: 10 } } }) });
      }
      if (test.id === 'T5') variants.push({ label: 'burst12', mutate: t => ({ ...t,
        input: { ...t.input, triggers: t.input.triggers.map(tr =>
          tr.kind === 'burst' ? { ...tr, burstSpeed: 12 } : tr) } }) });
      if (test.id === 'T10') for (const fps of [30, 120])
        variants.push({ label: `fps${fps}`, mutate: t => ({ ...t,
          setup: { ...t.setup, targetFps: fps } }) });
      for (const v of variants) for (let r = 1; r <= test.repeats; r++)
        this.queue.push({ arch, test, variant: v.label, repeat: r, mutate: v.mutate });
    }
    this.job = null;
  }
  private onKey(e: EventKeyboard): void {
    if (e.keyCode === KeyCode.DIGIT_1) this.buildQueue(['A']);
    else if (e.keyCode === KeyCode.DIGIT_2) this.buildQueue(['B']);
    else if (e.keyCode === KeyCode.DIGIT_3) this.buildQueue(['C']);
    else if (e.keyCode === KeyCode.DIGIT_0) this.buildQueue(['A', 'B', 'C']);
    else if (e.keyCode === KeyCode.SPACE) this.paused = !this.paused;
    else if (e.keyCode === KeyCode.KEY_E) {
      console.log('[FIXTURE-EXPORT] last run JSONL follows');
      console.log(this.lastExport);
    }
  }

  private startJob(job: RunJob): void {
    const test = job.mutate ? job.mutate(job.test) : job.test;
    this.job = { ...job, test };
    this.step = 0; this.accumulator = 0; this.contacts.clear();
    this.maxPenetrationMm = 0; this.tunnelEvents = 0; this.prevPos = null;
    this.motionA.reset(); this.motionB.reset(); this.motionC.reset();
    this.fixtureInput = new FixtureInput(test.input);
    this.forceSource = new ExternalForceSource(test.forces);
    const s = test.setup;
    this.char.setPosition(s.charPos.x, s.charPos.y, s.charPos.z);
    this.char.setRotationFromEuler(0, 0, 0);
    this.charRb.setLinearVelocity(new Vec3(0, 0, 0));
    this.charRb.setAngularVelocity(new Vec3(0, 0, 0));
    this.wallNode.active = !!s.wall;
    this.wallPlane = s.wall
      ? { nx: 1, nz: 0, d: s.wall.pos.x - s.wall.size.x / 2 } : null;
    this.stepNode.active = !!s.stepBlock;
    if (s.box) { this.box.show(); this.box.configure(s.box.mode, s.box.mass,
      new Vec3(s.box.pos.x, s.box.pos.y, s.box.pos.z)); }
    else this.box.hide();
    if (s.platform) {
      this.platform.node.active = true;
      this.platform.configure(s.platform, new Vec3(0, 0.2, 0));
    } else this.platform.node.active = false;
    if (s.targetFps) { try { (game as any).frameRate = s.targetFps; } catch (e) { /* probe */ } }
    const runId = `YLJ-MOTION-${job.arch}-${test.id}-${job.variant}-r${job.repeat}-` +
      new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
    this.recorder = new Recorder(runId, {
      arch: job.arch, test: test.id, variant: job.variant, repeat: job.repeat,
      fixed: FIXED, bParams: B_PARAMS, cParams: C_PARAMS,
      setup: s, input: test.input, forces: test.forces,
      note: 'fixture conditions only, not formal game params; UNVERIFIED until E3',
    });
    console.log(`[FIXTURE] BEGIN ${runId}`);
  }
  private finishJob(): void {
    if (!this.job || !this.recorder) return;
    const summary = `maxPenetrationMm=${this.maxPenetrationMm.toFixed(1)} ` +
      `tunnelEvents=${this.tunnelEvents} finalPos=${v3s(this.char.worldPosition)}`;
    this.recorder.end(summary);
    this.lastExport = this.recorder.toJSONL();
    try { sys.localStorage.setItem(`fixture:${this.recorder.runId}`, this.lastExport); }
    catch (e) { console.log(`[FIXTURE] localStorage export failed: ${e}`); }
    console.log(`[FIXTURE] END ${this.recorder.runId} ${summary} rows=${this.recorder.rows.length}`);
    this.job = null; this.recorder = null;
    try { (game as any).frameRate = 60; } catch (e) { /* probe */ }
  }

  private grounded(): boolean {
    const ps: any = PhysicsSystem.instance;
    const p = this.char.worldPosition;
    if (ps && typeof ps.raycastClosest === 'function') {
      const ray = new geometry.Ray(p.x, p.y, p.z, 0, -1, 0);
      const hit = ps.raycastClosest(ray, GROUND | PROP, 0.83, false);
      if (!hit) return false;
      const n = ps.raycastClosestResult?.hitNormal;
      return !n || n.y > 0.6;
    }
    return false;
  }
  private vel(): Vec3 { const v = new Vec3(); this.charRb.getLinearVelocity(v); return v; }

  update(dt: number): void {
    if (this.paused) return;
    this.renderFrame++;
    if (dt > 0) this.fpsEma = this.fpsEma * 0.95 + (1 / dt) * 0.05;
    if (!this.job) {
      const next = this.queue.shift();
      if (!next) { this.hud.show('YLJ-MOTION-FIXTURE queue done. Press E export, 1/2/3/0 rerun.'); return; }
      this.startJob(next);
    }
    const job = this.job!;
    const arch = job.arch;
    // MotionA: overwrite once per render frame, before this frame's steps.
    if (arch === 'A' && this.fixtureInput) {
      const input = this.fixtureInput.sample(this.step);
      const v = this.motionA.onRenderFrame(input, this.vel(), this.grounded());
      this.charRb.setLinearVelocity(new Vec3(v.x, v.y, v.z));
      this.recorder?.event(`A-OVERWRITE renderFrame=${this.renderFrame} ` +
        `nextPhysicsStep=${this.step} vel=${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)}`);
    }
    this.accumulator += Math.min(dt, 0.25);
    const stepsThisFrame: number[] = [];
    while (this.accumulator >= FIXED.fixedTimeStep
           && this.step < job.test.durationSteps) {
      this.accumulator -= FIXED.fixedTimeStep;
      stepsThisFrame.push(this.step);
      this.physicsStepOnce();
      this.step++;
    }
    this.recorder?.frame({ renderFrame: this.renderFrame,
      steps: stepsThisFrame, actualFps: Math.round(this.fpsEma * 10) / 10 });
    const v = this.vel();
    this.hud.show(`arch=${arch} test=${job.test.id} ${job.variant} r${job.repeat} ` +
      `step=${this.step}/${job.test.durationSteps} frame=${this.renderFrame} ` +
      `fps=${this.fpsEma.toFixed(0)} vel=${v.x.toFixed(2)},${v.y.toFixed(2)},${v.z.toFixed(2)} ` +
      `box=${this.box.node.active ? `${this.box.mode}/m${this.box.mass}` : 'none'} queue=${this.queue.length}`);
    if (this.step >= job.test.durationSteps) this.finishJob();
  }

  private physicsStepOnce(): void {
    const job = this.job!;
    const arch = job.arch;
    const input: InputSignal = this.fixtureInput!.sample(this.step);
    const grounded = this.grounded();
    const continuous = this.forceSource!.activeAt(this.step);
    // Burst single trigger + impulse events: handled by sole owner.
    if (input.burst) {
      const before = this.vel();
      if (arch === 'A') { const v = this.motionA.onBurst(input, before);
        this.charRb.setLinearVelocity(new Vec3(v.x, v.y, v.z)); }
      else if (arch === 'B') { const v = this.motionB.onBurst(input, before);
        this.charRb.setLinearVelocity(new Vec3(v.x, v.y, v.z)); }
      else { const accepted = this.motionC.onBurst(input, grounded, this.step);
        this.recorder?.event(`C-BURST step=${this.step} accepted=${accepted} grounded=${grounded}`); }
      this.recorder?.event(`BURST step=${this.step} renderFrame=${this.renderFrame} ` +
        `arch=${arch} speed档位=${input.burstSpeed} velBefore=${v3s(before)} velAfter=${v3s(this.vel())}`);
    }
    for (const ev of this.forceSource!.dueAt(this.step)) {
      if (ev.kind !== 'impulse') continue;
      const before = this.vel();
      if (arch === 'A') { const v = this.motionA.onImpulse(ev, before);
        this.charRb.setLinearVelocity(new Vec3(v.x, v.y, v.z)); }
      else if (arch === 'B') { const v = this.motionB.onImpulse(ev, before);
        this.charRb.setLinearVelocity(new Vec3(v.x, v.y, v.z)); }
      else this.motionC.onImpulse(ev, this.step);
      this.forceSource!.record({ event: ev, firedAtStep: this.step,
        firedAtRenderFrame: this.renderFrame, handledBy: arch,
        velBefore: v3s(before), velAfter: v3s(this.vel()) });
      this.recorder?.event(`IMPULSE id=${ev.id} step=${this.step} renderFrame=${this.renderFrame} ` +
        `arch=${arch} dv=${ev.dv} dir=${ev.dir.x},${ev.dir.z} velBefore=${v3s(before)} velAfter=${v3s(this.vel())}`);
    }
    // Per-step architecture drive.
    if (arch === 'A') {
      for (const ev of continuous) {
        const v = this.motionA.onContinuous(ev, this.vel(), FIXED.fixedTimeStep);
        this.charRb.setLinearVelocity(new Vec3(v.x, v.y, v.z));
      }
    } else if (arch === 'B') {
      const f = this.motionB.stepForce(input, this.vel(), grounded, continuous);
      this.charRb.applyForce(new Vec3(f.x, 0, f.z));
      const vy = this.motionB.jumpVy(this.vel(), grounded, input);
      if (input.jump && grounded) {
        const v = this.vel(); this.charRb.setLinearVelocity(new Vec3(v.x, vy, v.z));
      }
    } else {
      const cmd = this.motionC.step(input, grounded, continuous,
        FIXED.fixedTimeStep, this.step);
      const vy = this.motionC.jumpVy(this.vel(), grounded, input);
      this.charRb.setLinearVelocity(new Vec3(cmd.x, vy, cmd.z));
    }
    if (job.test.setup.platform)
      this.platform.driveAt(this.step * FIXED.fixedTimeStep);
    const ps: any = PhysicsSystem.instance;
    ps?.step(FIXED.fixedTimeStep);
    this.recordRow(input, grounded);
  }

  private recordRow(input: InputSignal, grounded: boolean): void {
    const pos = this.char.worldPosition;
    if (this.wallPlane) {
      const dist = this.wallPlane.d - pos.x;
      const pen = Math.max(0, FIXED.capsuleRadius - dist) * 1000;
      if (pen > this.maxPenetrationMm) this.maxPenetrationMm = pen;
      if (this.prevPos && (this.prevPos.x - this.wallPlane.d) * (pos.x - this.wallPlane.d) < 0)
        this.tunnelEvents++;
    }
    this.prevPos = pos.clone();
    const boxVel = new Vec3(); this.box.rb.getLinearVelocity(boxVel);
    const platVel = new Vec3(); this.platform.rb.getLinearVelocity(platVel);
    const state = this.job!.arch === 'A' ? this.motionA.state
      : this.job!.arch === 'B' ? this.motionB.state : this.motionC.state;
    this.recorder?.row({
      physicsStep: this.step, renderFrame: this.renderFrame,
      wallMs: Date.now(),
      pos: v3s(pos), vel: v3s(this.vel()),
      input: `${input.move.x},${input.move.z},brace=${input.brace ? 1 : 0}`,
      state, grounded, contacts: [...this.contacts].join('|'),
      boxPos: this.box.node.active ? v3s(this.box.node.worldPosition) : '',
      boxVel: this.box.node.active ? v3s(boxVel) : '',
      boxType: this.box.node.active ? this.box.mode : 'NONE',
      boxMass: this.box.node.active ? this.box.mass : 0,
      platformPos: this.platform.node.active ? v3s(this.platform.node.worldPosition) : '',
      platformVel: this.platform.node.active ? v3s(platVel) : '',
    });
  }
}
