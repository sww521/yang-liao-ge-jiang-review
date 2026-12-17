// MotionC: motion state machine + external impulse arbitration.
// Single owner synthesizes commanded horizontal velocity each physics step:
//   commanded = inputVel (accel-limited toward target) + extVel (decaying)
// States & priority: Burst > Brace > External > Air > GroundMove;
// Recover is entered after Burst ends / large impulse, ext decays faster
// and input authority ramps back. Air burst signal is recorded as a
// gating observation only (rejected in Air; plan T9, not a product rule).
import { C_PARAMS, FIXED, approach, len2 } from '../core/types';
import type { CParams, ForceEvent, InputSignal, MotionState, Vec2, Vec3Like } from '../core/types';

export interface StateTransition { step: number; renderFrame: number; from: MotionState; to: MotionState; reason: string }

export class MotionC {
  readonly id = 'C';
  state: MotionState = 'GroundMove';
  readonly transitions: StateTransition[] = [];
  airBurstRejected = 0;
  private p: CParams;
  private inputVel: Vec2 = { x: 0, z: 0 };
  private extVel: Vec2 = { x: 0, z: 0 };
  private burstVel: Vec2 = { x: 0, z: 0 };
  private recoverLeft = 0;
  private pendingVy = 0; // vertical impulse delta-v, consumed once (R1-03)
  constructor(params: CParams = C_PARAMS) { this.p = params; }
  params(): CParams { return { ...this.p }; }

  private setState(step: number, to: MotionState, reason: string, renderFrame = 0): void {
    if (to === this.state) return;
    this.transitions.push({ step, renderFrame, from: this.state, to, reason });
    this.state = to;
  }
  onImpulse(ev: ForceEvent, step: number, renderFrame = 0): void {
    this.extVel.x += ev.dir.x * ev.dv; this.extVel.z += ev.dir.z * ev.dv;
    this.pendingVy += ev.vy; // vertical component explicitly handled (R1-03)
    if (len2(this.extVel) > this.p.externalThreshold && this.state !== 'Burst')
      this.setState(step, 'External', `impulse ${ev.id}`, renderFrame);
  }
  onBurst(input: InputSignal, grounded: boolean, step: number, renderFrame = 0): boolean {
    if (!grounded) { this.airBurstRejected++; return false; }
    const l = len2(input.burstDir) || 1;
    this.burstVel = { x: input.burstDir.x / l * input.burstSpeed, z: input.burstDir.z / l * input.burstSpeed };
    this.setState(step, 'Burst', 'burst trigger', renderFrame);
    return true;
  }
  // One physics step. Returns commanded velocity (y handled by caller
  // for gravity/jump, identical rule for all architectures).
  step(input: InputSignal, grounded: boolean, continuous: ForceEvent[],
       dt: number, step: number, renderFrame = 0): Vec2 {
    for (const ev of continuous) {
      this.extVel.x += ev.dir.x * ev.dv * dt;
      this.extVel.z += ev.dir.z * ev.dv * dt;
    }
    const target: Vec2 = { x: input.move.x * FIXED.targetSpeed, z: input.move.z * FIXED.targetSpeed };
    const accel = grounded ? this.p.accelGround : this.p.accelAir;
    this.inputVel = approach(this.inputVel, target, accel * dt);

    // Decay external / burst channels (exponential, no hard zeroing;
    // snap only below 1e-3 to avoid denormal residue).
    const decay = (v: Vec2, rate: number): Vec2 => {
      const k = Math.exp(-rate * dt);
      const r = { x: v.x * k, z: v.z * k };
      return len2(r) < 0.001 ? { x: 0, z: 0 } : r;
    };
    if (this.state === 'Burst') {
      this.burstVel = decay(this.burstVel, this.p.burstDecayPerSec);
      if (len2(this.burstVel) <= FIXED.targetSpeed) {
        this.extVel.x += this.burstVel.x; this.extVel.z += this.burstVel.z;
        this.burstVel = { x: 0, z: 0 };
        this.recoverLeft = this.p.recoverSteps;
        this.setState(step, 'Recover', 'burst decayed to target speed', renderFrame);
      }
    } else {
      this.extVel = decay(this.extVel, this.p.extDecayPerSec
        * (this.state === 'Recover' ? 1.8 : 1));
    }
    if (this.state === 'Recover' && --this.recoverLeft <= 0)
      this.setState(step, grounded ? 'GroundMove' : 'Air', 'recover done', renderFrame);
    if (this.state === 'External' && len2(this.extVel) <= this.p.externalThreshold)
      this.setState(step, grounded ? 'GroundMove' : 'Air', 'external decayed', renderFrame);
    // Brace outranks External (priority Burst > Brace > External):
    // holding brace while pushed must engage resistance immediately.
    if (input.brace && grounded && this.state !== 'Burst' && this.state !== 'Recover')
      this.setState(step, 'Brace', 'brace held', renderFrame);
    else if (this.state !== 'Burst' && this.state !== 'Recover' && this.state !== 'External') {
      if (input.brace && grounded) this.setState(step, 'Brace', 'brace held', renderFrame);
      else if (!grounded) this.setState(step, 'Air', 'airborne', renderFrame);
      else this.setState(step, 'GroundMove', 'grounded', renderFrame);
    }

    let cmd: Vec2;
    if (this.state === 'Burst') {
      // Steering authority limited: input blends 25% during burst.
      cmd = { x: this.burstVel.x + this.inputVel.x * 0.25, z: this.burstVel.z + this.inputVel.z * 0.25 };
    } else if (this.state === 'Brace') {
      // Resist: cancel braceClamp fraction of ext component opposing input
      // direction (or all ext when no input direction given).
      const il = len2(input.move);
      let ex = this.extVel.x, ez = this.extVel.z;
      if (il > 0.001) {
        const ux = input.move.x / il, uz = input.move.z / il;
        const along = ex * ux + ez * uz;
        if (along < 0) { ex -= along * ux * this.p.braceClamp; ez -= along * uz * this.p.braceClamp; }
      } else { ex *= (1 - this.p.braceClamp); ez *= (1 - this.p.braceClamp); }
      cmd = { x: this.inputVel.x + ex, z: this.inputVel.z + ez };
    } else {
      cmd = { x: this.inputVel.x + this.extVel.x, z: this.inputVel.z + this.extVel.z };
    }
    return cmd;
  }
  // Vertical channel (R1-03): pending impulse vy consumed once plus
  // continuous vy accel*dt; gravity itself stays with the rigidbody.
  stepVy(vel: Vec3Like, grounded: boolean, input: InputSignal,
         continuous: ForceEvent[], dt: number): number {
    let vy = this.jumpVy(vel, grounded, input) + this.pendingVy;
    this.pendingVy = 0;
    for (const ev of continuous) vy += ev.vy * dt;
    return Math.max(vy, FIXED.maxFall);
  }
  jumpVy(vel: Vec3Like, grounded: boolean, input: InputSignal): number {
    let vy = Math.max(vel.y, FIXED.maxFall);
    if (input.jump && grounded) vy = FIXED.jumpVy;
    return vy;
  }
  reset(): void {
    this.state = 'GroundMove'; this.transitions.length = 0;
    this.inputVel = { x: 0, z: 0 }; this.extVel = { x: 0, z: 0 };
    this.burstVel = { x: 0, z: 0 }; this.recoverLeft = 0; this.airBurstRejected = 0; this.pendingVy = 0;
  }
}
