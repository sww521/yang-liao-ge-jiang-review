// YLJ-S3-STAGE2-STEP1-001 production configuration injection layer.
//
// Rules (M1/M5 step 1):
// - Production modules receive config ONLY through explicit injection here.
// - Missing config fails loudly; there is NO fallback to any test config.
// - Test-shaped config (test-only fields, or source !== 'production') is
//   rejected at the production entry. Test values are not embedded here.
// - Parameters not yet adjudicated (OPEN-04 crate, OPEN-06 spring,
//   OPEN-14 top-hit/qi curve) stay null = unconfigured. Modules depending
//   on them must call the require* guard and stay blocked until the user
//   adjudicates real values. No value in this file is a production value.
// - The returned config is a frozen copy: business code cannot mutate it.
// - source + version make every config traceable to its origin.

export interface TopHitProductionConfig {
  cooldownMs: number;
  gains: readonly number[];
  qiCap: number;
  minDirDot: number;
}

export interface ProductionConfig {
  source: 'production';
  version: string;
  // null = unconfigured, pending adjudication (OPEN-14). Never default-filled.
  topHit: TopHitProductionConfig | null;
  // null = unconfigured, pending adjudication (OPEN-04 / OPEN-06).
  crate: null;
  spring: null;
}

export class ProductionConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ProductionConfigError';
  }
}

const TEST_ONLY_KEYS: readonly string[] = ['gainsTestOnly', 'qiCapTestOnly', 'testOnly'];

// Module-private registry of config objects actually created by
// createProductionConfig (YLJ-S3-STAGE2-STEP1-CONFIG-GUARD-FIX-001).
// Hand-built or cloned objects with identical fields are NOT registered
// and are rejected by the guard. WeakSet: no strong refs, no enumeration,
// cannot be forged from outside this module.
const FACTORY_REGISTRY: WeakSet<object> = new WeakSet();

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isFiniteNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function validateTopHit(v: unknown): TopHitProductionConfig | null {
  if (v === null || v === undefined) return null;
  if (!isPlainObject(v)) throw new ProductionConfigError('production config: topHit must be an object or null');
  for (const k of TEST_ONLY_KEYS) {
    if (k in v) throw new ProductionConfigError(`production config: test-only field "${k}" must not enter production`);
  }
  const cooldownMs: unknown = v.cooldownMs;
  const gains: unknown = v.gains;
  const qiCap: unknown = v.qiCap;
  const minDirDot: unknown = v.minDirDot;
  if (!isFiniteNumber(cooldownMs) || cooldownMs <= 0) throw new ProductionConfigError('production config: topHit.cooldownMs must be a positive number');
  if (!Array.isArray(gains) || gains.length === 0 || !gains.every((g: unknown) => isFiniteNumber(g) && g >= 0)) {
    throw new ProductionConfigError('production config: topHit.gains must be a non-empty array of non-negative numbers');
  }
  if (!isFiniteNumber(qiCap) || qiCap <= 0) throw new ProductionConfigError('production config: topHit.qiCap must be a positive number');
  if (!isFiniteNumber(minDirDot) || minDirDot < -1 || minDirDot > 1) throw new ProductionConfigError('production config: topHit.minDirDot must be within [-1, 1]');
  return Object.freeze({
    cooldownMs,
    gains: Object.freeze([...(gains as number[])]),
    qiCap,
    minDirDot,
  });
}

// The single production entry point. Callers must pass an explicit config
// object; calling with undefined/null/test config throws ProductionConfigError.
export function createProductionConfig(input: unknown): Readonly<ProductionConfig> {
  if (input === undefined || input === null) {
    throw new ProductionConfigError('production config missing: explicit injection required, no test-config fallback');
  }
  if (!isPlainObject(input)) throw new ProductionConfigError('production config must be a plain object');
  for (const k of TEST_ONLY_KEYS) {
    if (k in input) throw new ProductionConfigError(`production config: test-only field "${k}" must not enter production`);
  }
  if (input.source !== 'production') {
    throw new ProductionConfigError('production config: source must be "production" (test config rejected at production entry)');
  }
  if (typeof input.version !== 'string' || input.version.trim() === '') {
    throw new ProductionConfigError('production config: version is required for traceability');
  }
  const cfg: ProductionConfig = {
    source: 'production',
    version: input.version,
    topHit: validateTopHit(input.topHit),
    crate: null,
    spring: null,
  };
  const frozen: Readonly<ProductionConfig> = Object.freeze(cfg);
  FACTORY_REGISTRY.add(frozen);
  return frozen;
}

// Guard for modules that need top-hit parameters. Until OPEN-14 is
// adjudicated and real values are injected, this blocks module startup
// explicitly instead of silently using isolation test values.
export function requireTopHitConfig(cfg: Readonly<ProductionConfig>): TopHitProductionConfig {
  if (!cfg || typeof cfg !== 'object' || !FACTORY_REGISTRY.has(cfg)) {
    throw new ProductionConfigError('unregistered production config: object was not created by createProductionConfig; hand-built or cloned config rejected');
  }
  if (cfg.source !== 'production' || typeof cfg.version !== 'string' || cfg.version.trim() === '' || !Object.isFrozen(cfg)) {
    throw new ProductionConfigError('unregistered production config: source/version/frozen check failed');
  }
  if (cfg.topHit === null) {
    throw new ProductionConfigError('topHit production parameters unconfigured (OPEN-14 pending adjudication); module startup blocked');
  }
  return cfg.topHit;
}
