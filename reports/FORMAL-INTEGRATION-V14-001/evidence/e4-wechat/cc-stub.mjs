// Minimal 'cc' engine-surface stub for Node behavior tests (006 B项).
// It provides ONLY engine classes/APIs; all production logic under
// test (ProductionAssembly/E4Assembly/BuildGate/DiagnosticEntry/
// LogBuffer) is the real repository code.
export class Vec3{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z;}
  clone(){return new Vec3(this.x,this.y,this.z);}}
export class Color{constructor(r=0,g=0,b=0,a=255){this.r=r;this.g=g;this.b=b;this.a=a;}}
export class Component{node=null;}
let nodeSeq=0;
export class Node{
  constructor(name=''){this.name=name;this.uuid='stub-node-'+(++nodeSeq);
    this.children=[];this.parent=null;this.components=[];this.layer=0;
    this.pos={x:0,y:0,z:0};}
  addChild(c){c.parent=this;this.children.push(c);}
  getChildByName(n){return this.children.find(c=>c.name===n)??null;}
  addComponent(cls){const c=new cls();c.node=this;this.components.push(c);return c;}
  getComponent(cls){return this.components.find(c=>c instanceof cls)??null;}
  getComponentInChildren(cls){for(const c of this.children){
    const hit=c.getComponent(cls)??c.getComponentInChildren(cls);if(hit)return hit;}return null;}
  setPosition(x,y,z){this.pos={x,y,z};}
  setScale(){} setRotationFromEuler(){}
}
export class UITransform extends Component{
  setContentSize(){} setAnchorPoint(){}
  convertToNodeSpaceAR(v){return {x:v.x-this.node.pos.x,y:v.y-this.node.pos.y,z:0};}}
export class Graphics extends Component{circle(){}fill(){}stroke(){}roundRect(){}}
export class Label extends Component{}
export class Canvas extends Component{}
export class Camera extends Component{
  static ProjectionType={ORTHO:0};static ClearFlag={DEPTH_ONLY:1,SOLID_COLOR:2};}
export class DirectionalLight extends Component{}
export class MeshRenderer extends Component{setMaterial(){}}
export class Material{initialize(){this.passes=[{localSetLayout:1}];}setProperty(){}}
export class PhysicsMaterial{}
export class BoxCollider extends Component{setGroup(){}setMask(){}on(){}}
export class CapsuleCollider extends Component{setGroup(){}setMask(){}on(){}}
export class RigidBody extends Component{
  getLinearVelocity(v){v.x=0;v.y=0;v.z=0;}
  setLinearVelocity(){} getAngularVelocity(v){v.x=0;v.y=0;v.z=0;}
  setAngularVelocity(){} wakeUp(){} clearForces(){}}
class BulletWorld{}
export class PhysicsSystem{static instance={physicsWorld:new BulletWorld()};}
export const ERigidBodyType={STATIC:0,DYNAMIC:1};
export const Layers={Enum:{DEFAULT:1,UI_2D:2}};
export const view={getVisibleSize:()=>({width:1280,height:720})};
// 007: engine input/game are real event emitters (as in Cocos), so
// ProductionAssembly.onLoad -> adapter.attach registrations are the
// actual dispatch path tests emit through. No production logic here.
export class Emitter{
  constructor(){this.handlers=new Map();}
  on(type,cb,target){const a=this.handlers.get(type)??[];
    a.push({cb,target});this.handlers.set(type,a);}
  off(type,cb,target){const a=this.handlers.get(type)??[];
    this.handlers.set(type,a.filter(h=>h.cb!==cb||(target!==undefined&&h.target!==target)));}
  emit(type,event){let n=0;for(const h of [...(this.handlers.get(type)??[])]){
    h.cb.call(h.target,event);n++;}return n;}
  listenerCount(type){return (this.handlers.get(type)??[]).length;}
}
export const input=new Emitter();
export const Input={EventType:{TOUCH_START:'touch-start',TOUCH_MOVE:'touch-move',
  TOUCH_END:'touch-end',TOUCH_CANCEL:'touch-cancel',MOUSE_DOWN:'mouse-down',
  MOUSE_MOVE:'mouse-move',MOUSE_UP:'mouse-up',KEY_DOWN:'key-down',KEY_UP:'key-up'}};
export const KeyCode={KEY_W:87,KEY_A:65,KEY_S:83,KEY_D:68,KEY_T:84,KEY_R:82,KEY_F:70,
  ARROW_LEFT:37,ARROW_UP:38,ARROW_RIGHT:39,ARROW_DOWN:40,SPACE:32,
  SHIFT_LEFT:16,SHIFT_RIGHT:17};
export const VERSION='3.8.6-cc-stub';
export const utils={MeshUtils:{createMesh:()=>({})}};
export class Prefab{} export class AnimationClip{}
export class SkeletalAnimation extends Component{}
export class Animation extends Component{}
export class EventKeyboard{}
export const resources={load:(path,type,cb)=>cb(new Error('cc-stub-no-asset'),null)};
export const instantiate=(p)=>new Node('instantiated');
export const game=new Emitter();
export const Game={EVENT_HIDE:'game-hide',EVENT_SHOW:'game-show'};
export const _decorator={ccclass:()=>(cls)=>cls,property:()=>(t,k)=>{}};
