// 007 A项: production input event chain, itemized assertions.
// Reuses the verify-production-diagnostic.mjs child scenarios, which
// dispatch real engine input events (input.emit TOUCH_START /
// MOUSE_DOWN / TOUCH_END) into the ProductionInputAdapter
// registrations created by ProductionAssembly.onLoad. Path under
// test: input emitter -> adapter.attach callback -> pointerBegin ->
// hooks.onUiTap -> ProductionAssembly.uiTap -> handleLogTap ->
// exportLog -> LogBuffer.exportToClipboard -> wx.setClipboardData.
// No direct uiTap() call anywhere in the test layer.
import { spawnSync } from 'node:child_process';
import { writeFileSync, rmSync, existsSync, readFileSync } from 'node:fs';

let pass = 0, fail = 0;
const ok = (n, c, extra = '') => { c ? pass++ : fail++; console.log((c ? 'PASS' : 'FAIL'), n, extra); };
function run(kind, wechat, debug) {
  const r = spawnSync(process.execPath,
    [new URL('./verify-production-diagnostic.mjs', import.meta.url).pathname, '--child', kind],
    { env: { ...process.env, E4_WECHAT: wechat ? '1' : '0', E4_DEBUG: debug ? '1' : '0' },
      encoding: 'utf8' });
  const line = (r.stdout || '').split('\n').find(l => l.startsWith('RESULT '));
  if (!line) { console.log('CHILD-FAIL', kind, r.status, r.stderr?.slice(-800)); return null; }
  const res = JSON.parse(line.slice(7));
  console.log('SCENARIO', JSON.stringify(res));
  return res;
}

// A0 static guard: test layer must not call uiTap directly
const diagSrc = readFileSync(new URL('./verify-production-diagnostic.mjs', import.meta.url), 'utf8');
const selfSrc = readFileSync(new URL(import.meta.url), 'utf8');
ok('A0 no direct uiTap() call in test layer',
  !/\.uiTap\s*\(/.test(diagSrc) && !/\.uiTap\s*\(/.test(selfSrc.replace(/\/\/.*$/gm, '')));

// E4 legal: full event chain with counts at every stage
const e4 = run('e4', true, false);
ok('A1 onLoad assembly: adapter registrations=9, touch listener=1, dispatched=6',
  e4 && e4.registrations === 9 && e4.touchListeners === 1 && e4.dispatched === 6);
ok('A2 E4 button created (LOG node=1, buttons=[LOG])',
  e4 && e4.logNodes === 1 && e4.buttons.length === 1 && e4.buttons[0] === 'LOG');
ok('A3 miss tap: no callback, no export, clipboard=0',
  e4 && e4.clipAfterMiss === 0);
ok('A4 touch LOG hit: uiTap callback + export + clipboard=1, EXPORT-BEGIN present',
  e4 && e4.clipAfterTouchHit === 1 && e4.clipHasExportBegin === true);
ok('A5 repeat click inside 400ms dedup: consumed, clipboard unchanged',
  e4 && e4.clipAfterRepeat === 1);
ok('A6 mouse LOG hit after dedup window: callback count=2, clipboard=2',
  e4 && e4.clipAfterMouseHit === 2 && e4.buttonLogCount === 2 && e4.exportLogCount >= 2);
ok('A7 right-button mouse ignored by adapter: clipboard unchanged',
  e4 && e4.clipAfterRightMouse === 2);

// Formal entry: same events, nothing created/called
const formal = run('formal', true, false);
ok('A8 formal: no LOG button, all event taps clipboard=0, callback=0',
  formal && formal.logNodes === 0 && formal.buttons.length === 0 &&
  formal.clipAfterTouchHit === 0 && formal.clipAfterMouseHit === 0 &&
  formal.clipAfterDirectExport === 0 && formal.buttonLogCount === 0);

// Formal mis-carried identity+switch files: still closed via events
const d1 = new URL('../../project/assets/scripts/d1/', import.meta.url).pathname;
const idFile = d1 + 'BuildIdentity.ts', swFile = d1 + 'DiagnosticSwitch.ts';
try {
  writeFileSync(idFile, "export const BUILD_IDENTITY:string='E4-ReleaseDiagnostic';\n");
  writeFileSync(swFile, "export const DIAGNOSTIC_CONFIG={target:'E4-ReleaseDiagnostic',diagnostic:true};\n");
  const mis = run('formal', true, false);
  ok('A9 formal mis-carried identity+switch: event taps still clipboard=0',
    mis && mis.logNodes === 0 && mis.clipAfterTouchHit === 0 &&
    mis.clipAfterMouseHit === 0 && mis.buttonLogCount === 0);
} finally {
  for (const f of [idFile, swFile]) if (existsSync(f)) rmSync(f);
}

// Negative control: detach adapter -> same events reach nobody,
// while direct exportLog still works. Proves clicks really travel
// the adapter registration path, not a direct test call.
const det = run('e4-detached', true, false);
ok('A10 detached adapter: LOG events clipboard=0/callback=0, direct export still =1',
  det && det.logNodes === 1 && det.clipAfterTouchHit === 0 &&
  det.clipAfterMouseHit === 0 && det.buttonLogCount === 0 &&
  det.clipAfterDirectExport === 1);

// E4 entry on non-wechat target: closed
const nw = run('e4', false, false);
ok('A11 E4 non-wechat target: no button, event taps clipboard=0',
  nw && nw.logNodes === 0 && nw.clipAfterTouchHit === 0 &&
  nw.error === 'DIAGNOSTIC_TARGET_NOT_WECHATGAME');

console.log(`INPUT-EVENT-CHAIN pass=${pass} fail=${fail} skipped=0`);
process.exit(fail ? 1 : 0);
