// Penetration measurement: geometric method (plan 03). Engine contact
// callbacks are auxiliary only; whether Creator 3.8.6+Bullet TS layer
// exposes penetration depth is UNVERIFIED until the API probe runs in E3.
export interface WallPlane { nx: number; nz: number; d: number } // n·p = d, n unit, free side n·p<d
export function penetrationDepth(
  pos: { x: number; z: number }, radius: number, wall: WallPlane): number {
  const dist = wall.d - (wall.nx * pos.x + wall.nz * pos.z); // centre to wall
  return Math.max(0, radius - dist);
}
export function centreCrossedWall(
  pos: { x: number; z: number }, wall: WallPlane): boolean {
  return wall.nx * pos.x + wall.nz * pos.z > wall.d;
}
// Segment vs wall plane crossing (tunnelling check between two steps).
export function segmentCrossesWall(
  a: { x: number; z: number }, b: { x: number; z: number },
  wall: WallPlane): boolean {
  const sa = wall.nx * a.x + wall.nz * a.z - wall.d;
  const sb = wall.nx * b.x + wall.nz * b.z - wall.d;
  return (sa < 0 && sb > 0) || (sa > 0 && sb < 0);
}
