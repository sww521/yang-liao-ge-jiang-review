import { register } from 'node:module';
register('data:text/javascript,'+encodeURIComponent(`
export async function resolve(spec,ctx,next){
  if((spec.startsWith('./')||spec.startsWith('../'))&&!spec.endsWith('.ts')){try{return await next(spec+'.ts',ctx);}catch(e){}}
  return next(spec,ctx);}`));
const { MotionSystem } = await import('../assets/scripts/d1/MotionSystem.ts');
const { ProductionInputAdapter, ResetGate } = await import('../assets/scripts/d1/ProductionInputAdapter.ts');
let pass=0,fail=0; const ok=(n,c,d='')=>{c?pass++:fail++;console.log((c?'PASS':'FAIL'),n,d)};
const params={qiMax:100,qiInitial:30,topHitEnabled:true,topHitGains:[8,7.5,7,6.5,6,5.5],gainFloor:5,burstCost:60,lightDirDotExclusive:0,mediumDirDotMin:0.5,mediumSpeedMin:3.0,braceDrainPerSec:10,cooldownMs:650,burstMs:320,recoverMs:400,moveSpeed:3.2,jumpVel:6.5,burstSpeed:8};
function world(){const s=new MotionSystem({viewport:{w:1280,h:720},actionParams:params});
 s.physics.position={x:1,y:0.66,z:5}; s.am.qi=55;
 const ad=new ProductionInputAdapter(()=>{},{toInput:(x,y)=>({x,y}),nowMs:()=>0});
 ad.bind(s); ad.ready=true; return {s,ad,gate:new ResetGate(ad)};}
// normal production RESET restores READY
{const {s,ad,gate}=world(); ok('prod reset success READY',gate.run(s,()=>{})===true&&ad.ready===true);}
// sync fail restore ok
{const {s,ad,gate}=world(); let c=0; const orig=s.physics.hardReset.bind(s.physics);
 s.physics.hardReset=(pos,src)=>{c++;if(c===1){s.physics.position={...pos};return{syncOk:false};}return orig(pos,src);};
 ok('prod reset fail READY closed',gate.run(s,()=>{})===false&&ad.ready===false&&s.physics.position.x===1&&s.am.qi===55);
 const rr=ad.pointerBegin('touch1',200,550,0); ok('new input rejected',rr.ok===false);}
// restore also fails
{const {s,ad,gate}=world(); s.physics.hardReset=(pos)=>{s.physics.position={...pos};return{syncOk:false};};
 ok('restore fail READY closed',gate.run(s,()=>{})===false&&ad.ready===false&&s.am.mode==='safeStop');}
// evil exception message getter
{const {s,ad,gate}=world(); let c=0; const orig=s.physics.hardReset.bind(s.physics);
 const evil={}; Object.defineProperty(evil,'message',{get(){throw new Error('evil');}});
 s.physics.hardReset=(pos,src)=>{c++;if(c===1)throw evil;return orig(pos,src);};
 let out; try{out=gate.run(s,()=>{});}catch(e){out='threw';}
 ok('evil exception safe',out===false&&ad.ready===false&&s.am.qi===55);}
console.log(`TOTAL ${pass}/${pass+fail}`); process.exit(fail?1:0);
