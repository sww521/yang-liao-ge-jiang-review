// Metrics + FPS statistics + run storage (R1-05/R1-06). Pure logic, no cc.
// Anything not reliably computable from recorded rows is UNVERIFIED,
// never pseudo-precise.
export interface FrameSample { renderFrame: number; dtMs: number; steps: number[]; targetFps?: number }
export interface FpsStats {
  frames: number; totalSteps: number; durationSec: number;
  // R1.1: completeSeconds = whole seconds fully covered by total duration;
  // perSecondMeanFps holds exactly those buckets (frame starts per second,
  // zero-filled for seconds with no frame start). The trailing incomplete
  // second is kept separately as observation data, never mixed in.
  completeSeconds: number; partialSecondFrames: number;
  perSecondMeanFps: number[]; minSecondMeanFps: number | 'UNVERIFIED';
  overallMeanFps: number | 'UNVERIFIED';
  actualPhysicsStepHz: number | 'UNVERIFIED';
  substepHistogram: Record<string, number>;
  targetFps: number | null; targetVsActualDelta: number | 'UNVERIFIED';
}
export function fpsStats(frames: FrameSample[]): FpsStats {
  const hist: Record<string, number> = {};
  let totalSteps = 0, totalMs = 0;
  const buckets = new Map<number, number>();
  // Snap a frame-start clock within EPS of a second boundary onto the
  // boundary, so float accumulation (e.g. 90 x 1000/30ms) cannot mis-bucket
  // a boundary frame into the previous second. Same EPS decides how many
  // whole seconds the total duration covers, keeping the two consistent.
  const EPS_MS = 0.001;
  const snap = (ms: number) => {
    const r = Math.round(ms / 1000) * 1000;
    return Math.abs(ms - r) <= EPS_MS ? r : ms;
  };
  let clockMs = 0;
  for (const f of frames) {
    totalSteps += f.steps.length; totalMs += f.dtMs;
    hist[String(f.steps.length)] = (hist[String(f.steps.length)] ?? 0) + 1;
    // A frame belongs to the second in which it starts; a frame starting
    // exactly on a boundary belongs to the new second, counted once.
    const sec = Math.floor(snap(clockMs) / 1000);
    buckets.set(sec, (buckets.get(sec) ?? 0) + 1);
    clockMs += f.dtMs;
  }
  // R1.1 fix: completeness is decided by covered duration, not bucket
  // position. Exactly N whole seconds => N complete buckets, including
  // the last one; a trailing partial second is observation data only.
  const completeSeconds = Math.floor(snap(totalMs) / 1000);
  const full: number[] = [];
  for (let s = 0; s < completeSeconds; s++) full.push(buckets.get(s) ?? 0);
  const partialSecondFrames = buckets.get(completeSeconds) ?? 0;
  const dur = totalMs / 1000;
  const mean = dur > 0 ? frames.length / dur : 0;
  const target = frames.find(f => f.targetFps)?.targetFps ?? null;
  return {
    frames: frames.length, totalSteps, durationSec: dur,
    completeSeconds, partialSecondFrames,
    perSecondMeanFps: full,
    minSecondMeanFps: full.length ? Math.min(...full) : 'UNVERIFIED',
    overallMeanFps: dur > 0 ? mean : 'UNVERIFIED',
    actualPhysicsStepHz: dur > 0 ? totalSteps / dur : 'UNVERIFIED',
    substepHistogram: hist, targetFps: target,
    targetVsActualDelta: target !== null && dur > 0 ? mean - target : 'UNVERIFIED',
  };
}
export interface MetricRow {
  physicsStep: number; pos: string; vel: string; state: string;
  boxPos: string; platformPos: string; penetrationMm?: number;
}
const parse3 = (s: string): number[] => s ? s.split(',').map(Number) : [];
export function summarizeRun(rows: MetricRow[], frames: FrameSample[],
                             status: string): Record<string, unknown> {
  const unverified: string[] = [];
  if (!rows.length) unverified.push('no STEP rows recorded');
  const first = rows.length ? parse3(rows[0].pos) : [];
  const last = rows.length ? parse3(rows[rows.length - 1].pos) : [];
  let maxSpeed = 0, maxPen = 0, stateChanges = 0;
  let boxFirst: number[] = [], boxLast: number[] = [];
  rows.forEach((r, i) => {
    const v = parse3(r.vel);
    if (v.length === 3) maxSpeed = Math.max(maxSpeed, Math.hypot(v[0], v[2]));
    if (typeof r.penetrationMm === 'number') maxPen = Math.max(maxPen, r.penetrationMm);
    if (i > 0 && r.state !== rows[i - 1].state) stateChanges++;
    const b = parse3(r.boxPos);
    if (b.length === 3) { if (!boxFirst.length) boxFirst = b; boxLast = b; }
  });
  if (!boxFirst.length) unverified.push('box displacement: no box rows');
  if (!frames.length) unverified.push('fps stats: no FRAME rows');
  unverified.push('engine contact penetration depth: UNVERIFIED (geometric method only)');
  unverified.push('kinematic platform carrying behaviour: UNVERIFIED until E3');
  return {
    status, rows: rows.length,
    displacementXZ: first.length && last.length
      ? Math.hypot(last[0] - first[0], last[2] - first[2]) : 'UNVERIFIED',
    finalPos: last.length ? last : 'UNVERIFIED',
    maxHorizontalSpeed: rows.length ? maxSpeed : 'UNVERIFIED',
    maxPenetrationMmGeometric: rows.length ? maxPen : 'UNVERIFIED',
    stateChanges,
    boxDisplacementXZ: boxFirst.length
      ? Math.hypot(boxLast[0] - boxFirst[0], boxLast[2] - boxFirst[2]) : 'UNVERIFIED',
    fps: fpsStats(frames), unverified,
  };
}
// Per-run storage with explicit quota handling (R1-06) + R5 history
// protection (report25 6.6): every run kept in memory; persistence
// failure recorded with original error; history keys are never deleted
// without a completed backup export. Hashing is analysis-side (fixture
// does not add unverified hash code to the evidence chain).
export interface StorageAdapter { set(key: string, value: string): void;
  remove?(key: string): void;
  get?(key: string): string | null;
  keys?(): string[] }
export const utf8Bytes = (v: string): number =>
  typeof TextEncoder !== 'undefined' ? new TextEncoder().encode(v).length
    : unescape(encodeURIComponent(v)).length;
// Pure synchronous SHA256 (report26 R2): credentials must bind to the
// actual export/backup content, not merely look like 64 hex chars.
// Verified against node:crypto in E2 (incl. UTF-8 text).
const SHA256_K = [
  0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
  0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
  0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
  0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
  0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
  0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
  0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
  0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
export function sha256Hex(text: string): string {
  const bin = unescape(encodeURIComponent(text));
  const bytes: number[] = [];
  for (let i = 0; i < bin.length; i++) bytes.push(bin.charCodeAt(i) & 0xff);
  const bitLen = bytes.length * 8;
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) bytes.push(0);
  // 64-bit big-endian bit length (high word 0 for fixture-sized text)
  bytes.push(0, 0, 0, 0,
    (bitLen >>> 24) & 0xff, (bitLen >>> 16) & 0xff,
    (bitLen >>> 8) & 0xff, bitLen & 0xff);
  let h = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,
           0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));
  const w = new Array<number>(64);
  for (let off = 0; off < bytes.length; off += 64) {
    for (let i = 0; i < 16; i++)
      w[i] = (bytes[off + i * 4] << 24) | (bytes[off + i * 4 + 1] << 16)
        | (bytes[off + i * 4 + 2] << 8) | bytes[off + i * 4 + 3];
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (hh + S1 + ch + SHA256_K[i] + w[i]) | 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) | 0;
      hh = g; g = f; f = e; e = (d + t1) | 0;
      d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    h = [(h[0] + a) | 0, (h[1] + b) | 0, (h[2] + c) | 0, (h[3] + d) | 0,
         (h[4] + e) | 0, (h[5] + f) | 0, (h[6] + g) | 0, (h[7] + hh) | 0];
  }
  return h.map(x => (x >>> 0).toString(16).padStart(8, '0')).join('');
}
export interface BackupEntry { key: string; bytes: number; value: string }
export interface HistoryBackup { ok: boolean; reason?: string;
  backupId?: string;
  entries: BackupEntry[]; backupText: string; sha256?: string }
export class RunStore {
  readonly runs = new Map<string, string>();
  readonly persistErrors: string[] = [];
  readonly evictionLedger: { key: string; bytes: number; exported: boolean }[] = [];
  private persistedKeys: string[] = [];
  private exportedRunIds = new Set<string>(); // confirmed-saved only
  private pendingExport: { batchId: string; runIds: string[]; bytes: number;
    sha256: string } | null = null;
  private exportSeq = 0;
  private backupSeq = 0;
  // Independent save-confirmation record per backup (report26 R2.1):
  // generating backup text proves nothing; cleanup requires a record
  // created by confirmBackupSaved() bound to that backup's content.
  private backupRecords = new Map<string, { sha256: string;
    confirmedSha256: string | null }>();
  readonly backupLedger: { backupId: string; entries: number;
    sha256: string; confirmed: boolean }[] = [];
  readonly exportLedger: { batchId: string; runIds: string[]; bytes: number;
    sha256: string | null; confirmed: boolean }[] = [];
  evictions = 0;
  private adapter: StorageAdapter | null;
  constructor(adapter: StorageAdapter | null) { this.adapter = adapter; }
  private errText(err: unknown): string {
    const e = err as { name?: string; message?: string };
    return e && (e.name || e.message) ? `${e.name ?? 'Error'}: ${e.message ?? ''}`
      : String(err);
  }
  save(runId: string, jsonl: string): { persisted: boolean; error?: string } {
    this.runs.set(runId, jsonl);
    const key = `fixture:${runId}`;
    if (!this.adapter) { const e = 'no storage adapter';
      this.persistErrors.push(`${runId}: ${e}`); return { persisted: false, error: e }; }
    try { this.adapter.set(key, jsonl);
      if (!this.persistedKeys.includes(key)) this.persistedKeys.push(key);
      return { persisted: true }; }
    catch (err) {
      // R5: evict ONLY keys whose run is in memory AND already exported
      // in a batch (backup rule). Otherwise record original error and
      // keep memory copy; never silently drop history evidence.
      if (this.adapter.remove) {
        for (const k of [...this.persistedKeys]) {
          const id = k.slice('fixture:'.length);
          if (!this.runs.has(id) || !this.exportedRunIds.has(id)) continue;
          try { this.adapter.remove(k); this.evictions++;
            this.evictionLedger.push({ key: k,
              bytes: utf8Bytes(this.runs.get(id) ?? ''), exported: true });
            this.persistedKeys = this.persistedKeys.filter(x => x !== k);
          } catch (e) { continue; }
          try { this.adapter.set(key, jsonl); this.persistedKeys.push(key);
            return { persisted: true }; } catch (e) { /* try next evictable */ }
        }
      }
      const e = `localStorage persist failed key=${key} bytes=${utf8Bytes(jsonl)} ` +
        `error=${this.errText(err)}; run kept in memory, export batch before closing`;
      this.persistErrors.push(`${runId}: ${e}`);
      return { persisted: false, error: e };
    }
  }
  // Generating export text does NOT prove it was saved (report26 R1).
  // Eviction is allowed only after confirmExportSaved() registers the
  // persisted batch + its SHA256 (analysis-side hash of saved text).
  exportBatch(): string {
    const text = [...this.runs.entries()]
      .map(([id, body]) => `===== RUN ${id} =====\n${body}`).join('\n');
    const batchId = `batch-${++this.exportSeq}`;
    this.pendingExport = { batchId, runIds: [...this.runs.keys()],
      bytes: utf8Bytes(text), sha256: sha256Hex(text) };
    this.exportLedger.push({ ...this.pendingExport, sha256: null, confirmed: false });
    return text;
  }
  // batchId is mandatory and sha256 must equal the hash of THIS
  // batch's actual export text (report26 R2); a well-formed but
  // unrelated 64-hex string, or another batch's hash, is rejected.
  confirmExportSaved(sha256: string, batchId: string):
      { ok: boolean; reason?: string; batchId?: string } {
    const pend = this.pendingExport;
    if (!pend) return { ok: false, reason: 'no pending export batch to confirm' };
    if (!batchId)
      return { ok: false, reason: 'batchId required; confirmation rejected' };
    if (batchId !== pend.batchId)
      return { ok: false, reason: `batch mismatch ${batchId} != ${pend.batchId}` };
    if (!/^[0-9a-f]{64}$/i.test(sha256 ?? ''))
      return { ok: false, reason: 'SHA256 not registered (need 64 hex); eviction forbidden' };
    if (sha256.toLowerCase() !== pend.sha256)
      return { ok: false,
        reason: 'SHA256 does not match this batch export content; eviction forbidden' };
    for (const id of pend.runIds) this.exportedRunIds.add(id);
    const led = this.exportLedger.find(e => e.batchId === pend.batchId);
    if (led) { led.sha256 = sha256.toLowerCase(); led.confirmed = true; }
    this.pendingExport = null;
    return { ok: true, batchId: pend.batchId };
  }
  get pendingExportBatchId(): string | null { return this.pendingExport?.batchId ?? null; }
  // History backup: enumerate fixture:-prefixed keys only, read back
  // each value. Without get/keys the path is UNVERIFIED and deletion
  // is forbidden (report25 6.6).
  backupHistory(): HistoryBackup {
    if (!this.adapter?.get || !this.adapter?.keys)
      return { ok: false, entries: [], backupText: '',
        reason: 'UNVERIFIED: storage adapter lacks get/keys; history deletion forbidden' };
    try {
      const entries: BackupEntry[] = [];
      for (const key of this.adapter.keys().filter(k => k.startsWith('fixture:')).sort()) {
        const value = this.adapter.get(key);
        if (value === null) return { ok: false, entries: [], backupText: '',
          reason: `UNVERIFIED: key ${key} enumerated but read back null` };
        entries.push({ key, bytes: utf8Bytes(value), value });
      }
      const backupText = entries.map(e =>
        `===== HISTORY ${e.key} bytes=${e.bytes} =====\n${e.value}`).join('\n');
      const backupId = `backup-${++this.backupSeq}`;
      const sha256 = sha256Hex(backupText);
      this.backupRecords.set(backupId, { sha256, confirmedSha256: null });
      this.backupLedger.push({ backupId, entries: entries.length,
        sha256, confirmed: false });
      return { ok: true, backupId, entries, backupText, sha256 };
    } catch (err) {
      return { ok: false, entries: [], backupText: '',
        reason: `UNVERIFIED: history backup failed error=${this.errText(err)}` };
    }
  }
  // Save confirmation for ONE backup (report26 R2.1): backupId and
  // sha256 are both mandatory and sha256 must equal the hash of that
  // backup's actual content recorded at backupHistory() time. A
  // confirmation for backup A never authorises backup B.
  confirmBackupSaved(backupId: string, sha256: string):
      { ok: boolean; reason?: string; backupId?: string } {
    if (!backupId)
      return { ok: false, reason: 'backupId required; confirmation rejected' };
    const rec = this.backupRecords.get(backupId);
    if (!rec)
      return { ok: false, reason: `unknown backup ${backupId}; confirmation rejected` };
    if (!/^[0-9a-f]{64}$/i.test(sha256 ?? ''))
      return { ok: false, reason: 'SHA256 not registered (need 64 hex); cleanup forbidden' };
    if (sha256.toLowerCase() !== rec.sha256)
      return { ok: false,
        reason: 'SHA256 does not match this backup content; cleanup forbidden' };
    rec.confirmedSha256 = sha256.toLowerCase();
    const led = this.backupLedger.find(e => e.backupId === backupId);
    if (led) led.confirmed = true;
    return { ok: true, backupId };
  }
  // Cleanup requires THIS backup's independent save confirmation
  // (confirmBackupSaved) plus hash match plus per-key re-read match.
  // Caller-passed exported:true alone is never sufficient (R2.1).
  cleanupHistory(backup: HistoryBackup,
      confirmation: { exported: boolean; sha256?: string;
        backupId?: string } | boolean):
      { ok: boolean; reason?: string; removed: string[] } {
    if (!backup.ok) return { ok: false, removed: [],
      reason: backup.reason ?? 'backup not ok; deletion forbidden' };
    // A bare boolean is not evidence: require exported + registered SHA256.
    const conf = typeof confirmation === 'object' ? confirmation : null;
    if (!conf?.exported || !/^[0-9a-f]{64}$/i.test(conf.sha256 ?? ''))
      return { ok: false, removed: [],
        reason: 'backup not confirmed exported with registered SHA256; deletion forbidden' };
    // Hash must bind to THIS backup's canonical content (report26 R2):
    // recompute from entries; tampered text/entries/bytes or a hash
    // belonging to another backup are rejected before any deletion.
    const seenKeys = new Set<string>();
    for (const e of backup.entries) {
      if (!e.key.startsWith('fixture:') || seenKeys.has(e.key)
          || e.bytes !== utf8Bytes(e.value))
        return { ok: false, removed: [],
          reason: `backup entry invalid/duplicate ${e.key}; deletion forbidden` };
      seenKeys.add(e.key);
    }
    const canonical = backup.entries.map(e =>
      `===== HISTORY ${e.key} bytes=${e.bytes} =====\n${e.value}`).join('\n');
    if (canonical !== backup.backupText
        || conf.sha256.toLowerCase() !== sha256Hex(canonical)
        || (backup.sha256 !== undefined
          && backup.sha256.toLowerCase() !== sha256Hex(canonical)))
      return { ok: false, removed: [],
        reason: 'SHA256 does not match this backup content; deletion forbidden' };
    // Independent save-confirmation record for THIS backup (R2.1):
    // missing / never confirmed / confirmed for another backup /
    // content changed after confirmation all refuse with zero deletion.
    const rec = backup.backupId
      ? this.backupRecords.get(backup.backupId) : undefined;
    if (!backup.backupId || !rec || !rec.confirmedSha256)
      return { ok: false, removed: [],
        reason: 'no save confirmation record for this backup; deletion forbidden' };
    if (conf.backupId !== undefined && conf.backupId !== backup.backupId)
      return { ok: false, removed: [],
        reason: 'save confirmation belongs to another backup; deletion forbidden' };
    if (rec.confirmedSha256 !== sha256Hex(canonical)
        || rec.sha256 !== sha256Hex(canonical))
      return { ok: false, removed: [],
        reason: 'backup content changed after save confirmation; deletion forbidden' };
    if (!this.adapter?.remove || !this.adapter?.get)
      return { ok: false, removed: [],
        reason: 'UNVERIFIED: adapter lacks get/remove; cannot re-verify before deletion' };
    // Re-read current storage: anything changed since backup (or now
    // missing) is NOT covered by the confirmed backup; refuse all.
    for (const e of backup.entries) {
      let current: string | null;
      try { current = this.adapter.get(e.key); }
      catch (err) { return { ok: false, removed: [],
        reason: `re-read ${e.key} failed error=${this.errText(err)}; deletion forbidden` }; }
      if (current !== e.value)
        return { ok: false, removed: [],
          reason: `storage ${e.key} changed since backup; deletion forbidden` };
    }
    const removed: string[] = [];
    for (const e of backup.entries) {
      if (!e.key.startsWith('fixture:')) continue;
      try { this.adapter.remove(e.key); removed.push(e.key);
        this.persistedKeys = this.persistedKeys.filter(k => k !== e.key);
      } catch (err) { return { ok: false, removed,
        reason: `remove ${e.key} failed error=${this.errText(err)}` }; }
    }
    return { ok: true, removed };
  }
  restoreHistory(backup: HistoryBackup): { ok: boolean; reason?: string;
      restored: string[] } {
    if (!backup.ok || !this.adapter?.get)
      return { ok: false, restored: [], reason: 'backup/adapter not usable for restore' };
    const restored: string[] = [];
    for (const e of backup.entries) {
      try { this.adapter.set(e.key, e.value);
        const back = this.adapter.get(e.key);
        if (back !== e.value || utf8Bytes(back ?? '') !== e.bytes)
          return { ok: false, restored,
            reason: `restore verify mismatch ${e.key}` };
        restored.push(e.key);
      } catch (err) { return { ok: false, restored,
        reason: `restore ${e.key} failed error=${this.errText(err)}` }; }
    }
    return { ok: true, restored };
  }
}
