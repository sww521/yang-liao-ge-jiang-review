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
  backupId?: string; bytes?: number;
  entries: BackupEntry[]; backupText: string; sha256?: string }
// R2.2: a saved artifact lives OUTSIDE history storage (file / external
// store injected by host). AUTO verification writes through this adapter
// and independently reads the artifact back; generating text, hashing
// memory text, confirmBackupSaved() or exported:true never authorise
// deletion. Without an artifact adapter the only path is MANUAL:
// a human saves the text to a file, reads that file back, and supplies
// the read-back text for exact comparison (labelled MANUAL, never AUTO).
export interface BackupArtifactAdapter {
  write(artifactId: string, text: string): void;
  read(artifactId: string): string | null }
export type ArtifactVerifyMode = 'AUTO' | 'MANUAL';
interface ArtifactCredential { artifactId: string; sha256: string;
  bytes: number; mode: ArtifactVerifyMode; consumed: boolean }
const canonicalBackupText = (entries: BackupEntry[]): string =>
  entries.map(e => `===== HISTORY ${e.key} bytes=${e.bytes} =====\n${e.value}`)
    .join('\n');
export class RunStore {
  readonly runs = new Map<string, string>();
  readonly persistErrors: string[] = [];
  readonly evictionLedger: { key: string; bytes: number; exported: boolean }[] = [];
  private persistedKeys: string[] = [];
  private exportedRunIds = new Set<string>(); // artifact-verified only
  // R2.3: quota eviction must re-verify the saved export artifact at
  // deletion time; the credential (batch/artifact/SHA/bytes/text) is
  // retained per run, exportedRunIds alone never authorises eviction.
  private exportCredentials = new Map<string,
    ArtifactCredential & { batchId: string; text: string }>();
  private pendingExport: { batchId: string; runIds: string[]; bytes: number;
    sha256: string; text: string } | null = null;
  private exportCredential: (ArtifactCredential & { batchId: string }) | null = null;
  private exportSeq = 0;
  private backupSeq = 0;
  // Private records are the only authority; public ledgers are frozen
  // snapshots for evidence and are never trusted by cleanup/restore.
  private backupRecords = new Map<string, { sha256: string; bytes: number;
    text: string; entries: BackupEntry[] }>();
  private backupCredentials = new Map<string, ArtifactCredential>();
  private usedArtifactIds = new Map<string, string>(); // artifact -> owner id
  readonly backupLedger: Readonly<{ backupId: string; entries: number;
    sha256: string; confirmed: boolean; mode?: ArtifactVerifyMode;
    artifactId?: string }>[] = [];
  readonly exportLedger: Readonly<{ batchId: string; runIds: string[];
    bytes: number; sha256: string | null; confirmed: boolean;
    mode?: ArtifactVerifyMode; artifactId?: string }>[] = [];
  evictions = 0;
  private adapter: StorageAdapter | null;
  private artifacts: BackupArtifactAdapter | null;
  constructor(adapter: StorageAdapter | null,
              artifacts: BackupArtifactAdapter | null = null) {
    this.adapter = adapter; this.artifacts = artifacts; }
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
      // Evict ONLY runs whose export artifact is re-verified right now
      // (R2.3): re-read the artifact and check batchId/artifactId/
      // SHA256/bytes/content binding. Missing/modified/unreadable
      // artifact, or MANUAL mode (no fresh read-back available inside
      // save()), forbids eviction; exportedRunIds alone is not proof.
      if (this.adapter.remove && this.adapter.get) {
        for (const k of [...this.persistedKeys]) {
          const id = k.slice('fixture:'.length);
          if (!this.runs.has(id) || !this.exportedRunIds.has(id)) continue;
          const cred = this.exportCredentials.get(id);
          if (!cred || cred.mode !== 'AUTO' || !this.artifacts?.read
              || this.usedArtifactIds.get(cred.artifactId) !== cred.batchId)
            continue;
          let back: string | null;
          try { back = this.artifacts.read(cred.artifactId); }
          catch (e) { continue; }
          if (back !== cred.text || utf8Bytes(back) !== cred.bytes
              || sha256Hex(back) !== cred.sha256) continue;
          let before: string | null;
          try { before = this.adapter.get(k); } catch (e) { continue; }
          if (before !== this.runs.get(id)) continue;
          let removedProven = false;
          try { this.adapter.remove(k); } catch (e) { /* may have acted */ }
          try { removedProven = this.adapter.get(k) === null; }
          catch (e) { break; } // unknown state: stop evicting, claim nothing
          if (!removedProven) continue;
          this.evictions++;
          this.evictionLedger.push({ key: k,
            bytes: utf8Bytes(this.runs.get(id) ?? ''), exported: true });
          this.persistedKeys = this.persistedKeys.filter(x => x !== k);
          this.exportCredentials.delete(id); this.exportedRunIds.delete(id);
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
  exportBatch(): string {
    const text = [...this.runs.entries()]
      .map(([id, body]) => `===== RUN ${id} =====\n${body}`).join('\n');
    const batchId = `batch-${++this.exportSeq}`;
    this.pendingExport = { batchId, runIds: [...this.runs.keys()],
      bytes: utf8Bytes(text), sha256: sha256Hex(text), text };
    this.exportCredential = null;
    this.exportLedger.push(Object.freeze({ batchId,
      runIds: [...this.pendingExport.runIds], bytes: this.pendingExport.bytes,
      sha256: null, confirmed: false }));
    return text;
  }
  get pendingExportBatchId(): string | null { return this.pendingExport?.batchId ?? null; }
  // Shared artifact verification: exact read-back text + bytes + SHA256
  // must match the internally recorded content; one artifact identity
  // may serve exactly one owner (backup or batch), never reused.
  private verifyArtifact(ownerId: string, artifactId: string,
      expectedText: string, readBack: string | null,
      mode: ArtifactVerifyMode): { ok: boolean; reason?: string;
      credential?: ArtifactCredential } {
    if (!artifactId || artifactId.startsWith('fixture:'))
      return { ok: false, reason: 'artifactId required and must not collide with history keys; UNVERIFIED' };
    const owner = this.usedArtifactIds.get(artifactId);
    if (owner && owner !== ownerId)
      return { ok: false, reason: `artifact ${artifactId} already bound to ${owner}; reuse rejected` };
    if (readBack === null || typeof readBack !== 'string')
      return { ok: false, reason: `saved artifact ${artifactId} missing/unreadable; UNVERIFIED` };
    if (readBack !== expectedText
        || utf8Bytes(readBack) !== utf8Bytes(expectedText)
        || sha256Hex(readBack) !== sha256Hex(expectedText))
      return { ok: false, reason: `saved artifact ${artifactId} content/bytes/SHA256 mismatch; UNVERIFIED` };
    this.usedArtifactIds.set(artifactId, ownerId);
    return { ok: true, credential: { artifactId, sha256: sha256Hex(expectedText),
      bytes: utf8Bytes(expectedText), mode, consumed: false } };
  }
  private autoSaveVerify(ownerId: string, artifactId: string, text: string) {
    if (!this.artifacts?.write || !this.artifacts?.read)
      return { ok: false, reason: 'UNVERIFIED: no artifact adapter; automatic save verification unavailable, use MANUAL read-back flow' };
    if (!artifactId || artifactId.startsWith('fixture:'))
      return { ok: false, reason: 'artifactId required and must not collide with history keys; UNVERIFIED' };
    const owner = this.usedArtifactIds.get(artifactId);
    if (owner && owner !== ownerId)
      return { ok: false, reason: `artifact ${artifactId} already bound to ${owner}; reuse rejected` };
    try { this.artifacts.write(artifactId, text); }
    catch (err) { return { ok: false,
      reason: `artifact save failed error=${this.errText(err)}; UNVERIFIED` }; }
    let back: string | null;
    try { back = this.artifacts.read(artifactId); }
    catch (err) { return { ok: false,
      reason: `artifact read-back failed error=${this.errText(err)}; UNVERIFIED` }; }
    return this.verifyArtifact(ownerId, artifactId, text, back, 'AUTO');
  }
  saveAndVerifyExport(batchId: string, artifactId: string):
      { ok: boolean; reason?: string; mode?: ArtifactVerifyMode } {
    const pend = this.pendingExport;
    if (!pend || batchId !== pend.batchId)
      return { ok: false, reason: 'unknown/mismatched export batch; UNVERIFIED' };
    const v = this.autoSaveVerify(batchId, artifactId, pend.text);
    if (!v.ok || !v.credential) return { ok: false, reason: v.reason };
    this.exportCredential = { ...v.credential, batchId };
    return { ok: true, mode: 'AUTO' };
  }
  verifyManualExportArtifact(batchId: string, artifactId: string,
      readBackText: string): { ok: boolean; reason?: string; mode?: ArtifactVerifyMode } {
    const pend = this.pendingExport;
    if (!pend || batchId !== pend.batchId)
      return { ok: false, reason: 'unknown/mismatched export batch; UNVERIFIED' };
    const v = this.verifyArtifact(batchId, artifactId, pend.text,
      readBackText ?? null, 'MANUAL');
    if (!v.ok || !v.credential) return { ok: false, reason: v.reason };
    this.exportCredential = { ...v.credential, batchId };
    return { ok: true, mode: 'MANUAL' };
  }
  // Confirmation alone (memory hash) authorises nothing (R2.2): the
  // batch artifact must already be independently verified above.
  confirmExportSaved(sha256: string, batchId: string):
      { ok: boolean; reason?: string; batchId?: string; mode?: ArtifactVerifyMode } {
    const pend = this.pendingExport;
    if (!pend) return { ok: false, reason: 'no pending export batch to confirm' };
    if (!batchId)
      return { ok: false, reason: 'batchId required; confirmation rejected' };
    if (batchId !== pend.batchId)
      return { ok: false, reason: `batch mismatch ${batchId} != ${pend.batchId}` };
    if (!/^[0-9a-f]{64}$/i.test(sha256 ?? '')
        || sha256.toLowerCase() !== pend.sha256)
      return { ok: false,
        reason: 'SHA256 does not match this batch export content; eviction forbidden' };
    const cred = this.exportCredential;
    if (!cred || cred.batchId !== batchId || cred.sha256 !== pend.sha256
        || cred.bytes !== pend.bytes)
      return { ok: false, reason: 'export artifact not independently saved+verified; memory SHA256 alone cannot authorise eviction; UNVERIFIED' };
    for (const id of pend.runIds) { this.exportedRunIds.add(id);
      this.exportCredentials.set(id, { ...cred, text: pend.text }); }
    this.exportLedger.push(Object.freeze({ batchId, runIds: [...pend.runIds],
      bytes: pend.bytes, sha256: pend.sha256, confirmed: true,
      mode: cred.mode, artifactId: cred.artifactId }));
    this.pendingExport = null; this.exportCredential = null;
    return { ok: true, batchId, mode: cred.mode };
  }
  backupHistory(): HistoryBackup {
    if (!this.adapter?.get || !this.adapter?.keys)
      return { ok: false, entries: [], backupText: '',
        reason: 'UNVERIFIED: storage adapter lacks get/keys; history deletion forbidden' };
    try {
      const rawKeys = this.adapter.keys();
      if (!Array.isArray(rawKeys) || rawKeys.some(k => typeof k !== 'string'))
        return { ok: false, entries: [], backupText: '',
          reason: 'UNVERIFIED: keys() returned invalid data; deletion forbidden' };
      const keys = rawKeys.filter(k => k.startsWith('fixture:')).sort();
      if (new Set(keys).size !== keys.length)
        return { ok: false, entries: [], backupText: '',
          reason: 'UNVERIFIED: duplicate history keys enumerated; deletion forbidden' };
      if (!keys.length)
        return { ok: false, entries: [], backupText: '',
          reason: 'UNVERIFIED: empty backup; nothing verified, deletion forbidden' };
      const entries: BackupEntry[] = [];
      for (const key of keys) {
        const value = this.adapter.get(key);
        if (typeof value !== 'string') return { ok: false, entries: [],
          backupText: '', reason: `UNVERIFIED: key ${key} enumerated but read back ${value === null ? 'null' : typeof value}` };
        entries.push({ key, bytes: utf8Bytes(value), value });
      }
      const backupText = canonicalBackupText(entries);
      const backupId = `backup-${++this.backupSeq}`;
      const sha256 = sha256Hex(backupText);
      this.backupRecords.set(backupId, { sha256, bytes: utf8Bytes(backupText),
        text: backupText, entries: entries.map(e => ({ ...e })) });
      this.backupLedger.push(Object.freeze({ backupId,
        entries: entries.length, sha256, confirmed: false }));
      return { ok: true, backupId, entries, backupText, sha256,
        bytes: utf8Bytes(backupText) };
    } catch (err) {
      return { ok: false, entries: [], backupText: '',
        reason: `UNVERIFIED: history backup failed error=${this.errText(err)}` };
    }
  }
  saveAndVerifyBackup(backupId: string, artifactId: string):
      { ok: boolean; reason?: string; backupId?: string; mode?: ArtifactVerifyMode } {
    const rec = backupId ? this.backupRecords.get(backupId) : undefined;
    if (!rec) return { ok: false, reason: `unknown backup ${backupId}; UNVERIFIED` };
    const v = this.autoSaveVerify(backupId, artifactId, rec.text);
    if (!v.ok || !v.credential) return { ok: false, reason: v.reason };
    this.backupCredentials.set(backupId, v.credential);
    this.backupLedger.push(Object.freeze({ backupId,
      entries: rec.entries.length, sha256: rec.sha256, confirmed: true,
      mode: 'AUTO' as const, artifactId }));
    return { ok: true, backupId, mode: 'AUTO' };
  }
  // MANUAL flow: human saved backupText to a file and read that file
  // back; readBackText must match exactly. Labelled MANUAL in evidence.
  verifyManualBackupArtifact(backupId: string, artifactId: string,
      readBackText: string):
      { ok: boolean; reason?: string; backupId?: string; mode?: ArtifactVerifyMode } {
    const rec = backupId ? this.backupRecords.get(backupId) : undefined;
    if (!rec) return { ok: false, reason: `unknown backup ${backupId}; UNVERIFIED` };
    const v = this.verifyArtifact(backupId, artifactId, rec.text,
      readBackText ?? null, 'MANUAL');
    if (!v.ok || !v.credential) return { ok: false, reason: v.reason };
    this.backupCredentials.set(backupId, v.credential);
    this.backupLedger.push(Object.freeze({ backupId,
      entries: rec.entries.length, sha256: rec.sha256, confirmed: true,
      mode: 'MANUAL' as const, artifactId }));
    return { ok: true, backupId, mode: 'MANUAL' };
  }
  // Superseded (R2.2): a caller declaration + memory hash is not proof
  // of saving. Kept only to fail closed for old callers.
  confirmBackupSaved(backupId: string, sha256: string):
      { ok: boolean; reason?: string; backupId?: string } {
    void sha256;
    return { ok: false, backupId: backupId || undefined,
      reason: 'confirmBackupSaved alone cannot authorise cleanup; saved artifact must be independently read back and verified (AUTO adapter or MANUAL read-back); UNVERIFIED' };
  }
  private validateBackup(backup: HistoryBackup):
      { ok: boolean; reason?: string; rec?: { sha256: string; bytes: number;
        text: string; entries: BackupEntry[] } } {
    if (!backup?.ok) return { ok: false,
      reason: backup?.reason ?? 'backup not ok; deletion forbidden' };
    if (!backup.backupId) return { ok: false,
      reason: 'empty backupId; deletion forbidden' };
    const rec = this.backupRecords.get(backup.backupId);
    if (!rec) return { ok: false,
      reason: `unknown backup ${backup.backupId}; deletion forbidden` };
    if (!Array.isArray(backup.entries) || !backup.entries.length)
      return { ok: false, reason: 'empty backup; deletion forbidden' };
    const seen = new Set<string>();
    for (const e of backup.entries) {
      if (!e || typeof e.key !== 'string' || !e.key.startsWith('fixture:')
          || seen.has(e.key) || typeof e.value !== 'string'
          || e.bytes !== utf8Bytes(e.value))
        return { ok: false,
          reason: `backup entry invalid/duplicate/non-fixture/wrong-bytes ${e?.key}; deletion forbidden` };
      seen.add(e.key);
    }
    const canonical = canonicalBackupText(backup.entries);
    if (canonical !== backup.backupText || canonical !== rec.text
        || sha256Hex(canonical) !== rec.sha256
        || (backup.sha256 !== undefined
          && backup.sha256.toLowerCase() !== rec.sha256)
        || (backup.bytes !== undefined && backup.bytes !== rec.bytes))
      return { ok: false,
        reason: 'backup content changed after generation; deletion forbidden' };
    return { ok: true, rec };
  }
  // Caller confirmation fields are ignored as authority. Cleanup needs
  // an internal credential from independent artifact verification, a
  // fresh artifact re-read (AUTO) or fresh manual read-back (MANUAL),
  // and per-key storage re-read equality. Any failure: zero deletion,
  // except a remove() failure mid-loop which is reported exactly.
  cleanupHistory(backup: HistoryBackup,
      confirmation?: { exported?: boolean; sha256?: string; backupId?: string;
        manualReadBackText?: string } | boolean):
      { ok: boolean; reason?: string; removed: string[];
        notRemoved: string[]; unknown: string[]; mode?: ArtifactVerifyMode } {
    const allKeys = Array.isArray(backup?.entries)
      ? backup.entries.map(e => e?.key).filter(k => typeof k === 'string') : [];
    // R2.3: removed / notRemoved / unknown are disjoint. A read-back
    // failure never proves absence or presence; unknown stops deletion
    // and is never folded into notRemoved or whole-batch success.
    const refuse = (reason: string, unknown: string[] = []) =>
      ({ ok: false, reason, removed: [] as string[],
        notRemoved: allKeys.filter(k => !unknown.includes(k)), unknown });
    const v = this.validateBackup(backup);
    if (!v.ok || !v.rec) return refuse(v.reason ?? 'invalid backup');
    const cred = this.backupCredentials.get(backup.backupId!);
    if (!cred)
      return refuse('no independently verified saved artifact for this backup; deletion forbidden; UNVERIFIED');
    if (cred.consumed)
      return refuse('backup credential already consumed; repeat cleanup cannot claim full success');
    if (cred.sha256 !== v.rec.sha256 || cred.bytes !== v.rec.bytes)
      return refuse('verified artifact does not bind to this backup content; deletion forbidden');
    const conf = typeof confirmation === 'object' ? confirmation : null;
    if (conf?.backupId !== undefined && conf.backupId !== backup.backupId)
      return refuse('save confirmation belongs to another backup; deletion forbidden');
    // Fresh artifact check at deletion time (modified/missing artifact
    // after verification must refuse).
    if (cred.mode === 'AUTO') {
      if (!this.artifacts?.read) return refuse('UNVERIFIED: artifact adapter read unavailable at cleanup');
      let back: string | null;
      try { back = this.artifacts.read(cred.artifactId); }
      catch (err) { return refuse(`artifact re-read failed error=${this.errText(err)}; deletion forbidden`); }
      if (back !== v.rec.text)
        return refuse('saved artifact missing/modified since verification; deletion forbidden');
    } else if (conf?.manualReadBackText !== v.rec.text) {
      return refuse('MANUAL cleanup requires fresh read-back of the saved file matching backup exactly; deletion forbidden');
    }
    if (!this.adapter?.remove || !this.adapter?.get)
      return refuse('UNVERIFIED: adapter lacks get/remove; cannot re-verify before deletion');
    for (const e of v.rec.entries) {
      let current: string | null;
      try { current = this.adapter.get(e.key); }
      catch (err) { return refuse(`re-read ${e.key} failed error=${this.errText(err)}; state unknown, deletion forbidden`, [e.key]); }
      if (current !== e.value)
        return refuse(`storage ${e.key} changed since backup; deletion forbidden`);
    }
    cred.consumed = true; // any deletion attempt consumes the credential
    const removed: string[] = []; const notRemoved: string[] = [];
    const unknown: string[] = [];
    const rest = (i: number) => v.rec!.entries.slice(i + 1).map(x => x.key);
    for (let i = 0; i < v.rec.entries.length; i++) {
      const e = v.rec.entries[i];
      let before: string | null;
      try { before = this.adapter.get(e.key); }
      catch (err) { unknown.push(e.key); notRemoved.push(...rest(i));
        return { ok: false, removed, notRemoved, unknown, mode: cred.mode,
          reason: `pre-delete read-back ${e.key} failed error=${this.errText(err)}; state unknown (not absent), stopped` }; }
      if (before !== e.value) { notRemoved.push(e.key, ...rest(i));
        return { ok: false, removed, notRemoved, unknown, mode: cred.mode,
          reason: `storage ${e.key} changed during cleanup; stopped, partial deletion reported exactly` }; }
      let removeErr: unknown = null;
      try { this.adapter.remove(e.key); } catch (err) { removeErr = err; }
      // remove() may have taken effect before throwing: only an
      // independent read-back proves the outcome.
      let after: string | null;
      try { after = this.adapter.get(e.key); }
      catch (err) { unknown.push(e.key); notRemoved.push(...rest(i));
        return { ok: false, removed, notRemoved, unknown, mode: cred.mode,
          reason: `post-delete read-back ${e.key} failed error=${this.errText(err)}; state unknown, stopped, not whole-batch success` }; }
      if (after === null) { removed.push(e.key);
        this.persistedKeys = this.persistedKeys.filter(k => k !== e.key);
        continue; }
      if (after === e.value) { notRemoved.push(e.key, ...rest(i));
        return { ok: false, removed, notRemoved, unknown, mode: cred.mode,
          reason: removeErr
            ? `remove ${e.key} failed error=${this.errText(removeErr)} and key proven still present; partial deletion reported exactly`
            : `remove ${e.key} did not take effect; partial deletion reported exactly` }; }
      unknown.push(e.key); notRemoved.push(...rest(i));
      return { ok: false, removed, notRemoved, unknown, mode: cred.mode,
        reason: `storage ${e.key} holds unexpected value after remove; state unknown, stopped` };
    }
    return { ok: true, removed, notRemoved, unknown, mode: cred.mode };
  }
  restoreHistory(backup: HistoryBackup,
      confirmation?: { manualReadBackText?: string }):
      { ok: boolean; reason?: string; restored: string[];
        notRestored: string[]; mode?: ArtifactVerifyMode } {
    const v = this.validateBackup(backup);
    const allKeys = Array.isArray(backup?.entries)
      ? backup.entries.map(e => e?.key).filter(k => typeof k === 'string') : [];
    if (!v.ok || !v.rec) return { ok: false, restored: [],
      notRestored: allKeys, reason: v.reason ?? 'invalid backup' };
    const cred = this.backupCredentials.get(backup.backupId!);
    if (!cred || cred.sha256 !== v.rec.sha256)
      return { ok: false, restored: [], notRestored: allKeys,
        reason: 'restore requires independently verified saved artifact; UNVERIFIED' };
    if (cred.mode === 'AUTO') {
      let back: string | null = null;
      try { back = this.artifacts?.read(cred.artifactId) ?? null; }
      catch (err) { return { ok: false, restored: [], notRestored: allKeys,
        reason: `artifact re-read failed error=${this.errText(err)}` }; }
      if (back !== v.rec.text) return { ok: false, restored: [],
        notRestored: allKeys, reason: 'saved artifact missing/modified; restore refused' };
    } else if (confirmation?.manualReadBackText !== v.rec.text) {
      return { ok: false, restored: [], notRestored: allKeys,
        reason: 'MANUAL restore requires fresh read-back of saved file' };
    }
    if (!this.adapter?.get) return { ok: false, restored: [],
      notRestored: allKeys, reason: 'adapter get unavailable; restore UNVERIFIED' };
    const restored: string[] = []; const notRestored: string[] = [];
    for (let i = 0; i < v.rec.entries.length; i++) {
      const e = v.rec.entries[i];
      try { this.adapter.set(e.key, e.value);
        const back = this.adapter.get(e.key);
        if (back !== e.value || utf8Bytes(back ?? '') !== e.bytes)
          throw new Error('readback mismatch');
        restored.push(e.key);
      } catch (err) {
        notRestored.push(e.key, ...v.rec.entries.slice(i + 1).map(x => x.key));
        return { ok: false, restored, notRestored, mode: cred.mode,
          reason: `restore ${e.key} failed error=${this.errText(err)}; partial restore reported exactly` };
      }
    }
    return { ok: true, restored, notRestored, mode: cred.mode };
  }
}
