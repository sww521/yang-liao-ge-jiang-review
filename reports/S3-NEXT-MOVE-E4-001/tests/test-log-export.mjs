// E2 R6 LOG export: pure logic (LogExportCore) + static UI guards.
// NOT WeChat/device evidence. L01-L12 per R6 task book.
import { LogExportSession, splitRanges, verifyParts, sha256Hex,
  applyCapacityGuard, CRITICAL_TAGS, DEFAULT_PART_CHARS, buildExportLines, STORAGE_SHARD_CHARS } from '../project/assets/scripts/LogExportCore.ts';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const rt = readFileSync(join(root, 'project/assets/scripts/FoundationIsolation.ts'), 'utf8');
let pass = 0, fail = 0;
const t = (n, c, x = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n} ${x}`); };
const mkLines = (n, tag = 'JOY-BEGIN') => Array.from({ length: n }, (_, i) =>
  `[MOVE-TEST] [${i + 1}] [${tag}] t=${i * 500}ms appliedInput=(0.00,1.00) octant=N sheep=(0.00,0.66,${(3 - i * 0.01).toFixed(2)})`);
const fakeWx = (failAtChars = Infinity) => {
  const store = new Map(); const copied = [];
  return { store, copied,
    setStorageSync: (k, v) => store.set(k, v),
    getStorageSync: k => store.get(k),
    setClipboardData: ({ data, success, fail }) => {
      if (data.length > failAtChars) fail({ errMsg: 'setClipboardData:fail mock-too-long' });
      else { copied.push(data); success({}); } } };
};
const drain = (s, wx) => { let guard = 0;
  while (!s.done && guard++ < 1000) { const r = s.copyNext(wx); if (!r.ok) return r; }
  return { ok: s.done }; };

t('L01 empty log no crash clear state', (() => {
  const s = new LogExportSession('MOVE-EMPTY', [], { nowIso: '2026-12-23T00:00:00Z' });
  const wx = fakeWx(); const r = s.copyNext(wx);
  return s.totalParts === 0 && s.done && !r.ok && /empty/i.test(r.error)
    && s.summary().totalLines === 0; })());
t('L02 short log one part full copy', (() => {
  const lines = mkLines(5, 'MOVE-INPUT'); const s = new LogExportSession('MOVE-SHORT', lines, {});
  const wx = fakeWx(); const r = drain(s, wx);
  return r.ok && wx.copied.length === 1 && wx.copied[0].includes('PART 1/1')
    && wx.copied[0].includes('EXPORT-SUMMARY') && wx.copied[0].includes('moveInputCount=5'); })());
t('L03 long log auto split all copyable', (() => {
  const lines = mkLines(600); const s = new LogExportSession('MOVE-LONG', lines, { partChars: 4000 });
  const wx = fakeWx(6000); const r = drain(s, wx);
  return r.ok && s.totalParts > 5 && wx.copied.length === s.totalParts
    && wx.copied.every(p => p.length <= 6000); })());
t('L04 part numbering order and totals', (() => {
  const s = new LogExportSession('MOVE-NUM', mkLines(300), { partChars: 3000 });
  const wx = fakeWx(); drain(s, wx);
  return wx.copied.every((p, i) => p.includes(`PART ${i + 1}/${s.totalParts}`)); })());
t('L05 splice integrity equals original', (() => {
  const lines = mkLines(400); const s = new LogExportSession('MOVE-INT', lines, { partChars: 3500 });
  const wx = fakeWx(); drain(s, wx);
  const v = verifyParts(wx.copied, s.fullText);
  return v.ok && v.missing.length === 0 && v.duplicated.length === 0; })());
t('L06 middle part failure explicit retry same part', (() => {
  const lines = mkLines(300); const s = new LogExportSession('MOVE-FAIL', lines, { partChars: 3000 });
  const wx = fakeWx(); s.copyNext(wx);
  const bad = { ...wx, setClipboardData: ({ fail }) => fail({ errMsg: 'setClipboardData:fail mock' }) };
  const before = s.copiedParts; const r = s.copyNext(bad);
  const retry = s.copyNext(wx);
  return !r.ok && /mock/.test(r.error) && s.copiedParts === before + 1
    && retry.ok && s.lastError === ''; })());
t('L07 repeat click while copying no double settle', (() => {
  const s = new LogExportSession('MOVE-REP', mkLines(100), { partChars: 2000 });
  let release; const wx = { setStorageSync: () => {}, getStorageSync: () => '',
    setClipboardData: ({ success }) => { release = () => success({}); } };
  const first = s.copyNext(wx); const second = s.copyNext(wx);
  release();
  return first.pending && !second.ok && /busy|in-progress/i.test(second.error)
    && s.copiedParts === 1; })());
t('L08 storage saved before first copy', (() => {
  const lines = mkLines(50); const s = new LogExportSession('MOVE-STO', lines, {});
  const wx = fakeWx(); let storageAtCopy = null;
  const orig = wx.setClipboardData;
  wx.setClipboardData = o => { storageAtCopy = wx.store.get(s.storageKey + '#0'); orig(o); };
  s.copyNext(wx);
  return typeof storageAtCopy === 'string' && storageAtCopy.length > 0 && s.storageOk; })());
t('L09 reopen restores full log from storage', (() => {
  const lines = mkLines(200); const wx = fakeWx();
  const s = new LogExportSession('MOVE-RE', lines, { partChars: 3000 });
  s.copyNext(wx);
  const restored = LogExportSession.restore(wx, s.storageKey);
  return restored && restored.runId === 'MOVE-RE'
    && restored.fullText === s.fullText && restored.totalLines === s.totalLines; })());
t('L10 error shows step errMsg length part storage retry', (() => {
  const s = new LogExportSession('MOVE-ERR', mkLines(100), { partChars: 2000 });
  const wx = fakeWx(10); const r = s.copyNext(wx);
  const d = s.errorDetail();
  return !r.ok && d.step.includes('setClipboardData') && /mock-too-long/.test(d.errMsg)
    && d.partChars > 10 && d.part === 1 && d.storageOk && d.canRetry; })());
t('L11 shrink failed part then copy succeeds integrity kept', (() => {
  const lines = mkLines(300);
  const s = new LogExportSession('MOVE-SHRINK', lines, { partChars: 8000 });
  const wx = fakeWx(5000);
  const r1 = s.copyNext(wx); const shrunk = s.shrinkCurrentPart();
  const r = drain(s, wx);
  const v = verifyParts(wx.copied, s.fullText);
  return !r1.ok && shrunk && r.ok && v.ok; })());
t('L12 capacity guard keeps critical drops oldest non-critical', (() => {
  const lines = [];
  for (let i = 0; i < 100; i++) lines.push(`[R] [${i}] [MOVE-INPUT] filler ${'x'.repeat(50)}`);
  lines.push('[R] [1000] [JOY-BEGIN] critical'); lines.push('[R] [1001] [CONTACT-ENTER] critical');
  lines.push('[R] [1002] [RESET-SUCCESS] critical'); lines.push('[R] [1003] [LIFECYCLE] EVENT_HIDE critical');
  const g = applyCapacityGuard(lines, 3000);
  return g.dropped > 0 && g.lines.some(l => l.includes('JOY-BEGIN'))
    && g.lines.some(l => l.includes('CONTACT-ENTER'))
    && g.lines.some(l => l.includes('RESET-SUCCESS'))
    && g.lines.some(l => l.includes('LIFECYCLE'))
    && CRITICAL_TAGS.includes('JOY-BEGIN'); })());
t('L13 sha256 pure impl matches node crypto', (() => {
  const s = mkLines(50).join('\n') + '中文日志';
  return sha256Hex(s) === createHash('sha256').update(s, 'utf8').digest('hex')
    && sha256Hex('') === createHash('sha256').update('').digest('hex'); })());
t('L14 summary fields runId lines chars parts times hash', (() => {
  const lines = mkLines(20, 'MOVE-INPUT');
  const s = new LogExportSession('MOVE-SUM', lines, { nowIso: '2026-12-23T10:00:00Z' });
  const m = s.summary();
  return m.runId === 'MOVE-SUM' && m.rawLines === 20 && m.totalLines < 20
    && m.totalChars === s.fullText.length && m.rawChars === lines.join('\n').length && m.totalParts >= 1
    && m.startIso === '2026-12-23T10:00:00Z' && /^[0-9a-f]{64}$/.test(m.sha256)
    && DEFAULT_PART_CHARS <= 8000; })());
t('L15 verify detects missing duplicated unnumbered parts', (() => {
  const lines = mkLines(300); const s = new LogExportSession('MOVE-VER', lines, { partChars: 3000 });
  const wx = fakeWx(); drain(s, wx);
  const missing = verifyParts(wx.copied.filter((_, i) => i !== 1), s.fullText);
  const dup = verifyParts([...wx.copied, wx.copied[0]], s.fullText);
  const unnum = verifyParts(wx.copied.map(p => p.replace(/PART \d+\/\d+/, 'PART')), s.fullText);
  return !missing.ok && !dup.ok && !unnum.ok; })());
t('L16 runtime UI panel wiring guards', rt.includes('LogExportSession')
  && rt.includes('COPY NEXT') && rt.includes('SMALLER') && rt.includes('RESTART')
  && rt.includes('exportPanel') && rt.includes('wx.setClipboardData({')
  && !rt.includes("title: 'Copy failed'"));
t('L17 split ranges cover all lines no overlap', (() => {
  const lines = mkLines(257); const ranges = splitRanges(lines, 2500);
  let expect = 0;
  for (const r of ranges) { if (r.start !== expect) return false; expect = r.end; }
  return expect === 257 && ranges.length > 1; })());

// --- R6b device defect: 7537 lines / 2999841 chars / 516 parts / storage entry limit ---
const bigRaw = () => {
  const lines = ['[MOVE-BIG] [1] [E4-ENV] t=0ms platform=WECHAT_GAME model=S23U SDKVersion=3.18.3',
    '[MOVE-BIG] [2] [MATERIAL-APPLY] t=10ms attempt=1 ok=7 fail=0 pending=0'];
  const octs = ['N','NE','E','SE','S','SW','W','NW'];
  let seq = 3;
  for (let i = 0; i < 7500; i++) lines.push(`[MOVE-BIG] [${seq++}] [MOVE-INPUT] t=${i*80}ms source=joystick:1 appliedInput=(0.00,1.00) nextInput=(0.00,1.00) octant=${octs[i%8]} worldDirection=(0.00,-1.00) targetVel=(0.00,-3.20) actualVel=(0.00,0.00,-3.20) updateCycle=${i} sheepBefore=(0.00,0.66,3.00) sheepAfter=(0.00,0.66,2.90) contacts=none visualYaw=180 wallContacts=${Math.floor(i/1000)} ${'x'.repeat(180)}`);
  lines.push(`[MOVE-BIG] [${seq++}] [JOY-BEGIN] t=1000ms id=1 octant=N sheep=(0.00,0.66,3.00)`);
  lines.push(`[MOVE-BIG] [${seq++}] [JOY-END] t=2000ms id=1 octant=N`);
  lines.push(`[MOVE-BIG] [${seq++}] [STOP-CHECK] t=3000ms afterReleaseMs=1000 driftM=0.013 vel=(0,0,0)`);
  lines.push(`[MOVE-BIG] [${seq++}] [CONTACT-ENTER] t=4000ms PhysicsRoot vs WallNorth count=1 wallHits=4`);
  lines.push(`[MOVE-BIG] [${seq++}] [LIFECYCLE] t=5000ms EVENT_HIDE joyActive=1`);
  lines.push(`[MOVE-BIG] [${seq++}] [LIFECYCLE] t=6000ms EVENT_SHOW hideSeen=true`);
  lines.push(`[MOVE-BIG] [${seq++}] [RESET-SUCCESS] t=7000ms tx=1 why=touch-button`);
  lines.push(`[MOVE-BIG] [${seq++}] [SUMMARY] t=600000ms octantsVisited=N,NE,E,SE,S,SW,W,NW begin=1 end=1 maxHorizontalSpeed=3.20 wallHits=4 hideSeen=true showSeen=true`);
  return lines;
};
t('L18 3M-char raw log exports in <=20 parts', (() => {
  const raw = bigRaw(); const rawChars = raw.join('\n').length;
  const s = new LogExportSession('MOVE-BIG', raw, {});
  return rawChars > 2500000 && s.totalParts <= 20 && s.totalChars < 160000
    && s.summary().rawLines === raw.length && s.summary().rawChars === rawChars; })());
t('L19 compact export keeps critical events and aggregates', (() => {
  const s = new LogExportSession('MOVE-BIG', bigRaw(), {});
  const txt = s.fullText;
  return txt.includes('[E4-ENV]') && txt.includes('[MATERIAL-APPLY] ok=7') === false || txt.includes('MATERIAL-APPLY')
    ? ['E4-ENV','MATERIAL-APPLY','JOY-BEGIN','JOY-END','STOP-CHECK','CONTACT-ENTER','EVENT_HIDE','EVENT_SHOW','RESET-SUCCESS','SUMMARY','rawLines=','rawChars=','rawSha256=','exportedLines=','moveInputCount=7500','maxDriftM=0.013','octants=N,NE,E,SE,S,SW,W,NW'].every(k => txt.includes(k))
    : false; })());
t('L20 storage shards each entry under limit and restore exact', (() => {
  const s = new LogExportSession('MOVE-BIG', bigRaw(), {});
  const store = new Map(); const wx = { store, copied: [],
    setStorageSync: (k, v) => { if (v.length > 20000) throw { errMsg: 'setStorageSync:fail entry size limit reached' }; store.set(k, v); },
    getStorageSync: k => store.get(k),
    setClipboardData: ({ data, success }) => { wx.copied.push(data); success({}); } };
  const okSave = s.saveToStorage(wx);
  const restored = LogExportSession.restore(wx, s.storageKey);
  return okSave && [...store.values()].every(v => v.length <= STORAGE_SHARD_CHARS + 2000)
    && restored && restored.fullText === s.fullText; })());
t('L21 compact parts splice integrity equals exported text', (() => {
  const s = new LogExportSession('MOVE-BIG', bigRaw(), {});
  const wx = fakeWx(); const r = drain(s, wx);
  const v = verifyParts(wx.copied, s.fullText);
  return r.ok && v.ok && wx.copied.length === s.totalParts && s.totalParts <= 20; })());
t('L22 buildExportLines declares filtering not full raw', (() => {
  const raw = bigRaw(); const out = buildExportLines('MOVE-BIG', raw);
  const txt = out.lines.join('\n');
  return out.rawLines === raw.length && txt.includes('NOT-full-raw') && txt.includes('MOVE-INPUT aggregated')
    && out.lines.length < 300; })());
console.log(`RESULT pass=${pass} fail=${fail}`);
process.exit(fail ? 1 : 0);
