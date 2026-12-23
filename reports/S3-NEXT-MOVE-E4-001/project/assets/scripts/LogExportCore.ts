// R6 LOG export core: pure logic, no 'cc' import, Node-testable (E2).
// Fixes R5 failure mode: whole log copied in ONE wx.setClipboardData
// call, failure swallowed into a generic 'Copy failed' modal with no
// errMsg/length, log stranded in storage. Root cause of the R5 device
// failure was never proven (length is a suspect, not a fact), so this
// core: saves storage FIRST, copies conservative parts one tap at a
// time, keeps the failed part current (never auto-advances), surfaces
// the platform errMsg, and can shrink the failed part and retry.
export const DEFAULT_PART_CHARS = 8000;
export const STORAGE_SHARD_CHARS = 8000;
export const STORAGE_KEY = 'YLJ-S3-NEXT-MOVE-E4-LOG';
export const STORAGE_META_KEY = 'YLJ-S3-NEXT-MOVE-E4-LOG-META';
// Capacity guard: only non-critical filler may be dropped, oldest
// first; input/collision/reset/lifecycle evidence is never dropped.
export const CRITICAL_TAGS = ['JOY-BEGIN', 'JOY-END', 'JOY-CANCEL', 'INPUT-CLEAR',
  'CONTACT-ENTER', 'CONTACT-EXIT', 'RESET-BEGIN', 'RESET-SUCCESS', 'RESET-FAILED',
  'LIFECYCLE', 'SUMMARY', 'ENV', 'E4-ENV', 'ONLOAD-FAIL', 'UPDATE-FAIL',
  'MATERIAL-APPLY', 'STOP-CHECK', 'EXPORT'];
export const MAX_LOG_CHARS = 3000000;

export interface PartRange { start: number; end: number } // [start,end) line idx

export function splitRanges(lines: string[], partChars: number): PartRange[] {
  const ranges: PartRange[] = [];
  let start = 0, chars = 0;
  for (let i = 0; i < lines.length; i++) {
    const len = lines[i].length + 1;
    if (i > start && chars + len > partChars) {
      ranges.push({ start, end: i }); start = i; chars = 0;
    }
    chars += len;
  }
  if (start < lines.length) ranges.push({ start, end: lines.length });
  return ranges;
}

export function applyCapacityGuard(lines: string[], maxChars: number)
  : { lines: string[]; dropped: number } {
  let total = lines.reduce((a, l) => a + l.length + 1, 0);
  if (total <= maxChars) return { lines: lines.slice(), dropped: 0 };
  const isCritical = (l: string) => CRITICAL_TAGS.some(tag => l.includes(`[${tag}]`));
  const kept: string[] = []; let dropped = 0;
  for (const l of lines) {
    if (total > maxChars && !isCritical(l)) { total -= l.length + 1; dropped++; continue; }
    kept.push(l);
  }
  return { lines: kept, dropped };
}

// --- pure SHA-256 (UTF-8), verified against Node crypto in E2 L13 ---
const K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
export function sha256Hex(text: string): string {
  const bytes: number[] = [];
  for (let i = 0; i < text.length; i++) {
    let c = text.charCodeAt(i);
    if (c < 0x80) bytes.push(c);
    else if (c < 0x800) bytes.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
    else if (c >= 0xd800 && c < 0xdc00 && i + 1 < text.length) {
      const c2 = text.charCodeAt(++i);
      c = 0x10000 + ((c & 0x3ff) << 10) + (c2 & 0x3ff);
      bytes.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 0x3f), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
    } else bytes.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
  }
  const bitLen = bytes.length * 8;
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) bytes.push(0);
  for (let i = 7; i >= 0; i--) bytes.push(Math.floor(bitLen / Math.pow(2, i * 8)) % 256);
  let h = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));
  const w = new Array(64).fill(0);
  for (let b = 0; b < bytes.length; b += 64) {
    for (let i = 0; i < 16; i++)
      w[i] = (bytes[b + i * 4] << 24) | (bytes[b + i * 4 + 1] << 16) | (bytes[b + i * 4 + 2] << 8) | bytes[b + i * 4 + 3];
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }
    let [a, bb, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (hh + S1 + ch + K[i] + w[i]) | 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & bb) ^ (a & c) ^ (bb & c);
      const t2 = (S0 + maj) | 0;
      hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = bb; bb = a; a = (t1 + t2) | 0;
    }
    h = h.map((v, i) => (v + [a, bb, c, d, e, f, g, hh][i]) | 0);
  }
  return h.map(v => (v >>> 0).toString(16).padStart(8, '0')).join('');
}


// R6b device defect (2026-12-23 screenshot): lines=7537 chars=2999841
// parts=0/516, storage FAILED entry size limit. Per-step MOVE-INPUT
// lines dominate. Export is therefore key-events + aggregates, NOT
// full raw line-by-line; raw identity is declared via rawLines/
// rawChars/rawSha256 so filtering is auditable, never disguised.
const KEEP_ALWAYS = new Set(['ENV','E4-ENV','OWNERSHIP','BUILD','MODEL','ANIM',
  'RENDER-PROBE','STANDBY','UI-BUILD','JOY-BEGIN','JOY-END','JOY-CANCEL',
  'INPUT-CLEAR','GROUP-MASK','SUMMARY','LIFECYCLE','EXPORT','E4-BUTTON',
  'PHYSICS-PROBE','GM','D1-INTERFACE','MATERIAL-OK','MATERIAL-APPLY',
  'MATERIAL-INVALID','MATERIAL-FAIL','MATERIAL-SET-FAIL','MATERIAL-GIVEUP',
  'MESH-FAIL','ONLOAD-FAIL','UPDATE-FAIL','RESET-BEGIN','RESET-SUCCESS',
  'RESET-FAILED','RESET-BLOCKED','RESET-BUSY','RESET']);
const KEEP_CAPPED: Record<string, number> = {
  'JOY-REJECT': 20, 'CONTACT-ENTER': 40, 'CONTACT-EXIT': 20, 'STOP-CHECK': 100 };
function tagOf(line: string): string {
  const m = line.match(/\] \[\d+\] \[([A-Z0-9-]+)\]/); return m ? m[1] : 'UNKNOWN';
}
function numOf(line: string, key: string): number {
  const m = line.match(new RegExp(key + '=([0-9.]+)')); return m ? parseFloat(m[1]) : NaN;
}
export function buildExportLines(runId: string, rawLines: string[])
  : { lines: string[]; rawLines: number; rawChars: number; rawSha256: string } {
  if (rawLines.length === 0) return { lines: [], rawLines: 0, rawChars: 0, rawSha256: sha256Hex('') };
  const rawText = rawLines.join('\n');
  const rawChars = rawText.length;
  const rawSha256 = sha256Hex(rawText);
  const counts = new Map<string, number>();
  const kept: string[] = []; const cappedSeen = new Map<string, number>();
  let moveCount = 0, maxActualSpeed = 0, firstMove = '', lastMove = '';
  const octants: string[] = []; const octantFirst = new Map<string, string>();
  let stopCount = 0, maxDrift = 0, contactEnter = 0, maxWallHits = 0;
  let firstT = '', lastT = '';
  for (const line of rawLines) {
    const tag = tagOf(line); counts.set(tag, (counts.get(tag) ?? 0) + 1);
    const tm = line.match(/ t=([0-9]+)ms/);
    if (tm) { if (!firstT) firstT = tm[1]; lastT = tm[1]; }
    const wh = numOf(line, 'wallHits'); if (Number.isFinite(wh)) maxWallHits = Math.max(maxWallHits, wh);
    const wc = numOf(line, 'wallContacts'); if (Number.isFinite(wc)) maxWallHits = Math.max(maxWallHits, wc);
    if (tag === 'MOVE-INPUT') {
      moveCount++; if (!firstMove) firstMove = line; lastMove = line;
      const om = line.match(/octant=([A-Z]+)/);
      if (om && om[1] !== 'NONE') {
        if (!octants.includes(om[1])) octants.push(om[1]);
        if (!octantFirst.has(om[1])) octantFirst.set(om[1], line);
      }
      const vm = line.match(/actualVel=\((-?[0-9.]+),(-?[0-9.]+),(-?[0-9.]+)\)/);
      if (vm) maxActualSpeed = Math.max(maxActualSpeed,
        Math.hypot(parseFloat(vm[1]), parseFloat(vm[3])));
      continue; // aggregated below, not exported per-step
    }
    if (tag === 'STOP-CHECK') { stopCount++;
      const d = numOf(line, 'driftM'); if (Number.isFinite(d)) maxDrift = Math.max(maxDrift, d); }
    if (tag === 'CONTACT-ENTER') contactEnter++;
    if (KEEP_ALWAYS.has(tag)) { kept.push(line); continue; }
    const cap = KEEP_CAPPED[tag];
    if (cap !== undefined) {
      const n = (cappedSeen.get(tag) ?? 0) + 1; cappedSeen.set(tag, n);
      if (n <= cap) kept.push(line);
      continue;
    }
    // unknown/other tags: keep first 5 samples only, counted in summary
    const n = (cappedSeen.get(tag) ?? 0) + 1; cappedSeen.set(tag, n);
    if (n <= 5) kept.push(line);
  }
  const tagCounts = [...counts.entries()].sort().map(([k, v]) => `${k}:${v}`).join(' ');
  const header = [
    `[${runId}] [EXPORT-SUMMARY] key-events+aggregates NOT-full-raw filter=MOVE-INPUT aggregated (first-per-octant+first+last kept), capped tags JOY-REJECT<=20 CONTACT-ENTER<=40 CONTACT-EXIT<=20 STOP-CHECK<=100, other<=5`,
    `[${runId}] [EXPORT-SUMMARY] rawLines=${rawLines.length} rawChars=${rawChars} rawSha256=${rawSha256} firstTms=${firstT || 'n/a'} lastTms=${lastT || 'n/a'} durationMs=${firstT && lastT ? Number(lastT) - Number(firstT) : 'n/a'}`,
    `[${runId}] [EXPORT-AGGREGATE] moveInputCount=${moveCount} octants=${octants.join(',') || 'none'} maxActualSpeed=${maxActualSpeed.toFixed(2)} stopCheckCount=${stopCount} maxDriftM=${maxDrift.toFixed(3)} contactEnterCount=${contactEnter} maxWallHits=${maxWallHits}`,
    `[${runId}] [EXPORT-AGGREGATE] tagCounts ${tagCounts}`,
  ];
  const samples: string[] = [];
  for (const o of octants) samples.push(octantFirst.get(o)!);
  if (firstMove && !samples.includes(firstMove)) samples.push(firstMove);
  if (lastMove && lastMove !== firstMove && !samples.includes(lastMove)) samples.push(lastMove);
  const body = [...header, ...kept, ...samples.map(l => l + ' [EXPORT-SAMPLE]')];
  body.push(`[${runId}] [EXPORT-SUMMARY] exportedLines=${body.length + 1} exportedChars=${body.join('\n').length} rawLines=${rawLines.length} rawChars=${rawChars}`);
  return { lines: body, rawLines: rawLines.length, rawChars, rawSha256 };
}

// Receiver-side integrity check: parse part headers, rebuild the log
// from seq ranges, detect missing/duplicated/unnumbered parts.
export function verifyParts(parts: string[], originalText: string)
  : { ok: boolean; missing: number[]; duplicated: number[]; unnumbered: number } {
  const origLines = originalText.length ? originalText.split('\n') : [];
  const seen = new Map<number, number>(); let unnumbered = 0;
  const rebuilt: string[] = new Array(origLines.length).fill(null as any);
  for (const p of parts) {
    const m = p.match(/PART (\d+)\/(\d+) \| LOG (\d+)-(\d+)/);
    if (!m) { unnumbered++; continue; }
    const start = parseInt(m[3], 10) - 1, end = parseInt(m[4], 10);
    const body = p.split('\n').slice(1);
    for (let i = start; i < end; i++) {
      seen.set(i, (seen.get(i) ?? 0) + 1);
      rebuilt[i] = body[i - start] ?? null as any;
    }
  }
  const missing: number[] = [], duplicated: number[] = [];
  for (let i = 0; i < origLines.length; i++) {
    if (!seen.has(i)) missing.push(i + 1);
    else if ((seen.get(i) ?? 0) > 1) duplicated.push(i + 1);
  }
  const ok = unnumbered === 0 && missing.length === 0 && duplicated.length === 0
    && rebuilt.join('\n') === originalText;
  return { ok, missing, duplicated, unnumbered };
}

export interface WxLike {
  setStorageSync(k: string, v: string): void;
  getStorageSync(k: string): string;
  setClipboardData(o: { data: string; success: (r: any) => void; fail: (e: any) => void }): void;
}

export class LogExportSession {
  readonly runId: string;
  readonly lines: string[];
  readonly fullText: string;
  readonly storageKey = STORAGE_KEY;
  readonly droppedByGuard: number;
  readonly rawLines: number; readonly rawChars: number; readonly rawSha256: string;
  private ranges: PartRange[];
  private partChars: number;
  copiedParts = 0;
  storageOk = false;
  storageError = '';
  lastError = '';
  private lastFailPartChars = 0;
  private copying = false;
  private startIso: string;
  private endIso: string;

  constructor(runId: string, rawLines: string[],
      opts: { partChars?: number; nowIso?: string; maxChars?: number; alreadyExported?: boolean } = {}) {
    this.runId = runId;
    if (opts.alreadyExported) {
      this.lines = rawLines.slice(); this.droppedByGuard = 0;
      this.rawLines = rawLines.length; this.rawChars = rawLines.join('\n').length;
      this.rawSha256 = sha256Hex(rawLines.join('\n'));
    } else {
      const built = buildExportLines(runId, rawLines);
      const guard = applyCapacityGuard(built.lines, opts.maxChars ?? MAX_LOG_CHARS);
      this.lines = guard.lines; this.droppedByGuard = guard.dropped;
      this.rawLines = built.rawLines; this.rawChars = built.rawChars;
      this.rawSha256 = built.rawSha256;
    }
    this.fullText = this.lines.join('\n');
    this.partChars = opts.partChars ?? DEFAULT_PART_CHARS;
    this.ranges = splitRanges(this.lines, this.partChars);
    this.startIso = opts.nowIso ?? new Date().toISOString();
    this.endIso = this.startIso;
  }
  get totalLines() { return this.lines.length; }
  get totalChars() { return this.fullText.length; }
  get totalParts() { return this.ranges.length; }
  get done() { return this.copiedParts >= this.ranges.length; }
  get busy() { return this.copying; }

  summary() {
    return { runId: this.runId, totalLines: this.totalLines,
      totalChars: this.totalChars, totalParts: this.totalParts,
      copiedParts: this.copiedParts, storageOk: this.storageOk,
      startIso: this.startIso, endIso: this.endIso,
      sha256: sha256Hex(this.fullText), droppedByGuard: this.droppedByGuard,
      rawLines: this.rawLines, rawChars: this.rawChars, rawSha256: this.rawSha256 };
  }
  partText(index: number): string {
    const r = this.ranges[index];
    const body = this.lines.slice(r.start, r.end).join('\n');
    const header = `${this.runId} | PART ${index + 1}/${this.ranges.length} | LOG ${r.start + 1}-${r.end} | CHARS ${body.length} | TOTAL-LINES ${this.totalLines} TOTAL-CHARS ${this.totalChars}`;
    return header + '\n' + body;
  }
  // Storage FIRST: a clipboard failure must never strand the only copy.
  saveToStorage(wx: WxLike): boolean {
    try {
      const shards: string[] = [];
      for (let i = 0; i < this.fullText.length; i += STORAGE_SHARD_CHARS)
        shards.push(this.fullText.slice(i, i + STORAGE_SHARD_CHARS));
      if (shards.length === 0) shards.push('');
      shards.forEach((shard, i) => wx.setStorageSync(`${this.storageKey}#${i}`, shard));
      wx.setStorageSync(STORAGE_META_KEY, JSON.stringify(
        { runId: this.runId, totalLines: this.totalLines, totalChars: this.totalChars,
          rawLines: this.rawLines, rawChars: this.rawChars, rawSha256: this.rawSha256,
          shards: shards.length, sha256: sha256Hex(this.fullText), startIso: this.startIso }));
      this.storageOk = true; this.storageError = '';
    } catch (e: any) {
      this.storageOk = false;
      this.storageError = String(e?.errMsg ?? e);
    }
    return this.storageOk;
  }
  static restore(wx: WxLike, key: string): LogExportSession | null {
    try {
      let runId = 'RESTORED'; let shards = 0;
      try { const meta = JSON.parse(wx.getStorageSync(STORAGE_META_KEY) || '{}');
        runId = meta.runId ?? runId; shards = meta.shards ?? 0; }
      catch (e) { /* meta optional */ }
      let text = '';
      if (shards > 0) {
        for (let i = 0; i < shards; i++) text += wx.getStorageSync(`${key}#${i}`) ?? '';
      } else text = wx.getStorageSync(key) ?? '';
      if (!text) return null;
      return new LogExportSession(runId, text.split('\n'), { alreadyExported: true });
    } catch (e) { return null; }
  }
  errorDetail() {
    return { step: 'wx.setClipboardData', errMsg: this.lastError,
      part: this.copiedParts + 1, totalParts: this.totalParts,
      partChars: this.lastFailPartChars, totalChars: this.totalChars,
      storageOk: this.storageOk, canRetry: !this.done };
  }
  // Copy exactly the current part. Failure keeps it current; success
  // advances by one. Repeat taps while in flight are rejected (busy),
  // never double-settled. Async platform callback updates state; the
  // returned object reports pending for the in-flight call.
  copyNext(wx: WxLike): { ok: boolean; pending?: boolean; error: string } {
    if (this.totalParts === 0) return { ok: false, error: 'empty log: nothing to export' };
    if (this.done) return { ok: false, error: 'all parts already copied' };
    if (this.copying) return { ok: false, error: 'busy: copy in-progress, wait for result' };
    if (!this.storageOk) this.saveToStorage(wx);
    const index = this.copiedParts;
    const data = this.partText(index);
    this.copying = true;
    let settled: { ok: boolean; error: string } | null = null;
    try {
      wx.setClipboardData({ data,
        success: () => { this.copying = false; this.copiedParts = index + 1;
          this.lastError = ''; settled = { ok: true, error: '' }; },
        fail: (e: any) => { this.copying = false;
          this.lastError = String(e?.errMsg ?? e ?? 'unknown clipboard failure');
          this.lastFailPartChars = data.length;
          settled = { ok: false, error: this.lastError }; } });
    } catch (e: any) {
      this.copying = false;
      this.lastError = String(e?.errMsg ?? e);
      this.lastFailPartChars = data.length;
      return { ok: false, error: this.lastError };
    }
    if (settled) return settled;
    return { ok: false, pending: true, error: '' };
  }
  // Split the current (failed) part into two halves; total grows by
  // one, seq ranges stay authoritative for receiver integrity check.
  shrinkCurrentPart(): boolean {
    if (this.done || this.copying) return false;
    const r = this.ranges[this.copiedParts];
    if (!r || r.end - r.start < 2) return false;
    // Halve the budget and re-split ALL remaining lines, so later
    // parts do not fail the same way one by one.
    this.partChars = Math.max(500, Math.floor(this.partChars / 2));
    const rest = splitRanges(this.lines.slice(r.start), this.partChars)
      .map(x => ({ start: x.start + r.start, end: x.end + r.start }));
    this.ranges.splice(this.copiedParts, this.ranges.length - this.copiedParts, ...rest);
    return true;
  }
  restart() { if (!this.copying) { this.copiedParts = 0; this.lastError = ''; } }
}
