// E2 helpers: load real TS core via Node type-stripping; resolve extensionless
// relative imports used by Creator sources. No simulated business logic.
import { register } from 'node:module';
register('data:text/javascript,'+encodeURIComponent(`
export async function resolve(spec,ctx,next){
  if((spec.startsWith('./')||spec.startsWith('../'))&&!spec.endsWith('.ts')&&!spec.endsWith('.mjs')){
    try{ return await next(spec+'.ts',ctx); }catch(e){}
  }
  return next(spec,ctx);
}`));
export async function loadCore(){
  const adapter=await import('../assets/scripts/input/InputAdapter.ts');
  const {MotionSystem}=await import('../assets/scripts/e2/MotionSystem.ts');
  const {STANDARD_LAYOUT}=await import('../assets/scripts/e2/LayoutCore.ts');
  const {Step2RobotPlayer}=await import('../assets/scripts/input/Step2RobotPlayer.ts');
  return {...adapter,MotionSystem,STANDARD_LAYOUT,Step2RobotPlayer};
}
export function makeWorld(core,config={version:1,testQiInitial:40,testGroup:'button',enableBurstTest:true}){
  const logs=[]; const log=(t,m)=>logs.push(`[${t}] ${m}`);
  const gate=new core.GateMachine(log);
  const system=new core.MotionSystem({viewport:{w:1280,h:720}});
  const adapter=new core.InputAdapter(gate,log,{toInput:(x,y)=>({x,y}),nowMs:()=>world.now});
  adapter.bind(system);
  const world={logs,log,gate,system,adapter,now:0,config,
    step(ms=1000/60){ this.now+=ms; return system.step(ms,this.now); },
    advance(ms){ const end=this.now+ms; while(this.now<end)this.step(Math.min(1000/60,end-this.now)); },
    ready(qi=config.testQiInitial){ gate.transition('READY','test'); system.am.qi=qi; },
  };
  return world;
}
export const joyC=(L)=>({x:L.joystick.x*1280,y:L.joystick.y*720});
export const btnC=(L,id)=>({x:L[id].x*1280,y:L[id].y*720});
let pass=0,fail=0; const failures=[];
export function check(id,ok,detail=''){
  if(ok){pass++;console.log(`PASS ${id} ${detail}`);}
  else{fail++;failures.push(id);console.log(`FAIL ${id} ${detail}`);}
}
export function summary(){
  console.log(`TOTAL pass=${pass} fail=${fail} failures=${failures.join(',')||'none'}`);
  return fail;
}
