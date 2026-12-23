// FIX-002 review-fix tests: FIX-05 topHit strict ctx + FIX-04 snapshot validation.
// Expected results defined before fix (red on baseline 668c986).
import { MotionSystem } from '../src/MotionSystem.ts';
let pass=0, fail=0; const results=[];
const t=(n,fn)=>{let c=false,x='';try{c=!!fn();}catch(e){x=String(e?.message??e);}c?pass++:fail++;results.push({name:n,pass:c,detail:x});console.log(`${c?'PASS':'FAIL'} ${n} ${x}`);};
const VP={w:1280,h:720};
const fresh=()=>new MotionSystem({viewport:VP});
const clone=o=>JSON.parse(JSON.stringify(o));
const VALID={moving:true,validDirection:true,source:'move',moveVector:{x:1,y:0}};
const moving=()=>{const s=fresh();s.am.setMoveVector(1,0);return s;};

// FIX-05: no default-pass ctx; mode/direction/moving/source all required
t('R05a idle topHit rejected no gain',()=>{const s=fresh();const q=s.am.qi;const r=s.am.topHit('c1',0,{...VALID});return s.am.mode==='idle'&&!r.ok&&s.am.qi===q&&s.am.q12===0;});
t('R05b air topHit rejected no gain',()=>{const s=moving();s.am.requestJump(0,0);const q=s.am.qi;const r=s.am.topHit('c1',100,{...VALID});return s.am.mode==='air'&&!r.ok&&s.am.qi===q;});
t('R05c recover topHit rejected no gain',()=>{const s=moving();s.am.qi=100;s.am.requestBurst(0,0);s.am.tick(1000,0);const q=s.am.qi;const r=s.am.topHit('c1',1100,{...VALID});return s.am.mode==='recover'&&!r.ok&&s.am.qi===q;});
t('R05d missing ctx rejected no gain',()=>{const s=moving();const q=s.am.qi;const r=s.am.topHit('c1',0);const r2=s.am.topHit('c2',1000,null);const r3=s.am.topHit('c3',2000,undefined);return !r.ok&&!r2.ok&&!r3.ok&&s.am.qi===q&&s.am.q12===0;});
t('R05e invalid source rejected no gain',()=>{const s=moving();const q=s.am.qi;const rs=['jump','brace','burst','unknown','',undefined].map((src,i)=>s.am.topHit('c'+i,i*1000,{moving:true,validDirection:true,source:src,moveVector:{x:1,y:0}}));return rs.every(r=>!r.ok)&&s.am.qi===q&&s.am.q12===0;});
t('R05f incomplete ctx fields rejected',()=>{const s=moving();const q=s.am.qi;const r1=s.am.topHit('c1',0,{validDirection:true,source:'move',moveVector:{x:1,y:0}});const r2=s.am.topHit('c2',1000,{moving:true,source:'move',moveVector:{x:1,y:0}});const r3=s.am.topHit('c3',2000,{moving:'yes',validDirection:true,source:'move',moveVector:{x:1,y:0}});return !r1.ok&&!r2.ok&&!r3.ok&&s.am.qi===q;});
t('R05g valid move contact settles gain cooldown dedup kept',()=>{const s=moving();const q=s.am.qi;const r=s.am.topHit('crate1',0,{...VALID});const cd=s.am.topHit('crate2',100,{...VALID});s.am.topHitExit('crate1');const dupCd=s.am.topHit('crate1',200,{...VALID});const later=s.am.topHit('crate1',1000,{...VALID});return r.ok&&s.am.qi===q+16&&!cd.ok&&/cooldown/.test(cd.reason)&&!dupCd.ok&&later.ok&&s.am.q12===2;});
t('R05h burst contact no refund kept',()=>{const s=moving();s.am.qi=100;s.am.requestBurst(0,0);const q=s.am.qi;const r=s.am.topHit('c1',100,{...VALID});return s.am.mode==='burst'&&!r.ok&&s.am.qi===q;});

// FIX-04: full snapshot validation before commit; invalid -> safeStop, no partial restore
const seeded=()=>{const s=fresh();s.world.roads.add('road1');s.world.crates.c1='moved';s.world.mechanisms.gate='open';s.world.rescue='done';s.world.progress=3;s.am.qi=55;s.am.q12=7;s.physics.position={x:2,y:0.66,z:3};s.saveCheckpoint();return s;};
const tamper=(mut)=>{const s=seeded();const before={qi:11,q12:1,progress:2,rescue:'pending',roads:['keep'],crates:{c1:'safe'},pos:{x:5,y:0.66,z:5}};s.am.qi=before.qi;s.am.q12=before.q12;s.world.progress=before.progress;s.world.rescue=before.rescue;s.world.roads=new Set(before.roads);s.world.crates=clone(before.crates);s.physics.position=clone(before.pos);mut(s.checkpoint);const r=s.reset('checkpoint');const noPartial=s.am.qi===before.qi&&s.am.q12===before.q12&&s.world.progress===before.progress&&s.world.rescue===before.rescue&&s.world.roads.has('keep')&&!s.world.roads.has('road1')&&s.world.crates.c1==='safe'&&s.physics.position.x===before.pos.x&&s.physics.position.z===before.pos.z;const inputSealed=(()=>{s.am.setMoveVector(1,0);const j=s.am.requestJump(9,9999);return s.am.move.x===0&&!j.ok;})();return !r.ok&&s.am.mode==='safeStop'&&noPartial&&inputSealed;};
t('R04a snapshot wrong version safeStop no partial',()=>tamper(c=>{c.version=99;}));
t('R04b snapshot field type errors safeStop no partial',()=>tamper(c=>{c.qi='55';})&&tamper(c=>{c.q12=1.5;})&&tamper(c=>{c.roads='road1';})&&tamper(c=>{c.crates=[];})&&tamper(c=>{c.activeContacts='c1';})&&tamper(c=>{c.rescue=123;}));
t('R04c snapshot numeric out of range safeStop no partial',()=>tamper(c=>{c.qi=101;})&&tamper(c=>{c.qi=-1;})&&tamper(c=>{c.q12=-1;})&&tamper(c=>{c.progress=0;})&&tamper(c=>{c.burstResource=999;})&&tamper(c=>{c.burstCooldownUntil=Infinity;}));
t('R04d snapshot illegal position safeStop no partial',()=>tamper(c=>{c.position={x:'2',y:0.66,z:3};})&&tamper(c=>{c.position={x:NaN,y:0.66,z:3};})&&tamper(c=>{c.position={x:99999,y:0.66,z:3};})&&tamper(c=>{c.position=null;}));
t('R04e snapshot nested structure errors safeStop no partial',()=>tamper(c=>{c.crates={c1:42};})&&tamper(c=>{c.mechanisms={gate:null};})&&tamper(c=>{c.roads=[123];})&&tamper(c=>{c.lastTopHit={contactId:1,at:'x',source:'move',moveVector:{x:1,y:0}};}));
t('R04f valid snapshot still restores fully and opens input',()=>{const s=seeded();s.am.qi=5;s.world.progress=9;const r=s.reset('checkpoint');s.am.setMoveVector(1,0);return r.ok&&s.am.qi===55&&s.am.q12===7&&s.world.progress===3&&s.world.rescue==='done'&&s.physics.position.x===2&&s.am.mode==='move';});
t('R04g cross invalid snapshot then valid checkpoint retry recovers',()=>{const s=seeded();const good=clone(s.checkpoint);s.checkpoint.qi='bad';const r1=s.reset('checkpoint');const sealed=s.am.mode==='safeStop';s.checkpoint=good;const r2=s.reset('checkpoint');return !r1.ok&&sealed&&r2.ok&&s.am.qi===55&&s.am.mode==='idle';});

console.log(`TOTAL pass=${pass} fail=${fail}`);
if(process.env.RESULT_JSON){const {writeFileSync}=await import('node:fs');writeFileSync(process.env.RESULT_JSON,JSON.stringify({pass,fail,results},null,2));}
process.exit(fail?1:0);
