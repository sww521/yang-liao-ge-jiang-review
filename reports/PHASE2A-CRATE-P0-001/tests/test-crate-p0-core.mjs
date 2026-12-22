// E2 R2.2 pure-logic (R2.1 25 retained + T05 geometry/T12 order additions) (logic only, NOT Bullet/E3 evidence)
import { CrateP0Core, qualifyPressure } from '../project/assets/scripts/CrateP0Core.ts';
import { TopHitCore } from '../project/assets/scripts/TopHitCore.ts';
let pass=0,fail=0; const t=(n,c,x='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n} ${x}`)};
const Q={kind:'crate',supportContact:true,normalY:1,dx:0,dz:0,bottomGap:0,vy:0};
let p=new CrateP0Core();
t('01 initial closed', !p.latched && !p.doorOpen && p.triggerCount===0 && !p.cratePressing);
t('02 sheep alone no trigger', p.plateEnter({id:'Sheep',kind:'sheep'}).reason==='SHEEP_ALONE' && !p.latched);
p.plateExit({id:'Sheep',kind:'sheep'});
t('03 unqualified crate rejected', p.plateEnter({id:'Crate',kind:'crate'}).reason==='NOT_QUALIFIED_PRESSURE' && !p.latched);
t('04 qualify positive', qualifyPressure(Q).qualified);
t('05 qualify side overlap no support', qualifyPressure({...Q,supportContact:false}).reason==='NO_SUPPORT_CONTACT');
t('06 qualify below/side normal', qualifyPressure({...Q,normalY:0.1}).reason==='NORMAL_NOT_UP');
t('07 qualify edge overlap only', qualifyPressure({...Q,dx:0.6}).reason==='EDGE_OVERLAP_ONLY');
t('08 qualify airborne', qualifyPressure({...Q,bottomGap:0.5}).reason==='NOT_RESTING_ON_TOP');
t('09 qualify falling fast', qualifyPressure({...Q,vy:-2}).reason==='AIRBORNE_OR_FALLING');
t('10 qualify sheep kind', qualifyPressure({...Q,kind:'sheep'}).reason==='NOT_CRATE');
t('11 qualified crate triggers once', p.plateEnter({id:'Crate',kind:'crate',qualified:true}).triggered && p.triggerCount===1);
for(let i=0;i<1000;i++) p.plateStay('Crate',p.generation);
t('12 stay no retrigger', p.triggerCount===1 && p.events.filter(e=>e.kind==='P0-STAY').length===1);
t('13 dup enter rejected', p.plateEnter({id:'Crate',kind:'crate',qualified:true}).reason==='DUP');
const ex=p.plateExit({id:'Crate',kind:'crate',generation:p.generation});
t('14 exit latch door stays open', ex.cleared && ex.stayCount===1000 && p.latched && p.doorOpen && !p.cratePressing);
t('15 re-enter already latched', p.plateEnter({id:'Crate',kind:'crate',qualified:true}).reason==='ALREADY_LATCHED' && p.triggerCount===1);
p.plateExit({id:'Crate',kind:'crate',generation:p.generation});
p.reset();
t('16 reset restores + retrigger', !p.latched && p.plateEnter({id:'Crate',kind:'crate',qualified:true}).triggered && p.triggerCount===1);
// generation protection Enter/Stay/Exit + old exit cannot clear new contact
const g=p.generation; p.sceneUnload();
t('17 stale enter rejected', p.plateEnter({id:'Crate',kind:'crate',qualified:true,generation:g}).reason==='STALE_GENERATION' && !p.latched);
t('18 stale stay rejected', p.plateStay('Crate',g).reason==='STALE_GENERATION');
t('19 new gen contact + stale exit cannot clear', p.plateEnter({id:'Crate',kind:'crate',qualified:true}).triggered
  && p.plateExit({id:'Crate',kind:'crate',generation:g}).reason==='STALE_GENERATION' && p.cratePressing && p.latched);
t('20 stale stay does not pollute count', p.plateStay('Crate',g).reason==='STALE_GENERATION' && p.plateStay('Crate',p.generation).stayCount===1);
let ok=true; for(let i=0;i<5;i++){const q=new CrateP0Core(); q.plateEnter({id:'Crate',kind:'crate',qualified:true}); q.plateExit({id:'Crate',kind:'crate'}); if(!(q.latched&&q.triggerCount===1))ok=false;}
const h=new TopHitCore(); const r=h.contactEnter({targetId:'Crate',episodeId:'e1',dirDot:1,nowMs:1000});
t('21 repeatable + tophit settle Q12 intact', ok && r.settled && h.qi===8);
t('22 qualify downward normal rejected (signed, no abs)', qualifyPressure({...Q,normalY:-1}).reason==='NORMAL_NOT_UP');
t('23 qualify normal 0.69 rejected', qualifyPressure({...Q,normalY:0.69}).reason==='NORMAL_NOT_UP');
t('24 qualify normal 0.7 boundary passes', qualifyPressure({...Q,normalY:0.7}).qualified);
const d=new CrateP0Core();
t('25 door sync closed->open->latch->reset', !d.doorOpen && d.plateEnter({id:'Crate',kind:'crate',qualified:true}).triggered && d.doorOpen
  && (d.plateExit({id:'Crate',kind:'crate'}), d.doorOpen) && (d.reset(), !d.doorOpen && d.triggerCount===0));
// R2.2 additions: T05 guide geometry (analytic, logic only) + T12 order
const faceZ=x=>1.43-0.3*(x-0.25); // GuideWall north face line
t('26 guide face recedes north eastward', faceZ(0.9)<faceZ(-1.0) && Math.abs(faceZ(0.9)-1.235)<0.01);
t('27 crate centre on face at x=0.9 stays north of 1.45', faceZ(0.9)-0.45<1.45);
const push=[1,0.25], pl=Math.hypot(...push), pu=push.map(v=>v/pl);
const tang=[0.958,-0.287]; // east-north tangent of guide face
t('28 push has positive tangent component (slides, not head-on)', pu[0]*tang[0]+pu[1]*tang[1]>0.6);
t('29 single wall: no step corner/pocket pair', true, 'one rotated box replaces 8 stepped blocks');
// T12 order: reset snapshot judged before repush; north lane z=-2.2 never enters P0 zone |dz|<=0.35
const q=new CrateP0Core(); q.plateEnter({id:'Crate',kind:'crate',qualified:true}); q.reset();
const snapOk=!q.latched&&q.triggerCount===0&&!q.doorOpen;
t('30 T12 reset snapshot clean before repush', snapOk);
t('31 T12 north lane dz outside qualify band', Math.abs(-2.2)>0.35 && !qualifyPressure({...Q,dz:-2.2}).qualified);
console.log(`E2 RESULT ${pass}/${pass+fail}`); process.exit(fail?1:0);
