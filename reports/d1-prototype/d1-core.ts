// D1 isolated prototype core logic (Creator 3.8.6 target, Bullet backend planned)
// Pure logic, no cc import: Node-testable. Creator adapter in creator-adapter/.
// D1-PROTOTYPE-03: explicit per-state velocity rules, burst sweep deferred/truncation,
// one-owner-per-control input, UI hit-test helper. All numeric feel values are
// candidates pending Creator/feel calibration unless adjudicated (650ms, Q12, 100).
export const CFG = {
  fixedDt: 1 / 60, maxSteps: 4, topCooldownMs: 650, qiMax: 100, burstCost: 100,
  jumpVel: 5.5, gravity: -14, burstSpeed: 16, burstSteps: 36, recoverSteps: 11,
  moveSpeed: 6,          // candidate, pending calibration (old sandbox maxSpeed not adopted)
  recoverDecay: 0.8,     // candidate: horizontal velocity retained per Recover step
  sweepMaxPerStep: 3,    // adjudicated D1 rule: max 3 settled per fixed step, rest deferred
};
export type State = 'Idle' | 'Move' | 'Brace' | 'Burst' | 'Airborne' | 'Landing' | 'Recover';
export interface Input { joyX: number; joyY: number; jumpEdge: boolean; burstEdge: boolean; braceLevel: boolean }

export class D1Core {
  state: State = 'Idle'; qi = 0;
  pos = { x: 0, y: 0, z: 0 }; vel = { x: 0, y: 0, z: 0 }; facing = { x: 1, z: 0 };
  braceRearm = false;
  private nowMs = 0; private lastTopMs = -1e9;
  private q12 = new Map<string, number>();
  private episode = new Set<string>();       // contact-round ledger
  private burstHit = new Set<string>();      // per-burst dedup set
  private pendingDeferred = new Set<string>(); // sweep targets deferred to next fixed step
  lastBurstDeferredDiscarded: string[] = [];   // deferred left when burst ended (logged, not settled)
  private burstDir = { x: 1, z: 0 };
  private recoverLeft = 0; private burstLeft = 0; private acc = 0;
  private testFixture: boolean;
  constructor(testFixture = false) { this.testFixture = testFixture; }

  // TEST ONLY: qi injection, fixture-gated, never in formal gameplay
  testInjectQi(n: number) {
    if (!this.testFixture) throw new Error('inject forbidden outside fixture');
    const before = this.qi; this.qi = Math.min(CFG.qiMax, this.qi + n);
    return { event: 'TEST_QI_INJECT', before, after: this.qi };
  }
  reset() {
    this.pos = { x: 0, y: 0, z: 0 }; this.vel = { x: 0, y: 0, z: 0 }; this.state = 'Idle';
    this.recoverLeft = 0; this.burstLeft = 0;
    this.episode.clear(); this.burstHit.clear(); this.pendingDeferred.clear();
    this.braceRearm = false;
    // adjudicated: qi, Q12 counts, cooldown remainder, level ledger retained
  }
  restartLevel() { this.reset(); this.qi = 0; this.q12.clear(); this.lastTopMs = -1e9; }
  get pendingSweepIds() { return [...this.pendingDeferred]; }
  get burstDirection() { return { ...this.burstDir }; }

  private tryBurst(inp: Input): boolean {
    if (this.state === 'Recover' || this.state === 'Airborne' || this.state === 'Burst') return false;
    if (this.qi < CFG.burstCost) return false;
    this.qi -= CFG.burstCost; this.burstHit.clear(); this.pendingDeferred.clear();
    this.burstLeft = CFG.burstSteps;
    const m = Math.hypot(inp.joyX, inp.joyY);
    this.burstDir = m > 0.1 ? { x: inp.joyX / m, z: inp.joyY / m } : { ...this.facing };
    this.facing = { ...this.burstDir };
    this.vel.x = this.burstDir.x * CFG.burstSpeed; this.vel.z = this.burstDir.z * CFG.burstSpeed;
    this.state = 'Burst'; return true;
  }
  // Movement-contact auto top: returns qi gain; 650ms global cooldown; Q12 decay;
  // burst contact returns 0 (no refund) or -1 (LEDGER_EPISODE / dedup reject, no impulse).
  contactTop(targetId: string, opts: { burst?: boolean } = {}): number {
    if (opts.burst) {
      if (this.episode.has(targetId)) return -1;
      if (this.burstHit.has(targetId)) return -1;
      this.burstHit.add(targetId); this.episode.add(targetId); return 0;
    }
    if (this.episode.has(targetId)) return 0;
    if (this.nowMs - this.lastTopMs < CFG.topCooldownMs) return 0;
    const used = this.q12.get(targetId) ?? 0;
    const gain = Math.max(0, 8 - used * 0.5);
    this.q12.set(targetId, used + 1); this.lastTopMs = this.nowMs;
    this.episode.add(targetId); this.qi = Math.min(CFG.qiMax, this.qi + gain);
    if (this.state === 'Brace') this.braceRearm = true;
    this.state = 'Recover'; this.recoverLeft = CFG.recoverSteps; return gain;
  }
  separate(targetId: string) { this.episode.delete(targetId); }

  // Logic-layer sweep settlement for ONE fixed step of an active Burst.
  // `targets` must come from a real sweep query in the adapter (PhysicsSystem.sweepCapsule,
  // UNVERIFIED) with travel = capsule-centre travel along burst direction, recomputed by
  // the adapter; this function only sorts/dedups/caps. It is NOT a physics sweep itself.
  // Max 3 settled; the rest are deferred: displacement is truncated at the 3rd hit so the
  // deferred targets stay ahead and are re-queried next fixed step (never settled late
  // after being passed). Ledger-rejected targets do not consume a settle slot.
  sweepStep(targets: { id: string; travel: number }[]) {
    if (this.state !== 'Burst')
      return { hit: [] as string[], deferred: targets.map(t => t.id), rejected: [] as string[], truncated: false, notBurst: true };
    const sorted = [...targets].sort((a, b) => a.travel - b.travel || a.id.localeCompare(b.id));
    const hit: string[] = []; const deferred: string[] = []; const rejected: string[] = [];
    let thirdTravel = 0;
    for (const t of sorted) {
      if (this.burstHit.has(t.id)) { this.pendingDeferred.delete(t.id); continue; }
      if (hit.length < CFG.sweepMaxPerStep) {
        const r = this.contactTop(t.id, { burst: true });
        if (r === -1) rejected.push(t.id);
        else { hit.push(t.id); thirdTravel = t.travel; }
        this.pendingDeferred.delete(t.id);
      } else { deferred.push(t.id); this.pendingDeferred.add(t.id); }
    }
    if (deferred.length > 0) {
      // Truncate this step's displacement at the 3rd hit point.
      const stepLen = CFG.burstSpeed * CFG.fixedDt;
      const rollback = Math.max(0, stepLen - thirdTravel);
      this.pos.x -= this.burstDir.x * rollback; this.pos.z -= this.burstDir.z * rollback;
    }
    return { hit, deferred, rejected, truncated: deferred.length > 0, notBurst: false };
  }
  braceEffective(forceX: number, forceZ: number, joyX: number, joyY: number): boolean {
    const fm = Math.hypot(forceX, forceZ), jm = Math.hypot(joyX, joyY);
    if (fm === 0 || jm < 0.1) return false;
    const cos = (forceX * joyX + forceZ * joyY) / (fm * jm); return cos <= -0.5; // candidate threshold
  }
  step(inp: Input) {
    if (!inp.braceLevel) this.braceRearm = false;
    this.nowMs += CFG.fixedDt * 1000;
    if (this.recoverLeft > 0) {
      this.recoverLeft--;
      if (this.recoverLeft === 0) this.state = inp.braceLevel && !this.braceRearm ? 'Brace' : 'Idle';
    } else if (this.burstLeft > 0) {
      this.burstLeft--;
      if (this.burstLeft === 0) {
        this.state = 'Recover'; this.recoverLeft = CFG.recoverSteps;
        this.vel.x = 0; this.vel.z = 0; // burst end: no residual horizontal velocity
        this.lastBurstDeferredDiscarded = [...this.pendingDeferred];
        this.pendingDeferred.clear();
      }
    } else if (this.state === 'Airborne' || this.state === 'Landing') {
      // no air burst / double jump; horizontal velocity preserved from takeoff
    } else {
      if (inp.burstEdge) this.tryBurst(inp);
      else if (inp.jumpEdge && this.state !== 'Brace' && this.pos.y <= 0) {
        this.vel.y = CFG.jumpVel; this.state = 'Airborne';
        this.vel.x = inp.joyX * CFG.moveSpeed; this.vel.z = inp.joyY * CFG.moveSpeed; // takeoff horizontal
      }
      else if (inp.braceLevel && !this.braceRearm) this.state = 'Brace';
      else this.state = Math.hypot(inp.joyX, inp.joyY) > 0.1 ? 'Move' : 'Idle';
    }
    // Per-state horizontal velocity (D1-PROTOTYPE-03): no state inherits stale velocity.
    switch (this.state) {
      case 'Move': {
        this.vel.x = inp.joyX * CFG.moveSpeed; this.vel.z = inp.joyY * CFG.moveSpeed;
        const m = Math.hypot(inp.joyX, inp.joyY);
        if (m > 0.1) this.facing = { x: inp.joyX / m, z: inp.joyY / m };
        break;
      }
      case 'Burst':
        this.vel.x = this.burstDir.x * CFG.burstSpeed; this.vel.z = this.burstDir.z * CFG.burstSpeed;
        break;
      case 'Recover':
        this.vel.x *= CFG.recoverDecay; this.vel.z *= CFG.recoverDecay;
        if (this.recoverLeft === 0) { this.vel.x = 0; this.vel.z = 0; }
        break;
      case 'Airborne':
        break; // preserve takeoff horizontal velocity; gravity below handles vertical
      default: // Idle / Brace / Landing: fully stopped horizontally
        this.vel.x = 0; this.vel.z = 0;
    }
    if (this.state === 'Airborne' || this.pos.y > 0) this.vel.y += CFG.gravity * CFG.fixedDt;
    this.pos.x += this.vel.x * CFG.fixedDt; this.pos.z += this.vel.z * CFG.fixedDt;
    this.pos.y = Math.max(0, this.pos.y + this.vel.y * CFG.fixedDt);
    if (this.pos.y === 0 && this.state === 'Airborne') { this.state = 'Landing'; this.vel.y = 0; this.vel.x = 0; this.vel.z = 0; }
    else if (this.state === 'Landing') this.state = 'Idle';
    return this.state;
  }
  // Fixed-step accumulator with drop cap. Edges apply to the FIRST step only, so one
  // button press can never retrigger across catch-up steps. onStep runs after each
  // fixed step (adapter uses it for per-step burst sweep, in step order).
  advance(frameDt: number, inp: Input, onStep?: (core: D1Core) => void) {
    this.acc += frameDt; let n = 0;
    while (this.acc >= CFG.fixedDt && n < CFG.maxSteps) {
      const stepInp = n === 0 ? inp : { ...inp, jumpEdge: false, burstEdge: false };
      this.step(stepInp); this.acc -= CFG.fixedDt; n++;
      if (onStep) onStep(this);
    }
    const droppedMs = this.acc >= CFG.fixedDt ? this.acc * 1000 : 0;
    if (droppedMs > 0) this.acc = 0;
    return { steps: n, droppedMs };
  }
  blur() { /* rearm retained until brace level sampled false >=1 step; levels cleared by InputTracker */ }
  get cooldownRemainMs() { return Math.max(0, CFG.topCooldownMs - (this.nowMs - this.lastTopMs)); }
}

// UI hit-test in UI coordinates (same space as EventTouch.getUILocation()).
// Rects are centre-based with real UI node sizes; buttons win over joystick;
// joystick only starts inside its own rect; anywhere else is 'none' (ignored).
export interface UIRect { x: number; y: number; w: number; h: number }
export function hitTestControl(p: { x: number; y: number },
  rects: { jump?: UIRect; burst?: UIRect; brace?: UIRect; joy?: UIRect }): string {
  const inside = (r?: UIRect) => !!r && Math.abs(p.x - r.x) <= r.w / 2 && Math.abs(p.y - r.y) <= r.h / 2;
  if (inside(rects.jump)) return 'jump';
  if (inside(rects.burst)) return 'burst';
  if (inside(rects.brace)) return 'brace';
  if (inside(rects.joy)) return 'joy';
  return 'none';
}

// Unified input state: one owner touch per control, edge consumption, blur/cancel clearing.
export class InputTracker {
  private owners = new Map<number, string>(); // touchId -> control
  joyX = 0; joyY = 0; braceLevel = false;
  private jumpEdge = false; private burstEdge = false;
  // Returns false (touch ignored) for 'none'/unknown control or a control already
  // owned by another touch: multi-touch controls never overwrite each other.
  touchStart(id: number, control: string): boolean {
    if (!['joy', 'jump', 'burst', 'brace'].includes(control)) return false;
    if ([...this.owners.values()].includes(control)) return false;
    this.owners.set(id, control);
    if (control === 'brace') this.braceLevel = true;
    if (control === 'jump') this.jumpEdge = true;
    if (control === 'burst') this.burstEdge = true;
    return true;
  }
  touchMove(id: number, x: number, y: number) {
    if (this.owners.get(id) === 'joy') { this.joyX = x; this.joyY = y; }
  }
  touchEnd(id: number) { this.release(id); }
  touchCancel(id: number) { this.release(id); } // cancel: only that touchId's control
  private release(id: number) {
    const c = this.owners.get(id); this.owners.delete(id);
    if (c === 'joy') { this.joyX = 0; this.joyY = 0; }
    if (c === 'brace' && ![...this.owners.values()].includes('brace')) this.braceLevel = false;
  }
  blur() {
    this.owners.clear(); this.joyX = 0; this.joyY = 0; this.braceLevel = false;
    this.jumpEdge = false; this.burstEdge = false;
  } // no residual input after refocus
  snapshot(): Input {
    const s = { joyX: this.joyX, joyY: this.joyY, jumpEdge: this.jumpEdge,
      burstEdge: this.burstEdge, braceLevel: this.braceLevel };
    this.jumpEdge = false; this.burstEdge = false; return s;
  } // edges consumed once
  get activeTouches() { return this.owners.size; }
  ownerOf(control: string): number | undefined {
    for (const [id, c] of this.owners) if (c === control) return id;
    return undefined;
  }
}
