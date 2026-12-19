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
// Per-run storage with explicit quota handling (R1-06): every run kept in
// memory; persistence failure is recorded and surfaced, never silent.
export interface StorageAdapter { set(key: string, value: string): void;
  remove?(key: string): void }
export class RunStore {
  readonly runs = new Map<string, string>();
  readonly persistErrors: string[] = [];
  private persistedKeys: string[] = [];
  evictions = 0;
  private adapter: StorageAdapter | null;
  constructor(adapter: StorageAdapter | null) { this.adapter = adapter; }
  save(runId: string, jsonl: string): { persisted: boolean; error?: string } {
    this.runs.set(runId, jsonl);
    if (!this.adapter) { const e = 'no storage adapter'; this.persistErrors.push(`${runId}: ${e}`); return { persisted: false, error: e }; }
    try { this.adapter.set(`fixture:${runId}`, jsonl);
      this.persistedKeys.push(`fixture:${runId}`); return { persisted: true }; }
    catch (err) {
      // Quota recovery: evict oldest persisted runs and retry once.
      // Memory copy is always kept; eviction only drops localStorage.
      if (this.adapter.remove) {
        while (this.persistedKeys.length) {
          const k = this.persistedKeys.shift()!;
          try { this.adapter.remove(k); this.evictions++; } catch (e) { /* keep trying */ }
          try { this.adapter.set(`fixture:${runId}`, jsonl);
            this.persistedKeys.push(`fixture:${runId}`);
            return { persisted: true }; } catch (e) { /* evict more */ }
        }
      }
      const e = `localStorage persist failed (quota?): ${String(err)}; run kept in memory, export batch before closing`;
      this.persistErrors.push(`${runId}: ${e}`);
      return { persisted: false, error: e };
    }
  }
  exportBatch(): string {
    return [...this.runs.entries()]
      .map(([id, body]) => `===== RUN ${id} =====\n${body}`).join('\n');
  }
}
