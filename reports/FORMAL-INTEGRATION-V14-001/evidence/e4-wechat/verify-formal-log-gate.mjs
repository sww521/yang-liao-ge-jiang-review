// YLJ-FORMAL-INTEGRATION-V14-E4-WECHAT-002 整改A
// Formal-build LOG gate verification. Every check feeds the exit code:
// any FAIL -> exit 1; FORMAL_LOG_GATE=PASS only when all pass.
// Chain proven from artifact: bundle.js exports DEBUG=!1 (cc/env);
// main setters X=t.DEBUG, Q=t.resolveBuildGate, wt=Q(X);
// resolveBuildGate diagnostic:!0===e => wt.diagnostic===false;
// LOG button wt.diagnostic&&function(...){...buttons.push...}("LOG","LOG",...);
// callback "LOG"===a.name&&this.exportLog() (only exportLog caller);
// exportLog wt.diagnostic&&this.logBuf.exportToClipboard(...)
// (only exportToClipboard caller outside its definition).
// Negative tests inject in memory only, zip never modified:
//   --inject-debug-true | --inject-version=X.Y.Z | --inject-gate-missing
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { inflateRawSync } from 'node:zlib';

const EXPECTED_SIZE = 2011118;
const EXPECTED_SHA256 =
  '114f91b8a12d20317b6a871d6649e2b420b2b4c48f4b8f93cca73f68d5a3f5ba';
const EXPECTED_CREATOR = '3.8.6';
const args = process.argv.slice(2);
const injectDebugTrue = args.includes('--inject-debug-true');
const injectGateMissing = args.includes('--inject-gate-missing');
const vArg = args.find((a) => a.startsWith('--inject-version='));
const injectVersion = vArg ? vArg.split('=')[1] : null;

const zipPath = new URL('./formal-build-v4.zip', import.meta.url).pathname;
const zipBuf = readFileSync(zipPath);
const sha256 = (b) => createHash('sha256').update(b).digest('hex');
const hashBefore = sha256(zipBuf);

function readZipEntry(buf, suffix) {
  let eocd = -1;
  for (let i = buf.length - 22; i >= 0; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('zip EOCD not found');
  const count = buf.readUInt16LE(eocd + 10);
  let off = buf.readUInt32LE(eocd + 16);
  for (let n = 0; n < count; n++) {
    const method = buf.readUInt16LE(off + 10);
    const compSize = buf.readUInt32LE(off + 20);
    const nameLen = buf.readUInt16LE(off + 28);
    const extraLen = buf.readUInt16LE(off + 30);
    const commentLen = buf.readUInt16LE(off + 32);
    const localOff = buf.readUInt32LE(off + 42);
    const name = buf.toString('utf8', off + 46, off + 46 + nameLen);
    if (name.endsWith(suffix)) {
      const start = localOff + 30 + buf.readUInt16LE(localOff + 26) +
        buf.readUInt16LE(localOff + 28);
      const comp = buf.subarray(start, start + compSize);
      const data = method === 8 ? inflateRawSync(comp) : Buffer.from(comp);
      return { name, text: data.toString('utf8') };
    }
    off += 46 + nameLen + extraLen + commentLen;
  }
  throw new Error('entry not found: ' + suffix);
}

const settingsEntry = readZipEntry(zipBuf, 'web-desktop/src/settings.json');
const bundleEntry = readZipEntry(zipBuf, 'web-desktop/src/chunks/bundle.js');
const mainEntry = readZipEntry(zipBuf, 'web-desktop/assets/main/index.js');
const settings = JSON.parse(settingsEntry.text);
let bundle = bundleEntry.text;
let main = mainEntry.text;

console.log('artifact=formal-build-v4.zip size=' + zipBuf.length +
  ' sha256=' + hashBefore);
console.log('entries: ' + settingsEntry.name + ' | ' + bundleEntry.name +
  ' | ' + mainEntry.name);
if (injectDebugTrue) {
  bundle = bundle.replace('e("DEBUG",!1)', 'e("DEBUG",!0)');
  console.log('INJECT debug-true: in-memory DEBUG export !1 -> !0 (zip untouched)');
}
if (injectVersion) {
  settings.CocosEngine = injectVersion;
  console.log('INJECT version: in-memory CocosEngine -> ' + injectVersion +
    ' (zip untouched)');
}
if (injectGateMissing) {
  const before = (main.match(/wt\.diagnostic&&/g) || []).length;
  main = main.split('wt.diagnostic&&').join('');
  console.log('INJECT gate-missing: removed ' + before +
    ' wt.diagnostic&& guards in memory (zip untouched)');
}

const count = (s, needle) => s.split(needle).length - 1;
const results = [];
function check(name, ok, evidence) {
  results.push({ name, ok: !!ok });
  console.log(name + '=' + (ok ? 'PASS' : 'FAIL') + ' evidence: ' + evidence);
}

check('SOURCE_ARTIFACT',
  zipBuf.length === EXPECTED_SIZE && hashBefore === EXPECTED_SHA256,
  'size ' + zipBuf.length + '/' + EXPECTED_SIZE + ' sha256 ' + hashBefore);

const dbgFalse = count(bundle, 'e("DEBUG",!1)');
const dbgTrue = count(bundle, 'e("DEBUG",!0)');
check('DEBUG_FALSE',
  settings.engine && settings.engine.debug === false &&
    dbgFalse === 1 && dbgTrue === 0,
  'settings.engine.debug=' + (settings.engine && settings.engine.debug) +
  ' bundle e("DEBUG",!1) x' + dbgFalse + ' e("DEBUG",!0) x' + dbgTrue +
  ' at bundle offset ' + bundle.indexOf('e("DEBUG",'));

check('CREATOR_VERSION', settings.CocosEngine === EXPECTED_CREATOR,
  'settings.CocosEngine=' + settings.CocosEngine +
  ' expected ' + EXPECTED_CREATOR);

const gateBody = (main.match(
  /resolveBuildGate:function\(e\)\{return Object\.freeze\(\{diagnostic:!0===e/) || [])[0];
check('GATE_BINDING',
  count(main, 'X=t.DEBUG') === 1 &&
    count(main, 'Q=t.resolveBuildGate') === 1 &&
    count(main, 'wt=Q(X)') === 1 && !!gateBody,
  'X=t.DEBUG @' + main.indexOf('X=t.DEBUG') +
  ' Q=t.resolveBuildGate @' + main.indexOf('Q=t.resolveBuildGate') +
  ' wt=Q(X) @' + main.indexOf('wt=Q(X)') +
  ' body=' + (gateBody || 'NOT FOUND'));

const buttonMatch = main.match(
  /wt\.diagnostic&&function\(t,s,n\)\{[\s\S]*?e\.buttons\.push\(\{name:t[^}]*\}\)\}\("LOG","LOG",/);
check('LOG_BUTTON_CREATION',
  !!buttonMatch && count(main, '("LOG","LOG"') === 1 &&
    count(main, 'e.buttons.push') === 1,
  'guarded invocation @' + (buttonMatch ? buttonMatch.index : -1) +
  ' ("LOG","LOG" x' + count(main, '("LOG","LOG"') +
  ' e.buttons.push x' + count(main, 'e.buttons.push'));

check('LOG_BUTTON_CALLBACK',
  count(main, '"LOG"===a.name&&this.exportLog()') === 1 &&
    count(main, 'exportLog') === 2,
  '"LOG"===a.name&&this.exportLog() @' +
  main.indexOf('"LOG"===a.name&&this.exportLog()') +
  ' exportLog occurrences x' + count(main, 'exportLog') +
  ' (1 definition + 1 callback, no bypass caller)');

check('EXPORT_LOG_PATH',
  count(main,
    'a.exportLog=function(){var t=this;wt.diagnostic&&this.logBuf.exportToClipboard(') === 1 &&
    count(main, 'exportToClipboard') === 2,
  'guarded definition @' + main.indexOf('a.exportLog=function') +
  ' exportToClipboard occurrences x' + count(main, 'exportToClipboard') +
  ' (1 LogBuffer definition + 1 guarded call)');

const hashAfter = sha256(readFileSync(zipPath));
check('ARTIFACT_UNMODIFIED', hashAfter === hashBefore,
  'sha256 before=' + hashBefore + ' after=' + hashAfter);

const failed = results.filter((r) => !r.ok);
if (failed.length) {
  console.log('FAILED_CHECKS=' + failed.map((r) => r.name).join(','));
  console.log('FORMAL_LOG_GATE=FAIL');
  process.exit(1);
}
console.log('FORMAL_LOG_GATE=PASS');
process.exit(0);
