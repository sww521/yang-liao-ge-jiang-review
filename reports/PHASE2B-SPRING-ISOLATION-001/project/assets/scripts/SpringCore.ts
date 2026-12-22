// YLJ-PHASE2B-SPRING-ISOLATION-001 pure spring state machine (no cc import,
// Node-testable). All numbers TEST-ONLY, not production/frozen parameters.
// States: READY -> COMPRESSING -> RELEASE -> AIRBORNE -> LANDED ->
// COOLDOWN -> (sheep truly left trigger zone) -> READY.
// Scheme A: release sets linear velocity once (inverse-solved to target).
// Scheme B: release applies one Bullet impulse, fixed spring direction.
export const SPRING_CONFIG = {
  compressSec: 0.35, cooldownSec: 0.5, flightTimeSec: 1.1,
  gravity: 10, mass: 5, capsuleRadius: 0.35, capsuleCylinderHeight: 0.6,
  spring: { x: 0, z: 0, halfX: 0.6, halfZ: 0.6, triggerHalfX: 0.95, triggerHalfZ: 0.95 },
  target: { x: 5, z: 0, halfX: 1.2, halfZ: 1.2 },
  safety: { minX: -8, maxX: 10, minZ: -4, maxZ: 4 },
};
export type SpringScheme = 'A' | 'B';
export type SpringState = 'READY' | 'COMPRESSING' | 'RELEASE' | 'AIRBORNE' | 'LANDED' | 'COOLDOWN';
export class SpringCore {
  state: SpringState = 'READY';
  scheme: SpringScheme = 'A';
  inside = false;
  triggerCount = 0; releaseCount = 0;
  // V2.1 audit totals: historical cumulative, NEVER zeroed by reset().
  totalTriggers = 0; totalReleases = 0;
  rejected: string[] = []; events: string[] = [];
  lastLanding = '';
  private compressT = 0; private cooldownT = 0; private releasedThisContact = false;
  private rejectedThisEntry = false;
  private cfg: typeof SPRING_CONFIG; private onEvent?: (s: string) => void;
  constructor(cfg: typeof SPRING_CONFIG = SPRING_CONFIG, onEvent?: (s: string) => void) {
    this.cfg = cfg; this.onEvent = onEvent;
  }
  private log(s: string) { this.events.push(s); this.onEvent?.(s); }
  setScheme(s: SpringScheme) { this.scheme = s; this.log(`SCHEME ${s}`); }
  // Valid contact: sheep centre inside trigger footprint, near ground
  // (not falling onto the pad from height), finite coordinates.
  validContact(x: number, y: number, z: number): boolean {
    const s = this.cfg.spring;
    return [x, y, z].every(Number.isFinite)
      && Math.abs(x - s.x) <= s.halfX && Math.abs(z - s.z) <= s.halfZ && y <= 1.2;
  }
  enter(x: number, y: number, z: number): { ok: boolean; reason: string } {
    this.inside = true; this.rejectedThisEntry = false;
    return this.evaluate(x, y, z, 'ENTER');
  }
  // R1: Trigger Enter fires when the capsule edge overlaps (centre may
  // still be outside the valid zone); Stay re-evaluates every physics
  // step so walking into the valid zone compresses exactly once.
  // Invalid rejection is recorded once per entry, not per Stay step.
  stay(x: number, y: number, z: number): { ok: boolean; reason: string } {
    this.inside = true;
    return this.evaluate(x, y, z, 'STAY');
  }
  private evaluate(x: number, y: number, z: number, via: string): { ok: boolean; reason: string } {
    if (!this.validContact(x, y, z)) {
      if (!this.rejectedThisEntry && this.state === 'READY') {
        this.rejectedThisEntry = true;
        this.rejected.push('INVALID_CONTACT'); this.log(`REJECT INVALID_CONTACT via=${via} at (${x.toFixed(2)},${z.toFixed(2)})`);
      }
      return { ok: false, reason: 'INVALID_CONTACT' };
    }
    if (this.state !== 'READY') {
      if (via === 'ENTER') { const r = `NOT_READY_${this.state}`; this.rejected.push(r); this.log(`REJECT ${r}`); }
      return { ok: false, reason: `NOT_READY_${this.state}` };
    }
    this.state = 'COMPRESSING'; this.compressT = this.cfg.compressSec;
    this.releasedThisContact = false; this.triggerCount++; this.totalTriggers++;
    this.log(`COMPRESSING trigger#${this.triggerCount} scheme=${this.scheme} via=${via} at (${x.toFixed(2)},${z.toFixed(2)})`);
    return { ok: true, reason: 'COMPRESSING' };
  }
  rejectedSince(startIdx: number): string[] { return this.rejected.slice(startIdx); }
  exit() {
    this.inside = false; this.rejectedThisEntry = false; this.log(`EXIT state=${this.state}`);
    this.maybeRearm();
  }
  private maybeRearm() {
    if (this.state === 'COOLDOWN' && this.cooldownT <= 0 && !this.inside) {
      this.state = 'READY'; this.log('REARM READY (left trigger zone)');
    }
  }
  // Advance timers. Returns a release instruction exactly once per contact.
  tick(dt: number, fromX: number, fromY: number, fromZ: number):
      { release: boolean; kind?: string; vx?: number; vy?: number; vz?: number } {
    if (this.state === 'COMPRESSING') {
      this.compressT -= dt;
      if (this.compressT <= 0 && !this.releasedThisContact) {
        this.releasedThisContact = true; this.releaseCount++; this.totalReleases++; this.state = 'RELEASE';
        const v = this.releaseVector(fromX, fromY, fromZ);
        this.log(`RELEASE #${this.releaseCount} scheme=${this.scheme} kind=${v.kind} v=(${v.vx.toFixed(3)},${v.vy.toFixed(3)},${v.vz.toFixed(3)})`);
        return { release: true, ...v };
      }
    }
    if (this.state === 'COOLDOWN') { this.cooldownT -= dt; this.maybeRearm(); }
    return { release: false };
  }
  releaseVector(fromX: number, fromY: number, fromZ: number) {
    const c = this.cfg, T = c.flightTimeSec;
    if (this.scheme === 'A') {
      return { kind: 'SET_VELOCITY_ONCE',
        vx: (c.target.x - fromX) / T,
        vy: 0.5 * c.gravity * T + (0.7 - fromY) / T,
        vz: (c.target.z - fromZ) / T };
    }
    // B: fixed-direction impulse sized to the nominal centre-to-centre
    // flight; entry offset is NOT corrected (inherent scheme difference).
    const vx = (c.target.x - c.spring.x) / T, vy = 0.5 * c.gravity * T;
    return { kind: 'APPLY_IMPULSE_ONCE', vx: vx * c.mass, vy: vy * c.mass, vz: 0 };
  }
  airborne() { if (this.state === 'RELEASE') { this.state = 'AIRBORNE'; this.log('AIRBORNE'); } }
  land(x: number, z: number): string {
    if (this.state !== 'AIRBORNE') { this.rejected.push(`LAND_FROM_${this.state}`); return 'REJECTED'; }
    const t = this.cfg.target, s = this.cfg.safety;
    this.lastLanding = Math.abs(x - t.x) <= t.halfX && Math.abs(z - t.z) <= t.halfZ ? 'TARGET'
      : (x >= s.minX && x <= s.maxX && z >= s.minZ && z <= s.maxZ ? 'SAFETY' : 'OUTSIDE');
    this.state = 'LANDED'; this.log(`LANDED ${this.lastLanding} at (${x.toFixed(2)},${z.toFixed(2)})`);
    this.state = 'COOLDOWN'; this.cooldownT = this.cfg.cooldownSec;
    this.log(`COOLDOWN ${this.cfg.cooldownSec}s rearm requires exit`);
    this.maybeRearm();
    return this.lastLanding;
  }
  // V2.1 full field snapshot for Reset evidence (running + trial state;
  // audit totals and rejected/events history are preserved, not zeroed).
  snapshot(): string {
    return `state=${this.state} scheme=${this.scheme} inside=${this.inside}`
      + ` compressT=${this.compressT.toFixed(3)} cooldownT=${this.cooldownT.toFixed(3)}`
      + ` releasedThisContact=${this.releasedThisContact} rejectedThisEntry=${this.rejectedThisEntry}`
      + ` triggerCount=${this.triggerCount} releaseCount=${this.releaseCount}`
      + ` totalTriggers=${this.totalTriggers} totalReleases=${this.totalReleases}`
      + ` lastLanding=${this.lastLanding || 'NONE'} rejectedHist=${this.rejected.length} eventsHist=${this.events.length}`;
  }
  reset() {
    this.state = 'READY'; this.inside = false; this.compressT = 0; this.cooldownT = 0;
    this.releasedThisContact = false; this.rejectedThisEntry = false; this.lastLanding = '';
    // V2.1: current-cycle counts zeroed per V2.0; audit totals preserved.
    this.triggerCount = 0; this.releaseCount = 0;
    this.log('RESET READY');
  }
}
