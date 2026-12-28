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

// R1: stable unique target identity registry. Identity is assigned at
// scene construction per root node instance, never derived from node
// name (same-name targets stay independent) and never falls back to
// contactId. A target with multiple colliders resolves through the
// collider node's ancestor chain to the single registered root entry,
// so all its colliders share one targetId/crateId/gain ledger.
export interface TargetEntry {
  targetId: string;
  targetClass: TopHitClass;
  crateId?: string;
}
export class TargetRegistry {
  private byRoot = new Map<string, TargetEntry>();
  private ids = new Set<string>();
  register(rootKey: unknown, entry: TargetEntry): TargetEntry {
    if (typeof rootKey !== 'string' || rootKey.trim().length === 0)
      throw new Error('target registry: rootKey missing');
    if (!entry || typeof entry.targetId !== 'string' || entry.targetId.trim().length === 0)
      throw new Error('target registry: targetId missing');
    if (this.byRoot.has(rootKey))
      throw new Error('target registry: duplicate root');
    if (this.ids.has(entry.targetId))
      throw new Error('target registry: duplicate targetId');
    const frozen = Object.freeze({ ...entry });
    this.byRoot.set(rootKey, frozen);
    this.ids.add(entry.targetId);
    return frozen;
  }
  resolve(chainKeys: readonly unknown[]): TargetEntry | null {
    for (const k of chainKeys) {
      if (typeof k === 'string' && this.byRoot.has(k)) return this.byRoot.get(k)!;
    }
    return null;
  }
}
