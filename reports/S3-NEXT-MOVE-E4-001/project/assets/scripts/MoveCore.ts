// S3-NEXT-MOVE pure joystick logic. No cc import: runtime and E2 share
// this exact module. All numbers TEST-ONLY / NOT-FROZEN.
export const MOVE_CONFIG = {
  testOnly: true,
  radiusPx: 90,        // TEST-ONLY joystick travel radius
  grabRadiusPx: 170,   // TEST-ONLY begin-touch acceptance radius
  deadzone: 0.12,      // TEST-ONLY, rescaled so analog range stays usable
  baseX: -430, baseY: -230, // TEST-ONLY canvas-local base position
};
export interface InputXY { x: number; y: number }
// Offset in px from joystick base (y up) -> analog vector, magnitude <=1.
// Deadzone is rescaled: just past deadzone starts near 0, full travel =1.
export function vectorFromOffset(dx: number, dy: number,
    radiusPx: number, deadzone: number): InputXY {
  if (![dx, dy, radiusPx, deadzone].every(Number.isFinite) || radiusPx <= 0)
    return { x: 0, y: 0 };
  const mag = Math.hypot(dx, dy) / radiusPx;
  if (mag < deadzone) return { x: 0, y: 0 };
  const scaled = Math.min(1, (mag - deadzone) / (1 - deadzone));
  const len = Math.hypot(dx, dy) || 1;
  return { x: dx / len * scaled, y: dy / len * scaled };
}
export function octantName(v: InputXY): string {
  if (!Number.isFinite(v.x) || !Number.isFinite(v.y)
    || Math.hypot(v.x, v.y) < 0.5) return 'NONE';
  const names = ['E', 'NE', 'N', 'NW', 'W', 'SW', 'S', 'SE'];
  const idx = ((Math.round(Math.atan2(v.y, v.x) / (Math.PI / 4)) % 8) + 8) % 8;
  return names[idx];
}
// One-pointer ownership: the first pointer owns the joystick until its
// own end/cancel; other pointers can neither move nor end it. clear()
// (blur/reset) always releases ownership and zeroes the vector, so a
// stale direction can never be inherited by the next gesture.
export class JoystickState {
  activeId: string | null = null;
  vector: InputXY = { x: 0, y: 0 };
  begin(id: string, dx: number, dy: number): boolean {
    if (this.activeId !== null) return false;
    this.activeId = id;
    this.vector = vectorFromOffset(dx, dy, MOVE_CONFIG.radiusPx, MOVE_CONFIG.deadzone);
    return true;
  }
  move(id: string, dx: number, dy: number): boolean {
    if (this.activeId === null || id !== this.activeId) return false;
    this.vector = vectorFromOffset(dx, dy, MOVE_CONFIG.radiusPx, MOVE_CONFIG.deadzone);
    return true;
  }
  end(id: string): boolean {
    if (this.activeId === null || id !== this.activeId) return false;
    this.activeId = null; this.vector = { x: 0, y: 0 };
    return true;
  }
  cancel(id: string): boolean { return this.end(id); }
  clear(_reason: string): boolean {
    const was = this.activeId !== null;
    this.activeId = null; this.vector = { x: 0, y: 0 };
    return was;
  }
}
