// YLJ-S3-STAGE2-STEP1-001 production configuration injection layer.
//
// Rules (M1/M5 step 1):
// - Production modules receive config ONLY through explicit injection here.
// - Missing config fails loudly; there is NO fallback to any test config.
// - Test-shaped config (test-only fields, or source !== 'production') is
//   rejected at the production entry. Test values are not embedded here.
// - OPEN-14参数已由用户正式裁决（2026-12-25），当前工程实现待完成；
//   隔离工程已受控注入裁决配置(createOpen14ProductionConfig);未注入配置时topHit:null仍阻断启动。
//   OPEN-04 crate / OPEN-06 spring 仍未裁决，保持 null。
// - The returned config is a frozen copy: business code cannot mutate it.
// - source + version make every config traceable to its origin.

export interface TopHitProductionConfig {
  cooldownMs: number;            // 650,普通顶撞统一门控(冲量/收益/木箱结算)
  gains: readonly number[];      // 按同一目标已结算次数递减
  gainFloor: number;             // 递减下限
  qiInitial: number;
  qiCap: number;
  burstCost: number;
  braceDrainPerSec: number;      // 犟住有效抵抗期间每秒消耗
  lightDirDotExclusive: number;  // 轻物:点积严格大于此值
  mediumDirDotMin: number;       // 中型物:点积大于或等于此值
  mediumSpeedMin: number;        // 中型物:水平速度大于或等于此值(m/s)
}

export interface ProductionConfig {
  source: 'production';
  version: string;
  // null = 未注入;OPEN-14已裁决,不得默认填充,requireTopHitConfig阻断启动。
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
  if ('minDirDot' in v) throw new ProductionConfigError('production config: legacy global minDirDot rejected; use per-class direction thresholds');
  const num = (k: string): number => {
    const x: unknown = v[k];
    if (!isFiniteNumber(x)) throw new ProductionConfigError(`production config: topHit.${k} must be a finite number`);
    return x;
  };
  const cooldownMs = num('cooldownMs');
  const gainFloor = num('gainFloor');
  const qiInitial = num('qiInitial');
  const qiCap = num('qiCap');
  const burstCost = num('burstCost');
  const braceDrainPerSec = num('braceDrainPerSec');
  const lightDirDotExclusive = num('lightDirDotExclusive');
  const mediumDirDotMin = num('mediumDirDotMin');
  const mediumSpeedMin = num('mediumSpeedMin');
  const gains: unknown = v.gains;
  if (cooldownMs <= 0) throw new ProductionConfigError('production config: topHit.cooldownMs must be positive');
  if (!Array.isArray(gains) || gains.length === 0 || !gains.every((g: unknown) => isFiniteNumber(g) && g >= 0)) {
    throw new ProductionConfigError('production config: topHit.gains must be a non-empty array of non-negative numbers');
  }
  const g = gains as number[];
  if (gainFloor < 0 || g.some((x) => x < gainFloor)) throw new ProductionConfigError('production config: gains must not fall below gainFloor');
  for (let i = 1; i < g.length; i++) if (g[i] > g[i - 1]) throw new ProductionConfigError('production config: gains must be non-increasing');
  if (qiCap <= 0 || qiInitial < 0 || qiInitial > qiCap) throw new ProductionConfigError('production config: qiInitial must be within [0, qiCap]');
  if (burstCost <= 0 || burstCost > qiCap) throw new ProductionConfigError('production config: burstCost must be within (0, qiCap]');
  if (braceDrainPerSec < 0) throw new ProductionConfigError('production config: braceDrainPerSec must be non-negative');
  if (lightDirDotExclusive < -1 || lightDirDotExclusive > 1) throw new ProductionConfigError('production config: lightDirDotExclusive within [-1,1]');
  if (mediumDirDotMin < -1 || mediumDirDotMin > 1) throw new ProductionConfigError('production config: mediumDirDotMin within [-1,1]');
  if (mediumSpeedMin < 0) throw new ProductionConfigError('production config: mediumSpeedMin must be non-negative');
  return Object.freeze({
    cooldownMs, gains: Object.freeze([...g]), gainFloor, qiInitial, qiCap,
    burstCost, braceDrainPerSec, lightDirDotExclusive, mediumDirDotMin, mediumSpeedMin,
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

// Guard: OPEN-14参数已由用户正式裁决，当前工程实现待完成；生产配置
// 未注入时(topHit:null)门禁阻断启动;隔离工程经createOpen14ProductionConfig受控注入。
export function requireTopHitConfig(cfg: Readonly<ProductionConfig>): TopHitProductionConfig {
  if (!cfg || typeof cfg !== 'object' || !FACTORY_REGISTRY.has(cfg)) {
    throw new ProductionConfigError('unregistered production config: object was not created by createProductionConfig; hand-built or cloned config rejected');
  }
  if (cfg.source !== 'production' || typeof cfg.version !== 'string' || cfg.version.trim() === '' || !Object.isFrozen(cfg)) {
    throw new ProductionConfigError('unregistered production config: source/version/frozen check failed');
  }
  if (cfg.topHit === null) {
    throw new ProductionConfigError('OPEN-14 topHit not injected (topHit:null blocks startup; isolated project uses createOpen14ProductionConfig)');
  }
  return cfg.topHit;
}

// 受控注入入口:仅隔离工程在静态检查与E2门禁通过后调用。
// 数值唯一依据:reports/S3-OPEN14-PREFLIGHT-001/02-OPEN14用户参数裁决正式记录.md
export function createOpen14ProductionConfig(): Readonly<ProductionConfig> {
  return createProductionConfig({
    source: 'production',
    version: 'open14-adjudicated-2026-12-25',
    topHit: {
      cooldownMs: 650,
      gains: [8, 7.5, 7, 6.5, 6, 5.5],
      gainFloor: 5,
      qiInitial: 30,
      qiCap: 100,
      burstCost: 60,
      braceDrainPerSec: 10,
      lightDirDotExclusive: 0,
      mediumDirDotMin: 0.5,
      mediumSpeedMin: 3.0,
    },
    crate: null,
    spring: null,
  });
}

// V1.1 base-movement configuration, fully separated from OPEN-14 top-hit.
// topHit stays null: requireTopHitConfig still blocks any top-hit startup,
// and baseActionParams hard-disables top-hit settlement. OPEN-14 adjudicated
// values remain only in createOpen14ProductionConfig above, untouched.
// V14: qiInitial=30 is the OPEN-14 adjudicated formal value; burstCost=60.
// topHit:null closed, burst economy not yet connected (no gain path).
export interface BaseMovementConfig {
  qiInitial: number; qiCap: number; burstCost: number;
  braceDrainPerSec: number; // applies only if effective resistance is ever injected
  burstMs: number; recoverMs: number;
  moveSpeed: number; jumpVel: number; burstSpeed: number;
}
export interface BaseProductionConfig {
  source: 'production'; version: string;
  topHit: null; crate: null; spring: null;
  base: Readonly<BaseMovementConfig>;
}
export function createBaseProductionConfig(): Readonly<BaseProductionConfig> {
  const cfg: BaseProductionConfig = {
    source: 'production',
    version: 'formal-integration-v14-base-2026-12-26',
    topHit: null, crate: null, spring: null,
    base: Object.freeze({
      qiInitial: 30, qiCap: 100, burstCost: 60, braceDrainPerSec: 10,
      burstMs: 320, recoverMs: 400, moveSpeed: 3.2, jumpVel: 6.5, burstSpeed: 8,
    }),
  };
  return Object.freeze(cfg);
}
// Action params for base movement only. Gains/thresholds are inert zeroes
// behind topHitEnabled=false; ActionManager rejects top-hit before any
// ledger, impulse or crate side effect, so no default can bypass the gate.
export function baseActionParams(cfg: Readonly<BaseProductionConfig>) {
  if (!cfg || cfg.source !== 'production' || cfg.topHit !== null || !cfg.base) {
    throw new ProductionConfigError('base config invalid: production base config with topHit:null required');
  }
  const b = cfg.base;
  return Object.freeze({
    qiMax: b.qiCap, qiInitial: b.qiInitial, topHitEnabled: false,
    topHitGains: Object.freeze([0]), gainFloor: 0, burstCost: b.burstCost,
    braceDrainPerSec: b.braceDrainPerSec, cooldownMs: 650,
    lightDirDotExclusive: 0, mediumDirDotMin: 0.5, mediumSpeedMin: 3.0,
    burstMs: b.burstMs, recoverMs: b.recoverMs,
    moveSpeed: b.moveSpeed, jumpVel: b.jumpVel, burstSpeed: b.burstSpeed,
  });
}

// YLJ-V14-TOPHIT-BURST-001: production top-hit + burst enabled.
// Sole numeric source for qi/gains/gate/thresholds is the adjudicated
// OPEN-14 config above (createOpen14ProductionConfig, registry-guarded
// via requireTopHitConfig). Base movement values come from
// createBaseProductionConfig. Shared fields must agree exactly or
// startup fails closed; no value is silently overridden.
export function topHitBurstActionParams() {
  const topHit = requireTopHitConfig(createOpen14ProductionConfig());
  const base = createBaseProductionConfig().base;
  if (topHit.qiInitial !== base.qiInitial || topHit.qiCap !== base.qiCap
    || topHit.burstCost !== base.burstCost
    || topHit.braceDrainPerSec !== base.braceDrainPerSec) {
    throw new ProductionConfigError('top-hit/base config mismatch: qiInitial/qiCap/burstCost/braceDrainPerSec must agree');
  }
  return Object.freeze({
    qiMax: topHit.qiCap, qiInitial: topHit.qiInitial, topHitEnabled: true,
    topHitGains: Object.freeze([...topHit.gains]), gainFloor: topHit.gainFloor,
    burstCost: topHit.burstCost, braceDrainPerSec: topHit.braceDrainPerSec,
    cooldownMs: topHit.cooldownMs,
    lightDirDotExclusive: topHit.lightDirDotExclusive,
    mediumDirDotMin: topHit.mediumDirDotMin, mediumSpeedMin: topHit.mediumSpeedMin,
    burstMs: base.burstMs, recoverMs: base.recoverMs,
    moveSpeed: base.moveSpeed, jumpVel: base.jumpVel, burstSpeed: base.burstSpeed,
  });
}
