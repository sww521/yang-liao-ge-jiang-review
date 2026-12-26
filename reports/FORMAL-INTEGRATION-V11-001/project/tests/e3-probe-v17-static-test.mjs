// E3 probe V1.7 static contract test. Source contract only; NOT E3 runtime proof.
// Usage: node tests/e3-probe-v17-static-test.mjs [probePath]
import { readFileSync } from 'node:fs';
const path = process.argv[2] || new URL('../assets/scripts/d1/E3BulletProbe.ts', import.meta.url).pathname;
const src = readFileSync(path, 'utf8');
let pass = 0, fail = 0;
const t = (name, cond) => { if (cond) { pass++; console.log('PASS', name); } else { fail++; console.log('FAIL', name); } };
t('version-v17', /V1\.7/.test(src));
t('no-direct-adapter-reset', !/\.hardReset\s*\(/.test(src) && !/\.restoreState\s*\(/.test(src));
t('formal-reset-chain', /system\.reset\('local'\)/.test(src));
t('no-exception-message-read', !/\.message/.test(src) && !/\$\{e\}/.test(src));
t('no-testonly-or-topHit-candidate', !/testOnly\s*:/.test(src) && !/topHit\s*:\s*\{/.test(src));
t('watchdog-timeout-fail', /finalize\('timeout'\)/.test(src));
t('pass-requires-all-required', /missing\.length === 0/.test(src) && /results\.every/.test(src));
t('duplicate-check-fails', /:duplicate/.test(src));
t('bt-global-checked', /globalThis/.test(src) && /CollisionObject_getWorldTransform/.test(src)
  && /Transform_getOrigin/.test(src) && /HEAPF32/.test(src));
t('impl-checked', /\.body\?\.impl/.test(src));
t('independent-read-used', /readBulletPosition\(\)/.test(src));
t('flag-semantics-observed', /hasChangedFlags/.test(src));
t('sync-injection-marked', /TEST-INJECT/.test(src) && /syncSceneToPhysics/.test(src));
t('velocity-injection-marked', /getLinearVelocity/.test(src));
t('fault-latch-observed', /physicsFault/.test(src));
const required = [
  'bullet','auto','fixed','bodies-created','raycast-initial-body',
  'vel-write-nonzero','raycast-new-body','raycast-old-not-body',
  'collision-enter','collision-enter-identity','collision-exit',
  'collision-exit-identity','recontact-enter','reset-before-vel-nonzero',
  'reset-before-angvel-nonzero','reset-ok','reset-chain-source-motion',
  'reset-pos-raycast-home','reset-old-not-body','reset-vel-zero',
  'reset-angvel-zero','reset-exit-after','reset-contact-cleaned',
  'bt-global','bt-api','impl-valid','bullet-read-finite',
  'node-bullet-diverge-before-sync','flag-valid-same-frame',
  'flag-survives-sync','bullet-sync-arrives','flag-invalid-next-frame',
  'reset-bullet-pos','reset-bullet-state-zero',
  'reset-fail-closed','reset-fail-safestop','reset-fail-action-rejected',
  'reset-fail-no-physicsfault-latch-recorded',
  'fault-event','fault-latched','fault-safestop','fault-action-rejected',
  'fault-not-auto-cleared',
];
const listBlock = src.slice(src.indexOf('const REQUIRED'), src.indexOf('];', src.indexOf('const REQUIRED')));
t('required-count-43', (listBlock.match(/'[a-z0-9-]+'/g) || []).length === 43);
for (const n of required) t('required-' + n, listBlock.includes(`'${n}'`) && src.includes(`check('${n}'`));
console.log(`E3-PROBE-V17-STATIC ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
