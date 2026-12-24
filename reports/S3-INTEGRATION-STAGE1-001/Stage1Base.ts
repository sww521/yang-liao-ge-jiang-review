import { _decorator, Component, Node, Vec3, primitives, utils, MeshRenderer, Material, Color, RigidBody, BoxCollider, PhysicsSystem, ERigidBodyType, input, Input, KeyCode, EventKeyboard } from 'cc';
const { ccclass } = _decorator;
// PhysicsRoot: Bullet writes transform. VisualRoot: visual only, never writes PhysicsRoot.
@ccclass('Stage1Base')
export class Stage1Base extends Component {
  private generation = 1;
  private bodies: RigidBody[] = []; private colliders: BoxCollider[] = []; private alive = true;
  private registerCallbacks(){ const gen=this.generation; this.colliders.forEach(c=>{ c.off('onCollisionEnter',undefined,this); c.on('onCollisionEnter',(e:any)=>{ if(!this.alive||gen!==this.generation) return; console.log(`[S3S1] COLLISION-ENTER gen=${gen}`); },this); }); }
  start() {
    const ps:any = PhysicsSystem.instance;
    console.log(`[S3S1] engine=3.8.6 init=${!!ps} world=${!!ps?.physicsWorld} backend=${ps?.physicsWorld?.constructor?.name} fixed=${ps?.fixedTimeStep} auto=${ps?.enable}`);
    this.makeBox('Ground', new Vec3(0,-0.5,0), new Vec3(20,1,20), new Color(90,160,90,255), ERigidBodyType.STATIC);
    this.makeBox('Obstacle', new Vec3(2,0.5,0), new Vec3(1,1,1), new Color(160,160,160,255), ERigidBodyType.STATIC);
    const player = this.makeBox('PlayerPhysicsRoot', new Vec3(-2,2,0), new Vec3(0.8,0.8,0.8), new Color(255,220,120,255), ERigidBodyType.DYNAMIC);
    const crate = this.makeBox('CrateProxy', new Vec3(0,3,0), new Vec3(1,1,1), new Color(255,80,80,255), ERigidBodyType.DYNAMIC);
    this.colliders=[player,crate].map(n=>n.getComponent(BoxCollider)!); this.registerCallbacks();
    input.on(Input.EventType.KEY_DOWN,this.onKeyDown,this);
    console.log('[S3S1] READY press R reset');
  }
  private makeBox(name:string,pos:Vec3,size:Vec3,color:Color,type:ERigidBodyType){
    const root=new Node(name); root.setPosition(pos); this.node.addChild(root);
    const visual=new Node('VisualRoot'); root.addChild(visual);
    const mr=visual.addComponent(MeshRenderer); mr.mesh=utils.createMesh(primitives.box({width:size.x,height:size.y,length:size.z}));
    const mat=new Material(); mat.initialize({effectName:'builtin-standard'}); mat.setProperty('mainColor',color); mr.material=mat;
    const rb=root.addComponent(RigidBody); rb.type=type; rb.mass=type===ERigidBodyType.DYNAMIC?1:0;
    const col=root.addComponent(BoxCollider); col.size=size;
    if(type===ERigidBodyType.DYNAMIC) this.bodies.push(rb);
    return root;
  }
  private onKeyDown(e:EventKeyboard){ if(e.keyCode===KeyCode.KEY_R) this.reset(); }
  onDestroy(){ this.alive=false; input.off(Input.EventType.KEY_DOWN,this.onKeyDown,this); this.colliders.forEach(c=>c.off('onCollisionEnter',undefined,this)); this.bodies.length=0; this.colliders.length=0; this.generation++; }
  reset(){
    this.generation++;
    this.bodies.forEach(rb=>{ rb.setLinearVelocity(new Vec3(0,0,0)); rb.setAngularVelocity(new Vec3(0,0,0)); rb.wakeUp(); });
    this.registerCallbacks(); console.log(`[S3S1] RESET-DONE gen=${this.generation} velocities-cleared callbacks-reregistered`);
  }
}
