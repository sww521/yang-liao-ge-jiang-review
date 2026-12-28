import fs from 'node:fs';
const src=fs.readFileSync(new URL('../../../formal-top-hit-burst-001/assets/scripts/d1/BulletPhysicsPort.ts',import.meta.url),'utf8');
const start=src.indexOf('export function readBulletTransform');
const end=src.indexOf('\nexport class BulletPhysicsPort');
const code=src.slice(start,end).replace(/export function/g,'function').replace(/:any/g,'').replace('btOverride?','btOverride').replace(/ as any/g,'').replace('a[]','a').replace(/:number/g,'');
const {readBulletTransform,verifyFixtureReset}=new Function(code+';return {readBulletTransform,verifyFixtureReset};')();
let pass=0,fail=0; const ok=(n,c)=>{console.log((c?'PASS ':'FAIL ')+n);c?pass++:fail++;};
const home={x:2,y:0.51,z:-1},homeRot={x:0,y:0,z:0,w:1},zero={x:0,y:0,z:0};
// A bullet position unavailable, node correct -> fail
ok('A bullet pos unavailable fails',verifyFixtureReset({error:'bullet-transform-unreadable'},home,homeRot,zero,zero).ok===false);
// B bullet rotation unavailable -> fail
ok('B bullet rot unavailable fails',verifyFixtureReset({position:home},home,homeRot,zero,zero).ok===false);
// C position mismatch
ok('C pos mismatch fails',verifyFixtureReset({position:{x:3,y:0.51,z:-1},rotation:homeRot},home,homeRot,zero,zero).ok===false);
// D rotation mismatch
ok('D rot mismatch fails',verifyFixtureReset({position:home,rotation:{x:0,y:1,z:0,w:0}},home,homeRot,zero,zero).ok===false);
// E/F velocities
ok('E lin vel fails',verifyFixtureReset({position:home,rotation:homeRot},home,homeRot,{x:1,y:0,z:0},zero).ok===false);
ok('F ang vel fails',verifyFixtureReset({position:home,rotation:homeRot},home,homeRot,zero,{x:0,y:2,z:0}).ok===false);
// G any of three fails -> overall fail
const three=[{position:home,rotation:homeRot},{position:home,rotation:homeRot},{error:'x'}];
ok('G one of three fails overall',three.every(bt=>verifyFixtureReset(bt,home,homeRot,zero,zero).ok)===false);
// H all correct -> pass
ok('H all correct passes',verifyFixtureReset({position:home,rotation:homeRot},home,homeRot,zero,zero).ok===true);
// readBulletTransform basis layout: identity basis + origin at transform+48
const heap=new Float32Array(256); const T=64; // byte ptr, float idx16
heap[16]=1;heap[21]=1;heap[26]=1; heap[28]=2;heap[29]=0.51;heap[30]=-1;
const bt={CollisionObject_getWorldTransform:()=>T,HEAPF32:heap};
const st=readBulletTransform({body:{impl:123}},bt);
ok('I basis layout pos+rot read',!!st.position&&st.position.x===2&&Math.abs(st.rotation.w-1)<1e-6);
ok('J impl invalid fail-closed',readBulletTransform({body:{impl:0}},bt).error==='impl-invalid');
console.log(`RESULT pass=${pass} fail=${fail}`); process.exit(fail?1:0);
