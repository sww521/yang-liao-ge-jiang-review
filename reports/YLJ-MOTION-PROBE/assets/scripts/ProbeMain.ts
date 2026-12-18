// YLJ-MOTION-PROBE-002-R3 independent physics diagnostic probe (Creator adapter).
// Baseline plan R1.2 3cf68d98. Isolation: no YLJ-001/YLJ-006/fixture/B1/B2
// references, no architecture selection, no formal gameplay.
// Standby gate: nothing auto-runs. Keys 1/2/3/4 select P1..P4, 0 all,
// Enter start, X abort (keeps data, marks ABORTED), B batch export JSONL,
// M summary. E3 requires separate user authorization; this file alone is E2.
// Creation modes (honest label): preset = inactive scene node, two-phase
// setup at batch start (activate, components, props, readback, deactivate),
// single-use; runtime = node created at run start, joins scene before
// components/props. True editor-serialized RigidBody preset is
// UNVERIFIED (no verified serialization sample), not faked here.
// Only public API used; no private/internal physics handles. Unverified
// APIs (wakeUp/isAwake/clearState/syncPositionToPhysics/raycast) NOT used.
import { _decorator, Component, Node, Vec3, RigidBody, BoxCollider,
  PhysicsSystem, ERigidBodyType, input, Input, EventKeyboard, KeyCode,
  director, Director, sys } from 'cc';
import { buildMatrix, judgeRunV2, evidenceOfV2, contrastSummary, snap, dist,
  RunLifecycle, FIXED, paramKeyOf, validateInitEvents, validatePositionEvidence, finalRunGate, plannedWorldPosition, isRunTimedOut, RUN_TIMEOUT_MS, buildCausalScreening, judgeCausalA, judgeCausalB, filterMath, planCausalStage2, CAUSAL_CELLS, classifyReadback, causalMechanismVerdict, causalStage2Eligible, impulseVelocityEvidence } from './ProbeCore';
import type { RunDef, RunSummary, CellId, ApiEvidence, InitEvent, PosRead, LocalTRS, PositionReads, CausalRunDef, CausalCellId, Verdict } from './ProbeCore';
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
  private subscribed = false; private presetSetupDone = false;
  private presetSetupFailed = false; private lastInitOk = true;
  private lastRequiredPresent = true; private lastConfigMismatches: string[] = [];
  private runStartAfterCount = 0; private runStartBeforeCount = 0;
  private runElapsedMs = 0; private lastProgressMs = 0;
  // 003 causal state (separate from 120-run job; never mixed)
  causalQueue: CausalRunDef[] = []; causalJob: CausalRunDef | null = null;
  causalSummaries: any[] = []; private causalBody: Node | null = null;
  private causalGround: Node | null = null; private causalRb: RigidBody | null = null;
  private causalPresetGround: Node | null = null;
  private causalSteps = 0; private causalContacts = 0;
  private causalGroundContacts = 0; private causalStay = 0;
  private causalMinY = Infinity; private causalStartPos: any = null;
  private causalEvents: any[] = [];
  // Setup evidence split (ruling c454577e): missing required field /
  // init exception strip kinematic eligibility; config mismatch does not.
  private causalSetupEvidence: { requiredFieldsPresent: boolean;
    initError: boolean; configMismatches: string[] } =
    { requiredFieldsPresent: true, initError: false, configMismatches: [] };
  private causalFilterMath: any = null;
  private causalScreeningStarted = false; // C starts screening once/preview
  private causalWait = 0; private causalWrote = false;
  private causalElapsedMs = 0; private causalLastProgressMs = 0;
  private causalSamples: any[] = []; private causalPendingNext = false;
  private causalVelOk = true; private causalStayGround = 0;
  private causalStage2Phase: 'none'|'confirm-done'|'cross-done' = 'none';
  private lastProgressCount = 0; private lastSample: any = null;

  // R3: official Director constants only. First E3 subscribed the wrong
  // string literals, so AUTO never advanced (0/120). Bound handler fields
  // make on/off pairing exact; subscribed flag prevents duplicates.
  private onBeforePhysics = (): void => { this.beforeCount++; };
  private onAfterPhysics = (): void => {
    this.afterCount++;
    if (this.causalJob?.mode === 'AUTO') this.causalAfterPhysics();
    // AUTO advances only here, bound to active runKey; stale events from
    // a finished/previous run are ignored by lifecycle.
    if (this.job?.mode === 'AUTO' && this.lifecycle
      && this.lifecycle.onAfterPhysics(this.job.runKey)) {
      this.stepIdx = this.lifecycle.physicsSteps;
      if (this.timing.firstSimAtFrame == null)
        this.timing.firstSimAtFrame = this.renderFrame;
      this.sample('T1-after-physics');
      if (this.lifecycle.targetReached) this.pendingT2 = true;
    }
  };
  onLoad(): void {
    // Phase 1 only: collect preset nodes. They are inactive in scene;
    // adding components/setting physics props now (component onLoad not
    // yet run) caused the 120 first-E3 red lines. Setup is phase 2 in
    // setupPresetPool(), called when a batch/smoke starts.
    for (const child of [...(this.node.parent?.children ?? [])]) {
      if (child.name.startsWith('PresetBody')) {
        const ev: InitEvent[] = [{ seq: 0, event: 'preset-node-loaded',
          timestampMs: Date.now() }];
        this.presetPool.push(child);
        this.presetEvents.set(child, ev);
      }
    }
    if (!this.subscribed) {
      director.on(Director.EVENT_BEFORE_PHYSICS, this.onBeforePhysics, this);
      director.on(Director.EVENT_AFTER_PHYSICS, this.onAfterPhysics, this);
      this.subscribed = true;
    }
    input.on(Input.EventType.KEY_DOWN, this.onKey, this);
    console.log(`[PROBE] STANDBY presetPool=${this.presetPool.length} ` +
      'nothing auto-runs. E3-only keys: C causal17 (once), V causal-stage2, ' +
      'X abort, B export, M summary. Enter/0/S/digits are ignored+logged.');
  }
  onDestroy(): void {
    if (this.subscribed) {
      director.off(Director.EVENT_BEFORE_PHYSICS, this.onBeforePhysics, this);
      director.off(Director.EVENT_AFTER_PHYSICS, this.onAfterPhysics, this);
      this.subscribed = false;
    }
    input.off(Input.EventType.KEY_DOWN, this.onKey, this);
  }
  // Phase 2 preset setup, once, in the same call stack (no physics step
  // can run between activate and deactivate): activate so component
  // onLoad runs, add components, set props, read back + log, deactivate
  // until the run activates it again. Readback mismatch is logged, never
  // hidden; registration itself stays UNVERIFIED (no public evidence).
  setupPresetPool(): boolean {
    if (this.presetSetupDone) return !this.presetSetupFailed;
    let failures = 0, mismatches = 0;
    for (const child of this.presetPool) {
      const ev = this.presetEvents.get(child) ?? [];
      const rec = (event: string) => ev.push({ seq: ev.length, event,
        timestampMs: Date.now() });
      try {
        child.active = true; rec('activate-for-setup');
        this.attachBody(child, rec);
        if (!this.lastRequiredPresent) failures++;
        mismatches += this.lastConfigMismatches.length;
      } catch (e) { failures++;
        console.log('[PROBE] PRESET-SETUP-ERROR ' + child.name + ' ' + e); }
      child.active = false; rec('deactivate-after-setup');
      this.presetEvents.set(child, ev);
    }
    this.presetSetupDone = true;
    this.presetSetupFailed = failures > 0;
    console.log(`[PROBE] PRESET-SETUP-DONE pool=${this.presetPool.length} ` +
      `failures=${failures} configMismatches=${mismatches}`);
    return !this.presetSetupFailed;
  }
  // Caller MUST have the node active in scene first (preset:
  // activate-for-setup; runtime/ground: addChild first), otherwise the
  // physics components have not run onLoad and prop setters error.
  private attachBody(n: Node, rec?: (e: string) => void, customFilter = true): RigidBody {
    const col = n.addComponent(BoxCollider); rec?.('add-collider');
    const rb = n.addComponent(RigidBody); rec?.('add-rigidbody');
    col.size = new Vec3(FIXED.bodySize, FIXED.bodySize, FIXED.bodySize);
    if (customFilter) { try { col.setGroup(GROUP_BODY); col.setMask(GROUP_GROUND | GROUP_BODY); } catch (e) { /* readback shows it */ } }
    rb.type = ERigidBodyType.DYNAMIC; rb.mass = FIXED.mass;
    rb.linearDamping = FIXED.linearDamping; rb.angularDamping = FIXED.angularDamping;
    rb.angularFactor = new Vec3(0, 0, 0); rb.useGravity = true;
    try { (rb as any).allowSleep = false; } catch (e) { /* readback shows it */ }
    rec?.('set-props');
    const readback = this.readbackBody(n, col, rb, customFilter);
    this.lastInitOk = readback.ok;
    this.lastRequiredPresent = readback.requiredFieldsPresent;
    this.lastConfigMismatches = readback.configMismatches;
    rec?.('readback-props');
    console.log('[PROBE] INIT-READBACK ' + JSON.stringify(readback));
    if (!readback.ok)
      console.log('[PROBE] INIT-READBACK-MISMATCH ' + n.name +
        ' props did not all take effect; see INIT-READBACK above');
    col.on('onCollisionEnter', () => {
      if (this.body !== n || !this.job) return; // only active run body
      this.contactEvents++;
      if (this.firstContactEventIndex == null) {
        this.contactEventVelY = this.readVel().y;
        this.latestRecordedPreContactVelY = this.lastSampleMeta?.velY ?? null;
        this.preContactSampleFrame = this.lastSampleMeta?.frame ?? null;
        this.preContactSamplePhase = this.lastSampleMeta?.phase ?? null;
        this.preContactSampleSeq = this.lastSampleMeta?.seq ?? null;
        this.contactEventFrame = this.renderFrame;
        this.contactEventSeq = ++this.sampleSeq;
        this.firstContactEventIndex = this.contactEvents;
        this.firstContactCallbackIndex = this.afterCount;
      } });
    return rb;
  }
  // Readback field list (task book): collider size/group/mask/enabled,
  // rigidbody type/mass/linearDamping/angularDamping/angularFactor/
  // useGravity/allowSleep/enabled, node activeInHierarchy. ok = every
  // settable field read back equal (allowSleep excluded: UNVERIFIED API,
  // recorded only). This proves prop values, NOT physics registration.
  private readbackBody(n: Node, col: BoxCollider, rb: RigidBody, customFilter = true): any {
    const read = (fn: () => any) => { try { const v = fn();
      return v === undefined ? 'UNVERIFIED' : v; } catch (e) { return 'UNVERIFIED'; } };
    const vec = (v: any) => v && Number.isFinite(v.x) ? snap(v) : 'UNVERIFIED';
    const r: any = { node: n.name, activeInHierarchy: n.activeInHierarchy,
      colliderSize: vec(read(() => col.size)),
      colliderGroup: read(() => col.getGroup()),
      colliderMask: read(() => col.getMask()),
      colliderEnabled: read(() => col.enabled),
      rbType: read(() => rb.type), mass: read(() => rb.mass),
      linearDamping: read(() => rb.linearDamping),
      angularDamping: read(() => rb.angularDamping),
      angularFactor: vec(read(() => rb.angularFactor)),
      useGravity: read(() => rb.useGravity),
      allowSleep: read(() => (rb as any).allowSleep),
      friction: read(() => (col as any).friction),
      restitution: read(() => (col as any).restitution),
      rbEnabled: read(() => rb.enabled),
      physicsRegistration: 'UNVERIFIED' };
    r.ok = r.colliderSize?.x === FIXED.bodySize
      && r.colliderSize?.y === FIXED.bodySize
      && r.colliderSize?.z === FIXED.bodySize
      && (!customFilter || (r.colliderGroup === GROUP_BODY
        && r.colliderMask === (GROUP_GROUND | GROUP_BODY)))
      && r.rbType === ERigidBodyType.DYNAMIC && r.mass === FIXED.mass
      && r.linearDamping === FIXED.linearDamping
      && r.angularDamping === FIXED.angularDamping
      && r.angularFactor?.x === 0 && r.angularFactor?.y === 0
      && r.angularFactor?.z === 0 && r.useGravity === true;
    const cls = classifyReadback(r, {
      'colliderSize.x': FIXED.bodySize, 'colliderSize.y': FIXED.bodySize,
      'colliderSize.z': FIXED.bodySize,
      ...(customFilter ? { colliderGroup: GROUP_BODY,
        colliderMask: GROUP_GROUND | GROUP_BODY } : {}),
      rbType: ERigidBodyType.DYNAMIC, mass: FIXED.mass,
      linearDamping: FIXED.linearDamping,
      angularDamping: FIXED.angularDamping, useGravity: true },
      ['colliderGroup', 'colliderMask']);
    r.requiredFieldsPresent = cls.requiredFieldsPresent;
    r.missingFields = cls.missingFields;
    r.configMismatches = cls.configMismatches;
    return r;
  }
  private onKey(e: EventKeyboard): void {
    // E3-only entry (ruling c454577e): C starts the 17-cell screening
    // once per preview; V stage-2; X/B/M utilities. Legacy 120-run keys
    // (Enter/0/S/1-4) are ignored and logged with frame+keyCode so any
    // unexpected trigger source leaves evidence instead of starting a
    // batch. startLegacyBatch()/startSmoke() remain only as E2 regression targets.
    // NEVER name a method start(): Cocos Component lifecycle calls it
    // automatically on preview, which auto-ran the legacy 120 batch.
    if (e.keyCode === KeyCode.KEY_C) this.startCausal();
    else if (e.keyCode === KeyCode.KEY_V) this.startCausalStage2();
    else if (e.keyCode === KeyCode.KEY_X) this.abort();
    else if (e.keyCode === KeyCode.KEY_B) this.exportBatch();
    else if (e.keyCode === KeyCode.KEY_M) this.summary();
    else console.log('[PROBE] KEY-IGNORED keyCode=' + e.keyCode +
      ' renderFrame=' + this.renderFrame);
  }
  private startLegacyBatch(): void {
    if (this.phase === 'running' || this.causalJob || this.causalPendingNext) return;
    if (!this.setupPresetPool()) {
      console.log('[PROBE] BLOCKED-SETUP preset setup/readback failed; ' +
        'batch not started, export log with B'); return; }
    this.queue = buildMatrix(3).filter(r => this.selected.includes(r.cell));
    const needPreset = this.queue.filter(r =>
      r.creation.startsWith('preset')).length;
    if (needPreset > this.presetPool.length) {
      console.log(`[PROBE] BLOCKED-POOL preset pool ${this.presetPool.length} ` +
        `< needed ${needPreset}; stop preview and re-preview for a full ` +
        'batch (preset bodies are single-use); batch not started');
      this.queue = []; return; }
    this.summaries = []; this.rows = []; this.aborted = false;
    this.phase = 'running';
    console.log(`[PROBE] START runs=${this.queue.length} cells=${this.selected.join('/')}`);
    this.nextRun();
  }
  // Single-run smoke (gate 1): P1 AUTO free-fall only. F proves real
  // movement (gravity, ~5m in 1s); STATIC would not move. Full 120 only
  // after smoke passes and a fresh preview (pool is single-use).
  startSmoke(): void {
    if (this.phase === 'running' || this.causalJob || this.causalPendingNext) return;
    if (!this.setupPresetPool()) {
      console.log('[PROBE] BLOCKED-SETUP preset setup/readback failed; ' +
        'smoke not started, export log with B'); return; }
    this.selected = ['P1'];
    this.queue = buildMatrix(3).filter(r => r.runKey === 'P1-AUTO-F-r1');
    this.summaries = []; this.rows = []; this.aborted = false;
    this.phase = 'running';
    console.log('[PROBE] SMOKE-START runs=1 runKey=P1-AUTO-F-r1');
    this.nextRun();
  }

  // ---- YLJ-MOTION-PROBE-003 causal experiment (frozen 272bc658) ----
  // C = 17-run screening; V = stage-2 confirm/cross per planCausalStage2.
  // E2 wiring only until Creator E3; thresholds frozen in ProbeCore.
  startCausal(): void {
    if (this.causalScreeningStarted) {
      console.log('[PROBE] CAUSAL-START-IGNORED screening already started ' +
        'this preview; re-preview for a clean rerun'); return; }
    if (this.phase === 'running' || this.causalJob || this.causalPendingNext) return;
    if (!this.setupPresetPool()) {
      console.log('[PROBE] BLOCKED-SETUP causal not started'); return; }
    this.causalSummaries = []; this.rows = [];
    this.causalStage2Phase = 'none';
    if (this.presetPool.length < 1) {
      console.log('[PROBE] BLOCKED-POOL causal B5 needs preset body'); return; }
    this.preparePresetGround(); // B4: standby/setup preset, not same-frame
    this.causalScreeningStarted = true;
    this.causalQueue = buildCausalScreening();
    console.log('[PROBE] CAUSAL-START runs=17 A0-A6 B0-B7 B3a-B3b-B3');
    this.causalPendingNext = true; // create in update: unified frame phase
  }
  startCausalStage2(): void {
    if (this.causalJob || this.causalPendingNext || this.phase === 'running')
      return;
    const screen = this.causalSummaries.filter(x => x.stage === 'screen')
      .map(x => ({ cell: x.cell as CausalCellId, verdict: x.verdict,
        eligible: x.stage2Eligible !== false }));
    const winners: CausalCellId[] = [];
    for (const c of CAUSAL_CELLS) {
      if (c === 'A0' || c === 'B0' || c === 'B6') continue;
      const exp = c[0] === 'A' ? 'HVEL' : 'G';
      const all = this.causalSummaries.filter(x => x.cell === c
        && x.exp === exp && (x.stage === 'screen' || x.stage === 'confirm'));
      if (all.length === 3 && all.every(x => x.verdict === 'PASS'
        && x.stage2Eligible !== false))
        winners.push(c); }
    const plan = planCausalStage2(screen, winners);
    const done = new Set(this.causalSummaries.map(x => x.runKey));
    const missingConfirm = plan.runs.filter(r => r.stage === 'confirm'
      && !done.has(r.runKey));
    const runs = missingConfirm.length ? missingConfirm
      : plan.runs.filter(r => r.stage === 'cross' && !done.has(r.runKey));
    console.log('[PROBE] CAUSAL-STAGE2 ' + JSON.stringify(
      { stop: plan.stop, reason: plan.reason, forks: plan.forks, winners,
        queued: runs.map(r => r.runKey) }));
    if (plan.stop || !runs.length) return;
    const needPreset = runs.filter(r => r.cell === 'B5').length;
    if (needPreset > this.presetPool.length) {
      console.log('[PROBE] BLOCKED-POOL causal B5 needs ' + needPreset +
        ' preset bodies, pool=' + this.presetPool.length); return; }
    this.causalQueue = runs; this.causalPendingNext = true;
  }
  private preparePresetGround(): void {
    if (this.causalPresetGround) return;
    const g = new Node('CausalPresetGround');
    g.setPosition(0, -0.5, 0); g.setRotationFromEuler(0, 0, 0);
    g.setScale(1, 1, 1); this.node.parent?.addChild(g);
    this.attachGround(g, true, false);
    g.active = false; this.causalPresetGround = g;
    this.rows.push(JSON.stringify({ kind: 'CAUSAL-PRESET-GROUND-SETUP',
      renderFrame: this.renderFrame }));
  }
  private attachGround(g: Node, customFilter: boolean,
      rbFirst: boolean): any {
    let col: BoxCollider, rb: RigidBody;
    const mkCol = () => { col = g.addComponent(BoxCollider);
      col.size = new Vec3(20, 1, 20);
      if (customFilter) { try { col.setGroup(GROUP_GROUND);
        col.setMask(GROUP_BODY); } catch (e) { /* readback */ } } };
    const mkRb = () => { rb = g.addComponent(RigidBody);
      rb.type = ERigidBodyType.STATIC; rb.useGravity = false; };
    if (rbFirst) { mkRb(); mkCol(); } else { mkCol(); mkRb(); }
    const read = (fn: () => any) => { try { const v = fn();
      return v === undefined ? 'UNVERIFIED' : v; } catch (e) {
      return 'UNVERIFIED'; } };
    const r: any = { node: g.name, colliderSize: snap(col!.size),
      colliderGroup: read(() => col!.getGroup()),
      colliderMask: read(() => col!.getMask()),
      colliderEnabled: read(() => col!.enabled),
      rbType: read(() => rb!.type), rbEnabled: read(() => rb!.enabled),
      useGravity: read(() => rb!.useGravity),
      activeInHierarchy: g.activeInHierarchy,
      worldPosition: snap(g.worldPosition),
      physicsRegistration: 'UNVERIFIED' };
    r.ok = r.colliderSize?.x === 20 && r.colliderSize?.y === 1
      && r.rbType === ERigidBodyType.STATIC && r.useGravity === false
      && (!customFilter || (r.colliderGroup === GROUP_GROUND
        && r.colliderMask === GROUP_BODY));
    const cls = classifyReadback(r, { 'colliderSize.x': 20,
      'colliderSize.y': 1, 'colliderSize.z': 20,
      ...(customFilter ? { colliderGroup: GROUP_GROUND,
        colliderMask: GROUP_BODY } : {}),
      rbType: ERigidBodyType.STATIC, useGravity: false },
      ['colliderGroup', 'colliderMask']);
    r.requiredFieldsPresent = cls.requiredFieldsPresent;
    r.missingFields = cls.missingFields;
    r.configMismatches = cls.configMismatches;
    console.log('[PROBE] INIT-READBACK-GROUND ' + JSON.stringify(r));
    return r;
  }
  private causalRec(event: string): void {
    this.causalEvents.push({ seq: this.causalEvents.length, event,
      renderFrame: this.renderFrame, timestampMs: Date.now() }); }
  private causalWriteVelocity(): void {
    const job = this.causalJob!; if (!this.causalRb || this.causalWrote) return;
    this.causalWrote = true; this.causalRec('write-velocity');
    try {
      if (job.exp === 'HVEL')
        this.causalRb.setLinearVelocity(new Vec3(4, 0, 0));
      else if (job.exp === 'IMPULSE')
        (this.causalRb as any).applyImpulse(new Vec3(15, 0, 0));
    } catch (e) { this.causalSetupEvidence.initError = true;
      console.log('[PROBE] CAUSAL-WRITE-ERROR ' + e); }
  }
  private causalSync(tag: string): void {
    this.causalRec('sync:' + tag);
    try { this.ps().syncSceneToPhysics(); }
    catch (e) { this.causalSetupEvidence.initError = true;
      console.log('[PROBE] CAUSAL-SYNC-ERROR ' + e); } }
  private mergeCausalReadback(prefix: string, readback: any): void {
    if (!readback || readback.requiredFieldsPresent === false)
      this.causalSetupEvidence.requiredFieldsPresent = false;
    for (const f of readback?.configMismatches ?? [])
      this.causalSetupEvidence.configMismatches.push(prefix + '.' + f);
  }
  private nextCausal(): void {
    const job = this.causalQueue.shift();
    if (!job) { console.log('[PROBE] CAUSAL-DONE ' + JSON.stringify(
      { runs: this.causalSummaries.length,
        summaries: this.causalSummaries })); return; }
    this.causalJob = job; this.causalSteps = 0; this.causalContacts = 0;
    this.causalGroundContacts = 0; this.causalStay = 0; this.causalStayGround = 0; this.causalVelOk = true;
    this.causalMinY = Infinity; this.causalEvents = [];
    this.causalSetupEvidence = { requiredFieldsPresent: true,
      initError: false, configMismatches: [] };
    this.causalFilterMath = null;
    this.causalWait = job.cell === 'A6' ? 1 : 0;
    this.causalWrote = false; this.causalElapsedMs = 0;
    this.causalLastProgressMs = 0; this.causalSamples = [];
    const ps = this.ps();
    const gravityY = job.exp === 'G' || job.exp === 'F'
      || (job.group === 'B' && job.exp === 'IMPULSE') ? -10 : 0;
    if (!ps) { this.causalSetupEvidence.requiredFieldsPresent = false;
      this.causalSetupEvidence.initError = true; }
    else { try { ps.autoSimulation = job.mode === 'AUTO';
        ps.fixedTimeStep = FIXED.fixedTimeStep;
        ps.gravity = new Vec3(0, gravityY, 0); }
      catch (e) { this.causalSetupEvidence.initError = true;
        console.log('[PROBE] CAUSAL-PHYSICS-CONFIG-ERROR ' + e); }
      const physCls = classifyReadback({
        autoSimulation: ps.autoSimulation,
        fixedTimeStep: ps.fixedTimeStep, gravityY: ps.gravity?.y },
        { autoSimulation: job.mode === 'AUTO',
          fixedTimeStep: FIXED.fixedTimeStep, gravityY });
      if (!physCls.requiredFieldsPresent)
        this.causalSetupEvidence.requiredFieldsPresent = false;
      for (const f of physCls.configMismatches)
        this.causalSetupEvidence.configMismatches.push('physics.' + f); }
    // B cross keeps the B ground geometry (y=2) for F/IMPULSE and is
    // judged by the frozen B blocking criteria; A F starts at y=5.
    const bodyPos = job.exp === 'F' && job.group === 'A'
      ? { x: 0, y: 5, z: 0 } : { x: 0, y: 2, z: 0 };
    let bodyReadback: any = null, groundReadback: any = null;
    let offlineReadback: any = null;
    const makeGround = () => {
      if (job.cell === 'B4') {
        if (!this.causalPresetGround) {
          this.causalSetupEvidence.requiredFieldsPresent = false;
          this.causalSetupEvidence.initError = true;
          this.causalRec('preset-ground-missing'); }
        this.causalGround = this.causalPresetGround;
        if (this.causalGround) { this.causalGround.active = true;
          this.causalRec('activate-preset-ground');
          const gc = this.causalGround.getComponent(BoxCollider);
          const gr = this.causalGround.getComponent(RigidBody);
          groundReadback = { node: this.causalGround.name,
            colliderGroup: gc?.getGroup?.(), colliderMask: gc?.getMask?.(),
            colliderEnabled: gc?.enabled, rbType: gr?.type,
            rbEnabled: gr?.enabled, useGravity: gr?.useGravity,
            activeInHierarchy: this.causalGround.activeInHierarchy,
            worldPosition: snap(this.causalGround.worldPosition),
            colliderSize: gc ? snap(gc.size) : 'UNVERIFIED',
            physicsRegistration: 'UNVERIFIED',
            ok: !!gc && !!gr && gc.size?.x === 20 && gc.size?.y === 1
              && gr.type === ERigidBodyType.STATIC
              && gr.useGravity === false };
          const cls = classifyReadback(groundReadback, {
            'colliderSize.x': 20, 'colliderSize.y': 1, 'colliderSize.z': 20,
            colliderGroup: GROUP_GROUND, colliderMask: GROUP_BODY,
            rbType: ERigidBodyType.STATIC, useGravity: false });
          groundReadback.requiredFieldsPresent = cls.requiredFieldsPresent;
          groundReadback.missingFields = cls.missingFields;
          groundReadback.configMismatches = cls.configMismatches; }
        this.mergeCausalReadback('ground', groundReadback);
        return; }
      const g = new Node('CausalGround');
      this.causalRec('create-ground');
      g.setPosition(0, -0.5, 0); g.setRotationFromEuler(0, 0, 0);
      g.setScale(1, 1, 1); this.node.parent?.addChild(g);
      this.causalRec('addchild-ground');
      groundReadback = this.attachGround(g,
        !(job.cell === 'B3a' || job.cell === 'B3'), job.cell === 'B7');
      this.causalRec(job.cell === 'B7'
        ? 'ground-rigidbody-then-collider' : 'ground-collider-then-rigidbody');
      this.causalGround = g;
      this.mergeCausalReadback('ground', groundReadback);
    };
    const makeBody = () => {
      if (job.cell === 'B5') {
        this.causalBody = this.presetPool.shift() ?? null;
        if (!this.causalBody) {
          this.causalSetupEvidence.requiredFieldsPresent = false;
          this.causalSetupEvidence.initError = true; return; }
        this.causalBody.setPosition(bodyPos.x, bodyPos.y, bodyPos.z);
        this.causalBody.setRotationFromEuler(0, 0, 0);
        this.causalBody.setScale(1, 1, 1);
        this.causalBody.active = true; this.causalRec('activate-preset-body');
        this.causalRb = this.causalBody.getComponent(RigidBody);
        const bc = this.causalBody.getComponent(BoxCollider);
        bodyReadback = bc && this.causalRb
          ? this.readbackBody(this.causalBody, bc, this.causalRb) : null;
        this.mergeCausalReadback('body', bodyReadback);
        return; }
      const b = new Node('CausalBody');
      this.causalRec('create-body');
      b.setPosition(bodyPos.x, bodyPos.y, bodyPos.z);
      b.setRotationFromEuler(0, 0, 0); b.setScale(1, 1, 1);
      const custom = !(job.cell === 'B3b' || job.cell === 'B3');
      if (job.cell === 'A5') {
        this.causalRb = this.attachBody(b,
          e => this.causalRec(e), custom);
        // Offline (pre-addChild) readback is A5 evidence: merge it so a
        // later in-scene recovery cannot erase mismatch/missing fields.
        offlineReadback = { requiredFieldsPresent: this.lastRequiredPresent,
          configMismatches: [...this.lastConfigMismatches] };
        this.mergeCausalReadback('bodyOffline', offlineReadback);
        this.causalRec('components-before-addchild');
        this.node.parent?.addChild(b); this.causalRec('addchild-body');
        b.active = true; this.causalRec('activate-body');
      } else {
        this.node.parent?.addChild(b); this.causalRec('addchild-body');
        this.causalRb = this.attachBody(b, e => this.causalRec(e), custom);
        b.active = true; this.causalRec('activate-body');
      }
      this.causalBody = b;
      const bc = b.getComponent(BoxCollider);
      bodyReadback = bc && this.causalRb
        ? this.readbackBody(b, bc, this.causalRb, custom) : null;
      this.mergeCausalReadback('body', bodyReadback);
    };
    try {
      if (job.group === 'B' && job.cell === 'B1') { makeGround(); makeBody(); }
      else { makeBody(); if (job.group === 'B') makeGround(); }
    } catch (e) { this.causalSetupEvidence.initError = true;
      this.causalSetupEvidence.requiredFieldsPresent = false;
      this.causalRec('setup-exception');
      console.log('[PROBE] CAUSAL-SETUP-ERROR ' + job.runKey + ' ' + e); }
    if (!this.causalBody || !this.causalRb) {
      this.causalSetupEvidence.requiredFieldsPresent = false;
      this.causalSetupEvidence.initError = true; }
    // contact listeners: body always; B6 also ground + stay (record-only)
    const bc: any = this.causalBody?.getComponent(BoxCollider);
    const jobRef = job, bodyRef = this.causalBody;
    bc?.on?.('onCollisionEnter', () => {
      if (this.causalJob === jobRef && this.causalBody === bodyRef)
        this.causalContacts++; });
    if (job.cell === 'B6') {
      bc?.on?.('onCollisionStay', () => {
        if (this.causalJob === jobRef) this.causalStay++; });
      const gc: any = this.causalGround?.getComponent(BoxCollider);
      const groundRef = this.causalGround;
      gc?.on?.('onCollisionEnter', () => {
        if (this.causalJob === jobRef && this.causalGround === groundRef)
          this.causalGroundContacts++; });
      gc?.on?.('onCollisionStay', () => {
        if (this.causalJob === jobRef) this.causalStayGround++; }); }
    if (job.cell === 'A2') this.causalSync('before-write');
    if ((job.group === 'A' && job.cell !== 'A3' && job.cell !== 'A6')
      || (job.group === 'B' && job.exp === 'IMPULSE'))
      this.causalWriteVelocity();
    if (job.cell === 'A1') this.causalSync('after-write-before-first-step');
    if (job.cell === 'B2') this.causalSync('after-ground-before-first-step');
    this.causalStartPos = this.causalBody
      ? snap(this.causalBody.worldPosition) : bodyPos;
    this.causalMinY = this.causalStartPos.y;
    const fm = this.causalFilterMath = job.group === 'B' ? filterMath(
      bodyReadback?.colliderGroup, bodyReadback?.colliderMask,
      groundReadback?.colliderGroup, groundReadback?.colliderMask) : null;
    this.rows.push(JSON.stringify({ kind: 'CAUSAL-BEGIN', ...job,
      events: this.causalEvents, bodyReadback, groundReadback,
      offlineReadback,
      filterMath: fm, autoSimulation: ps?.autoSimulation,
      gravityReadback: ps?.gravity ? snap(ps.gravity) : 'UNVERIFIED',
      maxSubSteps: ps?.maxSubSteps ?? 'UNVERIFIED',
      creatorVersion: '3.8.6-target', beginRenderFrame: this.renderFrame,
      gravityY, fixedTimeStep: FIXED.fixedTimeStep,
      startPos: this.causalStartPos,
      setupEvidence: this.causalSetupEvidence }));
    console.log(`[PROBE] CAUSAL-BEGIN ${job.runKey} variable=${job.variable}`);
  }
  private causalSample(tag: string): void {
    if (!this.causalJob || !this.causalBody) return;
    const pos = snap(this.causalBody.worldPosition);
    this.causalMinY = Math.min(this.causalMinY, pos.y);
    const v = new Vec3(); let velOk = !!this.causalRb;
    try { this.causalRb?.getLinearVelocity(v); }
    catch (e) { velOk = false; this.causalVelOk = false; }
    if (velOk && ![v.x, v.y, v.z].every(Number.isFinite)) velOk = false;
    const row = { kind: 'CAUSAL-SAMPLE', runKey: this.causalJob.runKey,
      tag, step: this.causalSteps, renderFrame: this.renderFrame,
      pos, velOk, vel: velOk ? snap(v) : null,
      contacts: this.causalContacts,
      groundContacts: this.causalGroundContacts, stay: this.causalStay,
      stayGround: this.causalStayGround, startPos: this.causalStartPos,
      geometricOverlap: this.causalJob.group === 'B'
        ? pos.y - 0.3 < 0 : null };
    if (this.causalSteps <= 5 || this.causalJob.group === 'B')
      this.rows.push(JSON.stringify(row));
    this.causalSamples.push(row);
  }
  private causalAfterPhysics(): void {
    if (!this.causalJob) return;
    this.causalSteps++; this.causalLastProgressMs = this.causalElapsedMs;
    this.causalSample('after-physics');
    if (this.causalElapsedMs >= this.causalJob.steps * 1000 / 60 - 0.001)
      this.finishCausal(true);
  }
  private causalUpdate(dt: number): void {
    const job = this.causalJob!; this.causalElapsedMs += dt * 1000;
    if (isRunTimedOut(this.causalElapsedMs, this.causalLastProgressMs)) {
      console.log('[PROBE] CAUSAL-BLOCKED-TIMEOUT ' + job.runKey);
      this.causalSummaries.push({ ...job, verdict: 'BLOCKED',
        displacement: 0, contacts: this.causalContacts,
        setupEvidence: this.causalSetupEvidence,
        filterMath: this.causalFilterMath,
        mechanismVerdict: 'UNVERIFIED', stage2Eligible: false });
      this.destroyCausal(); this.causalQueue = [];
      console.log('[PROBE] CAUSAL-DONE-BLOCKED press B export'); return; }
    if (job.mode === 'AUTO') return; // advances in AFTER_PHYSICS only
    if (this.causalWait > 0) { this.causalWait--;
      this.causalRec('cross-frame-wait-done');
      this.causalWriteVelocity(); } // fall through: first step same frame
    const ps = this.ps();
    if (!ps) { this.causalSetupEvidence.initError = true;
      this.finishCausal(false); return; }
    this.causalSample('before-step');
    ps.step(FIXED.fixedTimeStep); this.causalSteps++;
    this.causalLastProgressMs = this.causalElapsedMs;
    this.causalRec('step');
    if (job.cell === 'A4') { try { ps.emitEvents();
      this.causalRec('emit-events'); } catch (e) {
      this.causalSetupEvidence.initError = true;
      console.log('[PROBE] CAUSAL-EMIT-ERROR ' + e); } }
    if (job.cell === 'A3' && this.causalSteps === 1)
      this.causalWriteVelocity();
    this.causalSample('after-step');
    if (this.causalSteps >= job.steps) this.finishCausal(true);
  }
  private destroyCausal(): void {
    if (this.causalBody) { this.causalBody.destroy();
      this.causalRec('destroy-body'); }
    if (this.causalGround && this.causalGround !== this.causalPresetGround) {
      this.causalGround.destroy(); this.causalRec('destroy-ground'); }
    if (this.causalGround === this.causalPresetGround
      && this.causalPresetGround) this.causalPresetGround.active = false;
    this.causalBody = null; this.causalGround = null;
    this.causalRb = null; this.causalJob = null;
  }
  private finishCausal(complete: boolean): void {
    const job = this.causalJob!;
    if (!this.causalBody) { // e.g. B5 pool empty: BLOCKED, never hang
      this.causalSummaries.push({ ...job, verdict: 'BLOCKED',
        displacement: 0, contacts: 0,
        setupEvidence: this.causalSetupEvidence });
      this.rows.push(JSON.stringify({ kind: 'CAUSAL-END', ...job,
        verdict: 'BLOCKED', reason: 'body-missing-pool-empty' }));
      console.log('[PROBE] CAUSAL-BLOCKED body-missing ' + job.runKey);
      this.destroyCausal(); this.causalQueue = []; return; }
    const endPos = snap(this.causalBody.worldPosition);
    const displacement = dist(this.causalStartPos, endPos);
    const v = new Vec3(); let velEndOk = !!this.causalRb;
    try { this.causalRb?.getLinearVelocity(v); }
    catch (e) { velEndOk = false; this.causalVelOk = false; }
    if (velEndOk && ![v.x, v.y, v.z].every(Number.isFinite))
      velEndOk = false;
    // B-IMPULSE velocity readability is judged from its early samples
    // (impulseEvidence below), not a blanket any-sample flag; other
    // cells keep the blanket flag. velEnd unreadable => velEndY NaN =>
    // judgeCausalB UNVERIFIED, never a faked 0.
    const evidenceOk = this.causalSetupEvidence.requiredFieldsPresent
      && !this.causalSetupEvidence.initError
      && (job.group === 'B' && job.exp === 'IMPULSE'
        ? true : this.causalVelOk);
    const configMismatch =
      this.causalSetupEvidence.configMismatches.length > 0;
    let verdict: string;
    if (job.cell === 'B6') verdict = 'UNVERIFIED'; // record-only, no PASS/FAIL
    else if (job.group === 'A')
      verdict = judgeCausalA(job.exp as any, displacement, complete,
        evidenceOk, job.cell === 'A5' && configMismatch);
    else verdict = judgeCausalB({ complete, evidenceOk, configMismatch,
      contacts: this.causalContacts, endY: endPos.y,
      velEndY: velEndOk ? v.y : NaN,
      minY: this.causalMinY, displacement });
    // B-IMPULSE: impulse effect must be evidenced by +X velocity in the
    // first CAUSAL-SAMPLEs; final X displacement is auxiliary only and
    // can never prove it alone (E3 re-review ruling 2026-12-18).
    const impulseEvidence = job.group === 'B' && job.exp === 'IMPULSE'
      ? { ...impulseVelocityEvidence(this.causalSamples),
          finalDeltaX: endPos.x - this.causalStartPos.x,
          finalDeltaXRole: 'auxiliary-only' } : null;
    if (impulseEvidence && !impulseEvidence.positiveX)
      verdict = 'UNVERIFIED';
    // Mutual filter arithmetic gates only the mechanism claim, never
    // the kinematic verdict (ruling c454577e).
    const mechanismVerdict = causalMechanismVerdict(job.cell,
      verdict as Verdict, this.causalFilterMath?.mutual ?? null);
    const summary = { ...job, verdict, displacement,
      contacts: this.causalContacts,
      groundContacts: this.causalGroundContacts, stay: this.causalStay,
      stayGround: this.causalStayGround, startPos: this.causalStartPos,
      // AUTO: callbacks are NOT confirmed fixed substeps; nominal
      // duration/steps are targets only (scheme AUTO evidence limit).
      confirmedFixedSteps: job.mode === 'AUTO' ? 'UNVERIFIED' : this.causalSteps,
      callbacks: job.mode === 'AUTO' ? this.causalSteps : null,
      nominalSteps: job.steps,
      nominalDurationMs: job.steps * 1000 / 60,
      fixedTimeStep: FIXED.fixedTimeStep,
      maxSubSteps: this.ps()?.maxSubSteps ?? 'UNVERIFIED',
      endPos, velEnd: velEndOk ? snap(v) : null, velEndOk,
      minY: this.causalMinY,
      progressCount: this.causalSteps,
      setupEvidence: this.causalSetupEvidence, impulseEvidence,
      filterMath: this.causalFilterMath, mechanismVerdict,
      stage2Eligible: causalStage2Eligible(job.cell, verdict as Verdict,
        this.causalFilterMath?.mutual ?? null) };
    this.causalSummaries.push(summary);
    const eventsRef = this.causalEvents;
    this.destroyCausal(); // destroy events recorded before END row
    this.rows.push(JSON.stringify({ kind: 'CAUSAL-END', ...summary,
      events: eventsRef }));
    console.log(`[PROBE] CAUSAL-END ${job.runKey} verdict=${verdict} ` +
      `displacement=${displacement.toFixed(4)} contacts=${this.causalContacts} ` +
      `minY=${this.causalMinY.toFixed(4)}`);
    const baselineStop = job.stage === 'screen'
      && (job.cell === 'A0' || job.cell === 'B0') && verdict !== 'FAIL';
    if (baselineStop) { this.causalQueue = [];
      console.log('[PROBE] CAUSAL-STOP baseline-not-reproduced ' + job.cell + ' verdict=' + verdict);
      return; }
    this.causalPendingNext = true;
  }
  private abort(): void {
    if (this.causalJob || this.causalPendingNext) {
      this.causalQueue = []; this.causalPendingNext = false;
      if (this.causalJob) this.destroyCausal();
      console.log('[PROBE] CAUSAL-ABORTED data kept, press B export');
      return; }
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
    this.runElapsedMs = 0; this.lastProgressMs = 0;
    this.lastProgressCount = this.afterCount; this.lastSample = null;
    this.runStartAfterCount = this.afterCount;
    this.runStartBeforeCount = this.beforeCount;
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
      // R3: join scene (active) BEFORE components/props, same reason as
      // preset two-phase; no physics step runs inside this call stack.
      this.node.parent?.addChild(this.body); rec('add-to-scene');
      this.rb = this.attachBody(this.body, rec);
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
      this.node.parent?.addChild(this.ground); // active before props (R3)
      const gc = this.ground.addComponent(BoxCollider);
      gc.size = new Vec3(20, 1, 20);
      try { gc.setGroup(GROUP_GROUND); gc.setMask(GROUP_BODY); } catch (e) { /* readback */ }
      const grb = this.ground.addComponent(RigidBody);
      grb.type = ERigidBodyType.STATIC; grb.useGravity = false;
      console.log('[PROBE] INIT-READBACK-GROUND ' + JSON.stringify({
        colliderSize: snap(gc.size), rbType: grb.type,
        useGravity: grb.useGravity, activeInHierarchy:
        this.ground.activeInHierarchy, physicsRegistration: 'UNVERIFIED' }));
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
    this.lastSample = { phase, renderFrame: this.renderFrame,
      stepIdx: this.stepIdx, pos: snap(this.body.worldPosition),
      vel: this.readVel(), afterPhysicsCount: this.afterCount,
      beforePhysicsCount: this.beforeCount };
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
    if (this.causalPendingNext && !this.causalJob) {
      this.causalPendingNext = false; this.nextCausal(); return; }
    if (this.causalJob) { this.causalUpdate(dt); return; }
    if (this.phase !== 'running' || !this.job || !this.body || !this.lifecycle) return;
    this.frameMs.push(dt * 1000);
    this.lifecycle.onRenderFrame(dt * 1000); // dt accumulates nominal duration; callbacks != steps
    // R3 timeout guard: progress = after-physics callbacks + manual steps.
    this.runElapsedMs += dt * 1000;
    const progressCount = this.afterCount + this.manualCalls;
    if (progressCount !== this.lastProgressCount) {
      this.lastProgressCount = progressCount;
      this.lastProgressMs = this.runElapsedMs; }
    if (isRunTimedOut(this.runElapsedMs, this.lastProgressMs)) {
      this.timeoutBlocked(); return; }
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
  // No physics progress for >RUN_TIMEOUT_MS: BLOCKED, stop whole batch,
  // keep all rows/log. Never hangs, never fakes a result.
  private timeoutBlocked(): void {
    if (!this.job) return;
    const detail = { kind: 'BLOCKED-TIMEOUT', runKey: this.job.runKey,
      cell: this.job.cell, mode: this.job.mode, exp: this.job.exp,
      timeoutMs: RUN_TIMEOUT_MS, runElapsedMs: Math.round(this.runElapsedMs),
      lastProgressMs: Math.round(this.lastProgressMs),
      beforePhysicsCallbacks: this.beforeCount - this.runStartBeforeCount,
      afterPhysicsCallbacks: this.afterCount - this.runStartAfterCount,
      totalBeforePhysicsCallbacks: this.beforeCount,
      totalAfterPhysicsCallbacks: this.afterCount,
      physicsSteps: this.lifecycle?.physicsSteps ?? 'UNVERIFIED',
      confirmedFixedSteps: this.lifecycle?.confirmedFixedSteps ?? 'UNVERIFIED',
      manualCalls: this.manualCalls, lastSample: this.lastSample,
      initEvents: this.initEvents };
    this.rows.push(JSON.stringify(detail));
    this.summaries.push({ runKey: this.job.runKey, cell: this.job.cell,
      mode: this.job.mode, exp: this.job.exp, repeat: this.job.repeat,
      creation: this.job.creation, verdict: 'BLOCKED',
      rawVerdict: 'BLOCKED', initVerdict: 'UNVERIFIED',
      positionVerdict: 'UNVERIFIED', displacement: 0,
      contactEvents: this.contactEvents, paramKey: this.paramKey });
    console.log('[PROBE] BLOCKED-TIMEOUT ' + JSON.stringify(detail));
    if (this.body) { this.body.destroy(); this.body = null; this.rb = null; }
    if (this.ground) { this.ground.destroy(); this.ground = null; }
    this.job = null; this.queue = []; this.phase = 'done';
    this.summary();
    console.log('[PROBE] DONE-BLOCKED press B export, M summary');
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
