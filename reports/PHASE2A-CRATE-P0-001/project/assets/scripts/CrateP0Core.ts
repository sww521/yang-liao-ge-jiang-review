// YLJ-PHASE2A-CRATE-P0-001 pure logic core (no cc import, E2-testable).
// FROZEN P0 rule (user-confirmed latch): crate validly presses P0 -> trigger
// once, plate sinks, door opens (collision sync in fixture); crate leaves ->
// door STAYS open; only Reset / scene reload restores. Sheep alone on P0
// never triggers. Stay never re-triggers. No timed close, no second trigger.
export type P0Ev = { seq: number; kind: string; detail: string };
// R1 pressure qualification: sensor overlap alone NEVER qualifies. Caller must
// prove real support contact (solid plate top) + upward normal + crate centre
// inside inset bounds + bottom resting on plate top + small vertical speed.
export function qualifyPressure(o: { kind: string; supportContact: boolean; normalY: number;
    dx: number; dz: number; bottomGap: number; vy: number }) {
  if (o.kind !== 'crate') return { qualified: false, reason: 'NOT_CRATE' };
  if (!o.supportContact) return { qualified: false, reason: 'NO_SUPPORT_CONTACT' };
  if (!(o.normalY >= 0.7)) return { qualified: false, reason: 'NORMAL_NOT_UP' };
  if (Math.abs(o.dx) > 0.35 || Math.abs(o.dz) > 0.35) return { qualified: false, reason: 'EDGE_OVERLAP_ONLY' };
  if (o.bottomGap < -0.05 || o.bottomGap > 0.08) return { qualified: false, reason: 'NOT_RESTING_ON_TOP' };
  if (Math.abs(o.vy) > 0.6) return { qualified: false, reason: 'AIRBORNE_OR_FALLING' };
  return { qualified: true, reason: 'VALID_PRESSURE' };
}
export class CrateP0Core {
  latched = false; triggerCount = 0; generation = 1; seq = 0; events: P0Ev[] = [];
  private crateOn = new Set<string>(); private sheepOn = new Set<string>();
  private stayCounts = new Map<string, number>();
  private sink?: (e: P0Ev) => void;
  constructor(sink?: (e: P0Ev) => void) { this.sink = sink; }
  private log(kind: string, detail: string) { const e = { seq: ++this.seq, kind, detail }; this.events.push(e); this.sink?.(e); return e; }
  get doorOpen() { return this.latched; }
  get cratePressing() { return this.crateOn.size > 0; }
  get sheepPressing() { return this.sheepOn.size > 0; }
  plateEnter(o: { id: string; kind: 'crate' | 'sheep'; generation?: number; qualified?: boolean }) {
    const gen = o.generation ?? this.generation;
    if (gen !== this.generation) { this.log('P0-ENTER-REJECT', `id=${o.id} kind=${o.kind} reason=STALE_GENERATION gen=${gen} cur=${this.generation}`); return { triggered: false, reason: 'STALE_GENERATION' }; }
    if (o.kind === 'crate' && !o.qualified) { this.log('P0-ENTER-REJECT', `id=${o.id} reason=NOT_QUALIFIED_PRESSURE`); return { triggered: false, reason: 'NOT_QUALIFIED_PRESSURE' }; }
    const set = o.kind === 'crate' ? this.crateOn : this.sheepOn;
    if (set.has(o.id)) { this.log('P0-ENTER-REJECT', `id=${o.id} reason=DUP`); return { triggered: false, reason: 'DUP' }; }
    set.add(o.id); this.stayCounts.set(o.id, 0);
    this.log('P0-ENTER', `id=${o.id} kind=${o.kind} crateOn=${this.crateOn.size} sheepOn=${this.sheepOn.size} latched=${this.latched}`);
    if (o.kind === 'sheep') { this.log('P0-NO-TRIGGER', `id=${o.id} reason=SHEEP_ALONE latched=${this.latched}`); return { triggered: false, reason: 'SHEEP_ALONE' }; }
    if (this.latched) { this.log('P0-NO-TRIGGER', `id=${o.id} reason=ALREADY_LATCHED triggerCount=${this.triggerCount}`); return { triggered: false, reason: 'ALREADY_LATCHED' }; }
    this.latched = true; this.triggerCount++;
    this.log('P0-TRIGGER', `id=${o.id} triggerCount=${this.triggerCount} latched=true doorOpen=true`);
    return { triggered: true, reason: '' };
  }
  plateStay(id: string, generation?: number) {
    const gen = generation ?? this.generation;
    if (gen !== this.generation) { this.log('P0-STAY-REJECT', `id=${id} reason=STALE_GENERATION gen=${gen} cur=${this.generation}`); return { known: false, stayCount: 0, triggered: false, reason: 'STALE_GENERATION' }; }
    if (!this.crateOn.has(id) && !this.sheepOn.has(id)) return { known: false, stayCount: 0, triggered: false };
    const n = (this.stayCounts.get(id) ?? 0) + 1; this.stayCounts.set(id, n);
    if (n === 1) this.log('P0-STAY', `id=${id} latched=${this.latched} retrigger=false (further stays counted, total on EXIT)`);
    return { known: true, stayCount: n, triggered: false };
  }
  plateExit(o: { id: string; kind: 'crate' | 'sheep'; generation?: number }) {
    const gen = o.generation ?? this.generation;
    if (gen !== this.generation) { this.log('P0-EXIT-REJECT', `id=${o.id} reason=STALE_GENERATION gen=${gen} cur=${this.generation}`); return { cleared: false, stayCount: 0, doorOpen: this.doorOpen, reason: 'STALE_GENERATION' }; }
    const set = o.kind === 'crate' ? this.crateOn : this.sheepOn;
    const had = set.delete(o.id); const stays = this.stayCounts.get(o.id) ?? 0; this.stayCounts.delete(o.id);
    this.log('P0-EXIT', `id=${o.id} kind=${o.kind} cleared=${had} stayCount=${stays} latched=${this.latched} doorOpen=${this.doorOpen} note=latch-keeps-door-open`);
    return { cleared: had, stayCount: stays, doorOpen: this.doorOpen };
  }
  reset() {
    this.crateOn.clear(); this.sheepOn.clear(); this.stayCounts.clear();
    this.latched = false; this.triggerCount = 0;
    this.log('P0-RESET', 'latched=false doorOpen=false triggerCount=0 contactsCleared=true');
  }
  sceneUnload() {
    this.crateOn.clear(); this.sheepOn.clear(); this.stayCounts.clear();
    this.latched = false; this.triggerCount = 0; this.generation++;
    this.log('P0-UNLOAD', `generation=${this.generation} latched=false contactsCleared=true`);
  }
}
