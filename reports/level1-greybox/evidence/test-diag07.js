// E2 local logic test with a MOCK cc module (DIAG07 stage 2).
// Verifies diagnostic logic only; does NOT prove Creator engine
// lifecycle behaviour or runtime performance.
const fs = require('fs'), assert = require('assert'), Module = require('module');
const ts = require(process.env.HOME + '/workspace/ts-spaces/hu-mo-sheng-jin-ri-tou-tiao-yun-ying/node_modules/typescript');
const root = process.env.HOME + '/workspace/yang-liao-ge-jiang-level1-greybox/assets/scripts/';
function load(file) {
  const src = fs.readFileSync(root + file, 'utf8');
  const out = ts.transpileModule(src, { compilerOptions: {
    target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS,
    experimentalDecorators: true }, reportDiagnostics: true });
  assert.deepStrictEqual((out.diagnostics || []).map(d => d.messageText.messageText), [], file + ' diagnostics');
  const m = new Module(file); m._compile(out.outputText, file); return m.exports;
}
// --- mock cc ---
class Component { constructor() { this.node = null; this.isValid = true; this._enabled = true; }
  get enabled() { return this._enabled; }
  set enabled(v) { if (this._enabled === v) return; this._enabled = v;
    if (v && this.node && this.node.active) this.onEnable && this.onEnable();
    if (!v) this.onDisable && this.onDisable(); } }
class Node { constructor(name) { this.name = name; this._active = true; this.parent = null; this.children = []; this.comps = []; this.isValid = true; }
  get active() { return this._active; }
  set active(v) { const was = this._active; this._active = v;
    if (v && !was && this.parent) for (const c of this.comps) {
      if (!c._loaded) { c._loaded = true; c.onLoad && c.onLoad(); }
      if (c.enabled) c.onEnable && c.onEnable(); } }
  addComponent(cls) { const c = new cls(); c.node = this; this.comps.push(c); return c; }
  addChild(n) { n.parent = this; this.children.push(n); } }
let handlers = {};
const cc = { _decorator: { ccclass: () => cls => cls }, Component, Node,
  input: { on: (t, f, s) => handlers[t] = f.bind(s), off: () => {} },
  Input: { EventType: { KEY_DOWN: 'kd' } },
  KeyCode: { DIGIT_3: 51, DIGIT_4: 52 },
  sys: { localStorage: { getItem: () => null, setItem: () => {} } } };
const orig = Module._load;
let targetExports;
Module._load = function (req, ...a) {
  if (req === 'cc') return cc;
  if (req === './StopPathProbeTarget') return targetExports;
  return orig.call(this, req, ...a);
};
targetExports = load('StopPathProbeTarget.ts');
const ctrlExports = load('StopPathProbeController.ts');
const T = targetExports;
console.log('PASS transpile both scripts');

// storage mock with fault injection + call counters
function makeStorage() {
  const map = new Map();
  const st = { map, setCalls: 0, getCalls: 0,
    failSet: null, failGet: null,
    getItem(k) { st.getCalls++;
      if (st.failGet && st.failGet(k)) throw new Error('mock-get-fail');
      return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { st.setCalls++;
      if (st.failSet && st.failSet(k)) throw new Error('mock-set-fail');
      map.set(k, String(v)); } };
  return st;
}
function newSession(storage) {
  handlers = {};
  const scene = new Node('Scene'); const ctrlNode = new Node('Ctrl');
  scene.addChild(ctrlNode);
  const ctrl = new ctrlExports.StopPathProbeController();
  ctrl.node = ctrlNode; ctrl.storageFactory = () => storage;
  ctrl.onLoad();
  const witnesses = [ctrl, ...scene.children
    .filter(n => n !== ctrlNode).map(n => n.comps[0])];
  return { scene, ctrl, witnesses,
    press: code => handlers['kd']({ keyCode: code }) };
}
const idxRaw = (gen, entries) => T.diag07SerializeIndex(gen, entries);
const ent = (runId, t) => ({ runId, appendedAtEpochMs: t });

// 1. key list + checksum vectors
assert.strictEqual(T.diag07PredeterminedKeys('R').length, 20);
assert.strictEqual(new Set(T.diag07PredeterminedKeys('R')).size, 20);
assert.strictEqual(T.diag07Fnv1aHex(''), '811c9dc5');
assert.strictEqual(T.diag07Fnv1aHex('a'), 'e40c292c');
console.log('PASS 20 predetermined keys + FNV-1a vectors');

// 2. double-slot judgement matrix
const slot = (i, raw) => T.diag07ParseSlot(i, raw, '');
const J = (a, b) => T.diag07JudgeIndex(slot(0, a), slot(1, b));
assert.strictEqual(J(null, null).status, 'empty');
assert.strictEqual(J(null, null).targetSlot, 0);
let j = J(idxRaw(1, [ent('A', 1)]), null);
assert.deepStrictEqual([j.status, j.currentSlot, j.targetSlot], ['ok', 0, 1]);
j = J(null, idxRaw(1, [ent('A', 1)]));
assert.deepStrictEqual([j.status, j.currentSlot, j.targetSlot], ['ok', 1, 0]);
// same gen same entries -> current 0 target 1 (deterministic)
j = J(idxRaw(2, [ent('A', 1), ent('B', 2)]), idxRaw(2, [ent('A', 1), ent('B', 2)]));
assert.deepStrictEqual([j.status, j.currentSlot, j.targetSlot, j.reason],
  ['ok', 0, 1, 'same-gen-same-entries']);
// same gen different entries -> conflict
assert.strictEqual(J(idxRaw(1, [ent('A', 1)]), idxRaw(1, [ent('B', 1)])).status, 'conflict');
// gen continuous + prefix -> ok high gen
j = J(idxRaw(1, [ent('A', 1)]), idxRaw(2, [ent('A', 1), ent('B', 2)]));
assert.deepStrictEqual([j.status, j.currentSlot, j.targetSlot], ['ok', 1, 0]);
// gen=1 vs gen=3 with prefix -> conflict (generation continuity)
j = J(idxRaw(1, [ent('A', 1)]),
  idxRaw(3, [ent('A', 1), ent('B', 2), ent('C', 3)]));
assert.strictEqual(j.status, 'conflict');
// gen diff, prefix broken -> conflict
assert.strictEqual(J(idxRaw(1, [ent('A', 1)]),
  idxRaw(2, [ent('X', 1), ent('B', 2)])).status, 'conflict');
// corrupt / read_error / tamper
assert.strictEqual(J(idxRaw(1, [ent('A', 1)]), '{"schema":"diag07-index-v1","gen":2,"entries":[],"checksum":"deadbeef"}').status, 'corrupt');
assert.strictEqual(J('', null).status, 'corrupt');
assert.strictEqual(T.diag07JudgeIndex(
  T.diag07ParseSlot(0, null, 'boom'), slot(1, idxRaw(1, [ent('A', 1)]))).status,
  'read_error');
console.log('PASS double-slot judgement matrix');

// 3. gen1/gen3 conflict: arm aborts, both slot raws unchanged
{
  const st = makeStorage();
  st.map.set('YLJ006_DIAG07_INDEX_0', idxRaw(1, [ent('A', 1)]));
  st.map.set('YLJ006_DIAG07_INDEX_1',
    idxRaw(3, [ent('A', 1), ent('B', 2), ent('C', 3)]));
  const before = [...st.map.entries()];
  const s = newSession(st); s.press(51);
  assert.strictEqual(s.ctrl.ctx.armed, false);
  assert.deepStrictEqual([...st.map.entries()], before);
  console.log('PASS gen1/gen3 conflict arm abort, slots unchanged');
}

// 4. same-gen same-entries: append writes slot1, slot0 unchanged;
//    slot1 write failure -> abort, slot0 unchanged
{
  const st = makeStorage();
  const raw = idxRaw(1, [ent('YLJ006-DIAG07-OLD', 1)]);
  st.map.set('YLJ006_DIAG07_INDEX_0', raw);
  st.map.set('YLJ006_DIAG07_INDEX_1', raw);
  const s = newSession(st); s.press(51);
  assert.strictEqual(s.ctrl.ctx.armed, true);
  assert.strictEqual(st.map.get('YLJ006_DIAG07_INDEX_0'), raw);
  const s1 = JSON.parse(st.map.get('YLJ006_DIAG07_INDEX_1'));
  assert.strictEqual(s1.gen, 2); assert.strictEqual(s1.entries.length, 2);
  const st2 = makeStorage();
  st2.map.set('YLJ006_DIAG07_INDEX_0', raw);
  st2.map.set('YLJ006_DIAG07_INDEX_1', raw);
  st2.failSet = k => k === 'YLJ006_DIAG07_INDEX_1';
  const s2 = newSession(st2); s2.press(51);
  assert.strictEqual(s2.ctrl.ctx.armed, false);
  assert.strictEqual(st2.map.get('YLJ006_DIAG07_INDEX_0'), raw);
  console.log('PASS same-gen deterministic slot choice + failure protection');
}

// 5. full S1 -> S2(readback+arm) -> R1(readback only) flow
{
  const st = makeStorage();
  // S1
  let s = newSession(st); s.press(51);
  assert.strictEqual(s.ctrl.ctx.armed, true);
  const runS1 = s.ctrl.ctx.runId;
  assert(JSON.parse(st.map.get(`YLJ006_DIAG07_${runS1}_ARM`)).outcome === 'armed');
  assert.strictEqual(JSON.parse(st.map.get('YLJ006_DIAG07_INDEX_0')).gen, 1);
  // heartbeat load: 20 x update(0.5) on each of 3 witnesses
  st.setCalls = 0; st.getCalls = 0;
  for (let i = 0; i < 20; i++) for (const w of s.witnesses) w.update(0.5);
  // regular: 20/object x3 =60 records x4 calls=240; HB_FIRST 3x4=12
  assert.strictEqual(st.setCalls + st.getCalls, 252, 'total calls 252');
  assert.strictEqual(st.setCalls, 126); assert.strictEqual(st.getCalls, 126);
  for (const wid of T.DIAG07_WITNESSES) {
    const hb = JSON.parse(st.map.get(`YLJ006_DIAG07_${runS1}_HB_${wid}`));
    assert.strictEqual(hb.hbSeq, 20, wid + ' hbSeq');
    assert.strictEqual(hb.writeResult, 'ok');
    const first = JSON.parse(st.map.get(`YLJ006_DIAG07_${runS1}_HB_FIRST_${wid}`));
    assert.strictEqual(first.hbSeq, 0);
  }
  console.log('PASS heartbeat load 240 regular + 12 HB_FIRST = 252 calls');
  // simulate stop: disable+destroy all, shuffled order
  for (const w of [s.witnesses[2], s.witnesses[0], s.witnesses[1]]) {
    w.onDisable(); w.onDestroy();
  }
  assert.strictEqual(s.ctrl.ctx.armed, true, 'armed never cleared');
  for (const wid of T.DIAG07_WITNESSES) {
    for (const ev of ['DISABLE', 'DESTROY']) {
      const a = JSON.parse(st.map.get(`YLJ006_DIAG07_${runS1}_LC_${wid}_${ev}_ATTEMPT`));
      const r = JSON.parse(st.map.get(`YLJ006_DIAG07_${runS1}_LC_${wid}_${ev}_RESULT`));
      assert.strictEqual(r.writeState, 'write_ok_readback_ok');
      assert.strictEqual(a.lcSeq, ev === 'DISABLE' ? 1 : 2);
    }
  }
  console.log('PASS S1 lifecycle segments x6, lcSeq per witness');
  // S2: readback S1 then arm
  s = newSession(st); s.press(52);
  const rb1 = JSON.parse(st.map.get(`YLJ006_DIAG07_READBACK_${runS1}`));
  for (const wid of T.DIAG07_WITNESSES) {
    assert.strictEqual(rb1.witnesses[wid].disable, 'write_ok_readback_ok');
    assert.strictEqual(rb1.witnesses[wid].destroy, 'write_ok_readback_ok');
    assert.strictEqual(rb1.witnesses[wid].hbLastHbSeq, 20);
  }
  s.press(52); // repeat ignored, no overwrite
  s.press(51);
  assert.strictEqual(s.ctrl.ctx.armed, true);
  const runS2 = s.ctrl.ctx.runId;
  assert.notStrictEqual(runS2, runS1);
  assert.strictEqual(JSON.parse(st.map.get('YLJ006_DIAG07_INDEX_1')).gen, 2);
  for (let i = 0; i < 4; i++) for (const w of s.witnesses) w.update(0.5);
  for (const w of s.witnesses) { w.onDisable(); w.onDestroy(); }
  // R1: readback only, never arm; cleanup writes nothing
  const keysBefore = new Set(st.map.keys());
  s = newSession(st); s.press(52);
  const rb2 = JSON.parse(st.map.get(`YLJ006_DIAG07_READBACK_${runS2}`));
  assert.strictEqual(rb2.targetRunId, runS2);
  assert.strictEqual(s.ctrl.ctx.armed, false);
  for (const w of s.witnesses) { w.onDisable(); w.onDestroy(); }
  const added = [...st.map.keys()].filter(k => !keysBefore.has(k));
  assert.deepStrictEqual(added, [`YLJ006_DIAG07_READBACK_${runS2}`]);
  // repeat readback in new session: exists, not overwritten
  const rbRaw = st.map.get(`YLJ006_DIAG07_READBACK_${runS2}`);
  s = newSession(st); s.press(52);
  assert.strictEqual(st.map.get(`YLJ006_DIAG07_READBACK_${runS2}`), rbRaw);
  console.log('PASS S1/S2/R1 flow, R1 readback-only, no overwrite');
}

// 6. runId conflicts: event key empty-string, history, read error, retry limit
{
  const st = makeStorage();
  st.map.set('YLJ006_DIAG07_INDEX_0', idxRaw(1, [ent('HIST1', 1)]));
  st.map.set('YLJ006_DIAG07_TAKEN_START', '');
  const s = newSession(st);
  const seq = ['HIST1', 'TAKEN', 'FRESH-OK'];
  s.ctrl.runIdFactory = () => seq.shift();
  s.press(51);
  assert.strictEqual(s.ctrl.ctx.runId, 'FRESH-OK');
  assert.strictEqual(s.ctrl.ctx.armed, true);
  const st2 = makeStorage();
  st2.map.set('YLJ006_DIAG07_TAKEN_START', '');
  const s2 = newSession(st2);
  s2.ctrl.runIdFactory = () => 'TAKEN';
  s2.press(51);
  assert.strictEqual(s2.ctrl.ctx.armed, false);
  assert(![...st2.map.keys()].some(k => k.includes('_ARM')));
  assert(!st2.map.has('YLJ006_DIAG07_INDEX_0'));
  const st3 = makeStorage();
  st3.failGet = k => k.includes('_HB_');
  const s3 = newSession(st3);
  let n = 0; s3.ctrl.runIdFactory = () => 'CAND' + (n++);
  s3.press(51);
  assert.strictEqual(s3.ctrl.ctx.armed, false);
  assert.strictEqual(n, 10, 'retry limit 10');
  console.log('PASS runId uniqueness: history/empty-string/read-error/retry');
}

// 7. START failure -> ARM aborted, index untouched
{
  const st = makeStorage();
  st.failSet = k => k.endsWith('_START');
  const s = newSession(st); s.press(51);
  assert.strictEqual(s.ctrl.ctx.armed, false);
  const arm = JSON.parse(st.map.get(`YLJ006_DIAG07_${s.ctrl.ctx.runId}_ARM`));
  assert.strictEqual(arm.outcome, 'aborted');
  assert.strictEqual(arm.indexAppend.status, 'not_attempted');
  assert(!st.map.has('YLJ006_DIAG07_INDEX_0'));
  console.log('PASS START failure abort order');
}

// 8. ARM write failure -> armed false; next readback skips it
{
  const st = makeStorage();
  let s = newSession(st); s.press(51);
  const runOk = s.ctrl.ctx.runId;
  for (const w of s.witnesses) w.update(0.5);
  st.failSet = k => k.endsWith('_ARM');
  s = newSession(st); s.press(51);
  assert.strictEqual(s.ctrl.ctx.armed, false);
  const runBad = s.ctrl.ctx.runId;
  st.failSet = null;
  s = newSession(st); s.press(52);
  const rb = JSON.parse(st.map.get(`YLJ006_DIAG07_READBACK_${runOk}`));
  assert(rb, 'readback finds previous armed');
  assert.strictEqual(rb.skippedAborted.length, 1);
  assert.strictEqual(rb.skippedAborted[0].runId, runBad);
  console.log('PASS ARM failure + aborted skip in readback');
}

// 9. capacity 20 -> abort, no truncation
{
  const st = makeStorage();
  const entries = Array.from({ length: 20 }, (_, i) => ent('H' + i, i));
  st.map.set('YLJ006_DIAG07_INDEX_0', idxRaw(20, entries));
  const before = st.map.get('YLJ006_DIAG07_INDEX_0');
  const s = newSession(st); s.press(51);
  assert.strictEqual(s.ctrl.ctx.armed, false);
  assert.strictEqual(st.map.get('YLJ006_DIAG07_INDEX_0'), before);
  assert.strictEqual(st.map.size, 1);
  console.log('PASS capacity limit abort');
}

// 10. readback empty / corrupt index; operator-supplied marking
{
  const st = makeStorage();
  let s = newSession(st); s.press(52);
  assert.strictEqual(st.map.size, 0);
  st.map.set('YLJ006_DIAG07_INDEX_0', 'garbage{');
  s = newSession(st); s.press(52);
  assert(![...st.map.keys()].some(k => k.includes('READBACK')));
  assert.strictEqual(s.ctrl.readbackByOperatorRunId('NOPE'), true);
  const rb = JSON.parse(st.map.get('YLJ006_DIAG07_READBACK_NOPE'));
  assert.strictEqual(rb.source, 'operator-supplied');
  assert.strictEqual(rb.witnesses['witness-a'].disable, 'no_attempt_evidence');
  console.log('PASS readback empty/corrupt/operator-supplied');
}

// 11. heartbeat + lifecycle fault isolation per witness
{
  const st = makeStorage();
  const s = newSession(st); s.press(51);
  const runId = s.ctrl.ctx.runId;
  let hbAFailedOnce = false;
  st.failSet = k => {
    if (k.endsWith('_HB_witness-a') && !hbAFailedOnce) {
      hbAFailedOnce = true; return true;
    }
    return k.includes('LC_witness-a_DISABLE_ATTEMPT');
  };
  for (const w of s.witnesses) w.update(0.5);
  const hbA = JSON.parse(st.map.get(`YLJ006_DIAG07_${runId}_HB_witness-a`));
  assert(hbA.writeResult.startsWith('write_error'), 'a hb write error recorded');
  for (const w of s.witnesses) w.update(0.5);
  const hbA2 = JSON.parse(st.map.get(`YLJ006_DIAG07_${runId}_HB_witness-a`));
  assert.strictEqual(hbA2.hbSeq, 2, 'a heartbeat continues after failure');
  const hbB = JSON.parse(st.map.get(`YLJ006_DIAG07_${runId}_HB_witness-b`));
  assert.strictEqual(hbB.writeResult, 'ok');
  for (const w of s.witnesses) { w.onDisable(); w.onDestroy(); }
  const rA = JSON.parse(st.map.get(`YLJ006_DIAG07_${runId}_LC_witness-a_DISABLE_RESULT`));
  assert.strictEqual(rA.writeState, 'write_error_persisted');
  const rB = JSON.parse(st.map.get(`YLJ006_DIAG07_${runId}_LC_witness-b_DISABLE_RESULT`));
  assert.strictEqual(rB.writeState, 'write_ok_readback_ok');
  const rC = JSON.parse(st.map.get(`YLJ006_DIAG07_${runId}_LC_controller_DESTROY_RESULT`));
  assert.strictEqual(rC.writeState, 'write_ok_readback_ok');
  console.log('PASS per-witness fault isolation');
}

// 12. derive states + static assertions
assert.strictEqual(T.diag07DeriveState({ status: 'missing' }, { status: 'missing' }), 'no_attempt_evidence');
assert.strictEqual(T.diag07DeriveState({ status: 'present' }, { status: 'missing' }), 'attempted_unknown');
assert.strictEqual(T.diag07DeriveState({ status: 'read_error' }, { status: 'missing' }), 'undetermined_read_incomplete');
for (const f of ['StopPathProbeTarget.ts', 'StopPathProbeController.ts']) {
  const src = fs.readFileSync(root + f, 'utf8');
  assert(!/\.armed\s*=\s*false/.test(src), f + ' never clears armed');
  assert(!/(?<![A-Za-z])seq(?![A-Za-z])/.test(src.replace(/hbSeq|lcSeq/g, '')),
    f + ' no bare seq');
  assert(!src.includes('YLJ006_DIAG06') && !src.includes('YLJ006_LCPC'),
    f + ' no DIAG06/LCPC keys');
  assert(!/setInterval|setTimeout/.test(src), f + ' no timers');
}
console.log('PASS derive states + static assertions');
// 13. capacity precheck boundary (DELIVERY-REVISION-02):
// remaining=1 before S1 blocks pair start (read-only, no
// writes); remaining=2 allows S1; after S1 remaining=1 and
// S2 still arms into the last slot.
{
  let st = makeStorage();
  st.map.set('YLJ006_DIAG07_INDEX_0',
    idxRaw(19, Array.from({ length: 19 }, (_, i) => ent('H' + i, i))));
  let s = newSession(st);
  let pre = s.ctrl.capacityPrecheck();
  assert.deepStrictEqual(
    [pre.history, pre.capacity, pre.remaining, pre.canStartPair],
    [19, 20, 1, false], 'remaining=1 blocks S1 pair start');
  assert.strictEqual(st.setCalls, 0, 'precheck is read-only');
  st = makeStorage();
  st.map.set('YLJ006_DIAG07_INDEX_0',
    idxRaw(18, Array.from({ length: 18 }, (_, i) => ent('H' + i, i))));
  s = newSession(st);
  pre = s.ctrl.capacityPrecheck();
  assert.deepStrictEqual([pre.remaining, pre.canStartPair], [2, true]);
  s.press(51); // S1
  assert.strictEqual(s.ctrl.ctx.armed, true, 'S1 arms');
  s = newSession(st);
  pre = s.ctrl.capacityPrecheck();
  assert.deepStrictEqual([pre.history, pre.remaining], [19, 1]);
  s.press(51); // S2 uses last slot, not blocked by precheck
  assert.strictEqual(s.ctrl.ctx.armed, true, 'S2 arms with remaining=1');
  const idx = T.diag07ReadIndex(st).judge;
  assert.strictEqual(idx.entries.length, 20);
  console.log('PASS capacity precheck boundary S1/S2');
}
console.log('ALL PASS');
