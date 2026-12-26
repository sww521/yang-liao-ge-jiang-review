// YLJ-S3-OPEN14-IMPLEMENTATION-001 E2 acceptance matrix.
// Real calls into ProductionConfig / ActionManager / MotionSystem.
import { register } from 'node:module';
register('data:text/javascript,'+encodeURIComponent(`
export async function resolve(spec,ctx,next){
  if((spec.startsWith('./')||spec.startsWith('../'))&&!spec.endsWith('.ts')){try{return await next(spec+'.ts',ctx);}catch(e){}}
  return next(spec,ctx);}`));
const { createProductionConfig, createOpen14ProductionConfig, requireTopHitConfig } =
  await import('../assets/scripts/production/ProductionConfig.ts');
const { ActionManager } = await import('../assets/scripts/d1/ActionManager.ts');
const { MotionSystem } = await import('../assets/scripts/d1/MotionSystem.ts');
let pass=0,fail=0; const ok=(n,c)=>{c?pass++:fail++;console.log((c?'PASS':'FAIL'),n)};
const throws=(fn)=>{try{fn();return false}catch{return true}};

// --- config & gate ---
const cfg=createOpen14ProductionConfig(); const th=requireTopHitConfig(cfg);
ok('C1 adjudicated values injected',th.qiInitial===30&&th.qiCap===100&&th.burstCost===60
  &&th.cooldownMs===650&&th.gainFloor===5&&th.braceDrainPerSec===10
  &&JSON.stringify(th.gains)==='[8,7.5,7,6.5,6,5.5]'
  &&th.lightDirDotExclusive===0&&th.mediumDirDotMin===0.5&&th.mediumSpeedMin===3.0);
ok('C2 topHit:null blocks startup',throws(()=>requireTopHitConfig(
  createProductionConfig({source:'production',version:'x',topHit:null}))));
ok('C3 missing config rejected',throws(()=>createProductionConfig(undefined)));
ok('C4 test source rejected',throws(()=>createProductionConfig({source:'test',version:'x',topHit:null})));
ok('C5 test-only field rejected',throws(()=>createProductionConfig(
  {source:'production',version:'x',topHit:{...th,gainsTestOnly:[8]}})));
ok('C6 legacy global minDirDot rejected',throws(()=>createProductionConfig(
  {source:'production',version:'x',topHit:{...th,minDirDot:0.5}})));
ok('C7 illegal gains below floor rejected',throws(()=>createProductionConfig(
  {source:'production',version:'x',topHit:{...th,gains:[8,4]}})));
ok('C8 hand-built config rejected',throws(()=>requireTopHitConfig(
  Object.freeze({source:'production',version:'x',topHit:th,crate:null,spring:null}))));
ok('C9 cloned config rejected',throws(()=>requireTopHitConfig(Object.freeze({...cfg}))));
ok('C10 config frozen',Object.isFrozen(cfg)&&Object.isFrozen(th)&&Object.isFrozen(th.gains));

const params={qiMax:th.qiCap,qiInitial:th.qiInitial,topHitEnabled:true,topHitGains:th.gains,gainFloor:th.gainFloor,
  burstCost:th.burstCost,braceDrainPerSec:th.braceDrainPerSec,cooldownMs:th.cooldownMs,
  lightDirDotExclusive:th.lightDirDotExclusive,mediumDirDotMin:th.mediumDirDotMin,
  mediumSpeedMin:th.mediumSpeedMin,burstMs:320,recoverMs:400,moveSpeed:3.2,jumpVel:6.5,burstSpeed:8};
const mk=()=>{const am=new ActionManager(params);am.setMoveVector(1,0);return am};
const ctx=(targetClass,dirDot,speed,targetId)=>({source:'move',moving:true,validDirection:true,
  moveVector:{x:1,y:0},targetClass,dirDot,speed,targetId});

// --- qi economy ---
let am=mk(); ok('Q1 initial qi 30',am.qi===30);
ok('Q2 burst insufficient rejected no negative',am.requestBurst(1,0).reason==='insufficient-qi'&&am.qi===30);
am.qi=100; ok('Q3 burst cost 60',am.requestBurst(2,1000).ok&&am.qi===40);
am=mk(); const gains=[]; let now=0;
for(let i=0;i<8;i++){const r=am.topHit('c'+i,now,ctx('light',1,3.2,'crateA'));gains.push(r.gain);am.topHitExit('c'+i);now+=650;}
ok('Q4 per-target diminishing 8..5,5',JSON.stringify(gains)==='[8,7.5,7,6.5,6,5.5,5,5]');
ok('Q5 topHit does not consume qi (net gain only)',Math.abs(am.qi-(30+50.5))<1e-9);
am=mk(); am.topHit('a',0,ctx('light',1,3.2,'A')); am.topHitExit('a');
const rB=am.topHit('b',650,ctx('light',1,3.2,'B'));
ok('Q6 different targets count separately',rB.gain===8);
am=mk(); am.qi=99; const rCap=am.topHit('a',0,ctx('light',1,3.2,'A'));
ok('Q7 overflow truncated at cap',am.qi===100&&rCap.gain===8);
am=mk(); am.setBrace(true,0); am.setBraceEffective(true); am.tick(1000,1000);
ok('Q8 brace effective drain 10/s',am.qi===20);
am=mk(); am.setMoveVector(0,0); am.setBrace(true,0); am.tick(1000,1000);
ok('Q9 brace without resistance direction no drain',am.qi===30);
am=mk(); am.setBrace(true,0); am.setBraceEffective(true); for(let i=0;i<60;i++)am.tick(i*16.7,16.7);
ok('Q10 frame-split drain no drift',Math.abs(am.qi-(30-10.02))<0.05);

// --- direction & gate ---
am=mk(); ok('D1 light dot=0 rejected',am.topHit('a',0,ctx('light',0,3.2,'A')).ok===false);
am=mk(); ok('D2 light dot>0 passes',am.topHit('a',0,ctx('light',0.01,0,'A')).ok===true);
am=mk(); ok('D3 medium dot=0.5 speed=3.0 passes',am.topHit('a',0,ctx('medium',0.5,3.0,'A')).ok===true);
am=mk(); ok('D4 medium dot<0.5 rejected',am.topHit('a',0,ctx('medium',0.49,5,'A')).ok===false);
am=mk(); ok('D5 medium speed<3.0 rejected',am.topHit('a',0,ctx('medium',1,2.99,'A')).ok===false);
am=mk(); const rF=am.topHit('a',0,ctx('fixed',1,5,'Wall'));
ok('D6 fixed obstacle gain 0',rF.ok===true&&rF.gain===0&&am.qi===30);
am=mk(); ok('D7 unclassified rejected',am.topHit('a',0,ctx('unclassified',1,5,'Cube')).reason==='unclassified-target');
am=mk(); am.topHit('a',0,ctx('light',1,3.2,'A')); am.topHitExit('a');
const qiAfterFirst=am.qi;
const rDup=am.topHit('a2',100,ctx('light',1,3.2,'A'));
ok('D8 650ms gate blocks impulse+gain+crate together',
  rDup.ok===false&&am.qi===qiAfterFirst&&rDup.crateSettled===undefined);
const rAfter=am.topHit('a3',650,ctx('light',1,3.2,'A'));
ok('D9 after cooldown settles again',rAfter.ok===true&&rAfter.gain===7.5&&rAfter.crateSettled===true);
am=mk(); am.qi=100; am.topHit('a',0,ctx('light',1,3.2,'A'));
ok('D10 burst not gated by topHit cooldown, no refund',
  am.requestBurst(9,100).ok===true&&am.qi===40);

// --- Reset ---
const sys=new MotionSystem({viewport:{w:1280,h:720},actionParams:params});
sys.world.rescue='done'; sys.world.progress=3; sys.am.qi=55;
const rLocal=sys.reset('local');
ok('R1 local failure keeps stage/rescue/qi',rLocal.ok===true&&sys.world.rescue==='done'
  &&sys.world.progress===3&&sys.am.qi===55);
const rFull=sys.reset('full');
ok('R2 full restart resets progress+qi30',rFull.ok===true&&sys.world.rescue==='pending'
  &&sys.world.progress===1&&sys.am.qi===30);
sys.saveCheckpoint();
const rCp=sys.reset('checkpoint');
ok('R3 checkpoint blocked while snapshot fields OPEN',
  rCp.ok===false&&rCp.reason==='checkpoint-snapshot-fields-open-unadjudicated');
ok('R4 checkpoint block enters safeStop, no fake success',sys.am.mode==='safeStop');

// --- mutation sensitivity (in-test): tampered thresholds flip verdicts ---
const mut=new ActionManager({...params,mediumDirDotMin:0.9}); mut.setMoveVector(1,0);
ok('M1 mutated medium threshold rejects previously-passing hit',
  mut.topHit('a',0,ctx('medium',0.5,3.0,'A')).ok===false);
const mut2=new ActionManager({...params,cooldownMs:0}); mut2.setMoveVector(1,0);
mut2.topHit('a',0,ctx('light',1,3.2,'A')); mut2.topHitExit('a');
ok('M2 mutated zero cooldown allows immediate repeat (gate is what blocks)',
  mut2.topHit('b',100,ctx('light',1,3.2,'A')).ok===true);

console.log(`OPEN14-E2 TOTAL ${pass}/${pass+fail}`);
process.exit(fail?1:0);
