import {_decorator,Component,PhysicsSystem,VERSION,Node,MeshRenderer,primitives,Mesh,Vec3,RigidBody,BoxCollider,ERigidBodyType,Material,Color,utils} from 'cc';
const {ccclass}=_decorator;
@ccclass('Stage1Probe')
export class Stage1Probe extends Component{
 start(){
  const ps:any=PhysicsSystem.instance;
  const backend=ps?.physicsWorld?.constructor?.name||'UNKNOWN';console.log(`[STAGE1] engine=${VERSION} init=${!!ps} world=${!!ps?.physicsWorld} config=physics-ammo backend=${backend} basis=constructor.name fixed=${ps?.fixedTimeStep} auto=${ps?.autoSimulation} verdict=${backend==='BulletWorld'?'BULLET':'UNKNOWN'}`);
  const ground=new Node('Ground');ground.setPosition(0,-0.5,0);this.node.addChild(ground);
  const gm=ground.addComponent(MeshRenderer);gm.mesh=utils.createMesh(primitives.box({width:20,height:1,length:20}));
  const gc=ground.addComponent(BoxCollider);gc.size=new Vec3(20,1,20);
  const box=new Node('Box');box.setPosition(0,3,0);this.node.addChild(box);
  const bm=box.addComponent(MeshRenderer);bm.mesh=utils.createMesh(primitives.box({width:1,height:1,length:1}));
  const bc=box.addComponent(BoxCollider);bc.size=new Vec3(1,1,1);
  const rb=box.addComponent(RigidBody);rb.type=ERigidBodyType.DYNAMIC;
  bc.on('onCollisionEnter',()=>console.log('[STAGE1] COLLISION-ENTER box-ground'));
 }
}
