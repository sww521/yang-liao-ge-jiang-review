// YLJ-MOTION-FIXTURE core types. Pure logic: no 'cc' import, so the same
// files run under Node type-stripping for E2 tests and inside Creator.
// All numeric values are fixture test conditions, NOT formal game params.

export interface Vec2 { x: number; z: number }
export interface Vec3Like { x: number; y: number; z: number }

export type ArchId = 'A' | 'B' | 'C';
export type MotionState =
  'GroundMove' | 'Air' | 'Burst' | 'Brace' | 'Recover' | 'External';

export interface InputSignal {
  move: Vec2;          // joystick vector, magnitude 0..1 (analog kept)
  jump: boolean;       // true only on the step the signal fires
  burst: boolean;      // single trigger (FL-02: press = release at once)
  burstDir: Vec2;      // direction carried by the burst trigger
  burstSpeed: number;  // fixture档位 m/s, 0 when no burst
  brace: boolean;      // held state
}

export const idleInput = (): InputSignal => ({
  move: { x: 0, z: 0 }, jump: false, burst: false,
  burstDir: { x: 1, z: 0 }, burstSpeed: 0, brace: false,
});

export interface ForceEvent {
  id: string;
  kind: 'impulse' | 'continuous';
  dir: Vec2;           // unit-ish direction (x,z); y handled via vy
  dv: number;          // impulse: delta-v m/s; continuous: accel m/s^2
  vy: number;          // vertical delta-v (impulse) or accel (continuous)
  atStep: number;      // physicsStep at which the event fires
  durationSteps: number; // continuous only; impulse = 1
}

export interface FixedConditions {
  capsuleRadius: number; capsuleCylinderHeight: number; mass: number;
  targetSpeed: number; jumpVy: number; maxFall: number;
  fixedTimeStep: number; gravityY: number;
}

// Identical for A/B/C (plan 03 fixed items). Values mirror the current
// greybox baseline where applicable; still fixture conditions only.
export const FIXED: FixedConditions = {
  capsuleRadius: 0.35, capsuleCylinderHeight: 0.6, mass: 5,
  targetSpeed: 4.0, jumpVy: 5.6, maxFall: -18,
  fixedTimeStep: 1 / 60, gravityY: -9.8,
};

export interface BParams {
  accelGround: number; accelAir: number;
  dampInput: number; dampIdle: number; dampBrace: number;
  impulseMask: number; // 0..1, fraction of impulse kept vs input pull
}
export const B_PARAMS: BParams = {
  accelGround: 24, accelAir: 10,
  dampInput: 6, dampIdle: 8, dampBrace: 14,
  impulseMask: 0.85,
};

export interface CParams {
  accelGround: number; accelAir: number;
  extDecayPerSec: number; burstDecayPerSec: number;
  braceClamp: number; externalThreshold: number;
  recoverSteps: number;
}
export const C_PARAMS: CParams = {
  accelGround: 24, accelAir: 10,
  extDecayPerSec: 2.2, burstDecayPerSec: 3.0,
  braceClamp: 0.85, externalThreshold: 1.5,
  recoverSteps: 18,
};

export const len2 = (v: Vec2): number => Math.hypot(v.x, v.z);
export const clampMag = (v: Vec2, max: number): Vec2 => {
  const l = len2(v);
  if (l <= max || l === 0) return { x: v.x, z: v.z };
  const s = max / l; return { x: v.x * s, z: v.z * s };
};
// Move `cur` toward `target` by at most maxDelta (vector form).
export const approach = (cur: Vec2, target: Vec2, maxDelta: number): Vec2 => {
  const dx = target.x - cur.x, dz = target.z - cur.z;
  const d = Math.hypot(dx, dz);
  if (d <= maxDelta || d === 0) return { x: target.x, z: target.z };
  const s = maxDelta / d;
  return { x: cur.x + dx * s, z: cur.z + dz * s };
};
