// MotionB: input acceleration + damping, force-driven.
// Per physics step the owner computes a horizontal force:
//   a = clamp( damp * (targetVel - vel), accelCap )
// targetVel = move * targetSpeed (analog magnitude kept).
// damp differs with/without input and while bracing (registered params).
// External impulse: delta-v applied once by owner (impulseMask fraction
// kept), then damping naturally decays it toward target. Burst: delta-v
// toward burst档位 once. No hard velocity zeroing anywhere (plan 03).
import { B_PARAMS, FIXED, clampMag } from '../core/types.ts';
import type { BParams, ForceEvent, InputSignal, Vec2, Vec3Like } from '../core/types.ts';

export class MotionB {
  readonly id = 'B';
  state = 'GroundMove';
  private p: BParams;
  constructor(params: BParams = B_PARAMS) { this.p = params; }
  params(): BParams { return { ...this.p }; }

  // Returns horizontal force (N) to apply this physics step.
  stepForce(input: InputSignal, vel: Vec3Like, grounded: boolean,
            continuous: ForceEvent[],
            supportVel: Vec2 = { x: 0, z: 0 }): Vec2 {
    // R4: damping target is support-relative; params unchanged.
    const target: Vec2 = { x: supportVel.x + input.move.x * FIXED.targetSpeed,
                           z: supportVel.z + input.move.z * FIXED.targetSpeed };
    const hasInput = Math.hypot(input.move.x, input.move.z) > 0.001;
    const damp = input.brace ? this.p.dampBrace
      : hasInput ? this.p.dampInput : this.p.dampIdle;
    const cap = grounded ? this.p.accelGround : this.p.accelAir;
    let a: Vec2 = { x: damp * (target.x - vel.x), z: damp * (target.z - vel.z) };
    a = clampMag(a, cap);
    for (const ev of continuous) { a.x += ev.dir.x * ev.dv; a.z += ev.dir.z * ev.dv; }
    this.state = input.brace ? 'Brace' : grounded ? 'GroundMove' : 'Air';
    return { x: a.x * FIXED.mass, z: a.z * FIXED.mass };
  }
  onImpulse(ev: ForceEvent, vel: Vec3Like): Vec3Like {
    const k = this.p.impulseMask;
    return { x: vel.x + ev.dir.x * ev.dv * k, y: vel.y + ev.vy, z: vel.z + ev.dir.z * ev.dv * k };
  }
  onBurst(input: InputSignal, vel: Vec3Like): Vec3Like {
    const l = Math.hypot(input.burstDir.x, input.burstDir.z) || 1;
    const tx = input.burstDir.x / l * input.burstSpeed;
    const tz = input.burstDir.z / l * input.burstSpeed;
    return { x: vel.x + (tx - vel.x), y: vel.y, z: vel.z + (tz - vel.z) };
  }
  // Vertical continuous force (R1-03): accel sum; caller applies
  // mass*accel as Y force. Impulse vy already added in onImpulse.
  continuousVyAccel(continuous: ForceEvent[]): number {
    let a = 0; for (const ev of continuous) a += ev.vy; return a;
  }
  jumpVy(vel: Vec3Like, grounded: boolean, input: InputSignal): number {
    let vy = Math.max(vel.y, FIXED.maxFall);
    if (input.jump && grounded) vy = FIXED.jumpVy;
    return vy;
  }
  reset(): void { this.state = 'GroundMove'; }
}
