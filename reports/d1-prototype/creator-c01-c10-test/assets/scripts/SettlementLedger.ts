// SettlementLedger: pure logic for C01-C10 ordinary top-hit settlement.
// No 'cc' import: Node-testable (NODE-TESTED only, never Creator/Bullet proof).
// Frozen rules encoded: global cooldown 650ms by SIMULATION time, Q12 first
// gain 8 / second 7.5 (later sequence UNDECIDED - not invented here),
// continuous contact settles once, exit+re-enter required to settle again,
// Reset/box-return retain qi, ledger counts and cooldown remaining.
// C05 arbitration below is a CANDIDATE rule awaiting validation/approval,
// not a formal product rule: collect window = first legal enter step + next
// step, arbitrate at the following pre-step, tie-break targetId lexicographic
// only. Event seq / Bullet callback order are never used.
export const COOLDOWN_MS = 650;
export const QI_MAX = 100;
export const C05_WINDOW_STEPS_CANDIDATE = 2;

export function gainForCount(countBefore: number): number | null {
  if (countBefore === 0) return 8;
  if (countBefore === 1) return 7.5;
  return null; // full Q12 decay sequence undecided; refuse to invent
}

export interface SettleRecord {
  ok: boolean; reason: string; targetId: string;
  simStep: number; simTimeMs: number;
  qiBefore: number; qiAfter: number; gain: number;
  countBefore: number; countAfter: number;
  cooldownRemainingBeforeMs: number; cooldownUntilSimMs: number;
}
interface Episode { inContact: boolean; episodeConsumed: boolean; count: number }

export class SettlementLedger {
  qi = 0;
  private cooldownUntilSimMs = -Infinity;
  private episodes = new Map<string, Episode>();
  private candidates: { targetId: string; enterStep: number }[] = [];
  private nextCandidates: { targetId: string; enterStep: number }[] = [];
  private windowStartStep = -1;
  settlements: SettleRecord[] = [];

  private ep(id: string): Episode {
    let e = this.episodes.get(id);
    if (!e) { e = { inContact: false, episodeConsumed: false, count: 0 }; this.episodes.set(id, e); }
    return e;
  }
  countOf(id: string): number { return this.ep(id).count; }
  inContact(id: string): boolean { return this.ep(id).inContact; }
  cooldownRemainingMs(simTimeMs: number): number {
    return Math.max(0, this.cooldownUntilSimMs - simTimeMs);
  }
  // Expected remaining after Reset: continuous sim-time decrement, never
  // reset to 650 and never cleared (C08).
  static expectedCooldownAfterReset(remainingBeforeMs: number, elapsedSimMs: number): number {
    return Math.max(0, remainingBeforeMs - elapsedSimMs);
  }

  enter(id: string): boolean { // false = duplicate enter within episode
    const e = this.ep(id);
    if (e.inContact) return false;
    e.inContact = true; e.episodeConsumed = false; return true;
  }
  exit(id: string): boolean {
    const e = this.ep(id);
    if (!e.inContact) return false;
    e.inContact = false; e.episodeConsumed = false;
    this.candidates = this.candidates.filter(c => c.targetId !== id);
    this.nextCandidates = this.nextCandidates.filter(c => c.targetId !== id);
    return true;
  }

  trySettle(id: string, simStep: number, simTimeMs: number): SettleRecord {
    const e = this.ep(id);
    const base: SettleRecord = { ok: false, reason: '', targetId: id, simStep, simTimeMs,
      qiBefore: this.qi, qiAfter: this.qi, gain: 0, countBefore: e.count, countAfter: e.count,
      cooldownRemainingBeforeMs: this.cooldownRemainingMs(simTimeMs),
      cooldownUntilSimMs: this.cooldownUntilSimMs };
    const reject = (reason: string): SettleRecord => { base.reason = reason; return base; };
    if (!e.inContact) return reject('not-in-contact');
    if (e.episodeConsumed) return reject('episode-already-settled-or-unselected');
    if (this.cooldownRemainingMs(simTimeMs) > 0) return reject('global-cooldown');
    const gain = gainForCount(e.count);
    if (gain === null) return reject('q12-sequence-undecided');
    e.count++; e.episodeConsumed = true;
    this.qi = Math.min(QI_MAX, this.qi + gain);
    this.cooldownUntilSimMs = simTimeMs + COOLDOWN_MS; // starts at settle/impulse time
    const rec: SettleRecord = { ...base, ok: true, reason: 'settled', qiAfter: this.qi,
      gain, countAfter: e.count, cooldownUntilSimMs: this.cooldownUntilSimMs };
    this.settlements.push(rec);
    return rec;
  }

  // --- C05 candidate arbitration (awaiting validation, not product rule) ---
  collectCandidate(id: string, enterStep: number): void {
    // Window = [start, start+WINDOW): an enter at/after window close does
    // NOT join the current set; it queues for the next window (promoted
    // after arbitration, ready at its own enterStep+WINDOW).
    if (this.candidates.length === 0) this.windowStartStep = enterStep;
    if (enterStep < this.windowStartStep + C05_WINDOW_STEPS_CANDIDATE) {
      if (!this.candidates.some(c => c.targetId === id))
        this.candidates.push({ targetId: id, enterStep });
    } else if (!this.nextCandidates.some(c => c.targetId === id)) {
      this.nextCandidates.push({ targetId: id, enterStep });
    }
  }
  windowStart(): number { return this.windowStartStep; }
  nextCandidateIds(): string[] { return this.nextCandidates.map(c => c.targetId); }
  arbitrationReadyStep(): number {
    return this.windowStartStep < 0 ? -1 : this.windowStartStep + C05_WINDOW_STEPS_CANDIDATE;
  }
  candidateIds(): string[] { return this.candidates.map(c => c.targetId); }
  arbitrate(simStep: number, simTimeMs: number):
      { record: SettleRecord | null; selected: string | null; delaySteps: number; unselected: string[] } {
    if (this.candidates.length === 0 || simStep < this.arbitrationReadyStep())
      return { record: null, selected: null, delaySteps: 0, unselected: [] };
    const sorted = [...this.candidates].sort((a, b) =>
      a.targetId < b.targetId ? -1 : a.targetId > b.targetId ? 1 : 0);
    const delaySteps = simStep - this.windowStartStep;
    this.candidates = []; this.windowStartStep = -1;
    // Promote queued post-window enters as the next window.
    if (this.nextCandidates.length > 0) {
      this.candidates = this.nextCandidates; this.nextCandidates = [];
      this.windowStartStep = Math.min(...this.candidates.map(c => c.enterStep));
    }
    // Unselected: no impulse, no ledger, no queue; episode consumed so
    // continuous contact cannot补结 - must exit and re-enter.
    const unselected = sorted.slice(1).map(c => c.targetId);
    for (const id of unselected) this.ep(id).episodeConsumed = true;
    const selected = sorted[0].targetId;
    const record = this.trySettle(selected, simStep, simTimeMs);
    // Arbitration during global cooldown settles nobody and must not
    //补结 after expiry on continuous contact (C03口径): the selected
    // episode is consumed too; exit+re-enter required. No new cooldown.
    if (!record.ok) this.ep(selected).episodeConsumed = true;
    return { record, selected, delaySteps, unselected };
  }

  // Reset (C08): retain qi / counts / cooldown; clear pending candidates and
  // contact episodes (sheep teleported away). Cooldown keeps decrementing by
  // simulation time because it is stored as an absolute sim-time deadline.
  reset(): void {
    this.candidates = []; this.nextCandidates = []; this.windowStartStep = -1;
    for (const e of this.episodes.values()) { e.inContact = false; e.episodeConsumed = false; }
  }
  // Box return (C09): retain count/cooldown/qi; only contact episode clears.
  boxReturn(id: string): void {
    const e = this.ep(id); e.inContact = false; e.episodeConsumed = false;
    this.candidates = this.candidates.filter(c => c.targetId !== id);
    this.nextCandidates = this.nextCandidates.filter(c => c.targetId !== id);
  }
}

// --- Fixed-step accumulator accounting ---
// dt above the 0.25s cap is TRUNCATED time; accumulator left over after
// MAX_SUB substeps is DROPPED time. They are different losses and must be
// recorded separately (never merged into one droppedMs).
export function planFixedSteps(accumulatorSec: number, dtSec: number,
    fixedSec: number, maxSub: number):
    { steps: number; remainderSec: number; truncatedMs: number; droppedMs: number } {
  const capSec = 0.25;
  const truncatedMs = Math.max(0, dtSec - capSec) * 1000;
  let acc = accumulatorSec + Math.min(dtSec, capSec);
  let steps = 0;
  while (acc >= fixedSec && steps < maxSub) { acc -= fixedSec; steps++; }
  let droppedMs = 0;
  if (acc >= fixedSec) { droppedMs = acc * 1000; acc = 0; }
  return { steps, remainderSec: acc, truncatedMs, droppedMs };
}

// --- C07 impulse math (three-point sampling) ---
export interface Vec3Like { x: number; y: number; z: number }
export function theoreticalDeltaV(j: Vec3Like, mass: number): Vec3Like {
  return { x: j.x / mass, y: j.y / mass, z: j.z / mass };
}
export function subV(a: Vec3Like, b: Vec3Like): Vec3Like {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}
// immediate-before isolates script impulse; nextStep-immediate quantifies
// gravity/friction/ground effects. Never merge into one actual delta-v.
export function threePointDeltas(before: Vec3Like, immediate: Vec3Like, nextStepEnd: Vec3Like) {
  return { scriptDelta: subV(immediate, before), physicsDelta: subV(nextStepEnd, immediate) };
}

// --- C10 independent expected-contact record ---
// Derived ONLY from scripted sheep positions + sense interval geometry,
// never from Trigger events. Returns expected enter/exit simSteps.
export function expectedContactSteps(positionsX: number[], senseMinX: number, senseMaxX: number,
    sheepRadius: number): { enters: number[]; exits: number[] } {
  const enters: number[] = []; const exits: number[] = []; let inside = false;
  positionsX.forEach((x, step) => {
    const now = x + sheepRadius >= senseMinX && x - sheepRadius <= senseMaxX;
    if (now && !inside) enters.push(step);
    if (!now && inside) exits.push(step);
    inside = now;
  });
  return { enters, exits };
}
export function minSettlementGapMs(records: SettleRecord[]): number {
  let min = Infinity;
  for (let i = 1; i < records.length; i++)
    min = Math.min(min, records[i].simTimeMs - records[i - 1].simTimeMs);
  return min;
}
