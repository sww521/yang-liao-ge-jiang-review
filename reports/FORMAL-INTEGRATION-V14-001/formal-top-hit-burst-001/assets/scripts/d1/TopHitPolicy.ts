// YLJ-V14-TOPHIT-BURST-001 target classification policy.
// Explicit whitelist only; classification is never inferred from mass,
// size, dynamics or name similarity. LightCrate/MediumBlock are
// isolation-candidate verification fixtures (V1.1 adjudication), not a
// frozen level-1 crate specification. DynamicCube stays unclassified
// and is safely rejected from gain settlement.
export const TOP_HIT_CLASSIFICATION: Readonly<Record<string, 'light'|'medium'|'fixed'>> = Object.freeze({
  LightCrate: 'light',
  MediumBlock: 'medium',
  ObstacleWall: 'fixed', EastBlock: 'fixed', WestBlock: 'fixed', SouthWall: 'fixed',
});
export const FIXED_OBSTACLE_WHITELIST: readonly string[] = Object.freeze([
  'ObstacleWall', 'EastBlock', 'WestBlock', 'SouthWall',
]);
export type TopHitClass = 'light' | 'medium' | 'fixed' | 'unclassified';
export function classifyTarget(nodeName: unknown): TopHitClass {
  return typeof nodeName === 'string'
    && Object.prototype.hasOwnProperty.call(TOP_HIT_CLASSIFICATION, nodeName)
    ? TOP_HIT_CLASSIFICATION[nodeName] : 'unclassified';
}
