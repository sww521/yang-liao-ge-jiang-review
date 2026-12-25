// E2 static test for E3 probe V1.6. Proves source-level contract only;
// it does NOT prove Bullet behaviour (that is the Creator E3 run).
// Usage: node tests/e3-probe-v16-static-test.mjs [probePath]
import { readFileSync } from 'node:fs';
const path = process.argv[2] || new URL('../assets/scripts/d1/E3BulletProbe.ts', import.meta.url).pathname;
const src = readFileSync(path, 'utf8');
let pass = 0, fail = 0;
const t = (name, cond) => { if (cond) { pass++; console.log('PASS', name); } else { fail++; console.log('FAIL', name); } };

t('no-direct-adapter-reset', !/\.hardReset\s*\(/.test(src));
t('uses-motion-system', /new MotionSystem\(/.test(src) && /system\.reset\('local'\)/.test(src));
t('no-exception-message-read', !/\.message/.test(src) && !/\$\{e\}/.test(src));
t('no-testonly-or-topHit-candidate', !/testOnly\s*:/.test(src) && !/topHit\s*:\s*\{/.test(src));
t('watchdog-timeout-fail', /finalize\('timeout'\)/.test(src));
t('pass-requires-all-required', /missing\.length === 0/.test(src) && /results\.every/.test(src));
t('duplicate-check-fails', /:duplicate/.test(src));
t('identity-not-name-raycast', /rayCollider\(home\.x, home\.z\) === bc/.test(src));
t('otherCollider-identity', /enterOthers\.includes\(gc\)/.test(src) && /exitOthers\.includes\(gc\)/.test(src));
t('chain-source-asserted', /reset-chain-source-motion/.test(src) && /violations === 0/.test(src));

const required = [
  'bullet','auto','fixed','bodies-created','raycast-initial-body',
  'vel-write-nonzero','raycast-new-body','raycast-old-not-body',
  'collision-enter','collision-enter-identity','collision-exit',
  'collision-exit-identity','recontact-enter','reset-before-vel-nonzero',
  'reset-before-angvel-nonzero','reset-ok','reset-chain-source-motion',
  'reset-pos-raycast-home','reset-old-not-body','reset-vel-zero',
  'reset-angvel-zero','reset-exit-after','reset-contact-cleaned',
];
for (const n of required) {
  const inList = src.includes(`'${n}'`);
  const checked = src.includes(`check('${n}'`);
  t('required-' + n, inList && checked);
}
console.log(`E3-PROBE-V16-STATIC ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
