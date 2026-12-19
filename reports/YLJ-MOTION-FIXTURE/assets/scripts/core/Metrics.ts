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
export interface BackupEntry { key: string; bytes: number; value: string }
export interface HistoryBackup { ok: boolean; reason?: string;
  entries: BackupEntry[]; backupText: string }
export class RunStore {
  readonly runs = new Map<string, string>();
  readonly persistErrors: string[] = [];
  readonly evictionLedger: { key: string; bytes: number; exported: boolean }[] = [];
  private persistedKeys: string[] = [];
  private exportedRunIds = new Set<string>(); // confirmed-saved only
  private pendingExport: { batchId: string; runIds: string[]; bytes: number } | null = null;
  private exportSeq = 0;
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
      bytes: utf8Bytes(text) };
    this.exportLedger.push({ ...this.pendingExport, sha256: null, confirmed: false });
    return text;
  }
  confirmExportSaved(sha256: string, batchId?: string):
      { ok: boolean; reason?: string; batchId?: string } {
    const pend = this.pendingExport;
    if (!pend) return { ok: false, reason: 'no pending export batch to confirm' };
    if (batchId && batchId !== pend.batchId)
      return { ok: false, reason: `batch mismatch ${batchId} != ${pend.batchId}` };
    if (!/^[0-9a-f]{64}$/i.test(sha256 ?? ''))
      return { ok: false, reason: 'SHA256 not registered (need 64 hex); eviction forbidden' };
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
      return { ok: true, entries, backupText };
    } catch (err) {
      return { ok: false, entries: [], backupText: '',
        reason: `UNVERIFIED: history backup failed error=${this.errText(err)}` };
    }
  }
  // Cleanup requires caller to confirm backup was exported AND its
  // hash registered analysis-side. Deletes manifest keys only.
  cleanupHistory(backup: HistoryBackup,
      confirmation: { exported: boolean; sha256?: string } | boolean):
      { ok: boolean; reason?: string; removed: string[] } {
    if (!backup.ok) return { ok: false, removed: [],
      reason: backup.reason ?? 'backup not ok; deletion forbidden' };
    // A bare boolean is not evidence: require exported + registered SHA256.
    const conf = typeof confirmation === 'object' ? confirmation : null;
    if (!conf?.exported || !/^[0-9a-f]{64}$/i.test(conf.sha256 ?? ''))
      return { ok: false, removed: [],
        reason: 'backup not confirmed exported with registered SHA256; deletion forbidden' };
    if (!this.adapter?.remove) return { ok: false, removed: [],
      reason: 'UNVERIFIED: adapter lacks remove' };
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
