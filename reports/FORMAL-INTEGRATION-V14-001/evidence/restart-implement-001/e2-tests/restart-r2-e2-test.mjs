// R2 E2: real production failure-UI fallback (ensureRestartFailureUi,
// the exact function ProductionAssembly calls) + real ResetGate path.
import { register } from 'node:module'; import fs from 'node:fs';
register('data:text/javascript,'+encodeURIComponent(`
export async function resolve(spec,ctx,next){
  if(spec==='cc')return{url:'data:text/javascript,export class Vec3{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}}export class Node{}export class RigidBody{}export const PhysicsSystem={instance:{syncSceneToPhysics(){}}};',shortCircuit:true};
  if((spec.startsWith('./')||spec.startsWith('../'))&&!spec.endsWith('.ts')){try{return await next(spec+'.ts',ctx);}catch(e){}}
  return next(spec,ctx);}`));
const CAND='../../../formal-top-hit-burst-001';
const { MotionSystem } = await import(CAND+'/assets/scripts/d1/MotionSystem.ts');
const A = await import(CAND+'/assets/scripts/d1/ProductionInputAdapter.ts');
const { ProductionInputAdapter, bindPhysicsFault, PauseRestartUiCore, ensureRestartFailureUi } = A;
let pass=0,fail=0; const ok=(n,c)=>{c?pass++:fail++;console.log((c?'PASS':'FAIL'),n)};
const params={qiMax:100,qiInitial:30,topHitEnabled:true,topHitGains:[8,7.5,7,6.5,6,5.5],gainFloor:5,burstCost:60,lightDirDotExclusive:0,mediumDirDotMin:0.5,mediumSpeedMin:3.0,braceDrainPerSec:10,cooldownMs:650,burstMs:320,recoverMs:400,moveSpeed:3.2,jumpVel:6.5,burstSpeed:8};
class StubPhysics{constructor(){this.position={x:2,y:0.66,z:1};this.velocity={x:0,y:0,z:0};}
 applyCommand(c){this.velocity={x:c.vx,y:this.velocity.y,z:c.vz};return[];}
 stop(){this.velocity={x:0,y:0,z:0};}
 hardReset(pos){this.position={...pos};this.velocity={x:0,y:0,z:0};
  return{syncOk:true,after:{...this.position},velocity:{x:0,y:0,z:0}};}}
function fakeCounter(){return {available:true,count:0,untrustedSeq:0,
  snapshot(){return {count:this.count,untrustedSeq:this.untrustedSeq};}};}
function make(){const physics=new StubPhysics();
 const system=new MotionSystem({viewport:{w:1280,h:720},actionParams:params,physics});
 const logs=[];const log=(t,m)=>logs.push(t+' '+m);
 const adapter=new ProductionInputAdapter(log,{toInput:(x,y)=>({x,y}),nowMs:()=>0});
 adapter.bind(system);adapter.ready=true;bindPhysicsFault(system,adapter,log);
 return {system,adapter,log};}
// Assembly-shaped UI surface: refresh renders from ui.state; fallback is
// the independent minimal render. Both record what player would see.
function uiSurface(ui,opts={}){
  const view={overlayActive:false,buttons:[],label:''};
  const refresh=()=>{ if(opts.refreshThrows)throw new Error('refresh-boom');
    view.overlayActive=ui.state!=='playing';
    view.buttons=ui.state==='failed'?['RETRY']:[];
    view.label=ui.state; };
  const fallback=()=>{ // mirrors assembly minimal fallback contract
    view.overlayActive=true; view.buttons=['RETRY']; view.label='重开失败'; };
  return {view,refresh,fallback};
}
function scenario(name,successBody,uiOpts){
  const {system,adapter,log}=make();const counter=fakeCounter();
  const ui=new PauseRestartUiCore();ui.openPause();ui.requestRestart(0);ui.confirmRestart(10000);
  const surf=uiSurface(ui,uiOpts);
  let staticCalls=0,verifyCalls=0;
  const hooks={counter,requiredSubsteps:2,timeoutMs:1000,
    staticReset:()=>{staticCalls++;return true;},
    verifyAfterStep:()=>{verifyCalls++;return true;},
    onSuccess:()=>successBody(ui,surf),
    onFailure:()=>ensureRestartFailureUi(ui,surf.refresh,surf.fallback)};
  ok(name+' begin',adapter.gate().begin(system,log,hooks)===true);
  counter.count+=2;
  ok(name+' poll failed-closed',adapter.gate().poll(16)==='failed');
  ok(name+' ready=false resetFailed=true record',
    adapter.ready===false&&adapter.resetFailed===true&&adapter.resetFailures.length>=1);
  ok(name+' failure UI visible with RETRY',surf.view.overlayActive===true&&surf.view.buttons.includes('RETRY'));
  ok(name+' ui state failed (not playing)',ui.state==='failed');
  // player clicks RETRY: executing + full transaction again
  ok(name+' retry click -> executing',ui.retry()===true&&ui.state==='executing');
  const c2=fakeCounter();let s2=0,v2=0;
  const h2={counter:c2,requiredSubsteps:2,timeoutMs:1000,
    staticReset:()=>{s2++;return true;},verifyAfterStep:()=>{v2++;return true;},
    onSuccess:()=>{ui.markReady();uiSurface(ui,{}).refresh();}, // transient UI fault cleared
    onFailure:()=>ensureRestartFailureUi(ui,surf.refresh,surf.fallback)};
  ok(name+' retry begin full gate',adapter.gate().begin(system,log,h2)===true);
  ok(name+' retry needs fresh substeps',adapter.gate().poll(16)==='waiting'&&adapter.ready===false);
  c2.count+=2;
  ok(name+' retry ready + ui playing consistent',
    adapter.gate().poll(16)==='ready'&&adapter.ready===true&&ui.state==='playing');
  ok(name+' static+verify reran',s2===1&&v2===1);
}
// 1. resetVisual throws inside onSuccess
scenario('S1 resetVisual-throws',()=>{throw new Error('visual-boom');},{});
// 2. refresh throws after markReady
scenario('S2 refresh-after-markReady-throws',
  (ui,surf)=>{ui.markReady();surf.refresh();},{refreshThrows:true});
// 3. failure refresh itself throws -> fallback must show RETRY
scenario('S3 failure-refresh-throws',
  ()=>{throw new Error('visual-boom');},{refreshThrows:true});
// 4. ensure function contract directly
{const ui=new PauseRestartUiCore();ui.openPause();ui.requestRestart(0);ui.confirmRestart(10000);
 const surf=uiSurface(ui,{});
 ok('S4 normal refresh path',ensureRestartFailureUi(ui,surf.refresh,surf.fallback)==='refresh'
   &&ui.state==='failed'&&surf.view.buttons.includes('RETRY'));}
{const ui=new PauseRestartUiCore();
 const surf=uiSurface(ui,{refreshThrows:true});
 ok('S5 fallback path from playing',ensureRestartFailureUi(ui,surf.refresh,surf.fallback)==='fallback'
   &&ui.state==='failed'&&surf.view.overlayActive&&surf.view.buttons.includes('RETRY'));}
// 5. Assembly actually calls the production function + has fallback render
{const src=fs.readFileSync(new URL(CAND+'/assets/scripts/d1/ProductionAssembly.ts',import.meta.url),'utf8');
 ok('S6 assembly calls ensureRestartFailureUi',src.includes('ensureRestartFailureUi(this.pauseUi'));
 ok('S7 assembly has independent fallback render',src.includes('showRestartFailureFallback'));
 ok('S8 fallback registers RETRY button',/showRestartFailureFallback[\s\S]*?RETRY/.test(src));}
console.log(`R2-E2 ${pass}/${pass+fail}`);
process.exit(fail?1:0);
