import fs from 'node:fs';
const src=fs.readFileSync(new URL('../../../formal-top-hit-burst-001/assets/scripts/d1/BulletPhysicsPort.ts',import.meta.url),'utf8');
const start=src.indexOf('export function readBulletTransform');
const end=src.indexOf('\nexport class BulletPhysicsPort');
let code=src.slice(start,end).replace(/export function/g,'function').replace(/:any\[\]/g,'').replace(/:any/g,'').replace(/:number/g,'').replace(':boolean','').replace('btOverride?','btOverride').replace(/ as any/g,'');
const {readBulletTransform,verifyFixtureReset,resetFixturesProduction}=new Function(code+';return {readBulletTransform,verifyFixtureReset,resetFixturesProduction};')();
let pass=0,fail=0; const ok=(n,c)=>{console.log((c?'PASS ':'FAIL ')+n);c?pass++:fail++;};
function heapFor(pos,rows){const h=new Float32Array(512);const T=64;
 rows.forEach((r,i)=>{h[16+i*4]=r[0];h[17+i*4]=r[1];h[18+i*4]=r[2];});
 h[28]=pos.x;h[29]=pos.y;h[30]=pos.z;return {CollisionObject_getWorldTransform:()=>T,HEAPF32:h};}
const I=[[1,0,0],[0,1,0],[0,0,1]];
function fixture(name,home,opts={}){const lv=opts.lv??{x:0,y:0,z:0},av=opts.av??{x:0,y:0,z:0};
 return {name,home,homeRot:{x:0,y:0,z:0,w:1},
  node:{worldPosition:{...home},worldRotation:{x:0,y:0,z:0,w:1},setWorldPosition(){},setWorldRotation(){}},
  rb:{body:{impl:opts.impl??123},setLinearVelocity(){},setAngularVelocity(){},wakeUp(){},
    getLinearVelocity(v){Object.assign(v,lv);},getAngularVelocity(v){Object.assign(v,av);}}};}
const homes=[{x:-3.5,y:0.51,z:-1},{x:2,y:0.51,z:-1},{x:-2,y:0.61,z:6}];
function run(fixtures,bt,ps){const logs=[];const r=resetFixturesProduction(fixtures,
 {makeVec:(x,y,z)=>({x,y,z}),physicsSystem:()=>ps===undefined?{syncSceneToPhysics(){}}:ps,log:(t,m)=>logs.push(t+' '+m),bt});
 return {r,logs};}
// all success (bt per fixture differs: use bt that returns each home via impl map)
function btMap(map){return {HEAPF32:null,CollisionObject_getWorldTransform(impl){return impl;},
 get heap(){return null;}};}
// simpler: each fixture impl points into shared heap blocks
function sharedBt(specs){const h=new Float32Array(4096);
 specs.forEach((sp,i)=>{const T=256+i*256,b=T/4;sp.rows.forEach((r,j)=>{h[b+j*4]=r[0];h[b+j*4+1]=r[1];h[b+j*4+2]=r[2];});
  h[b+12]=sp.pos.x;h[b+13]=sp.pos.y;h[b+14]=sp.pos.z;});
 return {CollisionObject_getWorldTransform:(impl)=>impl,HEAPF32:h};}
const impls=[256,512,768];
const mk=(optsList)=>homes.map((h,i)=>fixture('F'+i,h,{impl:impls[i],...(optsList?.[i]??{})}));
const good=sharedBt(homes.map(pos=>({pos,rows:I})));
ok('1 three fixtures success',run(mk(),good).r===true);
ok('2 one pos mismatch fails',run(mk(),sharedBt([{pos:homes[0],rows:I},{pos:{x:9,y:0.51,z:-1},rows:I},{pos:homes[2],rows:I}])).r===false);
const rotY90=[[0,0,-1],[0,1,0],[1,0,0]];
ok('3 one rot mismatch fails',run(mk(),sharedBt([{pos:homes[0],rows:I},{pos:homes[1],rows:rotY90},{pos:homes[2],rows:I}])).r===false);
ok('4 binding missing fails',run(mk(),null).r===false);
ok('5 impl invalid fails',run(mk([{impl:0},{impl:0},{impl:0}]),good).r===false);
ok('6 sync missing fails',run(mk(),good,null).r===false);
ok('7 sync throws fails',run(mk(),good,{syncSceneToPhysics(){throw new Error('x');}}).r===false);
ok('8 lin vel nonzero fails',run(mk([null,{lv:{x:1,y:0,z:0}},null]),good).r===false);
ok('9 ang vel nonzero fails',run(mk([null,null,{av:{x:0,y:2,z:0}}]),good).r===false);
// rotation conversions 90/180
const st90=readBulletTransform({body:{impl:256}},sharedBt([{pos:homes[0],rows:rotY90}]));
ok('10 rot90 quaternion',Math.abs(Math.abs(st90.rotation.y)-Math.SQRT1_2)<1e-6&&Math.abs(Math.abs(st90.rotation.w)-Math.SQRT1_2)<1e-6);
const rotY180=[[-1,0,0],[0,1,0],[0,0,-1]];
const st180=readBulletTransform({body:{impl:256}},sharedBt([{pos:homes[0],rows:rotY180}]));
ok('11 rot180 quaternion',Math.abs(Math.abs(st180.rotation.y)-1)<1e-6);
// impl fallback: first impl garbage (zero basis), sharedBody impl valid
const fb=fixture('FB',homes[0],{impl:1024}); fb.rb.body.sharedBody={impl:256};
ok('12 impl fallback valid',run([fb],sharedBt([{pos:homes[0],rows:I}])).r===true);
ok('13 all impl unavailable fails',readBulletTransform({body:{impl:1024}},sharedBt([{pos:homes[0],rows:I}])).error!==undefined);
console.log(`RESULT pass=${pass} fail=${fail}`);process.exit(fail?1:0);
