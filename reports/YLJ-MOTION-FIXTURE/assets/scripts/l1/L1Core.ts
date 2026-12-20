import { sha256Hex } from '../core/Metrics';
// YLJ L1 pure logic: sampling integrity, judging, statistics.
// No 'cc' import: runs in Node E2 and Creator. E2 PASS != E3 PASS.
// P9 candidate A approved values + pre-registered tolerance (report44,
// user approved 2026-12-19, registered BEFORE E3; do not adjust after).
export const P9_APPROVED = { friction: 0.5, restitution: 0.1, tolerance: 1e-6 };
export interface V3 { x: number; y: number; z: number }
export interface StepSample {
  physicsStep: number; renderFrame: number;
  s0: V3; s1: V3 | null; s1Kind: 'readback' | 'write-target' | 'force-command';
  s2: V3; pos: V3; writerId: string;
  force: V3 | null; dt: number; massConfig: number; massReadback: number | null;
  // P9 calibration readback chain: runtime friction read back per step
  // from the character collider material, with explicit source marker.
  // frictionConfig is the static config value (if known) and NEVER
  // substitutes for the runtime readback. Missing/null = UNVERIFIED.
  frictionReadback?: number | null;
  frictionSource?: string | null; // e.g. 'collider.sharedMaterial.friction'
  frictionConfig?: number | null;
  restitutionReadback?: number | null;
  frictionMaterialId?: string | null;
  massSource?: string | null; // e.g. 'rigidbody.mass'
  theoreticalDeltaV: V3 | null; // unconstrained theory, NOT actual contribution
  unseparatedResidual: V3 | null; // NOT collision impulse
  grounded: boolean;
  // R5 (report25 6.5): not measured; never cite as evidence.
  penetrationMm: number | 'UNAVAILABLE'; tunnel: boolean | 'UNAVAILABLE';
  posBeforeStep?: V3; posAfterStepRaw?: V3; posAfterSync?: V3;
  emitEventsResult?: string; syncAfterResult?: string;
  boxPos?: V3 | null; platformPos?: V3 | null;
  boxVel?: V3 | null; platformVel?: V3 | null;
  platformProfileVel?: number | null; relX?: number | null;
  contacts?: number | 'UNAVAILABLE'; // R5: set cleared w/o physics pairs
  // R5 pseudo-velocity guard (report25 6.2): platformVel - profileVelVec,
  // same-step readbacks; pseudoVelMax = max |axis|.
  platformProfileVelVec?: V3 | null; pseudoVel?: V3 | null;
  platformVelStepStart?: V3 | null;
  pseudoVelMax?: number | null;
  // R4 support-relative velocity (control vs evidence kept separate).
  supportId?: string | null; supportSource?: 'ray' | 'geometry' | 'none';
  supportVel?: { x: number; z: number }; supportVelStep?: number;
  // Item1-fix: exact guard input/output at updateSupport time, so Judge
  // can pair structured events with the same-step sample (platformVel
  // sample is post-step and pseudoVel is profile-relative: neither is
  // the guard input). Additive fields; legacy samples fall back below.
  guardPlatformVel?: { x: number; z: number } | null;
  guardSupportId?: string | null; guardVmax?: number;
  guardVelWritten?: { x: number; z: number };
  relVel?: { x: number; z: number } | null; contactGap?: number | null;
  supportEvidence?: SupportEvidence;
  // R4-R3 E3: jump/leave + height evidence per step.
  phase?: string; // 'formal' for run samples (report55 B)
  jumpInput?: boolean; leaveState?: 'supported' | 'airborne' | 'ground';
  heightAbovePlatform?: number | null; relDrift?: number | null;
}
export interface SupportEvidence {
  rayHitId: string | null; // 'Platform' | other name | 'UNVERIFIED' | null
  // R5: formal-phase Platform events split by kind (report25 6.5).
  collisionEnter: number; collisionExit: number;
  geometry: { contactGap: number | null; horizontalInRange: boolean;
              relVy: number | null };
}
// R4 pre-registered test conditions (report 21 R1/R2), NOT frozen params.
export const SUPPORT_N = 2, SUPPORT_M = 2;
export const CONTACT_GAP_MIN = -0.03, CONTACT_GAP_MAX = 0.02;
export const contactGapOf = (charWorldY: number, capsuleHalfHeight: number,
  platformTopWorldY: number): number =>
  (charWorldY - capsuleHalfHeight) - platformTopWorldY;
export interface SupportStepInput {
  rayHitId: string | null; contactGap: number | null;
  horizontalInRange: boolean; relVy: number | null; vy: number;
  jump?: boolean;
}
// Pure support state machine: ray identity + contact-distance gate.
// Airborne ray hit (gap > CONTACT_GAP_MAX) never establishes support and
// does not count toward N. Geometry fallback only when ray identity is
// UNVERIFIED; it maintains control, never acceptance evidence.
export class SupportTracker {
  supportId: string | null = null;
  source: 'ray' | 'geometry' | 'none' = 'none';
  private hitStreak = 0; private missStreak = 0;
  reset(): void { this.supportId = null; this.source = 'none';
    this.hitStreak = 0; this.missStreak = 0; }
  clearNow(): void { this.reset(); } // jump frame: immediate, no M wait
  candidate(i: SupportStepInput): 'ray' | 'geometry' | null {
    if (i.contactGap === null || i.contactGap < CONTACT_GAP_MIN
        || i.contactGap > CONTACT_GAP_MAX) return null;
    if (!i.horizontalInRange || i.vy > 0.01) return null;
    if (i.rayHitId === 'Platform') return 'ray';
    if (i.rayHitId === 'UNVERIFIED'
        && i.relVy !== null && Math.abs(i.relVy) <= 0.05) return 'geometry';
    return null;
  }
  update(i: SupportStepInput): string | null {
    if (i.jump) { this.clearNow(); return null; }
    const c = this.candidate(i);
    if (c) { this.hitStreak++; this.missStreak = 0;
      if (this.hitStreak >= SUPPORT_N) { this.supportId = 'Platform'; this.source = c; } }
    else { this.missStreak++; this.hitStreak = 0;
      if (this.missStreak >= SUPPORT_M) { this.supportId = null; this.source = 'none'; } }
    return this.supportId;
  }
}
// Acceptance evidence: geometry alone NEVER proves contact/PASS.
export function judgeSupportEvidence(ev: SupportEvidence): JudgeResult {
  if (ev.collisionEnter > 0)
    return { verdict: 'PASS', reasons: ['formal Platform enter evidence present'] };
  return { verdict: 'UNVERIFIED',
    reasons: ['no formal Platform enter; ray/geometry/exit alone do not prove contact'] };
}
// ---- R5 reset isolation + event attribution (report25 6.1-6.4) ----
// Pre-registered test conditions, NOT frozen params, NOT verified safe
// values: separation target/gate/steps await E3 closure.
export const RESET_SEPARATION_TARGET: V3 = { x: 0, y: 2.05, z: 0 };
export const RESET_MIN_SEPARATION = 0.50;
export const RESET_ISOLATION_STEPS = 2;
export const CAPSULE_HALF_EXTENTS: V3 = { x: 0.35, y: 0.65, z: 0.35 };
export const PLATFORM_HALF_EXTENTS: V3 = { x: 1.5, y: 0.2, z: 1.5 };
// Report63: frozen pseudo-velocity tolerance wired into runtime/Judge.
export const PSEUDO_VEL_TOLERANCE = 0.02;
export const M7_LEAVE_EDGE_MAX_STEPS = 2;
export const GUARD_WINDOW_LINE = 0.10;
export const GUARD_MAG_MARGIN = 1.0;
// Report68: M1 frozen stopping thresholds (report53) wired into judgeCell.
export const M1_STOP_MAX_A = 0.01;
export const M1_STOP_MAX_B = 0.20;
// M7 isolation fix (report33): reset-teleport pseudo support velocity
// must never enter the A overwrite / B damp channel. Semantic window:
// capture steps 0..1 read the teleport differential (step0 readback
// -224.79 captured at step1 in the anomaly run), so supportVel stays
// zero there regardless of frame/step alignment. Magnitude guard is
// defence-in-depth: profile velocity is bounded by vmax by
// construction (trapezoidal profile, exact drive), so a readback
// beyond vmax+1.0 can only be a teleport differential in this fixture.
export const SUPPORT_CAPTURE_FIRST_STEP = 2;
export function guardSupportVel(pv: { x: number; z: number }, vmax: number,
    captureStep: number, windowLine = GUARD_WINDOW_LINE, magMargin = GUARD_MAG_MARGIN):
    { vel: { x: number; z: number };
    rejected: boolean; reason: string | null } {
  // Defaults are report53 frozen lines (0.10 / vmax+1.0, report63);
  // candidate params exist ONLY for report40 E2 isolation injection,
  // production callers never pass them.
  if (!Number.isFinite(pv.x) || !Number.isFinite(pv.z))
    return { vel: { x: 0, z: 0 }, rejected: true, reason: 'non-finite-readback' };
  if (captureStep < SUPPORT_CAPTURE_FIRST_STEP)
    return { vel: { x: 0, z: 0 }, rejected: Math.hypot(pv.x, pv.z) > windowLine,
      reason: 'reset-window' };
  if (Math.hypot(pv.x, pv.z) > vmax + magMargin)
    return { vel: { x: 0, z: 0 }, rejected: true, reason: 'pseudo-magnitude' };
  return { vel: { x: pv.x, z: pv.z }, rejected: false, reason: null };
}
// Item1 (report41): guard evaluation is NEVER gated by supportId.
// J9 root cause: pseudo velocity appeared while supportId=null, so the
// old caller skipped guardSupportVel entirely and no structured event
// could exist. This evaluator always runs the guard, keeps supportVel
// at 0 while unsupported (R4 channel unchanged), and classifies the
// write block into exactly one of three event semantics:
//  - reset-window: captureStep<2 and readback beyond window line;
//  - pseudo-magnitude: |pv|>vmax+1.0 or non-finite readback;
//  - no-support-gate: no support object and abnormal readback that the
//    guard itself did not reject (guardEvaluated=true, rejected=false;
//    the block is the no-support gate, NOT a guard interception).
export type SupportGuardEventType =
  'no-support-gate' | 'reset-window' | 'pseudo-magnitude';
export interface SupportGuardEval {
  vel: { x: number; z: number }; guardEvaluated: true;
  guardRejected: boolean; reason: string | null;
  eventType: SupportGuardEventType | null;
  supportVelWriteBlocked: boolean;
  supportVelWriteBlockedBy: SupportGuardEventType | null;
}
export function evaluateSupportGuard(
    supportId: string | null, pv: { x: number; z: number },
    vmax: number, captureStep: number): SupportGuardEval {
  const g = guardSupportVel(pv, vmax, captureStep);
  const mag = Math.hypot(pv.x, pv.z);
  const abnormal = !Number.isFinite(mag) || mag > GUARD_WINDOW_LINE;
  let eventType: SupportGuardEventType | null = null;
  if (g.reason === 'pseudo-magnitude' || g.reason === 'non-finite-readback')
    eventType = 'pseudo-magnitude';
  else if (g.reason === 'reset-window' && g.rejected)
    eventType = 'reset-window';
  else if (!supportId && abnormal)
    eventType = 'no-support-gate';
  const blocked = !supportId || g.rejected;
  return { vel: supportId ? g.vel : { x: 0, z: 0 },
    guardEvaluated: true, guardRejected: g.rejected, reason: g.reason,
    eventType, supportVelWriteBlocked: blocked,
    supportVelWriteBlockedBy: blocked ? eventType : null };
}
// Structured-event consistency (Judge input): a rejected event must
// prove real guard evaluation; blockedBy must match eventType;
// captureStep must equal step (current口径); vmax must be recorded.
export function validateGuardEvents(events: Record<string, any>[]): string[] {
  const bad: string[] = [];
  for (const e of events) {
    if (!['no-support-gate', 'reset-window', 'pseudo-magnitude']
        .includes(e.eventType)) bad.push(`bad eventType ${e.eventType}`);
    if (e.guardRejected === true && e.guardEvaluated !== true)
      bad.push(`step ${e.step} rejected without guardEvaluated`);
    if (e.supportVelWriteBlocked === true
        && e.supportVelWriteBlockedBy !== e.eventType)
      bad.push(`step ${e.step} blockedBy!=eventType`);
    if (e.captureStep !== e.step)
      bad.push(`step ${e.step} captureStep=${e.captureStep}`);
    if (typeof e.vmax !== 'number' || !Number.isFinite(e.vmax))
      bad.push(`step ${e.step} vmax missing`);
    if (e.eventType === 'no-support-gate' && e.supportId !== null)
      bad.push(`step ${e.step} no-support-gate with supportId=${e.supportId}`);
  }
  return bad;
}
// Item1-fix (Judge must require events, not only check existing ones):
// recompute the guard trigger for every sample from its recorded guard
// input; a triggered sample without a matching structured event, an
// event without a triggered same-runId/step sample, or any field /
// write-result mismatch is UNVERIFIED evidence. Quiet samples require
// no event and must not have one fabricated for them.
export function validateGuardEventsAgainstSamples(
    samples: StepSample[], events: Record<string, any>[],
    runId: string | null, vmaxFallback?: number | null,
    expectedTotal?: number | null): string[] {
  // Report49 R1: export caps emitted guard events (20); when the run
  // summary declares a larger total, missing triggered steps are
  // truncated evidence, not inconsistency. Emitted subset is still
  // fully validated; caller keeps verdict UNVERIFIED for completeness.
  const truncated = typeof expectedTotal === 'number'
    && expectedTotal > events.length;
  let missing = 0;
  const bad: string[] = [...validateGuardEvents(events)];
  const byStep = new Map<number, Record<string, any>[]>();
  for (const e of events) {
    const arr = byStep.get(e.step) ?? []; arr.push(e); byStep.set(e.step, arr);
    if (runId && e.runId !== runId)
      bad.push(`guard event step ${e.step} runId=${e.runId} != ${runId}`);
  }
  const close = (a: any, b: number) =>
    typeof a === 'number' && Number.isFinite(a) && Math.abs(a - b) <= 1e-9;
  for (const sm of samples) {
    const pv = sm.guardPlatformVel
      ?? (sm.platformVelStepStart
        ? { x: sm.platformVelStepStart.x, z: sm.platformVelStepStart.z }
        : null);
    if (!pv) { bad.push(`step ${sm.physicsStep} guard input sample missing`); continue; }
    const supportId = sm.guardSupportId !== undefined
      ? sm.guardSupportId : (sm.supportId ?? null);
    const vmax = sm.guardVmax ?? vmaxFallback ?? null;
    if (typeof vmax !== 'number' || !Number.isFinite(vmax)) {
      bad.push(`step ${sm.physicsStep} guard vmax missing`); continue; }
    const exp = evaluateSupportGuard(supportId, pv, vmax, sm.physicsStep);
    const evs = byStep.get(sm.physicsStep) ?? [];
    if (!exp.eventType) {
      if (evs.length)
        bad.push(`step ${sm.physicsStep} guard event present but sample not triggered`);
      continue;
    }
    if (evs.length !== 1) {
      if (evs.length === 0 && truncated) { missing++; continue; }
      bad.push(`step ${sm.physicsStep} triggered ${exp.eventType} but guard events=${evs.length} (missing/duplicate)`);
      continue;
    }
    const e = evs[0];
    if (e.eventType !== exp.eventType)
      bad.push(`step ${sm.physicsStep} eventType=${e.eventType} != expected ${exp.eventType}`);
    if ((e.supportId ?? null) !== supportId)
      bad.push(`step ${sm.physicsStep} event supportId=${e.supportId} != sample ${supportId}`);
    if (!e.pseudoVel || !close(e.pseudoVel.x, pv.x) || !close(e.pseudoVel.z, pv.z))
      bad.push(`step ${sm.physicsStep} event pseudoVel=${JSON.stringify(e.pseudoVel)} != sample guard input ${pv.x},${pv.z}`);
    if (e.guardEvaluated !== true || e.guardRejected !== exp.guardRejected)
      bad.push(`step ${sm.physicsStep} guardEvaluated/Rejected=${e.guardEvaluated}/${e.guardRejected} != true/${exp.guardRejected}`);
    if (e.supportVelWriteBlocked !== exp.supportVelWriteBlocked
        || (e.supportVelWriteBlockedBy ?? null) !== exp.supportVelWriteBlockedBy)
      bad.push(`step ${sm.physicsStep} blocked=${e.supportVelWriteBlocked}/${e.supportVelWriteBlockedBy} != expected ${exp.supportVelWriteBlocked}/${exp.supportVelWriteBlockedBy}`);
    if (!close(e.vmax, vmax))
      bad.push(`step ${sm.physicsStep} event vmax=${e.vmax} != sample ${vmax}`);
    const written = sm.guardVelWritten ?? sm.supportVel;
    if (!written || !close(written.x, exp.vel.x) || !close(written.z, exp.vel.z))
      bad.push(`step ${sm.physicsStep} supportVel written=${JSON.stringify(written)} != guard result ${exp.vel.x},${exp.vel.z} (claimed block not in write result)`);
  }
  const sampleSteps = new Set(samples.map(x => x.physicsStep));
  for (const e of events)
    if (!sampleSteps.has(e.step))
      bad.push(`guard event step ${e.step} has no same-step sample`);
  if (truncated && missing !== (expectedTotal as number) - events.length)
    bad.push(`guard truncation count mismatch missing=${missing} total=${expectedTotal} emitted=${events.length}`);
  return bad;
}
// M7-FIX-002 true 1:1 frame/step mode: every render frame advances
// exactly one physics step. The planner is the single source used by
// FixtureMain.update: in one-to-one mode any accumulator carry-over is
// discarded and frameDt is forced to fixedTimeStep, so the existing
// accumulator loop executes exactly one step per render frame
// regardless of real render dt. Normal/timeline modes keep the
// accumulator behaviour unchanged.
export type FrameStepMode = 'accumulator' | 'one-to-one';
export interface FrameStepPlan { accumulatorBefore: number;
  frameDt: number; steps: number; accumulatorAfter: number }
export function planFrameSteps(mode: FrameStepMode,
    accumulatorBefore: number, frameDt: number, fixedTimeStep: number,
    remainingSteps: number): FrameStepPlan {
  if (mode === 'one-to-one') {
    const steps = remainingSteps > 0 ? 1 : 0;
    return { accumulatorBefore: 0, frameDt: fixedTimeStep, steps,
      accumulatorAfter: 0 };
  }
  let acc = accumulatorBefore + frameDt; let steps = 0;
  while (acc >= fixedTimeStep && steps < remainingSteps) {
    acc -= fixedTimeStep; steps++; }
  return { accumulatorBefore, frameDt, steps, accumulatorAfter: acc };
}
// Independent check of recorded frame->steps evidence: consecutive
// render frames must each contain exactly one physics step and the
// step numbers must strictly increase by 1 across frames.
export function validateFrameStep11(frames:
    { renderFrame: number; steps: number[] }[]): string[] {
  const bad: string[] = [];
  if (!frames.length) return ['no frame records'];
  for (let i = 0; i < frames.length; i++) {
    const f = frames[i];
    if (f.steps.length !== 1)
      bad.push(`renderFrame=${f.renderFrame} steps=${f.steps.length} != 1`);
    if (i > 0) {
      if (f.renderFrame !== frames[i - 1].renderFrame + 1)
        bad.push(`renderFrame gap ${frames[i - 1].renderFrame}->${f.renderFrame}`);
      if (f.steps.length === 1 && frames[i - 1].steps.length === 1
          && f.steps[0] !== frames[i - 1].steps[0] + 1)
        bad.push(`physicsStep ${frames[i - 1].steps[0]}->${f.steps[0]} != +1`);
    }
  }
  return bad;
}
// Report43: offline Judge validation of the structured
// frame-step-11-check event. Event attribution is the containing
// run block (offline parser); if the event carries runId (new
// logs) it must match. Judge independently recomputes violations
// from frameMaps and cross-checks frames/first/last (360/0/359
// for the M7-001 1:1 queue); the event alone never self-certifies.
export function validateFrameStep11Event(
    events: Record<string, any>[] | undefined,
    runId: string | null,
    frameMaps: { renderFrame: number; steps: number[] }[]): string[] {
  const bad: string[] = [];
  const evs = (events ?? []).filter(e => e?.kind === 'frame-step-11-check');
  if (evs.length !== 1) {
    bad.push(`frame-step-11-check events=${evs.length} (need exactly 1)`);
    return bad;
  }
  const e = evs[0];
  if (e.runId !== undefined && e.runId !== runId)
    bad.push(`frame-step-11-check runId=${e.runId} != ${runId}`);
  const recomputed = validateFrameStep11(frameMaps);
  if (recomputed.length)
    bad.push(`frame-step-11 recomputed violations=${recomputed.length} ${recomputed[0]}`);
  // Generalized 2026-12-20 (24-run resample): frame count = run steps
  // (M1 240 / M7-002 360 / M7-003 420); 360 case unchanged.
  if (e.frames !== frameMaps.length || frameMaps.length === 0)
    bad.push(`frame-step-11 frames event=${e.frames} frameMaps=${frameMaps.length} mismatch`);
  const first = frameMaps[0]?.steps[0] ?? null;
  const last = frameMaps[frameMaps.length - 1]?.steps[0] ?? null;
  if (e.firstStep !== 0 || first !== 0)
    bad.push(`frame-step-11 firstStep event=${e.firstStep} frameMaps=${first} != 0`);
  if (e.lastStep !== frameMaps.length - 1 || last !== frameMaps.length - 1)
    bad.push(`frame-step-11 lastStep event=${e.lastStep} frameMaps=${last} != ${frameMaps.length - 1}`);
  if (!Array.isArray(e.violations) || e.violations.length !== 0)
    bad.push(`frame-step-11 violations=${JSON.stringify(e.violations)} != []`);
  return bad;
}
// Report51 jump delivery alignment: A render-frame overwrite samples
// input only at frame-start step; a jump trigger inside a multi-substep
// frame must be delivered at its own physics step exactly once.
export function decideJumpDelivery(o:{jump:boolean;grounded:boolean;step:number;renderAppliedStep:number;deliveredStep:number}):{deliver:boolean;reason:string}{
  if(!o.jump) return {deliver:false,reason:'no-jump-input'};
  if(!o.grounded) return {deliver:false,reason:'not-grounded'};
  if(o.renderAppliedStep===o.step) return {deliver:false,reason:'already-render-applied'};
  if(o.deliveredStep===o.step) return {deliver:false,reason:'already-delivered'};
  return {deliver:true,reason:'physics-step-delivery'};
}
export function separationDistance(charPos: V3, platformPos: V3): number {
  const gap = (a: number, b: number, ha: number, hb: number) =>
    Math.max(0, Math.abs(a - b) - (ha + hb));
  return Math.hypot(
    gap(charPos.x, platformPos.x, CAPSULE_HALF_EXTENTS.x, PLATFORM_HALF_EXTENTS.x),
    gap(charPos.y, platformPos.y, CAPSULE_HALF_EXTENTS.y, PLATFORM_HALF_EXTENTS.y),
    gap(charPos.z, platformPos.z, CAPSULE_HALF_EXTENTS.z, PLATFORM_HALF_EXTENTS.z));
}
export function pseudoVelocity(platformVel: V3, profileVelVec: V3):
    { vec: V3; maxAbs: number; magnitude: number } {
  const vec = { x: platformVel.x - profileVelVec.x,
    y: platformVel.y - profileVelVec.y, z: platformVel.z - profileVelVec.z };
  return { vec, maxAbs: Math.max(Math.abs(vec.x), Math.abs(vec.y), Math.abs(vec.z)),
    magnitude: Math.hypot(vec.x, vec.y, vec.z) };
}
export type EventPhase = 'reset' | 'formal' | 'inter-run' | 'bootstrap';
export interface AttributedEvent extends CollisionEvent {
  runId: string; phase: EventPhase; runSeq: number; orphan?: boolean;
  sentinel?: boolean; // report56 A inter-run sentinel namespace
}
// Five consistency checks (report25 6.3). Legacy events without
// attribution fail check 0 and can never prove contact.
export function validateEventAttribution(events: CollisionEvent[],
    runId: string | null, durationSteps: number): string[] {
  const bad: string[] = [];
  let prevSeq = -Infinity; let prevRunSeq = -Infinity; let formalSeen = false;
  const open = new Set<string>();
  for (const e of events) {
    const a = e as Partial<AttributedEvent>;
    if (!a.runId || !a.phase || typeof a.runSeq !== 'number') {
      bad.push(`eventSeq=${e.eventSeq} missing runId/phase/runSeq attribution`); continue; }
    if (runId && a.runId !== runId) bad.push(`eventSeq=${e.eventSeq} runId mismatch`);
    if (e.eventSeq <= prevSeq) bad.push(`eventSeq not strictly increasing at ${e.eventSeq}`);
    prevSeq = e.eventSeq;
    if (!Number.isInteger(a.runSeq) || (a.runSeq as number) <= prevRunSeq)
      bad.push(`runSeq not strictly increasing at ${a.runSeq} (eventSeq=${e.eventSeq})`);
    else prevRunSeq = a.runSeq as number;
    if (a.phase === 'formal') formalSeen = true;
    if (a.phase === 'reset' && formalSeen)
      bad.push(`reset event after formal eventSeq=${e.eventSeq}`);
    if (a.phase === 'reset' && e.physicsStep >= 0)
      bad.push(`reset event physicsStep=${e.physicsStep} not negative`);
    if (a.phase === 'formal' && (e.physicsStep < 0 || e.physicsStep >= durationSteps))
      bad.push(`formal event physicsStep=${e.physicsStep} out of range`);
    if (a.phase === 'inter-run') bad.push(`inter-run event in run evidence eventSeq=${e.eventSeq}`);
    if (a.phase === 'bootstrap') bad.push(`bootstrap event in run evidence eventSeq=${e.eventSeq}`);
    if ((e as AttributedEvent).sentinel) bad.push(`sentinel event in run evidence eventSeq=${e.eventSeq} phase=${a.phase}`);
    // Reset exit closes a contact inherited from the previous run, so
    // it legitimately has no enter in this run. Formal exit requires a
    // prior formal enter.
    if (e.kind === 'enter' && a.phase === 'formal') open.add(e.otherName);
    else if (e.kind === 'exit' && a.phase === 'formal') {
      if (!open.has(e.otherName))
        bad.push(`orphan exit ${e.otherName} eventSeq=${e.eventSeq} no prior formal enter`);
      else open.delete(e.otherName);
    }
    if (a.orphan) bad.push(`orphan-flagged event eventSeq=${e.eventSeq}`);
  }
  return bad;
}
// Contact evidence (report25 6.3/6.4): formal Platform enter counts only
// with reset-phase Platform exit before it (memory matrix cleared) or
// cold start, complete per-step emit, and clean attribution checks.
export const VERIFIED_ID_SOURCES = ['collider.uuid', 'node.uuid'];
export function judgeContactEvidence(events: CollisionEvent[],
    opts: { runId?: string | null; durationSteps: number; coldStart?: boolean;
      emitComplete?: boolean; boundaryConverged?: boolean }): JudgeResult {
  const bad = validateEventAttribution(events, opts.runId ?? null, opts.durationSteps);
  if (bad.length) return { verdict: 'UNVERIFIED',
    reasons: [`event attribution invalid: ${bad.slice(0, 3).join('; ')}`] };
  const ev = events as AttributedEvent[];
  const enter = ev.find(e => e.phase === 'formal' && e.kind === 'enter'
    && e.otherName === 'Platform');
  if (!enter) return { verdict: 'UNVERIFIED',
    reasons: ['no formal Platform enter; geometry/ray/displacement do not prove contact'] };
  // Name fallback is not verified identity (report26 R1): a node merely
  // named Platform cannot prove real Platform contact.
  if (!VERIFIED_ID_SOURCES.includes(enter.otherIdSource))
    return { verdict: 'UNVERIFIED',
      reasons: [`formal enter identity source=${enter.otherIdSource} unverified (name fallback); contact UNVERIFIED`] };
  const resetExitEv = ev.find(e => e.phase === 'reset' && e.kind === 'exit'
    && e.otherName === 'Platform' && e.eventSeq < enter.eventSeq);
  const resetExit = !!resetExitEv
    && VERIFIED_ID_SOURCES.includes(resetExitEv.otherIdSource);
  if (resetExitEv && !resetExit && !opts.coldStart)
    return { verdict: 'UNVERIFIED',
      reasons: [`reset exit identity source=${resetExitEv.otherIdSource} unverified; contact UNVERIFIED`] };
  // Inter-run boundary: if emitEvents no-op cannot be excluded, the
  // boundary is unproven and contact evidence is UNVERIFIED (cold start
  // has no previous boundary).
  if (!opts.coldStart && opts.boundaryConverged !== true)
    return { verdict: 'UNVERIFIED',
      reasons: ['inter-run boundary convergence unproven (emitEvents no-op not excluded); contact UNVERIFIED'] };
  if (!resetExit && !opts.coldStart) return { verdict: 'UNVERIFIED',
    reasons: ['formal enter without reset exit or cold start: source unproven (memory matrix may be inherited)'] };
  if (opts.emitComplete === false) return { verdict: 'UNVERIFIED',
    reasons: ['per-step emitEvents incomplete: event production step unproven'] };
  return { verdict: 'PASS', reasons: [
    `formal Platform enter step=${enter.physicsStep} eventSeq=${enter.eventSeq} ` +
    (resetExit ? 'reset exit precedes' : 'cold start')] };
}
export interface ResetIsolationEvidence {
  enabled?: boolean; separationGatePass?: boolean;
  separationDistance?: number | null; minSeparation?: number;
  isolationSteps?: number;
  interRun?: { converged?: boolean; status?: string } | null;
  stages?: { stage?: string; stepResult?: string; emit?: string;
    syncAfter?: string; syncScene?: string; separation?: number;
    resetStep?: number; converged?: boolean;
    emitSecond?: string; emitSecondNewEvents?: number;
    syncReadback?: { ok?: boolean; maxErr?: number;
      expectedChar?: V3 | null; expectedPlatform?: V3 | null;
      charPos?: V3 | null; platformPos?: V3 | null;
      charVel?: V3 | null; platformVel?: V3 | null } | null;
    after?: { charPos?: V3; platformPos?: V3 } }[];
}
// Isolation is proven only by the full chain, never final geometry
// alone (report26 R1): present + enabled + separation gate + every
// isolation step/emit/syncAfter called + separation/placement syncs.
export function judgeResetIsolation(
    iso: ResetIsolationEvidence | null | undefined): JudgeResult {
  if (!iso) return { verdict: 'UNVERIFIED',
    reasons: ['resetIsolation missing; M7 cannot PASS'] };
  if (iso.enabled !== true) return { verdict: 'UNVERIFIED',
    reasons: ['resetIsolation enabled!=true; M7 cannot PASS'] };
  const bad: string[] = [];
  // Frozen gates (report26 R2): input record cannot lower them.
  // Declared values below frozen are themselves unproven evidence.
  if (iso.minSeparation !== undefined
      && (!Number.isFinite(iso.minSeparation)
        || iso.minSeparation < RESET_MIN_SEPARATION))
    bad.push(`declared minSeparation=${iso.minSeparation} below frozen ${RESET_MIN_SEPARATION}`);
  if (iso.isolationSteps !== undefined
      && (!Number.isInteger(iso.isolationSteps)
        || iso.isolationSteps < RESET_ISOLATION_STEPS))
    bad.push(`declared isolationSteps=${iso.isolationSteps} below frozen ${RESET_ISOLATION_STEPS}`);
  if (iso.separationGatePass !== true) bad.push('separationGatePass!=true');
  if (typeof iso.separationDistance !== 'number'
      || !Number.isFinite(iso.separationDistance)
      || iso.separationDistance < RESET_MIN_SEPARATION)
    bad.push(`separationDistance=${iso.separationDistance ?? 'null'} < frozen ${RESET_MIN_SEPARATION} or non-finite`);
  const stages = iso.stages ?? [];
  // Exact stage chain, each once, in order: S1 -> S2-0 -> S2-1 -> S3 -> S4.
  // Duplicates, missing, extra S2 steps or wrong order are unproven.
  const expected = ['S1-separated',
    ...Array.from({ length: RESET_ISOLATION_STEPS },
      (_, i) => `S2-isolation-step-${i}`),
    'S3-platform-placed', 'S4-formal-start'];
  const positions = new Map<string, number>();
  for (const name of expected) {
    const idxs = stages.map((x, i) => x.stage === name ? i : -1)
      .filter(i => i >= 0);
    if (idxs.length !== 1) bad.push(`${name} recorded ${idxs.length}x (need exactly 1)`);
    else positions.set(name, idxs[0]);
  }
  const extraS2 = stages.filter(x =>
    String(x.stage ?? '').startsWith('S2-isolation-step')
    && !expected.includes(String(x.stage)));
  if (extraS2.length) bad.push(`extra isolation stages ${extraS2.map(x => x.stage).join(',')}`);
  for (let i = 1; i < expected.length; i++) {
    const a = positions.get(expected[i - 1]), b = positions.get(expected[i]);
    if (a !== undefined && b !== undefined && b <= a)
      bad.push(`stage order ${expected[i - 1]} !< ${expected[i]}`);
  }
  const sepOk = (v: number | undefined): boolean =>
    typeof v === 'number' && Number.isFinite(v) && v >= RESET_MIN_SEPARATION;
  for (let i = 0; i < RESET_ISOLATION_STEPS; i++) {
    const name = `S2-isolation-step-${i}`;
    const st = stages.find(x => x.stage === name);
    if (!st) continue;
    if (st.resetStep !== -RESET_ISOLATION_STEPS + i)
      bad.push(`${name} resetStep=${st.resetStep ?? 'null'} != ${-RESET_ISOLATION_STEPS + i}`);
    if (st.stepResult !== 'called') bad.push(`${name} step=${st.stepResult}`);
    if (st.emit !== 'called') bad.push(`${name} emit=${st.emit}`);
    // Item1: syncAfterEvents is not a public 3.8.6 API (api-missing in
    // E3). Alternative proof = differential convergence: a second
    // no-step emitEvents adds 0 events AND post-step readback positions
    // are finite. api-missing/converged=false without this stays
    // UNVERIFIED; it is never silently upgraded.
    // Item1-fix: converged is only credible when BOTH emits really
    // called, the second added 0 events, and readbacks are finite.
    // A failed/api-missing second emit adding 0 proves nothing.
    const diffOk = st.stepResult === 'called' && st.emit === 'called'
      && st.emitSecond === 'called' && st.emitSecondNewEvents === 0
      && finite3(st.after?.charPos ?? null)
      && finite3(st.after?.platformPos ?? null)
      && sepOk(st.separation);
    if (!diffOk || st.converged !== true)
      bad.push(`${name} S2 convergence unproven step=${st.stepResult} emit=${st.emit} emitSecond=${st.emitSecond} emitSecondNew=${st.emitSecondNewEvents} converged=${st.converged} syncAfter=${st.syncAfter}`);
    if (!sepOk(st.separation))
      bad.push(`${name} separation=${st.separation ?? 'null'} below frozen gate`);
  }
  for (const name of ['S1-separated', 'S3-platform-placed', 'S4-formal-start']) {
    const st = stages.find(x => x.stage === name);
    if (!st) continue;
    if (st.syncScene !== 'called') bad.push(`${name} syncScene=${st.syncScene}`);
    // Item1-fix: sync readback is mandatory evidence for S1/S3/S4.
    // Missing field must not bypass the check (old logic only checked
    // when present). Target, positions, velocities, maxErr all verify.
    const rb = st.syncReadback;
    if (!rb) bad.push(`${name} syncReadback missing (mandatory)`);
    else {
      const err = (a?: V3 | null, b?: V3 | null) =>
        finite3(a ?? null) && finite3(b ?? null)
          ? Math.hypot(a!.x - b!.x, a!.y - b!.y, a!.z - b!.z) : NaN;
      const charErr = err(rb.charPos, rb.expectedChar);
      const platErr = rb.expectedPlatform == null ? 0
        : err(rb.platformPos, rb.expectedPlatform);
      const computed = Math.max(charErr, platErr);
      // Report43: S3 expected char position must be the S2 last
      // isolation step's actual end position (independent baseline),
      // not the stale RESET_SEPARATION_TARGET (char falls under
      // gravity during S2) and never S3's own readback. Judge
      // recomputes |S3 readback - S2 end| itself, gate stays 0.001.
      // Legacy logs recorded expectedChar=separation target with
      // ok=false/maxErr vs that stale target: internal consistency
      // of maxErr vs recorded expectedChar is still verified, but
      // the verdict uses the independent S2 baseline. New logs
      // (expectedChar == S2 end) must additionally have ok=true.
      const s2Last = stages.find(x =>
        x.stage === `S2-isolation-step-${RESET_ISOLATION_STEPS - 1}`);
      const s3BaseErr = name === 'S3-platform-placed'
        ? err(rb.charPos, s2Last?.after?.charPos ?? null) : null;
      const s3ExpectedIsBase = name === 'S3-platform-placed'
        && err(rb.expectedChar, s2Last?.after?.charPos ?? null) <= 0.001;
      const commonBad = typeof rb.maxErr !== 'number'
          || !Number.isFinite(rb.maxErr)
          || !finite3(rb.charPos ?? null) || !finite3(rb.platformPos ?? null)
          || !finite3(rb.charVel ?? null) || !finite3(rb.platformVel ?? null)
          || !finite3(rb.expectedChar ?? null)
          || !('expectedPlatform' in rb)
          || (rb.expectedPlatform != null && !finite3(rb.expectedPlatform))
          || !Number.isFinite(computed)
          || Math.abs(computed - rb.maxErr) > 1e-6
          || rb.ok !== (computed <= 0.001);
      const stageBad = name === 'S3-platform-placed'
        ? (!Number.isFinite(s3BaseErr) || s3BaseErr > 0.001
            || platErr > 0.001
            || (s3ExpectedIsBase && rb.ok !== true))
        : (rb.ok !== true || rb.maxErr > 0.001 || computed > 0.001);
      if (commonBad || stageBad)
        bad.push(`${name} syncReadback invalid ok=${rb.ok} maxErr=${rb.maxErr} computedErr=${computed}` +
          (name === 'S3-platform-placed'
            ? ` s3VsS2EndErr=${s3BaseErr}` : ''));
    }
    // S1/S3 char is still separated from platform; S4 is formal start
    // (re-contact), so no separation gate there.
    if (name !== 'S4-formal-start' && !sepOk(st.separation))
      bad.push(`${name} separation=${st.separation ?? 'null'} below frozen gate`);
  }
  return bad.length ? { verdict: 'UNVERIFIED',
      reasons: [`reset isolation unproven: ${bad.slice(0, 4).join('; ')}`] }
    : { verdict: 'PASS', reasons: [
      `reset isolation chain complete sep=${iso.separationDistance} steps=${RESET_ISOLATION_STEPS} frozenGate=${RESET_MIN_SEPARATION}`] };
}
export interface FrameSample {
  renderFrame: number; overwriteSeq: number; nextPhysicsStep: number;
  s3: V3; overwriteTarget: V3; overwriteReadback: V3 | null; steps: number[];
}
export interface CollisionEvent {
  eventSeq: number; kind: 'enter' | 'exit'; physicsStep: number;
  renderFrame: number; otherId: string; otherIdSource: string; otherName: string;
  // R5 attribution snapshot at dispatch time (report25 6.3); optional
  // only so legacy JSONL still parses - legacy = UNVERIFIED evidence.
  runId?: string; phase?: EventPhase; runSeq?: number; orphan?: boolean;
}
export type Verdict = 'PASS' | 'FAIL' | 'UNVERIFIED';
export interface JudgeResult { verdict: Verdict; reasons: string[] }
export type Expectation = 'move' | 'still' | 'reject' | 'decay' | 'validate' | 'calibrate';

export const theoreticalDeltaV = (f: V3, mass: number, dt: number): V3 =>
  ({ x: f.x / mass * dt, y: f.y / mass * dt, z: f.z / mass * dt });
export const unseparatedResidual = (s1: V3, s2: V3, theory: V3): V3 =>
  ({ x: s2.x - s1.x - theory.x, y: s2.y - s1.y - theory.y, z: s2.z - s1.z - theory.z });

const finite3 = (v: V3 | null): boolean =>
  !!v && [v.x, v.y, v.z].every(Number.isFinite);

export function checkSamplingIntegrity(samples: StepSample[],
  frames: FrameSample[], expectOverwrite: boolean): JudgeResult {
  const reasons: string[] = [];
  if (!samples.length) return { verdict: 'UNVERIFIED', reasons: ['no step samples'] };
  const seen = new Set<number>();
  for (const s of samples) {
    if (seen.has(s.physicsStep)) reasons.push(`duplicate physicsStep ${s.physicsStep}`);
    seen.add(s.physicsStep);
    if (!finite3(s.s0) || !finite3(s.s2) || !finite3(s.pos))
      reasons.push(`non-finite sample step ${s.physicsStep}`);
    if (s.s1Kind !== 'force-command' && !finite3(s.s1))
      reasons.push(`missing s1 step ${s.physicsStep}`);
  }
  const sorted = [...seen].sort((a, b) => a - b);
  for (let i = 1; i < sorted.length; i++)
    if (sorted[i] !== sorted[i - 1] + 1) reasons.push(`step gap ${sorted[i - 1]}->${sorted[i]}`);
  const frameSteps = frames.flatMap(f => f.steps);
  if (frameSteps.length && JSON.stringify(frameSteps) !== JSON.stringify(sorted))
    reasons.push('FrameMap.steps does not concatenate to sample steps');
  if (expectOverwrite) {
    const seqs = new Set(frames.map(f => f.overwriteSeq));
    if (seqs.size !== frames.length) reasons.push('duplicate overwriteSeq');
    for (const f of frames) if (!finite3(f.s3)) reasons.push(`bad s3 frame ${f.renderFrame}`);
  }
  return reasons.length ? { verdict: 'UNVERIFIED', reasons }
    : { verdict: 'PASS', reasons: ['sampling integrity ok'] };
}

export function judgeRun(samples: StepSample[], frames: FrameSample[],
  expectation: Expectation, opts: { minDisplacement?: number;
    maxDisplacement?: number; expectOverwrite?: boolean } = {}): JudgeResult {
  const integrity = checkSamplingIntegrity(samples, frames, !!opts.expectOverwrite);
  if (integrity.verdict !== 'PASS') return integrity;
  const first = samples[0].pos, last = samples[samples.length - 1].pos;
  const disp = Math.hypot(last.x - first.x, last.z - first.z);
  if (samples.some(s => s.tunnel === true)) return { verdict: 'FAIL', reasons: ['tunnel event (segmentCrossesWall)'] };
  if (expectation === 'validate' || expectation === 'calibrate')
    // Tool/evidence cells: displacement is recorded, never judged.
    // Per-cell evidence checks in judgeCell decide; integrity above is
    // the only base gate (no loose PASS: missing evidence -> UNVERIFIED).
    return { verdict: 'PASS', reasons: [
      `${expectation} cell base: sampling integrity ok, displacement ${disp.toFixed(3)} recorded not judged`] };
  if (expectation === 'move') {
    const min = opts.minDisplacement ?? 0.1;
    return disp >= min ? { verdict: 'PASS', reasons: [`displacement ${disp.toFixed(3)} >= ${min}`] }
      : { verdict: 'FAIL', reasons: [`expected move, displacement ${disp.toFixed(3)} < ${min}`] };
  }
  if (expectation === 'still' || expectation === 'reject') {
    const max = opts.maxDisplacement ?? 0.05;
    return disp <= max ? { verdict: 'PASS', reasons: [`displacement ${disp.toFixed(3)} <= ${max}`] }
      : { verdict: 'FAIL', reasons: [`expected still/reject, displacement ${disp.toFixed(3)} > ${max}`] };
  }
  // decay: final horizontal speed must be below initial peak
  const speeds = samples.map(s => Math.hypot(s.s2.x, s.s2.z));
  const peak = Math.max(...speeds), tail = speeds[speeds.length - 1];
  return tail < peak ? { verdict: 'PASS', reasons: [`speed decayed ${peak.toFixed(2)}->${tail.toFixed(2)}`] }
    : { verdict: 'FAIL', reasons: ['no speed decay'] };
}

export function compareTrajectories(
  a: { physicsStep: number; pos: V3; vel: V3 }[],
  b: { physicsStep: number; pos: V3; vel: V3 }[],
  tolPos: number, tolVel: number): JudgeResult & { maxPosDiff: number; maxVelDiff: number } {
  if (!a.length || a.length !== b.length)
    return { verdict: 'UNVERIFIED', reasons: ['trajectory length mismatch/empty'],
      maxPosDiff: NaN, maxVelDiff: NaN };
  let mp = 0, mv = 0;
  for (let i = 0; i < a.length; i++) {
    if (a[i].physicsStep !== b[i].physicsStep)
      return { verdict: 'UNVERIFIED', reasons: ['step alignment mismatch'],
        maxPosDiff: NaN, maxVelDiff: NaN };
    mp = Math.max(mp, Math.hypot(a[i].pos.x - b[i].pos.x, a[i].pos.y - b[i].pos.y, a[i].pos.z - b[i].pos.z));
    mv = Math.max(mv, Math.hypot(a[i].vel.x - b[i].vel.x, a[i].vel.y - b[i].vel.y, a[i].vel.z - b[i].vel.z));
  }
  const ok = mp <= tolPos && mv <= tolVel;
  return { verdict: ok ? 'PASS' : 'FAIL',
    reasons: [`maxPosDiff=${mp} tol=${tolPos}`, `maxVelDiff=${mv} tol=${tolVel}`],
    maxPosDiff: mp, maxVelDiff: mv };
}

export function repeatStats(values: number[]): { n: number; median: number;
  min: number; max: number; range: number; mean: number } {
  const s = [...values].sort((x, y) => x - y);
  const n = s.length;
  const median = n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
  return { n, median, min: s[0], max: s[n - 1], range: s[n - 1] - s[0],
    mean: values.reduce((a, b) => a + b, 0) / n };
}

// Timing evidence (pre-registered 2026-12-19, applies to NEXT run only;
// previous short run stays UNVERIFIED, no retroactive pass):
// syncAfterEvents is NOT a public PhysicsSystem API (probe plan 01) and
// is not the node writeback path, so it is no longer required. Timing is
// proven iff every step: emitEvents called, posAfterStepRaw == pos
// (writeback already done by step, emit changes nothing), and for
// step>=1 |posRaw-prevPosRaw - s2*dt| <= 1mm on x/z (semi-implicit
// integration consistency). Step0 excluded: it carries start offset.
export function judgeTiming(samples: StepSample[]): JudgeResult & { maxDeltaErrMm: number } {
  if (!samples.length) return { verdict: 'UNVERIFIED', reasons: ['no samples'], maxDeltaErrMm: NaN };
  const reasons: string[] = []; let maxErr = 0;
  for (let i = 0; i < samples.length; i++) {
    const s = samples[i];
    if (s.emitEventsResult !== 'called') reasons.push(`step ${s.physicsStep} emitEvents=${s.emitEventsResult}`);
    if (!finite3(s.posAfterStepRaw ?? null)) { reasons.push(`step ${s.physicsStep} no posAfterStepRaw`); continue; }
    const raw = s.posAfterStepRaw!;
    if (Math.hypot(raw.x - s.pos.x, raw.z - s.pos.z) > 1e-6)
      reasons.push(`step ${s.physicsStep} raw!=pos (emit changed position)`);
    if (i > 0 && finite3(samples[i-1].posAfterStepRaw ?? null)) {
      const p = samples[i-1].posAfterStepRaw!;
      const err = Math.hypot((raw.x-p.x) - s.s2.x*s.dt, (raw.z-p.z) - s.s2.z*s.dt);
      maxErr = Math.max(maxErr, err * 1000);
      if (err > 0.001) reasons.push(`step ${s.physicsStep} delta err ${(err*1000).toFixed(2)}mm > 1mm`);
    }
  }
  return { verdict: reasons.length ? 'UNVERIFIED' : 'PASS',
    reasons: reasons.length ? reasons.slice(0, 5) : ['emit called all steps, raw==pos, delta=s2*dt within 1mm'],
    maxDeltaErrMm: maxErr };
}

// 174 BLOCKED controlled investigation classification (plan section 10).
export interface SyncCell { arch: 'A' | 'B'; sync: boolean; displacements: number[];
  syncResults?: string[]; startOffsets?: number[] }
export function findFirstNonFinite(samples: StepSample[]):
  { physicsStep: number; field: string } | null {
  for (const s of samples) for (const f of ['s0','s1','s2','pos'] as const) {
    const v = s[f]; if (v && !finite3(v)) return { physicsStep: s.physicsStep, field: f };
  }
  return null;
}
export function classify174(cells: SyncCell[]): { conclusion: string; reasons: string[] } {
  const need = ['A-true', 'A-false', 'B-true', 'B-false'];
  const by = new Map(cells.map(c => [`${c.arch}-${c.sync}`, c]));
  if (need.some(k => !by.has(k) || by.get(k)!.displacements.length < 3))
    return { conclusion: '证据不足', reasons: ['need A/B x sync on/off, >=3 repeats each'] };
  // Fix item 4: verify sync really executed before any classification.
  for (const k of need) {
    const c = by.get(k)!; const rs = c.syncResults;
    if (!rs || rs.length < c.displacements.length)
      return { conclusion: '证据不足-对照无效UNVERIFIED',
        reasons: [`${k} sync execution evidence missing`] };
    const ok = c.sync ? rs.every(r => r.startsWith('called'))
      : rs.every(r => r === 'negative-control-off');
    if (!ok) return { conclusion: '证据不足-对照无效UNVERIFIED',
      reasons: [`${k} sync not verified executed: ${rs.join(',')}`] };
  }
  const moved = (c: SyncCell) => c.displacements.every(d => d > 0.1);
  // Start-offset discrimination: displacement alone misjudges OFF cells
  // that start at previous job's end position (A-OFF) or auto-reset
  // without sync (B-OFF). Require offsets when provided.
  const offNotes: string[] = []; const offReasons: string[] = [];
  for (const arch of ['A','B'] as const) {
    const off = by.get(`${arch}-false`)!;
    if (off.startOffsets && off.startOffsets.length >= 3 && moved(off)) {
      if (off.startOffsets.every(o => Math.abs(o) <= 0.1)) {
        offNotes.push(`${arch}-OFF自动回位-同步非该路径必要条件,机制UNVERIFIED`);
        offReasons.push(`${arch}-OFF startOffsets~0 despite no sync call`);
      } else if (off.startOffsets.every(o => Math.abs(o) > 1)) {
        offNotes.push(`${arch}-OFF未回位但位移相同-负对照有效,同步只影响起点`);
        offReasons.push(`${arch}-OFF startOffsets=${off.startOffsets.map(o=>o.toFixed(2)).join(',')}`);
      }
    }
  }
  if (offNotes.length) return { conclusion: offNotes.join('; '), reasons: offReasons };
  const stuck = (c: SyncCell) => c.displacements.every(d => d <= 0.1);
  const syncMoved = moved(by.get('A-true')!) && moved(by.get('B-true')!);
  const negStuck = stuck(by.get('A-false')!) && stuck(by.get('B-false')!);
  if (syncMoved && negStuck)
    return { conclusion: '根因得到强支持但未完全证实',
      reasons: ['sync on: all moved; sync off negative control: all stuck; M1 condition only, no extrapolation to M3/M7'] };
  if (!syncMoved && negStuck)
    return { conclusion: '排除某个假设', reasons: ['sync on did not restore movement in all repeats'] };
  if (moved(by.get('A-false')!) && moved(by.get('B-false')!))
    return { conclusion: '无法复现', reasons: ['negative control moved without sync'] };
  return { conclusion: '多因素共同影响', reasons: ['mixed pattern across arch/sync cells'] };
}

export interface L1Cell { id: string; module: string; purpose: string;
  kind: 'compare' | 'validation' | 'calibration';
  expectation: Expectation; archs: string; repeats: number;
  primaryMetric: string; auxMetrics: string[]; note: string }
// Runtime registry MUST mirror L1_MATRIX (TestDefinitions.ts) per cell:
// validate/calibrate cells are tool/evidence cells, never move cells.
// Primary metric is the sole PASS/FAIL metric; auxMetrics are
// observation-only (2026-12-19 runtime-consistency fix).
export const L1_CELLS: L1Cell[] = [
  { id: 'L1-P1-001', module: 'P1', purpose: '基础物理步进/静止基线', kind: 'validation', expectation: 'still', archs: 'A/B', repeats: 3, primaryMetric: '静止基线位移≈0且步进完整', auxMetrics: ['步号连续性'], note: '无输入无墙无箱' },
  { id: 'L1-P2-001', module: 'P2', purpose: '时间线零/单/多子步', kind: 'validation', expectation: 'validate', archs: 'A/B', repeats: 3, primaryMetric: 'FrameMap零/单/多子步归属完整', auxMetrics: ['renderFrame/physicsStep对应'], note: 'FrameMap核查' },
  { id: 'L1-P3-001', module: 'P3', purpose: 'S1读回验证', kind: 'validation', expectation: 'validate', archs: 'A', repeats: 3, primaryMetric: 'S1读回与写入一致性', auxMetrics: ['读回来源标记'], note: '读回不成立降级write-target' },
  { id: 'L1-P4-001', module: 'P4', purpose: '力驱动采样/质量来源', kind: 'validation', expectation: 'validate', archs: 'B', repeats: 3, primaryMetric: '力驱动采样字段完整（合力/dt/质量来源）', auxMetrics: ['理论Δv', '未分离合残差'], note: '理论Δv/残差分开命名' },
  { id: 'L1-P5-001', module: 'P5', purpose: '已知撞墙回调归属', kind: 'validation', expectation: 'validate', archs: 'A/B', repeats: 3, primaryMetric: '已知撞墙回调步归属双证据', auxMetrics: ['eventSeq', '法向速度变化'], note: '双证据关联' },
  { id: 'L1-P6-001', module: 'P6', purpose: 'Recorder三组轨迹对照', kind: 'validation', expectation: 'validate', archs: 'B', repeats: 3, primaryMetric: 'Recorder三组轨迹一致性（预登记容差0.001）', auxMetrics: ['full/light/off完成记录'], note: 'full/light/off跨轮对照' },
  { id: 'L1-P7-001', module: 'P7', purpose: '基础运动格M1', kind: 'validation', expectation: 'move', archs: 'A/B', repeats: 3, primaryMetric: '基础运动位移恢复', auxMetrics: ['终点位置'], note: '无墙无箱' },
  { id: 'L1-P8-001', module: 'P8', purpose: '174受控排查', kind: 'validation', expectation: 'validate', archs: 'A/B', repeats: 3, primaryMetric: '174复验sync单变量对照（syncON恢复/syncOFF负对照）', auxMetrics: ['每条件轮次完整性'], note: 'sync单变量+负对照' },
  { id: 'L1-P9-001', module: 'P9', purpose: '乙类采集能力', kind: 'calibration', expectation: 'calibrate', archs: 'B', repeats: 3, primaryMetric: '乙类采集能力（摩擦/质量读回工具）', auxMetrics: ['读回成功率'], note: '只验工具不标定数值' },
  { id: 'L1-M1-001', module: 'M1', purpose: 'M1地面移动起步持续急停', kind: 'compare', expectation: 'move', archs: 'A/B', repeats: 3, primaryMetric: '急停距离', auxMetrics: ['尾速', '到达步数', '反向过冲'], note: '尾速仅辅助观察' },
  { id: 'L1-M2-001', module: 'M2', purpose: 'M2空中运动起跳落地', kind: 'compare', expectation: 'move', archs: 'A/B', repeats: 3, primaryMetric: '落地步水平速度跳变', auxMetrics: ['vy曲线', 'grounded边沿'], note: '' },
  { id: 'L1-M3-001', module: 'M3', purpose: 'M3真实碰撞推动态箱', kind: 'compare', expectation: 'move', archs: 'A/B', repeats: 3, primaryMetric: '穿墙事件=0（步末穿透+segmentCrossesWall）', auxMetrics: ['箱位移', '贴墙抖动'], note: '' },
  { id: 'L1-M4-001', module: 'M4', purpose: 'M4外部冲量衰减注销残留', kind: 'compare', expectation: 'decay', archs: 'A/B', repeats: 3, primaryMetric: '注销后残留注入=0', auxMetrics: ['存活比例', '恢复步数'], note: '' },
  { id: 'L1-M5-001', module: 'M5', purpose: 'M5地面Burst单次触发', kind: 'compare', expectation: 'move', archs: 'A/B', repeats: 3, primaryMetric: '地面Burst单次触发且结束无残余叠加', auxMetrics: ['衰减曲线', '结束步速度连续性'], note: '' },
  { id: 'L1-M5-002', module: 'M5', purpose: 'M5空中Burst拒绝(FL-02门控)', kind: 'compare', expectation: 'reject', archs: 'A/B', repeats: 3, primaryMetric: '空中Burst拒绝（FL-02）', auxMetrics: ['空中峰值速度阶跃'], note: '' },
  { id: 'L1-M6-001', module: 'M6', purpose: 'M6 Brace持续推力抑制(A仅参照)', kind: 'compare', expectation: 'still', archs: 'A/B', repeats: 3, primaryMetric: '松开后恢复步数', auxMetrics: ['位移抑制量', '峰值位移'], note: '' },
  { id: 'L1-M7-001', module: 'M7', purpose: 'M7平台承载边缘', kind: 'compare', expectation: 'move', archs: 'A/B', repeats: 3, primaryMetric: '离地边沿步误差', auxMetrics: ['相对漂移', '相对平台位移', 'vy突变延迟'], note: '相对漂移仅辅助观察' },
  { id: 'L1-M7-002', module: 'M7', purpose: 'M7承载中跳跃离台解除支撑不叠加', kind: 'compare', expectation: 'move', archs: 'A/B', repeats: 3, primaryMetric: '离地边沿步误差', auxMetrics: ['相对漂移', '离台后速度连续性'], note: '' },
  { id: 'L1-M7-003', module: 'M7', purpose: 'M7支撑距离三阶段空中接近落地承载起跳', kind: 'compare', expectation: 'move', archs: 'A/B', repeats: 3, primaryMetric: '离地边沿步误差', auxMetrics: ['相对漂移', '三阶段支撑状态'], note: '' },
  { id: 'L1-M8-001', module: 'M8', purpose: 'M8帧率30/60/120判定一致性', kind: 'compare', expectation: 'move', archs: 'A/B', repeats: 3, primaryMetric: '30/60/120判定一致性', auxMetrics: ['位移极差', '采样步号散布'], note: '' },
];

// ---- Acceptance-gate closure (2026-12-19, pre-registered before E3) ----
// Cell registry: judge tool MUST take expectation from cellId, never from
// a CLI default. Suffixes -syncON/-syncOFF/-full/-light/-off/-diag-* and
// -fpsNN are stripped to the base cell.
export interface CellDef { id: string; expectation: Expectation; archs: string;
  repeats: number; purpose: string;
  kind: 'compare' | 'validation' | 'calibration';
  primaryMetric: string; auxMetrics: string[] }
export const CELL_DEFS: CellDef[] = L1_CELLS.map(c => ({
  id: c.id, expectation: c.expectation, archs: c.archs, repeats: c.repeats,
  purpose: c.purpose, kind: c.kind, primaryMetric: c.primaryMetric,
  auxMetrics: [...c.auxMetrics] }));
// M7 relative-drift 1.0m: historical frozen value retained as AUXILIARY
// observation reference only. Formal change approved by user 2026-12-19:
// drift > 1.0m no longer decides PASS/FAIL alone; sole M7 primary metric
// is 离地边沿步误差. Historical reports/data unchanged.
export const M7_REL_DRIFT_AUX_REF = 1.0;
// Primary-metric computations (丙类: values recorded; numeric pass line
// not frozen yet, no invented threshold).
export function computeStoppingDistance(samples: StepSample[],
  releaseStep: number | null | undefined):
  { distance: number; releaseStep: number; tailSpeed: number } | null {
  if (releaseStep === null || releaseStep === undefined) return null;
  const rel = samples.find(s => s.physicsStep === releaseStep);
  if (!rel || samples.length < 2 || !finite3(rel.pos)) return null;
  const last = samples[samples.length - 1];
  if (last.physicsStep <= releaseStep || !finite3(last.pos)) return null;
  return { distance: Math.hypot(last.pos.x - rel.pos.x, last.pos.z - rel.pos.z),
    releaseStep,
    tailSpeed: Math.hypot(last.s2.x, last.s2.z) };
}
export function computeLeaveEdgeError(samples: StepSample[]):
  { errorSteps: number | null; physicalLeaveStep: number | null;
    supportClearStep: number | null; determinable: boolean } {
  // Physical leave edge: first grounded true->false (or gap crossing
  // above tolerance) after being supported/grounded. Signal edge:
  // supportId Platform -> cleared. Signed e = signal - physical; judge |e|.
  let physical: number | null = null, signal: number | null = null;
  let wasGrounded = false, wasSupported = false, determinable = false;
  for (const s of samples) {
    if (typeof s.grounded === 'boolean' || s.supportId !== undefined
        || (s.contactGap !== null && s.contactGap !== undefined))
      determinable = true;
    const groundedNow = s.grounded === true
      && !(s.contactGap !== null && s.contactGap !== undefined
        && s.contactGap > CONTACT_GAP_MAX);
    if (wasGrounded && !groundedNow && physical === null)
      physical = s.physicsStep;
    if (groundedNow) wasGrounded = true;
    if (s.supportId === 'Platform') wasSupported = true;
    else if (wasSupported && signal === null) signal = s.physicsStep;
  }
  const errorSteps = physical !== null && signal !== null
    ? signal - physical : null; // signed e retained (report63)
  return { errorSteps, physicalLeaveStep: physical,
    supportClearStep: signal, determinable };
}
// Runtime-registry consistency validator (E2 executes this on the real
// registry AND on deliberately wrong copies; wrong copies must error).
export interface RegistryRow { cellId?: string; id?: string;
  expectation: string; kind?: string; primaryMetric?: string;
  auxMetrics?: string[] }
export function validateRuntimeRegistry(
  matrix: RegistryRow[], cells: RegistryRow[], defs: RegistryRow[]): string[] {
  // Three-layer per-cell equality (2026-12-19 review fix): L1_MATRIX,
  // L1_CELLS and CELL_DEFS must carry the SAME cellId set (no missing,
  // extra or duplicate) and identical expectation/kind/primaryMetric/
  // auxMetrics per cell. auxMetrics compared as a set with length, so
  // content changes/duplicates are caught regardless of order.
  const errs: string[] = [];
  const layers: [string, RegistryRow[]][] = [['L1_MATRIX', matrix],
    ['L1_CELLS', cells], ['CELL_DEFS', defs]];
  const byLayer = new Map<string, Map<string, RegistryRow>>();
  for (const [name, rows] of layers) {
    const m = new Map<string, RegistryRow>();
    for (const r of rows) {
      const id = String(r.cellId ?? r.id ?? '');
      if (!id) { errs.push(`${name} row missing cellId`); continue; }
      if (m.has(id)) errs.push(`${name} duplicate cell ${id}`);
      m.set(id, r);
    }
    byLayer.set(name, m);
  }
  const allIds = new Set<string>();
  for (const m of byLayer.values()) for (const id of m.keys()) allIds.add(id);
  const auxEq = (a?: string[], b?: string[]): boolean => {
    const x = [...(a ?? [])].sort(), y = [...(b ?? [])].sort();
    return x.length === y.length && x.every((v, i) => v === y[i]);
  };
  for (const id of allIds) {
    const rows = layers.map(([name]) => [name, byLayer.get(name)!.get(id)] as const);
    for (const [name, r] of rows)
      if (!r) errs.push(`${id} missing in ${name}`);
    const present = rows.filter(([, r]) => r) as [string, RegistryRow][];
    if (present.length < 2) continue;
    const [refName, ref] = present[0];
    for (const [name, r] of present.slice(1)) {
      if (r.expectation !== ref.expectation)
        errs.push(`${id} expectation ${name}=${r.expectation} != ${refName}=${ref.expectation}`);
      if ((r.kind ?? '') !== (ref.kind ?? ''))
        errs.push(`${id} kind ${name}=${r.kind} != ${refName}=${ref.kind}`);
      if ((r.primaryMetric ?? '') !== (ref.primaryMetric ?? ''))
        errs.push(`${id} primaryMetric ${name}=${r.primaryMetric} != ${refName}=${ref.primaryMetric}`);
      if (!auxEq(r.auxMetrics, ref.auxMetrics))
        errs.push(`${id} auxMetrics ${name}=[${(r.auxMetrics ?? []).join(',')}] != ${refName}=[${(ref.auxMetrics ?? []).join(',')}]`);
    }
  }
  const expect: Record<string, string> = { 'L1-P1-001': 'still',
    'L1-P2-001': 'validate', 'L1-P3-001': 'validate', 'L1-P4-001': 'validate',
    'L1-P5-001': 'validate', 'L1-P6-001': 'validate', 'L1-P7-001': 'move',
    'L1-P8-001': 'validate', 'L1-P9-001': 'calibrate',
    'L1-M5-001': 'move', 'L1-M5-002': 'reject' };
  for (const [name, m] of byLayer) {
    for (const [id, exp] of Object.entries(expect)) {
      const d = m.get(id);
      if (!d) errs.push(`${name} missing independent cell ${id}`);
      else if (d.expectation !== exp)
        errs.push(`${name} ${id} expectation ${d.expectation} != ${exp}`);
    }
    for (const id of ['L1-M7-001', 'L1-M7-002', 'L1-M7-003']) {
      const d = m.get(id);
      if (!d) errs.push(`${name} missing independent cell ${id}`);
      else {
        if (d.primaryMetric !== '离地边沿步误差')
          errs.push(`${name} ${id} primaryMetric ${d.primaryMetric} != 离地边沿步误差`);
        if (!d.auxMetrics?.includes('相对漂移'))
          errs.push(`${name} ${id} 相对漂移 not aux`);
      }
    }
    const m1 = m.get('L1-M1-001');
    if (!m1) errs.push(`${name} missing independent cell L1-M1-001`);
    else {
      if (m1.primaryMetric !== '急停距离')
        errs.push(`${name} L1-M1-001 primaryMetric ${m1.primaryMetric} != 急停距离`);
      if (!m1.auxMetrics?.includes('尾速'))
        errs.push(`${name} L1-M1-001 尾速 not aux`);
    }
    for (const [id, d] of m)
      if (/尾速|相对漂移/.test(d.primaryMetric ?? ''))
        errs.push(`${name} ${id} aux metric leaked into primaryMetric`);
  }
  return errs;
}
export function baseCellId(cellId: string): string {
  return String(cellId)
    .replace(/-fps\d+-(step|wall)$/, '')
    .replace(/-probe-[a-z0-9]+$/, '')
    .replace(/-(syncON|syncOFF|full|light|off|fps\d+|diag-[a-z-]+|setup|timeline|frame11)$/, '');
}
export interface FrameMapRow { renderFrame: number; steps: number[];
  actualFps?: number; dtMs?: number; substeps?: number; targetFps?: number }
export function cellDef(cellId: string): CellDef | null {
  return CELL_DEFS.find(c => c.id === baseCellId(cellId)) ?? null;
}
// Recorder trajectory tolerance, pre-registered 2026-12-19 before retest.
export const RECORDER_TOL_POS = 0.001, RECORDER_TOL_VEL = 0.001;

export interface JudgeCellOpts {
  runId?: string | null; coldStart?: boolean;
  pseudoVelTolerance?: number | null;
  resetIsolation?: ResetIsolationEvidence | null;
  releaseStep?: number | null; // M1 input-release step (pre-registered)
  sync?: boolean; syncResult?: string | null; // P8 sync evidence
  guardEvents?: Record<string, any>[]; // item1 structured guard events
  guardEventCount?: number | null; // declared total incl. truncated
  guardVmax?: number | null;
  guardSummary?: Record<string, any> | null; // report56 C chain summary
  timeline?: boolean; // true timeline run only: multi>=10 gate
  frameStep11?: boolean; // 1:1 mode: never multi-gated
  frameStep11Events?: Record<string, any>[]; // report43 structured check
  // Report57 D: M7-001 window evidence from l1-summary; missing =>
  // UNVERIFIED in judgeCell main flow (never helper-only).
  m7001Window?: { windowStartStep?: number | null;
    startGap?: number | null; supportStepsInWindow?: number | null;
    windowSteps?: number | null } | null;
}
export function judgeCell(samples: StepSample[], frames: FrameSample[],
  collisions: CollisionEvent[], cellId: string, arch: string,
  frameMaps: FrameMapRow[] = [], opts: JudgeCellOpts = {}): JudgeResult & {
  expectation: Expectation | 'unknown'; displacement: number | null } {
  const def = cellDef(cellId);
  if (!def) return { verdict: 'UNVERIFIED', reasons: [`unknown cellId ${cellId}`],
    expectation: 'unknown', displacement: null };
  // M5-002 reject = burst rejected while character keeps moving on input;
  // base displacement expectation is move, rejection checked below.
  // M1/M7 sole-primary-metric cells: generic move displacement gate must
  // NOT pre-empt the primary metric (2026-12-19 review fix). Base check
  // is sampling integrity + tunnel only ('validate' path records
  // displacement without judging); per-cell primary/independent FAIL
  // logic below decides. Other cells keep their expectation gate.
  const primaryOnly = def.id === 'L1-M1-001' || def.id.startsWith('L1-M7-');
  const base = judgeRun(samples, frames,
    primaryOnly ? 'validate'
      : def.id === 'L1-M5-002' ? 'move' : def.expectation,
    { expectOverwrite: arch === 'A' && frames.length > 0,
      maxDisplacement: def.id === 'L1-M6-001' ? 0.5 : undefined });
  const disp = samples.length > 1 ? Math.hypot(
    samples[samples.length-1].pos.x - samples[0].pos.x,
    samples[samples.length-1].pos.z - samples[0].pos.z) : null;
  if (base.verdict !== 'PASS') return { ...base, expectation: def.expectation, displacement: disp };
  const reasons = [...base.reasons]; const unv: string[] = []; const fail: string[] = [];
  const speeds = samples.map(s => Math.hypot(s.s2.x, s.s2.z));
  if (def.id.startsWith('L1-M7-')) {
    // Unified contact evidence + pseudo-velocity guard + isolation gate
    // (report25 6.2/6.3/6.4) for 001/002/003 alike.
    const emitComplete = samples.every(x => x.emitEventsResult === 'called');
    const contact = judgeContactEvidence(collisions,
      { runId: opts.runId ?? null, durationSteps: samples.length,
        coldStart: opts.coldStart, emitComplete,
        boundaryConverged: opts.resetIsolation?.interRun?.converged === true });
    if (contact.verdict === 'PASS') reasons.push(...contact.reasons);
    else unv.push(...contact.reasons);
    // Report56 B口径: full completeness + carrying-sample tolerance.
    const tol = opts.pseudoVelTolerance ?? PSEUDO_VEL_TOLERANCE;
    const pvJudge = judgePseudoVelTolerance(samples, tol);
    if (pvJudge.verdict === 'FAIL') fail.push(...pvJudge.reasons);
    else if (pvJudge.verdict === 'UNVERIFIED') unv.push(...pvJudge.reasons);
    else reasons.push(...pvJudge.reasons);
    if (opts.guardEvents !== undefined) {
      const gBad = validateGuardEventsAgainstSamples(samples,
        opts.guardEvents, opts.runId ?? null, opts.guardVmax ?? null,
        opts.guardEventCount ?? null);
      const gTotal = opts.guardEventCount ?? opts.guardEvents.length;
      if (!opts.guardSummary)
        unv.push('guard hash chain summary missing (five fields mandatory, report57 C)');
      if (opts.guardSummary) {
        const cBad = validateGuardChain(opts.guardEvents, opts.guardSummary,
          opts.runId ?? null);
        if (cBad.length) unv.push(`guard hash chain invalid: ${cBad.slice(0, 3).join('; ')}`);
        else reasons.push(`guard hash chain consistent n=${opts.guardEvents.length} chainHead=${String(opts.guardSummary.guardChainHead).slice(0, 12)}`);
      }
      if (gBad.length) unv.push(`guard structured events inconsistent: ${gBad.slice(0, 3).join('; ')}`);
      else if (gTotal > opts.guardEvents.length)
        unv.push(`guard structured events truncated emitted=${opts.guardEvents.length}/total=${gTotal}; emitted subset consistent, completeness UNVERIFIED`);
      else reasons.push(`guard structured events consistent n=${opts.guardEvents.length} types=${[...new Set(opts.guardEvents.map(e => e.eventType))].join(',') || 'none'}`);
    }
    const isoJudge = judgeResetIsolation(opts.resetIsolation);
    if (isoJudge.verdict === 'PASS') reasons.push(...isoJudge.reasons);
    else unv.push(...isoJudge.reasons);
    // Report57 D: real-enter window check in MAIN judge flow.
    if (def.id === 'L1-M7-001') {
      const w = opts.m7001Window ?? null;
      const enter = (collisions as AttributedEvent[]).find(e =>
        e.phase === 'formal' && e.kind === 'enter'
        && e.otherName === 'Platform'
        && (opts.runId == null || e.runId === opts.runId));
      const actualSupport = enter ? samples.filter(x =>
        x.physicsStep >= enter.physicsStep
        && x.supportId === 'Platform').length : null;
      const actualWindow = enter ? samples.filter(x =>
        x.physicsStep >= enter.physicsStep).length : null;
      const win = judgeM7001Window(collisions,
        { windowStartStep: w?.windowStartStep ?? null,
          startGap: w?.startGap ?? null,
          supportStepsInWindow: actualSupport,
          windowSteps: actualWindow, runId: opts.runId ?? null });
      if (win.verdict === 'PASS') {
        if ((w?.supportStepsInWindow != null
              && w.supportStepsInWindow !== actualSupport)
            || (w?.windowSteps != null && w.windowSteps !== actualWindow))
          unv.push(`M7-001 window counts summary support=${w?.supportStepsInWindow}/${w?.windowSteps} != samples ${actualSupport}/${actualWindow}`);
        else reasons.push(...win.reasons);
      } else unv.push(...win.reasons);
    }
    if (opts.timeline === true) {
      const multi = frameMaps.filter(f => f.steps.length >= 2).length;
      if (multi < 10)
        unv.push(`multi-substep coverage frames=${multi} <10 (not covered, report25 matrix #11)`);
      else reasons.push(`multi-substep coverage frames=${multi} >=10`);
    }
  }
  // Report43 review fix: 1:1 identity (cellId -frame11 suffix on
  // L1-M7-001) and header frameStep11 marker must agree. Identity
  // alone forces the check even if the marker was deleted/false;
  // marker true on a non-1:1 identity is metadata inconsistency.
  // Neither side alone can bypass or self-certify the check.
  const frame11Identity = String(cellId).endsWith('-frame11');
  if (frame11Identity && opts.frameStep11 !== true)
    unv.push(`frame-step-11 metadata inconsistent: cellId=${cellId} is 1:1 identity but frameStep11=${opts.frameStep11 ?? 'missing'} (check forced)`);
  if (!frame11Identity && opts.frameStep11 === true)
    unv.push(`frame-step-11 metadata inconsistent: frameStep11=true but cellId=${cellId} is not a -frame11 identity`);
  if (frame11Identity) {
    const fBad = validateFrameStep11Event(opts.frameStep11Events,
      opts.runId ?? null, frameMaps);
    if (fBad.length) unv.push(`frame-step-11-check invalid: ${fBad.slice(0, 3).join('; ')}`);
    else if (opts.frameStep11 === true)
      reasons.push(`frame-step-11-check consistent frames=${frameMaps.length} firstStep=0 lastStep=${frameMaps.length - 1} violations=0`);
  }
  switch (def.id) {
    case 'L1-P2-001': {
      // Gate round 2: P2 substep distribution comes from FRAME/FrameMap
      // (all archs), NOT L1-FRAME-SAMPLE (A overwrite only). B has no
      // overwrite sampling by design; that is not missing frame data.
      const hist = new Set(frameMaps.map(f => f.steps.length));
      if (!frameMaps.length) unv.push('P2 no FRAME/FrameMap records');
      else if (!(hist.has(0) && hist.has(1) && [...hist].some(n => n >= 2)))
        unv.push(`P2 substep histogram lacks 0/1/multi: ${[...hist].join(',')}`);
      else reasons.push(`P2 substeps 0/1/multi present hist=${[...hist].sort().join(',')} frameMaps=${frameMaps.length}`);
      break; }
    case 'L1-P3-001': {
      if (!frames.length) { unv.push('P3 no overwrite frames'); break; }
      let md = 0; for (const f of frames) if (f.overwriteReadback)
        md = Math.max(md, Math.hypot(f.overwriteReadback.x-f.overwriteTarget.x,
          f.overwriteReadback.y-f.overwriteTarget.y, f.overwriteReadback.z-f.overwriteTarget.z));
      if (md <= 0.001) reasons.push(`P3 S1 readback==target maxDiff=${md.toFixed(6)}`);
      else unv.push(`P3 S1 readback!=target maxDiff=${md.toFixed(6)} downgrade to write-target`);
      break; }
    case 'L1-P4-001': {
      const withForce = samples.filter(s => s.force && s.theoreticalDeltaV && s.unseparatedResidual);
      if (arch === 'B' && withForce.length < samples.length * 0.9)
        unv.push(`force/theory/residual rows ${withForce.length}/${samples.length}`);
      if (samples.some(s => s.massReadback !== s.massConfig))
        unv.push('mass readback != config');
      else reasons.push('mass readback==config, force/theory/residual separated');
      break; }
    case 'L1-P9-001': {
      // Calibration tool capability = runtime friction AND mass readback
      // evidence per step, each with source marker. Mass readback never
      // substitutes for friction; static frictionConfig never substitutes
      // for frictionReadback; P4 force checks do not count here.
      const fricOk = samples.filter(x =>
        typeof x.frictionReadback === 'number' && Number.isFinite(x.frictionReadback)
        && Math.abs(x.frictionReadback - P9_APPROVED.friction) <= P9_APPROVED.tolerance
        && typeof x.restitutionReadback === 'number' && Number.isFinite(x.restitutionReadback)
        && Math.abs(x.restitutionReadback - P9_APPROVED.restitution) <= P9_APPROVED.tolerance
        && (x.frictionSource === 'collider.sharedMaterial.friction'
          || x.frictionSource === 'collider.material.friction')
        && typeof x.frictionMaterialId === 'string' && x.frictionMaterialId.length > 0);
      const massOk = samples.filter(x =>
        typeof x.massReadback === 'number' && Number.isFinite(x.massReadback)
        && typeof x.massSource === 'string' && x.massSource.length > 0
        && !/config|static/i.test(x.massSource));
      if (fricOk.length < samples.length)
        unv.push(`P9 friction runtime readback evidence ${fricOk.length}/${samples.length} (missing/null/no-source/static-source); mass readback does not substitute, calibration UNVERIFIED`);
      if (massOk.length < samples.length)
        unv.push(`P9 mass runtime readback evidence ${massOk.length}/${samples.length} (missing/null/no-source/static-source)`);
      if (fricOk.length === samples.length && massOk.length === samples.length)
        reasons.push(`P9 friction+mass runtime readback complete ${samples.length}/${samples.length} friction=${samples[0].frictionReadback} restitution=${samples[0].restitutionReadback} source=${samples[0].frictionSource} material=${samples[0].frictionMaterialId} tol=${P9_APPROVED.tolerance} mass=${samples[0].massReadback} source=${samples[0].massSource} (tool capability only, yi value not calibrated)`);
      break; }
    case 'L1-P5-001': {
      // Dual evidence (plan sec.7): Wall enter event AND normal (x)
      // velocity drop across the event step window. eventSeq/step field
      // existence alone does NOT prove Bullet solve-step attribution;
      // single evidence downgrades to UNVERIFIED.
      const ev = collisions.find(c => c.kind === 'enter' && c.otherName === 'Wall');
      if (!ev) unv.push('P5 no Wall enter collision (callback attribution UNVERIFIED)');
      else {
        const at = samples.findIndex(s => s.physicsStep >= ev.physicsStep);
        let drop = 0;
        if (at > 0) for (let i = Math.max(1, at - 1); i <= Math.min(samples.length - 1, at + 1); i++)
          drop = Math.max(drop, samples[i - 1].s2.x - samples[i].s2.x);
        if (drop >= 1) reasons.push(`P5 dual evidence: Wall enter step=${ev.physicsStep} eventSeq=${ev.eventSeq} vxDrop=${drop.toFixed(2)}>=1 (script-step attribution only, solve-step UNVERIFIED)`);
        else unv.push(`P5 single evidence only: Wall enter step=${ev.physicsStep} vxDrop=${drop.toFixed(2)}<1, attribution UNVERIFIED downgrade`);
      }
      break; }
    case 'L1-P6-001': {
      // Recorder consistency is a cross-run (full/light/off) property:
      // a single full run cannot prove it. recorderCompare() in the
      // judge tool carries that evidence; single run stays UNVERIFIED.
      unv.push(`P6 single-run samples=${samples.length}; Recorder full/light/off consistency requires cross-run recorderCompare evidence (tol ${RECORDER_TOL_POS})`);
      break; }
    case 'L1-P8-001': {
      // 174 sync single-variable: sync execution evidence decides the
      // validate verdict; displacement is aux record only (syncOFF
      // stuck is the expected negative control, not a move FAIL).
      const sr = opts.syncResult ?? null;
      if (sr === null)
        unv.push(`P8 sync execution evidence missing (displacement aux=${disp?.toFixed(3)})`);
      else if (opts.sync === false && sr === 'negative-control-off')
        reasons.push(`P8 negative control verified syncResult=${sr} displacement aux=${disp?.toFixed(3)}`);
      else if (opts.sync !== false && sr.startsWith('called'))
        reasons.push(`P8 sync verified executed syncResult=${sr} displacement aux=${disp?.toFixed(3)}`);
      else unv.push(`P8 sync evidence mismatch sync=${opts.sync} syncResult=${sr}`);
      break; }
    case 'L1-M1-001': {
      // Sole primary metric: 急停距离 (release step -> final pos).
      // 尾速 is aux observation only, never decides PASS/FAIL.
      // 丙类 numeric line not frozen: value recorded, no invented gate.
      const stop = computeStoppingDistance(samples, opts.releaseStep);
      const m1Max = arch === 'A' ? M1_STOP_MAX_A : arch === 'B' ? M1_STOP_MAX_B : null;
      if (!stop || m1Max === null || !Number.isFinite(stop.distance))
        unv.push(`M1 primary 急停距离 evidence missing/non-finite/unknown-arch arch=${arch} releaseStep=${opts.releaseStep ?? 'missing'}`);
      else { reasons.push(`M1 primary 急停距离=${stop.distance.toFixed(6)}m arch=${arch} frozenMax=${m1Max}m releaseStep=${stop.releaseStep} aux尾速=${stop.tailSpeed.toFixed(2)}${stop.tailSpeed > 0.5 ? ' aux-warning>0.5' : ''}`);
        if (stop.distance > m1Max) fail.push(`M1 急停距离 ${stop.distance.toFixed(6)}m > frozen ${m1Max}m (arch ${arch})`); }
      break; }
    case 'L1-M2-001': {
      const ys = samples.map(s => s.pos.y); const peak = Math.max(...ys);
      const peakIdx = ys.indexOf(peak);
      if (peak - ys[0] < 0.3) fail.push(`M2 jump height ${(peak-ys[0]).toFixed(2)}<0.3`);
      else if (!samples.slice(peakIdx).some(s => s.grounded))
        unv.push('M2 no grounded after peak (landing UNVERIFIED)');
      else reasons.push(`M2 jump height ${(peak-ys[0]).toFixed(2)} landed grounded`);
      break; }
    case 'L1-M3-001': {
      const badBox = samples.findIndex(s => s.boxPos && !finite3(s.boxPos));
      if (badBox >= 0) { fail.push(`M3 box non-finite first at step ${samples[badBox].physicsStep}`); break; }
      const bp = samples.map(s => s.boxPos).filter(Boolean) as V3[];
      if (bp.length < 2) unv.push('M3 no boxPos samples');
      else { const bd = Math.hypot(bp[bp.length-1].x-bp[0].x, bp[bp.length-1].z-bp[0].z);
        if (bd < 0.1) fail.push(`M3 box displacement ${bd.toFixed(2)}<0.1`);
        else reasons.push(`M3 box displaced ${bd.toFixed(2)} (tunnel UNAVAILABLE, trajectory only)`); }
      break; }
    case 'L1-M4-001': {
      const peak = Math.max(...speeds), tail = speeds[speeds.length-1];
      if (peak < 1) unv.push(`M4 impulse peak ${peak.toFixed(2)} too small to judge decay`);
      else reasons.push(`M4 decay ${peak.toFixed(2)}->${tail.toFixed(2)}`);
      break; }
    case 'L1-M5-001': {
      const peak = Math.max(...speeds);
      if (peak < 5) fail.push(`M5 burst peak ${peak.toFixed(2)}<5 (no single trigger evidence)`);
      else reasons.push(`M5 burst peak ${peak.toFixed(2)}`);
      break; }
    case 'L1-M5-002': {
      // Air burst at step>=30 while airborne: no horizontal speed step up.
      const air = samples.filter(s => s.physicsStep >= 28 && s.physicsStep <= 60);
      const peak = Math.max(...air.map(s => Math.hypot(s.s2.x, s.s2.z)));
      if (peak > 5) fail.push(`M5 air burst executed peak ${peak.toFixed(2)}>5`);
      else reasons.push(`M5 air burst rejected, air peak ${peak.toFixed(2)}`);
      break; }
    case 'L1-M7-001': {
      const pp = samples.map(s => s.platformPos).filter(Boolean) as V3[];
      if (pp.length < 2) unv.push('M7 no platformPos samples');
      else {
        const platTravel = Math.max(...pp.map(p => p.x)) - pp[0].x;
        const rel0 = samples[0].pos.x - pp[0].x;
        const rel1 = samples[samples.length-1].pos.x - pp[pp.length-1].x;
        const ys = samples.map(x => x.pos.y);
        reasons.push(`M7 platformTravel=${platTravel.toFixed(2)} relX ${rel0.toFixed(2)}->${rel1.toFixed(2)} yRange=${Math.min(...ys).toFixed(3)}..${Math.max(...ys).toFixed(3)} supportSteps=${samples.filter(x => x.supportId === 'Platform').length}/${samples.length}`);
        // Distinguish platform drive failure from rider carry failure.
        if (platTravel < 2) fail.push(`M7 platform drive failure: travel ${platTravel.toFixed(2)}<2 (profile distance 4)`);
        // 相对漂移 aux only (user-approved change 2026-12-19): 1.0m
        // historical ref retained, never decides PASS/FAIL alone.
        const drift = Math.abs(rel1 - rel0);
        reasons.push(`M7 aux 相对漂移=${drift.toFixed(3)}m (historical ref ${M7_REL_DRIFT_AUX_REF}m, aux only${drift > M7_REL_DRIFT_AUX_REF ? ', exceeds ref - observation only, not FAIL' : ''})`);
        const edge = computeLeaveEdgeError(samples);
        reasons.push(`M7-001 leave-edge n/a (sustained carry; signed errorSteps=${edge.errorSteps} physicalLeave=${edge.physicalLeaveStep} supportClear=${edge.supportClearStep} recorded only)`); }
      break; }
    case 'L1-M7-002': case 'L1-M7-003': {
      const ji = samples.findIndex(s => s.jumpInput);
      if (ji < 0) { unv.push('M7 jump: no jumpInput sample'); break; }
      const jumpStep = samples[ji].physicsStep;
      const supportedBefore = samples.slice(Math.max(0, ji - 60), ji)
        .some(s => s.supportId === 'Platform');
      if (!supportedBefore) fail.push('M7 jump: support not established before jump');
      const peak = Math.max(...samples.slice(ji).map(s => s.pos.y));
      if (peak - samples[ji].pos.y < 0.3)
        fail.push(`M7 jump height ${(peak - samples[ji].pos.y).toFixed(2)}<0.3`);
      // Jump frame retains one copy of platform world velocity (no double).
      const pv = samples[ji].platformVel?.x ?? null;
      if (pv !== null && Math.abs(samples[ji].s2.x) > Math.abs(pv) + 0.6)
        fail.push(`M7 jump frame vx=${samples[ji].s2.x.toFixed(2)} exceeds platform vel ${pv.toFixed(2)}+0.6 (double add?)`);
      // After jump: support cleared, no sustained injection while airborne
      // (gap above tolerance). Re-landing may re-establish legitimately.
      const airAfter = samples.slice(ji + 1).filter(s =>
        s.contactGap !== null && s.contactGap !== undefined && s.contactGap > CONTACT_GAP_MAX);
      const injected = airAfter.filter(s => s.supportId === 'Platform'
        || Math.hypot(s.supportVel?.x ?? 0, s.supportVel?.z ?? 0) > 0.01);
      if (injected.length)
        fail.push(`M7 jump: support injected on ${injected.length} airborne steps after jump`);
      else reasons.push(`M7 jump step=${jumpStep} supportedBefore=${supportedBefore} peak=${peak.toFixed(2)} airborneInjection=0`);
      const edge2 = computeLeaveEdgeError(samples);
      if (!edge2.determinable || edge2.physicalLeaveStep === null
          || edge2.supportClearStep === null || edge2.errorSteps === null)
        unv.push(`M7 primary 离地边沿步误差 evidence missing: physicalLeave=${edge2.physicalLeaveStep} supportClear=${edge2.supportClearStep} errorSteps=${edge2.errorSteps} jumpStep=${jumpStep} (both edges required) -> UNVERIFIED`);
      else if (Math.abs(edge2.errorSteps) > M7_LEAVE_EDGE_MAX_STEPS)
        fail.push(`M7 primary 离地边沿步误差=${edge2.errorSteps} steps |e|>${M7_LEAVE_EDGE_MAX_STEPS} physicalLeave=${edge2.physicalLeaveStep} supportClear=${edge2.supportClearStep} jumpStep=${jumpStep}`);
      else reasons.push(`M7 primary 离地边沿步误差=${edge2.errorSteps} steps |e|<=${M7_LEAVE_EDGE_MAX_STEPS} physicalLeave=${edge2.physicalLeaveStep} supportClear=${edge2.supportClearStep} jumpStep=${jumpStep}`);
      if (def.id === 'L1-M7-003') {
        const air = samples.filter(s => s.physicsStep < jumpStep
          && s.contactGap !== null && s.contactGap !== undefined
          && s.contactGap > CONTACT_GAP_MAX);
        if (!air.length) unv.push('M7 stages: no airborne-approach samples (gap>tol)');
        else if (air.some(s => s.supportId === 'Platform'
          || Math.hypot(s.supportVel?.x ?? 0, s.supportVel?.z ?? 0) > 0.01))
          fail.push('M7 stages: support established/injected while airborne');
        else reasons.push(`M7 stages airborne steps=${air.length} no early support, gap0=${air[0].contactGap?.toFixed(3)}`);
        const landed = samples.slice(0, ji).some(s => s.supportId === 'Platform');
        if (!landed) fail.push('M7 stages: support never established after landing');
      }
      break; }
  }
  if (fail.length) return { verdict: 'FAIL', reasons: [...reasons, ...fail],
    expectation: def.expectation, displacement: disp };
  if (unv.length) return { verdict: 'UNVERIFIED', reasons: [...reasons, ...unv],
    expectation: def.expectation, displacement: disp };
  return { verdict: 'PASS', reasons, expectation: def.expectation, displacement: disp };
}

// ---- Report40 sec2.4/4.3 guard candidate mechanical verdicts ----
// Pure recompute over RAW injected magnitudes (copy before real guard
// call). Strictly-greater rule, no epsilon widening. A sample only
// counts if the real evaluateSupportGuard path ran (guardEvaluated).
export interface GuardIsoSample { label: 'legal' | 'pseudo' | 'extreme';
  mag: number; guardEvaluated: boolean;
  rejectedByCandidate: boolean[]; }
export function guardCandidateVerdicts(samples: GuardIsoSample[],
    candidates: number[]) {
  const usable = samples.filter(x => x.label !== 'extreme');
  const patterns = candidates.map((T, i) => usable
    .filter((x) => x.label === 'pseudo' && x.rejectedByCandidate[i])
    .map(x => x.mag));
  const rows = candidates.map((T, i) => {
    const legalFalseReject = usable.filter(x =>
      x.label === 'legal' && x.rejectedByCandidate[i]).length;
    const pseudoAbove = usable.filter(x =>
      x.label === 'pseudo' && x.mag > T);
    const pseudoAboveIntercepted = pseudoAbove.filter(x =>
      x.rejectedByCandidate[i]).length;
    const pseudoAtOrBelowRejected = usable.filter(x =>
      x.label === 'pseudo' && x.mag <= T
      && x.rejectedByCandidate[i]).length;
    const allEvaluated = samples.every(x => x.guardEvaluated === true);
    return { T, legalFalseReject,
      pseudoAboveCount: pseudoAbove.length, pseudoAboveIntercepted,
      pseudoAtOrBelowRejected, allEvaluated,
      feasible: legalFalseReject === 0 && allEvaluated
        && pseudoAboveIntercepted === pseudoAbove.length
        && pseudoAtOrBelowRejected === 0 };
  });
  const distinguishable = new Set(patterns.map(p => p.join(','))).size
    === candidates.length;
  const feasible = rows.filter(r => r.feasible);
  const recommended = distinguishable && feasible.length
    ? Math.max(...feasible.map(r => r.T)) : null;
  return { rows, distinguishable, recommended,
    stopReason: !distinguishable ? 'candidates-indistinguishable'
      : !feasible.length ? 'no-feasible-candidate' : null };
}

// ---- Report59: inter-run sentinel lifecycle (fixes report58 leak) ----
// Report58 root cause: the old toggle left the dynamic probe overlapping
// for the whole formal run; Bullet depenetration separated it mid-run
// (exit leaked at formal step20) and the next boundary toggled to an
// already-separated state (no event). Lifecycle now closes inside
// inter-run every boundary: deterministic separated initial state ->
// overlap (real enter) -> separate (real exit) -> final drain step+emit
// must add 0. Bounded attempts; unclosed => UNVERIFIED, never forged.
export const SENTINEL_MAX_ATTEMPTS = 4;
export interface SentinelStepResult { events: AttributedEvent[];
  emit: string; step: string; sync?: string }
export interface SentinelDriver {
  setOverlapping(overlap: boolean): void;
  stepAndEmit(): SentinelStepResult;
  emitOnly(): SentinelStepResult;
}
export interface SentinelLifecycle {
  cleanupEvents: AttributedEvent[]; enterEvents: AttributedEvent[];
  exitEvents: AttributedEvent[]; finalEvents: AttributedEvent[];
  emits: string[]; steps: string[]; attempts: { enter: number; exit: number };
}
const isSentinelKind = (e: AttributedEvent, kind: string) =>
  e.sentinel === true && e.kind === kind;
export function runSentinelLifecycle(driver: SentinelDriver): SentinelLifecycle {
  const emits: string[] = []; const steps: string[] = [];
  const collect = (r: SentinelStepResult) => {
    emits.push(r.emit); steps.push(r.step); return r.events; };
  // Deterministic separated initial state, independent of previous run.
  // Any event here is residual contamination, recorded not hidden.
  driver.setOverlapping(false);
  const cleanupEvents = collect(driver.stepAndEmit());
  driver.setOverlapping(true);
  const enterEvents: AttributedEvent[] = []; let enterAttempts = 0;
  while (enterAttempts < SENTINEL_MAX_ATTEMPTS
      && !enterEvents.some(e => isSentinelKind(e, 'enter'))) {
    enterAttempts++; enterEvents.push(...collect(driver.stepAndEmit())); }
  driver.setOverlapping(false);
  const exitEvents: AttributedEvent[] = []; let exitAttempts = 0;
  while (exitAttempts < SENTINEL_MAX_ATTEMPTS
      && !exitEvents.some(e => isSentinelKind(e, 'exit'))) {
    exitAttempts++; exitEvents.push(...collect(driver.stepAndEmit())); }
  // Final drain: one more real step + emit, then a no-step emit; both
  // must add 0 before reset/formal may start.
  const finalEvents = [...collect(driver.stepAndEmit()),
    ...collect(driver.emitOnly())];
  return { cleanupEvents, enterEvents, exitEvents, finalEvents, emits,
    steps, attempts: { enter: enterAttempts, exit: exitAttempts } };
}
export function judgeInterRunBoundary(o: {
  runId: string; lifecycle: SentinelLifecycle;
  prevEventSeqWatermark?: number;
}): { converged: boolean; reasons: string[] } {
  const reasons: string[] = []; const L = o.lifecycle;
  for (const [i, e] of L.emits.entries())
    if (e !== 'called') reasons.push(`emit[${i}]=${e}`);
  for (const [i, e] of L.steps.entries())
    if (e !== 'called' && e !== 'no-step') reasons.push(`step[${i}]=${e}`);
  const check = (e: AttributedEvent, bucket: string) => {
    if (e.runId !== o.runId)
      reasons.push(`${bucket} residual runId=${e.runId} != ${o.runId} eventSeq=${e.eventSeq}`);
    if (e.phase !== 'inter-run')
      reasons.push(`${bucket} sentinel phase=${e.phase} != inter-run eventSeq=${e.eventSeq}`);
    if (o.prevEventSeqWatermark !== undefined
        && e.eventSeq <= o.prevEventSeqWatermark)
      reasons.push(`${bucket} residual eventSeq=${e.eventSeq} <= watermark ${o.prevEventSeqWatermark}`);
    if (!e.sentinel)
      reasons.push(`${bucket} non-sentinel inter-run event ${e.otherName} eventSeq=${e.eventSeq}`);
    else if (e.otherName !== 'InterRunSentinelTarget')
      reasons.push(`${bucket} sentinel otherName=${e.otherName} eventSeq=${e.eventSeq}`);
    else if (!VERIFIED_ID_SOURCES.includes(e.otherIdSource))
      reasons.push(`${bucket} sentinel identity source=${e.otherIdSource} unverified eventSeq=${e.eventSeq}`);
  };
  for (const e of L.cleanupEvents) { check(e, 'cleanup');
    reasons.push(`cleanup residual event kind=${e.kind} eventSeq=${e.eventSeq} (initial state not clean)`); }
  for (const e of L.enterEvents) check(e, 'enter');
  for (const e of L.exitEvents) check(e, 'exit');
  for (const e of L.finalEvents) { check(e, 'final-drain');
    reasons.push(`final drain added event kind=${e.kind} eventSeq=${e.eventSeq} (not drained)`); }
  const enters = L.enterEvents.filter(e => isSentinelKind(e, 'enter'));
  const exits = L.exitEvents.filter(e => isSentinelKind(e, 'exit'));
  if (enters.length !== 1)
    reasons.push(`sentinel enter count=${enters.length} != 1 (emit no-op / sentinel missing not excluded)`);
  if (exits.length !== 1)
    reasons.push(`sentinel exit count=${exits.length} != 1 (exit missing/delayed beyond inter-run)`);
  if (L.enterEvents.some(e => isSentinelKind(e, 'exit')))
    reasons.push('sentinel exit during enter phase (pair out of order)');
  if (L.exitEvents.some(e => isSentinelKind(e, 'enter')))
    reasons.push('sentinel enter during exit phase (pair out of order)');
  if (enters.length === 1 && exits.length === 1) {
    if (enters[0].otherId !== exits[0].otherId)
      reasons.push(`sentinel identity mismatch enter=${enters[0].otherId} exit=${exits[0].otherId}`);
    if (exits[0].eventSeq <= enters[0].eventSeq)
      reasons.push(`sentinel exit eventSeq=${exits[0].eventSeq} <= enter ${enters[0].eventSeq}`);
  }
  return { converged: reasons.length === 0,
    reasons: reasons.length ? reasons
      : [`sentinel enter+exit pair closed in inter-run, final drain 0, boundary converged`] };
}

// ---- Report61: cold-start bootstrap/preflight drain ----
// Report60 root cause: autoSimulation=false and no physics step runs
// during standby, while the character is built at the origin already
// overlapping Ground/Wall/StepBlock/TestBox/Platform. Their initial
// contact enters therefore dispatch on the FIRST step ever taken,
// which used to be the first inter-run cleanup step, contaminating
// that boundary (cleanupSeqs=1..5). Bootstrap runs before the first
// formal inter-run, in its own phase/runId, really stepping+emitting
// until a step adds 0 and a following emit adds 0. Events are recorded
// verbatim, never discarded/filtered/reclassified; report59 cleanup
// standard is unchanged. Bounded attempts; unproven => UNVERIFIED.
export const BOOTSTRAP_MAX_ATTEMPTS = 4;
export interface BootstrapDriver {
  stepAndEmit(): SentinelStepResult;
  emitOnly(): SentinelStepResult;
}
export interface BootstrapResult {
  events: AttributedEvent[]; emits: string[]; steps: string[];
  attempts: number; lastStepNew: number; finalEmitNew: number;
  drained: boolean;
}
export function runBootstrapDrain(driver: BootstrapDriver): BootstrapResult {
  const events: AttributedEvent[] = []; const emits: string[] = [];
  const steps: string[] = []; let attempts = 0; let lastStepNew = -1;
  while (attempts < BOOTSTRAP_MAX_ATTEMPTS && lastStepNew !== 0) {
    attempts++;
    const r = driver.stepAndEmit();
    emits.push(r.emit); steps.push(r.step);
    lastStepNew = r.events.length; events.push(...r.events);
  }
  const fin = driver.emitOnly();
  emits.push(fin.emit); steps.push(fin.step);
  events.push(...fin.events);
  return { events, emits, steps, attempts, lastStepNew,
    finalEmitNew: fin.events.length,
    drained: lastStepNew === 0 && fin.events.length === 0 };
}
export function judgeBootstrap(o: { bootstrapId: string;
  result: BootstrapResult; prevEventSeqWatermark?: number;
}): { proven: boolean; reasons: string[] } {
  const reasons: string[] = []; const R = o.result;
  for (const [i, e] of R.emits.entries())
    if (e !== 'called') reasons.push(`bootstrap emit[${i}]=${e}`);
  for (const [i, e] of R.steps.entries())
    if (e !== 'called' && e !== 'no-step')
      reasons.push(`bootstrap step[${i}]=${e}`);
  if (R.events.length === 0)
    reasons.push('bootstrap initial events missing (cold-start dispatch not proven)');
  if (!R.drained)
    reasons.push(`bootstrap not drained attempts=${R.attempts} lastStepNew=${R.lastStepNew} finalEmitNew=${R.finalEmitNew}`);
  let prevSeq = o.prevEventSeqWatermark ?? -Infinity;
  for (const e of R.events) {
    if (e.runId !== o.bootstrapId)
      reasons.push(`bootstrap cross-run runId=${e.runId} != ${o.bootstrapId} eventSeq=${e.eventSeq}`);
    if (e.phase !== 'bootstrap')
      reasons.push(`bootstrap phase=${e.phase} != bootstrap eventSeq=${e.eventSeq}`);
    if (!VERIFIED_ID_SOURCES.includes(e.otherIdSource))
      reasons.push(`bootstrap identity source=${e.otherIdSource} unverified ${e.otherName} eventSeq=${e.eventSeq}`);
    if (e.eventSeq <= prevSeq)
      reasons.push(`bootstrap eventSeq=${e.eventSeq} <= watermark/prev ${prevSeq}`);
    prevSeq = Math.max(prevSeq, e.eventSeq);
  }
  return { proven: reasons.length === 0,
    reasons: reasons.length ? reasons
      : [`bootstrap initial events dispatched+drained, queue empty before inter-run`] };
}

// ---- Report56 B: pseudo-velocity tolerance input口径 (report55 B) ----
// Full completeness (no filtering) + tolerance stats only on normal
// carrying samples step>=2, supportId=Platform, phase=formal (legacy
// samples without phase are treated as formal run samples; an explicit
// non-formal phase is excluded and recorded, never silently dropped).
export const PSEUDO_TOL_CANDIDATES = [0.02, 0.05, 0.10];
export const PSEUDO_TOL_INJECTIONS = [0.03, 0.08, 0.15];
export const PSEUDO_TOL_MIN_CARRY_SAMPLES = 100;
export function pseudoVelToleranceStats(samples: StepSample[]) {
  // Report57 B: pseudoVel vector itself mandatory finite 3-axis on
  // EVERY sample (null/missing/missing-axis/non-finite = bad), reset
  // steps included; carry filtering below never excuses completeness.
  const badFull = samples.filter(x =>
    typeof x.pseudoVelMax !== 'number' || !Number.isFinite(x.pseudoVelMax)
    || !finite3(x.pseudoVel)).length;
  const carry = samples.filter(x => x.physicsStep >= 2
    && x.supportId === 'Platform'
    && (x.phase === undefined || x.phase === 'formal'));
  const reset = samples.filter(x => x.physicsStep < 2);
  const nonCarry = samples.filter(x => x.physicsStep >= 2
    && !(x.supportId === 'Platform'
      && (x.phase === undefined || x.phase === 'formal')));
  const maxOf = (a: StepSample[]) => a.length
    ? Math.max(...a.map(x => x.pseudoVelMax as number)) : null;
  return { total: samples.length, badFull, carryCount: carry.length,
    carryMax: maxOf(carry), resetCount: reset.length,
    resetMax: maxOf(reset), nonCarryCount: nonCarry.length,
    maxNonCarry: maxOf(nonCarry) };
}
export function judgePseudoVelTolerance(samples: StepSample[],
    tol: number | null): JudgeResult {
  const st = pseudoVelToleranceStats(samples);
  if (st.badFull > 0 || st.total === 0)
    return { verdict: 'UNVERIFIED', reasons: [
      `pseudo-velocity full completeness bad=${st.badFull}/${st.total}; whole run UNVERIFIED`] };
  if (st.carryCount < PSEUDO_TOL_MIN_CARRY_SAMPLES)
    return { verdict: 'UNVERIFIED', reasons: [
      `pseudo-velocity carrying samples=${st.carryCount} < ${PSEUDO_TOL_MIN_CARRY_SAMPLES} (missing/identity); UNVERIFIED carryMax=${st.carryMax} resetMax=${st.resetMax} nonCarry=${st.nonCarryCount}`] };
  if (tol === null)
    return { verdict: 'UNVERIFIED', reasons: [
      `pseudo-velocity carryMax=${(st.carryMax as number).toFixed(6)} carry=${st.carryCount} resetMax=${st.resetMax?.toFixed(3)} excluded-from-tolerance but tolerance not frozen (PSEUDO_VEL_TOLERANCE=null)`] };
  if ((st.carryMax as number) > tol)
    return { verdict: 'FAIL', reasons: [
      `pseudo-velocity carryMax=${(st.carryMax as number).toFixed(6)} > tolerance ${tol} (normal carrying sample)`] };
  return { verdict: 'PASS', reasons: [
    `pseudo-velocity carryMax=${(st.carryMax as number).toFixed(6)} <= tolerance ${tol} carry=${st.carryCount} resetMax=${st.resetMax?.toFixed(3)} excluded`] };
}
// Injection matrix: injected deviation must sit in carrying interval;
// >candidate must FAIL, <=candidate must not be rejected by tolerance.
export function pseudoInjectionVerdict(candidate: number, injected: number,
    atStep: number, supportId: string | null, phase = 'formal'): string {
  if (!Number.isFinite(injected) || !Number.isFinite(candidate))
    return 'UNVERIFIED-non-finite';
  if (atStep < 2 || supportId !== 'Platform' || phase !== 'formal')
    return 'UNVERIFIED-injection-location';
  return injected > candidate ? 'FAIL' : 'PASS';
}

// ---- Report56 C: guard event full export + SHA-256 hash chain ----
// Canonical: fixed field order, floats toFixed(6), -0 normalized,
// null as 'null', '|' separator. Chain proves archive integrity only,
// never that runtime itself could not fabricate.
export const GUARD_CHAIN_GENESIS = '0'.repeat(64);
const canonNum = (v: any) => typeof v === 'number' && Number.isFinite(v)
  ? (Object.is(v, -0) || v === 0 ? '0.000000' : v.toFixed(6)) : 'null';
const canonStr = (v: any) => v === null || v === undefined ? 'null' : String(v);
export function guardEventCanonical(e: Record<string, any>): string {
  return [canonStr(e.seq), canonStr(e.runId), canonStr(e.step),
    canonStr(e.physicsStep), canonStr(e.eventType), canonStr(e.supportId),
    canonNum(e.pseudoVel?.x), canonNum(e.pseudoVel?.z),
    canonStr(e.guardEvaluated), canonStr(e.guardRejected),
    canonStr(e.reason), canonStr(e.supportVelWriteBlocked),
    canonStr(e.supportVelWriteBlockedBy), canonStr(e.captureStep),
    canonNum(e.vmax), canonStr(e.prevHash)].join('|');
}
export function guardEventHash(e: Record<string, any>): string {
  return sha256Hex(guardEventCanonical(e));
}
export function chainGuardEvents(events: Record<string, any>[],
    runId: string): Record<string, any>[] {
  let prev = GUARD_CHAIN_GENESIS;
  return events.map((e, i) => {
    const ev = { ...e, seq: i, runId, prevHash: prev };
    ev.hash = guardEventHash(ev); prev = ev.hash; return ev;
  });
}
export function validateGuardChain(events: Record<string, any>[],
    summary: { guardEventCount?: number | null;
      guardEventsEmitted?: number | null;
      guardEventsTruncated?: boolean | null;
      guardChainHead?: string | null; guardLastSeq?: number | null },
    runId: string | null): string[] {
  const bad: string[] = [];
  let prev = GUARD_CHAIN_GENESIS;
  events.forEach((e, i) => {
    if (e.seq !== i) bad.push(`guard seq=${e.seq} != ${i} (skip/dup/reorder)`);
    if (runId && e.runId !== runId)
      bad.push(`guard seq=${e.seq} runId=${e.runId} != ${runId}`);
    if (e.prevHash !== prev)
      bad.push(`guard seq=${e.seq} prevHash broken`);
    if (e.hash !== guardEventHash(e))
      bad.push(`guard seq=${e.seq} hash mismatch (field tampered)`);
    prev = typeof e.hash === 'string' ? e.hash : prev;
  });
  // Report57 C: five summary fields mandatory + typed + consistent.
  // Missing/null/wrong-type never skips a comparison.
  const cntOk = (v: any) => Number.isInteger(v) && v >= 0;
  if (!cntOk(summary.guardEventCount))
    bad.push(`guard summary guardEventCount missing/invalid=${summary.guardEventCount}`);
  else if (summary.guardEventCount !== events.length)
    bad.push(`guard count summary=${summary.guardEventCount} != events=${events.length}`);
  if (!cntOk(summary.guardEventsEmitted))
    bad.push(`guard summary guardEventsEmitted missing/invalid=${summary.guardEventsEmitted}`);
  else if (summary.guardEventsEmitted !== events.length)
    bad.push(`guard emitted summary=${summary.guardEventsEmitted} != events=${events.length}`);
  if (typeof summary.guardEventsTruncated !== 'boolean')
    bad.push(`guard summary guardEventsTruncated missing/invalid=${summary.guardEventsTruncated}`);
  else if (summary.guardEventsTruncated === true)
    bad.push('guardEventsTruncated=true completeness UNVERIFIED');
  else if (cntOk(summary.guardEventCount)
      && cntOk(summary.guardEventsEmitted)
      && summary.guardEventCount !== summary.guardEventsEmitted)
    bad.push('guard truncated=false but count != emitted (inconsistent)');
  if (typeof summary.guardChainHead !== 'string'
      || !/^[0-9a-f]{64}$/.test(summary.guardChainHead))
    bad.push(`guard summary guardChainHead missing/invalid=${summary.guardChainHead}`);
  else if (summary.guardChainHead !== prev)
    bad.push(`guard chainHead summary != recomputed ${prev}`);
  if (!Number.isInteger(summary.guardLastSeq))
    bad.push(`guard summary guardLastSeq missing/invalid=${summary.guardLastSeq}`);
  else if (summary.guardLastSeq !== events.length - 1)
    bad.push(`guard lastSeq summary=${summary.guardLastSeq} != ${events.length - 1}`);
  return bad;
}

// ---- Report56 D: M7-001 start gap + carry window (report55 D) ----
export const M7001_START_GAP = 0.05;
export const M7001_PLATFORM_TOP_Y = 0.4;
export const M7001_CAPSULE_HALF = 0.65;
export const m7001StartY = () =>
  M7001_PLATFORM_TOP_Y + M7001_CAPSULE_HALF + M7001_START_GAP; // 1.10
export function judgeM7001Window(events: CollisionEvent[],
    o: { windowStartStep?: number | null; startGap?: number | null;
      supportStepsInWindow?: number | null;
      windowSteps?: number | null; runId?: string | null }): JudgeResult {
  const enter = (events as AttributedEvent[]).find(e =>
    e.phase === 'formal' && e.kind === 'enter' && e.otherName === 'Platform'
    && (o.runId == null || e.runId === o.runId));
  if (!enter) return { verdict: 'UNVERIFIED',
    reasons: ['M7-001 no formal Platform enter (gap fall did not contact)'] };
  if (!VERIFIED_ID_SOURCES.includes(enter.otherIdSource))
    return { verdict: 'UNVERIFIED', reasons: [
      `M7-001 enter identity=${enter.otherIdSource} unverified`] };
  if (o.startGap == null || Math.abs(o.startGap - M7001_START_GAP) > 1e-9)
    return { verdict: 'UNVERIFIED', reasons: [
      `M7-001 startGap=${o.startGap} != ${M7001_START_GAP}`] };
  if (enter.physicsStep <= 0)
    return { verdict: 'UNVERIFIED', reasons: [
      `M7-001 ghost enter step=${enter.physicsStep} before fall`] };
  if (o.windowStartStep !== enter.physicsStep)
    return { verdict: 'UNVERIFIED', reasons: [
      `M7-001 windowStartStep=${o.windowStartStep} != enterStep=${enter.physicsStep}`] };
  return { verdict: 'PASS', reasons: [
    `M7-001 gap=${o.startGap} enterStep=${enter.physicsStep} windowStart=${o.windowStartStep} supportInWindow=${o.supportStepsInWindow}/${o.windowSteps}`] };
}
