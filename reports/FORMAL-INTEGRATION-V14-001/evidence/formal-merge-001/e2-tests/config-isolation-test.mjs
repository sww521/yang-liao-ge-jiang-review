// R1: path adapted only (../project/ -> ../../../formal-merge-candidate-001/) so the test runs against the final candidate; assertions unchanged.
// YLJ-S3-STAGE2-STEP1-001 production config isolation tests.
// Loads the REAL production config module (Node type-stripping, erasable TS only).
import { createProductionConfig, requireTopHitConfig, ProductionConfigError } from '../../../formal-merge-candidate-001/assets/scripts/production/ProductionConfig.ts';

// Test entry: TEST_CONFIG lives ONLY here, explicitly injected by tests.
// Values mirror the isolation TopHitCore TEST_CONFIG cited in M1; they are
// NOT production values and must never enter the production entry.
const TEST_CONFIG = { cooldownMs: 650, gainsTestOnly: [8, 7.5], qiCapTestOnly: 100, minDirDot: 0.5 };
function createTestRuntime(cfg) {
  if (!cfg || !Array.isArray(cfg.gainsTestOnly)) throw new Error('test runtime requires explicit TEST_CONFIG');
  return { mode: 'test', cfg };
}

let pass = 0, fail = 0;
const chk = (n, c) => { console.log((c ? 'PASS ' : 'FAIL ') + n); c ? pass++ : fail++; };
const throws = (fn) => { try { fn(); return false; } catch (e) { return e instanceof ProductionConfigError; } };

// N1: missing production config must fail (no silent TEST_CONFIG fallback)
chk('N1 missing production config rejected', throws(() => createProductionConfig(undefined)));
chk('N1b null production config rejected', throws(() => createProductionConfig(null)));
// N2: TEST_CONFIG passed as production config must fail
chk('N2 TEST_CONFIG as production rejected', throws(() => createProductionConfig(TEST_CONFIG)));
chk('N2b test-shaped config with production label rejected',
  throws(() => createProductionConfig({ source: 'production', version: 'x', topHit: null, gainsTestOnly: [8] })));
chk('N2c source=test rejected',
  throws(() => createProductionConfig({ source: 'test', version: 'x', topHit: null })));
// P1: correct explicit production injection passes; unconfigured OPEN params stay null
const cfg = createProductionConfig({ source: 'production', version: 'step1-unconfigured-v1', topHit: null, crate: null, spring: null });
chk('P1 explicit production config accepted', cfg.source === 'production' && cfg.version === 'step1-unconfigured-v1');
chk('P1b unconfigured topHit stays null (no invented values)', cfg.topHit === null);
// P2: module depending on unconfigured params is blocked explicitly
chk('P2 requireTopHitConfig blocks unconfigured module', throws(() => requireTopHitConfig(cfg)));
// P3: config is frozen against runtime mutation
chk('P3 production config frozen', Object.isFrozen(cfg));
let mutated = false; try { cfg.version = 'hacked'; mutated = cfg.version === 'hacked'; } catch { mutated = false; }
chk('P3b mutation does not take effect', !mutated && cfg.version === 'step1-unconfigured-v1');
// P4: test entry explicitly using TEST_CONFIG passes (test path only)
chk('P4 test entry explicit TEST_CONFIG accepted', createTestRuntime(TEST_CONFIG).mode === 'test');
// N3: invalid production values rejected
chk('N3 invalid topHit values rejected',
  throws(() => createProductionConfig({ source: 'production', version: 'x', topHit: { cooldownMs: -1, gains: [8], gainFloor: 5, qiInitial: 30, qiCap: 100, burstCost: 60, braceDrainPerSec: 10, lightDirDotExclusive: 0, mediumDirDotMin: 0.5, mediumSpeedMin: 3.0 } })));
chk('N3b missing version rejected',
  throws(() => createProductionConfig({ source: 'production', topHit: null })));


// N4: hand-built source=production object with complete fields must be
// rejected by requireTopHitConfig (bypasses the factory registry).
const handBuilt = Object.freeze({ source: 'production', version: 'hand-built',
  topHit: Object.freeze({ cooldownMs: 650, gains: Object.freeze([8]), gainFloor: 5, qiInitial: 30, qiCap: 100, burstCost: 60, braceDrainPerSec: 10, lightDirDotExclusive: 0, mediumDirDotMin: 0.5, mediumSpeedMin: 3.0 }),
  crate: null, spring: null });
chk('N4 hand-built production object rejected by guard', throws(() => requireTopHitConfig(handBuilt)));
// N4b: forged/cloned config (spread of a real one) is not registered either
const cloned = Object.freeze({ ...cfg });
chk('N4b cloned unregistered config rejected by guard', throws(() => requireTopHitConfig(cloned)));
chk('N4c plain object rejected by guard', throws(() => requireTopHitConfig({ source: 'production', version: 'x', topHit: null })));
// P5: factory-created config passes the source check; with topHit still
// unconfigured the guard must fail with the OPEN-14 reason, NOT a source
// rejection. (No invented production values are used to force a pass.)
let p5msg = ''; try { requireTopHitConfig(cfg); } catch (e) { p5msg = e.message; }
chk('P5 factory config passes source check (fails only as unconfigured)',
  p5msg.includes('OPEN-14') && !p5msg.includes('unregistered'));
// P5b: root and nested topHit objects are immutable. Nested check uses a
// factory config whose topHit is present via explicit injection in this
// test fixture only; values are synthetic guard-mechanics fixtures, not
// adjudicated production parameters.
const cfgNested = createProductionConfig({ source: 'production', version: 'fixture-nested',
  topHit: { cooldownMs: 650, gains: [8,7.5], gainFloor: 5, qiInitial: 30, qiCap: 100, burstCost: 60, braceDrainPerSec: 10, lightDirDotExclusive: 0, mediumDirDotMin: 0.5, mediumSpeedMin: 3.0 }, crate: null, spring: null });
chk('P5b root and nested topHit frozen', Object.isFrozen(cfgNested) && Object.isFrozen(cfgNested.topHit) && Object.isFrozen(cfgNested.topHit.gains));
chk('P5c factory config with topHit passes guard', requireTopHitConfig(cfgNested).cooldownMs === 650);

console.log(`config-isolation ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
