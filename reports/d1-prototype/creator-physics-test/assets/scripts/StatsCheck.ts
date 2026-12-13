// D1-PROTOTYPE-18: pure final-statistics consistency logic (no 'cc' import,
// so it can be unit-tested in Node; Node results are NOT Creator/Bullet
// evidence). Used by PhysicsTestScene.finish() and the done-settlement.
export const STATS_EPS = 1e-9; // float boundary tolerance, seconds

export interface SettleResult { abandonedSteps: number; abandoned: number; remainder: number }

// Whole FIXED steps left unexecuted at termination become abandonedTime
// (a component of droppedTime, never double-counted). An accumulator a
// hair below FIXED (within STATS_EPS, float residue) counts as one whole
// step; genuinely below FIXED-EPS stays as remainder. Remainder is clamped
// from tiny negative float residue to 0, never left negative.
export function settleAbandoned(accumulator: number, fixed: number): SettleResult {
  if (!Number.isFinite(accumulator) || !Number.isFinite(fixed) || fixed <= 0)
    return { abandonedSteps: 0, abandoned: 0, remainder: accumulator };
  const steps = accumulator >= fixed - STATS_EPS
    ? Math.floor((accumulator + STATS_EPS) / fixed) : 0;
  const abandoned = steps * fixed;
  let remainder = accumulator - abandoned;
  if (remainder < 0 && remainder > -STATS_EPS) remainder = 0;
  return { abandonedSteps: steps, abandoned, remainder };
}

export interface FinalStats {
  simStep: number; fixed: number;
  stepCallCount: number; syncCallCount: number; emitCallCount: number;
  droppedTime: number; abandonedTime: number; accumulatorRemainder: number;
  lastSyncSeq: number; lastStepSeq: number; lastEmitSeq: number;
}
export interface StatCheck { name: string; ok: boolean; detail: string }
export interface FinalCheckResult {
  ok: boolean; simTime: number; problems: string[]; checks: StatCheck[];
}

export function checkFinalStats(s: FinalStats): FinalCheckResult {
  const simTime = s.simStep * s.fixed;
  const checks: StatCheck[] = [];
  const add = (name: string, ok: boolean, detail: string) => checks.push({ name, ok, detail });
  const nums: Array<[string, number]> = [
    ['simStep', s.simStep], ['FIXED', s.fixed], ['simTime', simTime],
    ['stepCallCount', s.stepCallCount], ['syncCallCount', s.syncCallCount],
    ['emitCallCount', s.emitCallCount], ['droppedTime', s.droppedTime],
    ['abandonedTime', s.abandonedTime], ['accumulatorRemainder', s.accumulatorRemainder],
  ];
  const badFinite = nums.filter(([, v]) => !Number.isFinite(v)).map(([k]) => k);
  add('finite', badFinite.length === 0,
    badFinite.length ? `non-finite: ${badFinite.join(',')}` : 'all finite, no NaN/Infinity');
  add('simTime=simStep*FIXED', Math.abs(simTime - s.simStep * s.fixed) <= STATS_EPS,
    `simTime=${simTime} simStep*FIXED=${s.simStep * s.fixed}`);
  add('stepCallCount=simStep', s.stepCallCount === s.simStep,
    `stepCallCount=${s.stepCallCount} simStep=${s.simStep}`);
  add('syncCallCount=simStep', s.syncCallCount === s.simStep,
    `syncCallCount=${s.syncCallCount} simStep=${s.simStep}`);
  add('emitCallCount=simStep', s.emitCallCount === s.simStep,
    `emitCallCount=${s.emitCallCount} simStep=${s.simStep}`);
  add('dropped>=abandoned>=0', s.droppedTime >= s.abandonedTime && s.abandonedTime >= 0,
    `droppedTime=${s.droppedTime} abandonedTime=${s.abandonedTime}`);
  const multErr = s.fixed > 0
    ? Math.abs(s.abandonedTime - Math.round(s.abandonedTime / s.fixed) * s.fixed) : Infinity;
  add('abandoned=whole FIXED steps', multErr <= STATS_EPS,
    `abandonedTime=${s.abandonedTime} err=${multErr}`);
  add('0<=remainder<FIXED',
    s.accumulatorRemainder >= 0 && s.accumulatorRemainder < s.fixed,
    `accumulatorRemainder=${s.accumulatorRemainder} FIXED=${s.fixed}`);
  add('seq sync<step<emit', s.simStep === 0 ||
    (s.lastSyncSeq < s.lastStepSeq && s.lastStepSeq < s.lastEmitSeq),
    `sync=${s.lastSyncSeq} step=${s.lastStepSeq} emit=${s.lastEmitSeq}`);
  const problems = checks.filter(c => !c.ok).map(c => `${c.name}: ${c.detail}`);
  return { ok: problems.length === 0, simTime, problems, checks };
}
