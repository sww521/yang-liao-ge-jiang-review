// S3-02-02 pure logic. No cc import: E2-testable. All numbers TEST-ONLY,
// not frozen production parameters.
export interface Vec2Like { x: number; y: number }
export interface XZ { x: number; z: number }
export const FOUNDATION_CONFIG = {
  testOnly: true,
  moveSpeed: 3.2,          // TEST-ONLY m/s
  capsuleRadius: 0.35,     // TEST-ONLY
  capsuleCylinderHeight: 0.6, // TEST-ONLY
  mass: 5,                 // TEST-ONLY
  gravity: 10,             // TEST-ONLY (isolation precedent, not frozen)
  deadzone: 0.12,          // TEST-ONLY joystick deadzone
  cameraRate: 8,           // TEST-ONLY exponential smoothing /s
  cameraOffset: { x: 0, y: 9, z: 11 }, // TEST-ONLY斜俯视
  home: { x: 0, y: 0.66, z: 3 }, // TEST-ONLY near rest (capsule half 0.65) so Reset verify can settle
  modelY: -0.65, modelYawDeg: 180, modelScale: 1, // historical mount contract
};
// Screen input (x right, y up) -> world XZ via camera forward/right
// projected on XZ plane (Gemini参谋采纳: avoids斜俯视错位感).
export function mapInputToWorld(input: Vec2Like, camForward: XZ, camRight: XZ): XZ {
  if (![input.x, input.y, camForward.x, camForward.z, camRight.x, camRight.z]
    .every(Number.isFinite)) return { x: 0, z: 0 };
  const mag = Math.hypot(input.x, input.y);
  if (mag < FOUNDATION_CONFIG.deadzone) return { x: 0, z: 0 };
  const ix = input.x / Math.max(mag, 1), iy = input.y / Math.max(mag, 1);
  const nf = Math.hypot(camForward.x, camForward.z) || 1;
  const nr = Math.hypot(camRight.x, camRight.z) || 1;
  let x = camRight.x / nr * ix + camForward.x / nf * iy;
  let z = camRight.z / nr * ix + camForward.z / nf * iy;
  const len = Math.hypot(x, z);
  if (len > 1) { x /= len; z /= len; }
  return { x, z };
}
export function smoothFactor(rate: number, dt: number): number {
  if (!Number.isFinite(rate) || !Number.isFinite(dt) || dt <= 0 || rate <= 0) return 0;
  return 1 - Math.exp(-rate * dt);
}
// Single-writer registry: each node transform has exactly one writer.
export class WriteOwnership {
  owners = new Map<string, string>();
  conflicts: string[] = [];
  claim(node: string, writer: string): { ok: boolean; reason: string } {
    const cur = this.owners.get(node);
    if (cur === undefined || cur === writer) {
      this.owners.set(node, writer); return { ok: true, reason: 'OK' };
    }
    const reason = `WRITE-CONFLICT node=${node} owner=${cur} rejected=${writer}`;
    this.conflicts.push(reason); return { ok: false, reason };
  }
}
// D1 future actions: interface only in S3-02-02. Never implemented here,
// never Charge/Sprint (rejected old玩法, OPEN-23 probe not接入).
export type D1Action = 'jump' | 'burst' | 'brace' | 'topHit';
export function requestD1Action(action: string): { accepted: boolean; reason: string } {
  void action;
  return { accepted: false, reason: 'INTERFACE-ONLY-NOT-IMPLEMENTED' };
}
export function maxDrift(samples: { x: number; y: number; z: number }[]): number {
  if (samples.length < 2) return 0;
  const a = samples[0]; let m = 0;
  for (const s of samples) m = Math.max(m,
    Math.hypot(s.x - a.x, s.y - a.y, s.z - a.z));
  return m;
}
// R1 H2: current-contact tracker. Canonical pair key, reference counted:
// Enter increments, Exit decrements/removes. History != current state.
// Never cleared on Reset (Bullet will not re-fire Enter for a persisting
// contact); state is maintained continuously by real Enter/Exit events.
export class ContactTracker {
  private counts = new Map<string, number>();
  static key(a: string, b: string): string { return [a, b].sort().join(':'); }
  enter(a: string, b: string): number {
    const k = ContactTracker.key(a, b);
    const n = (this.counts.get(k) ?? 0) + 1; this.counts.set(k, n); return n;
  }
  exit(a: string, b: string): number {
    const k = ContactTracker.key(a, b);
    const n = (this.counts.get(k) ?? 0) - 1;
    if (n <= 0) { this.counts.delete(k); return 0; }
    this.counts.set(k, n); return n;
  }
  has(a: string, b: string): boolean {
    return (this.counts.get(ContactTracker.key(a, b)) ?? 0) > 0;
  }
  snapshot(): string[] {
    return [...this.counts.entries()].map(([k, n]) => `${k}x${n}`).sort();
  }
}
// R1 H1: Reset verification thresholds. Isolation acceptance only,
// NOT frozen production parameters.
export const RESET_TOLERANCES = { posM: 0.05, velMs: 0.05, angVelRadS: 0.05,
  rotDeg: 1, minWaitSteps: 1, maxWaitSteps: 45 };
export interface Vec3Like { x: number; y: number; z: number }
export interface ResetState {
  sheepPos: Vec3Like; cubePos: Vec3Like; sheepHome: Vec3Like; cubeHome: Vec3Like;
  sheepLin: Vec3Like; sheepAng: Vec3Like; cubeLin: Vec3Like; cubeAng: Vec3Like;
  cubeRotDeg: number; syncOk: boolean; waitedSteps: number;
}
export function checkResetState(s: ResetState): { ok: boolean; failures: string[] } {
  const f: string[] = []; const T = RESET_TOLERANCES;
  const dist = (a: Vec3Like, b: Vec3Like) => Math.hypot(a.x-b.x, a.y-b.y, a.z-b.z);
  const mag = (a: Vec3Like) => Math.hypot(a.x, a.y, a.z);
  const finite = (a: Vec3Like) => [a.x, a.y, a.z].every(Number.isFinite);
  if (!finite(s.sheepPos) || dist(s.sheepPos, s.sheepHome) > T.posM) f.push('SHEEP-POS');
  if (!finite(s.cubePos) || dist(s.cubePos, s.cubeHome) > T.posM) f.push('CUBE-POS');
  if (!finite(s.sheepLin) || mag(s.sheepLin) >= T.velMs) f.push('SHEEP-LINVEL');
  if (!finite(s.sheepAng) || mag(s.sheepAng) >= T.angVelRadS) f.push('SHEEP-ANGVEL');
  if (!finite(s.cubeLin) || mag(s.cubeLin) >= T.velMs) f.push('CUBE-LINVEL');
  if (!finite(s.cubeAng) || mag(s.cubeAng) >= T.angVelRadS) f.push('CUBE-ANGVEL');
  if (!Number.isFinite(s.cubeRotDeg) || Math.abs(s.cubeRotDeg) > T.rotDeg) f.push('CUBE-ROT');
  if (!s.syncOk) f.push('SYNC');
  if (!Number.isFinite(s.waitedSteps) || s.waitedSteps < T.minWaitSteps) f.push('WAIT-STEPS');
  return { ok: f.length === 0, failures: f };
}
// Yaw so model (mounted yaw180) faces move dir; runtime applies to VisualRoot only.
// Model native faces +Z; Skeleton mount yaw=modelYawDeg=180 inside VisualRoot.
// Unique VisualRoot yaw: dir(0,-1)->0, (0,1)->180, (1,0)->270, (-1,0)->90,
// diag(1,-1)->315. Zero/non-finite dir returns 180 (finite, no NaN).
export function facingYawDeg(dir: XZ): number {
  if (!Number.isFinite(dir.x) || !Number.isFinite(dir.z) ||
    (dir.x === 0 && dir.z === 0)) return 180;
  return (Math.atan2(dir.x, dir.z) * 180 / Math.PI + 180 + 360) % 360;
}
// R1-R2 H4: auto test may enter idle-drift ONLY if start Reset verified.
// Failure is fail-closed BLOCKED, zero input, PASS impossible.
export function autoStartDecision(ok: boolean, reason?: string) {
  const proceed = ok === true;
  return { proceed, phase: proceed ? 'idle-drift' : 'BLOCKED',
    resetStartVerified: proceed, input: { x: 0, y: 0 },
    passAllowed: proceed, reason: proceed ? 'OK' : (reason && reason.length ? reason : 'RESET-VERIFY-FAILED') };
}
// R1-R2 O1 (optional): insufficient drift samples are INVALID, never zero-drift PASS.
export function evaluateDrift(samples: { x: number; y: number; z: number }[]) {
  const valid = samples.length >= 2 && samples.every(s => [s.x,s.y,s.z].every(Number.isFinite));
  return { valid, samples: samples.length, drift: valid ? maxDrift(samples) : NaN };
}
