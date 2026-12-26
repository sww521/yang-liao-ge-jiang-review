import { register } from 'node:module';
register('data:text/javascript,'+encodeURIComponent(`
export async function resolve(spec,ctx,next){
  if((spec.startsWith('./')||spec.startsWith('../'))&&!spec.endsWith('.ts')){try{return await next(spec+'.ts',ctx);}catch(e){}}
  return next(spec,ctx);}`));
const { MotionSystem } = await import('../assets/scripts/d1/MotionSystem.ts');
const { ProductionInputAdapter } = await import('../assets/scripts/d1/ProductionInputAdapter.ts');
let pass=0,fail=0; const ok=(n,c)=>{c?pass++:fail++;console.log((c?'PASS':'FAIL'),n)};
const params={qiMax:100,qiInitial:80,topHitEnabled:true,topHitGains:[8,7.5,7,6.5,6,5.5],gainFloor:5,burstCost:60,lightDirDotExclusive:0,mediumDirDotMin:0.5,mediumSpeedMin:3.0,braceDrainPerSec:10,cooldownMs:650,burstMs:320,recoverMs:400,moveSpeed:3.2,jumpVel:6.5,burstSpeed:8};
const s=new MotionSystem({viewport:{w:1280,h:720},actionParams:params});
const ad=new ProductionInputAdapter(()=>{},{toInput:(x,y)=>({x,y}),nowMs:()=>0});
ad.bind(s); ad.ready=true;
s.onPhysicsFault=()=>{ad.ready=false;ad.clearTouches();};
s.physics.applyCommand=()=>[{type:'physics-read-failed'}];
s.step(16,1000);
ok('fault latched',s.physicsFault===true&&ad.ready===false);
ad.onShow();
ok('EVENT_SHOW does not clear fault',s.physicsFault===true&&ad.ready===false&&s.am.mode==='safeStop');
const rr=ad.pointerBegin('touch1',200,550,0);
ok('new input rejected',rr.ok===false);
const r=s.reset('full');
ok('successful reset clears fault',r.ok===true&&s.physicsFault===false);
console.log(`TOTAL ${pass}/${pass+fail}`); process.exit(fail?1:0);
