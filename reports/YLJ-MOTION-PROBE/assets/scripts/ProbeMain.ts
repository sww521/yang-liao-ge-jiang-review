// YLJ-MOTION-PROBE-002-R2.1.4 independent physics diagnostic probe (Creator adapter).
// Baseline plan R1.2 3cf68d98. Isolation: no YLJ-001/YLJ-006/fixture/B1/B2
// references, no architecture selection, no formal gameplay.
// Standby gate: nothing auto-runs. Keys 1/2/3/4 select P1..P4, 0 all,
// Enter start, X abort (keeps data, marks ABORTED), B batch export JSONL,
// M summary. E3 requires separate user authorization; this file alone is E2.
// Creation modes (honest label): preset = scene node exists before first
// frame, components added in onLoad, single-use; runtime = node+components
// created at run start. True editor-serialized RigidBody preset is
// UNVERIFIED (no verified serialization sample), not faked here.
// Only public API used; no private/internal physics handles. Unverified
// APIs (wakeUp/isAwake/clearState/syncPositionToPhysics/raycast) NOT used.
import { _decorator, Component, Node, Vec3, RigidBody, BoxCollider,
  PhysicsSystem, ERigidBodyType, input, Input, EventKeyboard, KeyCode,
  director, sys } from 'cc';
import { buildMatrix, judgeRunV2, evidenceOfV2, contrastSummary, snap, dist,
  RunLifecycle, FIXED, paramKeyOf, validateInitEvents, validatePositionEvidence, finalRunGate, plannedWorldPosition } from './ProbeCore';
import type { RunDef, RunSummary, CellId, ApiEvidence, InitEvent, PosRead, LocalTRS, PositionReads } from './ProbeCore';
const { ccclass } = _decorator;
const GROUP_BODY = 2, GROUP_GROUND = 1;

@ccclass('ProbeMain')
export class ProbeMain extends Component {
  private presetPool: Node[] = [];
  private queue: RunDef[] = []; private job: RunDef | null = null;
  private selected: CellId[] = ['P1', 'P2', 'P3', 'P4'];
  private phase: 'standby' | 'running' | 'done' = 'standby';
  private body: Node | null = null; private rb: RigidBody | null = null;
  private ground: Node | null = null;
  private stepIdx = 0; private renderFrame = 0; private manualCalls = 0;
  private rows: string[] = []; private summaries: RunSummary[] = [];
  private contactEvents = 0; private apiLog: any = null;
  private velBefore: any = { x: 0, y: 0, z: 0 };
  private frameMs: number[] = []; private beforeCount = 0; private afterCount = 0;
  private pendingT2: any = null; private runStartPos: any = null;
  private aborted = false;
  private lifecycle: RunLifecycle | null = null;
  private apiEvidence: ApiEvidence = { attempted: false, succeeded: false, error: null };
  private latestRecordedPreContactVelY: number | null = null;
  private preContactSampleFrame: number | null = null;
  private preContactSamplePhase: string | null = null;
  private preContactSampleSeq: number | null = null;
  private contactEventFrame: number | null = null;
  private contactEventSeq: number | null = null;
  private lastSampleMeta: { velY: number; frame: number; phase: string;
    seq: number } | null = null; private sampleSeq = 0;
  private initEvents: InitEvent[] = []; private initSeq = 0;
  private presetEvents = new Map<Node, InitEvent[]>();
  private posBefore: PosRead | null = null;
  private posAfter: PosRead | null = null;
  private localBefore: PosRead | null = null;
  private localAfter: PosRead | null = null;
  private worldPrePhysics: PosRead | null = null;
  private parentChain: LocalTRS[] | null = null;
  private contactEventVelY: number | null = null;
  private firstContactEventIndex: number | null = null;
  private firstContactCallbackIndex: number | null = null;
  private lastSampleVelY: number | null = null;
  private velSamplesY: number[] = []; private manualCallParams: any[] = [];
  private timing: any = {}; private paramKey = '';

  onLoad(): void {
    // Preset pool: scene nodes PresetBody0..N created in scene file.
    for (const child of [...(this.node.parent?.children ?? [])]) {
      if (child.name.startsWith('PresetBody')) {
        // R2.1.1-01 record real preset lifecycle as it happens
        const ev: InitEvent[] = [];
        const rec = (event: string) => ev.push({ seq: ev.length, event,
          timestampMs: Date.now() });
        rec('preset-node-loaded');
        this.attachBody(child, false, rec); this.presetPool.push(child);
        this.presetEvents.set(child, ev);
      }
    }
    try {
      director.on('BEFORE_PHYSICS' as any, () => { this.beforeCount++; }, this);
      director.on('AFTER_PHYSICS' as any, () => {
        this.afterCount++;
        // R1-01: AUTO advances only here, bound to active runKey; stale
        // events from a finished/previous run are ignored by lifecycle.
        if (this.job?.mode === 'AUTO' && this.lifecycle
          && this.lifecycle.onAfterPhysics(this.job.runKey)) {
          this.stepIdx = this.lifecycle.physicsSteps;
          if (this.timing.firstSimAtFrame == null)
            this.timing.firstSimAtFrame = this.renderFrame;
          this.sample('T1-after-physics');
          if (this.lifecycle.targetReached) this.pendingT2 = true;
        }
      }, this);
    } catch (e) { console.log('[PROBE] BEFORE/AFTER subscribe failed UNVERIFIED ' + e); }
    input.on(Input.EventType.KEY_DOWN, this.onKey, this);
    console.log(`[PROBE] STANDBY presetPool=${this.presetPool.length} ` +
      'nothing auto-runs. 1/2/3/4 select P1..P4, 0 all, Enter START ' +
      '(E3 authorization required), X abort, B export, M summary.');
  }
  private attachBody(n: Node, active: boolean, rec?: (e: string) => void): RigidBody {
    const col = n.addComponent(BoxCollider); rec?.(rec && this.presetEvents !== undefined && n.name.startsWith('PresetBody') ? 'onload-add-collider' : 'add-collider');
    col.size = new Vec3(FIXED.bodySize, FIXED.bodySize, FIXED.bodySize);
    try { col.setGroup(GROUP_BODY); col.setMask(GROUP_GROUND | GROUP_BODY); } catch (e) { /* recorded */ }
    const rb = n.addComponent(RigidBody); rec?.(n.name.startsWith('PresetBody') ? 'onload-add-rigidbody' : 'add-rigidbody');
    rb.type = ERigidBodyType.DYNAMIC; rb.mass = FIXED.mass;
    rb.linearDamping = FIXED.linearDamping; rb.angularDamping = FIXED.angularDamping;
    rb.angularFactor = new Vec3(0, 0, 0); rb.useGravity = true;
    try { (rb as any).allowSleep = false; } catch (e) { /* UNVERIFIED */ }
    col.on('onCollisionEnter', () => {
      if (this.body !== n || !this.job) return; // only active run body
      this.contactEvents++;
      if (this.firstContactEventIndex == null) {
        // R2-04: event velocity is NOT pre-contact velocity.
        this.contactEventVelY = this.readVel().y;
        // R2.1-03 latest recorded sample, not exact pre-step velocity.
        this.latestRecordedPreContactVelY = this.lastSampleMeta?.velY ?? null;
        this.preContactSampleFrame = this.lastSampleMeta?.frame ?? null;
        this.preContactSamplePhase = this.lastSampleMeta?.phase ?? null;
        this.preContactSampleSeq = this.lastSampleMeta?.seq ?? null;
        this.contactEventFrame = this.renderFrame;
        this.contactEventSeq = ++this.sampleSeq; // R2.1.1-04 same counter as samples
        this.firstContactEventIndex = this.contactEvents;
        this.firstContactCallbackIndex = this.afterCount;
      } });
    n.active = active;
    return rb;
  }
  private onKey(e: EventKeyboard): void {
    const map: Record<number, CellId> = { [KeyCode.DIGIT_1]: 'P1',
      [KeyCode.DIGIT_2]: 'P2', [KeyCode.DIGIT_3]: 'P3', [KeyCode.DIGIT_4]: 'P4' };
    if (map[e.keyCode]) { this.selected = [map[e.keyCode]]; console.log('[PROBE] selected ' + this.selected); }
    else if (e.keyCode === KeyCode.DIGIT_0) { this.selected = ['P1', 'P2', 'P3', 'P4']; }
    else if (e.keyCode === KeyCode.ENTER) this.start();
    else if (e.keyCode === KeyCode.KEY_X) this.abort();
    else if (e.keyCode === KeyCode.KEY_B) this.exportBatch();
    else if (e.keyCode === KeyCode.KEY_M) this.summary();
  }
  private start(): void {
    if (this.phase === 'running') return;
    this.queue = buildMatrix(3).filter(r => this.selected.includes(r.cell));
    this.summaries = []; this.rows = []; this.aborted = false;
    this.phase = 'running';
    console.log(`[PROBE] START runs=${this.queue.length} cells=${this.selected.join('/')}`);
    this.nextRun();
  }
  private abort(): void {
    this.aborted = true; this.queue = [];
    if (this.job) this.finishRun(false);
    this.phase = 'standby';
    console.log('[PROBE] ABORTED data kept, press B export / M summary');
  }
  private ps(): any { return PhysicsSystem.instance as any; }
  private nextRun(): void {
    const job = this.queue.shift();
    if (!job) { this.phase = 'done'; this.summary();
      console.log('[PROBE] DONE press B export'); return; }
    this.job = job; this.stepIdx = 0; this.manualCalls = 0;
    this.contactEvents = 0; this.frameMs = []; this.pendingT2 = null;
    this.latestRecordedPreContactVelY = null; this.contactEventVelY = null;
    this.preContactSampleFrame = null; this.preContactSamplePhase = null;
    this.preContactSampleSeq = null; this.contactEventFrame = null;
    this.contactEventSeq = null; this.lastSampleMeta = null;
    this.initEvents = []; this.posBefore = null; this.posAfter = null;
    this.localBefore = null; this.localAfter = null; this.worldPrePhysics = null; this.parentChain = null;
    this.firstContactEventIndex = null; this.firstContactCallbackIndex = null;
    this.lastSampleVelY = null;
    this.velSamplesY = []; this.manualCallParams = [];
    this.lifecycle = new RunLifecycle(job.runKey, job.mode, job.durationSteps);
    this.timing = { runKey: job.runKey, creation: job.creation,
      componentCreatedAtFrame: job.creation.startsWith('preset')
        ? 'onLoad(preset-node)' : this.renderFrame,
      enabledAtFrame: this.renderFrame, firstSampleAtFrame: null,
      firstSimAtFrame: null };
    const ps = this.ps();
    if (ps) {
      ps.autoSimulation = job.mode === 'AUTO';
      ps.fixedTimeStep = FIXED.fixedTimeStep;
      try { ps.gravity = new Vec3(0, job.gravityY, 0); } catch (e) { /* recorded */ }
    }
    // body: preset single-use from pool, else runtime-created now
    if (job.creation.startsWith('preset')) {
      this.body = this.presetPool.shift() ?? null;
      if (!this.body) { console.log(`[PROBE] BLOCKED ${job.runKey} preset pool exhausted`);
        this.summaries.push({ runKey: job.runKey, cell: job.cell, mode: job.mode,
          exp: job.exp, repeat: job.repeat, creation: job.creation,
          verdict: 'BLOCKED', rawVerdict: 'BLOCKED', initVerdict: 'UNVERIFIED',
          positionVerdict: 'UNVERIFIED', displacement: 0, contactEvents: 0 });
        this.job = null; this.nextRun(); return; }
      this.rb = this.body.getComponent(RigidBody);
    } else {
      // R2.1-01: offline node, transform first, components next, scene
      // attach then activate last (registration timing itself UNVERIFIED).
      this.body = new Node('RuntimeBody');
      const rec = (event: string) => this.initEvents.push(
        { seq: this.initEvents.length, event, timestampMs: Date.now() });
      rec('create-node');
      this.body.setPosition(job.initialPos.x, job.initialPos.y, job.initialPos.z);
      rec('set-position');
      this.body.setRotationFromEuler(0, 0, 0); rec('set-rotation');
      this.body.setScale(1, 1, 1); rec('set-scale');
      this.rb = this.attachBody(this.body, false, rec);
      this.node.parent?.addChild(this.body); rec('add-to-scene');
    }
    if (job.creation.startsWith('preset')) {
      // R2.1.1-01 truthful: components were added in onLoad BEFORE this
      // transform; recorded events come from onLoad, not rewritten here.
      this.initEvents = [...(this.presetEvents.get(this.body) ?? [])];
      const rec = (event: string) => this.initEvents.push(
        { seq: this.initEvents.length, event, timestampMs: Date.now() });
      this.body.setPosition(job.initialPos.x, job.initialPos.y, job.initialPos.z);
      rec('set-position');
      this.body.setRotationFromEuler(0, 0, 0); rec('set-rotation');
      this.body.setScale(1, 1, 1); rec('set-scale');
    }
    // R2.1.3-01/02: setPosition wrote LOCAL planned pos. Record local
    // readback (node.position) separately from world readback
    // (node.worldPosition); never compare across spaces. Ancestor chain
    // local TRS recorded for planned-world conversion. Activation-time
    // world reads are diagnostics only (matrix may be stale, UNVERIFIED).
    this.parentChain = [];
    for (let a = this.body.parent; a; a = a.parent)
      this.parentChain.push({ position: snap(a.position),
        rotation: { x: a.rotation.x, y: a.rotation.y, z: a.rotation.z, w: a.rotation.w },
        scale: snap(a.scale) });
    const lc = (active: boolean) => ({
      created: true, componentsAdded: true,
      attachedToScene: !!this.body?.parent, active,
      activeInHierarchy: !!this.body?.activeInHierarchy,
      // R2.1.4-02 counts are diagnostics, never sync evidence; no public
      // API proves matrix sync, so syncEvidence stays null (UNVERIFIED).
      afterPhysicsCallbacks: this.afterCount,
      manualStepCalls: this.manualCalls, syncEvidence: null });
    const readPos = (space: 'local' | 'world', phase: string,
        active: boolean): PosRead => ({ value: snap(space === 'world'
          ? this.body!.worldPosition : this.body!.position),
        source: space === 'world' ? 'node.worldPosition' : 'node.position',
        seq: ++this.sampleSeq, phase, isWorld: space === 'world', space,
        timestampMs: Date.now(), lifecycle: lc(active) });
    this.localBefore = readPos('local', 'before-activation', false);
    this.posBefore = readPos('world', 'before-activation', false);
    this.body.active = true;
    this.initEvents.push({ seq: this.initEvents.length, event: 'activate',
      timestampMs: Date.now() });
    this.localAfter = readPos('local', 'after-activation', true);
    this.posAfter = readPos('world', 'after-activation', true);
    this.timing.initEvents = this.initEvents;
    this.timing.initValidation = validateInitEvents(this.initEvents, job.creation);
    this.timing.physicsRegistration = 'UNVERIFIED';
    this.timing.plannedLocalPosition = snap(job.initialPos);
    this.timing.plannedWorldPosition =
      plannedWorldPosition(job.initialPos, this.parentChain);
    this.timing.parentTransformChain = this.parentChain;
    // Preliminary only: after-physics read does not exist yet, cannot PASS.
    this.timing.positionEvidencePreliminary = validatePositionEvidence(
      job.initialPos, this.parentChain, { localBefore: this.localBefore,
        localAfter: this.localAfter, worldBefore: this.posBefore,
        worldAfter: this.posAfter, worldPrePhysics: null,
        worldAfterPhysics: null });
    this.timing.finalTransform = { pos: snap(this.body.worldPosition),
      scale: snap(this.body.worldScale) };
    if (job.ground) {
      this.ground = new Node('ProbeGround');
      this.ground.setPosition(0, -0.5, 0);
      this.ground.setRotationFromEuler(0, 0, 0); this.ground.setScale(1, 1, 1);
      const gc = this.ground.addComponent(BoxCollider);
      gc.size = new Vec3(20, 1, 20);
      try { gc.setGroup(GROUP_GROUND); gc.setMask(GROUP_BODY); } catch (e) { /* recorded */ }
      const grb = this.ground.addComponent(RigidBody);
      grb.type = ERigidBodyType.STATIC; grb.useGravity = false;
      this.node.parent?.addChild(this.ground); this.ground.active = true;
    }
    this.runStartPos = this.timing.plannedWorldPosition ?? this.posAfter?.value ?? snap(job.initialPos);
    this.velBefore = this.readVel();
    this.apiLog = null;
    this.apiEvidence = { attempted: false, succeeded: false, error: null };
    const callApi = (api: string, params: any, fn: () => void, note?: string) => {
      const before = this.readVel();
      this.apiEvidence = { attempted: true, succeeded: false, error: null };
      try { fn(); this.apiEvidence.succeeded = true; }
      catch (e) { this.apiEvidence.error = String(e);
        console.log(`[PROBE] ${api} FAILED A-evidence=false ` + e); }
      this.apiLog = { api, params, note, attempted: true,
        succeeded: this.apiEvidence.succeeded, error: this.apiEvidence.error,
        velBefore: before, velAfter: this.readVel(), atStep: 0 };
    };
    if (this.rb && job.initialVel) callApi('setLinearVelocity', job.initialVel,
      () => this.rb!.setLinearVelocity(new Vec3(job.initialVel!.x, job.initialVel!.y, job.initialVel!.z)));
    if (this.rb && job.impulse) callApi('applyImpulse', job.impulse,
      () => (this.rb as any).applyImpulse(new Vec3(job.impulse!.x, job.impulse!.y, job.impulse!.z)),
      'J=m*dv=15 theory only');
    const params = this.paramSnapshot();
    this.paramKey = paramKeyOf(job.exp, params);
    this.rows.push(JSON.stringify({ kind: 'BEGIN', ...job,
      params, paramKey: this.paramKey, api: this.apiLog,
      creatorVersion: '3.8.6-target', renderFrame: this.renderFrame }));
  }
  private paramSnapshot(): any {
    const ps = this.ps(); const rb: any = this.rb;
    const col: any = this.body?.getComponent(BoxCollider); // R2-03 current body only
    const read = (fn: () => any) => { try { const v = fn();
      return v === undefined ? 'UNVERIFIED' : v; } catch (e) { return 'UNVERIFIED'; } };
    const vec = (v: any) => v && Number.isFinite(v.x) ? snap(v) : 'UNVERIFIED';
    return { mass: read(() => rb?.mass), linearDamping: read(() => rb?.linearDamping),
      angularDamping: read(() => rb?.angularDamping), type: read(() => rb?.type),
      rbEnabled: read(() => rb?.enabled), nodeActive: this.body?.activeInHierarchy,
      colliderType: read(() => col?.constructor?.name),
      colliderSize: vec(read(() => col?.size)),
      colliderEnabled: read(() => col?.enabled),
      colliderGroup: read(() => col?.getGroup ? col.getGroup() : col?.group),
      colliderMask: read(() => col?.getMask ? col.getMask() : col?.mask),
      friction: read(() => col?.friction), restitution: read(() => col?.restitution),
      plannedLocalPosition: this.job ? snap(this.job.initialPos) : 'UNVERIFIED',
      actualLocalPositionBeforeActivation: this.localBefore?.value ?? 'UNVERIFIED',
      actualLocalPositionAfterActivation: this.localAfter?.value ?? 'UNVERIFIED',
      plannedWorldPosition: this.job
        ? plannedWorldPosition(this.job.initialPos, this.parentChain) ?? 'UNVERIFIED'
        : 'UNVERIFIED',
      parentTransformChain: this.parentChain ?? 'UNVERIFIED',
      actualWorldPosBeforeActivation: this.posBefore?.value ?? 'UNVERIFIED',
      actualWorldPosAfterActivation: this.posAfter?.value ?? 'UNVERIFIED',
      worldMatrixValidity: 'UNVERIFIED-no-public-sync-evidence', syncEvidence: null,
      positionEvidence: { localBefore: this.localBefore,
        localAfter: this.localAfter, worldBefore: this.posBefore,
        worldAfter: this.posAfter },
      initEvents: this.initEvents, physicsRegistration: 'UNVERIFIED',
      initialVel: this.job?.initialVel ?? null,
      initialAngularVel: vec(read(() => { const v = new Vec3();
        rb?.getAngularVelocity?.(v); return v; })),
      autoSimulation: read(() => ps?.autoSimulation),
      physicsEngine: read(() => ps?.physicsEngine),
      fixedTimeStep: read(() => ps?.fixedTimeStep),
      maxSubSteps: read(() => ps?.maxSubSteps),
      gravityGlobal: vec(read(() => ps?.gravity)),
      gravityY: this.job?.gravityY, allowSleep: read(() => rb?.allowSleep),
      sleepThreshold: 'UNVERIFIED',
      linearFactor: vec(read(() => rb?.linearFactor)),
      angularFactor: vec(read(() => rb?.angularFactor)),
      useGravity: read(() => rb?.useGravity),
      impulse: this.job?.impulse ?? null,
      initialRotation: vec(read(() => this.body?.eulerAngles)),
      initialScale: vec(read(() => this.body?.scale)),
      colliderCenter: vec(read(() => col?.center)),
      parentTransform: this.parentChain ?? 'UNVERIFIED',
      fieldSources: 'public API read at BEGIN; unreadable=UNVERIFIED',
      manualCallParams: 'recorded per step in SAMPLE/END',
      timing: this.timing, creation: this.job?.creation,
      bulletInternalPos: 'UNVERIFIED', registrationState: 'UNVERIFIED' };
  }
  private readVel(): { x: number; y: number; z: number } {
    const v = new Vec3();
    try { this.rb?.getLinearVelocity(v); } catch (e) { /* UNVERIFIED */ }
    return snap(v);
  }
  private sample(phase: string): void {
    if (!this.job || !this.body) return;
    if (this.timing.firstSampleAtFrame == null)
      this.timing.firstSampleAtFrame = this.renderFrame;
    this.velSamplesY.push(this.readVel().y);
    this.lastSampleVelY = this.readVel().y;
    this.lastSampleMeta = { velY: this.lastSampleVelY,
      frame: this.renderFrame, phase, seq: ++this.sampleSeq };
    this.rows.push(JSON.stringify({ kind: 'SAMPLE', runKey: this.job.runKey,
      cell: this.job.cell, mode: this.job.mode, exp: this.job.exp,
      lifecyclePhase: phase, renderFrame: this.renderFrame,
      manualStepCallIndex: this.manualCalls, stepIdx: this.stepIdx,
      afterPhysicsCallbacks: this.lifecycle?.afterPhysicsCallbacks,
      confirmedFixedSteps: this.lifecycle?.confirmedFixedSteps,
      pos: snap(this.body.worldPosition), vel: this.readVel(),
      contactEvents: this.contactEvents,
      beforePhysicsCount: this.beforeCount, afterPhysicsCount: this.afterCount }));
  }
  update(dt: number): void {
    this.renderFrame++;
    if (this.phase !== 'running' || !this.job || !this.body || !this.lifecycle) return;
    this.frameMs.push(dt * 1000);
    this.lifecycle.onRenderFrame(dt * 1000); // dt accumulates nominal duration; callbacks != steps
    // T2 after last T1, then finish: last physics result is recorded first.
    if (this.pendingT2 && this.lifecycle.targetReached) {
      this.sample('T2-next-update'); this.lifecycle.record('T2');
      this.pendingT2 = false;
      if (this.lifecycle.finish()) { this.finishRun(true); return; }
    } else if (this.pendingT2) {
      this.sample('T2-next-update'); this.lifecycle.record('T2');
      this.pendingT2 = false;
    }
    this.sample('T0-before-step'); this.lifecycle.record('T0');
    if (!this.worldPrePhysics) {
      // R2.1.4-01 initial world readback just before first physics step
      // (AUTO: this update precedes postUpdate physics this frame).
      this.worldPrePhysics = { value: snap(this.body.worldPosition),
        source: 'node.worldPosition', seq: ++this.sampleSeq,
        phase: 'pre-physics', isWorld: true, space: 'world',
        timestampMs: Date.now(),
        lifecycle: { created: true, componentsAdded: true,
          attachedToScene: !!this.body.parent, active: this.body.active,
          activeInHierarchy: this.body.activeInHierarchy,
          afterPhysicsCallbacks: this.afterCount,
          manualStepCalls: this.manualCalls, syncEvidence: null } };
    }
    if (this.job.mode === 'AUTO') return; // physics via AFTER_PHYSICS only
    const ps = this.ps();
    if (ps?.autoSimulation !== false)
      console.log('[PROBE] WARNING mode pollution autoSimulation!=false');
    if (this.job.mode === 'MANUAL-2' || this.job.mode === 'MANUAL-3') {
      try { ps.syncSceneToPhysics(); } catch (e) { console.log('[PROBE] syncSceneToPhysics UNVERIFIED ' + e); }
    }
    const args = this.job.mode === 'MANUAL-3'
      ? [FIXED.fixedTimeStep, FIXED.fixedTimeStep, 1] : [FIXED.fixedTimeStep];
    ps.step(...args); this.manualCallParams.push(args);
    this.manualCalls++; this.lifecycle.onManualStep();
    this.stepIdx = this.lifecycle.physicsSteps;
    if (this.timing.firstSimAtFrame == null)
      this.timing.firstSimAtFrame = this.renderFrame;
    if (this.job.mode === 'MANUAL-2' || this.job.mode === 'MANUAL-3') {
      try { ps.emitEvents(); } catch (e) { console.log('[PROBE] emitEvents UNVERIFIED ' + e); }
    }
    this.sample('T1-immediately-after-step');
    this.pendingT2 = true;
  }
  private finishRun(complete: boolean): void {
    if (!this.job || !this.body) return;
    const endPos = snap(this.body.worldPosition);
    const displacement = dist(this.runStartPos, endPos);
    const velEnd = this.readVel();
    const vy = this.velSamplesY;
    const velTrendOk = vy.length >= 4
      ? vy[vy.length - 1] < vy[Math.floor(vy.length / 2)] - 0.5 : null;
    const obs = { complete, startPos: this.runStartPos, endPos, velEnd,
      velTrendOk, contactEvents: this.contactEvents,
      latestRecordedPreContactVelY: this.latestRecordedPreContactVelY,
      preContactSampleFrame: this.preContactSampleFrame,
      preContactSamplePhase: this.preContactSamplePhase,
      preContactSampleSeq: this.preContactSampleSeq,
      contactEventFrame: this.contactEventFrame,
      contactEventSeq: this.contactEventSeq,
      contactEventVelY: this.contactEventVelY,
      contactPostVelY: velEnd.y, contactEndY: endPos.y };
    const rawVerdict = judgeRunV2(this.job.exp, obs);
    // R2.1.2-01/02 final gate: init + full position evidence (incl.
    // after-physics read) decide whether raw PASS is a valid result.
    // R2.1.4-02: afterCount/manualCalls are recorded as diagnostics
    // only; they do NOT prove world-matrix sync. No verified public
    // sync source exists, so syncEvidence=null and position verdict
    // stays UNVERIFIED (honest), gate cannot produce valid PASS.
    const posAfterPhysics: PosRead = { value: endPos,
      source: 'node.worldPosition', seq: ++this.sampleSeq,
      phase: 'after-physics-end', isWorld: true, space: 'world',
      timestampMs: Date.now(),
      lifecycle: { created: true, componentsAdded: true,
        attachedToScene: !!this.body.parent, active: this.body.active,
        activeInHierarchy: this.body.activeInHierarchy,
        afterPhysicsCallbacks: this.afterCount,
        manualStepCalls: this.manualCalls, syncEvidence: null } };
    const initValidation = validateInitEvents(this.initEvents, this.job.creation);
    // R2.1.5-01: this run's real worldPrePhysics readback enters final
    // validation (reset to null in nextRun; missing stays UNVERIFIED).
    const { verdict, positionEvidence } = finalRunGate(
      rawVerdict, initValidation.verdict, this.job.initialPos,
      this.parentChain, {
        localBefore: this.localBefore, localAfter: this.localAfter,
        worldBefore: this.posBefore, worldAfter: this.posAfter,
        worldPrePhysics: this.worldPrePhysics,
        worldAfterPhysics: posAfterPhysics });
    const ev = evidenceOfV2(this.apiEvidence, this.velBefore, velEnd,
      this.job.exp, obs);
    const totalMs = this.frameMs.reduce((a, b) => a + b, 0);
    this.rows.push(JSON.stringify({ kind: complete ? 'END' : 'ABORTED',
      runKey: this.job.runKey, verdict, displacement, endPos,
      contactEvents: this.contactEvents,
      latestRecordedPreContactVelY: this.latestRecordedPreContactVelY,
      preContactSampleFrame: this.preContactSampleFrame,
      preContactSamplePhase: this.preContactSamplePhase,
      preContactSampleSeq: this.preContactSampleSeq,
      contactEventFrame: this.contactEventFrame,
      contactEventSeq: this.contactEventSeq,
      contactEventVelY: this.contactEventVelY, contactPostVelY: velEnd.y,
      firstContactEventIndex: this.firstContactEventIndex,
      firstContactCallbackIndex: this.firstContactCallbackIndex,
      firstContactStep: 'UNVERIFIED',
      actualWorldPosAfterPhysics: posAfterPhysics,
      rawVerdict, initValidation, positionEvidence,
      initEvents: this.initEvents, physicsRegistration: 'UNVERIFIED',
      preContactEvidence: 'latest-recorded-sample; exact pre-step UNVERIFIED',
      velEnd, velTrendOk,
      afterPhysicsCallbacks: this.lifecycle?.afterPhysicsCallbacks,
      confirmedFixedSteps: this.lifecycle?.confirmedFixedSteps,
      elapsedMs: this.lifecycle?.elapsedMs,
      renderFrames: this.lifecycle?.renderFrames,
      manualCallParams: this.manualCallParams, timing: this.timing,
      lifecycleOrderTail: this.lifecycle?.order.slice(-6), evidence: ev,
      manualStepCallHz: totalMs > 0 && this.manualCalls ?
        this.manualCalls / (totalMs / 1000) : 'UNVERIFIED',
      renderFrameRate: totalMs > 0 ? this.frameMs.length / (totalMs / 1000) : 'UNVERIFIED',
      effectivePhysicsStepHz: 'UNVERIFIED' }));
    this.summaries.push({ runKey: this.job.runKey, cell: this.job.cell,
      mode: this.job.mode, exp: this.job.exp, repeat: this.job.repeat,
      creation: this.job.creation, verdict, rawVerdict,
      initVerdict: initValidation.verdict,
      positionVerdict: positionEvidence.verdict, displacement,
      contactEvents: this.contactEvents, paramKey: this.paramKey });
    console.log(`[PROBE] ${complete ? 'END' : 'ABORTED'} ${this.job.runKey} ` +
      `verdict=${verdict} raw=${rawVerdict} init=${initValidation.verdict} pos=${positionEvidence.verdict} displacement=${displacement.toFixed(4)} contacts=${this.contactEvents}`);
    this.body.destroy(); this.body = null; this.rb = null;
    if (this.ground) { this.ground.destroy(); this.ground = null; }
    this.job = null;
    if (!this.aborted && this.phase === 'running') this.nextRun();
  }
  private summary(): void {
    const c = contrastSummary(this.summaries);
    console.log('[PROBE] SUMMARY ' + JSON.stringify({
      runs: this.summaries.length, selectedCells: this.selected,
      scope: c.scope, completeMatrix: c.completeMatrix, missing: c.missing,
      duplicates: c.duplicates, paramMismatch: c.paramMismatch,
      contrastC: c.contrastC, note: c.note, summaries: this.summaries }));
  }
  private exportBatch(): void {
    const jsonl = this.rows.join('\n');
    try { sys.localStorage.setItem('YLJ_MOTION_PROBE_JSONL', jsonl); } catch (e) {
      console.log('[PROBE] STORAGE-WARNING ' + e); }
    console.log('[PROBE] EXPORT-BEGIN\n' + jsonl + '\n[PROBE] EXPORT-END');
  }
}
