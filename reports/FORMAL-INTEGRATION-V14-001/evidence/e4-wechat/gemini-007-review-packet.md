你是独立复审参谋。以下先是老登任务书原文全文，然后是阿九007施工证据。请逐项核对任务书A、B、三、四、五、六每一条是否满足，指出任何缺口、假证据、范围越界或计数错误，给出PASS/FAIL结论与理由。不要只看摘要，要对着证据挑毛病。

===== 任务书原文全文 =====
YLJ-FORMAL-INTEGRATION-V14-E4-WECHAT-007

生产输入事件链与最终HEAD证据收口任务书 V1.0

执行者： 阿九
独立复审： ChatGPT
最终决策人： 用户
基线 HEAD： "c05ff1aa2c644fbe10e5466c4bc9bf76bf8e03c3"
任务性质： 一次性整体补正，不拆 FIX、不分轮追加。

一、目标

只修复 006 独立复审发现的两项缺口：

1. 生产 LOG 点击测试必须经过真实 "ProductionInputAdapter" 输入事件分发链。
2. 最终提交 HEAD 的 SHA 清单核验必须有完整、可追溯的持久证据。

006 已通过的其他内容全部保留，不得无理由重做或回退。

二、必须修改

A. 生产输入事件链测试

- 以 "ProductionAssembly.onLoad()" 的实际装配关系为入口。
- 通过真实 "ProductionInputAdapter" 事件分发路径触发 LOG 点击。
- 不得直接调用 "comp.uiTap()" 代替输入事件。
- 不得用测试自行构造的 "chain()" 替代生产调用。
- 正式入口：点击 LOG 不创建按钮、不调用导出、不触发剪贴板。
- E4 入口：真实输入事件命中 LOG 按钮，进入 "uiTap"、"handleLogTap"、"exportLog" 和剪贴板导出。
- 验证点击未命中、重复点击、正式入口误带配置等必要负向场景。
- 记录按钮创建、输入事件分发、回调触发、导出调用和剪贴板调用计数。
- 所有测试进入统一退出门禁，任一失败 exit=1。

B. 最终 HEAD SHA 核验

- 在最终提交 HEAD 上运行 "verify-sha-manifest-006.mjs --head"。
- 核验 Git 差异集合、变更清单集合、SHA 清单集合、文件大小、SHA256。
- 保留 43 项变更、42 项哈希记录、自引用排除 1 项的规则。
- 保存最终 HEAD、执行命令、工作目录、完整输出和退出码。
- 将 "--staged" 历史结果与最终 "--head" 结果明确区分。
- 最终核验结果必须可从仓库归档证据独立追溯，不能只存在于交付消息或临时终端输出。
- 不得为保存核验结果而破坏被核验提交的哈希一致性；采用独立、明确的最终核验归档方式。

三、回归与保护

必须保留并复核：

- 生产行为测试：原有身份、目标、DEBUG矩阵及负向场景。
- LOG 导出：12/12。
- E2：57/57。
- 正式入口与 E4 入口隔离。
- v7、v8、v9 历史包及来源记录。
- topHit:null 关闭。
- OPEN-14 未启用。

四、交付物

1. 修正后的生产输入事件链测试。
2. 输入事件链完整原始日志。
3. 更新后的统一门禁日志。
4. 最终 HEAD SHA 核验原始日志。
5. 更新后的 SHA 核验说明。
6. 更新后的 10 号报告。
7. 更新后的 CURRENT-STATUS.md。
8. 最终 HEAD、基线到最终 HEAD 的差异清单和变更摘要。

五、边界

只允许在 V14 隔离工程、"evidence/e4-wechat/"、10 号报告和 CURRENT-STATUS.md 的授权范围内工作。

不得修改用户正式工程，不得合并、发布或提交微信审核；不得开启 topHit，不得启用 OPEN-14，不得修改冻结玩法参数，不得将 Creator、分离引擎、包体、开发者工具或真机测试写成已通过。

六、验收与停止条件

全部满足以下条件才可提交复审：

- 生产输入事件到 LOG 剪贴板的真实路径通过。
- 正式入口负向路径通过。
- 原有 15/15、12/12、57/57 回归保持通过。
- 最终 HEAD SHA 核验完整归档并 exit=0。
- 变更范围符合授权，无正式工程修改。
- CURRENT-STATUS 与 10 号报告状态一致。

预计轮次： 阿九一轮施工，ChatGPT一轮独立复审。

达到全部验收标准即停止，不追加无关优化。执行者不得自宣通过，交付最终 HEAD 后等待 ChatGPT 独立复审与用户下一步授权。

===== 差异清单（基线c05..暂存区） =====
 CURRENT-STATUS.md                                  |   1 +
 ...223\215\344\275\234\350\257\264\346\230\216.md" |   7 +
 .../e4-wechat/007-changed-files-sha256.txt         |  23 +++
 .../evidence/e4-wechat/007-changed-list.txt        |  22 +++
 .../evidence/e4-wechat/007-e2.log                  |  61 ++++++++
 .../e4-wechat/007-final-head-sha-verify.log        |   9 ++
 .../evidence/e4-wechat/007-input-event-chain.log   |  21 +++
 .../evidence/e4-wechat/007-isolation.log           |   8 ++
 .../evidence/e4-wechat/007-log-export.log          |  16 +++
 .../evidence/e4-wechat/007-negative-injection.log  |   4 +
 .../evidence/e4-wechat/007-old-behavior.log        |  17 +++
 .../e4-wechat/007-production-diagnostic.log        |  19 +++
 .../evidence/e4-wechat/007-red-baseline.log        |   5 +
 .../evidence/e4-wechat/007-sha-verify.log          |   5 +
 .../evidence/e4-wechat/007-taskbook-verbatim.md    |  86 +++++++++++
 .../evidence/e4-wechat/007-unified-gate.log        | 153 ++++++++++++++++++++
 .../evidence/e4-wechat/cc-stub.mjs                 |  17 ++-
 .../evidence/e4-wechat/make-sha-manifest.mjs       |  26 ++--
 .../evidence/e4-wechat/run-007-gate.mjs            | 159 +++++++++++++++++++++
 .../e4-wechat/verify-input-event-chain.mjs         |  87 +++++++++++
 .../e4-wechat/verify-production-diagnostic.mjs     |  75 +++++++---
 .../evidence/e4-wechat/verify-sha-manifest-006.mjs |  35 +++--
 22 files changed, 817 insertions(+), 39 deletions(-)

===== cc-stub发射器diff =====
diff --git a/reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/cc-stub.mjs b/reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/cc-stub.mjs
index 0630c29..df13c08 100644
--- a/reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/cc-stub.mjs
+++ b/reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/cc-stub.mjs
@@ -43,7 +43,20 @@ export class PhysicsSystem{static instance={physicsWorld:new BulletWorld()};}
 export const ERigidBodyType={STATIC:0,DYNAMIC:1};
 export const Layers={Enum:{DEFAULT:1,UI_2D:2}};
 export const view={getVisibleSize:()=>({width:1280,height:720})};
-export const input={on(){},off(){}};
+// 007: engine input/game are real event emitters (as in Cocos), so
+// ProductionAssembly.onLoad -> adapter.attach registrations are the
+// actual dispatch path tests emit through. No production logic here.
+export class Emitter{
+  constructor(){this.handlers=new Map();}
+  on(type,cb,target){const a=this.handlers.get(type)??[];
+    a.push({cb,target});this.handlers.set(type,a);}
+  off(type,cb,target){const a=this.handlers.get(type)??[];
+    this.handlers.set(type,a.filter(h=>h.cb!==cb||(target!==undefined&&h.target!==target)));}
+  emit(type,event){let n=0;for(const h of [...(this.handlers.get(type)??[])]){
+    h.cb.call(h.target,event);n++;}return n;}
+  listenerCount(type){return (this.handlers.get(type)??[]).length;}
+}
+export const input=new Emitter();
 export const Input={EventType:{TOUCH_START:'touch-start',TOUCH_MOVE:'touch-move',
   TOUCH_END:'touch-end',TOUCH_CANCEL:'touch-cancel',MOUSE_DOWN:'mouse-down',
   MOUSE_MOVE:'mouse-move',MOUSE_UP:'mouse-up',KEY_DOWN:'key-down',KEY_UP:'key-up'}};
@@ -58,6 +71,6 @@ export class Animation extends Component{}
 export class EventKeyboard{}
 export const resources={load:(path,type,cb)=>cb(new Error('cc-stub-no-asset'),null)};
 export const instantiate=(p)=>new Node('instantiated');
-export const game={on(){},off(){}};
+export const game=new Emitter();
 export const Game={EVENT_HIDE:'game-hide',EVENT_SHOW:'game-show'};
 export const _decorator={ccclass:()=>(cls)=>cls,property:()=>(t,k)=>{}};
===== verify-production-diagnostic diff =====
diff --git a/reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/verify-production-diagnostic.mjs b/reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/verify-production-diagnostic.mjs
index 5956b5d..b8835ef 100644
--- a/reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/verify-production-diagnostic.mjs
+++ b/reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/verify-production-diagnostic.mjs
@@ -1,9 +1,13 @@
-// 006 B项: real production call-chain behavior test.
+// 006 B项 + 007 A项: real production call-chain behavior test.
 // Executes the actual ProductionAssembly (formal entry) and the
 // actual E4Assembly (E4 entry, e4-entry/) with only the 'cc' engine
-// surface stubbed (cc-stub.mjs). No chain() simulation: button
-// creation, uiTap callback, exportLog and clipboard export all run
-// production code; assertions use real node/button/clipboard counts.
+// surface stubbed (cc-stub.mjs). LOG clicks are dispatched as real
+// engine input events (input.emit TOUCH_START/MOUSE_DOWN) through
+// the ProductionInputAdapter registrations made by
+// ProductionAssembly.onLoad -> adapter.attach -> pointerBegin ->
+// hooks.onUiTap -> uiTap -> handleLogTap -> exportLog -> clipboard.
+// No direct uiTap() call, no chain() simulation. Assertions use
+// real node/button/dispatch/callback/export/clipboard counts.
 // Each scenario runs in a child process so cc/env WECHAT/DEBUG
 // build-time constants differ per scenario.
 import { register } from 'node:module';
@@ -13,7 +17,7 @@ import { writeFileSync, rmSync, existsSync } from 'node:fs';
 const scenario = process.argv[2];
 if (scenario === '--child') {
   register('./cc-hooks.mjs', import.meta.url);
-  const kind = process.argv[3]; // formal|e4|e4-conflict|e4-missing|e4-typeerr
+  const kind = process.argv[3]; // formal|e4|e4-detached|e4-conflict|e4-missing|e4-typeerr
   let clipboard = 0; const clipTexts = [];
   globalThis.wx = { setClipboardData: o => { clipboard++; clipTexts.push(o.data); o.success(); } };
   const { Node } = await import('cc');
@@ -22,7 +26,7 @@ if (scenario === '--child') {
     ({ ProductionAssembly: Cls } = await import('../../project/assets/scripts/d1/ProductionAssembly.ts'));
   } else {
     const { E4Assembly } = await import('./e4-entry/E4Assembly.ts');
-    if (kind === 'e4') Cls = E4Assembly;
+    if (kind === 'e4' || kind === 'e4-detached') Cls = E4Assembly;
     else if (kind === 'e4-conflict') Cls = class extends E4Assembly {
       entryDiagnosticConfig() { return { target: 'formal', diagnostic: false }; } };
     else if (kind === 'e4-missing') Cls = class extends E4Assembly {
@@ -34,23 +38,55 @@ if (scenario === '--child') {
   const comp = new Cls();
   const root = new Node('Root'); const cam = new Node('Main Camera'); root.addChild(cam);
   comp.node = new Node('Stage1BaseRoot'); root.addChild(comp.node);
+  const consoleLines = [];
+  const realLog = console.log;
+  console.log = (...a) => { consoleLines.push(a.join(' ')); };
   comp.onLoad(); // real assembly: physics/UI/input build, LOG gate inside buildUI
+  const { input, Input } = await import('cc');
   const canvas = comp.node.children.find(n => n.name === 'Canvas');
   const logNodes = canvas ? canvas.children.filter(n => n.name === 'LOG').length : -1;
   const buttons = comp.buttons.map(b => b.name);
   const gate = comp.gate();
-  // tap where LOG is (or would be): canvas-space (545,300), input coords
-  const tapHit = comp.uiTap(640 + 545, 360 + 300);
-  const clipAfterTap = clipboard;
-  comp.exportLog(); // direct exportLog trigger
+  const registrations = comp.adapter.registrationCount;
+  const touchListeners = input.listenerCount(Input.EventType.TOUCH_START);
+  if (kind === 'e4-detached') comp.adapter.detach(); // negative control
+  // Real engine input events through the adapter dispatch chain.
+  // LOG button centre in UI coords: canvas(545,300)+offset(640,360).
+  let dispatched = 0;
+  const touch = (id, x, y) => { dispatched++;
+    return input.emit(Input.EventType.TOUCH_START,
+      { getID: () => id, getUILocation: () => ({ x, y }) }); };
+  const mouse = (x, y, button = 0) => { dispatched++;
+    return input.emit(Input.EventType.MOUSE_DOWN,
+      { getButton: () => button, getUILocation: () => ({ x, y }) }); };
+  touch(1, 10, 10);                       // miss: no button hit
+  const clipAfterMiss = clipboard;
+  touch(2, 640 + 545, 360 + 300);         // LOG hit via touch
+  const clipAfterTouchHit = clipboard;
+  touch(3, 640 + 545, 360 + 300);         // repeat inside 400ms dedup
+  const clipAfterRepeat = clipboard;
+  comp.update(0.5);                       // advance production clock 500ms
+  mouse(640 + 545, 360 + 300, 0);         // LOG hit via mouse, after dedup
+  const clipAfterMouseHit = clipboard;
+  mouse(640 + 545, 360 + 300, 2);         // right button: adapter ignores
+  const clipAfterRightMouse = clipboard;
+  dispatched++;
+  input.emit(Input.EventType.TOUCH_END, { getID: () => 2 });
+  comp.exportLog(); // direct exportLog trigger (gate re-check, not a click)
   const clipAfterDirectExport = clipboard;
+  console.log = realLog;
   const { handleLogTap, tryExportLog } = await import('../../project/assets/scripts/d1/DiagnosticEntry.ts');
   let cb = 0; const tapAllowed = handleLogTap(gate, () => cb++);
   const exportAllowed = tryExportLog(gate, () => cb++);
   console.log('RESULT ' + JSON.stringify({
     kind, wechat: process.env.E4_WECHAT, debug: process.env.E4_DEBUG,
     diagnostic: gate.diagnostic, error: gate.diagnosticError,
-    logNodes, buttons, tapHit, clipAfterTap, clipAfterDirectExport,
+    logNodes, buttons, registrations, touchListeners, dispatched,
+    clipAfterMiss, clipAfterTouchHit, clipAfterRepeat,
+    clipAfterMouseHit, clipAfterRightMouse, clipAfterDirectExport,
+    buttonLogCount: consoleLines.filter(l => l.includes('[BUTTON]') && l.includes('LOG tapped')).length,
+    exportLogCount: consoleLines.filter(l => l.includes('[EXPORT]')).length,
+    inputRejectCount: consoleLines.filter(l => l.includes('[INPUT-REJECT]')).length,
     tapAllowed, exportAllowed, cb,
     clipHasExportBegin: clipTexts.some(t => t.includes('[EXPORT-BEGIN]')),
   }));
@@ -69,15 +105,22 @@ function run(kind, wechat, debug) {
   return JSON.parse(line.slice(7));
 }
 const closed = r => r && r.diagnostic === false && r.logNodes === 0 &&
-  !r.buttons.includes('LOG') && r.clipAfterTap === 0 && r.clipAfterDirectExport === 0 &&
+  !r.buttons.includes('LOG') && r.registrations === 9 && r.dispatched === 6 &&
+  r.clipAfterMiss === 0 && r.clipAfterTouchHit === 0 && r.clipAfterRepeat === 0 &&
+  r.clipAfterMouseHit === 0 && r.clipAfterRightMouse === 0 &&
+  r.clipAfterDirectExport === 0 && r.buttonLogCount === 0 &&
   r.tapAllowed === false && r.exportAllowed === false && r.cb === 0;
 const open = r => r && r.diagnostic === true && r.logNodes === 1 &&
-  r.buttons.includes('LOG') && r.tapHit === true && r.clipAfterTap === 1 &&
-  r.clipAfterDirectExport === 2 && r.clipHasExportBegin === true;
+  r.buttons.includes('LOG') && r.registrations === 9 && r.touchListeners === 1 &&
+  r.dispatched === 6 && r.clipAfterMiss === 0 && r.clipAfterTouchHit === 1 &&
+  r.clipAfterRepeat === 1 && r.clipAfterMouseHit === 2 &&
+  r.clipAfterRightMouse === 2 && r.clipAfterDirectExport === 3 &&
+  r.buttonLogCount === 2 && r.exportLogCount >= 2 &&
+  r.clipHasExportBegin === true;
 
 // B1 formal normal (wechat target, DEBUG=false)
 let r = run('formal', true, false);
-ok('B1 formal: LOG button not created, tap/export/clipboard all zero', closed(r), JSON.stringify(r));
+ok('B1 formal: LOG button not created, input-event tap/export/clipboard all zero', closed(r), JSON.stringify(r));
 // B13 DEBUG invariance formal
 r = run('formal', true, true);
 ok('B13a formal DEBUG=true still closed', closed(r));
@@ -99,7 +142,7 @@ for (const [name, files] of [
 // B4/B5/B6 covered by closed(): direct tap callback, exportLog, clipboard counts zero
 // B7-B10 E4 legal, DEBUG=false (separation-engine build mode)
 r = run('e4', true, false);
-ok('B7-B10 E4 legal DEBUG=false: button created, tap->exportLog->clipboard x1, direct export x2', open(r), JSON.stringify(r));
+ok('B7-B10 E4 legal DEBUG=false: button created, touch event->uiTap->handleLogTap->exportLog->clipboard x1, repeat dedup, mouse x2, direct export x3', open(r), JSON.stringify(r));
 // B13 DEBUG invariance E4
 r = run('e4', true, true);
 ok('B13b E4 DEBUG=true same authorization', open(r));
===== verify-input-event-chain.mjs 全文 =====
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
===== verify-sha-manifest diff =====
diff --git a/reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/make-sha-manifest.mjs b/reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/make-sha-manifest.mjs
index acb9971..1e817d2 100644
--- a/reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/make-sha-manifest.mjs
+++ b/reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/make-sha-manifest.mjs
@@ -1,11 +1,17 @@
-// 006 C项: generate changed-list + SHA256 manifest from the actual
-// Git diff (baseline..staged). The SHA manifest excludes ONLY itself
-// (self-reference); every other changed file is covered, deletions
-// record the original Git blob id.
+// 006 C项 / 007 B项: generate changed-list + SHA256 manifest from
+// the actual Git diff (baseline..staged). The SHA manifest excludes
+// ONLY itself (self-reference); every other changed file is
+// covered, deletions record the original Git blob id.
+// --round=006 (default, baseline 32508191) | --round=007
+// (baseline c05ff1aa, the 006 final HEAD).
 import { execFileSync } from 'node:child_process';
 import { readFileSync, writeFileSync } from 'node:fs';
 import { createHash } from 'node:crypto';
-const BASELINE = '32508191f856e538504a5d42ee8e3d02a2f13d43';
+const ROUND = (process.argv.find(a => a.startsWith('--round=')) || '--round=006').slice(8);
+const BASELINES = { '006': '32508191f856e538504a5d42ee8e3d02a2f13d43',
+  '007': 'c05ff1aa2c644fbe10e5466c4bc9bf76bf8e03c3' };
+const BASELINE = BASELINES[ROUND];
+if (!BASELINE) { console.error('unknown round ' + ROUND); process.exit(1); }
 const repo = new URL('../../../../', import.meta.url).pathname;
 const git = (...a) => execFileSync('git', a, { cwd: repo, encoding: 'utf8' });
 const raw = git('diff', '--name-status', '-M', '-z', BASELINE, '--cached');
@@ -22,11 +28,11 @@ entries.sort((x, y) => x.path.localeCompare(y.path));
 const ev = 'reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/';
 const changedList = entries.map(e =>
   e.from ? `${e.status}\t${e.from} -> ${e.path}` : `${e.status}\t${e.path}`).join('\n') + '\n';
-writeFileSync(repo + ev + '006-changed-list.txt', changedList);
-const lines = [`# 006 SHA256 manifest baseline=${BASELINE} diff=baseline..staged`,
-  `# self-reference exclusion: ${ev}006-changed-files-sha256.txt (this file) only`];
+writeFileSync(repo + ev + ROUND + '-changed-list.txt', changedList);
+const lines = [`# ${ROUND} SHA256 manifest baseline=${BASELINE} diff=baseline..staged`,
+  `# self-reference exclusion: ${ev}${ROUND}-changed-files-sha256.txt (this file) only`];
 for (const e of entries) {
-  if (e.path === ev + '006-changed-files-sha256.txt') continue;
+  if (e.path === ev + ROUND + '-changed-files-sha256.txt') continue;
   if (e.status === 'D') {
     const blob = git('rev-parse', `${BASELINE}:${e.path}`).trim();
     lines.push(`D - - ${e.path} origBlob=${blob}`);
@@ -36,5 +42,5 @@ for (const e of entries) {
       (e.from ? ` renamedFrom=${e.from}` : ''));
   }
 }
-writeFileSync(repo + ev + '006-changed-files-sha256.txt', lines.join('\n') + '\n');
+writeFileSync(repo + ev + ROUND + '-changed-files-sha256.txt', lines.join('\n') + '\n');
 console.log(`SHA-MANIFEST-GENERATED gitDiff=${entries.length} manifestLines=${lines.length - 2} selfExcluded=1`);
diff --git a/reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/verify-sha-manifest-006.mjs b/reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/verify-sha-manifest-006.mjs
index 9c05b60..e629bd4 100644
--- a/reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/verify-sha-manifest-006.mjs
+++ b/reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/verify-sha-manifest-006.mjs
@@ -1,13 +1,23 @@
-// 006 C项 verifier: Git diff set == changed-list set, and
-// changed-list set minus the self-referential SHA manifest ==
+// 006 C项 / 007 B项 verifier: Git diff set == changed-list set,
+// and changed-list set minus the self-referential SHA manifest ==
 // SHA manifest set; sizes/hashes recomputed. Any漏项/重复/路径/
-// 大小/哈希错误 exit 1. Modes: --staged (pre-commit, baseline..index)
-// or --head (post-commit, baseline..HEAD, hashes from HEAD blobs).
+// 大小/哈希错误 exit 1. Modes: --staged (pre-commit,
+// baseline..index, working-tree files) or --head (post-commit,
+// baseline..target, changed-list/manifest/blobs all read from the
+// target commit object, so the result is reproducible from any
+// later HEAD). --target=<sha> defaults to HEAD; 007 archives the
+// 006 final-HEAD verification as --head --target=c05ff1aa... .
+// --round=006 (default) | --round=007 (baseline = 006 final HEAD).
 // Fault injection: --inject-drop|--inject-duplicate|--inject-badhash
 import { execFileSync } from 'node:child_process';
 import { readFileSync } from 'node:fs';
 import { createHash } from 'node:crypto';
-const BASELINE = '32508191f856e538504a5d42ee8e3d02a2f13d43';
+const ROUND = (process.argv.find(a => a.startsWith('--round=')) || '--round=006').slice(8);
+const BASELINES = { '006': '32508191f856e538504a5d42ee8e3d02a2f13d43',
+  '007': 'c05ff1aa2c644fbe10e5466c4bc9bf76bf8e03c3' };
+const BASELINE = BASELINES[ROUND];
+if (!BASELINE) { console.error('unknown round ' + ROUND); process.exit(1); }
+const TARGET = (process.argv.find(a => a.startsWith('--target=')) || '--target=HEAD').slice(9);
 const repo = new URL('../../../../', import.meta.url).pathname;
 const ev = 'reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/';
 const mode = process.argv.includes('--head') ? 'head' : 'staged';
@@ -16,7 +26,7 @@ const git = (...a) => execFileSync('git', a, { cwd: repo, encoding: 'utf8' });
 const gitBuf = (...a) => execFileSync('git', a, { cwd: repo });
 
 const raw = mode === 'head'
-  ? git('diff', '--name-status', '-M', '-z', BASELINE, 'HEAD')
+  ? git('diff', '--name-status', '-M', '-z', BASELINE, TARGET)
   : git('diff', '--name-status', '-M', '-z', BASELINE, '--cached');
 const parts = raw.split('\0').filter(Boolean);
 const gitEntries = new Map();
@@ -31,7 +41,10 @@ let fail = 0;
 const bad = m => { fail++; console.log('FAIL', m); };
 
 // changed-list set
-const changedLines = readFileSync(repo + ev + '006-changed-list.txt', 'utf8')
+const readEv = f => mode === 'head'
+  ? git('show', `${TARGET}:${ev}${f}`)
+  : readFileSync(repo + ev + f, 'utf8');
+const changedLines = readEv(ROUND + '-changed-list.txt')
   .trim().split('\n').filter(Boolean);
 const changedSet = new Map();
 for (const l of changedLines) {
@@ -46,7 +59,7 @@ for (const [p, e] of gitEntries)
   if (changedSet.get(p) !== e.status) bad(`status mismatch ${p} git=${e.status} list=${changedSet.get(p)}`);
 
 // SHA manifest set
-let shaLines = readFileSync(repo + ev + '006-changed-files-sha256.txt', 'utf8')
+let shaLines = readEv(ROUND + '-changed-files-sha256.txt')
   .trim().split('\n').filter(l => l && !l.startsWith('#'));
 if (inject === '--inject-drop') shaLines = shaLines.slice(1);
 if (inject === '--inject-duplicate') shaLines = [...shaLines, shaLines[0]];
@@ -60,7 +73,7 @@ for (const l of shaLines) {
   if (shaSet.has(path)) bad('manifest duplicate ' + path);
   shaSet.set(path, { status, size, sha });
 }
-const selfPath = ev + '006-changed-files-sha256.txt';
+const selfPath = ev + ROUND + '-changed-files-sha256.txt';
 for (const p of changedSet.keys())
   if (p !== selfPath && !shaSet.has(p)) bad('manifest missing changed file ' + p);
 for (const p of shaSet.keys())
@@ -72,10 +85,10 @@ for (const [path, e] of shaSet) {
     if (gitEntries.get(path)?.status !== 'D') bad('deleted entry not deleted in git ' + path);
     continue;
   }
-  const buf = mode === 'head' ? gitBuf('show', `HEAD:${path}`) : readFileSync(repo + path);
+  const buf = mode === 'head' ? gitBuf('show', `${TARGET}:${path}`) : readFileSync(repo + path);
   const h = createHash('sha256').update(buf).digest('hex');
   if (h !== e.sha) bad('hash mismatch ' + path);
   if (buf.length !== Number(e.size)) bad('size mismatch ' + path);
 }
-console.log(`SHA-VERIFY mode=${mode} gitDiff=${gitEntries.size} changedList=${changedSet.size} manifest=${shaSet.size} selfExcluded=1 fail=${fail}${inject ? ' inject=' + inject : ''}`);
+console.log(`SHA-VERIFY round=${ROUND} mode=${mode} baseline=${BASELINE} target=${mode === 'head' ? TARGET : 'staged'} gitDiff=${gitEntries.size} changedList=${changedSet.size} manifest=${shaSet.size} selfExcluded=1 fail=${fail}${inject ? ' inject=' + inject : ''}`);
 process.exit(fail ? 1 : 0);
===== 007-final-head-sha-verify.log =====
007 B项 final-HEAD SHA verification archive
verifiedCommit=c05ff1aa2c644fbe10e5466c4bc9bf76bf8e03c3 (006 final HEAD)
baseline006=32508191f856e538504a5d42ee8e3d02a2f13d43
node=v24.22.1 platform=linux arch=x64
note=--head result on the final commit object; distinct from the 006 --staged historical result in 006-sha-verify.log. Rerun from any later HEAD with the command below; diff/list/manifest/blobs are read from the target commit, so this archive log (added in the 007 commit) does not alter the verified commit.
$ /usr/bin/node reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/verify-sha-manifest-006.mjs --head --target=c05ff1aa2c644fbe10e5466c4bc9bf76bf8e03c3
cwd=/home/hatch/workspace/yang-closure003-stageA/repo-007/
SHA-VERIFY round=006 mode=head baseline=32508191f856e538504a5d42ee8e3d02a2f13d43 target=c05ff1aa2c644fbe10e5466c4bc9bf76bf8e03c3 gitDiff=43 changedList=43 manifest=42 selfExcluded=1 fail=0
exit=0
===== 007-input-event-chain.log =====
$ /usr/bin/node reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/verify-input-event-chain.mjs
cwd=/home/hatch/workspace/yang-closure003-stageA/repo-007/
PASS A0 no direct uiTap() call in test layer 
SCENARIO {"kind":"e4","wechat":"1","debug":"0","diagnostic":true,"error":"","logNodes":1,"buttons":["LOG"],"registrations":9,"touchListeners":1,"dispatched":6,"clipAfterMiss":0,"clipAfterTouchHit":1,"clipAfterRepeat":1,"clipAfterMouseHit":2,"clipAfterRightMouse":2,"clipAfterDirectExport":3,"buttonLogCount":2,"exportLogCount":3,"inputRejectCount":1,"tapAllowed":true,"exportAllowed":true,"cb":2,"clipHasExportBegin":true}
PASS A1 onLoad assembly: adapter registrations=9, touch listener=1, dispatched=6 
PASS A2 E4 button created (LOG node=1, buttons=[LOG]) 
PASS A3 miss tap: no callback, no export, clipboard=0 
PASS A4 touch LOG hit: uiTap callback + export + clipboard=1, EXPORT-BEGIN present 
PASS A5 repeat click inside 400ms dedup: consumed, clipboard unchanged 
PASS A6 mouse LOG hit after dedup window: callback count=2, clipboard=2 
PASS A7 right-button mouse ignored by adapter: clipboard unchanged 
SCENARIO {"kind":"formal","wechat":"1","debug":"0","diagnostic":false,"error":"","logNodes":0,"buttons":[],"registrations":9,"touchListeners":1,"dispatched":6,"clipAfterMiss":0,"clipAfterTouchHit":0,"clipAfterRepeat":0,"clipAfterMouseHit":0,"clipAfterRightMouse":0,"clipAfterDirectExport":0,"buttonLogCount":0,"exportLogCount":0,"inputRejectCount":4,"tapAllowed":false,"exportAllowed":false,"cb":0,"clipHasExportBegin":false}
PASS A8 formal: no LOG button, all event taps clipboard=0, callback=0 
SCENARIO {"kind":"formal","wechat":"1","debug":"0","diagnostic":false,"error":"","logNodes":0,"buttons":[],"registrations":9,"touchListeners":1,"dispatched":6,"clipAfterMiss":0,"clipAfterTouchHit":0,"clipAfterRepeat":0,"clipAfterMouseHit":0,"clipAfterRightMouse":0,"clipAfterDirectExport":0,"buttonLogCount":0,"exportLogCount":0,"inputRejectCount":4,"tapAllowed":false,"exportAllowed":false,"cb":0,"clipHasExportBegin":false}
PASS A9 formal mis-carried identity+switch: event taps still clipboard=0 
SCENARIO {"kind":"e4-detached","wechat":"1","debug":"0","diagnostic":true,"error":"","logNodes":1,"buttons":["LOG"],"registrations":9,"touchListeners":1,"dispatched":6,"clipAfterMiss":0,"clipAfterTouchHit":0,"clipAfterRepeat":0,"clipAfterMouseHit":0,"clipAfterRightMouse":0,"clipAfterDirectExport":1,"buttonLogCount":0,"exportLogCount":1,"inputRejectCount":0,"tapAllowed":true,"exportAllowed":true,"cb":2,"clipHasExportBegin":true}
PASS A10 detached adapter: LOG events clipboard=0/callback=0, direct export still =1 
SCENARIO {"kind":"e4","wechat":"0","debug":"0","diagnostic":false,"error":"DIAGNOSTIC_TARGET_NOT_WECHATGAME","logNodes":0,"buttons":[],"registrations":9,"touchListeners":1,"dispatched":6,"clipAfterMiss":0,"clipAfterTouchHit":0,"clipAfterRepeat":0,"clipAfterMouseHit":0,"clipAfterRightMouse":0,"clipAfterDirectExport":0,"buttonLogCount":0,"exportLogCount":0,"inputRejectCount":4,"tapAllowed":false,"exportAllowed":false,"cb":0,"clipHasExportBegin":false}
PASS A11 E4 non-wechat target: no button, event taps clipboard=0 
INPUT-EVENT-CHAIN pass=12 fail=0 skipped=0
exit=0
===== 门禁关键行 =====
RED input event chain bypassed on baseline
--- RED-BASELINE-INPUT-CHAIN exit=1 expected=1
PRODUCTION-DIAGNOSTIC pass=15 fail=0 skipped=0
--- PRODUCTION-DIAGNOSTIC exit=0 expected=0
INPUT-EVENT-CHAIN pass=12 fail=0 skipped=0
--- INPUT-EVENT-CHAIN exit=0 expected=0
DIAGNOSTIC-BEHAVIOR pass=13 fail=0 skipped=0
--- OLD-BEHAVIOR-13 exit=0 expected=0
LOG-EXPORT pass=12 fail=0
--- LOG-EXPORT exit=0 expected=0
CLOSURE003-V3 pass=57 fail=0
--- E2-57 exit=0 expected=0
--- MUTATION-TARGET-CHECK-REMOVED exit=0 expected=0
--- ISOLATION
ISOLATION-OK
--- ISOLATION exit=0 expected=0
SHA-VERIFY round=006 mode=head baseline=32508191f856e538504a5d42ee8e3d02a2f13d43 target=c05ff1aa2c644fbe10e5466c4bc9bf76bf8e03c3 gitDiff=43 changedList=43 manifest=42 selfExcluded=1 fail=0
--- FINAL-HEAD-SHA-006 exit=0 expected=0
===== 10号报告007段 =====
## 007 生产输入事件链与最终HEAD证据收口（2026-12-27，006复审两项缺口，基线c05ff1aa2c644fbe10e5466c4bc9bf76bf8e03c3）
- A 输入事件链：006测试直调comp.uiTap且cc-stub的input为no-op，绕过ProductionInputAdapter分发，属实（红证据007-red-baseline.log：基线directUiTap=true、noopInputStub=true，exit=1）。007将cc-stub的input/game改为真实事件发射器（引擎表面），verify-production-diagnostic.mjs子进程以input.emit(TOUCH_START/MOUSE_DOWN/TOUCH_END)派发真实引擎输入事件，经ProductionAssembly.onLoad装配的adapter.attach注册→pointerBegin→hooks.onUiTap→uiTap→handleLogTap→exportLog→LogBuffer剪贴板；测试层无直接uiTap调用（静态守卫A0+隔离grep）。逐项计数：registrations=9、dispatched=6；E4未命中clipboard=0、触摸命中=1、400ms内重复点击去重不变、推进生产时钟500ms后鼠标命中=2（BUTTON回调计数=2、EXPORT计数>=2）、右键忽略；正式入口不创建LOG按钮、全部事件clipboard=0；正式误带identity+switch仍拒绝；负向对照detach适配器后同一事件clipboard=0而直接exportLog仍=1，证明点击确实走适配器注册路径。verify-input-event-chain.mjs 12/12，原生产行为15/15保持（身份/目标/DEBUG矩阵与负向不变），旧行为13/13、LOG12/12、E2 57/57。
- B 最终HEAD SHA核验：verify-sha-manifest-006.mjs新增--target=<sha>（默认HEAD）与--round参数，--head模式的Git差异/变更清单/SHA清单/文件blob全部从目标提交对象读取，可从任何后续HEAD复跑同一命令得到同一结果。006最终HEAD核验已归档007-final-head-sha-verify.log：命令node verify-sha-manifest-006.mjs --head --target=c05ff1aa2c644fbe10e5466c4bc9bf76bf8e03c3，cwd/Node版本/完整输出/exit=0齐全，结果gitDiff=43、changedList=43、manifest=42、selfExcluded=1、fail=0。此为最终提交HEAD的--head结果，与006-sha-verify.log的--staged历史结果明确区分；归档日志随007提交入仓，不改动被核验的c05提交对象，哈希一致性不被破坏。007自身变更以--round=007（基线c05）生成007-changed-list.txt/007-changed-files-sha256.txt并同法核验，漏项/重复/坏哈希注入均exit=1。
- 统一门禁run-007-gate.mjs一条命令：红基线、生产行为15/15、输入事件链12/12、旧行为13/13、LOG12/12、E2 57/57、目标检查变异、隔离（v7/v8/v9哈希不变、topHit:null、无直接uiTap）、最终HEAD SHA归档、007清单两轮迭代核验，日志007-*.log，failures=0 exit=0。生产代码零修改（差异仅evidence/e4-wechat、10号报告、CURRENT-STATUS）。
- Gemini：任务书原文全文送审，结果见evidence/e4-wechat/gemini-007-review-raw.txt，与ChatGPT独立复审分开记录，只作参谋。
- UNVERIFIED：Creator实际构建、E4Integration场景导入、分离引擎、主包大小、开发者工具、真机。topHit:null关闭，OPEN-14未启用，正式工程未改未合并。007通过只代表输入事件链与最终HEAD证据收口，不代表微信E4通过。

## 006 构建身份可信性、生产调用链与证据完整性补正（2026-12-27，005复审需修改，基线32508191f856e538504a5d42ee8e3d02a2f13d43）
