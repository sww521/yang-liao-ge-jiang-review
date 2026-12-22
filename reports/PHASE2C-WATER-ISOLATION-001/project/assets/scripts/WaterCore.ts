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
  gear: { x: -1, z: 0, validHalfX: 0.9, validHalfZ: 0.9,
    triggerHalfX: 0.8, triggerHalfZ: 0.8, maxCenterY: 1.2 },
  marksY: [0.5, 1.0, 1.5], // TEST-ONLY waterline marks (environment readout)
  stableSec: 1.0, stableVelTol: 0.35, stableHorizTol: 0.35, // TEST-ONLY frozen for E3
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
    this.inside = true; this.rejectedThisEntry = false;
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
  exit() { this.inside = false; this.rejectedThisEntry = false; this.log(`EXIT state=${this.state}`); }
  // The ONLY entry from the input side: a request event, not a write.
  // Accepted only at progress01=0; on accept, progress01 leaves 0 in the
  // same synchronous call stack (one fixed-step worth), so the derived
  // trigger lock is true immediately and same-frame repeat callbacks
  // reject. TRANSITION/W2 requests never restart, reverse or stack.
  requestInflow(source: string): { ok: boolean; reason: string } {
    if (this._progress01 > 0 || this.advancing) {
      const r = `REPEAT_${this.state}`;
      this.rejected.push(r); this.log(`REJECT ${r} source=${source} progress01=${this._progress01.toFixed(4)}`);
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
    this.advancing = false; this.inside = false; this.rejectedThisEntry = false;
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
      + ` rejectedHist=${this.rejected.length} eventsHist=${this.events.length}`;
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
// Reset-on-platform five real-boarding preconditions (design 17).
// Any missing item => INVALID sample, never counted as PASS.
export function checkPlatformPreconditions(o: {
  progress01: number; boardedNormally: boolean; contactNow: boolean;
  contactSec: number; playerVel: { x: number; y: number; z: number };
  platformVelY: number; sheepBottomY: number; platformTopY: number;
  sheepX: number; sheepZ: number; readingsLogged: boolean;
}, cfg: typeof WATER_CONFIG = WATER_CONFIG): { ok: boolean; invalidReasons: string[] } {
  const reasons: string[] = [];
  if (!(o.progress01 >= 1)) reasons.push('NOT-W2');
  if (!o.boardedNormally) reasons.push('NOT-NORMAL-BOARDING');
  if (!o.contactNow) reasons.push('NO-REAL-CONTACT');
  if (!(o.contactSec >= cfg.stableSec)) reasons.push('CONTACT-TOO-SHORT');
  if (Math.abs(o.playerVel.y - o.platformVelY) > cfg.stableVelTol) reasons.push('VERTICAL-VEL-UNSTABLE');
  if (Math.hypot(o.playerVel.x, o.playerVel.z) > cfg.stableHorizTol) reasons.push('HORIZ-VEL-UNSTABLE');
  // Geometry: standing ON the top face, not hanging on the side.
  if (!(o.sheepBottomY >= o.platformTopY - 0.08)) reasons.push('NOT-ON-TOP-FACE');
  if (Math.abs(o.sheepX - cfg.platform.x) > cfg.platform.halfX
    || Math.abs(o.sheepZ - cfg.platform.z) > cfg.platform.halfZ) reasons.push('OUTSIDE-PLATFORM-FOOTPRINT');
  if (!o.readingsLogged) reasons.push('NO-PRE-RESET-READINGS');
  return { ok: reasons.length === 0, invalidReasons: reasons };
}
