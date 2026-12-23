// YLJ-PHASE2C-WATER-ISOLATION-001 pure water-gate logic (no cc import,
// Node-testable). Design: PHASE2C-WATER-DESIGN-V21 11/13/14/16/17.
// progress01 is the ONLY writable authority source, written ONLY inside
// this file at the 4 registered WRITE-SITE lines (init / accept initial
// step / tick advance / reset zero). State enum, gate opening, water
// height, platform target Y and trigger lock are derived read-only.
// Input side only sends a request event; it never writes state.
// All numbers TEST-ONLY, not production/frozen parameters.
export const WATER_CONFIG = {
  transitionSec: 8, // TEST-ONLY W1->W2 duration; rise speed = 2.0/8 = 0.25m/s (manual board window)
  waterLowY: -0.2, waterHighY: 1.8, // TEST-ONLY derived water surface Y
  platformLowTopY: 0.3, platformHighTopY: 2.3, // TEST-ONLY platform top Y
  platform: { x: 4, z: 0, halfX: 1.2, halfZ: 1.2, thickness: 0.3 },
  // R1 P0-01: visual gear centre == trigger centre (x,z); visual half
  // 0.55 <= trigger half 0.8 (capsule radius 0.35 overlap margin).
  gear: { x: -1, z: 0, validHalfX: 0.9, validHalfZ: 0.9,
    triggerHalfX: 0.8, triggerHalfZ: 0.8, maxCenterY: 1.2,
    visualX: -1, visualY: 0.8, visualZ: 0,
    visualHalfX: 0.55, visualHalfY: 0.55, visualHalfZ: 0.125 },
  marksY: [0.5, 1.0, 1.5], // TEST-ONLY waterline marks (environment readout)
  // R1 P0-02 stable-stand thresholds, TEST-ONLY frozen before E3:
  // bottomGap=sheepBottomY-platformTopY in [-0.08,+0.10]m; centre within
  // platform half minus 0.10m support margin; contact >=1.0s AND >=60
  // physics steps; relative vertical vel in [-0.35,+0.35]m/s; horiz <=0.35.
  stableSec: 1.0, stableVelTol: 0.35, stableHorizTol: 0.35,
  stableBottomGapMin: -0.08, stableBottomGapMax: 0.10,
  stableSupportMargin: 0.10, stableMinContactSteps: 60,
  capsuleRadius: 0.35, capsuleCylinderHeight: 0.6, // same capsule as 2B fixture
  gravity: 10, mass: 5, walkSpeed: 3, jumpVel: 4.2, // TEST-ONLY isolation controls
  home: { x: -4.5, y: 0.7, z: 0 }, // TEST FIXTURE safe start
};
export type WaterState = 'W1' | 'TRANSITION' | 'W2';
export class WaterCore {
  // WRITE-SITE: init (TEST FIXTURE establishes W1; W0 not implemented in 2C)
  private _progress01 = 0;
  generation = 1; advancing = false; inside = false;
  acceptedCount = 0; totalAccepted = 0; // total = audit, never zeroed by Reset
  rejected: string[] = []; events: string[] = [];
  private rejectedThisEntry = false;
  // R4: REPEAT reject recorded once per trigger entry; further Stay
  // repeats only counted, heartbeat summary every 60 suppressed, exit
  // summary on leave. Evidence kept, log flood removed (E3 4000+ lines).
  private repeatRejectedThisEntry = false;
  private repeatSuppressedThisEntry = 0;
  repeatSuppressedTotal = 0;
  private cfg: typeof WATER_CONFIG; private onEvent?: (s: string) => void;
  constructor(cfg: typeof WATER_CONFIG = WATER_CONFIG, onEvent?: (s: string) => void) {
    this.cfg = cfg; this.onEvent = onEvent;
  }
  private log(s: string) { this.events.push(s); this.onEvent?.(s); }
  get progress01(): number { return this._progress01; }
  // ---- derived read-only quantities (no setters, no stored copies) ----
  get state(): WaterState {
    return this._progress01 === 0 ? 'W1' : this._progress01 >= 1 ? 'W2' : 'TRANSITION';
  }
  get gateOpen01(): number { return this._progress01; }
  get waterY(): number {
    return this.cfg.waterLowY + this._progress01 * (this.cfg.waterHighY - this.cfg.waterLowY);
  }
  get platformTopY(): number {
    return this.cfg.platformLowTopY
      + this._progress01 * (this.cfg.platformHighTopY - this.cfg.platformLowTopY);
  }
  get platformCenterY(): number { return this.platformTopY - this.cfg.platform.thickness / 2; }
  get triggerLocked(): boolean { return this._progress01 > 0; }
  get riseSpeed(): number {
    return this.advancing
      ? (this.cfg.platformHighTopY - this.cfg.platformLowTopY) / this.cfg.transitionSec : 0;
  }
  // Valid ordinary contact: sheep centre inside gear valid zone, near
  // ground (jump-over centre is higher), finite coordinates. Side graze
  // (capsule edge overlaps trigger, centre outside valid zone) rejects.
  validContact(x: number, y: number, z: number): boolean {
    const g = this.cfg.gear;
    return [x, y, z].every(Number.isFinite)
      && Math.abs(x - g.x) <= g.validHalfX && Math.abs(z - g.z) <= g.validHalfZ
      && y <= g.maxCenterY;
  }
  enter(x: number, y: number, z: number): { ok: boolean; reason: string } {
    this.flushRepeatSummary('re-enter');
    this.inside = true; this.rejectedThisEntry = false;
    this.repeatRejectedThisEntry = false; this.repeatSuppressedThisEntry = 0;
    return this.evaluate(x, y, z, 'ENTER');
  }
  // Trigger Enter fires on capsule-edge overlap (centre may be outside);
  // Stay re-evaluates so walking into the valid zone requests exactly
  // once. Invalid rejection recorded once per entry, not per Stay step.
  stay(x: number, y: number, z: number): { ok: boolean; reason: string } {
    this.inside = true;
    return this.evaluate(x, y, z, 'STAY');
  }
  private evaluate(x: number, y: number, z: number, via: string): { ok: boolean; reason: string } {
    if (!this.validContact(x, y, z)) {
      if (!this.rejectedThisEntry && this._progress01 === 0) {
        this.rejectedThisEntry = true;
        this.rejected.push('INVALID_CONTACT');
        this.log(`REJECT INVALID_CONTACT via=${via} at (${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)})`);
      }
      return { ok: false, reason: 'INVALID_CONTACT' };
    }
    return this.requestInflow(`contact-${via.toLowerCase()}`);
  }
  private flushRepeatSummary(where: string) {
    if (this.repeatSuppressedThisEntry > 0) {
      this.log(`REJECT-SUMMARY ${where} suppressedThisEntry=${this.repeatSuppressedThisEntry} suppressedTotal=${this.repeatSuppressedTotal} state=${this.state}`);
      this.repeatSuppressedThisEntry = 0;
    }
  }
  exit() { this.flushRepeatSummary('exit'); this.inside = false;
    this.rejectedThisEntry = false; this.repeatRejectedThisEntry = false;
    this.log(`EXIT state=${this.state}`); }
  // The ONLY entry from the input side: a request event, not a write.
  // Accepted only at progress01=0; on accept, progress01 leaves 0 in the
  // same synchronous call stack (one fixed-step worth), so the derived
  // trigger lock is true immediately and same-frame repeat callbacks
  // reject. TRANSITION/W2 requests never restart, reverse or stack.
  requestInflow(source: string): { ok: boolean; reason: string } {
    if (this._progress01 > 0 || this.advancing) {
      const r = `REPEAT_${this.state}`;
      if (!this.repeatRejectedThisEntry) {
        this.repeatRejectedThisEntry = true;
        this.rejected.push(r); this.log(`REJECT ${r} source=${source} progress01=${this._progress01.toFixed(4)}`);
      } else {
        this.repeatSuppressedThisEntry++; this.repeatSuppressedTotal++;
        if (this.repeatSuppressedThisEntry % 60 === 0) {
          this.log(`REJECT-SUMMARY heartbeat suppressedThisEntry=${this.repeatSuppressedThisEntry} suppressedTotal=${this.repeatSuppressedTotal} state=${this.state}`);
        }
      }
      return { ok: false, reason: r };
    }
    this.advancing = true; this.acceptedCount++; this.totalAccepted++;
    // WRITE-SITE: accept initial step (derived lock true same call stack)
    this._progress01 = (1 / 60) / this.cfg.transitionSec;
    this.log(`REQUEST-ACCEPTED source=${source} progress01=${this._progress01.toFixed(4)} state=${this.state}`);
    return { ok: true, reason: 'ACCEPTED' };
  }
  // Advance the single source. A tick carrying an old generation (timer
  // or callback scheduled before Reset) is discarded and logged, never
  // applied to the new round.
  tick(dt: number, gen: number = this.generation): { discarded: boolean } {
    if (gen !== this.generation) {
      this.log(`STALE-CALLBACK-DISCARDED gen=${gen} currentGen=${this.generation}`);
      return { discarded: true };
    }
    if (this.advancing && dt > 0) {
      // WRITE-SITE: tick advance (sole progression of the authority source)
      this._progress01 = Math.min(1, this._progress01 + dt / this.cfg.transitionSec);
      if (this._progress01 >= 1) { this.advancing = false; this.log('W2-REACHED progress01=1'); }
    }
    return { discarded: false };
  }
  // Reset step 2: invalidate old timers/callbacks/transactions.
  bumpGeneration(): number {
    this.generation++; this.advancing = false;
    this.log(`GENERATION-BUMP gen=${this.generation} old tasks invalidated`);
    return this.generation;
  }
  // Reset step 5: the single water-state write of the whole Reset.
  // Derived quantities follow progress01=0; they are never cleared one
  // by one (that would create multiple fact sources).
  resetWriteZero() {
    // WRITE-SITE: reset zero (only water write in Reset nine steps)
    this._progress01 = 0;
    this.flushRepeatSummary('reset');
    this.advancing = false; this.inside = false; this.rejectedThisEntry = false;
    this.repeatRejectedThisEntry = false;
    this.log('RESET-WRITE-ZERO progress01=0 state=W1 derived follow');
  }
  // Guard: any attempt to write a derived quantity directly is
  // recognized and rejected (E2-05/06/14 negative cases).
  guardBypassAttempt(field: string, _value: unknown): { ok: boolean; reason: string } {
    const r = `BYPASS_${field}`;
    this.rejected.push(r);
    this.log(`REJECT ${r} derived quantities are read-only, progress01 unchanged=${this._progress01.toFixed(4)}`);
    return { ok: false, reason: r };
  }
  snapshot(): string {
    return `progress01=${this._progress01.toFixed(4)} state=${this.state}`
      + ` gateOpen01=${this.gateOpen01.toFixed(4)} waterY=${this.waterY.toFixed(3)}`
      + ` platformTopY=${this.platformTopY.toFixed(3)} triggerLocked=${this.triggerLocked}`
      + ` advancing=${this.advancing} gen=${this.generation}`
      + ` accepted=${this.acceptedCount} totalAccepted=${this.totalAccepted}`
      + ` rejectedHist=${this.rejected.length} repeatSuppressed=${this.repeatSuppressedTotal} eventsHist=${this.events.length}`;
  }
}
// Reset nine steps (design 16, task order): strict sequence machine.
// Out-of-order completion or an explicit fail halts the reset; input
// opens only after the final step. Failure never declares success.
export const RESET_STEPS = ['STOP-INPUT', 'INVALIDATE-OLD', 'CLEAR-ACTION-STATE',
  'CLEAR-VELOCITY-GO-HOME', 'WRITE-PROGRESS-ZERO', 'DERIVED-TO-W1',
  'WAIT-SYNC', 'SAFETY-CHECK', 'OPEN-INPUT'] as const;
export class ResetSequencer {
  private next = 0; active = false; halted = false; done = false;
  inputOpen = false; failedStep = ''; failReason = '';
  completed: string[] = [];
  begin() { this.active = true; this.inputOpen = false; }
  complete(step: string): { ok: boolean; reason: string } {
    if (!this.active || this.halted || this.done) return { ok: false, reason: 'NOT-ACTIVE' };
    const expected = RESET_STEPS[this.next];
    if (step !== expected) {
      return this.fail(step, `OUT-OF-ORDER expected=${expected}`);
    }
    this.completed.push(step); this.next++;
    if (this.next >= RESET_STEPS.length) {
      this.done = true; this.active = false; this.inputOpen = true;
    }
    return { ok: true, reason: 'OK' };
  }
  fail(step: string, reason: string): { ok: boolean; reason: string } {
    this.halted = true; this.active = false; this.inputOpen = false;
    this.failedStep = step; this.failReason = reason;
    return { ok: false, reason };
  }
}
// R1 P0-02: ONE stable-stand判定 used by STABLE-STAND readout and by
// Reset-on-platform preconditions (no second standard). Geometry:
// bottom gap bounded both sides + centre inside top-face support area
// (excludes side contact / edge hang / hover). Failure reasons explicit.
export function checkStableStand(o: {
  contactNow: boolean; contactSec: number; contactSteps: number;
  playerVel: { x: number; y: number; z: number }; platformVelY: number;
  sheepBottomY: number; platformTopY: number; sheepX: number; sheepZ: number;
}, cfg: typeof WATER_CONFIG = WATER_CONFIG): { ok: boolean; reasons: string[] } {
  const reasons: string[] = [];
  // R2-1: any non-finite/missing physics reading can never be stable
  // (NaN comparisons are false and could otherwise slip past bounds).
  const readings = [o.contactSec, o.contactSteps, o.playerVel?.x, o.playerVel?.y,
    o.playerVel?.z, o.platformVelY, o.sheepBottomY, o.platformTopY, o.sheepX, o.sheepZ];
  if (!readings.every(v => typeof v === 'number' && Number.isFinite(v))) {
    reasons.push('NON-FINITE-READING');
  }
  if (!o.contactNow) reasons.push('NO-REAL-CONTACT');
  if (!(o.contactSec >= cfg.stableSec)) reasons.push('CONTACT-TOO-SHORT');
  if (!(o.contactSteps >= cfg.stableMinContactSteps)) reasons.push('CONTACT-STEPS-SHORT');
  if (Math.abs(o.playerVel.y - o.platformVelY) > cfg.stableVelTol) reasons.push('VERTICAL-VEL-UNSTABLE');
  if (Math.hypot(o.playerVel.x, o.playerVel.z) > cfg.stableHorizTol) reasons.push('HORIZ-VEL-UNSTABLE');
  const gap = o.sheepBottomY - o.platformTopY;
  if (!(gap >= cfg.stableBottomGapMin)) reasons.push('BOTTOM-GAP-BELOW-MIN-PENETRATION');
  if (!(gap <= cfg.stableBottomGapMax)) reasons.push('BOTTOM-GAP-ABOVE-MAX-HOVER');
  if (Math.abs(o.sheepX - cfg.platform.x) > cfg.platform.halfX - cfg.stableSupportMargin
    || Math.abs(o.sheepZ - cfg.platform.z) > cfg.platform.halfZ - cfg.stableSupportMargin) {
    reasons.push('OUTSIDE-TOP-SUPPORT-AREA');
  }
  return { ok: reasons.length === 0, reasons };
}
// Reset-on-platform five real-boarding preconditions (design 17).
// Any missing item => INVALID sample, never counted as PASS.
export function checkPlatformPreconditions(o: {
  progress01: number; boardedNormally: boolean; contactNow: boolean;
  contactSec: number; contactSteps: number;
  playerVel: { x: number; y: number; z: number };
  platformVelY: number; sheepBottomY: number; platformTopY: number;
  sheepX: number; sheepZ: number; readingsLogged: boolean;
}, cfg: typeof WATER_CONFIG = WATER_CONFIG): { ok: boolean; invalidReasons: string[] } {
  const reasons: string[] = [];
  if (!(o.progress01 >= 1)) reasons.push('NOT-W2');
  if (!o.boardedNormally) reasons.push('NOT-NORMAL-BOARDING');
  reasons.push(...checkStableStand(o, cfg).reasons);
  if (!o.readingsLogged) reasons.push('NO-PRE-RESET-READINGS');
  return { ok: reasons.length === 0, invalidReasons: reasons };
}
// R1 P0-03: Reset final safety判定. EVERY check enters `safe`; any
// failure => RESET-FAILED, input stays closed. Pure function so E2 can
// flip each check individually; fixture feeds real Bullet readings.
export function checkResetSafety(o: {
  playerPos: { x: number; y: number; z: number };
  playerVel: { x: number; y: number; z: number };
  playerAngVel: { x: number; y: number; z: number };
  groundContact: boolean; platformCenterY: number;
  progress01: number; waterY: number; gateOpen01: number; platformTopY: number;
  staleDiscarded: boolean; generation: number; oldGeneration: number;
  inputOpen: boolean; stuck: boolean; stuckDetail?: string;
}, cfg: typeof WATER_CONFIG = WATER_CONFIG): { safe: boolean; failedChecks: string[] } {
  const failed: string[] = [];
  const readings = [o.playerPos?.x, o.playerPos?.y, o.playerPos?.z,
    o.playerVel?.x, o.playerVel?.y, o.playerVel?.z,
    o.playerAngVel?.x, o.playerAngVel?.y, o.playerAngVel?.z,
    o.platformCenterY, o.progress01, o.waterY, o.gateOpen01, o.platformTopY];
  if (!readings.every(v => typeof v === 'number' && Number.isFinite(v))) {
    failed.push('NON-FINITE-READING');
  }
  // R2-2: real stuck result (checkStuck geometry vs scene solids)
  // enters the final判定; log text alone never counts.
  if (o.stuck) failed.push('STUCK');
  const bottomY = o.playerPos.y - (cfg.capsuleCylinderHeight / 2 + cfg.capsuleRadius);
  if (!(Math.abs(o.playerPos.x - cfg.home.x) < 0.15)) failed.push('POS-X');
  if (!(Math.abs(o.playerPos.z - cfg.home.z) < 0.15)) failed.push('POS-Z');
  // Y: near safe start, bottom not penetrated below ground (top 0.02)
  // and not hovering/falling high above it.
  if (!(Math.abs(o.playerPos.y - cfg.home.y) < 0.25)) failed.push('POS-Y');
  if (!(bottomY >= -0.08)) failed.push('PENETRATION');
  if (!(bottomY <= 0.17)) failed.push('HOVER-OR-FALLING');
  if (!(Math.hypot(o.playerVel.x, o.playerVel.y, o.playerVel.z) < 0.35)) failed.push('LIN-VEL');
  if (!(o.playerVel.y > -0.5)) failed.push('FALLING-VEL');
  if (!(Math.hypot(o.playerAngVel.x, o.playerAngVel.y, o.playerAngVel.z) < 0.35)) failed.push('ANG-VEL');
  if (!o.groundContact) failed.push('NO-GROUND-CONTACT');
  const derivedCenterY = cfg.platformLowTopY - cfg.platform.thickness / 2;
  if (!(Math.abs(o.platformCenterY - derivedCenterY) < 0.01)) failed.push('PLATFORM-NOT-W1');
  if (!(o.progress01 === 0)) failed.push('PROGRESS-NOT-ZERO');
  if (!(Math.abs(o.waterY - cfg.waterLowY) < 1e-9
    && o.gateOpen01 === 0
    && Math.abs(o.platformTopY - cfg.platformLowTopY) < 1e-9)) failed.push('DERIVED-NOT-W1');
  if (!o.staleDiscarded || !(o.generation > o.oldGeneration)) failed.push('STALE-GEN-ALIVE');
  if (o.inputOpen) failed.push('INPUT-OPEN-EARLY');
  return { safe: failed.length === 0, failedChecks: failed };
}

// R2-1: consecutive REAL physics-step contact counter. The fixture
// disables autoSimulation and manually steps Bullet one fixed step at
// a time (PhysicsSystem.step(fixedTimeStep)); after each such step it
// calls onPhysicsStep(contactFlag). Render frames never call this.
// Contact interruption clears the count (no accumulation across gaps).
export class ContactStepCounter {
  steps = 0;
  onPhysicsStep(contactNow: boolean): number {
    this.steps = contactNow ? this.steps + 1 : 0;
    return this.steps;
  }
  clear() { this.steps = 0; }
}
// R2-2: scene solid boxes (centre + half extents), mirroring the
// fixture BUILD geometry. Platform Y is runtime (derived), injected.
export const SCENE_SOLIDS = [
  { name: 'GroundSafety', x: 0, y: -0.5, z: 0, hx: 12, hy: 0.5, hz: 5 },
  { name: 'StartPad', x: WATER_CONFIG.home.x, y: 0.01, z: 0, hx: 1, hy: 0.01, hz: 1 },
  { name: 'DockStep', x: 2.2, y: 0.35, z: 0, hx: 0.6, hy: 0.35, hz: 1.2 },
  { name: 'HighLedge', x: 7.4, y: 1.15, z: 0, hx: 1.8, hy: 1.15, hz: 1.2 },
  { name: 'Platform', x: WATER_CONFIG.platform.x, y: 0, z: WATER_CONFIG.platform.z,
    hx: WATER_CONFIG.platform.halfX, hy: WATER_CONFIG.platform.thickness / 2,
    hz: WATER_CONFIG.platform.halfZ },
];
// Stuck = capsule body abnormally embedded in / blocked by a solid:
// capsule AABB (radius horizontally, half-height vertically) overlaps
// a solid box with penetration > tol on the horizontal axes while the
// capsule centre is below the box top (side embedding), or the centre
// is inside the box. Normal support contact (bottom resting on a top
// face, centre above it) is NOT stuck. Non-finite pos => stuck (fail
// closed). Pure geometry on real node position + real box placement;
// evaluated at Reset safety time, result feeds checkResetSafety.
export function checkStuck(playerPos: { x: number; y: number; z: number },
    platformCenterY: number,
    cfg: typeof WATER_CONFIG = WATER_CONFIG): { stuck: boolean; detail: string } {
  if (![playerPos?.x, playerPos?.y, playerPos?.z, platformCenterY]
    .every(v => typeof v === 'number' && Number.isFinite(v))) {
    return { stuck: true, detail: 'NON-FINITE-POS' };
  }
  const r = cfg.capsuleRadius;
  const halfH = cfg.capsuleCylinderHeight / 2 + r;
  const tol = 0.02; // TEST-ONLY contact tolerance, not a frozen parameter
  for (const b of SCENE_SOLIDS) {
    const by = b.name === 'Platform' ? platformCenterY : b.y;
    const top = by + b.hy;
    const overlapX = (b.hx + r) - Math.abs(playerPos.x - b.x);
    const overlapZ = (b.hz + r) - Math.abs(playerPos.z - b.z);
    const overlapY = (b.hy + halfH) - Math.abs(playerPos.y - by);
    if (overlapX <= tol || overlapZ <= tol || overlapY <= tol) continue;
    const centreInside = Math.abs(playerPos.x - b.x) < b.hx
      && Math.abs(playerPos.z - b.z) < b.hz
      && playerPos.y > by - b.hy && playerPos.y < top;
    const sideEmbedded = playerPos.y < top - tol
      && Math.min(overlapX, overlapZ) > tol;
    if (centreInside || sideEmbedded) {
      return { stuck: true,
        detail: `${b.name} overlap=(${overlapX.toFixed(3)},${overlapY.toFixed(3)},${overlapZ.toFixed(3)}) centreY=${playerPos.y.toFixed(3)} boxTop=${top.toFixed(3)}` };
    }
  }
  return { stuck: false, detail: 'none' };
}

// R5 SAMPLE gate (2026-12-23 R4 E3 af82: 151 SAMPLE lines, 62% of log
// bytes, while standing still on raised platform). Pure logic: emit on
// state-key change immediately, else at caller interval (500ms moving /
// transition, 5000ms stationary heartbeat); never emit when inactive or
// halted/done. Suppressed polls counted so evidence volume is auditable
// in each emitted SAMPLE (suppressedSamples=), not silently dropped.
export class SampleGate {
  private lastKey = ''; private lastEmitMs = -Infinity;
  suppressed = 0; emitted = 0;
  shouldSample(nowMs: number, key: string, active: boolean,
      haltedOrDone: boolean, intervalMs: number): boolean {
    if (!active || haltedOrDone || !Number.isFinite(nowMs)) return false;
    if (key !== this.lastKey || nowMs - this.lastEmitMs >= intervalMs) {
      this.lastKey = key; this.lastEmitMs = nowMs; this.emitted++;
      return true;
    }
    this.suppressed++; return false;
  }
}

// R6 Reset wait decision (task YLJ-PHASE2C-...-R6): in manual stepping
// the wait bound is REAL Bullet physics steps only. Render frames
// reaching 45 (120/240Hz displays) must never finish the wait while
// physics steps are short and the sheep has not settled. Finish only
// on (waitedSteps>=2 && settled) or waitedSteps>=45. Frame bound is a
// fallback ONLY when manual stepping is unavailable. Thresholds
// unchanged (min2/max45); safety判定/fail-closed unchanged.
export function resetWaitDecision(o: {
  manualStepOk: boolean; waitedSteps: number; waitedFrames: number;
  settled: boolean; minSteps?: number; maxSteps?: number;
}): { finish: boolean; reason: string } {
  const min = o.minSteps ?? 2, max = o.maxSteps ?? 45;
  if (o.manualStepOk) {
    if (o.waitedSteps >= min && o.settled) return { finish: true, reason: 'SETTLED' };
    if (o.waitedSteps >= max) return { finish: true, reason: 'MAX-PHYSICS-STEPS' };
    return { finish: false, reason: 'WAIT-PHYSICS-STEPS' };
  }
  if (o.waitedFrames >= min && o.settled) return { finish: true, reason: 'FALLBACK-SETTLED' };
  if (o.waitedFrames >= max) return { finish: true, reason: 'FALLBACK-MAX-FRAMES' };
  return { finish: false, reason: 'WAIT-FALLBACK-FRAMES' };
}

// R6 gear mechanical sound gate: one accepted trigger = one play;
// never overlap while playing; unloaded clip never plays (caller logs
// AUDIO-LOAD-FAIL, never claims success); clear() on Reset stops the
// gate so the next real accepted trigger may play again.
export class GearSoundGate {
  private playingUntilMs = -Infinity; plays = 0; skipped = 0;
  private durationMs: number;
  constructor(durationMs: number = 600) { this.durationMs = durationMs; }
  tryPlay(nowMs: number, loaded: boolean): { ok: boolean; reason: string } {
    if (!loaded) { this.skipped++; return { ok: false, reason: 'NOT-LOADED' }; }
    if (!Number.isFinite(nowMs)) { this.skipped++; return { ok: false, reason: 'NON-FINITE-TIME' }; }
    if (nowMs < this.playingUntilMs) { this.skipped++; return { ok: false, reason: 'ALREADY-PLAYING' }; }
    this.playingUntilMs = nowMs + this.durationMs; this.plays++;
    return { ok: true, reason: 'PLAY' };
  }
  clear() { this.playingUntilMs = -Infinity; }
}
