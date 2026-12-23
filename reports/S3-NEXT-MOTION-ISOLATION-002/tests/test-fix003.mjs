// FIX-003: topHit evidence admission + snapshot cross-field consistency.
// Expected defined before fix (red on baseline 66367eb).
import { MotionSystem } from '../src/MotionSystem.ts';
let pass=0,fail=0;const results=[];
const t=(n,fn)=>{let c=false,x='';try{c=!!fn();}catch(e){x=String(e?.message??e);}c?pass++:fail++;results.push({name:n,pass:c,detail:x});console.log(`${c?'PASS':'FAIL'} ${n} ${x}`);};
const VP={w:1280,h:720};const fresh=()=>new MotionSystem({viewport:VP});
const clone=o=>JSON.parse(JSON.stringify(o));
const VALID={moving:true,validDirection:true,source:'move',moveVector:{x:1,y:0}};
const moving=()=>{const s=fresh();s.am.setMoveVector(1,0);return s;};
const ledger=s=>JSON.stringify(s.am.ledgerSnapshot());
// Seed a prior settled hit so cooldown/contact/lastTopHit are non-trivial, then
// every invalid call must leave the whole ledger byte-identical.
const seededHit=()=>{const s=moving();s.am.topHit('seed',0,{...VALID,moveVector:{x:1,y:0}});return s;};
const rejectsUnchanged=(call)=>{const s=seededHit();const before=ledger(s);const r=call(s);return !r.ok&&ledger(s)===before;};

t('S05a empty contactId rejected ledger unchanged',()=>rejectsUnchanged(s=>s.am.topHit('',1000,{...VALID})));
t('S05b blank contactId rejected ledger unchanged',()=>rejectsUnchanged(s=>s.am.topHit('   ',1000,{...VALID})));
t('S05c missing contactId rejected ledger unchanged',()=>rejectsUnchanged(s=>s.am.topHit(undefined,1000,{...VALID}))&&rejectsUnchanged(s=>s.am.topHit(null,1000,{...VALID}))&&rejectsUnchanged(s=>s.am.topHit(42,1000,{...VALID})));
t('S05d NaN now rejected ledger unchanged',()=>rejectsUnchanged(s=>s.am.topHit('c1',NaN,{...VALID})));
t('S05e Infinity now rejected ledger unchanged',()=>rejectsUnchanged(s=>s.am.topHit('c1',Infinity,{...VALID}))&&rejectsUnchanged(s=>s.am.topHit('c1',-Infinity,{...VALID})));
t('S05f missing now rejected ledger unchanged',()=>rejectsUnchanged(s=>s.am.topHit('c1',undefined,{...VALID}))&&rejectsUnchanged(s=>s.am.topHit('c1',null,{...VALID}))&&rejectsUnchanged(s=>s.am.topHit('c1','1000',{...VALID})));
t('S05g NaN/Infinity moveVector rejected ledger unchanged',()=>rejectsUnchanged(s=>s.am.topHit('c1',1000,{...VALID,moveVector:{x:NaN,y:0}}))&&rejectsUnchanged(s=>s.am.topHit('c1',1000,{...VALID,moveVector:{x:Infinity,y:0}}))&&rejectsUnchanged(s=>s.am.topHit('c1',1000,{...VALID,moveVector:{x:1,y:-Infinity}})));
t('S05h missing moveVector rejected ledger unchanged',()=>rejectsUnchanged(s=>s.am.topHit('c1',1000,{moving:true,validDirection:true,source:'move'}))&&rejectsUnchanged(s=>s.am.topHit('c1',1000,{...VALID,moveVector:null}))&&rejectsUnchanged(s=>s.am.topHit('c1',1000,{...VALID,moveVector:{x:1}})));
t('S05i missing ctx and non-move source rejected ledger unchanged',()=>rejectsUnchanged(s=>s.am.topHit('c1',1000))&&rejectsUnchanged(s=>s.am.topHit('c1',1000,{...VALID,source:'burst'})));
t('S05j zero/opposite moveVector rejected ledger unchanged',()=>rejectsUnchanged(s=>s.am.topHit('c1',1000,{...VALID,moveVector:{x:0,y:0}}))&&rejectsUnchanged(s=>s.am.topHit('c1',1000,{...VALID,moveVector:{x:-1,y:0}})));
t('S05k valid evidence still settles gain cooldown burst-no-refund',()=>{const s=moving();const q=s.am.qi;const r=s.am.topHit('crate1',0,{...VALID});const cd=s.am.topHit('crate2',100,{...VALID});return r.ok&&s.am.qi===q+8&&s.am.q12===1&&!cd.ok&&/cooldown/.test(cd.reason);});

// FIX-04 cross-field: build a REAL generated snapshot (burst + topHit settled),
// then tamper one relation at a time; restore must safeStop with zero partial write.
const realCheckpoint=()=>{const s=fresh();s.am.qi=100;s.am.setMoveVector(1,0);
  s.am.requestBurst(0,1000);s.am.tick(2000,0);s.am.tick(3000,0);s.am.setMoveVector(1,0);
  s.am.topHit('crate1',3000,{...VALID});s.world.roads.add('road1');s.world.crates.c1='moved';
  s.world.mechanisms.gate='open';s.world.rescue='done';s.world.progress=3;
  s.physics.position={x:2,y:0.66,z:3};s.saveCheckpoint();return s;};
const tamper=(mut)=>{const s=realCheckpoint();
  const before={ledger:ledger(s),roads:['keep'],crates:{c1:'safe'},mech:{gate:'closed'},rescue:'pending',progress:2,pos:{x:5,y:0.66,z:5}};
  s.am.qi=11;s.am.q12=1;s.world.roads=new Set(before.roads);s.world.crates=clone(before.crates);
  s.world.mechanisms=clone(before.mech);s.world.rescue=before.rescue;s.world.progress=before.progress;
  s.physics.position=clone(before.pos);const ledgerBefore=ledger(s);
  mut(s.checkpoint);const r=s.reset('checkpoint');
  const noPartial=ledger(s)===ledgerBefore&&s.world.roads.has('keep')&&!s.world.roads.has('road1')
    &&s.world.crates.c1==='safe'&&s.world.mechanisms.gate==='closed'&&s.world.rescue==='pending'
    &&s.world.progress===2&&s.physics.position.x===5&&s.physics.position.z===5;
  s.am.setMoveVector(1,0);const sealed=s.am.mode==='safeStop'&&s.am.move.x===0&&!s.am.requestJump(9,9999).ok;
  return !r.ok&&noPartial&&sealed;};
t('S04a burstResource contradicts qi rejected no partial',()=>tamper(c=>{c.burstResource=c.qi+1;}));
t('S04b burstCooldownUntil contradicts lastBurstAt+650 rejected',()=>tamper(c=>{c.burstCooldownUntil=c.lastBurstAt+649;})&&tamper(c=>{c.burstCooldownUntil=c.lastBurstAt+651;}));
t('S04c topHitCooldownUntil contradicts lastTopHitAt+650 rejected',()=>tamper(c=>{c.topHitCooldownUntil=c.lastTopHitAt+0;}));
t('S04d lastTopHit.at contradicts lastTopHitAt rejected',()=>tamper(c=>{c.lastTopHit.at=c.lastTopHitAt+1;}));
t('S04e lastTopHit null but lastTopHitAt set rejected',()=>tamper(c=>{c.lastTopHit=null;}));
t('S04f duplicate/blank activeContacts and roads rejected',()=>tamper(c=>{c.activeContacts=['crate1','crate1'];})&&tamper(c=>{c.activeContacts=['  '];})&&tamper(c=>{c.roads=['road1','road1'];}));
t('S04g legal generated snapshot restores fully opens input',()=>{const s=realCheckpoint();const snap=clone(s.checkpoint);s.am.qi=5;s.world.progress=9;const r=s.reset('checkpoint');s.am.setMoveVector(1,0);return r.ok&&s.am.qi===snap.qi&&s.am.q12===snap.q12&&s.world.progress===3&&s.world.rescue==='done'&&s.physics.position.x===2&&s.am.mode==='move';});
t('S04h invalid cross-field then valid retry recovers',()=>{const s=realCheckpoint();const good=clone(s.checkpoint);s.checkpoint.burstResource=good.qi+5;const r1=s.reset('checkpoint');const sealed=s.am.mode==='safeStop';s.checkpoint=good;const r2=s.reset('checkpoint');return !r1.ok&&sealed&&r2.ok&&s.am.qi===good.qi;});

console.log(`TOTAL pass=${pass} fail=${fail}`);
if(process.env.RESULT_JSON){const {writeFileSync}=await import('node:fs');writeFileSync(process.env.RESULT_JSON,JSON.stringify({pass,fail,results},null,2));}
process.exit(fail?1:0);
