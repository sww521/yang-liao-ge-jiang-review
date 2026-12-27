你是独立复审参谋。任务 YLJ-FORMAL-INTEGRATION-V14-E4-WECHAT-002：只解决两个缺口——(1)正式构建LOG门禁脚本最终PASS条件不完整，DEBUG=false与Creator 3.8.6须进硬性退出判定，按钮/回调/exportLog须控制流核验不能只靠字符串顺序，三项负向测试（DEBUG=true、版本错误、门禁缺失）须FAIL exit=1；(2)Gemini V4审查对应关系可追溯，旧审查不冒充，无法证明的标UNVERIFIED不编造。授权范围仅evidence/e4-wechat/、10号报告、CURRENT-STATUS；生产逻辑冻结零改动；topHit:null关闭、OPEN-14未启用；结论上限E4准备证据链，不宣称真机E4通过。
请逐项核验下面脚本与日志：八项是否全进退出判定、DEBUG链是否真实（bundle导出!1→X=t.DEBUG→wt=Q(X)→diagnostic:!0===e）、按钮/回调/exportLog是否无绕过路径、三负向是否真FAIL exit=1、产物哈希是否不变、对应表是否诚实。逐项给PASS/FAIL和理由，有问题明确指出。不要恭维。
=== verify-formal-log-gate.mjs ===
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
=== 正向日志 ===
$ node verify-formal-log-gate.mjs 
cwd=/home/hatch/workspace/yang-closure003-stageA/repo/reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat
artifact=formal-build-v4.zip size=2011118 sha256=114f91b8a12d20317b6a871d6649e2b420b2b4c48f4b8f93cca73f68d5a3f5ba
entries: web-desktop/src/settings.json | web-desktop/src/chunks/bundle.js | web-desktop/assets/main/index.js
SOURCE_ARTIFACT=PASS evidence: size 2011118/2011118 sha256 114f91b8a12d20317b6a871d6649e2b420b2b4c48f4b8f93cca73f68d5a3f5ba
DEBUG_FALSE=PASS evidence: settings.engine.debug=false bundle e("DEBUG",!1) x1 e("DEBUG",!0) x0 at bundle offset 165
CREATOR_VERSION=PASS evidence: settings.CocosEngine=3.8.6 expected 3.8.6
GATE_BINDING=PASS evidence: X=t.DEBUG @92186 Q=t.resolveBuildGate @92209 wt=Q(X) @92878 body=resolveBuildGate:function(e){return Object.freeze({diagnostic:!0===e
LOG_BUTTON_CREATION=PASS evidence: guarded invocation @117525 ("LOG","LOG" x1 e.buttons.push x1
LOG_BUTTON_CALLBACK=PASS evidence: "LOG"===a.name&&this.exportLog() @119259 exportLog occurrences x2 (1 definition + 1 callback, no bypass caller)
EXPORT_LOG_PATH=PASS evidence: guarded definition @94409 exportToClipboard occurrences x2 (1 LogBuffer definition + 1 guarded call)
ARTIFACT_UNMODIFIED=PASS evidence: sha256 before=114f91b8a12d20317b6a871d6649e2b420b2b4c48f4b8f93cca73f68d5a3f5ba after=114f91b8a12d20317b6a871d6649e2b420b2b4c48f4b8f93cca73f68d5a3f5ba
FORMAL_LOG_GATE=PASS
exit=0
=== 负向DEBUG=true ===
$ node verify-formal-log-gate.mjs --inject-debug-true
cwd=/home/hatch/workspace/yang-closure003-stageA/repo/reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat
artifact=formal-build-v4.zip size=2011118 sha256=114f91b8a12d20317b6a871d6649e2b420b2b4c48f4b8f93cca73f68d5a3f5ba
entries: web-desktop/src/settings.json | web-desktop/src/chunks/bundle.js | web-desktop/assets/main/index.js
INJECT debug-true: in-memory DEBUG export !1 -> !0 (zip untouched)
SOURCE_ARTIFACT=PASS evidence: size 2011118/2011118 sha256 114f91b8a12d20317b6a871d6649e2b420b2b4c48f4b8f93cca73f68d5a3f5ba
DEBUG_FALSE=FAIL evidence: settings.engine.debug=false bundle e("DEBUG",!1) x0 e("DEBUG",!0) x1 at bundle offset 165
CREATOR_VERSION=PASS evidence: settings.CocosEngine=3.8.6 expected 3.8.6
GATE_BINDING=PASS evidence: X=t.DEBUG @92186 Q=t.resolveBuildGate @92209 wt=Q(X) @92878 body=resolveBuildGate:function(e){return Object.freeze({diagnostic:!0===e
LOG_BUTTON_CREATION=PASS evidence: guarded invocation @117525 ("LOG","LOG" x1 e.buttons.push x1
LOG_BUTTON_CALLBACK=PASS evidence: "LOG"===a.name&&this.exportLog() @119259 exportLog occurrences x2 (1 definition + 1 callback, no bypass caller)
EXPORT_LOG_PATH=PASS evidence: guarded definition @94409 exportToClipboard occurrences x2 (1 LogBuffer definition + 1 guarded call)
ARTIFACT_UNMODIFIED=PASS evidence: sha256 before=114f91b8a12d20317b6a871d6649e2b420b2b4c48f4b8f93cca73f68d5a3f5ba after=114f91b8a12d20317b6a871d6649e2b420b2b4c48f4b8f93cca73f68d5a3f5ba
FAILED_CHECKS=DEBUG_FALSE
FORMAL_LOG_GATE=FAIL
exit=1
=== 负向版本 ===
$ node verify-formal-log-gate.mjs --inject-version=3.8.5
cwd=/home/hatch/workspace/yang-closure003-stageA/repo/reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat
artifact=formal-build-v4.zip size=2011118 sha256=114f91b8a12d20317b6a871d6649e2b420b2b4c48f4b8f93cca73f68d5a3f5ba
entries: web-desktop/src/settings.json | web-desktop/src/chunks/bundle.js | web-desktop/assets/main/index.js
INJECT version: in-memory CocosEngine -> 3.8.5 (zip untouched)
SOURCE_ARTIFACT=PASS evidence: size 2011118/2011118 sha256 114f91b8a12d20317b6a871d6649e2b420b2b4c48f4b8f93cca73f68d5a3f5ba
DEBUG_FALSE=PASS evidence: settings.engine.debug=false bundle e("DEBUG",!1) x1 e("DEBUG",!0) x0 at bundle offset 165
CREATOR_VERSION=FAIL evidence: settings.CocosEngine=3.8.5 expected 3.8.6
GATE_BINDING=PASS evidence: X=t.DEBUG @92186 Q=t.resolveBuildGate @92209 wt=Q(X) @92878 body=resolveBuildGate:function(e){return Object.freeze({diagnostic:!0===e
LOG_BUTTON_CREATION=PASS evidence: guarded invocation @117525 ("LOG","LOG" x1 e.buttons.push x1
LOG_BUTTON_CALLBACK=PASS evidence: "LOG"===a.name&&this.exportLog() @119259 exportLog occurrences x2 (1 definition + 1 callback, no bypass caller)
EXPORT_LOG_PATH=PASS evidence: guarded definition @94409 exportToClipboard occurrences x2 (1 LogBuffer definition + 1 guarded call)
ARTIFACT_UNMODIFIED=PASS evidence: sha256 before=114f91b8a12d20317b6a871d6649e2b420b2b4c48f4b8f93cca73f68d5a3f5ba after=114f91b8a12d20317b6a871d6649e2b420b2b4c48f4b8f93cca73f68d5a3f5ba
FAILED_CHECKS=CREATOR_VERSION
FORMAL_LOG_GATE=FAIL
exit=1
=== 负向门禁缺失 ===
$ node verify-formal-log-gate.mjs --inject-gate-missing
cwd=/home/hatch/workspace/yang-closure003-stageA/repo/reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat
artifact=formal-build-v4.zip size=2011118 sha256=114f91b8a12d20317b6a871d6649e2b420b2b4c48f4b8f93cca73f68d5a3f5ba
entries: web-desktop/src/settings.json | web-desktop/src/chunks/bundle.js | web-desktop/assets/main/index.js
INJECT gate-missing: removed 3 wt.diagnostic&& guards in memory (zip untouched)
SOURCE_ARTIFACT=PASS evidence: size 2011118/2011118 sha256 114f91b8a12d20317b6a871d6649e2b420b2b4c48f4b8f93cca73f68d5a3f5ba
DEBUG_FALSE=PASS evidence: settings.engine.debug=false bundle e("DEBUG",!1) x1 e("DEBUG",!0) x0 at bundle offset 165
CREATOR_VERSION=PASS evidence: settings.CocosEngine=3.8.6 expected 3.8.6
GATE_BINDING=PASS evidence: X=t.DEBUG @92186 Q=t.resolveBuildGate @92209 wt=Q(X) @92878 body=resolveBuildGate:function(e){return Object.freeze({diagnostic:!0===e
LOG_BUTTON_CREATION=FAIL evidence: guarded invocation @-1 ("LOG","LOG" x1 e.buttons.push x1
LOG_BUTTON_CALLBACK=PASS evidence: "LOG"===a.name&&this.exportLog() @119214 exportLog occurrences x2 (1 definition + 1 callback, no bypass caller)
EXPORT_LOG_PATH=FAIL evidence: guarded definition @94394 exportToClipboard occurrences x2 (1 LogBuffer definition + 1 guarded call)
ARTIFACT_UNMODIFIED=PASS evidence: sha256 before=114f91b8a12d20317b6a871d6649e2b420b2b4c48f4b8f93cca73f68d5a3f5ba after=114f91b8a12d20317b6a871d6649e2b420b2b4c48f4b8f93cca73f68d5a3f5ba
FAILED_CHECKS=LOG_BUTTON_CREATION,EXPORT_LOG_PATH
FORMAL_LOG_GATE=FAIL
exit=1
=== 对应表 ===
# Gemini 审查对应关系（YLJ-FORMAL-INTEGRATION-V14-E4-WECHAT-002 整改B）

## 历史审查与本轮审查区分
- V2 包审查：对象 V14-E4-WX v2（267949 字节，SHA256 80c797a6…），结论全项 PASS；原始回复未落盘，过程记录见 gemini-review-record.md，不得冒充原文。
- V3 包审查：对象 V14-E4-WX v3（268072 字节，SHA256 33bdbcf3…），首次调用 RemoteDisconnected 失败（无回复），重试成功全项 PASS；原始回复未落盘，记录见 gemini-review-record.md。
- V4 准备阶段审查：对象 v4 源码包（268899 字节，SHA256 fdb1ecf5…）与三问题补正，原始回复 gemini-review-raw-v4.txt（模型 gemini-3.5-flash-lite，文件时间 2026-12-27 15:29 CST），结论全项 PASS；该审查发生在正式构建产物回传之前，不覆盖 formal-build-v4.zip。
- V4 最终正式产物审查：见下表，原始回复 gemini-review-formal-v4-raw.txt。

## V4 最终正式产物送审对应表
| 项 | 内容 |
|---|---|
| 送审时最终提交 HEAD | 63cb6d8379601da6765ea1e34a23d92afae77cbd（该提交即归档本审查原文与来源链的提交；审查发生在提交前，对象为本地同一批文件） |
| 正式构建产物 | formal-build-v4.zip，2011118 字节 |
| 产物 SHA256 | 114f91b8a12d20317b6a871d6649e2b420b2b4c48f4b8f93cca73f68d5a3f5ba |
| Gemini 实际收到的证据清单 | UNVERIFIED：送审提示原文未落盘，无法逐项证明实际发送的文件清单；可证明的是回复内容引用了产物文件名、完整 SHA256、settings debug 状态、resolveBuildGate 函数体与 exportLog 门禁代码，与 formal-log-gate-verify.log（旧版）及 formal-build-source-chain.md 内容对应 |
| 实际送审问题/提示 | UNVERIFIED（原文未落盘，不补写） |
| Gemini 原始回复路径 | evidence/e4-wechat/gemini-review-formal-v4-raw.txt（2135 字节，含模型行 gemini-3.6-flash，3.8-flash 不可用自动降级） |
| 回复时间 | 文件落盘 2026-12-27 15:41:52 CST（本地文件时间，可确认的下限） |
| 审查结论 | 四项 PASS：DEBUG=false 来源链、exportLog 方法体门禁、LOG 点击回调触发链、LOG 导出物理不可达 |
| 未覆盖/未验证 | 微信开发者工具运行、真机剪贴板完整性、E4 触控与前后台场景；Gemini 未实际运行产物，仅材料审查 |

## 本轮（002）Gemini 复审
- 对象：修订后 verify-formal-log-gate.mjs、正向与三项负向原始日志、产物哈希、本对应表、10 号报告与 CURRENT-STATUS 更新段。
- 送审提示与原始回复：见 gemini-002-review-packet.md 与 gemini-002-review-raw.txt（本轮落盘，可追溯）。
- 结论以原始回复为准，记录于 10 号报告本轮段。

## 结论边界
Gemini 审查是独立材料审查，只作参谋，不作审批依据；E2 自动化是自动化证据；微信开发者工具与真机剪贴板尚待用户执行。本表不宣称 E4 通过。
