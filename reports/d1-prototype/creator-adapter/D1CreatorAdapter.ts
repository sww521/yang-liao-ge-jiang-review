// D1 Creator 3.8.6 adapter (UNVERIFIED: no Creator on this machine, never compiled/run here).
// Pure logic stays in ../d1-core.ts; this layer only maps engine <-> core.
// D1-PROTOTYPE-04: brace resistance entry, Reset/restart prevPos sync. (03 fixes: UI-space hit-testing with real UITransform sizes (no world/screen
// mixing, joystick only inside its own area, one owner touch per control), per-fixed-step
// burst sweep with deferred re-query, logic-probe vs real-physics labelling.
//
// Layer labelling (must not be conflated):
//   [LOGIC]   core state/ledger/settlement + distance contact probe below (temporary)
//   [SYNC]    sheep node position written from core pos (visual only, not physics)
//   [PHYSICS] real Collider callbacks / Bullet Dynamic RigidBody impulse / sweepCapsule
//             -- all UNVERIFIED until run in Creator 3.8.6 on Windows (see WINDOWS-CHECKLIST.md)
import { _decorator, Component, Node, input, Input, EventTouch, game, Game,
  PhysicsSystem, RigidBody, UITransform, Vec3, geometry, Label } from 'cc';
import { D1Core, InputTracker, CFG, hitTestControl, UIRect } from '../d1-core';
const { ccclass, property } = _decorator;

@ccclass('D1CreatorAdapter')
export class D1CreatorAdapter extends Component {
  @property(Node) sheep: Node = null!;
  @property(Node) joyBase: Node = null!;
  @property(Node) btnJump: Node = null!;
  @property(Node) btnBurst: Node = null!;
  @property(Node) btnBrace: Node = null!;
  @property(Label) debugLabel: Label = null!;
  @property([Node]) boxes: Node[] = []; // Dynamic RigidBody targets, id = node name

  private core = new D1Core(false); // formal: test injection forbidden
  private tracker = new InputTracker();
  private prevPos = { x: 0, y: 0, z: 0 }; // core pos before current fixed step (sweep origin)

  onLoad() {
    // Bullet backend is a project setting (Physics module), not code; verify in editor.
    input.on(Input.EventType.TOUCH_START, this.onTouchStart, this);
    input.on(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
    input.on(Input.EventType.TOUCH_END, this.onTouchEnd, this);
    input.on(Input.EventType.TOUCH_CANCEL, this.onTouchCancel, this);
    game.on(Game.EVENT_HIDE, this.onBlur, this);
    game.on(Game.EVENT_SHOW, this.onFocus, this);
  }
  onDestroy() {
    input.off(Input.EventType.TOUCH_START, this.onTouchStart, this);
    input.off(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
    input.off(Input.EventType.TOUCH_END, this.onTouchEnd, this);
    input.off(Input.EventType.TOUCH_CANCEL, this.onTouchCancel, this);
    game.off(Game.EVENT_HIDE, this.onBlur, this);
    game.off(Game.EVENT_SHOW, this.onFocus, this);
  }

  // [LOGIC] UI hit-test: EventTouch.getUILocation() and UI node worldPosition are both in
  // UI (canvas) coordinates; rect size comes from the node's real UITransform contentSize.
  // Anchor-aware centre: worldPosition is the anchor point, so centre shifts by (0.5-anchor)*size.
  // UNVERIFIED in editor: confirm with the probe in WINDOWS-CHECKLIST.md step 6.
  private uiRect(n: Node): UIRect | undefined {
    if (!n) return undefined;
    const ui = n.getComponent(UITransform);
    if (!ui) return undefined;
    const w = ui.contentSize.width, h = ui.contentSize.height;
    const wp = n.worldPosition;
    return { x: wp.x + (0.5 - ui.anchorX) * w, y: wp.y + (0.5 - ui.anchorY) * h, w, h };
  }
  private controlAt(t: EventTouch): string {
    const p = t.getUILocation();
    return hitTestControl({ x: p.x, y: p.y }, {
      jump: this.uiRect(this.btnJump), burst: this.uiRect(this.btnBurst),
      brace: this.uiRect(this.btnBrace), joy: this.uiRect(this.joyBase),
    }); // 'none' outside all controls: touch ignored, never treated as joystick
  }
  private onTouchStart(t: EventTouch) {
    const c = this.controlAt(t);
    if (c === 'none') return;
    this.tracker.touchStart(t.getID(), c); // rejected if control already owned
  }
  private onTouchMove(t: EventTouch) {
    if (this.tracker.ownerOf('joy') !== t.getID()) return; // only joystick owner steers
    const rect = this.uiRect(this.joyBase); if (!rect) return;
    const p = t.getUILocation();
    const radius = Math.max(1, Math.min(rect.w, rect.h) / 2);
    let dx = (p.x - rect.x) / radius, dy = (p.y - rect.y) / radius;
    const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
    this.tracker.touchMove(t.getID(), dx, dy);
  }
  private onTouchEnd(t: EventTouch) { this.tracker.touchEnd(t.getID()); }
  private onTouchCancel(t: EventTouch) { this.tracker.touchCancel(t.getID()); }
  private onBlur() { this.tracker.blur(); this.core.blur(); }
  private onFocus() { /* no residual input: tracker already cleared on hide */ }

  // Reset/restart (04): clear input, core clears acc/sweep temporaries/velocity and
  // retains qi/Q12/cooldown (restart re-inits ledger); sweep origin prevPos MUST sync
  // to the post-reset safe position so no pre-reset position is ever swept from.
  reset() {
    this.tracker.blur(); this.core.reset();
    this.prevPos = { ...this.core.pos }; this.syncSheep();
  }
  restartLevel() {
    this.tracker.blur(); this.core.restartLevel();
    this.prevPos = { ...this.core.pos }; this.syncSheep();
  }
  // [PHYSICS->LOGIC] Entry point for a real external impulse (e.g. Bullet contact /
  // hazard push, UNVERIFIED in Creator): resistance scaling happens in core based on
  // Brace state + current joystick direction; result logged, never faked as physics.
  applyExternalImpulse(ix: number, iz: number) {
    const snap = this.tracker.snapshot();
    const r = this.core.applyExternalImpulse(ix, iz, snap.joyX, snap.joyY);
    console.log('[D1][LOGIC] external impulse', ix, iz, 'braceEffective=', r.effective,
      'scale=', r.scale, 'applied=', r.appliedX.toFixed(3), r.appliedZ.toFixed(3));
    return r;
  }

  update(dt: number) {
    // Fixed-step logic; physics stepping order vs PhysicsSystem.step/emitEvents
    // is UNVERIFIED in 3.8.6 - probe in editor before trusting callback timing.
    const snap = this.tracker.snapshot();
    this.core.advance(dt, snap, () => {
      // Per fixed step, in order: burst sweep for the step just moved, then contact probe.
      if (this.core.state === 'Burst') this.burstSweepStep();
      this.logicContactProbe();
      this.prevPos = { ...this.core.pos };
    });
    this.syncSheep();
    if (this.debugLabel) this.debugLabel.string =
      `[LOGIC] state=${this.core.state} qi=${this.core.qi} cd=${Math.round(this.core.cooldownRemainMs)}ms` +
      ` vel=(${this.core.vel.x.toFixed(2)},${this.core.vel.z.toFixed(2)}) pending=${this.core.pendingSweepIds.join(',')}`;
  }
  private syncSheep() { // [SYNC] visual only
    if (this.sheep) this.sheep.setPosition(this.core.pos.x, this.core.pos.y, this.core.pos.z);
  }
  // [LOGIC] Temporary distance contact probe. This is NOT a Collider callback and NOT
  // Bullet contact: it only feeds the core ledger until real collision callbacks are
  // verified in Creator. Impulse below is [PHYSICS] only if a RigidBody actually exists.
  private logicContactProbe() {
    if (this.core.state === 'Burst') return; // burst contact settled via sweep, not probe
    for (const b of this.boxes) {
      const p = b.worldPosition;
      const d = Math.hypot(p.x - this.core.pos.x, p.z - this.core.pos.z);
      if (d < 0.75) {
        const gain = this.core.contactTop(b.name);
        if (gain > 0) this.pushBox(b, 1.5); // impulse candidate, pending calibration
      } else if (d > 0.95) this.core.separate(b.name);
    }
  }
  private pushBox(b: Node, impulse: number) { // [PHYSICS] UNVERIFIED
    const rb = b.getComponent(RigidBody);
    if (rb) rb.applyImpulse(new Vec3(this.core.facing.x * impulse, 0, this.core.facing.z * impulse));
    else console.warn('[D1][PHYSICS] no RigidBody on', b.name, '- impulse NOT applied');
  }
  // [PHYSICS] Burst sweep for ONE fixed step: segment prevPos -> core.pos.
  // sweepCapsule signature/results/distance semantics UNVERIFIED here (no Creator):
  // travel is recomputed as projection of (hitPoint - origin) on burst direction and
  // logged next to raw r.distance so the Windows probe can verify which is correct.
  // Deferred targets (beyond 3rd hit) stay ahead because core truncated displacement;
  // they are re-queried next fixed step. Burst end condition: core leaves Burst state
  // (burstSteps exhausted); leftover deferred are discarded by core and logged there.
  private burstSweepStep() {
    const dir = this.core.burstDirection;
    const stepLen = CFG.burstSpeed * CFG.fixedDt;
    const ray = new geometry.Ray(this.prevPos.x, this.prevPos.y + 0.35, this.prevPos.z, dir.x, 0, dir.z);
    const ps: any = PhysicsSystem.instance;
    let targets: { id: string; travel: number }[] = [];
    if (ps && typeof ps.sweepCapsule === 'function') {
      const hit = ps.sweepCapsule(ray, 0.35, stepLen);
      const results = ps.sweepTestResults ?? ps.raycastResults ?? [];
      if (hit) targets = results.map((r: any) => {
        const hp = r.hitPoint ?? { x: this.prevPos.x, z: this.prevPos.z };
        const travel = (hp.x - this.prevPos.x) * dir.x + (hp.z - this.prevPos.z) * dir.z;
        console.log('[D1][PHYSICS] sweep raw', r.collider?.node?.name,
          'distance=', r.distance, 'computedTravel=', travel.toFixed(4));
        return { id: r.collider?.node?.name ?? 'unknown', travel };
      });
    } else {
      console.warn('[D1][PHYSICS] sweepCapsule unavailable - BLOCKED, no targets settled this step');
    }
    const r = this.core.sweepStep(targets);
    for (const id of r.hit) {
      const b = this.boxes.find(x => x.name === id);
      if (b) this.pushBox(b, 4); // impulse candidate, pending calibration
    }
    if (r.hit.length || r.deferred.length || r.rejected.length)
      console.log('[D1][LOGIC] burst sweep settle', JSON.stringify(r),
        'pendingNextStep=', this.core.pendingSweepIds.join(','));
  }
}
