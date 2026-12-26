import { register } from 'node:module';
register('data:text/javascript,'+encodeURIComponent(`
export async function resolve(spec,ctx,next){
  if((spec.startsWith('./')||spec.startsWith('../'))&&!spec.endsWith('.ts')){try{return await next(spec+'.ts',ctx);}catch(e){}}
  return next(spec,ctx);}`));
const { ActionManager, validateActionParams } = await import('../assets/scripts/d1/ActionManager.ts');
const { MotionSystem } = await import('../assets/scripts/d1/MotionSystem.ts');
const { ProductionInputAdapter } = await import('../assets/scripts/d1/ProductionInputAdapter.ts');
const { createProductionConfig, requireTopHitConfig } = await import('../assets/scripts/production/ProductionConfig.ts');
let pass=0,fail=0; const ok=(n,c)=>{c?pass++:fail++;console.log((c?'PASS':'FAIL'),n)};
const params={qiMax:100,qiInitial:30,topHitEnabled:true,topHitGains:[8,7.5,7,6.5,6,5.5],gainFloor:5,burstCost:60,lightDirDotExclusive:0,mediumDirDotMin:0.5,mediumSpeedMin:3.0,braceDrainPerSec:10,cooldownMs:650,burstMs:320,recoverMs:400,moveSpeed:3.2,jumpVel:6.5,burstSpeed:8};
ok('R1 valid params',validateActionParams(params).cooldownMs===650);
for(const [n,bad] of [['missing',null],['testOnly',{...params,testOnly:true}],['nan',{...params,qiMax:NaN}]]){
 let threw=false; try{new ActionManager(bad)}catch{threw=true} ok('R1 reject '+n,threw);}
const cfg=createProductionConfig({source:'production',version:'step5-1',topHit:{cooldownMs:650,gains:[8,7.5,7,6.5,6,5.5],gainFloor:5,qiInitial:30,qiCap:100,burstCost:60,braceDrainPerSec:10,lightDirDotExclusive:0,mediumDirDotMin:0.5,mediumSpeedMin:3.0}});
ok('config gate pass',requireTopHitConfig(cfg).qiCap===100);
let threw=false; try{requireTopHitConfig(createProductionConfig({source:'production',version:'x',topHit:null}))}catch{threw=true}
ok('config gate blocks unconfigured',threw);
threw=false; try{createProductionConfig({source:'test',version:'x',topHit:null})}catch{threw=true}
ok('config gate rejects test source',threw);
const sys=new MotionSystem({viewport:{w:1280,h:720},actionParams:params});
ok('unique am',sys.am instanceof ActionManager&&sys.am.qi===30);
const log=()=>{}; const ad=new ProductionInputAdapter(log,{toInput:(x,y)=>({x,y}),nowMs:()=>0});
ad.bind(sys);
ok('adapter not-ready rejects',ad.pointerBegin('touch0',200,500,0).ok===false);
ad.ready=true;
const em={on(){},off(){}}; const types={TOUCH_START:'a',TOUCH_MOVE:'b',TOUCH_END:'c',TOUCH_CANCEL:'d',MOUSE_DOWN:'e',MOUSE_MOVE:'f',MOUSE_UP:'g',KEY_DOWN:'h',KEY_UP:'i',EVENT_HIDE:'j',EVENT_SHOW:'k'};
ad.attach(em,em,types); ok('unique listener count',ad.registrationCount===9);
threw=false; try{ad.attach(em,em,types)}catch{threw=true} ok('duplicate attach rejected',threw);
ad.detach(); ok('detach clears',ad.registrationCount===0);
// burst insufficient + cooldown semantics
sys.am.qi=0; ok('burst insufficient-qi',sys.am.requestBurst(1,1000).reason==='insufficient-qi');
sys.am.qi=80; sys.am.setMoveVector(1,0); ok('burst ok',sys.am.requestBurst(2,2000).ok===true&&sys.am.qi===20);
// safeStop
sys.onFocusLost('hide'); ok('safeStop',sys.am.mode==='safeStop'&&sys.am.move.x===0);
console.log(`TOTAL ${pass}/${pass+fail}`); process.exit(fail?1:0);
