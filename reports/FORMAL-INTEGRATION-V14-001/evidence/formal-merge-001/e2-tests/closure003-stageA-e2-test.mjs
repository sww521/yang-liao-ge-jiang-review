// R1: path adapted only (../project/ -> ../../../formal-merge-candidate-001/) so the test runs against the final candidate; assertions unchanged.
import { register } from 'node:module';
register('data:text/javascript,'+encodeURIComponent(`
export async function resolve(spec,ctx,next){
  if(spec==='cc')return{url:'data:text/javascript,export class Vec3{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}}export class Node{}export class RigidBody{}export const PhysicsSystem={instance:{syncSceneToPhysics(){}}};',shortCircuit:true};
  if((spec.startsWith('./')||spec.startsWith('../'))&&!spec.endsWith('.ts')){try{return await next(spec+'.ts',ctx);}catch(e){}}
  return next(spec,ctx);}`));
const { MotionSystem } = await import('../../../formal-merge-candidate-001/assets/scripts/d1/MotionSystem.ts');
const { ProductionInputAdapter, ResetGate, dispatchKeyboardEvent } = await import('../../../formal-merge-candidate-001/assets/scripts/d1/ProductionInputAdapter.ts');
const { ContactLifecycleTracker } = await import('../../../formal-merge-candidate-001/assets/scripts/d1/ContactLifecycle.ts');
const { judgeLanding } = await import('../../../formal-merge-candidate-001/assets/scripts/d1/LandingJudge.ts');
const { resolveBuildGate, shouldHandleKeyboard } = await import('../../../formal-merge-candidate-001/assets/scripts/d1/BuildGate.ts');
const params={qiMax:100,qiInitial:30,topHitEnabled:false,topHitGains:[0],gainFloor:0,burstCost:60,lightDirDotExclusive:0,mediumDirDotMin:0.5,mediumSpeedMin:3.0,braceDrainPerSec:10,cooldownMs:650,burstMs:320,recoverMs:400,moveSpeed:3.2,jumpVel:6.5,burstSpeed:8};
class Stub{constructor(){this.position={x:0,y:0.66,z:3};this.velocity={x:0,y:0,z:0};this.fail=0;this.calls=0;}
 applyCommand(c){this.velocity={x:c.vx,y:c.impulse?.kind==='jump'?c.impulse.vy:this.velocity.y,z:c.vz};return[];}
 stop(){this.velocity={x:0,y:0,z:0};}
 hardReset(p){this.calls++;if(this.fail>0){this.fail--;return{syncOk:false,after:{...this.position}};}
  this.position={...p};this.velocity={x:0,y:0,z:0};return{syncOk:true,after:{...p},velocity:{x:0,y:0,z:0}};}}
function make(qi=30){const physics=new Stub();const system=new MotionSystem({viewport:{w:1280,h:720},actionParams:params,physics});
 system.am.qi=qi;const logs=[];const log=(t,m)=>logs.push(t+' '+m);
 const adapter=new ProductionInputAdapter(log,{toInput:(x,y)=>({x,y}),nowMs:()=>0,
  onSafeStop:()=>logs.push('UI-CLEAR')});
 adapter.bind(system);adapter.ready=true;return{physics,system,adapter,logs,log};}
let pass=0,fail=0;const ok=(n,c)=>{c?pass++:fail++;console.log((c?'PASS':'FAIL'),n);};
const JOY=[230,518],BURST=[998,446],JUMP=[1126,562],BRACE=[1126,346];
// AC-1.1 low qi burst tap: no qi/move/pending change; jump pending preserved
{const{system,adapter,logs}=make(30);system.am.requestJump(1,0);const pend=JSON.stringify(system.am.pendingImpulse);
 adapter.pointerBegin('touch1',...BURST,10);
 ok('AC1.1 low-qi burst no deduct',system.am.qi===30);
 ok('AC1.1 jump pending preserved',JSON.stringify(system.am.pendingImpulse)===pend);
 ok('AC1.1 reject reason logged',logs.some(l=>l.includes('insufficient-qi')));}
// AC-1.2 low qi / air joystick+brace taps: no burst precheck side effect
{const{system,adapter,logs}=make(30);system.am.requestJump(1,0);const pend=JSON.stringify(system.am.pendingImpulse);
 adapter.pointerBegin('touch1',...JOY,10);adapter.pointerBegin('touch2',...BRACE,11);
 ok('AC1.2 air joystick/brace pending preserved',JSON.stringify(system.am.pendingImpulse)===pend);
 ok('AC1.2 no burst-reject from non-burst',!logs.some(l=>l.startsWith('BURST-REJECT')));}
// burst pending preserved on other touch
{const{system,adapter}=make(100);adapter.pointerBegin('touch1',...BURST,10);
 const pend=JSON.stringify(system.am.pendingImpulse);
 ok('AC1 burst created qi60',system.am.qi===40&&system.am.pendingImpulse?.kind==='burst');
 adapter.pointerBegin('touch2',...JOY,11);
 ok('AC1 burst pending preserved',JSON.stringify(system.am.pendingImpulse)===pend);}
// AC-1.3 keyboard shift low qi same gate, no pending clear
{const{system,adapter,log}=make(30);system.am.requestJump(1,0);const pend=JSON.stringify(system.am.pendingImpulse);
 dispatchKeyboardEvent({adapter,system,log,nowMs:0,codes:{reset:82,jump:32,burst:[16],brace:70},pressed:new Set()},16);
 ok('AC1.3 keyboard low-qi pending preserved qi30',JSON.stringify(system.am.pendingImpulse)===pend&&system.am.qi===30);}
// AC-2.1 fall recover success preserves, target safePoint
{const{physics,system,adapter}=make(77);system.world.progress=3;system.world.rescue='done';
 system.world.carrying=true;system.world.roads.add('r1');system.world.crates.c1='settled';system.world.mechanisms.gate='open';physics.position={x:9,y:-6,z:9};
 const r=adapter.recoverLocal('fall-reset');
 ok('AC2.1 recover ok ready',r===true&&adapter.ready===true);
 ok('AC2.1 target (0,0.66,3)',physics.position.y===0.66&&physics.position.x===0&&physics.position.z===3);
 ok('AC2.1 preserved qi/progress/rescue/carrying/roads',system.am.qi===77&&system.world.progress===3&&system.world.rescue==='done'&&system.world.carrying===true&&system.world.roads.has('r1'));
 ok('AC2.1 preserved crates/mechanisms non-default',system.world.crates.c1==='settled'&&system.world.mechanisms.gate==='open');
 ok('AC2.1 transient cleared',system.am.pendingImpulse===null&&system.input.activeCount===0);}
// AC-2.1 failure closes ready, latches, no repeat submit; explicit reset recovers
{const{physics,system,adapter,log}=make(50);physics.fail=1;
 const r=adapter.recoverLocal('fall-reset');
 ok('AC2.1 sync fail ready closed safeStop',r===false&&adapter.ready===false&&system.am.mode==='safeStop');
 const calls=physics.calls;adapter.recoverLocal('fall-reset');adapter.recoverLocal('fall-reset');
 ok('AC2.1 latched no resubmit',physics.calls===calls);
 const r2=new ResetGate(adapter).run(system,log);
 ok('AC2.1 explicit reset recovers+unlatches',r2===true&&adapter.ready===true&&adapter.fallRecoverFailed===false);}
// AC-3 landing judge
{const sheep={x:0,y:0.66,z:3};
 ok('AC3 ground support',judgeLanding([{normal:{x:0,y:1,z:0},point:{x:0,y:0,z:3}}],sheep,-1).support===true);
 ok('AC3 platform support',judgeLanding([{normal:{x:0,y:1,z:0},point:{x:0.2,y:0.1,z:3}}],sheep,-0.2).support===true);
 ok('AC3 wall no land',judgeLanding([{normal:{x:1,y:0,z:0},point:{x:0.35,y:0.66,z:3}}],sheep,-1).support===false);
 ok('AC3 head no land',judgeLanding([{normal:{x:0,y:-1,z:0},point:{x:0,y:1.31,z:3}}],sheep,-1).support===false);
 ok('AC3 rising no land',judgeLanding([{normal:{x:0,y:1,z:0},point:{x:0,y:0,z:3}}],sheep,3).support===false);
 ok('AC3 missing data reject',judgeLanding([{normal:null,point:null}],sheep,-1).support===false);
 ok('AC3 ground+wall same frame lands',judgeLanding([
   {normal:{x:1,y:0,z:0},point:{x:0.35,y:0.66,z:3}},
   {normal:{x:0,y:1,z:0},point:{x:0,y:0,z:3}}],sheep,-1).support===true);}
// AC-4 blur/hide shared safeStop, recovery no revive, double trigger
for(const src of ['blur','hide']){
 const{physics,system,adapter}=make(80);
 adapter.pointerBegin('touch1',...JOY,10);adapter.pointerBegin('touch2',...BRACE,11);
 system.am.pendingImpulse={kind:'jump',vy:6.5,step:1};physics.velocity={x:1,y:0,z:1};
 if(src==='blur')adapter.safeStop('blur');else adapter.onHide();
 ok(`AC4 ${src} safeStop cleared`,system.am.mode==='safeStop'&&system.am.pendingImpulse===null
   &&system.input.activeCount===0&&adapter.suspended===true&&system.am.brace===false);
 adapter.safeStop(src); // consecutive trigger
 ok(`AC4 ${src} double trigger stays safeStop`,system.am.mode==='safeStop');
 adapter.recoverFocus('focus');adapter.recoverFocus('show');
 ok(`AC4 ${src} recover old input not revived`,adapter.suspended===false&&system.input.activeCount===0&&system.am.mode==='idle');
 const r=adapter.pointerBegin('touch9',...JOY,20);
 ok(`AC4 ${src} new input works`,r.ok===true);}
// AC-4.2 physicsFault recovery does not unlock
{const{system,adapter}=make(80);system.physicsFault=true;adapter.ready=false;
 adapter.safeStop('blur');adapter.recoverFocus('focus');
 ok('AC4.2 fault stays closed',adapter.ready===false&&system.am.mode==='safeStop');}
// AC-5 build gate
{ok('AC5 diagnostic on',resolveBuildGate(true).robot===true&&resolveBuildGate(true).highFreqLog===true);
 const f=resolveBuildGate(false);
 ok('AC5 formal stripped',f.robot===false&&f.testKeys===false&&f.highFreqLog===false);
 ok('AC5 formal keyboard entry blocked',shouldHandleKeyboard(f)===false);
 ok('AC5 diagnostic keyboard entry allowed',shouldHandleKeyboard(resolveBuildGate(true))===true);
 const fs=await import('node:fs');
 const asm=fs.readFileSync(new URL('../../../formal-merge-candidate-001/assets/scripts/d1/ProductionAssembly.ts',import.meta.url),'utf8');
 const kd=asm.slice(asm.indexOf('private onKeyDown'),asm.indexOf('private robotRunning'));
 ok('AC5 assembly gate before dispatch/T',kd.indexOf('shouldHandleKeyboard(BUILD)')>-1&&kd.indexOf('shouldHandleKeyboard(BUILD)')<kd.indexOf('dispatchKeyboardEvent')&&kd.indexOf('shouldHandleKeyboard(BUILD)')<kd.indexOf('KEY_T'));}
// AC-6.1 lifecycle seven cases + key late-exit sequence, both-side identity
{const tr=new ContactLifecycleTracker('run-test');const S='sheep-uuid';
 const e1=tr.enter(S,'uuidA',2);const x1=tr.exit(S,'uuidA');
 ok('AC6 normal pair both ids',e1.lifecycleId===x1.lifecycleId&&x1.note==='closed'&&e1.selfId===S&&e1.otherId==='uuidA');
 const e2=tr.enter(S,'uuidB');const d=tr.enter(S,'uuidB');
 ok('AC6 duplicate enter same lifecycle',d.note==='duplicate-enter'&&d.lifecycleId===e2.lifecycleId&&!d.isNew);
 const o=tr.exit(S,'uuidZZZ');ok('AC6 orphan exit',o.note==='orphan-exit'&&o.lifecycleId===0);
 const gen0=tr.generation;tr.abortAll('reset');
 ok('AC6 abort generation+1',tr.generation===gen0+1);
 const e3=tr.enter(S,'uuidB'); // new lifecycle same pair
 const late=tr.exit(S,'uuidB'); // old exit arrives late
 ok('AC6 KEY late exit ambiguous flagged, new stays open',late.note==='ambiguous-exit-uncertain'&&late.lifecycleId===e2.lifecycleId&&tr.isOpen(S,'uuidB')===true);
 const x3=tr.exit(S,'uuidB');
 ok('AC6 KEY uncertain never fake normal close',x3.type==='UNCERTAIN'&&tr.isOpen(S,'uuidB')===true);
 tr.abortAll('reset');ok('AC6 KEY uncertain cleaned by abort',tr.openCount===0);
 const e4=tr.enter(S,'uuidC',5);ok('AC6 multipoint one lifecycle',e4.points===5&&tr.openCount===1);
 const genBefore=tr.generation;const ab=tr.abortAll('blur');
 ok('AC6 abort+generation',ab.length===1&&tr.generation===genBefore+1&&tr.openCount===0);
 ok('AC6 events five fields',tr.events.every(e=>e.runId&&Number.isInteger(e.generation)&&e.selfId&&e.otherId&&Number.isInteger(e.lifecycleId)&&e.type));}
// AC4/C stop idempotence: count physics stops via system.onFocusLost wrap
{const{system,adapter}=make(80);let stops=0;const orig=system.onFocusLost.bind(system);
 system.onFocusLost=(r)=>{stops++;orig(r);};
 adapter.safeStop('blur');adapter.safeStop('hide');adapter.onHide();
 ok('AC4C triple trigger one stop txn',stops===1&&adapter.suspended===true);
 adapter.recoverFocus('focus');adapter.safeStop('blur');
 ok('AC4C stop again after recover',stops===2);}
// Round3: native keyboard real entry, formal vs diagnostic
{const {NativeKeyTracker}=await import('../../../formal-merge-candidate-001/assets/scripts/d1/KeyboardGate.ts');
 const formal=new NativeKeyTracker(resolveBuildGate(false));
 formal.down(87);formal.down(68);
 ok('R3 formal native keys empty no move',formal.keys.size===0&&formal.nativeKeys.size===0&&formal.moving===false);
 const diag=new NativeKeyTracker(resolveBuildGate(true));
 diag.down(87);ok('R3 diagnostic native key works',diag.keys.has(87)&&diag.moving===true);
 diag.up(87);ok('R3 diagnostic native up clears',diag.keys.size===0);}
// Round3: lifecycle negative sequences
{const tr=new ContactLifecycleTracker('r3');const S='sheepCol';
 // seq2: old exit never comes, new exit first -> ambiguous flagged, next exit closes new
 const a=tr.enter(S,'c1');tr.abortAll('reset');const b=tr.enter(S,'c1');
 const x1=tr.exit(S,'c1');
 ok('R3 seq2 UNCERTAIN not silent',x1.type==='UNCERTAIN'&&tr.isOpen(S,'c1'));
 const x2=tr.exit(S,'c1');
 ok('R3 seq2 second exit still UNCERTAIN',x2.type==='UNCERTAIN'&&tr.isOpen(S,'c1'));tr.abortAll('reset');
 // continuous resets multiple aborts
 tr.enter(S,'c2');tr.abortAll('reset');tr.enter(S,'c2');tr.abortAll('reset');
 const c=tr.enter(S,'c2');
 const y1=tr.exit(S,'c2'),y2=tr.exit(S,'c2'),y3=tr.exit(S,'c2');
 ok('R3 multi-abort exits UNCERTAIN, abort cleans',y1.type==='UNCERTAIN'&&y2.type==='UNCERTAIN'&&y3.type==='UNCERTAIN'&&tr.isOpen(S,'c2'));tr.abortAll('reset');
 ok('R3 generation increments each abort',tr.generation===5);}
console.log('ROUND3 extra done');

// Round4: production ids/format + real listener registration path
{const {contactIdsFromEvent,formatContactEvent}=await import('../../../formal-merge-candidate-001/assets/scripts/d1/ContactLifecycle.ts');
 const ids=contactIdsFromEvent({selfCollider:{uuid:'sheepCol-1'},otherCollider:{uuid:'crateCol-9',node:{uuid:'nodeX'}}});
 ok('R4 collider uuid source',ids.selfId==='sheepCol-1'&&ids.otherId==='crateCol-9');
 const tr=new ContactLifecycleTracker('r4');tr.enter(ids.selfId,ids.otherId,3);
 const ab=tr.abortAll('blur')[0];const line=formatContactEvent(ab);
 ok('R4 ABORT log all fields',line.includes('runId=r4')&&line.includes('selfId=sheepCol-1')&&line.includes('otherId=crateCol-9')&&line.includes('type=ABORT')&&line.includes('points=0')&&line.includes('lifecycleId=')&&line.includes('generation='));
 const late=tr.exit(ids.selfId,ids.otherId);
 ok('R4 late exit after abort no new',late.type==='EXIT'&&late.note==='late-exit-after-abort');}
{const {NativeKeyTracker,registerNativeKeyboard}=await import('../../../formal-merge-candidate-001/assets/scripts/d1/KeyboardGate.ts');
 const fakeWin=()=>{const h={};return{h,addEventListener:(n,f)=>h[n]=f,fire:(n,e)=>h[n](e)};};
 let w=fakeWin();const formal=new NativeKeyTracker(resolveBuildGate(false));
 registerNativeKeyboard(w,formal,()=>{},()=>{},()=>{});
 w.fire('keydown',{keyCode:87});
 ok('R4 formal real listener no move state',formal.keys.size===0&&formal.moving===false);
 w=fakeWin();const diag=new NativeKeyTracker(resolveBuildGate(true));let blurred=0;
 registerNativeKeyboard(w,diag,()=>blurred++,()=>{},()=>{});
 w.fire('keydown',{keyCode:87});const held=diag.moving;
 w.fire('blur',{});
 ok('R4 diag blur keeps held key until safeStop',held===true&&diag.keys.has(87)&&blurred===1);
 w.fire('focus',{});ok('R4 cancelled blur held key still true',diag.keys.has(87));
 w.fire('keyup',{keyCode:87});ok('R4 keyup clears',diag.keys.size===0);}


// Round5: production contact exit path + identity anomaly + real focus recovery
{const {processContactExit,contactIdsFromEvent}=await import('../../../formal-merge-candidate-001/assets/scripts/d1/ContactLifecycle.ts');
 const logs=[];const log=(tag,msg)=>logs.push(tag+' '+msg);
 const tr=new ContactLifecycleTracker('r5');
 const ev={selfCollider:{uuid:'sheepCol'},otherCollider:{uuid:'crateCol'}};
 tr.enter('sheepCol','crateCol',2);
 const r1=processContactExit(tr,ev,log);
 ok('R5 normal exit logged EXIT',r1.type==='EXIT'&&logs.some(l=>l.includes('type=EXIT')));
 tr.enter('sheepCol','crateCol');tr.abortAll('reset');tr.enter('sheepCol','crateCol');
 const r2=processContactExit(tr,ev,log);
 ok('R5 uncertain logged UNCERTAIN not EXIT',r2.type==='UNCERTAIN'&&logs.some(l=>l.includes('CONTACT-UNCERTAIN')&&l.includes('type=UNCERTAIN')));
 ok('R5 uncertain abort cleanup logged',logs.some(l=>l.includes('CONTACT-ABORT')&&l.includes('type=ABORT')&&l.includes('reason=uncertain-cleanup')&&l.includes('selfId=sheepCol')&&l.includes('otherId=crateCol')));
 ok('R5 identity anomaly explicit',contactIdsFromEvent({selfCollider:{},otherCollider:{uuid:'x'}}).selfId==='identity-anomaly:self'
   &&contactIdsFromEvent({selfCollider:{uuid:'y'},otherCollider:{node:{uuid:'n',name:'Crate'}}}).otherId==='identity-anomaly:other');}
{const {NativeKeyTracker,registerNativeKeyboard}=await import('../../../formal-merge-candidate-001/assets/scripts/d1/KeyboardGate.ts');
 const{system,adapter}=make(80);
 const h={};const w={addEventListener:(n,f)=>h[n]=f,fire:(n,e)=>h[n](e)};
 const diag=new NativeKeyTracker(resolveBuildGate(true));
 registerNativeKeyboard(w,diag,()=>adapter.safeStop('blur'),()=>adapter.recoverFocus('focus'),()=>{});
 w.fire('keydown',{keyCode:87});const held=diag.moving;
 w.fire('blur',{});const cleared=adapter.suspended===true;
 diag.clear(); // Assembly onSafeStop hook clears keys (mirrored here)
 w.fire('focus',{});
 ok('R5 real focus recoverFocus executed',held&&cleared&&adapter.suspended===false&&diag.keys.size===0);
 w.fire('keydown',{keyCode:68});const again=diag.keys.has(68);
 w.fire('keyup',{keyCode:68});
 ok('R5 new key after focus works+clears',again&&diag.keys.size===0);}

console.log(`CLOSURE003-STAGEA pass=${pass} fail=${fail}`);
process.exit(fail?1:0);
