import { register } from 'node:module';
register('data:text/javascript,'+encodeURIComponent(`
export async function resolve(spec,ctx,next){
  if((spec.startsWith('./')||spec.startsWith('../'))&&!spec.endsWith('.ts')){try{return await next(spec+'.ts',ctx);}catch(e){}}
  return next(spec,ctx);}`));
const { MotionSystem } = await import('../assets/scripts/d1/MotionSystem.ts');
let pass=0,fail=0; const ok=(n,c)=>{c?pass++:fail++;console.log((c?'PASS':'FAIL'),n)};
const params={qiMax:100,qiInitial:80,topHitEnabled:true,topHitGains:[8,7.5,7,6.5,6,5.5],gainFloor:5,burstCost:60,lightDirDotExclusive:0,mediumDirDotMin:0.5,mediumSpeedMin:3.0,braceDrainPerSec:10,cooldownMs:650,burstMs:320,recoverMs:400,moveSpeed:3.2,jumpVel:6.5,burstSpeed:8};
const s=new MotionSystem({viewport:{w:1280,h:720},actionParams:params});
s.physics.applyCommand=()=>[{type:'physics-read-failed'}];
s.am.requestJump(1,1000);
const ev=s.step(16,1016);
ok('physics fail propagates',ev.some(e=>e.type==='physics-read-failed'));
ok('safeStop after fail',s.am.mode==='safeStop',s.am.mode);
ok('no pending impulse left',!s.am.pendingImpulse);
console.log(`TOTAL ${pass}/${pass+fail}`); process.exit(fail?1:0);
