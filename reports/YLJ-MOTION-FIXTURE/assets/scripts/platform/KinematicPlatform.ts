// Kinematic platform: fixed trapezoidal trajectory, velocity-driven.
// Each physics step the owner sets the platform rigidbody linear velocity
// from the profile (continuous motion, never teleport position sets).
// Whether Bullet honours kinematic velocity + rider friction is
// UNVERIFIED until E3 (see ApiProbe). Position is read back every step
// and differential velocity recorded against the profile.
import { Node, Vec3, RigidBody, BoxCollider, ERigidBodyType } from 'cc';
import { PlatformProfile, PlatformSpec } from './PlatformProfile';

export class KinematicPlatform {
  node: Node; rb: RigidBody;
  private profile: PlatformProfile | null = null;
  private spec: PlatformSpec | null = null;
  private origin = new Vec3();
  constructor(node: Node) {
    this.node = node;
    const col = node.addComponent(BoxCollider);
    col.size = new Vec3(3, 0.4, 3);
    this.rb = node.addComponent(RigidBody);
    this.rb.type = ERigidBodyType.KINEMATIC;
    this.rb.useGravity = false;
    (this.rb as any).allowSleep = false;
  }
  configure(spec: PlatformSpec, origin: Vec3): void {
    this.spec = spec; this.origin = origin.clone();
    this.profile = new PlatformProfile(spec);
    this.node.setPosition(origin);
    this.rb.setLinearVelocity(new Vec3(0, 0, 0));
    console.log(`[FIXTURE] Platform axis=${spec.axis} dist=${spec.distance} ` +
      `vmax=${spec.vmax} accel=${spec.accel} origin=${origin} drive=kinematic-velocity UNVERIFIED`);
  }
  // Called once per physics step BEFORE PhysicsSystem.step.
  driveAt(simTimeSec: number): { profileVel: number } {
    if (!this.profile || !this.spec) return { profileVel: 0 };
    const { velocity } = this.profile.at(simTimeSec);
    const v = this.spec.axis === 'x'
      ? new Vec3(velocity, 0, 0) : new Vec3(0, velocity, 0);
    this.rb.setLinearVelocity(v);
    return { profileVel: velocity };
  }
  expectedOffset(simTimeSec: number): number {
    return this.profile ? this.profile.at(simTimeSec).offset : 0;
  }
}
