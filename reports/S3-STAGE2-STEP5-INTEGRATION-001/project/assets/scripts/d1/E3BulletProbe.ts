import { _decorator, Component, PhysicsSystem, RigidBody, Vec3, geometry, director, find } from 'cc';
const { ccclass } = _decorator;
// E3-TEST probe: real Bullet verification, no production params
@ccclass('E3BulletProbe')
export class E3BulletProbe extends Component {
  start(){
    const runId='E3-'+Date.now(); console.log('[E3] runId',runId);
    const ps:any=PhysicsSystem.instance;
    console.log('[E3] engineId=',ps?.physicsEngineId,'backend=',ps?.physicsWorld?.constructor?.name,'auto=',ps?.autoSimulation,'fixed=',ps?.fixedTimeStep);
    let rb=this.node.getComponent(RigidBody); if(!rb){const all=director.getScene()?.children||[]; for(const n of all){rb=n.getComponent(RigidBody)||n.children?.map((c:any)=>c.getComponent(RigidBody)).find(Boolean); if(rb)break;}}
    const col:any=this.node.getComponent('cc.Collider')||this.node.components?.find((c:any)=>c.on);
    try{col?.on('onCollisionEnter',(e:any)=>console.log('[E3] collision-enter',e?.otherCollider?.node?.name));col?.on('onCollisionExit',(e:any)=>console.log('[E3] collision-exit',e?.otherCollider?.node?.name));}catch(e){}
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
