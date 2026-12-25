import { _decorator, Component, PhysicsSystem, RigidBody, Vec3, geometry } from 'cc';
const { ccclass } = _decorator;
// E3-TEST probe: real Bullet verification, no production params
@ccclass('E3BulletProbe')
export class E3BulletProbe extends Component {
  start(){
    const ps:any=PhysicsSystem.instance;
    console.log('[E3] backend=',ps?.physicsWorld?.constructor?.name,'auto=',ps?.autoSimulation,'fixed=',ps?.fixedTimeStep);
    const rb=this.node.getComponent(RigidBody);
    if(!rb){console.log('[E3] FAIL no RigidBody');return;}
    const v=new Vec3(); rb.getLinearVelocity(v);
    console.log('[E3] vel-before',v.x,v.y,v.z);
    rb.setLinearVelocity(new Vec3(2,0,0));
    const v2=new Vec3(); rb.getLinearVelocity(v2);
    console.log('[E3] vel-after-write',v2.x,v2.y,v2.z);
    // physics world raycast query independent of Node position
    const ray=new geometry.Ray(0,5,0,0,-1,0);
    const hit=ps.raycastClosest(ray,0xffffffff,20,false);
    console.log('[E3] raycast-hit',hit,ps.raycastClosestResult?.collider?.node?.name);
    this.scheduleOnce(()=>{
      const p=this.node.worldPosition;
      console.log('[E3] pos-after-step',p.x,p.y,p.z);
      rb.setLinearVelocity(new Vec3(0,0,0)); rb.setAngularVelocity(new Vec3(0,0,0));
      this.node.setWorldPosition(0,1,3); ps.syncSceneToPhysics();
      const ray2=new geometry.Ray(0,5,3,0,-1,0);
      console.log('[E3] raycast-after-reset',ps.raycastClosest(ray2,0xffffffff,20,false),ps.raycastClosestResult?.collider?.node?.name);
      console.log('[E3] DONE');
    },1.0);
  }
}
