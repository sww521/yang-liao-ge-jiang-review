// YLJ-MOTION-PROBE-002-R2.1.2 pure logic (no 'cc' import, E2-testable).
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
  'plannedInitialPos','actualWorldPosBeforeActivation','actualWorldPosAfterActivation','initialVel','initialAngularVel','gravityGlobal','gravityY',
  'fixedTimeStep','maxSubSteps'] as const;
// Field classification (R2.1-02): PARAM_KEY_FIELDS = cross-cell common
// conditions; MODE_DIFF = intentional mode differences excluded from key;
// DIAGNOSTIC_ONLY = recorded, not judged.
export const MODE_DIFF_FIELDS = ['autoSimulation','manualCallParams',
  'creation','timing'] as const;
export const DIAGNOSTIC_ONLY_FIELDS = ['nodeActive','bulletInternalPos',
  'registrationState','initSequence','parentTransform'] as const;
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
export const PRESET_INIT_EVENTS = ['preset-node-loaded','onload-add-collider',
  'onload-add-rigidbody','set-position','set-rotation','set-scale',
  'activate'] as const;
export const RUNTIME_INIT_EVENTS = ['create-node','set-position',
  'set-rotation','set-scale','add-collider','add-rigidbody',
  'add-to-scene','activate'] as const;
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
      if (!(idx('onload-add-collider') < idx('set-position')))
        reasons.push('preset-transform-before-components-untruthful');
    } else if (!(idx('set-scale') < idx('add-collider')
      && idx('add-rigidbody') < idx('add-to-scene')))
      reasons.push('runtime-transform-not-before-components');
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
// R2.1.1-03 planned vs actual position readback evidence.
export interface PosRead { value: Vec | null; source: string;
  seq: number | null; phase: string | null; isWorld: boolean }
export const POS_PHASES = ['before-activation','after-activation',
  'after-physics-end'] as const;
export const POS_SOURCES = ['node.worldPosition'] as const;
export function validatePositionEvidence(planned: Vec,
    before: PosRead | null, after: PosRead | null,
    afterPhysics?: PosRead | null,
    tol = 0.001): { verdict: Verdict; reasons: string[] } {
  const reasons: string[] = [];
  if (!finiteVec(planned)) reasons.push('planned-nonfinite');
  const check = (r: PosRead | null | undefined, phase: string,
      comparePlanned: boolean) => {
    if (!r) { reasons.push(`missing:${phase}`); return; }
    if (!r.value || typeof r.value !== 'object')
      reasons.push(`missing-value:${phase}`);
    else if (![r.value.x, r.value.y, r.value.z].every(
        v => typeof v === 'number' && Number.isFinite(v)))
      reasons.push(`nonfinite:${phase}`);
    if (!(POS_SOURCES as readonly string[]).includes(r.source))
      reasons.push(`source-invalid:${phase}`);
    if (r.phase !== phase) reasons.push(`phase-mismatch:${phase}`);
    if (!r.isWorld) reasons.push(`not-world:${phase}`);
    if (!Number.isInteger(r.seq) || (r.seq as number) < 0)
      reasons.push(`seq-invalid:${phase}`);
    // planned equality only for activation reads; after-physics position
    // is expected to have moved and must NOT be compared to planned.
    if (comparePlanned && finiteVec(planned) && finiteVec(r.value)
      && dist(planned, r.value) > tol)
      reasons.push(`planned-actual-mismatch:${phase}`);
  };
  check(before, 'before-activation', true);
  check(after, 'after-activation', true);
  check(afterPhysics, 'after-physics-end', false);
  const seqs = [before?.seq, after?.seq, afterPhysics?.seq];
  if (seqs.every(v => Number.isInteger(v))
    && !((seqs[0] as number) < (seqs[1] as number)
      && (seqs[1] as number) < (seqs[2] as number)))
    reasons.push('seq-not-increasing');
  const hard = reasons.some(r => r.startsWith('planned-actual'));
  return { verdict: !reasons.length ? 'PASS' : hard ? 'FAIL' : 'UNVERIFIED',
    reasons: [...new Set(reasons)] };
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
