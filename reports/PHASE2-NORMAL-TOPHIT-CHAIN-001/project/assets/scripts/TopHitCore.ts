// YLJ-PHASE2-NORMAL-TOPHIT-CHAIN-001 pure logic core (no cc import, E2-testable).
// Frozen: D1 normal tophit = move-contact auto trigger, no button; 650ms
// cooldown; Q12 burst returns no qi. Qi numeric curve is OPEN (OPEN-14):
// gains below are TEST-ONLY from D1 source claim (first 8, re-contact 7.5),
// NOT frozen production values. Beyond 2nd settle gain=0 in this fixture
// because the full curve is OPEN - do not ship as economy.
export interface TopHitConfig { cooldownMs: number; gainsTestOnly: number[]; qiCapTestOnly: number; minDirDot: number; }
export const TEST_CONFIG: TopHitConfig = { cooldownMs: 650, gainsTestOnly: [8, 7.5], qiCapTestOnly: 100, minDirDot: 0.5 };
export type Ev = { seq: number; kind: string; detail: string };
export class TopHitCore {
  qi = 0; generation = 1; seq = 0; events: Ev[] = [];
  private lastSettleMs = -1e9;
  private settleCount = new Map<string, number>();
  private active = new Map<string, { targetId: string; settled: boolean }>();
  private cfg: TopHitConfig; private sink?: (e: Ev) => void;
  constructor(cfg: TopHitConfig = TEST_CONFIG, sink?: (e: Ev) => void) { this.cfg = cfg; this.sink = sink; }
  private log(kind: string, detail: string) { const e = { seq: ++this.seq, kind, detail }; this.events.push(e); this.sink?.(e); return e; }
  intent(dirLen: number, state: string, burst: boolean) {
    if (burst) { this.log('INTENT', `burst state=${state} tophitIntent=false reason=BURST`); return { ok: false, reason: 'BURST' }; }
    if (dirLen < 0.1) { this.log('INTENT', `dirLen=${dirLen} ok=false reason=NO_INPUT`); return { ok: false, reason: 'NO_INPUT' }; }
    if (state !== 'Move') { this.log('INTENT', `state=${state} ok=false reason=STATE`); return { ok: false, reason: 'STATE' }; }
    this.log('INTENT', `dirLen=${dirLen.toFixed(2)} state=Move ok=true`);
    return { ok: true, reason: '' };
  }
  contactEnter(o: { targetId: string; episodeId: string; dirDot: number; nowMs: number; burst?: boolean; generation?: number; targetMoved?: boolean }) {
    const gen = o.generation ?? this.generation;
    if (gen !== this.generation) { this.log('ENTER-REJECT', `target=${o.targetId} ep=${o.episodeId} reason=STALE_GENERATION gen=${gen} cur=${this.generation}`); return { settled: false, gain: 0, reason: 'STALE_GENERATION' }; }
    if (this.active.has(o.episodeId)) { this.log('ENTER-REJECT', `ep=${o.episodeId} reason=DUP_EPISODE`); return { settled: false, gain: 0, reason: 'DUP_EPISODE' }; }
    this.active.set(o.episodeId, { targetId: o.targetId, settled: false });
    this.log('ENTER', `target=${o.targetId} ep=${o.episodeId} dirDot=${o.dirDot.toFixed(2)} burst=${!!o.burst}`);
    if (o.burst) { this.log('SETTLE-SKIP', `ep=${o.episodeId} reason=BURST_Q12 qi=${this.qi}`); return { settled: false, gain: 0, reason: 'BURST_Q12' }; }
    if (o.dirDot < this.cfg.minDirDot) { this.log('SETTLE-SKIP', `ep=${o.episodeId} reason=INVALID_DIR qi=${this.qi}`); return { settled: false, gain: 0, reason: 'INVALID_DIR' }; }
    if (o.nowMs - this.lastSettleMs < this.cfg.cooldownMs) { this.log('SETTLE-SKIP', `ep=${o.episodeId} reason=COOLDOWN remainMs=${this.cfg.cooldownMs - (o.nowMs - this.lastSettleMs)} qi=${this.qi}`); return { settled: false, gain: 0, reason: 'COOLDOWN' }; }
    const n = this.settleCount.get(o.targetId) ?? 0;
    const gain = n < this.cfg.gainsTestOnly.length ? this.cfg.gainsTestOnly[n] : 0;
    const before = this.qi;
    this.qi = Math.min(this.cfg.qiCapTestOnly, this.qi + gain);
    this.settleCount.set(o.targetId, n + 1);
    this.lastSettleMs = o.nowMs;
    this.active.get(o.episodeId)!.settled = true;
    this.log('SETTLE', `target=${o.targetId} ep=${o.episodeId} count=${n + 1} gain=${gain} qi=${before}->${this.qi} cooldownMs=${this.cfg.cooldownMs}`);
    return { settled: true, gain, reason: '' };
  }
  contactStay(episodeId: string) { this.log('STAY', `ep=${episodeId} known=${this.active.has(episodeId)} settle=false`); return { settled: false }; }
  contactExit(episodeId: string) { const had = this.active.delete(episodeId); this.log('EXIT', `ep=${episodeId} cleared=${had}`); return { cleared: had }; }
  reset() { this.active.clear(); this.log('RESET', `contactsCleared=true qiKept=${this.qi} note=Reset-rule-OPEN-test-fixture`); }
  sceneUnload() { this.active.clear(); this.generation++; this.log('UNLOAD', `generation=${this.generation} contactsCleared=true`); }
  activeCount() { return this.active.size; }
}
