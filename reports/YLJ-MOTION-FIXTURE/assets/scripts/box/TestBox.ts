// TestBox: explicit STATIC / DYNAMIC mode with mass档位. Mode and mass
// are shown in HUD and every Recorder row so a STATIC box can never be
// misreported as a dynamic push test (plan 02 T3).
import { Node, Vec3, RigidBody, BoxCollider, ERigidBodyType } from 'cc';

export class TestBox {
  node: Node; rb: RigidBody;
  mode: 'STATIC' | 'DYNAMIC' = 'DYNAMIC'; mass = 5;
  constructor(node: Node) {
    this.node = node;
    const col = node.addComponent(BoxCollider);
    col.size = new Vec3(0.9, 0.9, 0.9);
    this.rb = node.addComponent(RigidBody);
    this.rb.useGravity = true;
    (this.rb as any).allowSleep = false;
  }
  configure(mode: 'STATIC' | 'DYNAMIC', mass: number, pos: Vec3): void {
    this.mode = mode; this.mass = mass;
    this.node.setPosition(pos);
    this.node.setRotationFromEuler(0, 0, 0);
    this.rb.type = mode === 'STATIC' ? ERigidBodyType.STATIC : ERigidBodyType.DYNAMIC;
    this.rb.mass = mass;
    this.rb.setLinearVelocity(new Vec3(0, 0, 0));
    this.rb.setAngularVelocity(new Vec3(0, 0, 0));
    console.log(`[FIXTURE] TestBox mode=${mode} mass=${mass} pos=${pos}`);
  }
  hide(): void { this.node.active = false; }
  show(): void { this.node.active = true; }
}
