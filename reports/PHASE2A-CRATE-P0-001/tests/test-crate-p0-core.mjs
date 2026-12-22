// E2 pure-logic 12 classes (logic only, NOT Bullet/E3 evidence)
import { CrateP0Core } from '../project/assets/scripts/CrateP0Core.ts';
import { TopHitCore } from '../project/assets/scripts/TopHitCore.ts';
let pass=0,fail=0; const t=(n,c,x='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n} ${x}`)};
// 1 initial config/state
let p=new CrateP0Core();
t('01 initial closed', !p.latched && !p.doorOpen && p.triggerCount===0 && !p.cratePressing);
// 2 no contact / sheep alone
t('02 sheep alone no trigger', p.plateEnter({id:'Sheep',kind:'sheep'}).reason==='SHEEP_ALONE' && !p.latched && p.sheepPressing);
p.plateExit({id:'Sheep',kind:'sheep'});
// 3 crate enter triggers once
t('03 crate enter triggers', p.plateEnter({id:'Crate',kind:'crate'}).triggered && p.latched && p.doorOpen && p.triggerCount===1);
// 4 stay no retrigger (1000 stays, 1 log)
for(let i=0;i<1000;i++) p.plateStay('Crate');
t('04 stay no retrigger', p.triggerCount===1 && p.events.filter(e=>e.kind==='P0-STAY').length===1);
// 5 dup enter rejected
t('05 dup enter rejected', p.plateEnter({id:'Crate',kind:'crate'}).reason==='DUP' && p.triggerCount===1);
// 6 exit latch keeps door open
const ex=p.plateExit({id:'Crate',kind:'crate'});
t('06 exit latch door stays open', ex.cleared && ex.stayCount===1000 && p.latched && p.doorOpen && !p.cratePressing);
// 7 re-enter after latch no second trigger
t('07 re-enter already latched', p.plateEnter({id:'Crate',kind:'crate'}).reason==='ALREADY_LATCHED' && p.triggerCount===1);
p.plateExit({id:'Crate',kind:'crate'});
// 8 sheep after latch does nothing
t('08 sheep after latch inert', !p.plateEnter({id:'Sheep',kind:'sheep'}).triggered && p.triggerCount===1);
p.plateExit({id:'Sheep',kind:'sheep'});
// 9 reset restores
p.reset();
t('09 reset restores', !p.latched && !p.doorOpen && p.triggerCount===0);
t('09b trigger again after reset', p.plateEnter({id:'Crate',kind:'crate'}).triggered && p.triggerCount===1);
// 10 unload stale generation
const g=p.generation; p.sceneUnload();
t('10 unload stale rejected', p.plateEnter({id:'Crate',kind:'crate',generation:g}).reason==='STALE_GENERATION' && !p.latched);
// 11 stale stay silent
const before=p.events.length; for(let i=0;i<100;i++) p.plateStay('Crate');
t('11 stale stay silent', p.events.length===before);
// 12 repeatable fresh runs + tophit integration (push settle, Q12 intact)
let ok=true; for(let i=0;i<5;i++){const q=new CrateP0Core(); q.plateEnter({id:'Crate',kind:'crate'}); q.plateExit({id:'Crate',kind:'crate'}); if(!(q.latched&&q.triggerCount===1))ok=false;}
const h=new TopHitCore(); const r=h.contactEnter({targetId:'Crate',episodeId:'e1',dirDot:1,nowMs:1000});
t('12 repeatable + tophit settle', ok && r.settled && h.qi===8);
console.log(`E2 RESULT ${pass}/${pass+fail}`); process.exit(fail?1:0);
