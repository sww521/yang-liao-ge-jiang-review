// YLJ-MOTION-PROBE-002-R3 pure logic (no 'cc' import, E2-testable).
// Plan R1.2 3cf68d98; probe baseline d2c5b680. Evidence A/B/C/D never
// upgrade into each other. Thresholds below are pre-registered (R1-02),
// not to be loosened after seeing results.
export type CellId = 'P1' | 'P2' | 'P3' | 'P4';
export type ModeId = 'AUTO' | 'MANUAL-1' | 'MANUAL-2' | 'MANUAL-3';
export type ExpId = 'STATIC' | 'HVEL' | 'F' | 'G' | 'IMPULSE';
export interface Vec { x: number; y: number; z: number }
export const snap = (v: Vec): Vec => ({ x: v.x, y: v.y, z: v.z });
export const dist = (a: Vec, b: Vec): number =>
  Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

export interface RunDef {
  runKey: string; cell: CellId; mode: ModeId; exp: ExpId; repeat: number;
  creation: 'preset-node-onload-components' | 'runtime-created';
  gravityY: number; durationSteps: number;
  initialPos: Vec; initialVel: Vec | null; impulse: Vec | null;
  ground: boolean;
}
export const FIXED = { fixedTimeStep: 1 / 60, mass: 5, linearDamping: 0,
  angularDamping: 0, gravityFallY: -10, hvel: 4, impulseJ: 15,
  bodySize: 0.6, groundTopY: 0 };
const EXPS: { exp: ExpId; steps: number; gravityY: number; pos: Vec;
  vel: Vec | null; impulse: Vec | null; ground: boolean }[] = [
  { exp: 'STATIC', steps: 30, gravityY: 0, pos: {x:0,y:2,z:0}, vel: null, impulse: null, ground: false },
  { exp: 'HVEL', steps: 180, gravityY: 0, pos: {x:0,y:2,z:0}, vel: {x:4,y:0,z:0}, impulse: null, ground: false },
  { exp: 'F', steps: 60, gravityY: -10, pos: {x:0,y:5,z:0}, vel: null, impulse: null, ground: false },
  { exp: 'G', steps: 120, gravityY: -10, pos: {x:0,y:2,z:0}, vel: null, impulse: null, ground: true },
  { exp: 'IMPULSE', steps: 180, gravityY: 0, pos: {x:0,y:2,z:0}, vel: null, impulse: {x:15,y:0,z:0}, ground: false },
];
export function buildMatrix(repeats = 3): RunDef[] {
  const out: RunDef[] = [];
  const cells: { cell: CellId; modes: ModeId[]; creation: RunDef['creation'] }[] = [
    { cell: 'P1', modes: ['AUTO'], creation: 'preset-node-onload-components' },
    { cell: 'P2', modes: ['MANUAL-1', 'MANUAL-2', 'MANUAL-3'], creation: 'preset-node-onload-components' },
    { cell: 'P3', modes: ['AUTO'], creation: 'runtime-created' },
    { cell: 'P4', modes: ['MANUAL-1', 'MANUAL-2', 'MANUAL-3'], creation: 'runtime-created' },
  ];
  for (const c of cells) for (const mode of c.modes) for (const e of EXPS)
    for (let r = 1; r <= repeats; r++) out.push({
      runKey: `${c.cell}-${mode}-${e.exp}-r${r}`, cell: c.cell, mode, exp: e.exp,
      repeat: r, creation: c.creation, gravityY: e.gravityY,
      durationSteps: e.steps, initialPos: snap(e.pos),
      initialVel: e.vel ? snap(e.vel) : null,
      impulse: e.impulse ? snap(e.impulse) : null, ground: e.ground });
  return out;
}
export function expected(exp: ExpId): { disp: number; tolRatio: number } {
  switch (exp) {
    case 'STATIC': return { disp: 0, tolRatio: 0 };
    case 'HVEL': return { disp: 12, tolRatio: 0.05 };
    case 'F': return { disp: 5, tolRatio: 0.10 };
    case 'G': return { disp: 2 - FIXED.bodySize / 2, tolRatio: 0.15 };
    case 'IMPULSE': return { disp: 9, tolRatio: 0.10 };
  }
}
// R1-02 pre-registered thresholds.
export const THRESHOLDS = {
  staticDriftMax: 0.001, crossAxisMax: 0.1,
  hvelDx: 12, hvelTol: 0.6, hvelVelX: 4, hvelVelTol: 0.4,
  fDy: -5, fTol: 0.5, fVelY: -10, fVelTol: 1.5,
  gEndY: FIXED.groundTopY + FIXED.bodySize / 2, gEndYTol: 0.06,
  gFinalVelYMax: 0.5, gContactVelYMax: -1,
  impulseDx: 9, impulseTol: 0.9, impulseVelX: 3, impulseVelTol: 0.45,
};
export type Verdict = 'PASS' | 'FAIL' | 'BLOCKED' | 'UNVERIFIED';
// R2.1.1-04 allowed pre-contact sample phases (exact enum, no free text).
export const PRE_CONTACT_PHASES = ['T0-before-step',
  'T1-immediately-after-step','T1-after-physics','T2-next-update'] as const;
export interface RunObservation {
  complete: boolean; startPos: Vec; endPos: Vec;
  velEnd?: Vec | null; velTrendOk?: boolean | null;
  contactEvents?: number; contactVelY?: number | null;
  // R2-04: pre = nearest confirmed sample before first contact event,
  // event = velocity read inside onCollisionEnter (NOT pre-contact),
  // post = velocity after contact (end sample).
  // R2.1-03: latest recorded sample before contact event, NOT exact
  // pre-contact physics-step velocity. Gap>1 render frame or missing
  // phase/frame => evidence incomplete => UNVERIFIED.
  latestRecordedPreContactVelY?: number | null;
  preContactSampleFrame?: number | null;
  preContactSamplePhase?: string | null;
  preContactSampleSeq?: number | null;
  contactEventFrame?: number | null;
  contactEventSeq?: number | null;
  contactEventVelY?: number | null;
  contactPostVelY?: number | null;
  contactEndY?: number | null;
}
const finiteVec = (v?: Vec | null): v is Vec =>
  !!v && [v.x, v.y, v.z].every(Number.isFinite);
// Direction+constraint judgement; equal distance in wrong direction FAILs.
// Missing key evidence => UNVERIFIED, never PASS by displacement alone.
export function judgeRunV2(exp: ExpId, o: RunObservation): Verdict {
  if (!o.complete || !finiteVec(o.startPos) || !finiteVec(o.endPos))
    return 'UNVERIFIED';
  const dx = o.endPos.x - o.startPos.x, dy = o.endPos.y - o.startPos.y,
    dz = o.endPos.z - o.startPos.z, T = THRESHOLDS;
  const cross = Math.max(Math.abs(dz), exp === 'F' || exp === 'G'
    ? Math.abs(dx) : Math.abs(dy));
  switch (exp) {
    case 'STATIC':
      return dist(o.startPos, o.endPos) < T.staticDriftMax ? 'PASS' : 'FAIL';
    case 'HVEL':
      if (!finiteVec(o.velEnd)) return 'UNVERIFIED';
      return Math.abs(dx - T.hvelDx) <= T.hvelTol && cross <= T.crossAxisMax
        && Math.abs(o.velEnd.x - T.hvelVelX) <= T.hvelVelTol
        && Math.abs(o.velEnd.y) <= T.hvelVelTol ? 'PASS' : 'FAIL';
    case 'F':
      if (!finiteVec(o.velEnd) || o.velTrendOk == null) return 'UNVERIFIED';
      return Math.abs(dy - T.fDy) <= T.fTol && cross <= T.crossAxisMax
        && Math.abs(o.velEnd.y - T.fVelY) <= T.fVelTol && o.velTrendOk
        ? 'PASS' : 'FAIL';
    case 'G': {
      const pre = o.latestRecordedPreContactVelY ?? null;
      const gap = (o.contactEventFrame != null && o.preContactSampleFrame != null)
        ? o.contactEventFrame - o.preContactSampleFrame : null;
      // R2.1.1-04 seq/phase strict: seqs share ONE counter in ProbeMain,
      // sample must precede contact event; phase must be in enum.
      const seqOk = Number.isInteger(o.preContactSampleSeq)
        && (o.preContactSampleSeq as number) >= 0
        && Number.isInteger(o.contactEventSeq)
        && (o.contactEventSeq as number) > (o.preContactSampleSeq as number);
      const phaseOk = !!o.preContactSamplePhase
        && (PRE_CONTACT_PHASES as readonly string[]).includes(o.preContactSamplePhase);
      if (pre != null && (gap == null || gap < 0 || gap > 1
        || !phaseOk || !seqOk)) return 'UNVERIFIED';
      const post = o.contactPostVelY ?? o.velEnd?.y ?? null;
      if (!finiteVec(o.velEnd) || o.contactEvents == null
        || pre == null || !Number.isFinite(pre)
        || post == null || !Number.isFinite(post))
        return 'UNVERIFIED'; // missing pre-contact evidence: never PASS
      if (o.contactEvents < 1) return 'FAIL'; // no contact evidence
      return Math.abs(o.endPos.y - T.gEndY) <= T.gEndYTol
        && Math.abs(post) <= T.gFinalVelYMax
        && pre <= T.gContactVelYMax
        && Math.abs(dx) <= T.crossAxisMax && Math.abs(dz) <= T.crossAxisMax
        ? 'PASS' : 'FAIL';
    }
    case 'IMPULSE':
      if (!finiteVec(o.velEnd)) return 'UNVERIFIED';
      return Math.abs(dx - T.impulseDx) <= T.impulseTol
        && cross <= T.crossAxisMax
        && Math.abs(o.velEnd.x - T.impulseVelX) <= T.impulseVelTol
        ? 'PASS' : 'FAIL';
  }
}
// Legacy displacement-only judge kept only so old data stays readable;
// new runs must use judgeRunV2. It cannot produce PASS for G/F direction.
export function judgeRun(exp: ExpId, displacement: number,
    complete: boolean): Verdict {
  if (!complete || !Number.isFinite(displacement)) return 'UNVERIFIED';
  const e = expected(exp);
  if (exp === 'STATIC') return displacement < 0.001 ? 'PASS' : 'FAIL';
  return Math.abs(displacement - e.disp) <= e.disp * e.tolRatio ? 'PASS' : 'FAIL';
}
// R1-05: attempt / success / exception are distinct; A only on success.
export interface ApiEvidence { attempted: boolean; succeeded: boolean;
  error: string | null }
export interface Evidence { A_apiCalled: boolean; A_attempted: boolean;
  A_error: string | null; B_velocityChanged: boolean;
  C_effectiveIntegration: 'UNVERIFIED' | 'SUPPORTED-BY-CONTRAST';
  D_nodeMovedAsExpected: boolean }
export function evidenceOfV2(api: ApiEvidence, velBefore: Vec, velAfter: Vec,
    exp: ExpId, obs: RunObservation): Evidence {
  return { A_apiCalled: api.attempted && api.succeeded && !api.error,
    A_attempted: api.attempted, A_error: api.error,
    B_velocityChanged: dist(velBefore, velAfter) > 0.01,
    C_effectiveIntegration: 'UNVERIFIED',
    D_nodeMovedAsExpected: judgeRunV2(exp, obs) === 'PASS' && exp !== 'STATIC' };
}
export function evidenceOf(apiCalled: boolean, velBefore: Vec, velAfter: Vec,
    exp: ExpId, displacement: number, complete: boolean): Evidence {
  return { A_apiCalled: apiCalled, A_attempted: apiCalled, A_error: null,
    B_velocityChanged: dist(velBefore, velAfter) > 0.01,
    C_effectiveIntegration: 'UNVERIFIED',
    D_nodeMovedAsExpected: judgeRun(exp, displacement, complete) === 'PASS' && exp !== 'STATIC' };
}
export interface RunSummary { runKey: string; cell: CellId; mode: ModeId;
  exp: ExpId; repeat?: number; creation?: RunDef['creation'];
  verdict: Verdict; displacement: number; contactEvents: number;
  paramKey?: string;
  // R2.1.2-01 validity gate inputs; missing != PASS (old rows invalid).
  rawVerdict?: Verdict; initVerdict?: Verdict; positionVerdict?: Verdict }
// R2.1.2-01: init/position evidence gate the final verdict. Raw PASS with
// FAIL evidence => FAIL; with UNVERIFIED/BLOCKED/missing => UNVERIFIED.
// Raw non-PASS is never upgraded. Data existing != experiment valid.
export function gateVerdict(raw: Verdict, init?: Verdict | null,
    pos?: Verdict | null): Verdict {
  if (raw !== 'PASS') return raw;
  if (init === 'FAIL' || pos === 'FAIL') return 'FAIL';
  if (init !== 'PASS' || pos !== 'PASS') return 'UNVERIFIED';
  return 'PASS';
}
export const isValidRun = (x: RunSummary): boolean =>
  x.initVerdict === 'PASS' && x.positionVerdict === 'PASS';
// R2-03 paramKey from ALL key physical params. Mode-intrinsic fields
// (autoSimulation, manualCallParams, timing, creation) excluded so AUTO vs
// MANUAL and preset vs runtime remain comparable; everything else included,
// UNVERIFIED values included literally so unreadable != silently equal.
export const PARAM_KEY_FIELDS = ['exp','physicsEngine','impulse',
  'initialRotation','initialScale','colliderCenter','type','mass','rbEnabled',
  'linearDamping','angularDamping','linearFactor','angularFactor',
  'useGravity','allowSleep','sleepThreshold','colliderType','colliderSize',
  'colliderEnabled','colliderGroup','colliderMask','friction','restitution',
  'plannedLocalPosition','actualLocalPositionBeforeActivation','actualLocalPositionAfterActivation','plannedWorldPosition','parentTransformChain','initialVel','initialAngularVel','gravityGlobal','gravityY',
  'fixedTimeStep','maxSubSteps'] as const;
// Field classification (R2.1-02): PARAM_KEY_FIELDS = cross-cell common
// conditions; MODE_DIFF = intentional mode differences excluded from key;
// DIAGNOSTIC_ONLY = recorded, not judged.
export const MODE_DIFF_FIELDS = ['autoSimulation','manualCallParams',
  'creation','timing'] as const;
export const DIAGNOSTIC_ONLY_FIELDS = ['nodeActive','bulletInternalPos',
  'registrationState','initSequence','worldMatrixValidity'] as const;
export function paramKeyOf(exp: ExpId, params: Record<string, unknown>): string {
  const o: Record<string, unknown> = { exp };
  for (const k of PARAM_KEY_FIELDS) if (k !== 'exp')
    o[k] = params[k] === undefined ? 'UNVERIFIED' : params[k];
  return JSON.stringify(o);
}
// R1-04 scheme A: full matrix for contrast; single-cell = local only.
export interface ContrastResult { scope: 'full-matrix' | 'local-only';
  completeMatrix: boolean; missing: string[]; duplicates: string[];
  paramMismatch: string[]; contrastC: Record<string, string>;
  note: string }
const CONTRAST_EXPS: ExpId[] = ['F', 'G', 'HVEL', 'IMPULSE'];
const MODES: ModeId[] = ['AUTO', 'MANUAL-1', 'MANUAL-2', 'MANUAL-3'];
export function contrastSummary(summaries: RunSummary[],
    repeats = 3): ContrastResult {
  // R2-02 strict full matrix: exact expected set P1-P4 x modes x 5 exps x
  // r1..rN, runKey/fields consistent, no dup/missing/impersonation.
  const expectedRuns = buildMatrix(repeats);
  const expByKey = new Map(expectedRuns.map(r => [r.runKey, r]));
  const seen = new Map<string, number>();
  for (const x of summaries) seen.set(x.runKey, (seen.get(x.runKey) ?? 0) + 1);
  const duplicates = [...seen].filter(([, n]) => n > 1).map(([k]) => k);
  const missing: string[] = [], invalid: string[] = [];
  for (const r of expectedRuns) if (!seen.has(r.runKey)) missing.push(r.runKey);
  for (const x of summaries) {
    const r = expByKey.get(x.runKey);
    if (!r) { invalid.push(`${x.runKey}:unknown-runKey`); continue; }
    if (x.cell !== r.cell || x.mode !== r.mode || x.exp !== r.exp
      || x.repeat !== r.repeat || x.creation !== r.creation)
      invalid.push(`${x.runKey}:field-mismatch`);
    if (!x.paramKey) invalid.push(`${x.runKey}:paramKey-missing`);
    if (x.initVerdict !== 'PASS') invalid.push(`${x.runKey}:init-not-pass`);
    if (x.positionVerdict !== 'PASS')
      invalid.push(`${x.runKey}:position-not-pass`);
  }
  const paramMismatch: string[] = [...invalid];
  for (const exp of ['STATIC','HVEL','F','G','IMPULSE'] as ExpId[]) {
    const keys = new Set(summaries.filter(x => x.exp === exp)
      .map(x => x.paramKey).filter(Boolean));
    if (keys.size > 1) paramMismatch.push(`cross-mode/${exp}`);
  }
  const completeMatrix = missing.length === 0 && duplicates.length === 0
    && paramMismatch.length === 0 && summaries.length === expectedRuns.length;
  const out: Record<string, string> = {};
  const passAll = (mode: ModeId, exp: ExpId) => {
    const x = summaries.filter(y => y.mode === mode && y.exp === exp);
    return x.length >= repeats && x.every(y => y.verdict === 'PASS' && isValidRun(y));
  };
  for (const mode of MODES) {
    out[mode] = completeMatrix && CONTRAST_EXPS.every(e =>
      passAll(mode, e) && passAll('AUTO', e))
      ? 'SUPPORTED-BY-CONTRAST' : 'UNVERIFIED';
  }
  return { scope: completeMatrix ? 'full-matrix' : 'local-only',
    completeMatrix, missing, duplicates, paramMismatch, contrastC: out,
    note: completeMatrix ? 'full matrix, contrast valid'
      : 'local only: incomplete/duplicate/invalid/param mismatch; contrast UNVERIFIED' };
}
export function contrastC(summaries: RunSummary[]): Record<string, string> {
  return contrastSummary(summaries).contrastC;
}
// R1-01 lifecycle state machine (pure, E2-testable). AUTO advances only on
// AFTER_PHYSICS bound to the active runKey; render frames never count as
// physics steps. Finish requires target steps + T2 sampled after last T1.
export class RunLifecycle {
  // R2-01: AFTER_PHYSICS fires once per render frame after 0/1/many fixed
  // substeps (3.8.6 postUpdate). Callback count != fixed steps. No public
  // API reads substep count, so AUTO confirmedFixedSteps stays UNVERIFIED.
  // AUTO duration ends on accumulated render dt >= target nominal duration
  // plus a subsequent AFTER_PHYSICS + T2 (observable alternative, labelled).
  afterPhysicsCallbacks = 0; renderFrames = 0; manualCalls = 0;
  elapsedMs = 0; order: string[] = [];
  private t2AfterLastT1 = false; private finished = false;
  private afterCrossing = false;
  runKey: string; mode: ModeId; targetSteps: number;
  constructor(runKey: string, mode: ModeId, targetSteps: number) {
    this.runKey = runKey; this.mode = mode; this.targetSteps = targetSteps; }
  get physicsSteps(): number {
    // MANUAL: confirmed manual step() calls. AUTO: callbacks (NOT steps);
    // kept name for legacy rows, use confirmedFixedSteps for evidence.
    return this.mode === 'AUTO' ? this.afterPhysicsCallbacks : this.manualCalls; }
  get confirmedFixedSteps(): number | 'UNVERIFIED' {
    return this.mode === 'AUTO' ? 'UNVERIFIED' : this.manualCalls; }
  get nominalDurationMs(): number { return this.targetSteps * FIXED.fixedTimeStep * 1000; }
  onRenderFrame(dtMs = 0): void {
    this.renderFrames++; if (dtMs > 0) this.elapsedMs += dtMs; }
  record(phase: 'T0' | 'T1' | 'T2'): void {
    this.order.push(phase);
    if (phase === 'T1') this.t2AfterLastT1 = false;
    if (phase === 'T2' && this.targetReached) this.t2AfterLastT1 = true;
  }
  onAfterPhysics(runKey: string): boolean {
    if (this.finished || runKey !== this.runKey || this.mode !== 'AUTO')
      return false;
    this.afterPhysicsCallbacks++; this.record('T1');
    if (this.elapsedMs >= this.nominalDurationMs - 0.001) this.afterCrossing = true;
    return true;
  }
  onManualStep(): boolean {
    if (this.finished || this.mode === 'AUTO'
      || this.manualCalls >= this.targetSteps) return false;
    this.manualCalls++; this.record('T1'); return true;
  }
  get targetReached(): boolean {
    return this.mode === 'AUTO'
      ? this.afterCrossing && this.elapsedMs >= this.nominalDurationMs - 0.001
      : this.manualCalls >= this.targetSteps; }
  canFinish(): boolean {
    return !this.finished && this.targetReached && this.t2AfterLastT1; }
  finish(): boolean {
    if (!this.canFinish()) return false;
    this.finished = true; this.order.push('END'); return true; }
  get isFinished(): boolean { return this.finished; }
}
// R3 timeout guard: a run with no physics progress (no AFTER_PHYSICS
// callback and no manual step) for over RUN_TIMEOUT_MS is BLOCKED and the
// batch stops, instead of hanging forever (first E3: wrong event name).
export const RUN_TIMEOUT_MS = 3000;
export function isRunTimedOut(elapsedMs: number, lastProgressMs: number,
    limitMs: number = RUN_TIMEOUT_MS): boolean {
  return Number.isFinite(elapsedMs) && Number.isFinite(lastProgressMs)
    && elapsedMs - lastProgressMs > limitMs; }
export function fpsStats(frameMs: number[]): { renderFrameRate: number | 'UNVERIFIED' } {
  if (!frameMs.length) return { renderFrameRate: 'UNVERIFIED' };
  const total = frameMs.reduce((a, b) => a + b, 0);
  return { renderFrameRate: total > 0 ? frameMs.length / (total / 1000) : 'UNVERIFIED' };
}

// R2.1.1-01/02 real init event validation. Events are recorded as they
// actually happen (ProbeMain), never reordered. Preset truth: node loaded
// from scene, onLoad adds Collider then RigidBody, transform set later,
// then activate. Runtime truth: create, transform, components, attach,
// activate. Component add != physics registration; registration moment
// has no public evidence => must stay 'UNVERIFIED', claiming a
// 'physics-registered' event fails validation.
export interface InitEvent { seq: number; event: string;
  timestampMs?: number | null }
// R3 two-phase init (first E3 BLOCKED fix): preset nodes are inactive in
// scene, so components/props are set only after activate-for-setup (engine
// onLoad can run), read back, then deactivated until the run. Runtime node
// joins the scene before components/props for the same reason. Setting
// physics props on a not-yet-onLoad component was the 120-red-line cause.
export const PRESET_INIT_EVENTS = ['preset-node-loaded','activate-for-setup',
  'add-collider','add-rigidbody','set-props','readback-props',
  'deactivate-after-setup','set-position','set-rotation','set-scale',
  'activate'] as const;
export const RUNTIME_INIT_EVENTS = ['create-node','set-position',
  'set-rotation','set-scale','add-to-scene','add-collider','add-rigidbody',
  'set-props','readback-props','activate'] as const;
export function validateInitEvents(events: InitEvent[],
    creation: RunDef['creation']): { verdict: Verdict; reasons: string[] } {
  const reasons: string[] = [];
  const expected: readonly string[] = creation.startsWith('preset')
    ? PRESET_INIT_EVENTS : RUNTIME_INIT_EVENTS;
  const names = events.map(e => e.event);
  for (const e of expected) if (!names.includes(e)) reasons.push(`missing:${e}`);
  for (const e of names) {
    if (names.filter(x => x === e).length > 1) reasons.push(`duplicate:${e}`);
    if (!expected.includes(e)) reasons.push(`unexpected:${e}`);
  }
  // R2.1.2-03: seq must be consecutive integers (no missing/dup/backwards/
  // jump); timestampMs required, finite number, non-decreasing.
  for (let i = 0; i < events.length; i++) {
    const e = events[i];
    if (!Number.isInteger(e.seq) || (e.seq as number) < 0)
      reasons.push('seq-invalid');
    else if (i > 0 && e.seq !== events[i - 1].seq + 1)
      reasons.push('seq-not-consecutive');
    if (typeof e.timestampMs !== 'number' || !Number.isFinite(e.timestampMs))
      reasons.push('timestamp-missing-or-nonfinite');
    else if (i > 0 && typeof events[i - 1].timestampMs === 'number'
      && Number.isFinite(events[i - 1].timestampMs)
      && (e.timestampMs as number) < (events[i - 1].timestampMs as number))
      reasons.push('timestamp-backwards');
    if (typeof e.event !== 'string' || !e.event) reasons.push('event-invalid');
  }
  const idx = (e: string) => names.indexOf(e);
  if (!reasons.length) {
    // exact order for the creation mode; cross-mode order fails here
    if (names.join('|') !== expected.join('|')) reasons.push('order-mismatch');
    if (creation.startsWith('preset')) {
      if (!(idx('activate-for-setup') < idx('add-collider')
        && idx('readback-props') < idx('deactivate-after-setup')
        && idx('deactivate-after-setup') < idx('set-position')))
        reasons.push('preset-two-phase-init-untruthful');
    } else if (!(idx('set-scale') < idx('add-to-scene')
      && idx('add-to-scene') < idx('add-collider')
      && idx('set-props') < idx('readback-props')))
      reasons.push('runtime-scene-before-components-untruthful');
  }
  return { verdict: reasons.length ? 'UNVERIFIED' : 'PASS',
    reasons: [...new Set(reasons)] };
}
// Legacy string-order helper kept for old rows; authoritative check is
// validateInitEvents on real recorded events.
export function validateInitSequence(events: string[]): boolean {
  return validateInitEvents(events.map((event, i) =>
    ({ seq: i, event, timestampMs: i })),
    'runtime-created').verdict === 'PASS';
}
// R2.1.3-01/02 coordinate-space + world-matrix-validity evidence.
// setPosition() writes LOCAL position; worldPosition reads WORLD. They
// must never be compared directly. Planned world = ancestor-chain local
// TRS matrices composed (parent...root) applied to planned local.
// Activation-time world reads may use a stale matrix (inactive/off-tree):
// recorded as diagnostics with matrixValidity UNVERIFIED, never compared.
// R2.1.4: planned world is compared to the pre-physics actual world
// readback, but only verified sync evidence (none in production) can
// support PASS; counts/active/numeric equality alone cannot.
export interface Quat { x: number; y: number; z: number; w: number }
export interface LocalTRS { position: Vec; rotation: Quat; scale: Vec }
export type Mat4 = number[]; // column-major 4x4
export function trsMatrix(t: LocalTRS): Mat4 | null {
  const { position: p, rotation: q, scale: s } = t ?? ({} as LocalTRS);
  if (!finiteVec(p) || !finiteVec(s) || s.x===0 || s.y===0 || s.z===0 || !q
    || ![q.x, q.y, q.z, q.w].every(Number.isFinite)) return null;
  const n = Math.hypot(q.x, q.y, q.z, q.w);
  if (!(n > 0) || Math.abs(n - 1) > 0.01) return null;
  const { x, y, z, w } = { x: q.x / n, y: q.y / n, z: q.z / n, w: q.w / n };
  const r = [
    1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w),
    2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w),
    2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)];
  // column-major, scale applied first: M = T * R * S
  return [r[0] * s.x, r[3] * s.x, r[6] * s.x, 0,
          r[1] * s.y, r[4] * s.y, r[7] * s.y, 0,
          r[2] * s.z, r[5] * s.z, r[8] * s.z, 0,
          p.x, p.y, p.z, 1];
}
export function matMul(a: Mat4, b: Mat4): Mat4 {
  const o = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
    for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return o;
}
export function matPoint(m: Mat4, v: Vec): Vec {
  return { x: m[0] * v.x + m[4] * v.y + m[8] * v.z + m[12],
           y: m[1] * v.x + m[5] * v.y + m[9] * v.z + m[13],
           z: m[2] * v.x + m[6] * v.y + m[10] * v.z + m[14] };
}
// chain[0] = immediate parent ... last = root ancestor. Empty chain means
// node is scene root: local == world, still recorded explicitly.
export function plannedWorldPosition(plannedLocal: Vec,
    chain: LocalTRS[] | null | undefined): Vec | null {
  if (!finiteVec(plannedLocal) || !Array.isArray(chain)) return null;
  let m: Mat4 = [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
  for (let i = chain.length - 1; i >= 0; i--) {
    const t = trsMatrix(chain[i]); if (!t) return null;
    m = matMul(m, t);
  }
  const w = matPoint(m, plannedLocal);
  return finiteVec(w) ? w : null;
}
export interface LifecycleState { created: boolean; componentsAdded: boolean;
  attachedToScene: boolean; active: boolean;
  activeInHierarchy?: boolean;
  // R2.1.4-02 diagnostic counts ONLY: AFTER_PHYSICS callbacks and manual
  // step() calls are event records, never world-matrix sync evidence.
  afterPhysicsCallbacks?: number | null;
  manualStepCalls?: number | null;
  syncEvidence?: SyncEvidence | null }
// R2.1.4-02: the ONLY sync-evidence shape the validator accepts.
// @experimental-unsupported-in-3.8.6: no verified public API/event in
// Creator 3.8.6 proves node world-matrix sync completion, so ProbeMain
// NEVER constructs this (always null); source 'test-mock-only' exists so
// E2 can prove the comparison logic. Production runs therefore stay
// UNVERIFIED until a real sync source is E3-verified and added here.
export interface SyncEvidence { kind: 'verified-transform-sync';
  source: 'test-mock-only'; seq: number; timestampMs: number }
export const SYNC_EVIDENCE_SOURCES = ['test-mock-only'] as const;
export interface PosRead { value: Vec | null; source: string;
  seq: number | null; phase: string | null; isWorld: boolean;
  space?: 'local' | 'world'; timestampMs?: number | null;
  lifecycle?: LifecycleState | null }
export const POS_PHASES = ['before-activation','after-activation',
  'pre-physics','after-physics-end'] as const;
export const POS_SOURCES = ['node.worldPosition', 'node.position'] as const;
export interface PositionReads {
  localBefore: PosRead | null; localAfter: PosRead | null;
  worldBefore: PosRead | null; worldAfter: PosRead | null;
  // R2.1.4-01 initial world readback: captured just before first physics
  // step; this (not the motion end point) is compared to plannedWorld.
  worldPrePhysics: PosRead | null;
  worldAfterPhysics: PosRead | null }
export function validatePositionEvidence(plannedLocal: Vec,
    parentChain: LocalTRS[] | null | undefined, reads: PositionReads,
    tol = 0.001): { verdict: Verdict; reasons: string[];
      plannedWorldPosition: Vec | null; worldMatrixValidity: Verdict;
      worldDelta: Vec | null } {
  const reasons: string[] = [];
  if (!finiteVec(plannedLocal)) reasons.push('planned-local-nonfinite');
  const plannedWorld = plannedWorldPosition(plannedLocal, parentChain);
  if (!plannedWorld) reasons.push('parent-transform-missing-or-invalid');
  // Gemini R2.1.3: non-uniform scale + rotation in ancestor chain creates
  // shear, which TRS nodes/physics cannot represent; flag UNVERIFIED
  // instead of misjudging engine shear loss as a sync bug.
  if (plannedWorld && Array.isArray(parentChain) && parentChain.length) {
    let m: Mat4 = [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
    for (let i = parentChain.length - 1; i >= 0; i--)
      m = matMul(m, trsMatrix(parentChain[i]) as Mat4);
    const col = (c: number) => [m[c*4], m[c*4+1], m[c*4+2]];
    const dot = (a: number[], b: number[]) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
    const norm = (a: number[]) => Math.hypot(a[0], a[1], a[2]);
    const [cx, cy, cz] = [col(0), col(1), col(2)];
    const cos = (a: number[], b: number[]) =>
      Math.abs(dot(a, b)) / (norm(a) * norm(b) || 1);
    if (cos(cx, cy) > 1e-6 || cos(cx, cz) > 1e-6 || cos(cy, cz) > 1e-6)
      reasons.push('transform-shear');
  }
  const check = (r: PosRead | null, phase: string, space: 'local' | 'world',
      comparePlannedLocal: boolean) => {
    if (!r) { reasons.push(`missing:${space}-${phase}`); return; }
    if (!r.value || typeof r.value !== 'object')
      reasons.push(`missing-value:${space}-${phase}`);
    else if (![r.value.x, r.value.y, r.value.z].every(
        v => typeof v === 'number' && Number.isFinite(v)))
      reasons.push(`nonfinite:${space}-${phase}`);
    const wantSource = space === 'world' ? 'node.worldPosition' : 'node.position';
    if (r.source !== wantSource) reasons.push(`source-space-mismatch:${space}-${phase}`);
    if (r.space !== space || r.isWorld !== (space === 'world'))
      reasons.push(`space-mismatch:${space}-${phase}`);
    if (r.phase !== phase) reasons.push(`phase-mismatch:${space}-${phase}`);
    if (!Number.isInteger(r.seq) || (r.seq as number) < 0)
      reasons.push(`seq-invalid:${space}-${phase}`);
    if (typeof r.timestampMs !== 'number' || !Number.isFinite(r.timestampMs))
      reasons.push(`timestamp-invalid:${space}-${phase}`);
    // local vs local only; world reads are NEVER compared to planned local
    if (comparePlannedLocal && finiteVec(plannedLocal) && finiteVec(r.value)
      && dist(plannedLocal, r.value) > tol)
      reasons.push(`planned-actual-local-mismatch:${phase}`);
  };
  check(reads?.localBefore, 'before-activation', 'local', true);
  check(reads?.localAfter, 'after-activation', 'local', true);
  check(reads?.worldBefore, 'before-activation', 'world', false);
  check(reads?.worldAfter, 'after-activation', 'world', false);
  check(reads?.worldPrePhysics, 'pre-physics', 'world', false);
  check(reads?.worldAfterPhysics, 'after-physics-end', 'world', false);
  // R2.1.4-02 world-matrix validity: ONLY a structurally valid
  // SyncEvidence (see type note; production never produces one) plus a
  // complete attached/active lifecycle verifies the matrix. Callback
  // counts, step() counts, active flags, addComponent/addChild and
  // numeric equality are NOT sync evidence.
  const pre = reads?.worldPrePhysics, lc = pre?.lifecycle;
  const se = lc?.syncEvidence ?? null;
  let syncOk = false;
  if (!lc) reasons.push('world-lifecycle-missing');
  else {
    if (!lc.created || !lc.componentsAdded) reasons.push('world-lifecycle-incomplete');
    if (!lc.attachedToScene) reasons.push('world-not-attached');
    if (!lc.active) reasons.push('world-not-active');
    if (lc.activeInHierarchy !== true) reasons.push('world-not-active-in-hierarchy');
    if (!se) reasons.push('world-sync-evidence-missing');
    else {
      if (se.kind !== 'verified-transform-sync')
        reasons.push('world-sync-kind-invalid');
      if (!(SYNC_EVIDENCE_SOURCES as readonly string[]).includes(se.source))
        reasons.push('world-sync-source-unverified');
      if (!Number.isInteger(se.seq) || se.seq < 0)
        reasons.push('world-sync-seq-invalid');
      if (typeof se.timestampMs !== 'number' || !Number.isFinite(se.timestampMs))
        reasons.push('world-sync-timestamp-invalid');
      // sync must precede the read it vouches for (Gemini R2.1.4)
      if (Number.isInteger(se.seq) && Number.isInteger(pre?.seq)
        && se.seq > (pre?.seq as number))
        reasons.push('world-sync-after-read');
      if (typeof se.timestampMs === 'number' && Number.isFinite(se.timestampMs)
        && typeof pre?.timestampMs === 'number'
        && Number.isFinite(pre.timestampMs)
        && se.timestampMs > pre.timestampMs)
        reasons.push('world-sync-timestamp-after-read');
      syncOk = !reasons.some(r => r.startsWith('world-'))
        && !reasons.includes('transform-shear');
    }
  }
  const worldMatrixValidity: Verdict = syncOk ? 'PASS' : 'UNVERIFIED';
  // R2.1.4-01 planned WORLD vs actual WORLD (pre-physics readback),
  // per-axis tolerance. With verified sync a mismatch is FAIL; without
  // it the readback may be stale, so mismatch is UNVERIFIED, never PASS.
  let worldDelta: Vec | null = null;
  if (plannedWorld && finiteVec(pre?.value)) {
    worldDelta = { x: pre.value.x - plannedWorld.x,
      y: pre.value.y - plannedWorld.y, z: pre.value.z - plannedWorld.z };
    const within = [worldDelta.x, worldDelta.y, worldDelta.z]
      .every(v => Number.isFinite(v) && Math.abs(v) <= tol);
    if (!within) reasons.push(syncOk
      ? 'planned-actual-world-mismatch'
      : 'world-mismatch-sync-unverified');
  }
  const seqs = [reads?.localBefore?.seq, reads?.worldBefore?.seq,
    reads?.localAfter?.seq, reads?.worldAfter?.seq, pre?.seq,
    reads?.worldAfterPhysics?.seq];
  if (seqs.every(v => Number.isInteger(v))
    && !seqs.every((v, i) => i === 0 || (v as number) > (seqs[i - 1] as number)))
    reasons.push('seq-not-increasing');
  const ts = [reads?.localBefore?.timestampMs, reads?.worldBefore?.timestampMs,
    reads?.localAfter?.timestampMs, reads?.worldAfter?.timestampMs,
    pre?.timestampMs, reads?.worldAfterPhysics?.timestampMs];
  if (ts.every(v => typeof v === 'number' && Number.isFinite(v))
    && ts.some((v, i) => i > 0 && (v as number) < (ts[i - 1] as number)))
    reasons.push('timestamp-backwards');
  const hard = reasons.some(r => r.startsWith('planned-actual'));
  return { verdict: !reasons.length && worldMatrixValidity === 'PASS'
      ? 'PASS' : hard ? 'FAIL' : 'UNVERIFIED',
    reasons: [...new Set(reasons)], plannedWorldPosition: plannedWorld,
    worldMatrixValidity, worldDelta };
}
// R2.1.5 final-run gate: the exact composition ProbeMain.finishRun uses.
// worldPrePhysics MUST be the run's real pre-physics readback (or null);
// missing stays missing -> UNVERIFIED, never backfilled from planned.
export function finalRunGate(raw: Verdict, initVerdict: Verdict,
    plannedLocal: Vec, parentChain: LocalTRS[] | null | undefined,
    reads: PositionReads): { verdict: Verdict;
      positionEvidence: ReturnType<typeof validatePositionEvidence> } {
  const positionEvidence = validatePositionEvidence(plannedLocal, parentChain, reads);
  return { verdict: gateVerdict(raw, initVerdict, positionEvidence.verdict),
    positionEvidence };
}
// R2.1-04 AUTO substep LOGIC simulator: input substeps/frame are simulated
// truth for counting-relationship tests only, NOT Creator/Bullet evidence.
// One AFTER_PHYSICS callback per render frame regardless of 0/1/many
// substeps; confirmedFixedSteps stays UNVERIFIED (no public read API).
export function simulateAutoFrames(substepsPerFrame: number[]): {
  renderFrames: number; afterPhysicsCallbacks: number;
  simulatedTrueSubsteps: number;
  confirmedFixedSteps: 'UNVERIFIED'; callbacksEqualSubsteps: boolean;
  evidence: 'LOGIC-SIMULATION-ONLY' } {
  const frames = substepsPerFrame.length;
  const total = substepsPerFrame.reduce((a, b) => a + b, 0);
  return { renderFrames: frames, afterPhysicsCallbacks: frames,
    simulatedTrueSubsteps: total, confirmedFixedSteps: 'UNVERIFIED',
    callbacksEqualSubsteps: frames === total,
    evidence: 'LOGIC-SIMULATION-ONLY' };
}

// ---- YLJ-MOTION-PROBE-003 causal cells (frozen scheme 272bc658) ----
// E2 logic only; physical conclusions require Creator E3. Thresholds are
// frozen in scheme §6 and must not be loosened after seeing results.
export type CausalCellId = 'A0'|'A1'|'A2'|'A3'|'A4'|'A5'|'A6'
  |'B0'|'B1'|'B2'|'B3a'|'B3b'|'B3'|'B4'|'B5'|'B6'|'B7';
export const CAUSAL_CELLS: CausalCellId[] = ['A0','A1','A2','A3','A4','A5',
  'A6','B0','B1','B2','B3a','B3b','B3','B4','B5','B6','B7'];
export interface CausalRunDef { runKey: string; group: 'A'|'B';
  cell: CausalCellId; variable: string; exp: 'HVEL'|'G'|'F'|'IMPULSE';
  mode: 'MANUAL'|'AUTO'; steps: number; repeat: number;
  stage: 'screen'|'confirm'|'cross';
  conclusionBoundary: 'mechanism'|'combination-only'|'path-only'|'record-only' }
const CAUSAL_VAR: Record<CausalCellId, string> = {
  A0:'baseline-r3-p4-manual1', A1:'sync-once-after-write-before-first-step',
  A2:'sync-once-before-write', A3:'write-velocity-after-first-step',
  A4:'emit-events-after-each-step-no-sync',
  A5:'components-before-addchild', A6:'cross-one-render-frame',
  B0:'baseline-r3-p3-auto-g', B1:'ground-created-before-body',
  B2:'sync-once-after-ground', B3a:'ground-default-filter-only',
  B3b:'body-default-filter-only', B3:'both-default-filter-combination',
  B4:'ground-preset-lifecycle-path', B5:'preset-body',
  B6:'record-only-dual-listeners', B7:'ground-rigidbody-before-collider' };
const causalDef = (cell: CausalCellId, exp: CausalRunDef['exp'],
    repeat: number, stage: CausalRunDef['stage']): CausalRunDef => ({
  runKey: `CAUSAL-${cell}-${exp}-r${repeat}`, group: cell[0] as 'A'|'B',
  cell, variable: CAUSAL_VAR[cell], exp,
  mode: cell[0] === 'A' ? 'MANUAL' : 'AUTO',
  steps: exp === 'HVEL' || exp === 'IMPULSE' ? 180 : exp === 'F' ? 60 : 120,
  repeat, stage,
  conclusionBoundary: cell === 'B3' ? 'combination-only'
    : cell === 'B4' ? 'path-only' : cell === 'B6' ? 'record-only'
    : 'mechanism' });
export function buildCausalScreening(): CausalRunDef[] {
  return CAUSAL_CELLS.map(c => causalDef(c, c[0] === 'A' ? 'HVEL' : 'G', 1, 'screen'));
}
export function judgeCausalA(exp: 'HVEL'|'F'|'IMPULSE', displacement: number,
    complete: boolean, evidenceOk: boolean,
    configMismatch = false): Verdict {
  // A5 pre-registered: offline-component readback mismatch => UNVERIFIED,
  // never PASS. (B cells differ: see judgeCausalB ruling below.)
  if (!complete || !evidenceOk || configMismatch
    || !Number.isFinite(displacement))
    return 'UNVERIFIED';
  const range = exp === 'HVEL' ? [11.5, 12.5]
    : exp === 'F' ? [4.7, 5.4] : [8.5, 9.3];
  if (displacement >= range[0] && displacement <= range[1]) return 'PASS';
  if (displacement < 0.01) return 'FAIL';
  return 'UNVERIFIED';
}
export interface CausalBObs { complete: boolean;
  // evidenceOk = required fields present/readable AND no init exception.
  // configMismatch (readback value != expected, e.g. ground mask wrote 2
  // read 1) is recorded separately and must NOT strip the kinematic
  // verdict (ChatGPT ruling 2026-12-18 on E3 stop report c454577e).
  evidenceOk: boolean; configMismatch?: boolean;
  contacts: number; endY: number; velEndY: number; minY: number;
  displacement: number }
export function judgeCausalB(o: CausalBObs): Verdict {
  if (!o.complete || !o.evidenceOk
    || ![o.contacts, o.endY, o.velEndY, o.minY, o.displacement]
      .every(Number.isFinite)) return 'UNVERIFIED';
  if (o.contacts >= 1 && o.endY >= 0.2 && o.endY <= 0.45
    && Math.abs(o.velEndY) < 0.5 && o.minY > -0.1) return 'PASS';
  if ((o.endY < -1 || o.displacement > 10) && o.minY < -0.3) return 'FAIL';
  return 'UNVERIFIED';
}
// Actual readback values only; defaults are never preset. Non-numeric
// readback => mutual UNVERIFIED, never guessed.
export function filterMath(bodyGroup: unknown, bodyMask: unknown,
    groundGroup: unknown, groundMask: unknown):
    { bodyToGround: boolean|'UNVERIFIED';
      groundToBody: boolean|'UNVERIFIED'; mutual: boolean|'UNVERIFIED' } {
  const nums = [bodyGroup, bodyMask, groundGroup, groundMask];
  if (!nums.every(v => typeof v === 'number' && Number.isFinite(v)))
    return { bodyToGround: 'UNVERIFIED', groundToBody: 'UNVERIFIED',
      mutual: 'UNVERIFIED' };
  const [bg, bm, gg, gm] = nums as number[];
  const bodyToGround = (bg & gm) !== 0, groundToBody = (gg & bm) !== 0;
  return { bodyToGround, groundToBody, mutual: bodyToGround && groundToBody };
}
export interface CausalScreenResult { cell: CausalCellId; verdict: Verdict;
  eligible?: boolean }
// Stage-2 planner (scheme §2/§10): baseline not FAIL stops the batch;
// each fork cell gets its own 2 confirm runs (no sharing); EACH confirmed
// winner mechanism (A or B) gets F and IMPULSE 3 each, separately, never
// stacked. B6 never forks/wins; B3 cross stays combination-only and B4
// cross stays path-only (boundary carried on every run def).
export function planCausalStage2(screen: CausalScreenResult[],
    confirmedWinners: CausalCellId[]):
    { stop: boolean; reason: string; forks: CausalCellId[];
      runs: CausalRunDef[] } {
  const by = new Map(screen.map(x => [x.cell, x.verdict]));
  if (screen.length !== new Set(screen.map(x => x.cell)).size)
    return { stop: true, reason: 'screening-duplicate', forks: [], runs: [] };
  if (by.get('A0') !== 'FAIL' || by.get('B0') !== 'FAIL')
    return { stop: true, reason: 'baseline-not-reproduced', forks: [], runs: [] };
  if (CAUSAL_CELLS.some(c => !by.has(c)))
    return { stop: true, reason: 'screening-incomplete', forks: [], runs: [] };
  const eligible = new Map(screen.map(x => [x.cell, x.eligible]));
  const forks = CAUSAL_CELLS.filter(c =>
    c !== 'A0' && c !== 'B0' && c !== 'B6' && by.get(c) === 'PASS'
    && eligible.get(c) !== false);
  const runs: CausalRunDef[] = [];
  for (const c of forks) for (const r of [2, 3])
    runs.push(causalDef(c, c[0] === 'A' ? 'HVEL' : 'G', r, 'confirm'));
  for (const c of CAUSAL_CELLS) {
    if (!confirmedWinners.includes(c) || !forks.includes(c)) continue;
    for (const exp of ['F', 'IMPULSE'] as const)
      for (const r of [1, 2, 3]) runs.push(causalDef(c, exp, r, 'cross'));
  }
  return { stop: false, reason: forks.length ? 'forks-found' : 'no-fork',
    forks, runs };
}

// Readback classification: missing/unreadable required field is NOT the
// same as a present value that mismatches the expected configuration.
// Dotted keys read nested fields (e.g. colliderSize.x).
export function classifyReadback(readback: any,
    expected: Record<string, unknown>,
    requiredOnly: string[] = []): { requiredFieldsPresent: boolean;
      missingFields: string[]; configMismatches: string[] } {
  const missingFields: string[] = [], configMismatches: string[] = [];
  for (const key of requiredOnly) {
    let got: any = readback;
    for (const part of key.split('.')) got = got?.[part];
    if (got === undefined || got === null || got === 'UNVERIFIED'
      || (typeof got === 'number' && !Number.isFinite(got)))
      missingFields.push(key);
  }
  for (const [key, want] of Object.entries(expected)) {
    let got: any = readback;
    for (const part of key.split('.')) got = got?.[part];
    if (got === undefined || got === null || got === 'UNVERIFIED'
      || (typeof want === 'number' && !Number.isFinite(got)))
      missingFields.push(key);
    else if (got !== want) configMismatches.push(key);
  }
  return { requiredFieldsPresent: missingFields.length === 0,
    missingFields, configMismatches };
}
// Mechanism定位 verdict, kept separate from the kinematic verdict:
// B3a/B3b/B3 filter-mechanism claims require mutual filter arithmetic;
// other B cells with mutual!==true likewise cannot support a mechanism
// claim. Neither case rewrites the kinematic PASS/FAIL. B6 record-only.
export function causalMechanismVerdict(cell: CausalCellId, verdict: Verdict,
    mutual: boolean | 'UNVERIFIED' | null): Verdict {
  // B3 combination-only / B4 path-only / B6 record-only never support a
  // single-mechanism claim, even when mutual arithmetic holds.
  if (cell === 'B6' || cell === 'B3' || cell === 'B4') return 'UNVERIFIED';
  if (cell[0] === 'B' && mutual !== true) return 'UNVERIFIED';
  return verdict;
}

// Stage-2 fork/winner eligibility: kinematic PASS is necessary but, for
// B cells, mutual filter arithmetic is also required before a cell may
// be treated as a winning mechanism for confirm/cross. B3/B4 may cross
// under their combination/path boundaries when mutual holds.
export function causalStage2Eligible(cell: CausalCellId, verdict: Verdict,
    mutual: boolean | 'UNVERIFIED' | null): boolean {
  if (verdict !== 'PASS' || cell === 'A0' || cell === 'B0' || cell === 'B6')
    return false;
  return cell[0] === 'A' || mutual === true;
}

// B-IMPULSE impulse-effect evidence (ChatGPT E3 re-review ruling
// 2026-12-18): ONLY the first few CAUSAL-SAMPLE velocity readbacks can
// prove the impulse took effect in +X. Final X displacement is auxiliary
// and never sufficient alone. Window = first 5 samples (step<=5, the
// rows already retained verbatim); +X threshold 0.1 m/s is an evidence
// noise floor (~3% of theoretical dv=3), NOT a frozen physics/judgement
// threshold change. Unreadable/non-finite velocity is recorded as such,
// never coerced to 0. One reliable +X among unreadable samples still
// evidences response; counts stay in the record for review.
export interface ImpulseSample { step?: unknown; tag?: unknown;
  velOk?: unknown; vel?: { x?: unknown; y?: unknown; z?: unknown } | null }
export function impulseVelocityEvidence(samples: ImpulseSample[]):
    { positiveX: boolean; checkedCount: number; readableCount: number;
      unreadableCount: number; maxVelX: number | null;
      firstPositiveStep: number | null;
      firstSamples: { step: unknown; tag: unknown; velOk: boolean;
        vel: { x: number; y: number; z: number } | null }[] } {
  const first = (samples ?? []).filter(x =>
    typeof x?.step === 'number' && Number.isFinite(x.step) && x.step <= 5)
    .slice(0, 5);
  let readable = 0, maxVelX: number | null = null;
  let firstPositiveStep: number | null = null;
  const firstSamples = first.map(x => {
    const v = x.vel;
    const ok = x.velOk !== false && !!v
      && [v.x, v.y, v.z].every(n => typeof n === 'number'
        && Number.isFinite(n));
    if (ok) { readable++;
      maxVelX = maxVelX === null ? (v!.x as number)
        : Math.max(maxVelX, v!.x as number);
      if ((v!.x as number) > 0.1 && firstPositiveStep === null)
        firstPositiveStep = x.step as number; }
    return { step: x.step, tag: x.tag ?? null, velOk: ok,
      vel: ok ? { x: v!.x as number, y: v!.y as number,
        z: v!.z as number } : null }; });
  return { positiveX: firstPositiveStep !== null,
    checkedCount: first.length, readableCount: readable,
    unreadableCount: first.length - readable, maxVelX,
    firstPositiveStep, firstSamples };
}
