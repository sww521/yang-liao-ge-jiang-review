// TestBox: explicit STATIC / DYNAMIC mode with mass档位. Mode and mass
// are shown in HUD and every Recorder row so a STATIC box can never be
// misreported as a dynamic push test (plan 02 T3).
import { Node, Vec3, RigidBody, BoxCollider, ERigidBodyType } from 'cc';
// Group bits mirror FixtureMain: GROUND=1, CHAR=2, PROP=4.

export class TestBox {
  node: Node; rb: RigidBody;
  mode: 'STATIC' | 'DYNAMIC' = 'DYNAMIC'; mass = 5;
  constructor(node: Node) {
    this.node = node;
    // B7 order: RigidBody BEFORE Collider (collider-first static bodies
    // failed to block in probe E3; box was collider-first until gate
    // round 2, M3-A first-run box NaN suspect). Group PROP so char
    // mask (GROUND|PROP) and grounded ray see it explicitly.
    this.rb = node.addComponent(RigidBody);
    this.rb.useGravity = true;
    const col = node.addComponent(BoxCollider);
    col.size = new Vec3(0.9, 0.9, 0.9);
    try { col.setGroup(4); col.setMask(1 | 2 | 4); } catch (e) { /* probe */ }
    (this.rb as any).allowSleep = false;
  }
  configure(mode: 'STATIC' | 'DYNAMIC', mass: number, pos: Vec3): void {
    this.mode = mode; this.mass = mass;
    // Type/mass first, then transform, then velocity zero + wake:
    // first-activation NaN suspect was configure order on hidden node.
    this.rb.type = mode === 'STATIC' ? ERigidBodyType.STATIC : ERigidBodyType.DYNAMIC;
    this.rb.mass = mass;
    this.node.setPosition(pos);
    this.node.setRotationFromEuler(0, 0, 0);
    this.rb.setLinearVelocity(new Vec3(0, 0, 0));
    this.rb.setAngularVelocity(new Vec3(0, 0, 0));
    try { (this.rb as any).wakeUp?.(); } catch (e) { /* recorded by caller evidence */ }
    console.log(`[FIXTURE] TestBox mode=${mode} mass=${mass} pos=${pos}`);
  }
  hide(): void { this.node.active = false; }
  show(): void { this.node.active = true; }
}
