// OPEN-14 target classification policy (isolation project).
// Only explicitly whitelisted fixed obstacles are 'fixed'. Every other
// target is 'unclassified' and must be rejected from gain settlement:
// OPEN target classification must never be guessed or auto-assigned.
export const FIXED_OBSTACLE_WHITELIST: readonly string[] = Object.freeze([
  'ObstacleWall', 'EastBlock', 'WestBlock', 'SouthWall',
]);
export type TopHitClass = 'fixed' | 'unclassified';
export function classifyTarget(nodeName: unknown): TopHitClass {
  return typeof nodeName === 'string' && FIXED_OBSTACLE_WHITELIST.includes(nodeName)
    ? 'fixed' : 'unclassified';
}
