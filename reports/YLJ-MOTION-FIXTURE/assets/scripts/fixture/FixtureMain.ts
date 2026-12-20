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
// E3 START GATE (R1-01): scene load = standby, NOTHING auto-runs.
// Keys: 1/2/3 select arch, 0 all, Enter START queue, Space pause/resume,
// X abort (saves data, marks ABORTED, never fake END), E export last run,
// B export whole batch, M metrics summary. HUD shows arch + standby state.
import { _decorator, Component, Node, Vec3, RigidBody, BoxCollider,
  CapsuleCollider, PhysicsMaterial, PhysicsSystem, ERigidBodyType, Camera, DirectionalLight,
  MeshRenderer, utils, Material, Color, input, Input, EventKeyboard,
  KeyCode, geometry, game, sys } from 'cc';
import { MotionA } from '../motion/MotionA';
import { MotionB } from '../motion/MotionB';
import { MotionC } from '../motion/MotionC';
import { FixtureInput } from '../input/FixtureInput';
import { ExternalForceSource } from '../forces/ExternalForceSource';
import { Recorder, LightSampler, v3s } from '../recorder/Recorder';
import { TESTS, TestDef, variantDefs } from './TestDefinitions';
import { wallPlaneFromYaw, penetrationDepth, segmentCrossesWall } from '../core/Geometry';
import { RunStore, summarizeRun } from '../core/Metrics';
import { TestBox } from '../box/TestBox';
import { KinematicPlatform } from '../platform/KinematicPlatform';
import type { PlatformDriveMode } from '../platform/KinematicPlatform';
import { FixtureHUD } from '../ui/FixtureHUD';
import { runApiProbe } from './ApiProbe';
import { runStorageE3Probe, storageE3EndSummary } from './StorageE3Probe';
import { FIXED, B_PARAMS, C_PARAMS } from '../core/types';
import { theoreticalDeltaV, unseparatedResidual, L1_CELLS, SupportTracker,
  contactGapOf, RESET_SEPARATION_TARGET, RESET_MIN_SEPARATION,
  RESET_ISOLATION_STEPS, separationDistance, pseudoVelocity,
  PSEUDO_VEL_TOLERANCE, GUARD_WINDOW_LINE, GUARD_MAG_MARGIN, M7_LEAVE_EDGE_MAX_STEPS, evaluateSupportGuard, planFrameSteps,
  validateFrameStep11, decideJumpDelivery, judgeInterRunBoundary, runSentinelLifecycle, runBootstrapDrain, judgeBootstrap,
  guardEventHash, GUARD_CHAIN_GENESIS, M7001_START_GAP, m7001StartY } from '../l1/L1Core';
import type { SupportEvidence, AttributedEvent, EventPhase } from '../l1/L1Core';
import type { V3 } from '../l1/L1Core';
import type { ArchId, InputSignal } from '../core/types';

const { ccclass } = _decorator;
const GROUND = 1, CHAR = 2, PROP = 4;
const SENTINEL_PROBE = 8, SENTINEL_TARGET = 16; // report56 A namespace

interface RunJob { arch: ArchId; test: TestDef; variant: string; repeat: number;
  mutate?: (t: TestDef) => TestDef;
  l1?: { cellId: string; sync: boolean; recorderMode: 'full' | 'light' | 'off';
    short?: boolean; timeline?: boolean; gateAirBurst?: boolean;
    frameStep11?: boolean; // M7-FIX-002 true 1:1 frame/step mode
    releaseStep?: number; // M1 pre-registered input-release step
    m8?: { fps: number; layer: 'step' | 'wall' };
    diag?: 'baseline' | 'no-wake' | 'no-vel-zero' | 'no-pos-set';
    // L1-R3 M7 single-variable probe variant (fixture only).
    probe?: 'base' | 'free' | PlatformDriveMode } }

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
  private jobRenderFrame = 0; // per-job frame count (M8 wall input timer)
  private phase: 'standby' | 'running' | 'paused' | 'done' = 'standby';
  private selectedArchs: ArchId[] = ['A', 'B', 'C'];
  // R5 StorageAdapter extension (report25 6.6): get/keys via underlying
  // length/key(i); availability UNVERIFIED until Creator probe (key Y).
  private store = new RunStore({ set: (k, v) => sys.localStorage.setItem(k, v),
    remove: (k) => sys.localStorage.removeItem(k),
    get: (k) => sys.localStorage.getItem(k),
    keys: () => { const ls: any = sys.localStorage; const out: string[] = [];
      for (let i = 0; i < ls.length; i++) { const k = ls.key(i);
        if (typeof k === 'string') out.push(k); } return out; } });
  // R5 event attribution (report25 6.3): dispatch-time context snapshot;
  // eventSeq is session-monotonic, never reset per run.
  private eventCtx: { runId: string; phase: EventPhase; physicsStep: number } =
    { runId: 'none', phase: 'inter-run', physicsStep: 0 };
  private runEvents: AttributedEvent[] = [];
  private interRunEvents: AttributedEvent[] = [];
  private bootstrapEvents: AttributedEvent[] = [];
  private bootstrapProof: Record<string, unknown> | null = null;
  private runSeq = 0; private sessionRunCount = 0;
  private resetIsolation: Record<string, unknown> = { enabled: false };
  private transitionCursor = 0;
  private contacts = new Set<string>();
  private fpsEma = 60; private lastExport = '';
  private wallPlane: { nx: number; nz: number; d: number } | null = null;
  private maxPenetrationMm = 0; private tunnelEvents = 0;
  private prevPos: Vec3 | null = null;
  private overwriteSeq = 0; private eventSeq = 0;
  private lightSampler = new LightSampler();
  private offStepCount = 0; private burstRejected = 0;
  private resetTrace: Record<string, unknown> = {};
  private lastRunInfo: Record<string, unknown> | null = null;
  private firstNaN: Record<string, unknown> | null = null;
  private prevFinite: Record<string, unknown> | null = null;
  private wakeUpCalls = 0;
  private lastFinalPos: V3 | null = null;
  private aJumpRenderAppliedStep=-1; private aJumpDeliveredStep=-1;
  private pendingS3: { s3: V3; target: V3; readback: V3 | null } | null = null;
  // R4 support-relative velocity state (fixture layer owns it).
  private supportTracker = new SupportTracker();
  private supportVel = { x: 0, z: 0 }; private supportVelStep = -1;
  private supportGuardEventCount = 0; private supportGuardEventsEmitted = 0;
  private guardChainPrev = GUARD_CHAIN_GENESIS; private guardSeq = 0;
  private sentinelProbe: Node | null = null;
  private sentinelTarget: Node | null = null;
  private lastGuardSample: Record<string, unknown> | null = null;
  private supportInfo: { contactGap: number | null; evidence: SupportEvidence } =
    { contactGap: null, evidence: { rayHitId: null, collisionEnter: 0,
      collisionExit: 0,
      geometry: { contactGap: null, horizontalInRange: false, relVy: null } } };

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
    this.queue = []; this.job = null; this.phase = 'standby';
    this.hud.show(this.standbyText());
    console.log('[FIXTURE] STANDBY: no tests auto-run. Press Enter to start ' +
      'explicitly (E3 authorization required). Keys 1/2/3/0 select arch, ' +
      'Space pause/resume, X abort, E last export, B batch export, M metrics.');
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
    // B7 proven order: RigidBody BEFORE Collider (collider-first static
    // bodies failed to block in probe E3). Wall group=GROUND: char mask
    // readback anomaly (write5/read1) excluded PROP wall, ground blocked.
    const rb = n.addComponent(RigidBody);
    rb.type = ERigidBodyType.STATIC; rb.useGravity = false;
    const col = n.addComponent(BoxCollider); col.size = size.clone();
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
      new Vec3(1, 3, 12), [170, 170, 178], GROUND);
    this.stepNode = this.staticBox('StepBlock', new Vec3(2, 0.25, 0),
      new Vec3(4, 0.5, 4), [140, 190, 120], GROUND);
    const boxNode = new Node('TestBox'); this.node.addChild(boxNode);
    const bmr = boxNode.addComponent(MeshRenderer);
    bmr.mesh = this.boxMesh(0.9, 0.9, 0.9);
    bmr.setMaterial(this.mat(200, 150, 80), 0);
    this.box = new TestBox(boxNode);
    const platNode = new Node('Platform'); this.node.addChild(platNode);
    platNode.setPosition(0, 0.2, 0); // R5: origin at build, no y:0->0.2 teleport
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
    // L1-R2 single-variable fix: RigidBody BEFORE CapsuleCollider (B7
    // order, same as ground/wall/box/platform). Collider-first char was
    // the only body built that way; probe readback mask write5/read1
    // excluded PROP(4) so platform/box never collided while GROUND(1)
    // wall/ground blocked. Group/mask values unchanged.
    this.charRb = this.char.addComponent(RigidBody);
    this.charRb.type = ERigidBodyType.DYNAMIC;
    this.charRb.mass = FIXED.mass;
    this.charRb.useGravity = true;
    this.charRb.angularDamping = 0.99;
    this.charRb.angularFactor = new Vec3(0, 0, 0);
    (this.charRb as any).allowSleep = false;
    const cap = this.char.addComponent(CapsuleCollider);
    // P9 candidate A (user approved 2026-12-19, report44): character
    // CapsuleCollider ONLY. Ground/wall/platform materials untouched;
    // rolling/spinning friction not set (class defaults remain).
    const charMaterial = new PhysicsMaterial();
    charMaterial.friction = 0.5;
    charMaterial.restitution = 0.1;
    cap.sharedMaterial = charMaterial;
    cap.radius = FIXED.capsuleRadius;
    cap.cylinderHeight = FIXED.capsuleCylinderHeight;
    try { cap.setGroup(CHAR); cap.setMask(GROUND | PROP); } catch (e) { /* probe */ }
    const onCol = (kind: 'enter' | 'exit') => (e: any) => {
      // Copy fields synchronously: event object is a shared singleton
      // rewritten per dispatch (bullet-cache, report25 6.3).
      const oc: any = e.otherCollider;
      const id = oc?.uuid ?? oc?.node?.uuid ?? oc?.node?.name ?? '?';
      const src = oc?.uuid ? 'collider.uuid' : oc?.node?.uuid ? 'node.uuid' : 'node.name-FALLBACK-UNVERIFIED';
      const otherName = String(oc?.node?.name ?? '?');
      if (kind === 'enter') this.contacts.add(String(id)); else this.contacts.delete(String(id));
      const ctx = { ...this.eventCtx }; // dispatch-time snapshot only
      const orphan = kind === 'exit' && ctx.phase === 'formal'
        && !this.runEvents.some(x => x.kind === 'enter'
          && x.phase === 'formal' && x.otherName === otherName);
      const ev: AttributedEvent = { eventSeq: ++this.eventSeq, kind,
        physicsStep: ctx.physicsStep, renderFrame: this.renderFrame,
        otherId: String(id), otherIdSource: src, otherName,
        runId: ctx.runId, phase: ctx.phase, runSeq: ++this.runSeq, orphan };
      if (ctx.phase === 'inter-run') this.interRunEvents.push(ev);
      else if (ctx.phase === 'bootstrap') this.bootstrapEvents.push(ev);
      else { this.runEvents.push(ev); this.recorder?.collision(ev); }
    };
    cap.on('onCollisionEnter', onCol('enter'));
    cap.on('onCollisionExit', onCol('exit'));
    // Report56 A sentinel pair far from playfield (y=50): probe dynamic
    // gravity-off, target static, exclusive groups so char/platform
    // never interact. Events only via PhysicsSystem dispatch.
    this.sentinelTarget = new Node('InterRunSentinelTarget');
    this.sentinelTarget.setPosition(0, 50, 0); this.node.addChild(this.sentinelTarget);
    { const rb = this.sentinelTarget.addComponent(RigidBody);
      rb.type = ERigidBodyType.STATIC; rb.useGravity = false;
      const col = this.sentinelTarget.addComponent(BoxCollider);
      col.size = new Vec3(1, 1, 1);
      try { col.setGroup(SENTINEL_TARGET); col.setMask(SENTINEL_PROBE); } catch (e) { /* probe */ } }
    this.sentinelProbe = new Node('InterRunSentinel');
    this.sentinelProbe.setPosition(5, 50, 0); this.node.addChild(this.sentinelProbe);
    { const rb = this.sentinelProbe.addComponent(RigidBody);
      rb.type = ERigidBodyType.DYNAMIC; rb.mass = 1; rb.useGravity = false;
      rb.angularFactor = new Vec3(0, 0, 0); (rb as any).allowSleep = false;
      const col = this.sentinelProbe.addComponent(BoxCollider);
      col.size = new Vec3(1, 1, 1);
      try { col.setGroup(SENTINEL_PROBE); col.setMask(SENTINEL_TARGET); } catch (e) { /* probe */ }
      const onSent = (kind: 'enter' | 'exit') => (e: any) => {
        const oc: any = e.otherCollider;
        const id = oc?.uuid ?? oc?.node?.uuid ?? oc?.node?.name ?? '?';
        const src = oc?.uuid ? 'collider.uuid' : oc?.node?.uuid ? 'node.uuid' : 'node.name-FALLBACK-UNVERIFIED';
        const ctx = { ...this.eventCtx };
        const ev: AttributedEvent = { eventSeq: ++this.eventSeq, kind,
          physicsStep: ctx.physicsStep, renderFrame: this.renderFrame,
          otherId: String(id), otherIdSource: src,
          otherName: String(oc?.node?.name ?? '?'),
          runId: ctx.runId, phase: ctx.phase, runSeq: ++this.runSeq,
          sentinel: true };
        if (ctx.phase === 'inter-run') this.interRunEvents.push(ev);
      else if (ctx.phase === 'bootstrap') this.bootstrapEvents.push(ev);
        else { this.runEvents.push(ev); this.recorder?.collision(ev); }
      };
      col.on('onCollisionEnter', onSent('enter'));
      col.on('onCollisionExit', onSent('exit')); }
    this.hud = new FixtureHUD(this.node);
  }

  // L1-R2 runtime readback (public API only, no private handles):
  // group/mask/enabled/isTrigger/rb type/mass/world pos per body.
  private bodyEvidence(node: Node, colType: any): Record<string, unknown> {
    const col: any = node.getComponent(colType);
    const rb: any = node.getComponent(RigidBody);
    const v = new Vec3(); try { rb?.getLinearVelocity(v); } catch (e) { /* readback */ }
    return { name: node.name, active: node.active,
      worldPos: { x: node.worldPosition.x, y: node.worldPosition.y, z: node.worldPosition.z },
      group: typeof col?.getGroup === 'function' ? col.getGroup() : null,
      mask: typeof col?.getMask === 'function' ? col.getMask() : null,
      colliderEnabled: col?.enabled ?? null, isTrigger: col?.isTrigger ?? null,
      rbEnabled: rb?.enabled ?? null, rbType: rb?.type ?? null, rbMass: rb?.mass ?? null,
      materialFriction: col?.sharedMaterial?.friction ?? col?.material?.friction ?? null,
      materialRestitution: col?.sharedMaterial?.restitution ?? col?.material?.restitution ?? null,
      vel: { x: v.x, y: v.y, z: v.z } };
  }
  private standbyText(): string {
    return `YLJ-MOTION-FIXTURE STANDBY arch=${this.selectedArchs.join('/')} ` +
      '待运行: press Enter to START (E3授权后), 1/2/3/0 select arch';
  }
  private buildQueue(archs: ArchId[]): void {
    this.queue = [];
    for (const arch of archs) for (const test of TESTS)
      for (const v of variantDefs(test)) for (let r = 1; r <= test.repeats; r++)
        this.queue.push({ arch, test, variant: v.label, repeat: r, mutate: v.mutate });
    this.job = null;
  }
  private startL1Queue(): void {
    if (this.phase === 'running' || this.phase === 'paused') return;
    const t1 = TESTS[0];
    const short: TestDef = { ...t1, id: 'L1M1', durationSteps: 180,
      setup: { charPos: { x: -6, y: 0.7, z: 0 } },
      input: { segments: [{ fromStep: 0, toStep: 180, move: { x: 1, z: 0 }, brace: false }], triggers: [] },
      forces: [] };
    const still: TestDef = { ...short, id: 'L1STILL',
      input: { segments: [], triggers: [] } };
    const wall: TestDef = { ...short, id: 'L1WALL', durationSteps: 240,
      setup: { charPos: { x: -3, y: 0.7, z: 0 },
        wall: { pos: { x: 0.5, z: 0 }, size: { x: 1, z: 12 }, yawDeg: 0 } } };
    this.queue = [];
    const push = (arch: ArchId, test: TestDef, cellId: string, sync: boolean,
      mode: 'full' | 'light' | 'off', repeat: number) =>
      this.queue.push({ arch, test, variant: cellId, repeat,
        l1: { cellId, sync, recorderMode: mode } });
    for (const arch of ['A', 'B'] as ArchId[]) for (let r = 1; r <= 3; r++) {
      push(arch, still, 'L1-P1-001', true, 'full', r);
      push(arch, short, 'L1-P7-001', true, 'full', r);
      push(arch, wall, 'L1-P5-001', true, 'full', r);
      // 174 controlled: sync single variable + negative control
      push(arch, short, 'L1-P8-001-syncON', true, 'full', r);
      push(arch, short, 'L1-P8-001-syncOFF', false, 'full', r);
    }
    for (const mode of ['full', 'light', 'off'] as const) for (let r = 1; r <= 3; r++)
      push('B', short, `L1-P6-001-${mode}`, true, mode, r);
    this.phase = 'running';
    console.log(`[L1] START queue=${this.queue.length} cells=${L1_CELLS.length} E3 UNVERIFIED until run`);
  }
  private startShortQueue(): void {
    if (this.phase === 'running' || this.phase === 'paused') return;
    const t1 = TESTS[0];
    const short: TestDef = { ...t1, id: 'L1M1', durationSteps: 180,
      setup: { charPos: { x: -6, y: 0.7, z: 0 } },
      input: { segments: [{ fromStep: 0, toStep: 180, move: { x: 1, z: 0 }, brace: false }], triggers: [] },
      forces: [] };
    const still: TestDef = { ...short, id: 'L1STILL', input: { segments: [], triggers: [] } };
    const wall: TestDef = { ...short, id: 'L1WALL', durationSteps: 240,
      setup: { charPos: { x: -3, y: 0.7, z: 0 },
        wall: { pos: { x: 0.5, z: 0 }, size: { x: 1, z: 12 }, yawDeg: 0 } } };
    this.queue = [];
    const push = (arch: ArchId, test: TestDef, cellId: string, sync: boolean, repeat: number) =>
      this.queue.push({ arch, test, variant: cellId, repeat,
        l1: { cellId, sync, recorderMode: 'full', short: true } });
    for (const arch of ['A', 'B'] as ArchId[]) {
      push(arch, still, 'L1-P1-001', true, 1);
      push(arch, short, 'L1-P7-001', true, 1);
      push(arch, wall, 'L1-P5-001', true, 1);
      for (let r = 1; r <= 3; r++) {
        push(arch, short, 'L1-P8-001-syncON', true, r);
        push(arch, short, 'L1-P8-001-syncOFF', false, r);
      }
    }
    this.phase = 'running';
    console.log(`[L1-SHORT] START queue=${this.queue.length} stop-on-fail, E3 UNVERIFIED until run`);
  }

  // Gate-closure queues (2026-12-19). N = P2/P3/P4/P9 + P6 retest +
  // B-OFF causal diag. M = M1-M8 A/B expected-behaviour cells.
  // Inputs pre-registered here before E3; thresholds in L1Core judgeCell.
  private l1Base(id: string, dur: number, x: number): TestDef {
    return { ...TESTS[0], id, durationSteps: dur,
      setup: { charPos: { x, y: 0.7, z: 0 } },
      input: { segments: [{ fromStep: 0, toStep: dur, move: { x: 1, z: 0 }, brace: false }], triggers: [] },
      forces: [] };
  }
  private startGateQueue(kind: 'N' | 'M'): void {
    if (this.phase === 'running' || this.phase === 'paused') return;
    this.queue = [];
    const push = (arch: ArchId, test: TestDef, cellId: string, repeat: number,
      extra: Partial<NonNullable<RunJob['l1']>> = {}) =>
      this.queue.push({ arch, test, variant: cellId, repeat,
        l1: { cellId, sync: true, recorderMode: 'full', ...extra } });
    const move180 = this.l1Base('L1M1', 180, -6);
    if (kind === 'N') {
      for (const arch of ['A', 'B'] as ArchId[]) for (let r = 1; r <= 3; r++)
        push(arch, move180, 'L1-P2-001', r, { timeline: true });
      for (let r = 1; r <= 3; r++) push('A', move180, 'L1-P3-001', r);
      for (let r = 1; r <= 3; r++) push('B', move180, 'L1-P4-001', r);
      for (let r = 1; r <= 3; r++) push('B', move180, 'L1-P9-001', r);
      for (const mode of ['full', 'light', 'off'] as const) for (let r = 1; r <= 3; r++)
        push('B', move180, `L1-P6-001-${mode}`, r, { recorderMode: mode });
      // B-OFF causal diag: each diag run preceded by a B move setup run
      // so prevFinalPos is far from start; single variable per diag.
      for (const diag of ['baseline', 'no-wake', 'no-vel-zero', 'no-pos-set'] as const)
        for (let r = 1; r <= 3; r++) {
          push('B', move180, 'L1-P8-001-setup', r);
          push('B', move180, `L1-P8-001-diag-${diag}`, r, { sync: false, diag });
        }
    } else {
      const seg = (a: number, b: number, x: number, z: number, brace = false) =>
        ({ fromStep: a, toStep: b, move: { x, z }, brace });
      const m1: TestDef = { ...this.l1Base('L1M1CELL', 240, -6),
        input: { segments: [seg(0, 120, 1, 0)], triggers: [] } };
      const m2: TestDef = { ...this.l1Base('L1M2CELL', 240, -6),
        input: { segments: [seg(0, 240, 1, 0)], triggers: [{ step: 30, kind: 'jump' }] } };
      const m3: TestDef = { ...this.l1Base('L1M3CELL', 240, -4),
        setup: { charPos: { x: -4, y: 0.7, z: 0 },
          box: { mode: 'DYNAMIC', mass: 5, pos: { x: -2, y: 0.45, z: 0 } } } };
      const m4: TestDef = { ...this.l1Base('L1M4CELL', 240, -6),
        input: { segments: [], triggers: [] },
        forces: [{ id: 'm4-imp', kind: 'impulse', dir: { x: 1, z: 0 }, dv: 4, vy: 0, atStep: 30, durationSteps: 1 }] };
      const m5: TestDef = { ...this.l1Base('L1M5CELL', 240, -6),
        input: { segments: [seg(0, 240, 1, 0)],
          triggers: [{ step: 30, kind: 'burst', burstDir: { x: 1, z: 0 }, burstSpeed: 8 }] } };
      const m5air: TestDef = { ...this.l1Base('L1M5AIR', 240, -6),
        input: { segments: [seg(0, 240, 1, 0)],
          triggers: [{ step: 10, kind: 'jump' },
            { step: 30, kind: 'burst', burstDir: { x: 1, z: 0 }, burstSpeed: 8 }] } };
      const m6: TestDef = { ...this.l1Base('L1M6CELL', 120, 0),
        input: { segments: [seg(0, 120, 0, 0, true)], triggers: [] },
        forces: [{ id: 'm6-push', kind: 'continuous', dir: { x: 1, z: 0 }, dv: 2, vy: 0, atStep: 0, durationSteps: 120 }] };
      const m7: TestDef = { ...this.l1Base('L1M7CELL', 360, 0),
        setup: { charPos: { x: 0, y: 1.05, z: 0 }, // capsule half 0.65, platform top 0.4: contact, no 0.15 gap
          platform: { axis: 'x', distance: 4, vmax: 1.2, accel: 1.2, dwellSec: 1 } },
        input: { segments: [], triggers: [] } };
      for (const arch of ['A', 'B'] as ArchId[]) for (let r = 1; r <= 3; r++) {
        push(arch, m1, 'L1-M1-001', r, { releaseStep: 120 }); push(arch, m2, 'L1-M2-001', r);
        push(arch, m3, 'L1-M3-001', r); push(arch, m4, 'L1-M4-001', r);
        push(arch, m5, 'L1-M5-001', r);
        push(arch, m5air, 'L1-M5-002', r, { gateAirBurst: true });
        push(arch, m6, 'L1-M6-001', r); push(arch, m7, 'L1-M7-001', r);
        for (const fps of [30, 60, 120]) for (const layer of ['step', 'wall'] as const)
          push(arch, { ...move180, durationSteps: layer === 'wall' ? 240 : 180,
            setup: { ...move180.setup, targetFps: fps } },
            `L1-M8-001-fps${fps}-${layer}`, r, { m8: { fps, layer } });
      }
    }
    this.phase = 'running';
    console.log(`[L1-GATE-${kind}] START queue=${this.queue.length} E3 UNVERIFIED until run, export B when done`);
  }
  // Gate round 2 retest (K): only affected cells. M7 A/Bx3, M3 A/Bx3
  // (box component order changed), M8 A/B x fps30/60/120 x step/wall
  // layers x3, B-OFF diag baseline/no-vel-zero x3 (+setup), P5 wall
  // A/Bx3 callback dual evidence. P2-B closed by FrameMap recompute.
  private startRetestQueue(): void {
    if (this.phase === 'running' || this.phase === 'paused') return;
    this.queue = [];
    const push = (arch: ArchId, test: TestDef, cellId: string, repeat: number,
      extra: Partial<NonNullable<RunJob['l1']>> = {}) =>
      this.queue.push({ arch, test, variant: cellId, repeat,
        l1: { cellId, sync: true, recorderMode: 'full', ...extra } });
    const move180 = this.l1Base('L1M1', 180, -6);
    const m3: TestDef = { ...this.l1Base('L1M3CELL', 240, -4),
      setup: { charPos: { x: -4, y: 0.7, z: 0 },
        box: { mode: 'DYNAMIC', mass: 5, pos: { x: -2, y: 0.45, z: 0 } } } };
    const m7: TestDef = { ...this.l1Base('L1M7CELL', 360, 0),
      setup: { charPos: { x: 0, y: 1.05, z: 0 },
        platform: { axis: 'x', distance: 4, vmax: 1.2, accel: 1.2, dwellSec: 1 } },
      input: { segments: [], triggers: [] } };
    const wall: TestDef = { ...move180, id: 'L1WALL', durationSteps: 240,
      setup: { charPos: { x: -3, y: 0.7, z: 0 },
        wall: { pos: { x: 0.5, z: 0 }, size: { x: 1, z: 12 }, yawDeg: 0 } } };
    for (const arch of ['A', 'B'] as ArchId[]) for (let r = 1; r <= 3; r++) {
      push(arch, m7, 'L1-M7-001', r);
      push(arch, m3, 'L1-M3-001', r);
      push(arch, wall, 'L1-P5-001', r);
      for (const fps of [30, 60, 120]) for (const layer of ['step', 'wall'] as const)
        push(arch, { ...move180, durationSteps: layer === 'wall' ? 240 : 180,
          setup: { ...move180.setup, targetFps: fps } },
          `L1-M8-001-fps${fps}-${layer}`, r, { m8: { fps, layer } });
    }
    for (const diag of ['baseline', 'no-vel-zero'] as const)
      for (let r = 1; r <= 3; r++) {
        push('B', move180, 'L1-P8-001-setup', r);
        push('B', move180, `L1-P8-001-diag-${diag}`, r, { sync: false, diag });
      }
    this.phase = 'running';
    console.log(`[L1-RETEST-K] START queue=${this.queue.length} E3 UNVERIFIED until run, export B when done`);
  }
  // L1-R2 directed retest (R): 54 runs only. M7 6, M3 6, M8 wall 18,
  // B-OFF diag 4 groups x3 + setup = 24. No step/P5/Recorder rerun.
  private startR2Queue(): void {
    if (this.phase === 'running' || this.phase === 'paused') return;
    this.queue = [];
    const push = (arch: ArchId, test: TestDef, cellId: string, repeat: number,
      extra: Partial<NonNullable<RunJob['l1']>> = {}) =>
      this.queue.push({ arch, test, variant: cellId, repeat,
        l1: { cellId, sync: true, recorderMode: 'full', ...extra } });
    const move180 = this.l1Base('L1M1', 180, -6);
    const m3: TestDef = { ...this.l1Base('L1M3CELL', 240, -4),
      setup: { charPos: { x: -4, y: 0.7, z: 0 },
        box: { mode: 'DYNAMIC', mass: 5, pos: { x: -2, y: 0.45, z: 0 } } } };
    const m7: TestDef = { ...this.l1Base('L1M7CELL', 360, 0),
      setup: { charPos: { x: 0, y: 1.05, z: 0 },
        platform: { axis: 'x', distance: 4, vmax: 1.2, accel: 1.2, dwellSec: 1 } },
      input: { segments: [], triggers: [] } };
    for (const arch of ['A', 'B'] as ArchId[]) for (let r = 1; r <= 3; r++) {
      push(arch, m7, 'L1-M7-001', r);
      push(arch, m3, 'L1-M3-001', r);
      for (const fps of [30, 60, 120])
        push(arch, { ...move180, durationSteps: 240,
          setup: { ...move180.setup, targetFps: fps } },
          `L1-M8-001-fps${fps}-wall`, r, { m8: { fps, layer: 'wall' } });
    }
    for (const diag of ['baseline', 'no-wake', 'no-vel-zero', 'no-pos-set'] as const)
      for (let r = 1; r <= 3; r++) {
        push('B', move180, 'L1-P8-001-setup', r);
        push('B', move180, `L1-P8-001-diag-${diag}`, r, { sync: false, diag });
      }
    this.phase = 'running';
    console.log(`[L1-R2] START queue=${this.queue.length} E3 UNVERIFIED until run, export B when done`);
  }
  // L1-R3 probe queue (T): M7 single-variable variants A/Bx3 = 36
  // (base/free/velonly/posonly/syncfirst/vel2x) + B-OFF diag 24 = 60.
  // free = arch drive disabled in harness (pure contact carry probe);
  // MotionA/B code and frozen params untouched. M3/M8 not rerun.
  private startR3Queue(): void {
    if (this.phase === 'running' || this.phase === 'paused') return;
    this.queue = [];
    const push = (arch: ArchId, test: TestDef, cellId: string, repeat: number,
      extra: Partial<NonNullable<RunJob['l1']>> = {}) =>
      this.queue.push({ arch, test, variant: cellId, repeat,
        l1: { cellId, sync: true, recorderMode: 'full', ...extra } });
    const move180 = this.l1Base('L1M1', 180, -6);
    const m7: TestDef = { ...this.l1Base('L1M7CELL', 360, 0),
      setup: { charPos: { x: 0, y: 1.05, z: 0 },
        platform: { axis: 'x', distance: 4, vmax: 1.2, accel: 1.2, dwellSec: 1 } },
      input: { segments: [], triggers: [] } };
    for (const probe of ['base', 'free', 'velonly', 'posonly', 'syncfirst', 'vel2x'] as const)
      for (const arch of ['A', 'B'] as ArchId[]) for (let r = 1; r <= 3; r++)
        push(arch, m7, `L1-M7-001-probe-${probe}`, r, { probe });
    for (const diag of ['baseline', 'no-wake', 'no-vel-zero', 'no-pos-set'] as const)
      for (let r = 1; r <= 3; r++) {
        push('B', move180, 'L1-P8-001-setup', r);
        push('B', move180, `L1-P8-001-diag-${diag}`, r, { sync: false, diag });
      }
    this.phase = 'running';
    console.log(`[L1-R3] START queue=${this.queue.length} E3 UNVERIFIED until run, export B when done`);
  }

  // L1-R4-R3 E3 directed queue (U): 30 runs. M7 formal carry 6,
  // still-ground regression 12, jump-leave 6, support-distance
  // three-stage 6. Pre-registered: contactGap tol -0.03..+0.02, N=2 M=2
  // (L1Core constants), M7 drift threshold 1.0 unchanged.
  private startR4E3Queue(): void {
    if (this.phase === 'running' || this.phase === 'paused') return;
    this.queue = [];
    const push = (arch: ArchId, test: TestDef, cellId: string, repeat: number) =>
      this.queue.push({ arch, test, variant: cellId, repeat,
        l1: { cellId, sync: true, recorderMode: 'full' } });
    const plat = { axis: 'x' as const, distance: 4, vmax: 1.2, accel: 1.2, dwellSec: 1 };
    const m7: TestDef = { ...this.l1Base('L1M7CELL', 360, 0),
      setup: { charPos: { x: 0, y: 1.05, z: 0 }, platform: plat },
      input: { segments: [], triggers: [] } };
    const still: TestDef = { ...this.l1Base('L1STILL', 180, -6),
      input: { segments: [], triggers: [] } };
    const move: TestDef = this.l1Base('L1MOVE', 180, -6);
    const jump: TestDef = { ...m7, id: 'L1M7JUMP',
      input: { segments: [], triggers: [{ step: 180, kind: 'jump' }] } };
    // Three-stage: start gap approx +0.15 (y=0.4 top+0.65 half+0.15),
    // land and carry, jump at step 240 while platform still moving.
    const stages: TestDef = { ...this.l1Base('L1M7STAGE', 420, 0),
      setup: { charPos: { x: 0, y: 1.20, z: 0 }, platform: plat },
      input: { segments: [], triggers: [{ step: 240, kind: 'jump' }] } };
    for (const arch of ['A', 'B'] as ArchId[]) for (let r = 1; r <= 3; r++) {
      push(arch, m7, 'L1-M7-001', r);
      push(arch, still, 'L1-P1-001', r);
      push(arch, move, 'L1-P7-001', r);
      push(arch, jump, 'L1-M7-002', r);
      push(arch, stages, 'L1-M7-003', r);
    }
    this.phase = 'running';
    console.log(`[L1-R4-E3] START queue=${this.queue.length} E3 UNVERIFIED until run, export B when done`);
  }
  // R5 validation-matrix queue (V): report25 sec.7 continuous-session
  // part = 36 runs. Cold-start A/B x3 each need separate scene loads
  // (first M7 run of a session is cold; repeat by reloading preview).
  // E3 NOT authorized by implementation alone; do not run until review.
  private startMatrixQueue(): void {
    if (this.phase === 'running' || this.phase === 'paused') return;
    this.queue = [];
    const push = (arch: ArchId, test: TestDef, cellId: string, repeat: number,
      extra: Partial<NonNullable<RunJob['l1']>> = {}) =>
      this.queue.push({ arch, test, variant: cellId, repeat,
        l1: { cellId, sync: true, recorderMode: 'full', ...extra } });
    const plat = { axis: 'x' as const, distance: 4, vmax: 1.2, accel: 1.2, dwellSec: 1 };
    const m7: TestDef = { ...this.l1Base('L1M7CELL', 360, 0),
      setup: { charPos: { x: 0, y: 1.05, z: 0 }, platform: plat },
      input: { segments: [], triggers: [] } };
    const still: TestDef = { ...this.l1Base('L1STILL', 180, -6),
      input: { segments: [], triggers: [] } };
    const move: TestDef = this.l1Base('L1MOVE', 180, -6);
    const jump: TestDef = { ...m7, id: 'L1M7JUMP',
      input: { segments: [], triggers: [{ step: 180, kind: 'jump' }] } };
    const stages: TestDef = { ...this.l1Base('L1M7STAGE', 420, 0),
      setup: { charPos: { x: 0, y: 1.20, z: 0 }, platform: plat },
      input: { segments: [], triggers: [{ step: 240, kind: 'jump' }] } };
    for (const arch of ['A', 'B'] as ArchId[]) for (let r = 1; r <= 3; r++) {
      push(arch, stages, 'L1-M7-003', r); // ends in contact -> next is matrix #3
      push(arch, m7, 'L1-M7-001', r);
      push(arch, jump, 'L1-M7-002', r);
      push(arch, still, 'L1-P1-001', r);
      push(arch, move, 'L1-P7-001', r);
      push(arch, m7, 'L1-M7-001-timeline', r, { timeline: true });
    }
    this.phase = 'running';
    console.log(`[L1-MATRIX-V] START queue=${this.queue.length} E3 UNVERIFIED until run, export B when done`);
  }
  // Item1 directed retest (J): 12 runs total per 2026-12-19 ruling.
  // 1:1 A x2 (true frame/step mapping, anomaly alignment, guard event
  // chain), timeline multi-substep A/B x2 each (valid multi-substep
  // frames >=10 per run), M7-001 A/B x3 normal regression (core).
  // Two-repeat groups are evidence checks only, not statistical
  // stability or threshold calibration. Export B when done.
  private startM7FixQueue(): void {
    if (this.phase === 'running' || this.phase === 'paused') return;
    const plat = { axis: 'x' as const, distance: 4, vmax: 1.2, accel: 1.2, dwellSec: 1 };
    const m7: TestDef = { ...this.l1Base('L1M7CELL', 360, 0),
      setup: { charPos: { x: 0, y: 1.05, z: 0 }, platform: plat },
      input: { segments: [], triggers: [] } };
    const groups: { arch: ArchId; cellId: string; repeats: number;
      extra: Partial<NonNullable<RunJob['l1']>> }[] = [
      { arch: 'A', cellId: 'L1-M7-001-frame11', repeats: 2, extra: { frameStep11: true } },
      { arch: 'A', cellId: 'L1-M7-001-timeline', repeats: 2, extra: { timeline: true } },
      { arch: 'B', cellId: 'L1-M7-001-timeline', repeats: 2, extra: { timeline: true } },
      { arch: 'A', cellId: 'L1-M7-001', repeats: 3, extra: {} },
      { arch: 'B', cellId: 'L1-M7-001', repeats: 3, extra: {} },
    ];
    const queue: RunJob[] = [];
    for (const g of groups)
      for (let r = 1; r <= g.repeats; r++)
        queue.push({ arch: g.arch, test: m7, variant: g.cellId, repeat: r,
          l1: { cellId: g.cellId, sync: true, recorderMode: 'full', ...g.extra } });
    if (queue.length !== 12) {
      console.log(`[L1-ITEM1-J] BLOCKED queue total=${queue.length} != 12; not queued`);
      this.hud.show(`ITEM1 queue total ${queue.length} != 12: stopped. Do not run.`);
      return;
    }
    this.queue = queue;
    this.phase = 'running';
    console.log(`[L1-ITEM1-J] START queue=${this.queue.length} E3 UNVERIFIED until run, export B when done`);
  }
  // P9 candidate A E3 queue (P): P9 Bx3 (180 steps/run readback) +
  // P5 Ax3 wall regression + M7-001 Ax3 carry regression = 9 runs.
  // Groups judged separately, never mixed. Export B when done.
  private startP9Queue(): void {
    if (this.phase === 'running' || this.phase === 'paused') return;
    const move180 = this.l1Base('L1M1', 180, -6);
    const wall: TestDef = { ...move180, id: 'L1WALL', durationSteps: 240,
      setup: { charPos: { x: -3, y: 0.7, z: 0 },
        wall: { pos: { x: 0.5, z: 0 }, size: { x: 1, z: 12 }, yawDeg: 0 } } };
    const plat = { axis: 'x' as const, distance: 4, vmax: 1.2, accel: 1.2, dwellSec: 1 };
    const m7: TestDef = { ...this.l1Base('L1M7CELL', 360, 0),
      setup: { charPos: { x: 0, y: 1.05, z: 0 }, platform: plat },
      input: { segments: [], triggers: [] } };
    this.queue = [];
    const push = (arch: ArchId, test: TestDef, cellId: string, repeat: number) =>
      this.queue.push({ arch, test, variant: cellId, repeat,
        l1: { cellId, sync: true, recorderMode: 'full' } });
    for (let r = 1; r <= 3; r++) push('B', move180, 'L1-P9-001', r);
    for (let r = 1; r <= 3; r++) push('A', wall, 'L1-P5-001', r);
    for (let r = 1; r <= 3; r++) push('A', m7, 'L1-M7-001', r);
    if (this.queue.length !== 9) {
      console.log(`[L1-P9] BLOCKED queue total=${this.queue.length} != 9; not queued`);
      this.queue = []; return;
    }
    this.phase = 'running';
    console.log(`[L1-P9] START queue=${this.queue.length} E3 UNVERIFIED until run, export B when done`);
  }

  // Report40/47 resample queue (Q): 24 runs, user-authorized
  // 2026-12-20. M1 A/B + M7-002/003 (arch A, single-arch per group,
  // no mixing; ambiguity flagged in report48 for review), each
  // 1:1 frame11 x3 then timeline x3. Invalid runs are NOT rerun.
  private startResampleQueue(): void {
    if (this.phase === 'running' || this.phase === 'paused') return;
    const seg = (a: number, b: number) =>
      ({ fromStep: a, toStep: b, move: { x: 1, z: 0 }, brace: false });
    const m1: TestDef = { ...this.l1Base('L1M1CELL', 240, -6),
      input: { segments: [seg(0, 120)], triggers: [] } };
    const plat = { axis: 'x' as const, distance: 4, vmax: 1.2, accel: 1.2, dwellSec: 1 };
    const m7base: TestDef = { ...this.l1Base('L1M7CELL', 360, 0),
      setup: { charPos: { x: 0, y: 1.05, z: 0 }, platform: plat },
      input: { segments: [], triggers: [] } };
    const jump: TestDef = { ...m7base, id: 'L1M7JUMP',
      input: { segments: [], triggers: [{ step: 180, kind: 'jump' }] } };
    const stages: TestDef = { ...this.l1Base('L1M7STAGE', 420, 0),
      setup: { charPos: { x: 0, y: 1.20, z: 0 }, platform: plat },
      input: { segments: [], triggers: [{ step: 240, kind: 'jump' }] } };
    const groups: { arch: ArchId; test: TestDef; cellId: string;
      extra: Partial<NonNullable<RunJob['l1']>> }[] = [];
    for (const arch of ['A', 'B'] as ArchId[]) {
      groups.push({ arch, test: m1, cellId: 'L1-M1-001-frame11',
        extra: { frameStep11: true, releaseStep: 120 } });
      groups.push({ arch, test: m1, cellId: 'L1-M1-001-timeline',
        extra: { timeline: true, releaseStep: 120 } });
    }
    for (const [test, base] of [[jump, 'L1-M7-002'], [stages, 'L1-M7-003']] as const) {
      groups.push({ arch: 'A', test, cellId: `${base}-frame11`,
        extra: { frameStep11: true } });
      groups.push({ arch: 'A', test, cellId: `${base}-timeline`,
        extra: { timeline: true } });
    }
    const queue: RunJob[] = [];
    for (const g of groups)
      for (let r = 1; r <= 3; r++)
        queue.push({ arch: g.arch, test: g.test, variant: g.cellId, repeat: r,
          l1: { cellId: g.cellId, sync: true, recorderMode: 'full', ...g.extra } });
    if (queue.length !== 24) {
      console.log(`[L1-RESAMPLE-Q] BLOCKED queue=${queue.length} != 24; not queued`);
      this.hud.show(`RESAMPLE queue ${queue.length} != 24: stopped. Do not run.`);
      return;
    }
    this.queue = queue; this.phase = 'running';
    console.log(`[L1-RESAMPLE-Q] START queue=${queue.length} E3 UNVERIFIED until run, export B when done, do not rerun invalid runs`);
  }
  private startM7003RetestQueue(): void {
    if (this.phase === 'running' || this.phase === 'paused') return;
    const plat = { axis: 'x' as const, distance: 4, vmax: 1.2, accel: 1.2, dwellSec: 1 };
    const stages: TestDef = { ...this.l1Base('L1M7STAGE', 420, 0),
      setup: { charPos: { x: 0, y: 1.20, z: 0 }, platform: plat },
      input: { segments: [], triggers: [{ step: 240, kind: 'jump' }] } };
    this.queue = [{ arch:'A', test:stages, variant:'L1-M7-003-timeline-retest', repeat:2,
      l1:{cellId:'L1-M7-003-timeline',sync:true,recorderMode:'full',timeline:true} }];
    this.phase='running';
    console.log('[L1-M7003-RETEST-G] START queue=1 E3 UNVERIFIED until run, export B when done, do not rerun');
  }
  // Report56 directed E3 queue (H): M7-001 gap-start A x3 + M7-002
  // A x3 = 6. NOT authorized by E2 alone; run only after review+user.
  // Report65 directed E3 queue (O): M7-003 frozen-value 3 rounds,
  // Timeline natural multi-substep (physics-step jump delivery may
  // trigger naturally; never forced). E3 only after review+user.
  private startM7003FrozenQueue(): void {
    if (this.phase === 'running' || this.phase === 'paused') return;
    const plat = { axis: 'x' as const, distance: 4, vmax: 1.2, accel: 1.2, dwellSec: 1 };
    const stages: TestDef = { ...this.l1Base('L1M7STAGE', 420, 0),
      setup: { charPos: { x: 0, y: 1.20, z: 0 }, platform: plat },
      input: { segments: [], triggers: [{ step: 240, kind: 'jump' }] } };
    this.queue = [];
    for (let r = 1; r <= 3; r++)
      this.queue.push({ arch: 'A', test: stages, variant: 'L1-M7-003-frozen', repeat: r,
        l1: { cellId: 'L1-M7-003-timeline', sync: true, recorderMode: 'full', timeline: true } });
    if (this.queue.length !== 3) { this.queue = []; return; }
    this.phase = 'running';
    console.log('[L1-M7003-FROZEN-O] START queue=3 E3 only after authorization, export B when done, do not rerun');
  }
  private startM7GapQueue(): void {
    if (this.phase === 'running' || this.phase === 'paused') return;
    const plat = { axis: 'x' as const, distance: 4, vmax: 1.2, accel: 1.2, dwellSec: 1 };
    const m7gap: TestDef = { ...this.l1Base('L1M7CELL', 360, 0),
      setup: { charPos: { x: 0, y: m7001StartY(), z: 0 }, platform: plat },
      input: { segments: [], triggers: [] } };
    const jump: TestDef = { ...this.l1Base('L1M7JUMP', 360, 0),
      setup: { charPos: { x: 0, y: 1.05, z: 0 }, platform: plat },
      input: { segments: [], triggers: [{ step: 180, kind: 'jump' }] } };
    this.queue = [];
    for (let r = 1; r <= 3; r++)
      this.queue.push({ arch: 'A', test: m7gap, variant: 'L1-M7-001-gap', repeat: r,
        l1: { cellId: 'L1-M7-001', sync: true, recorderMode: 'full' } });
    for (let r = 1; r <= 3; r++)
      this.queue.push({ arch: 'A', test: jump, variant: 'L1-M7-002', repeat: r,
        l1: { cellId: 'L1-M7-002', sync: true, recorderMode: 'full' } });
    if (this.queue.length !== 6) { this.queue = []; return; }
    this.phase = 'running';
    console.log('[L1-M7GAP-H] START queue=6 E3 only after authorization, export B when done, do not rerun');
  }
  private startQueue(): void {
    if (this.phase === 'running' || this.phase === 'paused') return;
    this.buildQueue(this.selectedArchs);
    this.phase = 'running';
    console.log(`[FIXTURE] START explicit queue=${this.queue.length} runs arch=${this.selectedArchs.join('/')}`);
  }
  private abortQueue(): void {
    if (this.job && this.recorder) {
      this.drainTransitions();
      const summary = `abortedAtStep=${this.step} maxPenetrationMm=${this.maxPenetrationMm.toFixed(1)} tunnelEvents=${this.tunnelEvents}`;
      this.recorder.abort(summary);
      this.eventCtx = { ...this.eventCtx, phase: 'inter-run' };
      this.saveRun();
      console.log(`[FIXTURE] ABORTED ${this.recorder.runId} ${summary}`);
    }
    this.queue = []; this.job = null; this.recorder = null; this.phase = 'standby';
    try { (game as any).frameRate = 60; } catch (e) { /* probe */ }
    this.hud.show(this.standbyText());
  }
  private saveRun(): void {
    if (!this.recorder) return;
    let jsonl = this.recorder.toJSONL();
    if (this.job?.l1?.recorderMode === 'light' && this.lightSampler.rows.length)
      jsonl += '\n' + this.lightSampler.toJSONL();
    this.lastExport = jsonl;
    const r = this.store.save(this.recorder.runId, jsonl);
    if (!r.persisted) console.log(`[FIXTURE] STORAGE-WARNING ${r.error}`);
    const m = summarizeRun(this.recorder.rows, this.recorder.frameMaps, this.recorder.status);
    console.log(`[FIXTURE] METRICS ${this.recorder.runId} ${JSON.stringify(m)}`);
  }
  private drainTransitions(): void {
    if (!this.recorder) return;
    const all = this.motionC.transitions;
    for (; this.transitionCursor < all.length; this.transitionCursor++) {
      const tr = all[this.transitionCursor];
      this.recorder.transition({ physicsStep: tr.step, renderFrame: tr.renderFrame,
        from: tr.from, to: tr.to, reason: tr.reason });
    }
  }
  private onKey(e: EventKeyboard): void {
    if (e.keyCode === KeyCode.DIGIT_1) this.selectedArchs = ['A'];
    else if (e.keyCode === KeyCode.DIGIT_2) this.selectedArchs = ['B'];
    else if (e.keyCode === KeyCode.DIGIT_3) this.selectedArchs = ['C'];
    else if (e.keyCode === KeyCode.DIGIT_0) this.selectedArchs = ['A', 'B', 'C'];
    else if (e.keyCode === KeyCode.ENTER) this.startQueue();
    else if (e.keyCode === KeyCode.KEY_L) this.startL1Queue();
    else if (e.keyCode === KeyCode.KEY_S) this.startShortQueue();
    else if (e.keyCode === KeyCode.KEY_N) this.startGateQueue('N');
    else if (e.keyCode === KeyCode.KEY_M) this.startGateQueue('M');
    else if (e.keyCode === KeyCode.KEY_K) this.startRetestQueue();
    else if (e.keyCode === KeyCode.KEY_R) this.startR2Queue();
    else if (e.keyCode === KeyCode.KEY_T) this.startR3Queue();
    else if (e.keyCode === KeyCode.KEY_U) this.startR4E3Queue();
    else if (e.keyCode === KeyCode.KEY_V) this.startMatrixQueue();
    else if (e.keyCode === KeyCode.KEY_J) this.startM7FixQueue();
    else if (e.keyCode === KeyCode.KEY_P) this.startP9Queue();
    else if (e.keyCode === KeyCode.KEY_Q) this.startResampleQueue();
    else if (e.keyCode === KeyCode.KEY_G) this.startM7003RetestQueue();
    else if (e.keyCode === KeyCode.KEY_H) this.startM7GapQueue();
    else if (e.keyCode === KeyCode.KEY_O) this.startM7003FrozenQueue();
    else if (e.keyCode === KeyCode.KEY_W) {
      // R2.3 storage E3 probe (E3-01..07): dedicated namespace only,
      // history read-only hash snapshot. Export B afterwards.
      const sid = `${Date.now()}`;
      console.log(`[E3STORE-BEGIN] session=${sid} creator=3.8.6-expected`);
      try {
        const r = runStorageE3Probe(sys.localStorage as any, sid);
        for (const row of r.rows)
          console.log(`[E3STORE] ${JSON.stringify(row)}`);
        console.log('[E3STORE-MANUAL-BACKUP-BEGIN]');
        console.log(r.manualBackupText);
        console.log('[E3STORE-MANUAL-BACKUP-END]');
        console.log(`[E3STORE-END] ${storageE3EndSummary(r.rows)} ` +
          'save MANUAL backup text to a file and return file+full log; press B to export');
      } catch (err) { console.log(`[E3STORE-ERROR] ${String(err)}`); }
    }
    else if (e.keyCode === KeyCode.KEY_Y) {
      // History backup export only; never deletes (report25 6.6).
      const b = this.store.backupHistory();
      console.log(`[FIXTURE-HISTORY-BACKUP] ok=${b.ok} backupId=${b.backupId ?? ''} ` +
        `sha256=${b.sha256 ?? ''} entries=${b.entries.length} ` +
        'MANUAL flow: save text to a file yourself, read that file back, verifyManualBackupArtifact(backupId, artifactId, readBackText); cleanup forbidden until then and requires fresh manual read-back; confirmBackupSaved/exported:true never authorise; ' +
        `reason=${b.reason ?? ''} manifest=${JSON.stringify(b.entries.map(
          e => ({ key: e.key, bytes: e.bytes })))}`);
      if (b.ok) console.log(b.backupText);
    }
    else if (e.keyCode === KeyCode.SPACE) {
      if (this.phase === 'running') { this.phase = 'paused'; console.log('[FIXTURE] PAUSED'); }
      else if (this.phase === 'paused') { this.phase = 'running'; console.log('[FIXTURE] RESUMED'); }
    }
    else if (e.keyCode === KeyCode.KEY_X) this.abortQueue();
    else if (e.keyCode === KeyCode.KEY_E) {
      console.log('[FIXTURE-EXPORT] last run JSONL follows'); console.log(this.lastExport);
    }
    else if (e.keyCode === KeyCode.KEY_B) {
      console.log(`[FIXTURE-EXPORT-BATCH] runs=${this.store.runs.size} persistErrors=${this.store.persistErrors.length}`);
      console.log(this.store.exportBatch());
      console.log(`[FIXTURE-EXPORT-PENDING] batch=${this.store.pendingExportBatchId} ` +
        'MANUAL flow: save text to a file, read it back, verifyManualExportArtifact(batchId, artifactId, readBackText) then confirmExportSaved; memory SHA256 alone never authorises eviction');
    }
    else if (e.keyCode === KeyCode.KEY_M) {
      console.log(`[FIXTURE] runs saved=${this.store.runs.size} persistErrors=${JSON.stringify(this.store.persistErrors)}`);
    }
    if (this.phase === 'standby' || this.phase === 'done') this.hud.show(this.standbyText());
  }

  private wp3(n: Node): V3 { return { x: n.worldPosition.x,
    y: n.worldPosition.y, z: n.worldPosition.z }; }
  private rbVel3(rb: RigidBody): V3 { const v = new Vec3();
    try { rb.getLinearVelocity(v); } catch (e) { /* readback */ }
    return { x: v.x, y: v.y, z: v.z }; }
  private callSyncScene(): string { const ps: any = PhysicsSystem.instance;
    if (typeof ps?.syncSceneToPhysics !== 'function') return 'api-missing-UNVERIFIED';
    try { ps.syncSceneToPhysics(); return 'called'; }
    catch (e) { return `error:${String(e)}`; } }
  // Item1 sync readback: after syncSceneToPhysics, read back node
  // positions + rigidbody velocities and compare with expected targets.
  // Recorded per stage; a failed readback stays explicit (ok=false).
  private syncReadback(expectedChar: V3, expectedPlatform: V3 | null):
      Record<string, unknown> {
    const charPos = this.wp3(this.char);
    const platformPos = this.wp3(this.platform.node);
    const err = (a: V3, b: V3) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
    const maxErr = Math.max(err(charPos, expectedChar),
      expectedPlatform ? err(platformPos, expectedPlatform) : 0);
    const charVel = this.rbVel3(this.charRb);
    const platformVel = this.rbVel3(this.platform.rb);
    const finite = [charPos, platformPos, charVel, platformVel]
      .every(v => [v.x, v.y, v.z].every(Number.isFinite));
    return { expectedChar, expectedPlatform, charPos, platformPos,
      charVel, platformVel, maxErr, ok: finite && maxErr <= 0.001 };
  }
  private callEmitSync(): { emit: string; syncAfter: string } {
    const ps: any = PhysicsSystem.instance;
    const one = (fn: any) => typeof fn !== 'function' ? 'api-missing-UNVERIFIED'
      : (() => { try { fn.call(ps); return 'called'; }
          catch (e) { return `error:${String(e)}`; } })();
    return { emit: one(ps?.emitEvents), syncAfter: one(ps?.syncAfterEvents) };
  }
  // Inter-run convergence (report59): full sentinel lifecycle inside
  // inter-run via runSentinelLifecycle (shared with E2): separated
  // initial -> overlap real enter -> separate real exit -> final drain
  // step+emit and emit must add 0. Events only from real PhysicsSystem
  // dispatch; no手工 construction. Unclosed => UNVERIFIED.
  private physicsDriver(slice: (before: number) => AttributedEvent[],
      bucketLen: () => number) {
    return {
      stepAndEmit: () => {
        const before = bucketLen();
        const ps: any = PhysicsSystem.instance;
        let step = 'api-missing-UNVERIFIED';
        if (typeof ps?.step === 'function') {
          try { ps.step(FIXED.fixedTimeStep); step = 'called'; }
          catch (e) { step = `error:${String(e)}`; }
        }
        const r = this.callEmitSync();
        return { events: slice(before), emit: r.emit, step,
          sync: r.syncAfter };
      },
      emitOnly: () => {
        const before = bucketLen();
        const r = this.callEmitSync();
        return { events: slice(before), emit: r.emit, step: 'no-step',
          sync: r.syncAfter };
      },
    };
  }
  // Report61 bootstrap/preflight: once per session, before the first
  // formal inter-run. Real step+emit in phase='bootstrap' under its
  // own id drains initial-contact enters (built overlapping at origin,
  // autoSimulation=false so nothing dispatched during standby).
  // Recorded verbatim; failure keeps boundary UNVERIFIED.
  private runBootstrap(): Record<string, unknown> {
    if (this.bootstrapProof)
      return { ...this.bootstrapProof, thisRun: 'already-bootstrapped' };
    const bootstrapId = 'bootstrap-session';
    const watermark = this.eventSeq;
    this.eventCtx = { runId: bootstrapId, phase: 'bootstrap',
      physicsStep: -2000 };
    const driver = this.physicsDriver(
      b => this.bootstrapEvents.slice(b), () => this.bootstrapEvents.length);
    const result = runBootstrapDrain(driver);
    const judged = judgeBootstrap({ bootstrapId, result,
      prevEventSeqWatermark: watermark });
    const events = this.bootstrapEvents.splice(0);
    this.bootstrapProof = { bootstrapId, proven: judged.proven,
      reasons: judged.reasons, attempts: result.attempts,
      lastStepNew: result.lastStepNew, finalEmitNew: result.finalEmitNew,
      drained: result.drained, emits: result.emits, steps: result.steps,
      eventSeqs: events.map(e => e.eventSeq),
      eventNames: events.map(e => `${e.kind}:${e.otherName}`),
      events, thisRun: 'bootstrapped-now' };
    console.log(`[BOOTSTRAP] proven=${judged.proven} events=${events.length} ` +
      `seqs=${(this.bootstrapProof.eventSeqs as number[]).join(',')} ` +
      `drained=${result.drained}`);
    return this.bootstrapProof;
  }
  private drainInterRun(runId: string,
      bootstrap: Record<string, unknown>): Record<string, unknown> {
    const watermark = this.eventSeq;
    this.eventCtx = { runId, phase: 'inter-run', physicsStep: -1000 };
    if (!this.sentinelProbe) {
      return { converged: false, sentinelMissing: true,
        status: 'UNVERIFIED-boundary-unproven-sentinel',
        reasons: ['sentinel probe missing'], bootstrap,
        note: 'sentinel via real PhysicsSystem dispatch only' };
    }
    const probe = this.sentinelProbe;
    const sliceFrom = (before: number) => this.interRunEvents.slice(before);
    const driver = {
      setOverlapping: (overlap: boolean) => {
        probe.setPosition(overlap ? 0 : 5, 50, 0);
        const rb = probe.getComponent(RigidBody);
        rb?.setLinearVelocity(new Vec3(0, 0, 0));
        rb?.setAngularVelocity(new Vec3(0, 0, 0));
        try { (rb as any)?.wakeUp?.(); } catch (e) { /* via event */ }
        this.callSyncScene();
      },
      ...this.physicsDriver(sliceFrom, () => this.interRunEvents.length),
    };
    const lifecycle = runSentinelLifecycle(driver);
    const judged = judgeInterRunBoundary({ runId, lifecycle,
      prevEventSeqWatermark: watermark });
    const seqs = (evs: AttributedEvent[]) => evs.map(e => e.eventSeq);
    return { lifecycle: {
        cleanupSeqs: seqs(lifecycle.cleanupEvents),
        enterSeqs: seqs(lifecycle.enterEvents),
        exitSeqs: seqs(lifecycle.exitEvents),
        finalSeqs: seqs(lifecycle.finalEvents),
        emits: lifecycle.emits, steps: lifecycle.steps,
        attempts: lifecycle.attempts },
      sentinelOverlapping: false, // ends separated every boundary
      sentinelEnter: lifecycle.enterEvents.filter(e => e.sentinel && e.kind === 'enter').length,
      sentinelExit: lifecycle.exitEvents.filter(e => e.sentinel && e.kind === 'exit').length,
      enterExitNewSecondCall: lifecycle.finalEvents.length,
      bootstrap,
      converged: judged.converged && bootstrap.proven === true,
      status: judged.converged && bootstrap.proven === true
        ? 'converged-proven-sentinel-lifecycle'
        : 'UNVERIFIED-boundary-unproven-sentinel',
      reasons: [...(bootstrap.proven === true ? []
          : (bootstrap.reasons as string[]).map(r => `bootstrap: ${r}`)),
        ...judged.reasons],
      note: 'sentinel enter+exit via real PhysicsSystem dispatch in inter-run; syncAfter api-missing recorded, not a blocker' };
  }
  private startJob(job: RunJob): void {
    const test = job.mutate ? job.mutate(job.test) : job.test;
    this.job = { ...job, test };
    this.step = 0; this.accumulator = 0; this.jobRenderFrame = 0; this.contacts.clear();
    this.aJumpRenderAppliedStep=-1; this.aJumpDeliveredStep=-1; this.supportTracker.reset(); this.supportVel = { x: 0, z: 0 }; this.supportVelStep = -1; this.supportGuardEventCount = 0; this.supportGuardEventsEmitted = 0; this.guardChainPrev = GUARD_CHAIN_GENESIS; this.guardSeq = 0; this.lastGuardSample = null;
    this.maxPenetrationMm = 0; this.tunnelEvents = 0; this.prevPos = null;
    this.motionA.reset(); this.motionB.reset(); this.motionC.reset(); this.transitionCursor = 0;
    this.fixtureInput = new FixtureInput(test.input);
    this.forceSource = new ExternalForceSource(test.forces);
    const s = test.setup;
    const diag = job.l1?.diag;
    const wp = () => ({ x: this.char.worldPosition.x, y: this.char.worldPosition.y, z: this.char.worldPosition.z });
    this.resetTrace = { diag: diag ?? null, probe: job.l1?.probe ?? null,
      prevRun: this.lastRunInfo, prevFinalPos: this.lastFinalPos,
      beforeResetNodePos: wp(), targetPos: { ...s.charPos } };
    const runId = (job.l1 ? `L1-${job.l1.cellId}-${job.arch}-r${job.repeat}-` : '') +
      `YLJ-MOTION-${job.arch}-${test.id}-${job.variant}-r${job.repeat}-` +
      new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
    const coldStart = this.sessionRunCount === 0; this.sessionRunCount++;
    // R5 reset isolation (report25 6.1): only sync L1 jobs; diag and
    // syncOFF negative controls keep legacy reset semantics untouched.
    const isolationEnabled = !!job.l1 && job.l1.sync && !diag;
    const interRun = isolationEnabled
      ? this.drainInterRun(runId, this.runBootstrap())
      : { skipped: diag ? 'diag-single-variable' : 'sync-off-or-non-l1' };
    const interRunThisBoundary = this.interRunEvents.splice(0);
    this.eventCtx = { runId, phase: 'reset', physicsStep: -RESET_ISOLATION_STEPS };
    this.runEvents = []; this.runSeq = 0;
    this.resetIsolation = { enabled: isolationEnabled, coldStart,
      separationTarget: { ...RESET_SEPARATION_TARGET },
      minSeparation: RESET_MIN_SEPARATION, isolationSteps: RESET_ISOLATION_STEPS,
      interRun, interRunEvents: interRunThisBoundary, stages: [] as unknown[],
      separationGatePass: false, separationDistance: null };
    if (isolationEnabled) {
      const stages = this.resetIsolation.stages as Record<string, unknown>[];
      // Wall/step/box from previous run must not intersect separation
      // target; platform stays for reset-exit evidence.
      this.wallNode.active = false; this.stepNode.active = false; this.box.hide();
      stages.push({ stage: 'S0-before', charPos: wp(),
        platformPos: this.wp3(this.platform.node),
        separation: separationDistance(wp(), this.wp3(this.platform.node)) });
      // 1) Separate char only; platform stays where previous run left it.
      this.char.setPosition(RESET_SEPARATION_TARGET.x,
        RESET_SEPARATION_TARGET.y, RESET_SEPARATION_TARGET.z);
      this.char.setRotationFromEuler(0, 0, 0);
      this.charRb.setLinearVelocity(new Vec3(0, 0, 0));
      this.charRb.setAngularVelocity(new Vec3(0, 0, 0));
      const s1Sync = this.callSyncScene();
      let sep = separationDistance(wp(), this.wp3(this.platform.node));
      stages.push({ stage: 'S1-separated', charPos: wp(),
        platformPos: this.wp3(this.platform.node), separation: sep,
        syncScene: s1Sync,
        syncReadback: this.syncReadback({ ...RESET_SEPARATION_TARGET }, null) });
      // 2) Isolation steps: expect old contact manifold destroyed (exit).
      const ps: any = PhysicsSystem.instance;
      for (let i = 0; i < RESET_ISOLATION_STEPS; i++) {
        this.eventCtx.physicsStep = -RESET_ISOLATION_STEPS + i;
        const before = { charPos: wp(), charVel: this.rbVel3(this.charRb),
          platformPos: this.wp3(this.platform.node),
          platformVel: this.rbVel3(this.platform.rb) };
        let stepResult = 'api-missing-UNVERIFIED';
        if (typeof ps?.step === 'function') {
          try { ps.step(FIXED.fixedTimeStep); stepResult = 'called'; }
          catch (e) { stepResult = `error:${String(e)}`; }
        }
        const evBefore = this.runEvents.length;
        const emitSync = this.callEmitSync();
        const emitNewEvents = this.runEvents.length - evBefore;
        const emitSecond = this.callEmitSync();
        const emitSecondNewEvents = this.runEvents.length - evBefore - emitNewEvents;
        sep = separationDistance(wp(), this.wp3(this.platform.node));
        const after = { charPos: wp(), charVel: this.rbVel3(this.charRb),
          platformPos: this.wp3(this.platform.node),
          platformVel: this.rbVel3(this.platform.rb) };
        const finiteAfter = [after.charPos, after.platformPos]
          .every(v => [v.x, v.y, v.z].every(Number.isFinite));
        stages.push({ stage: `S2-isolation-step-${i}`,
          resetStep: this.eventCtx.physicsStep, dt: FIXED.fixedTimeStep,
          stepResult, ...emitSync, emitNewEvents,
          emitSecond: emitSecond.emit, syncAfterSecond: emitSecond.syncAfter,
          emitSecondNewEvents,
          // Item1-fix: both emits must really call; a failed second
          // emit adding 0 events is not convergence.
          converged: stepResult === 'called' && emitSync.emit === 'called'
            && emitSecond.emit === 'called' && emitSecondNewEvents === 0
            && finiteAfter && sep >= RESET_MIN_SEPARATION,
          before, after, separation: sep });
      }
      this.resetIsolation.separationDistance = sep;
      this.resetIsolation.separationGatePass = sep >= RESET_MIN_SEPARATION;
      this.resetTrace.isolationSeparatedPos = wp();
    } else if (diag !== 'no-pos-set')
      this.char.setPosition(s.charPos.x, s.charPos.y, s.charPos.z);
    this.resetTrace.afterSetPositionNodePos = wp();
    this.char.setRotationFromEuler(0, 0, 0);
    if (diag !== 'no-vel-zero') {
      this.charRb.setLinearVelocity(new Vec3(0, 0, 0));
      this.charRb.setAngularVelocity(new Vec3(0, 0, 0));
    }
    this.resetTrace.afterSetVelocityNodePos = wp();
    { const v = this.vel(); this.resetTrace.afterSetVelocityVel = { x: v.x, y: v.y, z: v.z }; }
    this.wallNode.active = !!s.wall;
    if (s.wall) {
      // Collider node transform and geometric plane share yawDeg (R1-02).
      this.wallNode.setPosition(s.wall.pos.x, 1.5, s.wall.pos.z);
      this.wallNode.setRotationFromEuler(0, s.wall.yawDeg, 0);
      const col = this.wallNode.getComponent(BoxCollider);
      if (col) col.size = new Vec3(s.wall.size.x, 3, s.wall.size.z);
      this.wallPlane = wallPlaneFromYaw(s.wall.pos, s.wall.size, s.wall.yawDeg);
    } else this.wallPlane = null;
    this.stepNode.active = !!s.stepBlock;
    if (s.box) { this.box.show(); this.box.configure(s.box.mode, s.box.mass,
      new Vec3(s.box.pos.x, s.box.pos.y, s.box.pos.z)); }
    else this.box.hide();
    if (s.platform) {
      this.platform.node.active = true;
      const probe = job.l1?.probe;
      this.platform.driveMode = (probe && probe !== 'base' && probe !== 'free')
        ? probe : 'base';
      if (isolationEnabled)
        this.platform.configureIsolated(s.platform, new Vec3(0, 0.2, 0));
      else this.platform.configure(s.platform, new Vec3(0, 0.2, 0));
    } else this.platform.node.active = false;
    if (isolationEnabled) {
      // 3) Platform already teleported/configured while char separated.
      // 4) History rebuild + 5) char back to formal start for re-contact.
      const stages = this.resetIsolation.stages as Record<string, unknown>[];
      const s3Sync = this.callSyncScene();
      // Report43: S3 expected char pos = S2 last isolation step's
      // actual end position (char fell under gravity during S2);
      // RESET_SEPARATION_TARGET is stale by then. Judge verifies
      // against the same independent S2 baseline, gate 0.001 kept.
      const s2LastAfter = (stages.find(x => x.stage ===
        `S2-isolation-step-${RESET_ISOLATION_STEPS - 1}`) as any)?.after;
      stages.push({ stage: 'S3-platform-placed', charPos: wp(),
        platformPos: this.wp3(this.platform.node),
        platformVel: this.rbVel3(this.platform.rb),
        separation: separationDistance(wp(), this.wp3(this.platform.node)),
        syncScene: s3Sync,
        syncReadback: this.syncReadback(
          s2LastAfter?.charPos ? { ...s2LastAfter.charPos }
            : { ...RESET_SEPARATION_TARGET },
          { x: 0, y: 0.2, z: 0 }) });
      this.char.setPosition(s.charPos.x, s.charPos.y, s.charPos.z);
      this.char.setRotationFromEuler(0, 0, 0);
      this.charRb.setLinearVelocity(new Vec3(0, 0, 0));
      this.charRb.setAngularVelocity(new Vec3(0, 0, 0));
      this.supportTracker.reset(); this.supportVel = { x: 0, z: 0 };
      const s4Sync = this.callSyncScene();
      stages.push({ stage: 'S4-formal-start', charPos: wp(),
        platformPos: this.wp3(this.platform.node),
        charVel: this.rbVel3(this.charRb), syncScene: s4Sync,
        syncReadback: this.syncReadback(
          { x: s.charPos.x, y: s.charPos.y, z: s.charPos.z },
          s.platform ? { x: 0, y: 0.2, z: 0 } : null) });
    }
    if (s.targetFps) { try { (game as any).frameRate = s.targetFps; } catch (e) { /* probe */ } }
    let syncResult = 'not-applicable';
    let syncEvidence: Record<string, unknown> | null = null;
    this.firstNaN = null; this.prevFinite = null; this.wakeUpCalls = 0;
    this.offStepCount = 0; this.burstRejected = 0;
    this.resetTrace.wakeResult = diag === 'no-wake' ? 'skipped-no-wake' : 'not-called';
    if (diag !== 'no-wake') {
      try { const w = (this.charRb as any).wakeUp;
        if (typeof w === 'function') { w.call(this.charRb); this.wakeUpCalls++;
          this.resetTrace.wakeResult = 'called'; }
        else this.resetTrace.wakeResult = 'api-missing-UNVERIFIED';
      } catch (e) { this.resetTrace.wakeResult = `error:${String(e)}`; }
    }
    this.resetTrace.charEvidence = this.bodyEvidence(this.char, CapsuleCollider);
    this.resetTrace.afterWakeNodePos = wp();
    { const v = this.vel();
      this.resetTrace.afterWakeVel = { x: v.x, y: v.y, z: v.z };
      this.resetTrace.rbState = { type: this.charRb.type, mass: this.charRb.mass,
        isSleeping: typeof (this.charRb as any).isSleeping === 'function'
          ? (this.charRb as any).isSleeping() : null }; }
    if (job.l1) {
      if (job.l1.sync) {
        // Fix item 1: syncSceneToPhysics lives on PhysicsSystem.instance,
        // NOT on RigidBody (E3 api-missing root cause).
        const ps: any = PhysicsSystem.instance;
        const fn = ps?.syncSceneToPhysics;
        const nodePos = { x: this.char.worldPosition.x, y: this.char.worldPosition.y, z: this.char.worldPosition.z };
        const velBefore = this.vel();
        if (typeof fn === 'function') {
          try { fn.call(ps); syncResult = 'called:PhysicsSystem.instance.syncSceneToPhysics'; }
          catch (err) { syncResult = `error:${String(err)}`; }
        } else syncResult = 'api-missing-UNVERIFIED';
        const velAfter = this.vel();
        syncEvidence = { apiPresent: typeof fn === 'function', syncResult,
          nodePos, velBefore: { x: velBefore.x, y: velBefore.y, z: velBefore.z },
          velAfter: { x: velAfter.x, y: velAfter.y, z: velAfter.z },
          wakeUpCalls: this.wakeUpCalls };
        console.log(`[L1-SYNC] ${syncResult} nodePos=${nodePos.x},${nodePos.y},${nodePos.z}`);
      } else syncResult = 'negative-control-off';
    }
    this.lightSampler = new LightSampler(); this.overwriteSeq = 0; // eventSeq session-monotonic (R5)
    this.resetTrace.afterSyncNodePos = wp();
    { const v = this.vel(); this.resetTrace.afterSyncVel = { x: v.x, y: v.y, z: v.z }; }
    this.recorder = new Recorder(runId, {
      arch: job.arch, test: test.id, variant: job.variant, repeat: job.repeat,
      fixed: FIXED, bParams: B_PARAMS, cParams: C_PARAMS,
      setup: s, input: test.input, forces: test.forces,
      note: 'fixture conditions only, not formal game params; UNVERIFIED until E3',
      l1: job.l1 ? { ...job.l1, syncResult, syncEvidence, resetTrace: this.resetTrace,
        coldStart: this.resetIsolation.coldStart,
        resetIsolation: this.resetIsolation,
        pseudoVelTolerance: PSEUDO_VEL_TOLERANCE, guardWindowLine: GUARD_WINDOW_LINE, guardMagMargin: GUARD_MAG_MARGIN, m7LeaveEdgeMaxSteps: M7_LEAVE_EDGE_MAX_STEPS,
        prevFinalPos: this.lastFinalPos,
        wallEvidence: s.wall ? (() => { const wc: any = this.wallNode.getComponent(BoxCollider);
          const cc: any = this.char.getComponent(CapsuleCollider);
          const rb2: any = this.wallNode.getComponent(RigidBody);
          return { active: this.wallNode.active,
            worldPos: { x: this.wallNode.worldPosition.x, y: this.wallNode.worldPosition.y, z: this.wallNode.worldPosition.z },
            sizeReadback: wc?.size ? { x: wc.size.x, y: wc.size.y, z: wc.size.z } : null,
            wallGroup: typeof wc?.getGroup === 'function' ? wc.getGroup() : null,
            wallMask: typeof wc?.getMask === 'function' ? wc.getMask() : null,
            charGroup: typeof cc?.getGroup === 'function' ? cc.getGroup() : null,
            charMask: typeof cc?.getMask === 'function' ? cc.getMask() : null,
            wallRbType: rb2?.type ?? null, componentOrder: 'RigidBody-before-BoxCollider' }; })() : null,
        charEvidence: this.bodyEvidence(this.char, CapsuleCollider),
        boxEvidence: s.box ? { ...this.bodyEvidence(this.box.node, BoxCollider), mode: this.box.mode, mass: this.box.mass,
          pos: { x: this.box.node.worldPosition.x, y: this.box.node.worldPosition.y,
            z: this.box.node.worldPosition.z },
          componentOrder: 'RigidBody-before-BoxCollider' } : null,
        platformEvidence: s.platform ? { ...this.bodyEvidence(this.platform.node, BoxCollider),
          drive: this.platform.driveMode, probe: job.l1?.probe ?? null,
          origin: { x: 0, y: 0.2, z: 0 }, size: { x: 3, y: 0.4, z: 3 },
          charStartY: s.charPos.y, capsuleHalfHeight: 0.65, platformTopY: 0.4,
          componentOrder: 'RigidBody-before-BoxCollider' } : null,
        massConfig: FIXED.mass,
        massReadback: typeof (this.charRb as any).mass === 'number' ? (this.charRb as any).mass : null } : null,
    }, job.l1?.recorderMode ?? 'full');
    // Reset-phase events buffered before recorder existed join this run.
    for (const ev of this.runEvents) this.recorder.collision(ev);
    this.eventCtx = { runId, phase: 'formal', physicsStep: 0 };
    console.log(`[FIXTURE] BEGIN ${runId}`);
  }
  private finishJob(): void {
    if (!this.job || !this.recorder) return;
    this.drainTransitions();
    const summary = `maxPenetrationMm=${this.maxPenetrationMm.toFixed(1)} ` +
      `tunnelEvents=${this.tunnelEvents} finalPos=${v3s(this.char.worldPosition)} ` +
      `steps=${this.step} renderFrames=${this.renderFrame} ` +
      `recorderMode=${this.job.l1?.recorderMode ?? 'full'} ` +
      `samples=${this.recorder.samples.length} lightRows=${this.lightSampler.rows.length} ` +
      `offStepCount=${this.offStepCount} burstRejected=${this.burstRejected}`;
    // Gate closure: light trajectory via independent LightSampler only;
    // off keeps NO trajectory anywhere, only completion counts below.
    if (this.firstNaN)
      this.recorder.structured({ kind: 'first-nan', ...this.firstNaN });
    if (this.job.l1) this.recorder.structured({ kind: 'l1-summary',
      cellId: this.job.l1.cellId, sync: this.job.l1.sync,
      recorderMode: this.job.l1.recorderMode, samples: this.recorder.samples.length,
      rows: this.recorder.rows.length, frameMaps: this.recorder.frameMaps.length,
      lightRows: this.lightSampler.rows.length, offStepCount: this.offStepCount,
      burstRejected: this.burstRejected, structuredEvents: this.recorder.structuredEvents.length,
      guardEventCount: this.supportGuardEventCount,
      guardEventsEmitted: this.supportGuardEventsEmitted,
      guardEventsTruncated: false,
      guardChainHead: this.guardChainPrev,
      guardLastSeq: this.guardSeq - 1,
      m7001StartGap: this.job.l1.cellId.startsWith('L1-M7-001') ? M7001_START_GAP : null,
      windowStartStep: (() => { const en = this.runEvents.find(e =>
        e.phase === 'formal' && e.kind === 'enter' && e.otherName === 'Platform');
        return en ? en.physicsStep : null; })(),
      supportStepsInWindow: (() => { const en = this.runEvents.find(e =>
        e.phase === 'formal' && e.kind === 'enter' && e.otherName === 'Platform');
        return en ? this.recorder!.samples.filter(x =>
          x.physicsStep >= en.physicsStep && x.supportId === 'Platform').length : null; })(),
      windowSteps: (() => { const en = this.runEvents.find(e =>
        e.phase === 'formal' && e.kind === 'enter' && e.otherName === 'Platform');
        return en ? this.recorder!.samples.filter(x =>
          x.physicsStep >= en.physicsStep).length : null; })(),
      wakeUpCalls: this.wakeUpCalls,
      collisions: this.recorder.collisionEvents.length });
    if (this.job.l1?.timeline) {
      const multi = this.recorder.frameMaps.filter(f => f.steps.length >= 2).length;
      const maxSub = Math.max(0, ...this.recorder.frameMaps.map(f => f.steps.length));
      this.recorder.structured({ kind: 'multi-substep-check',
        frames: this.recorder.frameMaps.length, multiFrames: multi,
        maxSubsteps: maxSub, requiredMultiFrames: 10,
        ok: multi >= 10 });
      console.log(`[FIXTURE] MULTI-SUBSTEP frames=${this.recorder.frameMaps.length} multi=${multi} max=${maxSub}`);
    }
    if (this.job.l1?.frameStep11) {
      const frames = this.recorder.frameMaps.map(
        f => ({ renderFrame: f.renderFrame, steps: f.steps }));
      const bad = validateFrameStep11(frames);
      this.recorder.structured({ kind: 'frame-step-11-check', runId: this.recorder.runId,
        frames: frames.length, firstStep: frames[0]?.steps[0] ?? null,
        lastStep: frames[frames.length - 1]?.steps[0] ?? null,
        violations: bad });
      console.log(`[FIXTURE] FRAME-STEP-11 frames=${frames.length} ` +
        `violations=${bad.length}${bad.length ? ' ' + bad[0] : ''}`);
    }
    this.lastFinalPos = { x: this.char.worldPosition.x, y: this.char.worldPosition.y, z: this.char.worldPosition.z };
    this.lastRunInfo = { cellId: this.job.l1?.cellId ?? null, arch: this.job.arch,
      variant: this.job.variant, finalPos: this.lastFinalPos,
      finalVel: (() => { const v = this.vel(); return { x: v.x, y: v.y, z: v.z }; })() };
    this.recorder.end(summary);
    this.eventCtx = { ...this.eventCtx, phase: 'inter-run' };
    this.saveRun();
    console.log(`[FIXTURE] END ${this.recorder.runId} ${summary} rows=${this.recorder.rows.length}`);
    this.job = null; this.recorder = null;
    try { (game as any).frameRate = 60; } catch (e) { /* probe */ }
  }

  private groundedRay(): { grounded: boolean; rayHitId: string | null } {
    const ps: any = PhysicsSystem.instance;
    const p = this.char.worldPosition;
    if (ps && typeof ps.raycastClosest === 'function') {
      const ray = new geometry.Ray(p.x, p.y, p.z, 0, -1, 0);
      const hit = ps.raycastClosest(ray, GROUND | PROP, 0.83, false);
      if (!hit) return { grounded: false, rayHitId: null };
      const r = ps.raycastClosestResult;
      const name = r?.collider?.node?.name ?? r?.hitCollider?.node?.name
        ?? r?.collider?.name ?? null;
      const n = r?.hitNormal;
      return { grounded: !n || n.y > 0.6,
        rayHitId: typeof name === 'string' && name ? name : 'UNVERIFIED' };
    }
    return { grounded: false, rayHitId: null };
  }
  private grounded(): boolean { return this.groundedRay().grounded; }
  // R4: step-start support update. Reads platform velocity readback
  // (last completed step), applies ray+contactGap gate via tracker.
  private updateSupport(): void {
    if (!this.platform.node.active) {
      this.supportTracker.reset(); this.supportVel = { x: 0, z: 0 };
      this.supportInfo = { contactGap: null, evidence: { rayHitId: null,
        collisionEnter: 0, collisionExit: 0, geometry: { contactGap: null,
          horizontalInRange: false, relVy: null } } };
      return;
    }
    const cp = this.char.worldPosition, pp = this.platform.node.worldPosition;
    const col: any = this.platform.node.getComponent(BoxCollider);
    const size = col?.size ?? { x: 3, y: 0.4, z: 3 };
    const gap = contactGapOf(cp.y, FIXED.capsuleCylinderHeight / 2
      + FIXED.capsuleRadius, pp.y + size.y / 2);
    const inRange = Math.abs(cp.x - pp.x) <= size.x / 2
      && Math.abs(cp.z - pp.z) <= size.z / 2;
    const pv = new Vec3(); this.platform.rb.getLinearVelocity(pv);
    const cv = this.vel();
    const ray = this.groundedRay();
    this.supportTracker.update({ rayHitId: ray.rayHitId, contactGap: gap,
      horizontalInRange: inRange, relVy: cv.y - pv.y, vy: cv.y });
    // Item1 guard: evaluation is never gated by supportId (J9 break
    // point). Three event semantics stay distinct; guardEvaluated is
    // always true here because evaluateSupportGuard really ran.
    const vmax = this.job?.test.setup.platform?.vmax ?? 0;
    const supportId = this.supportTracker.supportId;
    const guarded = evaluateSupportGuard(supportId,
      { x: pv.x, z: pv.z }, vmax, this.step);
    if (guarded.eventType) {
      this.supportGuardEventCount++;
      // Report56 C: full export, no 20 cap; seq + SHA-256 hash chain.
      const ev: Record<string, unknown> = { kind: 'support-vel-guard',
        seq: this.guardSeq, runId: this.recorder?.runId ?? null,
        step: this.step, physicsStep: this.step,
        eventType: guarded.eventType, supportId,
        pseudoVel: { x: pv.x, z: pv.z },
        guardEvaluated: guarded.guardEvaluated,
        guardRejected: guarded.guardRejected, reason: guarded.reason,
        supportVelWriteBlocked: guarded.supportVelWriteBlocked,
        supportVelWriteBlockedBy: guarded.supportVelWriteBlockedBy,
        captureStep: this.step, vmax, prevHash: this.guardChainPrev };
      ev.hash = guardEventHash(ev);
      this.guardChainPrev = ev.hash as string; this.guardSeq++;
      this.supportGuardEventsEmitted++;
      this.recorder?.structured(ev);
      console.log(`[L1-SUPPORT-GUARD] step=${this.step} type=${guarded.eventType} supportId=${supportId} pv=${pv.x.toFixed(3)},${pv.z.toFixed(3)} rejected=${guarded.guardRejected}`);
    }
    this.supportVel = guarded.vel;
    this.supportVelStep = this.step - 1;
    this.lastGuardSample = { guardPlatformVel: { x: pv.x, z: pv.z },
      guardSupportId: supportId, guardVmax: vmax,
      guardVelWritten: { ...guarded.vel } };
    this.supportInfo = { contactGap: gap, evidence: {
      rayHitId: ray.rayHitId,
      collisionEnter: this.runEvents.filter(e => e.phase === 'formal'
        && e.kind === 'enter' && e.otherName === 'Platform').length,
      collisionExit: this.runEvents.filter(e => e.phase === 'formal'
        && e.kind === 'exit' && e.otherName === 'Platform').length,
      geometry: { contactGap: gap, horizontalInRange: inRange,
        relVy: cv.y - pv.y } } };
  }
  private vel(): Vec3 { const v = new Vec3(); this.charRb.getLinearVelocity(v); return v; }
  // Fix item 3: first non-finite occurrence, never masked with 0.
  private checkFinite(phase: string, v: { x: number; y: number; z: number }): boolean {
    if ([v.x, v.y, v.z].every(Number.isFinite)) {
      this.prevFinite = { phase, physicsStep: this.step, renderFrame: this.renderFrame,
        value: { x: v.x, y: v.y, z: v.z },
        pos: { x: this.char.worldPosition.x, y: this.char.worldPosition.y, z: this.char.worldPosition.z } };
      return true;
    }
    if (!this.firstNaN) {
      this.firstNaN = { phase, physicsStep: this.step, renderFrame: this.renderFrame,
        value: { x: String(v.x), y: String(v.y), z: String(v.z) },
        prevFinite: this.prevFinite };
      console.log(`[L1-NAN-FIRST] ${JSON.stringify(this.firstNaN)}`);
    }
    return false;
  }
  private abortJobNaN(): void {
    if (!this.job || !this.recorder) return;
    this.recorder.structured({ kind: 'first-nan', ...(this.firstNaN ?? {}) });
    this.recorder.abort(`firstNaN phase=${(this.firstNaN as any)?.phase} step=${this.step}`);
    this.eventCtx = { ...this.eventCtx, phase: 'inter-run' };
    this.saveRun();
    console.log(`[FIXTURE] ABORTED-NAN ${this.recorder.runId} step=${this.step} queue cleared (stop condition)`);
    this.queue = []; this.job = null; this.recorder = null; this.phase = 'standby';
    this.hud.show(this.standbyText());
  }

  update(dt: number): void {
    if (this.phase === 'standby' || this.phase === 'done') { this.hud.show(this.standbyText()); return; }
    if (this.phase === 'paused') { this.hud.show(`PAUSED arch=${this.job?.arch ?? '-'} test=${this.job?.test.id ?? '-'} Space resume, X abort`); return; }
    this.renderFrame++; if (this.job) this.jobRenderFrame++;
    if (dt > 0) this.fpsEma = this.fpsEma * 0.95 + (1 / dt) * 0.05;
    if (!this.job) {
      const next = this.queue.shift();
      if (!next) { this.phase = 'done'; this.hud.show('YLJ-MOTION-FIXTURE queue done. E last, B batch, Enter rerun.'); return; }
      this.startJob(next);
    }
    const job = this.job!;
    const arch = job.arch;
    // MotionA: overwrite once per render frame, before this frame's steps.
    if (arch === 'A' && this.fixtureInput && job.l1?.probe !== 'free') {
      const input = this.inputFor(job);
      const s3 = this.vel();
      if (!this.checkFinite('A-overwrite-input-vel', s3)) { this.abortJobNaN(); return; }
      const gA = this.grounded();
      const v = this.motionA.onRenderFrame(input, this.vel(), gA, this.supportVel);
      if (input.jump && gA) { this.aJumpRenderAppliedStep=this.step; this.supportTracker.clearNow(); this.supportVel = { x: 0, z: 0 }; }
      if (!this.checkFinite('A-overwrite-target', v)) { this.abortJobNaN(); return; }
      this.charRb.setLinearVelocity(new Vec3(v.x, v.y, v.z));
      this.pendingS3 = { s3: { x: s3.x, y: s3.y, z: s3.z },
        target: { x: v.x, y: v.y, z: v.z }, readback: (() => { const r = this.vel(); return { x: r.x, y: r.y, z: r.z }; })() };
      this.recorder?.event(`A-OVERWRITE renderFrame=${this.renderFrame} ` +
        `nextPhysicsStep=${this.step} vel=${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)}`);
    }
    // P2 timeline cell: synthetic frame-dt pattern (harness only) to
    // force 0/1/multi substep frames deterministically.
    const rawFrameDt = job.l1?.timeline
      ? [0, 1 / 120, 1 / 60, 3 / 60][this.renderFrame % 4]
      : job.l1?.m8?.layer === 'step' ? 1 / job.l1.m8.fps
      : Math.min(dt, 0.25);
    // M7-FIX-002: one-to-one mode discards accumulator carry-over and
    // forces frameDt=fixedTimeStep, so the loop below runs exactly
    // one physics step this render frame (planFrameSteps, L1Core).
    const plan = planFrameSteps(
      job.l1?.frameStep11 ? 'one-to-one' : 'accumulator',
      this.accumulator, rawFrameDt, FIXED.fixedTimeStep,
      job.test.durationSteps - this.step);
    this.accumulator = plan.accumulatorBefore;
    const frameDt = plan.frameDt;
    this.accumulator += frameDt;
    const stepsThisFrame: number[] = [];
    while (this.accumulator >= FIXED.fixedTimeStep
           && this.step < job.test.durationSteps) {
      this.accumulator -= FIXED.fixedTimeStep;
      stepsThisFrame.push(this.step);
      const okStep = this.physicsStepOnce();
      this.step++;
      if (!okStep) { this.abortJobNaN(); return; }
    }
    if (job.l1 && this.pendingS3 && job.l1.recorderMode === 'full')
      this.recorder?.frameSample({ renderFrame: this.renderFrame,
        overwriteSeq: ++this.overwriteSeq, nextPhysicsStep: this.step - stepsThisFrame.length,
        s3: this.pendingS3.s3, overwriteTarget: this.pendingS3.target,
        overwriteReadback: this.pendingS3.readback, steps: stepsThisFrame });
    this.pendingS3 = null;
    this.recorder?.frame({ renderFrame: this.renderFrame, steps: stepsThisFrame,
      actualFps: Math.round(this.fpsEma * 10) / 10, dtMs: frameDt * 1000,
      substeps: stepsThisFrame.length, targetFps: job.test.setup.targetFps });
    const v = this.vel();
    this.hud.show(`arch=${arch} test=${job.test.id} ${job.variant} r${job.repeat} ` +
      `step=${this.step}/${job.test.durationSteps} frame=${this.renderFrame} ` +
      `fps=${this.fpsEma.toFixed(0)} vel=${v.x.toFixed(2)},${v.y.toFixed(2)},${v.z.toFixed(2)} ` +
      `box=${this.box.node.active ? `${this.box.mode}/m${this.box.mass}` : 'none'} queue=${this.queue.length}`);
    if (this.step >= job.test.durationSteps) this.finishJob();
  }

  // M8 wall layer: input held for 2.0s of wall/render time at target
  // fps; step layer and all other cells: input by physics step.
  private inputFor(job: RunJob): InputSignal {
    const base = this.fixtureInput!.sample(this.step);
    if (job.l1?.m8?.layer === 'wall')
      return { ...base, move: { x: this.jobRenderFrame / job.l1.m8.fps < 2 ? 1 : 0, z: 0 } };
    return base;
  }
  private physicsStepOnce(): boolean {
    this.eventCtx.physicsStep = this.step;
    const job = this.job!;
    const arch = job.arch;
    const input: InputSignal = this.inputFor(job);
    this.updateSupport();
    const grounded = this.grounded();
    const continuous = this.forceSource!.activeAt(this.step);
    try { (this.charRb as any).wakeUp?.(); this.wakeUpCalls++; } catch (e) { /* probe */ }
    const s0v = this.vel(); const s0: V3 = { x: s0v.x, y: s0v.y, z: s0v.z };
    if (!this.checkFinite('s0', s0)) return false;
    let writerId = 'none'; let forceVec: V3 | null = null;
    // Burst single trigger + impulse events: handled by sole owner.
    if (input.burst && job.l1?.gateAirBurst && !grounded) {
      // FL-02 product gate in harness: air burst rejected before motion
      // architecture sees it; recorded, velocity untouched.
      this.burstRejected++;
      this.recorder?.event(`BURST-REJECTED-AIR step=${this.step} grounded=${grounded}`);
      this.recorder?.structured({ kind: 'burst-rejected-air', physicsStep: this.step });
    } else if (input.burst) {
      const before = this.vel();
      if (arch === 'A') { const v = this.motionA.onBurst(input, before);
        this.charRb.setLinearVelocity(new Vec3(v.x, v.y, v.z)); }
      else if (arch === 'B') { const v = this.motionB.onBurst(input, before);
        this.charRb.setLinearVelocity(new Vec3(v.x, v.y, v.z)); }
      else { const accepted = this.motionC.onBurst(input, grounded, this.step, this.renderFrame);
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
      else this.motionC.onImpulse(ev, this.step, this.renderFrame);
      this.forceSource!.record({ event: ev, firedAtStep: this.step,
        firedAtRenderFrame: this.renderFrame, handledBy: arch,
        velBefore: v3s(before), velAfter: v3s(this.vel()) });
      this.recorder?.event(`IMPULSE id=${ev.id} step=${this.step} renderFrame=${this.renderFrame} ` +
        `arch=${arch} dv=${ev.dv} dir=${ev.dir.x},${ev.dir.z} velBefore=${v3s(before)} velAfter=${v3s(this.vel())}`);
    }
    // Per-step architecture drive.
    if (arch === 'A') {
      const jd = decideJumpDelivery({jump:!!input.jump,grounded,step:this.step,renderAppliedStep:this.aJumpRenderAppliedStep,deliveredStep:this.aJumpDeliveredStep});
      if (jd.deliver) { const v=this.vel(); this.charRb.setLinearVelocity(new Vec3(v.x,FIXED.jumpVy,v.z)); this.aJumpDeliveredStep=this.step; this.supportTracker.clearNow(); this.supportVel={x:0,z:0}; this.recorder?.structured({kind:'jump-delivery',physicsStep:this.step,renderFrame:this.renderFrame,reason:jd.reason,jumpVy:FIXED.jumpVy}); this.recorder?.event(`JUMP-DELIVERY step=${this.step} renderFrame=${this.renderFrame} reason=${jd.reason}`); }
      for (const ev of continuous) {
        const v = this.motionA.onContinuous(ev, this.vel(), FIXED.fixedTimeStep);
        this.charRb.setLinearVelocity(new Vec3(v.x, v.y, v.z)); writerId = 'A-continuous';
      }
    } else if (arch === 'B' && job.l1?.probe === 'free') {
      writerId = 'probe-free';
    } else if (arch === 'B') {
      const f = this.motionB.stepForce(input, this.vel(), grounded, continuous, this.supportVel);
      const fy = this.motionB.continuousVyAccel(continuous) * FIXED.mass;
      this.charRb.applyForce(new Vec3(f.x, fy, f.z)); writerId = 'B-force'; forceVec = { x: f.x, y: fy, z: f.z };
      const vy = this.motionB.jumpVy(this.vel(), grounded, input);
      if (input.jump && grounded) {
        const v = this.vel(); this.charRb.setLinearVelocity(new Vec3(v.x, vy, v.z));
        this.supportTracker.clearNow(); this.supportVel = { x: 0, z: 0 };
      }
    } else {
      const cmd = this.motionC.step(input, grounded, continuous,
        FIXED.fixedTimeStep, this.step, this.renderFrame);
      const vy = this.motionC.stepVy(this.vel(), grounded, input, continuous, FIXED.fixedTimeStep);
      this.charRb.setLinearVelocity(new Vec3(cmd.x, vy, cmd.z)); writerId = 'C-cmd';
    }
    let platProfileVel: number | null = null;
    const platformVelStepStart = this.platform.node.active
      ? this.rbVel3(this.platform.rb) : null;
    if (job.test.setup.platform) {
      const d = this.platform.driveAt(this.step * FIXED.fixedTimeStep);
      platProfileVel = d.profileVel;
      if (d.sync) {
        const ps0: any = PhysicsSystem.instance;
        try { ps0?.syncSceneToPhysics?.(); } catch (e) { /* evidence in samples */ }
        this.platform.applyVelocityAfterSync(this.step * FIXED.fixedTimeStep);
      }
    }
    const s1v = this.vel(); const s1: V3 = { x: s1v.x, y: s1v.y, z: s1v.z };
    if (!this.checkFinite('s1', s1)) return false;
    const posBeforeStep: V3 = { x: this.char.worldPosition.x, y: this.char.worldPosition.y, z: this.char.worldPosition.z };
    const ps: any = PhysicsSystem.instance;
    ps?.step(FIXED.fixedTimeStep);
    // Fix item 2: manual step only forwards to world; node transform sync
    // happens in postUpdate pipeline (emitEvents -> syncAfterEvents).
    // Replicate it and sample raw vs synced position as timing evidence.
    // No per-step syncSceneToPhysics: that would contaminate syncOFF control.
    const posRaw: V3 = { x: this.char.worldPosition.x, y: this.char.worldPosition.y, z: this.char.worldPosition.z };
    let emitEventsResult = 'api-missing-UNVERIFIED';
    if (typeof ps?.emitEvents === 'function') {
      try { ps.emitEvents(); emitEventsResult = 'called'; }
      catch (err) { emitEventsResult = `error:${String(err)}`; }
    }
    let syncAfterResult = 'api-missing-UNVERIFIED';
    if (typeof ps?.syncAfterEvents === 'function') {
      try { ps.syncAfterEvents(); syncAfterResult = 'called'; }
      catch (err) { syncAfterResult = `error:${String(err)}`; }
    }
    const posSynced: V3 = { x: this.char.worldPosition.x, y: this.char.worldPosition.y, z: this.char.worldPosition.z };
    if (!this.checkFinite('posAfterSync', posSynced)) return false;
    if (this.box.node.active) {
      const bp = this.box.node.worldPosition;
      if (!this.checkFinite('box-pos', { x: bp.x, y: bp.y, z: bp.z })) return false;
      const bv = new Vec3(); this.box.rb.getLinearVelocity(bv);
      if (!this.checkFinite('box-vel', { x: bv.x, y: bv.y, z: bv.z })) return false;
    }
    if (job.l1) {
      const s2v = this.vel(); const s2: V3 = { x: s2v.x, y: s2v.y, z: s2v.z };
      if (!this.checkFinite('s2', s2)) return false;
      const theory = forceVec ? theoreticalDeltaV(forceVec, FIXED.mass, FIXED.fixedTimeStep) : null;
      if (job.l1.recorderMode === 'full') this.recorder?.sample({
        physicsStep: this.step, renderFrame: this.renderFrame, s0,
        s1: arch === 'B' ? null : s1,
        s1Kind: arch === 'B' ? 'force-command' : 'readback', s2,
        pos: posSynced, posBeforeStep, posAfterStepRaw: posRaw, posAfterSync: posSynced,
        emitEventsResult, syncAfterResult,
        writerId, force: forceVec, dt: FIXED.fixedTimeStep,
        massConfig: FIXED.mass,
        massReadback: typeof (this.charRb as any).mass === 'number' ? (this.charRb as any).mass : null,
        massSource: typeof (this.charRb as any).mass === 'number' ? 'rigidbody.mass' : null,
        // P9 runtime friction readback: read the live collider material
        // every step (not a static config copy). Source marker records
        // which material slot supplied it; both absent -> null/UNVERIFIED.
        ...(() => { const col: any = this.char.getComponent(CapsuleCollider);
          const sharedMat = col?.sharedMaterial;
          const ownMat = col?.material;
          const shared = sharedMat?.friction;
          const own = ownMat?.friction;
          const matId = (m: any) => m ? String(m.uuid ?? m.name ?? 'material-object-present') : null;
          return typeof shared === 'number'
            ? { frictionReadback: shared, frictionSource: 'collider.sharedMaterial.friction', frictionConfig: null,
                restitutionReadback: typeof sharedMat?.restitution === 'number' ? sharedMat.restitution : null,
                frictionMaterialId: matId(sharedMat) }
            : typeof own === 'number'
              ? { frictionReadback: own, frictionSource: 'collider.material.friction', frictionConfig: null,
                  restitutionReadback: typeof ownMat?.restitution === 'number' ? ownMat.restitution : null,
                  frictionMaterialId: matId(ownMat) }
              : { frictionReadback: null, frictionSource: null, frictionConfig: null,
                  restitutionReadback: null, frictionMaterialId: null }; })(),
        theoreticalDeltaV: theory,
        unseparatedResidual: theory ? unseparatedResidual(s1, s2, theory) : null,
        grounded, penetrationMm: 'UNAVAILABLE', tunnel: 'UNAVAILABLE',
        boxPos: this.box.node.active ? { x: this.box.node.worldPosition.x,
          y: this.box.node.worldPosition.y, z: this.box.node.worldPosition.z } : null,
        platformPos: this.platform.node.active ? { x: this.platform.node.worldPosition.x,
          y: this.platform.node.worldPosition.y, z: this.platform.node.worldPosition.z } : null,
        boxVel: this.box.node.active ? (() => { const v = new Vec3();
          this.box.rb.getLinearVelocity(v); return { x: v.x, y: v.y, z: v.z }; })() : null,
        platformVel: this.platform.node.active ? (() => { const v = new Vec3();
          this.platform.rb.getLinearVelocity(v); return { x: v.x, y: v.y, z: v.z }; })() : null,
        platformProfileVel: platProfileVel,
        platformVelStepStart,
        relX: this.platform.node.active ? posSynced.x - this.platform.node.worldPosition.x : null,
        contacts: 'UNAVAILABLE',
        supportId: this.supportTracker.supportId,
        supportSource: this.supportTracker.source,
        supportVel: { ...this.supportVel }, supportVelStep: this.supportVelStep,
        ...(this.lastGuardSample ?? {}),
        // R5 relVel redefined: charVel - platformVel (same-step readback)
        relVel: this.platform.node.active ? (() => { const v = new Vec3();
          this.platform.rb.getLinearVelocity(v);
          return { x: s2.x - v.x, z: s2.z - v.z }; })() : null,
        platformProfileVelVec: job.test.setup.platform
          ? (job.test.setup.platform.axis === 'x'
            ? { x: platProfileVel ?? 0, y: 0, z: 0 }
            : { x: 0, y: platProfileVel ?? 0, z: 0 }) : null,
        pseudoVel: this.platform.node.active && platProfileVel !== null
          ? pseudoVelocity(this.rbVel3(this.platform.rb),
            job.test.setup.platform?.axis === 'x'
              ? { x: platProfileVel, y: 0, z: 0 }
              : { x: 0, y: platProfileVel, z: 0 }).vec : null,
        pseudoVelMax: this.platform.node.active && platProfileVel !== null
          ? pseudoVelocity(this.rbVel3(this.platform.rb),
            job.test.setup.platform?.axis === 'x'
              ? { x: platProfileVel, y: 0, z: 0 }
              : { x: 0, y: platProfileVel, z: 0 }).maxAbs : null,
        contactGap: this.supportInfo.contactGap,
        supportEvidence: this.supportInfo.evidence,
        phase: 'formal',
        jumpInput: !!input.jump, jumpDeliveredStep: this.aJumpDeliveredStep, jumpRenderAppliedStep: this.aJumpRenderAppliedStep,
        leaveState: this.supportTracker.supportId ? 'supported'
          : this.platform.node.active && (this.supportInfo.contactGap ?? 1) > 0.02
            ? 'airborne' : 'ground',
        heightAbovePlatform: this.platform.node.active
          ? posSynced.y - (this.platform.node.worldPosition.y + 0.2) : null,
        relDrift: this.platform.node.active
          ? (posSynced.x - this.platform.node.worldPosition.x) : null });
      else if (job.l1.recorderMode === 'light')
        this.lightSampler.push(this.step, posSynced, s2);
      else if (job.l1.recorderMode === 'off')
        this.offStepCount++; // counts only, no trajectory retained
    }
    this.drainTransitions();
    this.recordRow(input, grounded);
    return true;
  }

  private recordRow(input: InputSignal, grounded: boolean): void {
    const pos = this.char.worldPosition;
    let penMm = 0;
    if (this.wallPlane) {
      penMm = penetrationDepth(pos, FIXED.capsuleRadius, this.wallPlane) * 1000;
      if (penMm > this.maxPenetrationMm) this.maxPenetrationMm = penMm;
      if (this.prevPos && segmentCrossesWall(this.prevPos, pos, this.wallPlane))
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
      state, grounded, contacts: 'UNAVAILABLE',
      boxPos: this.box.node.active ? v3s(this.box.node.worldPosition) : '',
      boxVel: this.box.node.active ? v3s(boxVel) : '',
      boxType: this.box.node.active ? this.box.mode : 'NONE',
      boxMass: this.box.node.active ? this.box.mass : 0,
      platformPos: this.platform.node.active ? v3s(this.platform.node.worldPosition) : '',
      platformVel: this.platform.node.active ? v3s(platVel) : '',
      relToPlatform: this.platform.node.active ? v3s(new Vec3(
        pos.x - this.platform.node.worldPosition.x,
        pos.y - this.platform.node.worldPosition.y,
        pos.z - this.platform.node.worldPosition.z)) : '',
      penetrationMm: penMm,
    });
  }
}
