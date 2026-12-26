import { register } from 'node:module';
register('data:text/javascript,'+encodeURIComponent(`
export async function resolve(spec,ctx,next){
  if((spec.startsWith('./')||spec.startsWith('../'))&&!spec.endsWith('.ts')){try{return await next(spec+'.ts',ctx);}catch(e){}}
  return next(spec,ctx);}`));
const { MotionSystem } = await import('../assets/scripts/d1/MotionSystem.ts');
const { ProductionInputAdapter } = await import('../assets/scripts/d1/ProductionInputAdapter.ts');
const { createProductionConfig, requireTopHitConfig } = await import('../assets/scripts/production/ProductionConfig.ts');
import fs from 'node:fs';
let pass=0,fail=0; const ok=(n,c)=>{c?pass++:fail++;console.log((c?'PASS':'FAIL'),n)};
const params={qiMax:100,qiInitial:30,topHitEnabled:true,topHitGains:[8,7.5,7,6.5,6,5.5],gainFloor:5,burstCost:60,lightDirDotExclusive:0,mediumDirDotMin:0.5,mediumSpeedMin:3.0,braceDrainPerSec:10,cooldownMs:650,burstMs:320,recoverMs:400,moveSpeed:3.2,jumpVel:6.5,burstSpeed:8};
// R1 OPEN-14 unconfigured blocked
let threw=false; try{requireTopHitConfig(createProductionConfig({source:'production',version:'step5-1',topHit:null}))}catch{threw=true}
ok('R1 OPEN-14 blocked',threw);
const asm=fs.readFileSync(new URL('../assets/scripts/d1/ProductionAssembly.ts',import.meta.url),'utf8');
ok('R1 assembly topHit null',asm.includes('topHit:null')&&!asm.includes('gains:[8]'));
// R2 no direct injection in production. Keyboard is a real desktop input
// channel (user rule 2026-12-25: preview packs keep WASD, mouse is single
// point) routed through the same ready gate + ActionManager requests;
// robot/direct injection entry points remain banned.
const adSrc=fs.readFileSync(new URL('../assets/scripts/d1/ProductionInputAdapter.ts',import.meta.url),'utf8');
ok('R2 no direct*',!/(directBegin|directMove|directEnd)/.test(adSrc+asm));
// TOUCH_CANCEL real trigger releases joystick+brace
const sys=new MotionSystem({viewport:{w:1280,h:720},actionParams:params});
const ad=new ProductionInputAdapter(()=>{},{toInput:(x,y)=>({x,y}),nowMs:()=>0});
ad.bind(sys); ad.ready=true;
const cbs={}; const em={on:(t,cb)=>cbs[t]=cb,off:()=>{}};
ad.attach(em,em,{TOUCH_START:'ts',TOUCH_MOVE:'tm',TOUCH_END:'te',TOUCH_CANCEL:'tc',MOUSE_DOWN:'md',MOUSE_MOVE:'mm',MOUSE_UP:'mu',EVENT_HIDE:'eh',EVENT_SHOW:'es'});
const ev=(id,x,y)=>({getID:()=>id,getUILocation:()=>({x,y}),getButton:()=>0});
cbs.ts(ev(1,200,550)); cbs.tm(ev(1,260,550));
ok('joystick active',sys.input.activeCount>0);
cbs.tc(ev(1,260,550));
ok('TOUCH_CANCEL releases',sys.input.activeCount===0&&sys.am.move.x===0);
// R3 reset success + failure injection
sys.am.qi=77; const r1=sys.reset('full'); ok('RESET success',r1.ok===true);
sys.am.qi=55; const qiBefore=sys.am.qi;
sys.physics.hardReset=()=>({syncOk:false});
const r2=sys.reset('full');
ok('RESET sync fail returns ok:false',r2.ok===false&&r2.reason.includes('physics-sync'));
ok('RESET fail rollback qi',sys.am.qi===qiBefore);
ok('RESET fail safeStop',sys.am.mode==='safeStop');
console.log(`TOTAL ${pass}/${pass+fail}`); process.exit(fail?1:0);
