import fs from 'fs';
// Load REAL Stage1Base.ts, strip TS types/imports, inject cc mocks, execute actual class
let src=fs.readFileSync('assets/scripts/Stage1Base.ts','utf8');
src=src.replace(/^import.*$/m,'').replace(/const \{ ccclass \}.*$/m,'')
 .replace(/@ccclass\('Stage1Base'\)/,'').replace('export class Stage1Base extends Component','class Stage1Base')
 .replace(/private /g,'').replace(/: RigidBody\[\]/g,'').replace(/: BoxCollider\[\]/g,'')
 .replace(/\(name:string,pos:Vec3,size:Vec3,color:Color,type:ERigidBodyType\)/,'(name,pos,size,color,type)')
 .replace(/\(e:EventKeyboard\)/,'(e)').replace(/\(e:any\)/,'(e)').replace(/const ps:any/,'const ps')
 .replace(/!;/g,';').replace(/!\)/g,')');
class Vec3{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}}
class Color{constructor(r,g,b,a){}}
class Node{constructor(name){this.name=name;this.children=[];this.comps={}}
 setPosition(){} addChild(c){this.children.push(c)}
 addComponent(T){const c=new T();c.node=this;this.comps[T.name]=c;return c}
 getComponent(T){return this.comps[T.name]}}
class MeshRenderer{} class Material{initialize(){} setProperty(){}}
class RigidBody{setLinearVelocity(v){this.lv=v} setAngularVelocity(v){this.av=v} wakeUp(){}}
class BoxCollider{constructor(){this.handlers=[]} on(ev,fn,t){this.handlers.push(fn)} off(){this.handlers=[]}
 fire(){this.handlers.forEach(f=>f({otherCollider:{node:{name:'Ground'}}}))}}
const input={handlers:[],on(ev,fn,t){this.handlers.push(fn)},off(){this.handlers=[]}};
const Input={EventType:{KEY_DOWN:'kd'}}; const KeyCode={KEY_R:82};
const PhysicsSystem={instance:{physicsWorld:{constructor:{name:'BulletWorld'}},fixedTimeStep:0.0166,enable:true}};
const primitives={box:()=>({})}; const utils={createMesh:()=>({})};
const ERigidBodyType={STATIC:0,DYNAMIC:1};
const logs=[]; const origLog=console.log; console.log=(...a)=>logs.push(a.join(' '));
const Stage1Base=new Function('Vec3','Color','Node','MeshRenderer','Material','RigidBody','BoxCollider','input','Input','KeyCode','PhysicsSystem','primitives','utils','ERigidBodyType',src+';return Stage1Base;')(Vec3,Color,Node,MeshRenderer,Material,RigidBody,BoxCollider,input,Input,KeyCode,PhysicsSystem,primitives,utils,ERigidBodyType);
const comp=new Stage1Base(); comp.node=new Node('root'); comp.start();
console.log=origLog;
let pass=0,fail=0; const chk=(n,c)=>{console.log((c?'PASS ':'FAIL ')+n);c?pass++:fail++};
chk('start registers input listener',input.handlers.length===1);
chk('colliders registered',comp.colliders.every(c=>c.handlers.length===1));
comp.bodies.forEach(b=>{b.lv={x:9};b.av=9}); comp.reset();
chk('A reset clears velocity',comp.bodies.every(b=>b.lv.x===0&&b.av.x===0));
logs.length=0; console.log=(...a)=>logs.push(a.join(' ')); comp.colliders[0].fire(); console.log=origLog;
chk('C current gen callback fires after reset',logs.some(l=>l.includes('COLLISION-ENTER')));
const stale=comp.colliders[0].handlers[0]; comp.reset(); logs.length=0;
console.log=(...a)=>logs.push(a.join(' ')); stale({otherCollider:{node:{name:'G'}}}); console.log=origLog;
chk('D stale callback rejected',!logs.some(l=>l.includes('COLLISION-ENTER')));
comp.reset();comp.reset();
chk('E continuous reset single handler',comp.colliders.every(c=>c.handlers.length===1));
logs.length=0; console.log=(...a)=>logs.push(a.join(' ')); comp.colliders[0].fire(); console.log=origLog;
chk('E2 latest gen callback fires after continuous reset',logs.some(l=>l.includes('COLLISION-ENTER')));
const savedColliders=[...comp.colliders]; const savedCb=savedColliders[0].handlers[0]; comp.onDestroy();
chk('F destroy unregisters input+colliders',input.handlers.length===0&&savedColliders.every(c=>c.handlers.length===0));
logs.length=0; console.log=(...a)=>logs.push(a.join(' ')); savedCb({otherCollider:{node:{name:'G'}}}); console.log=origLog;
chk('F2 old callback silent after destroy',!logs.some(l=>l.includes('COLLISION-ENTER')));
console.log(`E2-component-behavior ${pass}/${pass+fail} (real Stage1Base executed with cc mocks; engine E3 pending)`);
process.exit(fail?1:0);
