// YLJ-PHASE2A-CRATE-P0-001 pure logic core (no cc import, E2-testable).
// FROZEN P0 rule (user-confirmed latch): crate validly presses P0 -> trigger
// once, plate sinks, door opens (collision sync in fixture); crate leaves ->
// door STAYS open; only Reset / scene reload restores. Sheep alone on P0
// never triggers. Stay never re-triggers. No timed close, no second trigger.
export type P0Ev = { seq: number; kind: string; detail: string };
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
  plateEnter(o: { id: string; kind: 'crate' | 'sheep'; generation?: number }) {
    const gen = o.generation ?? this.generation;
    if (gen !== this.generation) { this.log('P0-ENTER-REJECT', `id=${o.id} kind=${o.kind} reason=STALE_GENERATION gen=${gen} cur=${this.generation}`); return { triggered: false, reason: 'STALE_GENERATION' }; }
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
  plateStay(id: string) {
    if (!this.crateOn.has(id) && !this.sheepOn.has(id)) return { known: false, stayCount: 0, triggered: false };
    const n = (this.stayCounts.get(id) ?? 0) + 1; this.stayCounts.set(id, n);
    if (n === 1) this.log('P0-STAY', `id=${id} latched=${this.latched} retrigger=false (further stays counted, total on EXIT)`);
    return { known: true, stayCount: n, triggered: false };
  }
  plateExit(o: { id: string; kind: 'crate' | 'sheep' }) {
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
