// Creator/Bullet API capability probe. Static stage only RECORDS what the
// code will check at runtime; every capability stays UNVERIFIED until
// this probe actually runs in Creator 3.8.6 + Bullet (E3, not authorized
// in the coding task). No capability is assumed from documentation alone.
import { PhysicsSystem, RigidBody, ERigidBodyType } from 'cc';

export function runApiProbe(rb: RigidBody): string[] {
  const out: string[] = [];
  const ps: any = PhysicsSystem.instance;
  const has = (o: any, k: string): string => typeof o?.[k];
  out.push(`[API-PROBE] PhysicsSystem.instance=${!!ps} step=${has(ps, 'step')} ` +
    `raycastClosest=${has(ps, 'raycastClosest')} autoSimulation=${ps?.autoSimulation} ` +
    `fixedTimeStep=${ps?.fixedTimeStep} maxSubSteps=${ps?.maxSubSteps}`);
  out.push(`[API-PROBE] RigidBody setLinearVelocity=${has(rb, 'setLinearVelocity')} ` +
    `getLinearVelocity=${has(rb, 'getLinearVelocity')} applyForce=${has(rb, 'applyForce')} ` +
    `applyImpulse=${has(rb, 'applyImpulse')} setKinematicTarget=${has(rb, 'setKinematicTarget')} ` +
    `clearForces=${has(rb, 'clearForces')}`);
  out.push(`[API-PROBE] ERigidBodyType STATIC=${ERigidBodyType.STATIC} ` +
    `DYNAMIC=${ERigidBodyType.DYNAMIC} KINEMATIC=${ERigidBodyType.KINEMATIC}`);
  out.push('[API-PROBE] penetration-depth-via-contact-callback=UNVERIFIED ' +
    '(geometric method is primary, plan 03)');
  out.push('[API-PROBE] kinematic-velocity-drive=UNVERIFIED ' +
    '(platform uses setLinearVelocity per physics step; E3 must confirm ' +
    'Bullet honours it and carries the rider; teleport is forbidden)');
  out.push('[API-PROBE] manual PhysicsSystem.step=UNVERIFIED ' +
    '(fixture disables autoSimulation and steps manually for exact ' +
    'physicsStep/renderFrame accounting; E3 must confirm equivalence)');
  return out;
}
