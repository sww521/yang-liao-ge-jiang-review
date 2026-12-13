// D1 Creator 3.8.6 adapter (UNVERIFIED: no Creator on this machine, never compiled/run here).
// Pure logic stays in ../d1-core.ts; this layer only maps engine <-> core.
// Scene setup (manual, in Creator on Windows): sheep placeholder node + ground +
// Dynamic RigidBody box(es) + UI joystick/buttons; assign nodes in Inspector.
// Do NOT hand-write .scene/.meta; create scene in editor.
import { _decorator, Component, Node, input, Input, EventTouch, game, Game,
  PhysicsSystem, RigidBody, Vec3, geometry, Label } from 'cc';
import { D1Core, InputTracker, CFG } from '../d1-core';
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
  private joyCenter = { x: 0, y: 0 };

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
  private controlAt(t: EventTouch): string {
    // TODO(verify in editor): hit-test against UI node world rects.
    const p = t.getUILocation();
    const near = (n: Node, r: number) => {
      const w = n.worldPosition; return Math.hypot(p.x - w.x, p.y - w.y) < r; };
    if (this.btnJump && near(this.btnJump, 60)) return 'jump';
    if (this.btnBurst && near(this.btnBurst, 60)) return 'burst';
    if (this.btnBrace && near(this.btnBrace, 60)) return 'brace';
    return 'joy';
  }
  private onTouchStart(t: EventTouch) {
    const c = this.controlAt(t);
    if (c === 'joy') { const p = t.getUILocation(); this.joyCenter = { x: p.x, y: p.y }; }
    this.tracker.touchStart(t.getID(), c);
  }
  private onTouchMove(t: EventTouch) {
    const p = t.getUILocation();
    const dx = (p.x - this.joyCenter.x) / 80, dy = (p.y - this.joyCenter.y) / 80;
    const m = Math.hypot(dx, dy), k = m > 1 ? 1 / m : 1;
    this.tracker.touchMove(t.getID(), dx * k, dy * k);
  }
  private onTouchEnd(t: EventTouch) { this.tracker.touchEnd(t.getID()); }
  private onTouchCancel(t: EventTouch) { this.tracker.touchCancel(t.getID()); }
  private onBlur() { this.tracker.blur(); this.core.blur(); }
  private onFocus() { /* no residual input: tracker already cleared on hide */ }

  reset() { this.tracker.blur(); this.core.reset(); this.syncSheep(); }
  restartLevel() { this.tracker.blur(); this.core.restartLevel(); this.syncSheep(); }

  update(dt: number) {
    // Fixed-step logic; physics stepping order vs PhysicsSystem.step/emitEvents
    // is UNVERIFIED in 3.8.6 - probe in editor before trusting callback timing.
    const snap = this.tracker.snapshot();
    const before = this.core.state;
    this.core.advance(dt, snap);
    if (this.core.state === 'Burst' && before !== 'Burst') this.burstSweep();
    this.contactCheck();
    this.syncSheep();
    if (this.debugLabel) this.debugLabel.string =
      `state=${this.core.state} qi=${this.core.qi} cd=${Math.round(this.core.cooldownRemainMs)}ms`;
  }
  private syncSheep() {
    if (this.sheep) this.sheep.setPosition(this.core.pos.x, this.core.pos.y, this.core.pos.z);
  }
  // Movement-contact auto top: proximity stand-in until real collider callbacks verified.
  private contactCheck() {
    for (const b of this.boxes) {
      const p = b.worldPosition;
      const d = Math.hypot(p.x - this.core.pos.x, p.z - this.core.pos.z);
      if (d < 0.75) {
        const gain = this.core.contactTop(b.name);
        if (gain > 0) this.pushBox(b, 1.5); // impulse candidate, pending calibration
      } else if (d > 0.95) this.core.separate(b.name);
    }
  }
  private pushBox(b: Node, impulse: number) {
    const rb = b.getComponent(RigidBody);
    if (rb) rb.applyImpulse(new Vec3(this.core.facing.x * impulse, 0, this.core.facing.z * impulse));
  }
  // Burst sweep: real PhysicsSystem.sweepCapsule - signature/results UNVERIFIED here.
  private burstSweep() {
    const ray = new geometry.Ray(this.core.pos.x, this.core.pos.y + 0.35, this.core.pos.z,
      this.core.facing.x, 0, this.core.facing.z);
    const ps: any = PhysicsSystem.instance;
    let targets: { id: string; travel: number }[] = [];
    if (ps && typeof ps.sweepCapsule === 'function') {
      const hit = ps.sweepCapsule(ray, 0.35, CFG.burstSpeed * CFG.fixedDt);
      const results = ps.sweepTestResults ?? ps.raycastResults ?? [];
      if (hit) targets = results.map((r: any) => ({
        id: r.collider?.node?.name ?? 'unknown',
        travel: r.distance ?? 0, // distance semantics UNVERIFIED; sort may need travel recompute
      }));
    }
    const r = this.core.sweepStep(targets);
    for (const id of r.hit) {
      const b = this.boxes.find(x => x.name === id);
      if (b) this.pushBox(b, 4);
    }
    console.log('[D1] burst sweep', JSON.stringify(r));
  }
}
