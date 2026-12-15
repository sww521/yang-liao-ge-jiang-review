// YLJ006 DIAG07 stop-path witness (stage 2, plan
// YLJ006-DIAG07-STOP-PATH-PLAN-01 section 5).
// Independent witness scene only: does NOT modify or reuse
// GreyboxMain, does NOT talk to Probe05, does NOT call any editor
// stop interface, does NOT touch DIAG06/LCPC storage keys.
// Three witnesses (controller / witness-a / witness-b) share one
// ctx object reference but keep fully independent heartbeat and
// lifecycle records (independent keys, independent try/catch).
// No shared sequence allocator: hbSeq/lcSeq are per-witness (plan 5.3.1).
import { _decorator, Component, sys } from 'cc';
const { ccclass } = _decorator;

export const DIAG07_PREFIX = 'YLJ006_DIAG07_';
export const DIAG07_WITNESSES = ['controller', 'witness-a', 'witness-b'];
export const DIAG07_INDEX_CAPACITY = 20;

export interface Diag07Context {
  runId: string;       // '' before arming
  armed: boolean;      // only controller sets true, last arming step;
                       // lifecycle callbacks must never clear it
}

export interface Diag07Storage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function diag07Storage(): Diag07Storage {
  return sys.localStorage as unknown as Diag07Storage;
}

export function diag07IndexKey(slot: number): string {
  return `${DIAG07_PREFIX}INDEX_${slot}`;
}
export function diag07RunKey(runId: string, suffix: string): string {
  return `${DIAG07_PREFIX}${runId}_${suffix}`;
}
export function diag07ReadbackKey(targetRunId: string): string {
  return `${DIAG07_PREFIX}READBACK_${targetRunId}`;
}

// The 20 predetermined keys checked before arming (plan 5.6):
// START, ARM, HB_FIRST x3, HB x3, LC ATTEMPT/RESULT x12.
export function diag07PredeterminedKeys(runId: string): string[] {
  const keys = [diag07RunKey(runId, 'START'), diag07RunKey(runId, 'ARM')];
  for (const w of DIAG07_WITNESSES) {
    keys.push(diag07RunKey(runId, `HB_FIRST_${w}`));
    keys.push(diag07RunKey(runId, `HB_${w}`));
  }
  for (const w of DIAG07_WITNESSES) {
    for (const ev of ['DISABLE', 'DESTROY']) {
      keys.push(diag07RunKey(runId, `LC_${w}_${ev}_ATTEMPT`));
      keys.push(diag07RunKey(runId, `LC_${w}_${ev}_RESULT`));
    }
  }
  return keys;
}

// ---------- FNV-1a 32-bit over UTF-8 bytes (plan 5.4.4) ----------
export function diag07Fnv1aHex(text: string): string {
  let hash = 2166136261;
  const bytes: number[] = [];
  for (let i = 0; i < text.length; i++) {
    let cp = text.codePointAt(i) as number;
    if (cp > 0xffff) i++;
    if (cp < 0x80) bytes.push(cp);
    else if (cp < 0x800) bytes.push(0xc0 | (cp >> 6), 0x80 | (cp & 0x3f));
    else if (cp < 0x10000) bytes.push(0xe0 | (cp >> 12),
      0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
    else bytes.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3f),
      0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
  }
  for (const b of bytes) {
    hash ^= b;
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

export interface Diag07IndexEntry {
  runId: string;
  appendedAtEpochMs: number;
}

export function diag07IndexChecksum(gen: number,
    entries: Diag07IndexEntry[]): string {
  let s = `DIAG07IDX1|gen=${gen}|n=${entries.length}`;
  for (const e of entries) {
    s += `|${e.runId.length}:${e.runId}@${e.appendedAtEpochMs}`;
  }
  return diag07Fnv1aHex(s);
}

export function diag07SerializeIndex(gen: number,
    entries: Diag07IndexEntry[]): string {
  return JSON.stringify({ schema: 'diag07-index-v1', gen, entries,
    checksum: diag07IndexChecksum(gen, entries) });
}

export interface Diag07Slot {
  slot: number;
  state: 'empty' | 'valid' | 'corrupt' | 'read_error';
  raw: string | null;
  gen: number;
  entries: Diag07IndexEntry[];
  error: string;
}

export function diag07ParseSlot(slot: number, raw: string | null,
    readError: string): Diag07Slot {
  const base: Diag07Slot = { slot, state: 'empty', raw, gen: 0,
    entries: [], error: readError };
  if (readError) { base.state = 'read_error'; return base; }
  if (raw === null || raw === undefined) return base;
  try {
    const v = JSON.parse(raw);
    if (!v || v.schema !== 'diag07-index-v1'
        || !Number.isInteger(v.gen) || v.gen < 0
        || !Array.isArray(v.entries)
        || typeof v.checksum !== 'string') {
      base.state = 'corrupt'; base.error = 'field-invalid'; return base;
    }
    for (const e of v.entries) {
      if (!e || typeof e.runId !== 'string' || e.runId === ''
          || typeof e.appendedAtEpochMs !== 'number'
          || !Number.isFinite(e.appendedAtEpochMs)) {
        base.state = 'corrupt'; base.error = 'entry-invalid'; return base;
      }
    }
    if (v.gen !== v.entries.length) {
      base.state = 'corrupt'; base.error = 'gen-length-mismatch';
      return base;
    }
    if (v.checksum !== diag07IndexChecksum(v.gen, v.entries)) {
      base.state = 'corrupt'; base.error = 'checksum-mismatch';
      return base;
    }
    base.state = 'valid'; base.gen = v.gen;
    base.entries = v.entries; base.error = '';
    return base;
  } catch (e) {
    base.state = 'corrupt'; base.error = String(e); return base;
  }
}

export function diag07ReadSlot(storage: Diag07Storage,
    slot: number): Diag07Slot {
  let raw: string | null = null; let readError = '';
  try { raw = storage.getItem(diag07IndexKey(slot)); }
  catch (e) { readError = String(e); }
  return diag07ParseSlot(slot, raw, readError);
}

function entriesEqual(a: Diag07IndexEntry[],
    b: Diag07IndexEntry[]): boolean {
  return a.length === b.length && a.every((e, i) =>
    e.runId === b[i].runId
    && e.appendedAtEpochMs === b[i].appendedAtEpochMs);
}
function isPrefix(short: Diag07IndexEntry[],
    long: Diag07IndexEntry[]): boolean {
  return short.length <= long.length && short.every((e, i) =>
    e.runId === long[i].runId
    && e.appendedAtEpochMs === long[i].appendedAtEpochMs);
}

export interface Diag07IndexJudge {
  status: 'empty' | 'ok' | 'conflict' | 'corrupt' | 'read_error';
  gen: number;
  entries: Diag07IndexEntry[];
  currentSlot: number;  // -1 when none
  targetSlot: number;   // append target, -1 when append forbidden
  reason: string;
}

// Double-slot judgement (plan 5.4.4 incl. generation continuity
// and same-generation deterministic slot choice).
export function diag07JudgeIndex(s0: Diag07Slot,
    s1: Diag07Slot): Diag07IndexJudge {
  const no = (status: Diag07IndexJudge['status'], reason: string):
    Diag07IndexJudge => ({ status, gen: 0, entries: [],
      currentSlot: -1, targetSlot: -1, reason });
  if (s0.state === 'read_error' || s1.state === 'read_error') {
    return no('read_error',
      `slot0=${s0.state}:${s0.error} slot1=${s1.state}:${s1.error}`);
  }
  if (s0.state === 'corrupt' || s1.state === 'corrupt') {
    return no('corrupt',
      `slot0=${s0.state}:${s0.error} slot1=${s1.state}:${s1.error}`);
  }
  if (s0.state === 'empty' && s1.state === 'empty') {
    return { status: 'empty', gen: 0, entries: [],
      currentSlot: -1, targetSlot: 0, reason: 'both-empty' };
  }
  if (s0.state === 'valid' && s1.state === 'empty') {
    return { status: 'ok', gen: s0.gen, entries: s0.entries,
      currentSlot: 0, targetSlot: 1, reason: 'slot0-valid' };
  }
  if (s0.state === 'empty' && s1.state === 'valid') {
    return { status: 'ok', gen: s1.gen, entries: s1.entries,
      currentSlot: 1, targetSlot: 0, reason: 'slot1-valid' };
  }
  // both valid
  if (s0.gen === s1.gen) {
    if (entriesEqual(s0.entries, s1.entries)) {
      // Deterministic: current slot fixed 0, append target fixed 1.
      return { status: 'ok', gen: s0.gen, entries: s0.entries,
        currentSlot: 0, targetSlot: 1, reason: 'same-gen-same-entries' };
    }
    return no('conflict', 'same-gen-entries-differ');
  }
  const high = s0.gen > s1.gen ? s0 : s1;
  const low = s0.gen > s1.gen ? s1 : s0;
  if (high.gen === low.gen + 1 && isPrefix(low.entries, high.entries)) {
    return { status: 'ok', gen: high.gen, entries: high.entries,
      currentSlot: high.slot, targetSlot: low.slot,
      reason: 'gen-continuous-prefix' };
  }
  return no('conflict',
    `gen-not-continuous-or-prefix gen0=${s0.gen} gen1=${s1.gen}`);
}

export function diag07ReadIndex(storage: Diag07Storage):
    { judge: Diag07IndexJudge; slots: Diag07Slot[] } {
  const slots = [diag07ReadSlot(storage, 0), diag07ReadSlot(storage, 1)];
  return { judge: diag07JudgeIndex(slots[0], slots[1]), slots };
}

// ---------- write-once with immediate readback ----------
export interface Diag07WriteResult {
  ok: boolean;
  stage: 'write' | 'readback' | 'compare' | 'done';
  error: string;
}
export function diag07WriteAndVerify(storage: Diag07Storage,
    key: string, raw: string): Diag07WriteResult {
  try { storage.setItem(key, raw); }
  catch (e) { return { ok: false, stage: 'write', error: String(e) }; }
  let back: string | null = null;
  try { back = storage.getItem(key); }
  catch (e) {
    return { ok: false, stage: 'readback', error: String(e) };
  }
  if (back !== raw) {
    return { ok: false, stage: 'compare', error: `readback=${back}` };
  }
  return { ok: true, stage: 'done', error: '' };
}

// ATTEMPT/RESULT state derivation. Read failure is never
// no_attempt_evidence (plan section 6 wording).
export function diag07DeriveState(attempt: any, result: any): string {
  if (attempt.status === 'read_error' || attempt.status === 'corrupt'
      || result.status === 'read_error' || result.status === 'corrupt') {
    return 'undetermined_read_incomplete';
  }
  if (attempt.status === 'missing' && result.status === 'missing') {
    return 'no_attempt_evidence';
  }
  if (attempt.status === 'present' && result.status === 'missing') {
    return 'attempted_unknown';
  }
  if (result.status === 'present'
      && typeof result.value?.writeState === 'string') {
    return result.value.writeState;
  }
  return 'undetermined_read_incomplete';
}

export function diag07ReadRecord(storage: Diag07Storage, key: string):
    { status: string; raw: string | null; value?: any; error?: string } {
  let raw: string | null = null;
  try { raw = storage.getItem(key); }
  catch (e) { return { status: 'read_error', raw: null, error: String(e) }; }
  if (raw === null || raw === undefined) return { status: 'missing', raw };
  if (raw === '') return { status: 'corrupt', raw, error: 'empty-string' };
  try { return { status: 'present', raw, value: JSON.parse(raw) }; }
  catch (e) { return { status: 'corrupt', raw, error: String(e) }; }
}

// ---------- witness base: heartbeat + lifecycle ----------
@ccclass('StopPathProbeTarget')
export class StopPathProbeTarget extends Component {
  protected ctx: Diag07Context | null = null;
  protected witnessId = 'witness-a';
  private hbSeq = -1;          // HB_FIRST = 0, then 1,2,3...
  private lcSeq = 0;           // first disable/destroy entry = 1
  private hbAcc = 0;
  private hbFirstDone = false;
  private prevFinal: any = null;
  private lcDone = new Set<string>();
  // Test seam: storage factory, overridable in mock tests.
  storageFactory: () => Diag07Storage = diag07Storage;

  initContext(ctx: Diag07Context, witnessId: string): boolean {
    const ok = !!ctx && typeof ctx.runId === 'string'
      && typeof ctx.armed === 'boolean'
      && DIAG07_WITNESSES.includes(witnessId);
    if (ok) { this.ctx = ctx; this.witnessId = witnessId; }
    return ok;
  }

  protected contextReady(): boolean {
    return !!this.ctx && DIAG07_WITNESSES.includes(this.witnessId);
  }

  // Entry marker: FIRST action of every callback, before storage.
  protected enterMarker(reason: string): number {
    const c = this.ctx;
    const lc = (reason === 'disable' || reason === 'destroy')
      ? ++this.lcSeq : this.lcSeq;
    console.log(`[DIAG07] CALLBACK_ENTER runId=${c && c.runId ? c.runId : 'none'} witnessId=${this.witnessId} reason=${reason} lcSeq=${lc} armed=${c ? c.armed : false} contextReady=${this.contextReady()} epochMs=${Date.now()} iso=${new Date().toISOString()}`);
    return lc;
  }

  onLoad() { this.enterMarker('load'); }
  onEnable() { this.enterMarker('enable'); }

  onDisable() {
    const lc = this.enterMarker('disable');
    try { this.lifecycleSegment('DISABLE', lc); }
    catch (e) {
      console.log(`[DIAG07] DIAG-ERROR witnessId=${this.witnessId} where=onDisable error=${String(e)}`);
    }
  }

  onDestroy() {
    const lc = this.enterMarker('destroy');
    try { this.lifecycleSegment('DESTROY', lc); }
    catch (e) {
      console.log(`[DIAG07] DIAG-ERROR witnessId=${this.witnessId} where=onDestroy error=${String(e)}`);
    }
  }

  // ATTEMPT -> immediate readback -> RESULT, independent keys.
  // Never clears ctx.armed, never touches other witnesses.
  private lifecycleSegment(name: 'DISABLE' | 'DESTROY', lc: number) {
    const ctx = this.ctx;
    if (!ctx || !ctx.armed || !ctx.runId) return;
    if (this.lcDone.has(name)) {
      console.log(`[DIAG07] LC-SKIP-DUPLICATE witnessId=${this.witnessId} event=${name} runId=${ctx.runId}`);
      return;
    }
    this.lcDone.add(name);
    const storage = this.storageFactory();
    const enteredAtEpochMs = Date.now();
    const enteredAt = new Date(enteredAtEpochMs).toISOString();
    const attemptRaw = JSON.stringify({ schema: 'diag07-v1',
      runId: ctx.runId, witnessId: this.witnessId,
      event: `${name}_ATTEMPT`, reason: name.toLowerCase(),
      lcSeq: lc, armed: ctx.armed, contextReady: this.contextReady(),
      enteredAt, enteredAtEpochMs });
    const attemptKey = diag07RunKey(ctx.runId,
      `LC_${this.witnessId}_${name}_ATTEMPT`);
    let state = ''; let error = '';
    try {
      storage.setItem(attemptKey, attemptRaw);
      let back: string | null = null; let readError = '';
      try { back = storage.getItem(attemptKey); }
      catch (e) { readError = String(e); }
      if (readError) {
        state = 'write_ok_readback_unavailable';
        error = `read_error:${readError}`;
      } else if (back === attemptRaw) {
        state = 'write_ok_readback_ok';
      } else {
        state = 'write_ok_readback_mismatch';
        error = `readback=${back}`;
      }
    } catch (e) {
      state = 'write_error_persisted'; error = String(e);
    }
    console.log(`[DIAG07] LC-SEGMENT witnessId=${this.witnessId} event=${name} runId=${ctx.runId} lcSeq=${lc} enteredAt=${enteredAt} writeState=${state} error=${error}`);
    const resultRaw = JSON.stringify({ schema: 'diag07-v1',
      runId: ctx.runId, witnessId: this.witnessId,
      event: `${name}_RESULT`, reason: name.toLowerCase(),
      lcSeq: lc, enteredAt, enteredAtEpochMs,
      writeState: state, error,
      epochMs: Date.now(), iso: new Date().toISOString() });
    const resultKey = diag07RunKey(ctx.runId,
      `LC_${this.witnessId}_${name}_RESULT`);
    const wr = diag07WriteAndVerify(storage, resultKey, resultRaw);
    console.log(`[DIAG07] LC-RESULT-WRITE witnessId=${this.witnessId} event=${name} runId=${ctx.runId} ok=${wr.ok} stage=${wr.stage} error=${wr.error}`);
  }

  // Heartbeat: own update accumulation, ~500ms, no timers.
  update(dt: number) {
    const ctx = this.ctx;
    if (!ctx || !ctx.armed || !ctx.runId) return;
    try {
      if (!this.hbFirstDone) {
        this.hbFirstDone = true;
        this.writeHeartbeat(true);
      }
      this.hbAcc += dt;
      while (this.hbAcc >= 0.5) {
        this.hbAcc -= 0.5;
        this.writeHeartbeat(false);
      }
    } catch (e) {
      console.log(`[DIAG07] DIAG-ERROR witnessId=${this.witnessId} where=update error=${String(e)}`);
    }
  }

  // 4 storage calls: base set+get, final set+get (plan 5.5).
  // Every step isolated; failure only affects this witness.
  private writeHeartbeat(isFirst: boolean) {
    const ctx = this.ctx as Diag07Context;
    const hbSeq = ++this.hbSeq;
    const storage = this.storageFactory();
    const key = diag07RunKey(ctx.runId,
      isFirst ? `HB_FIRST_${this.witnessId}` : `HB_${this.witnessId}`);
    const epochMs = Date.now();
    const base: any = { schema: 'diag07-v1', runId: ctx.runId,
      witnessId: this.witnessId, hbSeq, epochMs,
      iso: new Date(epochMs).toISOString(), prevFinal: this.prevFinal };
    const baseRaw = JSON.stringify(base);
    let writeResult = 'ok'; let readbackResult = 'ok';
    try { storage.setItem(key, baseRaw); }
    catch (e) { writeResult = `write_error:${String(e)}`; }
    try {
      const back = storage.getItem(key);
      if (back !== baseRaw) readbackResult = `mismatch:${back}`;
    } catch (e) { readbackResult = `read_error:${String(e)}`; }
    const finalRaw = JSON.stringify({ ...base, writeResult,
      readbackResult });
    let finalWrite = 'ok'; let finalReadback = 'ok';
    try { storage.setItem(key, finalRaw); }
    catch (e) { finalWrite = `write_error:${String(e)}`; }
    try {
      const back = storage.getItem(key);
      if (back !== finalRaw) finalReadback = `mismatch:${back}`;
    } catch (e) { finalReadback = `read_error:${String(e)}`; }
    this.prevFinal = { hbSeq, finalWrite, finalReadback };
    console.log(`[DIAG07-HB] witnessId=${this.witnessId} runId=${ctx.runId} hbSeq=${hbSeq} first=${isFirst} epochMs=${epochMs} write=${writeResult} readback=${readbackResult} finalWrite=${finalWrite} finalReadback=${finalReadback}`);
  }
}
