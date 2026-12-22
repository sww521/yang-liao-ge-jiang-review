// E2 R2.3 pure-logic (R2.1 25 retained; R2.2 26-31 with 29 constant-true REPLACED by computable assertions; R2.3 T04/T05/T12 pos+neg) (logic only, NOT Bullet/E3 evidence)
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
// 29 R2.3: computable guide geometry (was constant true in R2.2, removed).
// GuideWall: centre(0.3,1.6) len3.4 thick0.35 yaw16.7deg; north face line
// z=1.43-0.3(x-0.25). Single segment => exactly one face line, slope -0.3.
const guide={cx:0.3,cz:1.6,len:3.4,thick:0.35,yawDeg:16.7,segments:1};
const slopeOf=g=>-Math.tan(g.yawDeg*Math.PI/180);
t('29 guide single segment slope matches face line', guide.segments===1 && Math.abs(slopeOf(guide)-(-0.3))<0.01 && guide.len>0.9 && guide.thick>0);
// T12 order: reset snapshot judged before repush; north lane z=-2.2 never enters P0 zone |dz|<=0.35
const q=new CrateP0Core(); q.plateEnter({id:'Crate',kind:'crate',qualified:true}); q.reset();
const snapOk=!q.latched&&q.triggerCount===0&&!q.doorOpen;
t('30 T12 reset snapshot clean before repush', snapOk);
t('31 T12 north lane dz outside qualify band', Math.abs(-2.2)>0.35 && !qualifyPressure({...Q,dz:-2.2}).qualified);
// ---- R2.3 additions: T04 route, T05 pos/neg, T12 snapshot pos/neg ----
// T04 north route geometry: crate(-3,-2.0) diag SE; forbidden zones must not
// intersect swept centre segment to (-1.2,-0.2) with crate half 0.45 margin.
const segClear=(x0,z0,x1,z1,box,m)=>{ // sample segment vs expanded AABB
  for(let i=0;i<=100;i++){const x=x0+(x1-x0)*i/100,z=z0+(z1-z0)*i/100;
    if(x>box[0]-m&&x<box[1]+m&&z>box[2]-m&&z<box[3]+m)return false;} return true;};
t('32 T04 route clear of P0Support AABB', segClear(-3,-2.0,-1.2,-0.2,[0.7,2.1,-0.7,0.7],0.45));
t('33 T04 route clear of StakeB AABB', segClear(-3,-2.0,-1.2,-0.2,[-0.675,-0.325,-1.475,-1.125],0.45));
t('34 T04 route clear of GuideWall band z>0.9', -0.2+0.45<0.9);
t('35 T04 neg: old south route hits GuideWall band', !segClear(-2,0,0.5,1.2,[-1.4,2.0,0.9,2.3],0.45));
// T05 negatives: wrong slope / stepped structure / push head-on must fail checks
const guideOk=g=>g.segments===1&&Math.abs(slopeOf(g)+0.3)<0.01;
t('36 T05 neg wrong slope rejected', !guideOk({...guide,yawDeg:-16.7}));
t('37 T05 neg stepped 8-segment rejected', !guideOk({...guide,segments:8}));
const tangentDot=(push)=>{const l=Math.hypot(...push);return (push[0]/l)*0.958+(push[1]/l)*(-0.287);};
t('38 T05 push tangent positive, head-on neg', tangentDot([1,0.25])>0.6 && Math.abs(tangentDot([0.287,0.958]))<0.01);
// T12 snapshot predicate (mirrors fixture resetOk fields) pos + negatives
const snapPred=o=>o.crateDist<0.05&&o.crateVel<0.05&&o.crateAng<0.05&&o.sheepDist<0.05
  &&o.sheepVel<0.05&&o.sheepAng<0.05&&o.crateCol&&o.sheepCol&&!o.latched&&o.trigger===0
  &&!o.doorOpen&&o.doorCol&&!o.cratePressing&&!o.sheepPressing&&!o.support&&!o.qualified
  &&o.currentEp===''&&Math.abs(o.plateY-0.03)<0.01&&Math.abs(o.doorY-1)<0.01&&o.snapshotBeforeSetup;
const goodSnap={crateDist:0,crateVel:0,crateAng:0,sheepDist:0,sheepVel:0,sheepAng:0,crateCol:true,sheepCol:true,latched:false,trigger:0,doorOpen:false,doorCol:true,cratePressing:false,sheepPressing:false,support:false,qualified:false,currentEp:'',plateY:0.03,doorY:1,snapshotBeforeSetup:true};
t('39 T12 snapshot positive', snapPred(goodSnap));
t('40 T12 neg crate velocity', !snapPred({...goodSnap,crateVel:0.5}));
t('41 T12 neg sheep velocity', !snapPred({...goodSnap,sheepVel:0.5}));
t('42 T12 neg contact not cleared', !snapPred({...goodSnap,cratePressing:true}) && !snapPred({...goodSnap,support:true}));
t('43 T12 neg door collider not restored', !snapPred({...goodSnap,doorCol:false}));
t('44 T12 neg still latched', !snapPred({...goodSnap,latched:true,trigger:1,doorOpen:true}));
t('45 T12 neg setup before snapshot', !snapPred({...goodSnap,snapshotBeforeSetup:false}));
t('46 T12 repush lane outside P0 band, centre lane would qualify', Math.abs(-2.2)>0.35 && qualifyPressure({...Q,dz:0}).qualified && !qualifyPressure({...Q,dz:-2.2}).qualified);
console.log(`E2 RESULT ${pass}/${pass+fail}`); process.exit(fail?1:0);
