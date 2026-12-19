// Kinematic platform: fixed trapezoidal trajectory, velocity-driven.
// Each physics step the owner sets the platform rigidbody linear velocity
// from the profile (continuous motion, never teleport position sets).
// Whether Bullet honours kinematic velocity + rider friction is
// UNVERIFIED until E3 (see ApiProbe). Position is read back every step
// and differential velocity recorded against the profile.
import { Node, Vec3, RigidBody, BoxCollider, ERigidBodyType } from 'cc';
import { PlatformProfile, PlatformSpec } from './PlatformProfile';

export type PlatformDriveMode = 'base' | 'velonly' | 'posonly' | 'syncfirst' | 'vel2x';
export class KinematicPlatform {
  node: Node; rb: RigidBody;
  // L1-R3 single-variable probe: drive mode only, profile/params frozen.
  driveMode: PlatformDriveMode = 'base';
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
  // R5 isolated reset entry (report25 6.1): caller must have separated
  // the character (>=0.50m gate recorded) before this teleport, so the
  // kinematic pseudo-velocity has no contact surface to inject into.
  // Effectiveness UNVERIFIED until E3; drive/profile unchanged.
  configureIsolated(spec: PlatformSpec, origin: Vec3): void {
    this.configure(spec, origin);
  }
  // Called once per physics step BEFORE PhysicsSystem.step.
  // Gate round 2: velocity-only drive produced platform travel=0 in
  // E3 (M7 all FAIL, char rested at y=1.05 on platform top). Kinematic
  // body now driven by node position to profile offset + velocity set
  // for friction; caller syncs scene to physics after driveAt.
  // Returns profileVel/offset plus whether caller must syncScene.
  // base: velocity set, then node position, caller syncs (R2 behaviour).
  // velonly: velocity only, no position set, no sync.
  // posonly: position set with velocity zeroed, caller syncs.
  // syncfirst: position set, caller syncs, THEN velocity set (caller
  //   invokes applyVelocityAfterSync after syncSceneToPhysics).
  // vel2x: base but velocity doubled (velocity-contribution probe).
  driveAt(simTimeSec: number): { profileVel: number; offset: number; sync: boolean } {
    if (!this.profile || !this.spec) return { profileVel: 0, offset: 0, sync: false };
    const { velocity, offset } = this.profile.at(simTimeSec);
    const vel = this.driveMode === 'posonly' ? 0
      : this.driveMode === 'vel2x' ? velocity * 2 : velocity;
    const v = this.spec.axis === 'x' ? new Vec3(vel, 0, 0) : new Vec3(0, vel, 0);
    if (this.driveMode !== 'syncfirst') this.rb.setLinearVelocity(v);
    if (this.driveMode !== 'velonly') {
      const p = this.origin.clone();
      if (this.spec.axis === 'x') p.x += offset; else p.y += offset;
      this.node.setPosition(p);
    }
    return { profileVel: velocity, offset, sync: this.driveMode !== 'velonly' };
  }
  applyVelocityAfterSync(simTimeSec: number): void {
    if (!this.profile || !this.spec || this.driveMode !== 'syncfirst') return;
    const { velocity } = this.profile.at(simTimeSec);
    this.rb.setLinearVelocity(this.spec.axis === 'x'
      ? new Vec3(velocity, 0, 0) : new Vec3(0, velocity, 0));
  }
  expectedOffset(simTimeSec: number): number {
    return this.profile ? this.profile.at(simTimeSec).offset : 0;
  }
}
