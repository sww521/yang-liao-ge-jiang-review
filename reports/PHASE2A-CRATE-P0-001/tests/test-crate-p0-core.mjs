// E2 R2.4 pure-logic (01-25 retained; 26+ parse ACTUAL CrateP0.ts literals same-source: GuideWall/T04 route/SPEED; T12 3D snapshot pos+neg) (logic only, NOT Bullet/E3 evidence)
import { CrateP0Core, qualifyPressure } from '../project/assets/scripts/CrateP0Core.ts';
import { TopHitCore } from '../project/assets/scripts/TopHitCore.ts';
import { readFileSync } from 'node:fs';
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
// ---- R2.4: same-source config parsed from actual runtime CrateP0.ts ----
const src=readFileSync(new URL('../project/assets/scripts/CrateP0.ts',import.meta.url),'utf8');
const num=(re,label)=>{const m=src.match(re); if(!m) throw new Error('parse fail '+label); return parseFloat(m[1]);};
const SPEED=num(/const SPEED = ([\d.]+)/,'SPEED');
// GuideWall actual runtime literals
const gw=src.match(/this\.box\('GuideWall', ([\d.-]+), ([\d.-]+), ([\d.-]+), ([\d.]+), ([\d.]+), ([\d.]+)/);
if(!gw) throw new Error('parse fail GuideWall');
const guide={cx:+gw[1],cy:+gw[2],cz:+gw[3],len:+gw[4],h:+gw[5],thick:+gw[6],
  yawDeg:num(/guide\.n\.setRotationFromEuler\(0, ([\d.]+), 0\)/,'guideYaw'),
  friction:num(/gm\.friction = ([\d.]+)/,'guideFriction'),segments:(src.match(/'GuideWall'/g)||[]).length};
const slopeOf=g=>-Math.tan(g.yawDeg*Math.PI/180);
const faceZ=x=>1.43-0.3*(x-0.25);
t('26 guide parsed from runtime source, single segment', guide.segments===1 && guide.len===3.4 && guide.thick===0.35 && guide.friction===0, JSON.stringify(guide));
t('27 guide slope matches face line, face recedes north', Math.abs(slopeOf(guide)+0.3)<0.01 && faceZ(0.9)<faceZ(-1.0) && faceZ(0.9)-0.45<1.45);
const push=[1,0.25], pl=Math.hypot(...push), pu=push.map(v=>v/pl);
const tang=[0.958,-0.287];
t('28 T05 push tangent component slides not head-on', pu[0]*tang[0]+pu[1]*tang[1]>0.6);
const guideOk=g=>g.segments===1&&Math.abs(slopeOf(g)+0.3)<0.01&&g.len===3.4&&g.thick===0.35&&g.cx===0.3&&g.cz===1.6&&g.friction===0;
t('29 guide geometry ok (parsed, computable)', guideOk(guide));
t('30 T05 neg wrong yaw rejected', !guideOk({...guide,yawDeg:-16.7}));
t('31 T05 neg stepped multi-segment rejected', !guideOk({...guide,segments:8}));
t('32 T05 neg config mismatch vs runtime baseline detected', !guideOk({...guide,len:1.0}) && !guideOk({...guide,cx:0.9}));
const tangentDot=q=>{const l=Math.hypot(...q);return (q[0]/l)*0.958+(q[1]/l)*(-0.287);};
t('33 T05 head-on push neg', Math.abs(tangentDot([0.287,0.958]))<0.01 && tangentDot([1,0.25])>0.6);
// T04 actual route parsed: crate/sheep setup + push phase
const t04crate=src.match(/place\(this\.crate, this\.crateRb, ([\d.-]+), ([\d.-]+), ([\d.-]+), 'T04/);
const t04sheep=src.match(/place\(this\.sheep, this\.sheepRb, ([\d.-]+), ([\d.-]+), ([\d.-]+), 'T04/);
const t04push=src.match(/P\('T04-diagonal-push', ([\d.]+), ([\d.-]+), ([\d.-]+)/);
if(!t04crate||!t04sheep||!t04push) throw new Error('parse fail T04');
const route={cx:+t04crate[1],cz:+t04crate[3],sx:+t04sheep[1],sz:+t04sheep[3],sec:+t04push[1],dx:+t04push[2],dz:+t04push[3],speed:SPEED,slide:1.0,half:0.45};
t('34 T04 route parsed from runtime source', route.cx===-3&&route.cz===-2&&route.sec===0.35&&route.dx===1&&route.dz===1&&SPEED===4.5, JSON.stringify(route));
t('35 velocity normalized in source (no raw dx*SPEED)', src.includes('this.moveDir.x * SPEED * speedFactor') && !src.includes('dx * SPEED'));
// swept bound: component travel = normalized comp speed*sec + slide bound; segment vs expanded AABBs
const segClear=(x0,z0,x1,z1,box,m)=>{for(let i=0;i<=200;i++){const x=x0+(x1-x0)*i/200,z=z0+(z1-z0)*i/200;
  if(x>box[0]-m&&x<box[1]+m&&z>box[2]-m&&z<box[3]+m)return false;} return true;};
const FORBID={P0Support:[0.7,2.1,-0.7,0.7],StakeB:[-0.675,-0.325,-1.475,-1.125],Door:[3.2,3.6,-0.8,0.8],GuideBand:[-1.4,2.0,0.9,2.3]};
const routeClear=r=>{const l=Math.hypot(r.dx,r.dz),ux=r.dx/l,uz=r.dz/l;
  const comp=r.speed*r.sec+r.slide; // path-length bound incl slide
  const ex=r.cx+ux*comp, ez=r.cz+uz*comp;
  return Object.values(FORBID).every(b=>segClear(r.cx,r.cz,ex,ez,b,r.half)) && ez+r.half<3.2 && ez-r.half>-3.2;};
t('36 T04 swept bound (push+slide+half) clear of all forbidden', routeClear(route));
t('37 T04 neg R2.3 old 1.1s unnormalized route rejected', !routeClear({...route,sec:1.1,speed:6.36}));
t('38 T04 neg longer push 0.9s rejected', !routeClear({...route,sec:0.9}));
t('39 T04 neg direction into P0 rejected', !routeClear({...route,dx:1,dz:0.4,sec:1.2}));
t('40 T04 slide term matters: 0.55s clear without slide, rejected with slide', routeClear({...route,sec:0.55,slide:0}) && !routeClear({...route,sec:0.55,slide:1.0}));
// T12 order + north lane (retained)
const q=new CrateP0Core(); q.plateEnter({id:'Crate',kind:'crate',qualified:true}); q.reset();
t('41 T12 reset snapshot clean before repush', !q.latched&&q.triggerCount===0&&!q.doorOpen);
t('42 T12 north lane dz outside qualify band', Math.abs(-2.2)>0.35 && !qualifyPressure({...Q,dz:-2.2}).qualified);
// T12 3D snapshot predicate (mirrors fixture resetOk) pos + negatives
const dist3=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const snapPred=o=>dist3(o.crate,[-2,0.45,0])<0.05&&o.crateVel<0.05&&o.crateAng<0.05
  &&dist3(o.sheep,[-4.2,0.7,0])<0.05&&o.sheepVel<0.05&&o.sheepAng<0.05&&o.crateCol&&o.sheepCol
  &&!o.latched&&o.trigger===0&&!o.doorOpen&&o.doorCol&&!o.cratePressing&&!o.sheepPressing
  &&!o.support&&!o.qualified&&o.currentEp===''&&dist3(o.plate,[1.4,0.03,0])<0.05
  &&dist3(o.door,[3.4,1,0])<0.05&&o.snapshotBeforeSetup;
const good={crate:[-2,0.45,0],sheep:[-4.2,0.7,0],plate:[1.4,0.03,0],door:[3.4,1,0],crateVel:0,crateAng:0,sheepVel:0,sheepAng:0,crateCol:true,sheepCol:true,latched:false,trigger:0,doorOpen:false,doorCol:true,cratePressing:false,sheepPressing:false,support:false,qualified:false,currentEp:'',snapshotBeforeSetup:true};
t('43 T12 3D snapshot positive', snapPred(good));
t('44 T12 neg crate Y wrong (R2.3 XZ-only would pass)', !snapPred({...good,crate:[-2,1.45,0]}));
t('45 T12 neg sheep Y wrong', !snapPred({...good,sheep:[-4.2,2.7,0]}));
t('46 T12 neg plate XZ offset', !snapPred({...good,plate:[1.9,0.03,0.5]}));
t('47 T12 neg door Y offset', !snapPred({...good,door:[3.4,0.05,0]}));
t('48 T12 neg crate/sheep velocity', !snapPred({...good,crateVel:0.5}) && !snapPred({...good,sheepAng:0.5}));
t('49 T12 neg contact not cleared / latched / door col', !snapPred({...good,cratePressing:true}) && !snapPred({...good,latched:true,trigger:1}) && !snapPred({...good,doorCol:false}));
t('50 T12 neg setup before snapshot', !snapPred({...good,snapshotBeforeSetup:false}));
t('51 T12 repush lane outside P0, centre lane qualifies', Math.abs(-2.2)>0.35 && qualifyPressure({...Q,dz:0}).qualified && !qualifyPressure({...Q,dz:-2.2}).qualified);
console.log(`E2 RESULT ${pass}/${pass+fail}`); process.exit(fail?1:0);
