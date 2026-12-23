// R3.1 pure dynamic route logic. No cc import: runtime and E2 share this
// exact module. Screen input x=right, y=up; camera forward is world -Z,
// so heading to a waypoint south (+Z) of the sheep needs input y<0.
export interface RouteXZ { x: number; z: number }
export const FORWARD_CUBE_INPUT = { x: 0, y: 1 }; // due north (-Z) on cube centerline
export function cubeRouteDecision(pos: RouteXZ, waypoint: RouteXZ, arriveDist = 0.15) {
  if (![pos.x, pos.z, waypoint.x, waypoint.z, arriveDist].every(Number.isFinite)
    || arriveDist < 0) {
    return { valid: false, arrived: false, dist: NaN, input: { x: 0, y: 0 } };
  }
  const dx = waypoint.x - pos.x, dz = waypoint.z - pos.z;
  const dist = Math.hypot(dx, dz);
  if (dist < arriveDist) {
    return { valid: true, arrived: true, dist, input: { ...FORWARD_CUBE_INPUT } };
  }
  return { valid: true, arrived: false, dist, input: { x: dx / dist, y: -dz / dist } };
}
