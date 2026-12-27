// 006 B项 + 007 A项: real production call-chain behavior test.
// Executes the actual ProductionAssembly (formal entry) and the
// actual E4Assembly (E4 entry, e4-entry/) with only the 'cc' engine
// surface stubbed (cc-stub.mjs). LOG clicks are dispatched as real
// engine input events (input.emit TOUCH_START/MOUSE_DOWN) through
// the ProductionInputAdapter registrations made by
// ProductionAssembly.onLoad -> adapter.attach -> pointerBegin ->
// hooks.onUiTap -> uiTap -> handleLogTap -> exportLog -> clipboard.
// No direct uiTap() call, no chain() simulation. Assertions use
// real node/button/dispatch/callback/export/clipboard counts.
// Each scenario runs in a child process so cc/env WECHAT/DEBUG
// build-time constants differ per scenario.
import { register } from 'node:module';
import { spawnSync } from 'node:child_process';
import { writeFileSync, rmSync, existsSync } from 'node:fs';

const scenario = process.argv[2];
if (scenario === '--child') {
  register('./cc-hooks.mjs', import.meta.url);
  const kind = process.argv[3]; // formal|e4|e4-detached|e4-conflict|e4-missing|e4-typeerr
  let clipboard = 0; const clipTexts = [];
  globalThis.wx = { setClipboardData: o => { clipboard++; clipTexts.push(o.data); o.success(); } };
  const { Node } = await import('cc');
  let Cls;
  if (kind === 'formal') {
    ({ ProductionAssembly: Cls } = await import('../../project/assets/scripts/d1/ProductionAssembly.ts'));
  } else {
    const { E4Assembly } = await import('./e4-entry/E4Assembly.ts');
    if (kind === 'e4' || kind === 'e4-detached') Cls = E4Assembly;
    else if (kind === 'e4-conflict') Cls = class extends E4Assembly {
      entryDiagnosticConfig() { return { target: 'formal', diagnostic: false }; } };
    else if (kind === 'e4-missing') Cls = class extends E4Assembly {
      entryIdentity() { return undefined; } };
    else if (kind === 'e4-typeerr') Cls = class extends E4Assembly {
      entryDiagnosticConfig() { return { target: 'E4-ReleaseDiagnostic', diagnostic: 'true' }; } };
    else throw new Error('unknown kind ' + kind);
  }
  const comp = new Cls();
  const root = new Node('Root'); const cam = new Node('Main Camera'); root.addChild(cam);
  comp.node = new Node('Stage1BaseRoot'); root.addChild(comp.node);
  const consoleLines = [];
  const realLog = console.log;
  console.log = (...a) => { consoleLines.push(a.join(' ')); };
  comp.onLoad(); // real assembly: physics/UI/input build, LOG gate inside buildUI
  const { input, Input } = await import('cc');
  const canvas = comp.node.children.find(n => n.name === 'Canvas');
  const logNodes = canvas ? canvas.children.filter(n => n.name === 'LOG').length : -1;
  const buttons = comp.buttons.map(b => b.name);
  const gate = comp.gate();
  const registrations = comp.adapter.registrationCount;
  const touchListeners = input.listenerCount(Input.EventType.TOUCH_START);
  if (kind === 'e4-detached') comp.adapter.detach(); // negative control
  // Real engine input events through the adapter dispatch chain.
  // LOG button centre in UI coords: canvas(545,300)+offset(640,360).
  let dispatched = 0;
  const touch = (id, x, y) => { dispatched++;
    return input.emit(Input.EventType.TOUCH_START,
      { getID: () => id, getUILocation: () => ({ x, y }) }); };
  const mouse = (x, y, button = 0) => { dispatched++;
    return input.emit(Input.EventType.MOUSE_DOWN,
      { getButton: () => button, getUILocation: () => ({ x, y }) }); };
  touch(1, 10, 10);                       // miss: no button hit
  const clipAfterMiss = clipboard;
  touch(2, 640 + 545, 360 + 300);         // LOG hit via touch
  const clipAfterTouchHit = clipboard;
  touch(3, 640 + 545, 360 + 300);         // repeat inside 400ms dedup
  const clipAfterRepeat = clipboard;
  comp.update(0.5);                       // advance production clock 500ms
  mouse(640 + 545, 360 + 300, 0);         // LOG hit via mouse, after dedup
  const clipAfterMouseHit = clipboard;
  mouse(640 + 545, 360 + 300, 2);         // right button: adapter ignores
  const clipAfterRightMouse = clipboard;
  dispatched++;
  input.emit(Input.EventType.TOUCH_END, { getID: () => 2 });
  comp.exportLog(); // direct exportLog trigger (gate re-check, not a click)
  const clipAfterDirectExport = clipboard;
  console.log = realLog;
  const { handleLogTap, tryExportLog } = await import('../../project/assets/scripts/d1/DiagnosticEntry.ts');
  let cb = 0; const tapAllowed = handleLogTap(gate, () => cb++);
  const exportAllowed = tryExportLog(gate, () => cb++);
  console.log('RESULT ' + JSON.stringify({
    kind, wechat: process.env.E4_WECHAT, debug: process.env.E4_DEBUG,
    diagnostic: gate.diagnostic, error: gate.diagnosticError,
    logNodes, buttons, registrations, touchListeners, dispatched,
    clipAfterMiss, clipAfterTouchHit, clipAfterRepeat,
    clipAfterMouseHit, clipAfterRightMouse, clipAfterDirectExport,
    buttonLogCount: consoleLines.filter(l => l.includes('[BUTTON]') && l.includes('LOG tapped')).length,
    exportLogCount: consoleLines.filter(l => l.includes('[EXPORT]')).length,
    inputRejectCount: consoleLines.filter(l => l.includes('[INPUT-REJECT]')).length,
    tapAllowed, exportAllowed, cb,
    clipHasExportBegin: clipTexts.some(t => t.includes('[EXPORT-BEGIN]')),
  }));
  process.exit(0);
}

// parent: run scenarios, assert counts
let pass = 0, fail = 0;
const ok = (n, c, extra = '') => { c ? pass++ : fail++; console.log((c ? 'PASS' : 'FAIL'), n, extra); };
function run(kind, wechat, debug) {
  const r = spawnSync(process.execPath, [new URL(import.meta.url).pathname, '--child', kind],
    { env: { ...process.env, E4_WECHAT: wechat ? '1' : '0', E4_DEBUG: debug ? '1' : '0' },
      encoding: 'utf8' });
  const line = (r.stdout || '').split('\n').find(l => l.startsWith('RESULT '));
  if (!line) { console.log('CHILD-FAIL', kind, wechat, debug, r.status, r.stderr?.slice(-800)); return null; }
  return JSON.parse(line.slice(7));
}
const closed = r => r && r.diagnostic === false && r.logNodes === 0 &&
  !r.buttons.includes('LOG') && r.registrations === 9 && r.dispatched === 6 &&
  r.clipAfterMiss === 0 && r.clipAfterTouchHit === 0 && r.clipAfterRepeat === 0 &&
  r.clipAfterMouseHit === 0 && r.clipAfterRightMouse === 0 &&
  r.clipAfterDirectExport === 0 && r.buttonLogCount === 0 &&
  r.tapAllowed === false && r.exportAllowed === false && r.cb === 0;
const open = r => r && r.diagnostic === true && r.logNodes === 1 &&
  r.buttons.includes('LOG') && r.registrations === 9 && r.touchListeners === 1 &&
  r.dispatched === 6 && r.clipAfterMiss === 0 && r.clipAfterTouchHit === 1 &&
  r.clipAfterRepeat === 1 && r.clipAfterMouseHit === 2 &&
  r.clipAfterRightMouse === 2 && r.clipAfterDirectExport === 3 &&
  r.buttonLogCount === 2 && r.exportLogCount >= 2 &&
  r.clipHasExportBegin === true;

// B1 formal normal (wechat target, DEBUG=false)
let r = run('formal', true, false);
ok('B1 formal: LOG button not created, input-event tap/export/clipboard all zero', closed(r), JSON.stringify(r));
// B13 DEBUG invariance formal
r = run('formal', true, true);
ok('B13a formal DEBUG=true still closed', closed(r));
// B2/B3 mis-carried identity/switch files into formal project
const d1 = new URL('../../project/assets/scripts/d1/', import.meta.url).pathname;
const idFile = d1 + 'BuildIdentity.ts', swFile = d1 + 'DiagnosticSwitch.ts';
for (const [name, files] of [
  ['identity-only', [[idFile, "export const BUILD_IDENTITY:string='E4-ReleaseDiagnostic';\n"]]],
  ['switch-only', [[swFile, "export const DIAGNOSTIC_CONFIG={target:'E4-ReleaseDiagnostic',diagnostic:true};\n"]]],
  ['identity+switch', [[idFile, "export const BUILD_IDENTITY:string='E4-ReleaseDiagnostic';\n"],
                       [swFile, "export const DIAGNOSTIC_CONFIG={target:'E4-ReleaseDiagnostic',diagnostic:true};\n"]]],
]) {
  try {
    for (const [f, c] of files) writeFileSync(f, c);
    r = run('formal', true, false);
    ok(`B2/B3 formal mis-carried ${name}: still rejected`, closed(r), JSON.stringify(r));
  } finally { for (const [f] of files) if (existsSync(f)) rmSync(f); }
}
// B4/B5/B6 covered by closed(): direct tap callback, exportLog, clipboard counts zero
// B7-B10 E4 legal, DEBUG=false (separation-engine build mode)
r = run('e4', true, false);
ok('B7-B10 E4 legal DEBUG=false: button created, touch event->uiTap->handleLogTap->exportLog->clipboard x1, repeat dedup, mouse x2, direct export x3', open(r), JSON.stringify(r));
// B13 DEBUG invariance E4
r = run('e4', true, true);
ok('B13b E4 DEBUG=true same authorization', open(r));
// B12 E4 identity + non-wechat actual target
r = run('e4', false, false);
ok('B12 E4 entry + non-wechat target rejected', closed(r) && r.error === 'DIAGNOSTIC_TARGET_NOT_WECHATGAME', JSON.stringify(r));
// B11 missing/conflict/type-error
r = run('e4-conflict', true, false);
ok('B11a identity/switch conflict rejected', closed(r) && r.error === 'DIAGNOSTIC_IDENTITY_CONFLICT');
r = run('e4-missing', true, false);
ok('B11b missing identity rejected', closed(r) && r.error === 'DIAGNOSTIC_CONFIG_INVALID');
r = run('e4-typeerr', true, false);
ok('B11c config type error rejected', closed(r) && r.error === 'DIAGNOSTIC_CONFIG_INVALID');
// gate matrix (actual-target factor)
const { resolveBuildGate } = await import('../../project/assets/scripts/d1/BuildGate.ts');
const E4 = { target: 'E4-ReleaseDiagnostic', diagnostic: true };
ok('G1 E4+switch+wechatgame open', resolveBuildGate('E4-ReleaseDiagnostic', E4, 'wechatgame').diagnostic === true);
ok('G2 E4+switch+web closed', resolveBuildGate('E4-ReleaseDiagnostic', E4, 'web').diagnostic === false);
ok('G3 E4+switch+missing target closed', resolveBuildGate('E4-ReleaseDiagnostic', E4, undefined).diagnostic === false);
ok('G4 formal+E4 switch+wechatgame closed', resolveBuildGate('formal', E4, 'wechatgame').diagnostic === false);
console.log(`PRODUCTION-DIAGNOSTIC pass=${pass} fail=${fail} skipped=0`);
process.exit(fail ? 1 : 0);
