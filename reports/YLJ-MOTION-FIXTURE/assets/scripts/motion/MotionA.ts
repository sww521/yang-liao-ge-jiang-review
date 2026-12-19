// MotionA: faithful replica of the current greybox baseline.
// Source: reports/ylj006-stage-b2a-src/assets/scripts/GreyboxMain.ts
//   update() line 628:
//     sheepRb.setLinearVelocity(new Vec3(dir.x*MOVE_SPEED, vy, dir.z*MOVE_SPEED))
//   MOVE_SPEED=4.0 (line 27), JUMP_VY=5.6 (28), MAX_FALL=-18 (29),
//   vy = max(vel.y, MAX_FALL); jump sets vy=JUMP_VY when grounded (624-625),
//   input dir normalized (inputDir 613-620), physics fixedTimeStep=1/60,
//   maxSubSteps=4 (line 86).
// Every RENDER frame the horizontal velocity is overwritten. No external
// retention channel, no state arbitration, no internal parameters.
// Registered differences vs greybox (cannot be identical by construction):
//  - input comes from FixtureInput script, not keyboard/touch;
//  - analog magnitude is normalized exactly like greybox inputDir
//    (50% stick still yields full speed; T1 records this behaviour);
//  - external impulse/burst events are applied by A as sole owner at the
//    event step (delta-v added once), then the next render frame
//    overwrites horizontal velocity. In the greybox no such event system
//    exists; this is the fixture's way to expose A to the same events.
//    Survival in physics steps depends on render/physics timing (N
//    substeps in the frame) and is MEASURED, never preset (plan R1.1).
import { FIXED, len2 } from '../core/types';
import type { ForceEvent, InputSignal, Vec2, Vec3Like } from '../core/types';

export class MotionA {
  readonly id = 'A';
  state = 'GroundMove'; // equivalent marker only; A has no state machine
  overwriteCount = 0;

  // Called once per render frame by the fixture controller.
  onRenderFrame(input: InputSignal, vel: Vec3Like, grounded: boolean,
                supportVel: Vec2 = { x: 0, z: 0 }): Vec3Like {
    const d = len2(input.move) > 0
      ? { x: input.move.x / len2(input.move), z: input.move.z / len2(input.move) }
      : { x: 0, z: 0 };
    let vy = Math.max(vel.y, FIXED.maxFall);
    if (input.jump && grounded) vy = FIXED.jumpVy;
    this.overwriteCount++;
    this.state = grounded ? 'GroundMove' : 'Air';
    // R4: target synthesis only (never vel += supportVel): one copy.
    return { x: supportVel.x + d.x * FIXED.targetSpeed, y: vy,
             z: supportVel.z + d.z * FIXED.targetSpeed };
  }
  // Sole-owner handling of an impulse event: delta-v added once.
  onImpulse(ev: ForceEvent, vel: Vec3Like): Vec3Like {
    return { x: vel.x + ev.dir.x * ev.dv, y: vel.y + ev.vy, z: vel.z + ev.dir.z * ev.dv };
  }
  // Burst single trigger: velocity set toward burst档位 once; the next
  // render-frame overwrite is expected to erase most of it (measured).
  onBurst(input: InputSignal, vel: Vec3Like): Vec3Like {
    const d = len2(input.burstDir) > 0
      ? { x: input.burstDir.x / len2(input.burstDir), z: input.burstDir.z / len2(input.burstDir) }
      : { x: 1, z: 0 };
    return { x: d.x * input.burstSpeed, y: vel.y, z: d.z * input.burstSpeed };
  }
  // Continuous force: A has no channel; fixture applies accel*dt as
  // delta-v each physics step (owner-applied), overwrite still applies
  // per render frame. Brace has no effect in A (no such mechanism).
  onContinuous(ev: ForceEvent, vel: Vec3Like, dt: number): Vec3Like {
    return { x: vel.x + ev.dir.x * ev.dv * dt, y: vel.y + ev.vy * dt, z: vel.z + ev.dir.z * ev.dv * dt };
  }
  reset(): void { this.overwriteCount = 0; this.state = 'GroundMove'; }
}
