import { register } from 'node:module';
register('data:text/javascript,'+encodeURIComponent(`
export async function resolve(spec,ctx,next){
  if((spec.startsWith('./')||spec.startsWith('../'))&&!spec.endsWith('.ts')){try{return await next(spec+'.ts',ctx);}catch(e){}}
  return next(spec,ctx);}`));
const { MotionSystem } = await import('../assets/scripts/d1/MotionSystem.ts');
const { ProductionInputAdapter } = await import('../assets/scripts/d1/ProductionInputAdapter.ts');
let pass=0,fail=0; const ok=(n,c,d='')=>{c?pass++:fail++;console.log((c?'PASS':'FAIL'),n,d)};
const params={qiMax:100,qiInitial:30,topHitEnabled:true,topHitGains:[8,7.5,7,6.5,6,5.5],gainFloor:5,burstCost:60,lightDirDotExclusive:0,mediumDirDotMin:0.5,mediumSpeedMin:3.0,braceDrainPerSec:10,cooldownMs:650,burstMs:320,recoverMs:400,moveSpeed:3.2,jumpVel:6.5,burstSpeed:8};
function world(){const s=new MotionSystem({viewport:{w:1280,h:720},actionParams:params});
 s.physics.position={x:1,y:0.66,z:5}; s.am.qi=55; return s;}
// 1 sync fail, restore ok -> physics back
{const s=world(); let calls=0; const orig=s.physics.hardReset.bind(s.physics);
 s.physics.hardReset=(pos,src)=>{calls++; if(calls===1){s.physics.position={...pos};return{syncOk:false};} return orig(pos,src);};
 const r=s.reset('full');
 ok('sync-fail rollback physics',r.ok===false&&s.physics.position.x===1&&s.physics.position.z===5,JSON.stringify(s.physics.position));
 ok('sync-fail rollback qi/world',s.am.qi===55&&s.world.progress===1);
 ok('sync-fail safeStop',s.am.mode==='safeStop');}
// 2 restore also fails
{const s=world(); s.physics.hardReset=(pos)=>{s.physics.position={...pos};return{syncOk:false};};
 const r=s.reset('full');
 ok('restore-fail closed',r.ok===false&&r.reason.includes('restore-failed')&&s.am.mode==='safeStop',r.reason);}
// 3 exception
{const s=world(); let calls=0; const orig=s.physics.hardReset.bind(s.physics);
 s.physics.hardReset=(pos,src)=>{calls++; if(calls===1)throw new Error('bullet-boom'); return orig(pos,src);};
 const r=s.reset('full');
 ok('exception safe close',r.ok===false&&s.am.qi===55&&s.physics.position.x===1,r.reason);}
// 5 normal reset
{const s=world(); const r=s.reset('full'); ok('normal reset ok',r.ok===true,JSON.stringify(r.sequence));}
// 6/7 TOUCH_CANCEL joystick + brace
{const s=world(); const ad=new ProductionInputAdapter(()=>{},{toInput:(x,y)=>({x,y}),nowMs:()=>0});
 ad.bind(s); ad.ready=true; const cbs={}; const em={on:(t,cb)=>cbs[t]=cb,off:()=>{}};
 ad.attach(em,em,{TOUCH_START:'ts',TOUCH_MOVE:'tm',TOUCH_END:'te',TOUCH_CANCEL:'tc',MOUSE_DOWN:'md',MOUSE_MOVE:'mm',MOUSE_UP:'mu',EVENT_HIDE:'eh',EVENT_SHOW:'es'});
 const ev=(id,x,y)=>({getID:()=>id,getUILocation:()=>({x,y}),getButton:()=>0});
 const L=s.input.layout; const joy={x:L.joystick.x*1280,y:L.joystick.y*720};
 const brace={x:L.brace.x*1280,y:L.brace.y*720};
 cbs.ts(ev(1,joy.x,joy.y)); cbs.tm(ev(1,joy.x+60,joy.y));
 cbs.ts(ev(2,brace.x,brace.y));
 ok('brace on',s.am.brace===true);
 cbs.tc(ev(2,brace.x,brace.y)); ok('brace TOUCH_CANCEL release',s.am.brace===false);
 cbs.tc(ev(1,joy.x+60,joy.y)); ok('joystick TOUCH_CANCEL release',s.input.activeCount===0&&s.am.move.x===0);
 // 8/9 after reset fail adapter rejects
 ad.ready=false; const rr=ad.pointerBegin('touch9',joy.x,joy.y,0);
 ok('ready-closed rejects new input',rr.ok===false);}
console.log(`TOTAL ${pass}/${pass+fail}`); process.exit(fail?1:0);
