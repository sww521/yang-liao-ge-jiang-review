// R3.2 pure applied/next input tracking. No cc import: runtime and E2
// share this exact module. nextInput is computed by route logic for a
// later update cycle; appliedInput is the snapshot actually sent to
// movement in the current cycle. They are never conflated.
export interface InputXY { x: number; y: number }
export interface AppliedRecord {
  phase: string; inputSource: string; updateCycle: number;
  appliedInput: InputXY; nextInputAtApply: InputXY;
  physicsStepStart: number; autoMs: number;
}
const sanitize = (i: InputXY): InputXY =>
  (i && Number.isFinite(i.x) && Number.isFinite(i.y)) ? { x: i.x, y: i.y } : { x: 0, y: 0 };
export class AppliedInputTracker {
  nextInput: InputXY = { x: 0, y: 0 };
  appliedInput: InputXY | null = null;
  lastAppliedInput: InputXY | null = null;
  phaseLastAppliedInput: InputXY | null = null;
  phase = ''; updateCycle = 0;
  beginPhase(phase: string, next: InputXY) {
    this.phase = phase; this.nextInput = sanitize(next);
    this.phaseLastAppliedInput = null;
  }
  setNext(next: InputXY) { this.nextInput = sanitize(next); }
  // Commit the input actually used this cycle. `applied` is captured by
  // the caller BEFORE route logic computes a new nextInput, so a newly
  // computed next can never be recorded as already applied.
  apply(phase: string, inputSource: string, applied: InputXY,
      physicsStepStart: number, autoMs: number): AppliedRecord {
    this.appliedInput = sanitize(applied);
    this.lastAppliedInput = { ...this.appliedInput };
    if (phase === this.phase && inputSource.startsWith('auto:')) this.phaseLastAppliedInput = { ...this.appliedInput };
    return { phase, inputSource, updateCycle: ++this.updateCycle,
      appliedInput: { ...this.appliedInput },
      nextInputAtApply: { ...this.nextInput },
      physicsStepStart, autoMs };
  }
  phaseEndLastInput(): string {
    const v = this.phaseLastAppliedInput;
    return v ? `(${v.x.toFixed(2)},${v.y.toFixed(2)})` : 'NONE';
  }
}
// One applied snapshot may drive 0..n manual physics steps in a cycle;
// it is shared evidence, never per-step independent evidence.
export function stepRangeLabel(stepStart: number, stepsExecuted: number,
    manual: boolean): string {
  if (!manual) return 'NONE-auto-simulation';
  if (stepsExecuted <= 0) return 'NONE-no-step-this-cycle';
  return `${stepStart + 1}..${stepStart + stepsExecuted}`;
}
