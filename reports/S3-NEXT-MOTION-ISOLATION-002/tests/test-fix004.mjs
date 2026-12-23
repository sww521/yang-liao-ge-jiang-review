// FIX-004: checkpoint clone/build exception must safeStop, never throw through.
// Expected defined before fix (red on baseline a5279b7: clone outside try).
import { MotionSystem } from '../src/MotionSystem.ts';
import { STANDARD_LAYOUT } from '../src/LayoutCore.ts';
let pass=0,fail=0;const results=[];
const t=(n,fn)=>{let c=false,x='';try{c=!!fn();}catch{x='threw';}c?pass++:fail++;results.push({name:n,pass:c,detail:x});console.log(`${c?'PASS':'FAIL'} ${n} ${x}`);};
const VP={w:1280,h:720};const fresh=()=>new MotionSystem({viewport:VP});
const clone=o=>JSON.parse(JSON.stringify(o));
const VALID={moving:true,validDirection:true,source:'move',moveVector:{x:1,y:0}};
const ledger=s=>JSON.stringify(s.am.ledgerSnapshot());
const realCheckpoint=()=>{const s=fresh();s.am.qi=100;s.am.setMoveVector(1,0);
  s.am.requestBurst(0,1000);s.am.tick(2000,0);s.am.tick(3000,0);s.am.setMoveVector(1,0);
  s.am.topHit('crate1',3000,{...VALID});s.world.roads.add('road1');s.world.crates.c1='moved';
  s.world.mechanisms.gate='open';s.world.rescue='done';s.world.progress=3;
  s.physics.position={x:2,y:0.66,z:3};s.saveCheckpoint();return s;};
// Seed distinct pre-reset ledger/world/position + live input/action, then break
// the checkpoint; reset must fail closed with zero partial write.
const exceptionCase=(mut)=>{const s=realCheckpoint();const good=clone(s.checkpoint);
  s.am.qi=11;s.am.q12=1;s.world.roads=new Set(['keep']);s.world.crates={c1:'safe'};
  s.world.mechanisms={gate:'closed'};s.world.rescue='pending';s.world.progress=2;
  s.physics.position={x:5,y:0.66,z:5};
  const j=STANDARD_LAYOUT.joystick;s.touchStart(1,j.x*VP.w,j.y*VP.h,0);s.touchMove(1,j.x*VP.w+60,j.y*VP.h);
  s.am.brace=true;s.am.pendingImpulse={kind:'jump',vy:6.5,step:1};
  const ledgerBefore=ledger(s);
  s.checkpoint=mut(clone(good));
  let r=null,threw='';try{r=s.reset('checkpoint');}catch{threw='threw';}
  const noPartial=ledger(s)===ledgerBefore&&s.world.roads.has('keep')&&!s.world.roads.has('road1')
    &&s.world.crates.c1==='safe'&&s.world.mechanisms.gate==='closed'&&s.world.rescue==='pending'
    &&s.world.progress===2&&s.physics.position.x===5&&s.physics.position.z===5;
  const cleared=s.input.activeCount===0&&s.input.ownerOf('joystick')===null
    &&s.input.vector.x===0&&s.input.vector.y===0&&s.am.brace===false
    &&s.am.move.x===0&&s.am.move.y===0&&s.am.pendingImpulse===null;
  const sealed=s.am.mode==='safeStop'&&!s.am.requestJump(9,9999).ok;
  return threw===''&&r&&!r.ok&&r.reason==='checkpoint-snapshot-exception'&&noPartial&&cleared&&sealed;};

t('S01 circular checkpoint safeStop no throw no partial',()=>exceptionCase(c=>{c.self=c;return c;}));
t('S02 BigInt checkpoint safeStop no throw no partial',()=>exceptionCase(c=>{c.qi=10n;return c;}));
t('S03 nested circular crates/position safeStop',()=>exceptionCase(c=>{c.crates.loop=c.crates;return c;})
  &&exceptionCase(c=>{c.position.self=c.position;return c;}));
t('S04 toJSON throws during clone safeStop',()=>exceptionCase(c=>{c.toJSON=()=>{throw new Error('tojson-boom');};return c;}));
t('S05 throwing getter during clone safeStop',()=>exceptionCase(c=>{
  Object.defineProperty(c,'qi',{enumerable:true,get(){throw new Error('getter-boom');}});return c;}));
t('S06 Proxy ownKeys throws during clone safeStop',()=>exceptionCase(c=>
  new Proxy(c,{ownKeys(){throw new Error('proxy-boom');}})));
t('S07 nested BigInt in mechanisms safeStop',()=>exceptionCase(c=>{c.mechanisms.gate=1n;return c;}));
t('S08 legal snapshot still restores fully opens input',()=>{const s=realCheckpoint();const snap=clone(s.checkpoint);
  s.am.qi=5;s.world.progress=9;const r=s.reset('checkpoint');s.am.setMoveVector(1,0);
  return r.ok&&s.am.qi===snap.qi&&s.am.q12===snap.q12&&s.world.progress===3&&s.world.rescue==='done'
    &&s.physics.position.x===2&&s.am.mode==='move';});
t('S09 invalid field still rejected safeStop no partial',()=>{const s=realCheckpoint();
  s.am.qi=11;s.world.progress=2;s.physics.position={x:5,y:0.66,z:5};const before=ledger(s);
  s.checkpoint.qi='bad';const r=s.reset('checkpoint');
  return !r.ok&&s.am.mode==='safeStop'&&ledger(s)===before&&s.world.progress===2&&s.physics.position.x===5;});
t('S10 cross-field contradiction still rejected safeStop',()=>{const s=realCheckpoint();
  s.am.qi=11;const before=ledger(s);s.checkpoint.burstResource=s.checkpoint.qi+1;
  const r=s.reset('checkpoint');return !r.ok&&s.am.mode==='safeStop'&&ledger(s)===before;});
t('S11 exception then valid retry recovers',()=>{const s=realCheckpoint();const good=clone(s.checkpoint);
  const bad=clone(good);bad.self=bad;s.checkpoint=bad;let threw=false,r1=null;
  try{r1=s.reset('checkpoint');}catch{threw=true;}
  const sealed=s.am.mode==='safeStop';s.checkpoint=good;const r2=s.reset('checkpoint');
  return !threw&&r1&&!r1.ok&&sealed&&r2.ok&&s.am.qi===good.qi&&s.world.progress===3;});

// FIX-005 T12-T14: catch formatting itself must not rethrow (evil exception
// objects). exceptionCase asserts no throw, ok:false, reason EXACTLY
// 'checkpoint-snapshot-exception', safeStop, input/action cleared, and
// qi/q12/cooldown ledger + world + position zero partial write.
t('T12 FIX005 message getter rethrows safeStop exact reason',()=>exceptionCase(c=>{
  const evil={};Object.defineProperty(evil,'message',{get(){throw new Error('message-getter-boom');}});
  c.toJSON=()=>{throw evil;};return c;}));
t('T13 FIX005 Symbol.toPrimitive/toString rethrows safeStop exact reason',()=>exceptionCase(c=>{
  const evil={toString(){throw new Error('toString-boom');},
    [Symbol.toPrimitive](){throw new Error('toPrimitive-boom');}};
  c.toJSON=()=>{throw evil;};return c;}));
t('T14 FIX005 plain Error safeStop exact reason',()=>exceptionCase(c=>{
  c.toJSON=()=>{throw new Error('plain-boom');};return c;}));

console.log(`TOTAL pass=${pass} fail=${fail}`);
if(process.env.RESULT_JSON){const {writeFileSync}=await import('node:fs');writeFileSync(process.env.RESULT_JSON,JSON.stringify({pass,fail,results},null,2));}
process.exit(fail?1:0);
