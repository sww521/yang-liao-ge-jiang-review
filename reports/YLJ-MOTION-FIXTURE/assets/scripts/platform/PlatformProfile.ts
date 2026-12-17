// Fixed-trajectory platform profile: trapezoidal velocity (accel-cruise-
// decel) out, dwell, back. Pure function of time so every physics step
// evaluates the same trajectory for A/B/C (plan T7 control variable;
// does NOT decide the formal game platform solution, still OPEN).
export interface PlatformSpec {
  axis: 'x' | 'y'; distance: number; vmax: number; accel: number;
  dwellSec: number;
}
export class PlatformProfile {
  private spec: PlatformSpec;
  private tAcc: number; private tCruise: number; private tLeg: number;
  constructor(spec: PlatformSpec) {
    this.spec = spec;
    this.tAcc = spec.vmax / spec.accel;
    const dAcc = 0.5 * spec.accel * this.tAcc * this.tAcc;
    const dCruise = Math.max(0, spec.distance - 2 * dAcc);
    this.tCruise = dCruise / spec.vmax;
    this.tLeg = 2 * this.tAcc + this.tCruise;
  }
  legDuration(): number { return this.tLeg; }
  cycleDuration(): number { return 2 * (this.tLeg + this.spec.dwellSec); }
  // offset along axis and velocity at time t (seconds from cycle start)
  at(t: number): { offset: number; velocity: number } {
    const cyc = this.cycleDuration();
    let tt = ((t % cyc) + cyc) % cyc;
    const leg = (u: number): { offset: number; velocity: number } => {
      const { accel, vmax } = this.spec;
      if (u < this.tAcc) return { offset: 0.5 * accel * u * u, velocity: accel * u };
      const dAcc = 0.5 * accel * this.tAcc * this.tAcc;
      if (u < this.tAcc + this.tCruise)
        return { offset: dAcc + vmax * (u - this.tAcc), velocity: vmax };
      const w = u - this.tAcc - this.tCruise;
      const off = dAcc + vmax * this.tCruise + vmax * w - 0.5 * accel * w * w;
      return { offset: Math.min(off, this.spec.distance), velocity: Math.max(0, vmax - accel * w) };
    };
    if (tt < this.tLeg) return leg(tt);
    tt -= this.tLeg;
    if (tt < this.spec.dwellSec) return { offset: this.spec.distance, velocity: 0 };
    tt -= this.spec.dwellSec;
    if (tt < this.tLeg) { const r = leg(tt); return { offset: this.spec.distance - r.offset, velocity: -r.velocity }; }
    return { offset: 0, velocity: 0 };
  }
}
