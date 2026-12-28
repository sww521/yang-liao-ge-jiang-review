// YLJ-V14-TOPHIT-BURST-001 E2: production modules verbatim, PhysicsPort E2 stand-in.
import { register } from 'node:module';
import fs from 'node:fs';
register('data:text/javascript,'+encodeURIComponent(`
export async function resolve(spec,ctx,next){
  if(spec==='cc')return{url:'data:text/javascript,export class Vec3{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}}export class Node{}export class RigidBody{}export const PhysicsSystem={instance:{syncSceneToPhysics(){}}};',shortCircuit:true};
  if((spec.startsWith('./')||spec.startsWith('../'))&&!spec.endsWith('.ts')){try{return await next(spec+'.ts',ctx);}catch(e){}}
  return next(spec,ctx);}`));
const CAND='../../../formal-top-hit-burst-001';
const { MotionSystem } = await import(CAND+'/assets/scripts/d1/MotionSystem.ts');
const { ProductionInputAdapter } = await import(CAND+'/assets/scripts/d1/ProductionInputAdapter.ts');
const cfgMod = await import(CAND+'/assets/scripts/production/ProductionConfig.ts');
const { classifyTarget } = await import(CAND+'/assets/scripts/d1/TopHitPolicy.ts');
let pass=0,fail=0; const ok=(n,c)=>{c?pass++:fail++;console.log((c?'PASS':'FAIL'),n)};
const near=(a,b)=>Math.abs(a-b)<1e-9;
const asm=fs.readFileSync(new URL(CAND+'/assets/scripts/d1/ProductionAssembly.ts',import.meta.url),'utf8');
const amSrc=fs.readFileSync(new URL(CAND+'/assets/scripts/d1/ActionManager.ts',import.meta.url),'utf8');

// AC1 config
ok('AC1 topHitBurstActionParams exists',typeof cfgMod.topHitBurstActionParams==='function');
const P=typeof cfgMod.topHitBurstActionParams==='function'?cfgMod.topHitBurstActionParams():null;
ok('AC1 values 30/100/60/enabled',!!P&&P.qiInitial===30&&P.qiCap===undefined&&P.qiMax===100&&P.burstCost===60&&P.topHitEnabled===true);
ok('AC1 gains/cooldown/brace/thresholds',!!P&&JSON.stringify(P.topHitGains)==='[8,7.5,7,6.5,6,5.5]'&&P.gainFloor===5&&P.cooldownMs===650&&P.braceDrainPerSec===10&&P.lightDirDotExclusive===0&&P.mediumDirDotMin===0.5&&P.mediumSpeedMin===3.0);
ok('AC1 frozen',!!P&&Object.isFrozen(P)&&Object.isFrozen(P.topHitGains));
ok('AC1 base config still topHit null separated',cfgMod.createBaseProductionConfig().topHit===null);
ok('AC1 assembly uses enabled params not base',asm.includes('topHitBurstActionParams')&&!asm.includes('baseActionParams(cfg)')&&!asm.includes('TOPHIT-DISABLED'));

// AC2 classification
ok('AC2 LightCrate light',classifyTarget('LightCrate')==='light');
ok('AC2 MediumBlock medium',classifyTarget('MediumBlock')==='medium');
ok('AC2 DynamicCube unclassified',classifyTarget('DynamicCube')==='unclassified');
ok('AC2 walls fixed',['ObstacleWall','EastBlock','WestBlock','SouthWall'].every(n=>classifyTarget(n)==='fixed'));
ok('AC2 unknown/null unclassified',classifyTarget('Whatever')==='unclassified'&&classifyTarget(null)==='unclassified'&&classifyTarget('Ground')==='unclassified');
ok('AC2 fixtures mass2/8 in assembly',/LightCrate'[^)]*2\)/.test(asm)||asm.includes("'LightCrate'")&&asm.includes('mass=2')||asm.includes(',2)'));
ok('AC2 MediumBlock fixture present',asm.includes("'MediumBlock'"));

function make(params=P){const s=new MotionSystem({viewport:{w:1280,h:720},actionParams:params});s.am.setMoveVector(1,0);s.registerCrateTarget('crate:light-crate:1');s.registerCrateTarget('crate:medium-block:1');return s;}
const CRATE={'LightCrate':'crate:light-crate:1','MediumBlock':'crate:medium-block:1'};
const ctx=(cls,targetId,extra={})=>({source:'move',moving:true,validDirection:true,targetClass:cls,targetId,crateId:(cls==='light'||cls==='medium')?CRATE[targetId]:undefined,dirDot:1,speed:3.2,moveVector:{x:1,y:0},...extra});

// AC3 decrement + independent + cap
{const s=make();const gains=[];let t=1000;
 for(let i=0;i<8;i++){const r=s.topHitContact('cL'+i,t,ctx('light','LightCrate'));gains.push(r.gain);s.am.topHitExit('cL'+i);t+=700;}
 ok('AC3 decrement 8..5 floor',JSON.stringify(gains)==='[8,7.5,7,6.5,6,5.5,5,5]');
 ok('AC3 qi after 8 hits 80.5',near(s.am.qi,80.5));
 const r=s.topHitContact('cM',t,ctx('medium','MediumBlock'));ok('AC3 independent target first gain 8',r.ok&&r.gain===8&&near(s.am.qi,88.5));}
{const s=make();s.am.qi=98;const r=s.topHitContact('c',1000,ctx('light','LightCrate'));
 ok('AC3 cap truncation no hidden balance',r.ok&&s.am.qi===100);}

// AC4 thresholds
{const s=make();
 ok('AC4 medium speed2.99 reject',!s.topHitContact('a',1000,ctx('medium','MediumBlock',{speed:2.99})).ok&&s.am.qi===30);
 ok('AC4 medium dot0.49 reject no cooldown consumed',!s.topHitContact('a',1000,ctx('medium','MediumBlock',{dirDot:0.49})).ok);
 const r=s.topHitContact('a',1000,ctx('medium','MediumBlock',{dirDot:0.5,speed:3.0}));
 ok('AC4 medium dot0.5 speed3.0 pass same t after rejects',r.ok&&r.gain===8);}
{const s=make();
 ok('AC4 light dot0 reject',!s.topHitContact('a',1000,ctx('light','LightCrate',{dirDot:0,validDirection:false})).ok);
 ok('AC4 light dot0.01 pass',s.topHitContact('a',1000,ctx('light','LightCrate',{dirDot:0.01})).ok);}
ok('AC4 assembly speed from pre-solve sample',asm.includes('preSolveVel')&&asm.includes('speed:preSpeed'));
ok('AC4 assembly no joystick speed冒充',!asm.includes('speed:this.system.am.params.moveSpeed')&&!asm.includes('speed:am.params.moveSpeed'));

// AC5 fixed/unclassified
{const s=make();const r=s.topHitContact('w',1000,ctx('fixed','ObstacleWall'));
 ok('AC5 fixed gain0 qi unchanged',r.ok&&r.gain===0&&s.am.qi===30);
 s.am.topHitExit('w');
 ok('AC5 fixed consumes 650 gate',!s.topHitContact('l',1300,ctx('light','LightCrate')).ok&&s.am.qi===30);
 ok('AC5 after gate light passes',s.topHitContact('l',1650,ctx('light','LightCrate')).ok);}
{const s=make();const r=s.topHitContact('d',1000,ctx('unclassified','DynamicCube'));
 ok('AC5 unclassified reject qi unchanged',!r.ok&&r.reason==='unclassified-target'&&s.am.qi===30);
 ok('AC5 unclassified no gate consumed',s.topHitContact('l',1000,ctx('light','LightCrate')).ok);}

// AC6 cooldown + same contact
{const s=make();s.topHitContact('c1',1000,ctx('light','LightCrate'));
 ok('AC6 same contact after650 no exit reject',!s.topHitContact('c1',2000,ctx('light','LightCrate')).ok&&s.am.qi===38);
 s.am.topHitExit('c1');
 ok('AC6 exit+gate pass gain7.5',s.topHitContact('c2',2000,ctx('light','LightCrate')).gain===7.5);}

// AC7 targetId
{const s=make();
 const r1=s.topHitContact('contactX',1000,ctx('light',undefined));
 const r2=s.topHitContact('contactX',1000,ctx('light','  '));
 ok('AC7 missing/empty targetId reject',!r1.ok&&!r2.ok&&s.am.qi===30);
 ok('AC7 no fallback ledger',Object.keys(s.am.ledgerSnapshot().gainCounts).length===0);
 ok('AC7 valid after rejects same t',s.topHitContact('contactX',1000,ctx('light','LightCrate')).ok);}

// AC8 burst reject
{const s=make();s.am.setMoveVector(0,0);const pos={...s.physics.position};
 const r=s.am.requestBurst(1,1000);
 ok('AC8 insufficient reject qi/pending unchanged',!r.ok&&r.reason==='insufficient-qi'&&s.am.qi===30&&s.am.pendingImpulse===null);
 s.step(1000/60,1016);
 ok('AC8 no position mutation xz',near(s.physics.position.x,pos.x)&&near(s.physics.position.z,pos.z));}
ok('AC8 visible reject feedback in assembly',asm.includes('BURST-REJECT-FEEDBACK')||asm.includes('气不足'));

// AC9+AC10 burst success, isolation, no refund, no double
{const s=make();let t=1000;
 for(let i=0;i<5;i++){s.topHitContact('c'+i,t,ctx('light','LightCrate'));s.am.topHitExit('c'+i);t+=700;}
 // qi=30+8+7.5+7+6.5+6=65, last topHit t-700
 ok('AC9 accumulated qi65',near(s.am.qi,65));
 const lastHit=t-700;const posX=s.physics.position.x;
 const r=s.am.requestBurst(s.stepCount,lastHit+100); // inside 650 gate
 ok('AC10 burst inside topHit gate ok deduct60',r.ok&&near(s.am.qi,5));
 const r2=s.am.requestBurst(s.stepCount,lastHit+100);
 ok('AC9 duplicate burst no double deduct',!r2.ok&&near(s.am.qi,5));
 const rc=s.topHitContact('cb',lastHit+150,ctx('light','LightCrate'));
 ok('AC9 burst contact no refund/gain',!rc.ok&&near(s.am.qi,5));
 s.step(1000/60,lastHit+116);
 ok('AC9 real displacement burst velocity',s.physics.velocity.x>7.9&&s.physics.position.x>posX+0.05);}

// AC11 brace drain algorithm
{const s=make();s.am.qi=50;s.am.setBrace(true,0);
 s.am.tick(1000,1000);ok('AC11 brace without effective no drain',near(s.am.qi,50));
 s.am.setBraceEffective(true);s.am.tick(2000,1000);
 ok('AC11 effective drain 10/s',near(s.am.qi,40));
 s.am.setBraceEffective(false);s.am.tick(3000,1000);
 ok('AC11 stop effective stops drain',near(s.am.qi,40));
 s.am.setBrace(true,3000);s.am.setBraceEffective(true);s.am.qi=5;s.am.tick(4000,1000);
 ok('AC11 qi floor 0',s.am.qi===0);
 ok('AC11 assembly no invented braceEffective caller',!asm.includes('setBraceEffective(true)'));}

// AC12 reset三分
{const s=make();s.topHitContact('c',1000,ctx('light','LightCrate'));s.am.topHitExit('c');
 s.world.progress=3;s.world.rescue='done';s.world.carrying=true;
 const r=s.reset('local');
 ok('AC12 local ok qi/progress/counts preserved',r.ok&&near(s.am.qi,38)&&s.world.progress===3&&s.world.carrying===true&&s.am.ledgerSnapshot().gainCounts.LightCrate===1);
 const r2=s.reset('full');
 ok('AC12 full qi30 counts cleared progress1',r2.ok&&s.am.qi===30&&Object.keys(s.am.ledgerSnapshot().gainCounts).length===0&&s.world.progress===1);}
{const s=make();s.am.qi=44;const r=s.reset('checkpoint');
 ok('AC12 checkpoint blocked not fake',!r.ok&&r.reason.includes('open')&&near(s.am.qi,44));}
ok('AC12 fixture reset only full path',asm.includes('resetFixtures')&&asm.includes('resetVisual(true)')&&asm.includes('resetVisual(false)'));

// AC13 physics failure rollback
{const s=make();const orig=s.physics.applyCommand.bind(s.physics);
 s.physics.applyCommand=()=>[{type:'physics-read-failed'}];
 const r=s.topHitContact('c',1000,ctx('light','LightCrate'));
 ok('AC13 failure rollback qi/count/gate',!r.ok&&s.am.qi===30&&Object.keys(s.am.ledgerSnapshot().gainCounts).length===0&&s.am.ledgerSnapshot().lastTopHitAt===-1e9);
 ok('AC13 failure safeStop fault latched',s.physicsFault===true&&s.am.mode==='safeStop');}

// AC14 HUD + burstCost from config
ok('AC14 HUD one decimal',asm.includes('qi.toFixed(1)'));
{const p2={...P,burstCost:50};const s=make(p2);s.am.qi=55;
 const ad=new ProductionInputAdapter(()=>{},{toInput:(x,y)=>({x,y})});ad.bind(s);
 ok('AC14 burstRejectReason reads config cost50',ad.burstRejectReason()===null);
 s.am.qi=49;ok('AC14 burstRejectReason insufficient below50',ad.burstRejectReason()==='insufficient-qi');}

// AC15 diagnostic isolation
ok('AC15 formal identity no diagnostic',asm.includes("return 'formal'")&&!asm.includes('E4-ReleaseDiagnostic'));
ok('AC15 formal no RESET button mk',!asm.includes("mk('RESET'"));

console.log(`RESULT pass=${pass} fail=${fail}`);
process.exit(fail?1:0);
