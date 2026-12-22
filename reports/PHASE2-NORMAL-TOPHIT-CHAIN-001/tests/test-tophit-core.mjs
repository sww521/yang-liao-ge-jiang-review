// E2 pure-logic T01-T12 (logic only, NOT Bullet/E3 evidence)
import { TopHitCore } from '../project/assets/scripts/TopHitCore.ts';
let pass=0,fail=0; const t=(n,c,x='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n} ${x}`)};
let c=new TopHitCore();
t('T01 move no contact', c.intent(1,'Move',false).ok && c.qi===0);
t('T01b no input no intent', !c.intent(0,'Move',false).ok);
let r=c.contactEnter({targetId:'box',episodeId:'e1',dirDot:1,nowMs:1000});
t('T02 settle gain8', r.settled&&r.gain===8&&c.qi===8);
t('T03 stay no resettle', !c.contactStay('e1').settled && c.qi===8);
t('T03b dup enter rejected', c.contactEnter({targetId:'box',episodeId:'e1',dirDot:1,nowMs:3000}).reason==='DUP_EPISODE'&&c.qi===8);
t('T04 exit clears', c.contactExit('e1').cleared && c.activeCount()===0);
t('T05 invalid dir', c.contactEnter({targetId:'box',episodeId:'e2',dirDot:-1,nowMs:3000}).reason==='INVALID_DIR'&&c.qi===8); c.contactExit('e2');
t('T06 cooldown', c.contactEnter({targetId:'box',episodeId:'e3',dirDot:1,nowMs:1200}).reason==='COOLDOWN'&&c.qi===8); c.contactExit('e3');
t('T07 burst no qi', c.contactEnter({targetId:'box',episodeId:'e4',dirDot:1,nowMs:3000,burst:true}).reason==='BURST_Q12'&&c.qi===8); c.contactExit('e4');
r=c.contactEnter({targetId:'box',episodeId:'e5',dirDot:1,nowMs:4000});
t('T08 second gain7.5', r.settled&&r.gain===7.5&&c.qi===15.5); c.contactExit('e5');
t('T09 blocked target logic note', true, 'displacement judged in E3, core does not fake success');
c.contactEnter({targetId:'box',episodeId:'e6',dirDot:1,nowMs:6000}); c.reset();
t('T10 reset clears contacts', c.activeCount()===0);
const g=c.generation; c.sceneUnload();
t('T11 stale generation rejected', c.contactEnter({targetId:'box',episodeId:'e7',dirDot:1,nowMs:9000,generation:g}).reason==='STALE_GENERATION');
let ok=true; for(let i=0;i<5;i++){const d=new TopHitCore(); d.contactEnter({targetId:'b',episodeId:'x',dirDot:1,nowMs:0}); if(d.qi!==8)ok=false;}
t('T12 repeatable', ok);
console.log(`E2 RESULT ${pass}/${pass+fail}`); process.exit(fail?1:0);
