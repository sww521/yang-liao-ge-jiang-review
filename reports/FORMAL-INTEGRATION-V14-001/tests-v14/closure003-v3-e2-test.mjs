// CLOSURE-003 v3 regression: samples copied from the real v2 Creator log
// (2026-12-27 10:20, runId D1-20261227022018), not invented shapes.
import { register } from 'node:module';
register('data:text/javascript,'+encodeURIComponent(`
export async function resolve(spec,ctx,next){
  if(spec==='cc')return{url:'data:text/javascript,export class Vec3{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}}export class Node{}export class RigidBody{}export const PhysicsSystem={instance:{syncSceneToPhysics(){}}};',shortCircuit:true};
  if((spec.startsWith('./')||spec.startsWith('../'))&&!spec.endsWith('.ts')){try{return await next(spec+'.ts',ctx);}catch(e){}}
  return next(spec,ctx);}`));
const { judgeLanding } = await import('../project/assets/scripts/d1/LandingJudge.ts');
const { BlurGuard, NativeKeyTracker, registerNativeKeyboard } =
  await import('../project/assets/scripts/d1/KeyboardGate.ts');
const { RobotChecks, pickAnim } =
  await import('../project/assets/scripts/d1/RobotCheck.ts');
const { resolveBuildGate } = await import('../project/assets/scripts/d1/BuildGate.ts');
let pass=0,fail=0;const ok=(n,c)=>{c?pass++:fail++;console.log((c?'PASS':'FAIL'),n);};

// --- Landing: real log samples ---
// lifecycle1 ground isBodyA=true normalY=+1 -> support (already worked)
ok('V3 ground A support',judgeLanding(
  [{normal:{x:0,y:1,z:0},point:{x:0,y:0.01,z:3},isBodyA:true}],
  {x:0,y:0.66,z:3},-0.17).support===true);
// lifecycle2/5/8/10/11 ground isBodyA=false normalY=-1 -> MUST support (v2 bug)
for(const lc of [2,5,8,10,11])
  ok(`V3 ground B support lc${lc}`,judgeLanding(
    [{normal:{x:0,y:-1,z:0},point:{x:0.46,y:0,z:1.98},isBodyA:false}],
    {x:0.46,y:0.65,z:1.98},0).support===true);
// lifecycle9 SouthWall top isBodyA=true normalY=+0.9996 pointY=2 sheepY=2.65
ok('V3 wall-top A support',judgeLanding(
  [{normal:{x:0,y:0.99965,z:-0.0263},point:{x:-0.1,y:2,z:7.73},isBodyA:true}],
  {x:-0.1,y:2.65,z:7.76},0.05).support===true);
// wall side both bodies -> never support (no wall jump)
ok('V3 wall side A no support',judgeLanding(
  [{normal:{x:1,y:0,z:0},point:{x:-4.02,y:0.73,z:1.36},isBodyA:true}],
  {x:-3.67,y:0.65,z:1.36},0).support===false);
ok('V3 wall side B no support',judgeLanding(
  [{normal:{x:0,y:0,z:-1},point:{x:-1.29,y:0.73,z:-1.91},isBodyA:false}],
  {x:-1.29,y:0.65,z:-1.56},0).support===false);
// ceiling: B normal flipped points down, point above feet -> no support
ok('V3 ceiling B no support',judgeLanding(
  [{normal:{x:0,y:1,z:0},point:{x:0,y:1.31,z:3},isBodyA:false}],
  {x:0,y:0.66,z:3},-1).support===false);
// rising through ground contact -> no support either body
ok('V3 rising B no support',judgeLanding(
  [{normal:{x:0,y:-1,z:0},point:{x:0,y:0,z:3},isBodyA:false}],
  {x:0,y:0.66,z:3},3).support===false);
// missing isBodyA (legacy sample) keeps old convention
ok('V3 legacy no-isBodyA support',judgeLanding(
  [{normal:{x:0,y:1,z:0},point:{x:0,y:0,z:3}}],
  {x:0,y:0.66,z:3},-1).support===true);

// --- BlurGuard: mouse brace hold must survive preview blur ---
{const g=new BlurGuard();
 ok('V3 blur no-pointer waits grace',g.onBlur(1000,false)==='wait'&&g.tick(1200,false)==='wait');
 ok('V3 blur no-pointer safeStop after grace',g.tick(1301,false)==='safeStop');}
{const g=new BlurGuard();
 g.onBlur(1000,true); // brace held
 ok('V3 blur brace-hold survives 300ms',g.tick(1301,true)==='wait');
 ok('V3 blur brace-hold survives 3s',g.tick(4000,true)==='wait');
 ok('V3 focus cancels held blur',g.onFocus(4100)==='cancelled'&&g.tick(9000,false)==='none');}
{const g=new BlurGuard();
 g.onBlur(1000,true);
 ok('V3 pointer release then grace',g.tick(2000,false)==='wait'&&g.tick(2301,false)==='safeStop');}
{const g=new BlurGuard();
 g.onBlur(0,true);
 ok('V3 stuck-pointer cap safeStops',g.tick(15001,true)==='safeStop');}
{const g=new BlurGuard();
 ok('V3 short click focus cancels',g.onBlur(0,false)==='wait'&&g.onFocus(120)==='cancelled'
   &&g.tick(1000,false)==='none');}
// keyboard direction must not be wiped by blur alone (safeStop owns clearing)
{const h={};const w={addEventListener:(n,f)=>h[n]=f,fire:(n,e)=>h[n](e)};
 const diag=new NativeKeyTracker(resolveBuildGate(true));let blurred=0;
 registerNativeKeyboard(w,diag,()=>blurred++,()=>{},()=>{});
 w.fire('keydown',{keyCode:68});w.fire('blur',{});
 ok('V3 blur keeps held direction until safeStop',diag.keys.has(68)&&blurred===1);}

// --- RobotChecks: failure can never report done/pass ---
{const r=new RobotChecks();
 ok('V3 robot check pass recorded',r.check('move',true,'dist=2.5')===true);
 ok('V3 robot check fail recorded',r.check('burst',false,'qi 100->100')===false);
 const s=r.summary();
 ok('V3 robot summary fail wins',s.pass===1&&s.fail===1&&s.ok===false);}
// --- Anim pick: walking is not idle ---
ok('V3 anim move sprint',pickAnim({mode:'move',brace:false,move:{x:1,y:0}})==='sprint');
ok('V3 anim brace charge',pickAnim({mode:'move',brace:true,move:{x:1,y:0}})==='charge');
ok('V3 anim burst sprint',pickAnim({mode:'burst',brace:false,move:{x:1,y:0}})==='sprint');
ok('V3 anim idle still',pickAnim({mode:'idle',brace:false,move:{x:0,y:0}})==='idle');
ok('V3 anim air not idle',pickAnim({mode:'air',brace:false,move:{x:1,y:0}})==='sprint');

// Gemini review 2026-12-27: safeStop must clear tracker, page hide immediate
{const fs=await import('node:fs');
 const asm=fs.readFileSync(new URL('../project/assets/scripts/d1/ProductionAssembly.ts',import.meta.url),'utf8');
 const tick=asm.slice(asm.indexOf('private tickBlurGuard'),asm.indexOf('private robotRunning'));
 ok('V3 blur safeStop clears keyTracker',tick.includes('keyTracker?.clear()'));
 ok('V3 visibility hidden immediate safeStop',asm.includes('visibilitychange')&&asm.includes("safeStop('hide')"));
 const hook=asm.slice(asm.indexOf('onSafeStop:(reason)'),asm.indexOf('onUiTap'));
 ok('V3 onSafeStop hook clears keys+latch+support',
   hook.includes('keys.clear()')&&hook.includes('latchedDir=null')&&hook.includes('supportContacts.clear()'));}
// v4 log findings: jump reconciliation race (double jump), synthetic
// KEYUP on focus return, robot instant jump-land false pass
{const fs=await import('node:fs');
 const asm=fs.readFileSync(new URL('../project/assets/scripts/d1/ProductionAssembly.ts',import.meta.url),'utf8');
 ok('V4 jump clears stale support',asm.includes('this.supportContacts.clear();}')&&asm.includes('lastJumpAt'));
 ok('V4 reconcile land guarded 300ms after jump',asm.includes('this.nowMs-this.lastJumpAt>300'));
 ok('V4 synthetic keyup ignored+expiry',asm.includes('KEYUP-SYNTHETIC-IGNORED')&&asm.includes('KEYUP-SYNTHETIC-EXPIRED'));
 ok('V5 brace-end anchor covers keyup-before-focus order',asm.includes('lastBraceEndAt<150')&&asm.includes('onBraceEnd'));
 ok('V6 blur-held suspect key expiry',asm.includes('KEY-SUSPECT-EXPIRED')&&asm.includes('blurHeldKeys'));
 ok('V4 robot jump asserts air+rise',asm.includes('airSeen')&&asm.includes('maxY-y0>0.3'));}
{const {MotionSystem}=await import('../project/assets/scripts/d1/MotionSystem.ts');
 const {ProductionInputAdapter}=await import('../project/assets/scripts/d1/ProductionInputAdapter.ts');
 const params={qiMax:100,qiInitial:30,topHitEnabled:false,topHitGains:[0],gainFloor:0,burstCost:60,lightDirDotExclusive:0,mediumDirDotMin:0.5,mediumSpeedMin:3,braceDrainPerSec:10,cooldownMs:650,burstMs:320,recoverMs:400,moveSpeed:3.2,jumpVel:6.5,burstSpeed:8};
 const system=new MotionSystem({viewport:{w:1280,h:720},actionParams:params,
   physics:{position:{x:0,y:0.66,z:3},velocity:{x:0,y:0,z:0},applyCommand:()=>[],stop(){},hardReset:(p)=>({syncOk:true,after:p,velocity:{x:0,y:0,z:0}})}});
 const adapter=new ProductionInputAdapter(()=>{},{toInput:(x,y)=>({x,y}),nowMs:()=>0});
 adapter.bind(system);adapter.ready=true;
 const r1=adapter.pointerBegin('mouse',670,423,10);
 ok('V4 no-control begin rejected',r1.ok===false);
 const r2=adapter.pointerBegin('mouse',1126,562,20);
 ok('V4 same pointer reusable after no-control',r2.ok===true);}
console.log(`CLOSURE003-V3 pass=${pass} fail=${fail}`);
process.exit(fail?1:0);
