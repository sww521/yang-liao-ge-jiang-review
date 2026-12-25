import { _decorator, Component, PhysicsSystem, RigidBody, Vec3, geometry, Node, BoxCollider } from 'cc';
import { BulletPhysicsPort } from './BulletPhysicsPort';
const { ccclass } = _decorator;
// E3-TEST probe: creates isolated test bodies at runtime, verifies real Bullet
@ccclass('E3BulletProbe')
export class E3BulletProbe extends Component {
  start(){
    const runId='E3-'+Date.now(); const log=(...a:any[])=>console.log('[E3]',runId,...a);
    const ps:any=PhysicsSystem.instance;
    log('engineId',ps?.physicsEngineId,'auto',ps?.autoSimulation,'fixed',ps?.fixedTimeStep,'world',ps?.physicsWorld?.constructor?.name);
    const results:any[]=[]; const check=(n:string,c:boolean)=>{results.push([n,c]);log('check',n,c?'PASS':'FAIL');}; check('bullet',ps?.physicsEngineId==='bullet'); check('auto',ps?.autoSimulation===true); check('fixed',Math.abs((ps?.fixedTimeStep||0)-1/60)<0.001); let enter=0,exit=0;
    // isolated test bodies (not production sheep root)
    const ground=new Node('E3Ground'); ground.setWorldPosition(0,-0.5,0);
    const gc=ground.addComponent(BoxCollider); gc.size=new Vec3(20,1,20); this.node.parent?.addChild(ground);
    const body=new Node('E3Body'); body.setWorldPosition(0,2,0);
    const bc=body.addComponent(BoxCollider); bc.size=new Vec3(1,1,1);
    const rb=body.addComponent(RigidBody); rb.mass=1; this.node.parent?.addChild(body);
    log('bodies-created',body.name,ground.name);
    bc.on('onCollisionEnter',(e:any)=>{enter++;log('collision-enter',e?.otherCollider?.node?.name);});
    bc.on('onCollisionExit',(e:any)=>{exit++;log('collision-exit',e?.otherCollider?.node?.name);});
    const v=new Vec3(); rb.getLinearVelocity(v); log('vel-before',v.x,v.y,v.z);
    rb.setLinearVelocity(new Vec3(2,0,0)); rb.setAngularVelocity(new Vec3(0,3,0));
    const v2=new Vec3(); rb.getLinearVelocity(v2); log('vel-after-write',v2.x,v2.y,v2.z);
    const rayAt=(x:number,z:number)=>{const r=new geometry.Ray(x,5,z,0,-1,0);const hit=ps.raycastClosest(r,0xffffffff,20,false);return hit?ps.raycastClosestResult?.collider?.node?.name:'none';};
    log('raycast-initial',rayAt(0,0)); check('raycast-initial-body',rayAt(0,0)==='E3Body');
    this.scheduleOnce(()=>{
      log('pos-after-step',body.worldPosition.x,body.worldPosition.y,body.worldPosition.z);
      log('raycast-new',rayAt(body.worldPosition.x,body.worldPosition.z),'raycast-old',rayAt(0,0));
      // RESET via BulletPhysicsPort
      const port=new BulletPhysicsPort(body as any,rb as any,()=>{});
      const res=(port as any).hardReset? (port as any).hardReset({x:0,y:2,z:0}) : null;
      log('reset-result',JSON.stringify(res));
      const v3=new Vec3(); rb.getLinearVelocity(v3); const av=new Vec3(); rb.getAngularVelocity(av); log('vel-after-reset',v3.x,v3.y,v3.z,'angvel',av.x,av.y,av.z);
      ps.syncSceneToPhysics(); log('raycast-after-reset',rayAt(0,0));
      log('DONE');
    },1.5);
    this.scheduleOnce(()=>{ body.setWorldPosition(0,4,0); ps.syncSceneToPhysics(); log('lifted-for-exit'); },2.5);
    this.scheduleOnce(()=>{ check('collision-enter',enter>=1); check('collision-exit',exit>=1); log('E3-RESULT',results.every((r:any)=>r[1])?'PASS':'FAIL',JSON.stringify(results)); },3.5);
  }
}
