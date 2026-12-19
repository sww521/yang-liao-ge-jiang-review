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
    // B7 order RigidBody BEFORE Collider; group PROP=4 (char mask
    // GROUND|PROP). Collider-first + default group until gate round 2:
    // M7 zero-displacement suspect alongside the 0.15m start gap.
    this.rb = node.addComponent(RigidBody);
    this.rb.type = ERigidBodyType.KINEMATIC;
    this.rb.useGravity = false;
    const col = node.addComponent(BoxCollider);
    col.size = new Vec3(3, 0.4, 3);
    try { col.setGroup(4); col.setMask(1 | 2 | 4); } catch (e) { /* probe */ }
    (this.rb as any).allowSleep = false;
  }
  configure(spec: PlatformSpec, origin: Vec3): void {
    this.spec = spec; this.origin = origin.clone();
    this.profile = new PlatformProfile(spec);
    this.node.setPosition(origin);
    this.rb.setLinearVelocity(new Vec3(0, 0, 0));
    try { (this.rb as any).wakeUp?.(); } catch (e) { /* evidence by caller */ }
    console.log(`[FIXTURE] Platform axis=${spec.axis} dist=${spec.distance} ` +
      `vmax=${spec.vmax} accel=${spec.accel} origin=${origin} drive=kinematic-velocity UNVERIFIED`);
  }
  // Called once per physics step BEFORE PhysicsSystem.step.
  // Gate round 2: velocity-only drive produced platform travel=0 in
  // E3 (M7 all FAIL, char rested at y=1.05 on platform top). Kinematic
  // body now driven by node position to profile offset + velocity set
  // for friction; caller syncs scene to physics after driveAt.
  driveAt(simTimeSec: number): { profileVel: number; offset: number } {
    if (!this.profile || !this.spec) return { profileVel: 0, offset: 0 };
    const { velocity, offset } = this.profile.at(simTimeSec);
    const v = this.spec.axis === 'x'
      ? new Vec3(velocity, 0, 0) : new Vec3(0, velocity, 0);
    this.rb.setLinearVelocity(v);
    const p = this.origin.clone();
    if (this.spec.axis === 'x') p.x += offset; else p.y += offset;
    this.node.setPosition(p);
    return { profileVel: velocity, offset };
  }
  expectedOffset(simTimeSec: number): number {
    return this.profile ? this.profile.at(simTimeSec).offset : 0;
  }
}
