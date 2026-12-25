// OPEN-14 independent-review rectification E2: production transaction chain.
import { register } from 'node:module';
register('data:text/javascript,'+encodeURIComponent(`
export async function resolve(spec,ctx,next){
  if((spec.startsWith('./')||spec.startsWith('../'))&&!spec.endsWith('.ts')){try{return await next(spec+'.ts',ctx);}catch(e){}}
  return next(spec,ctx);}`));
const { createOpen14ProductionConfig, requireTopHitConfig } =
  await import('../assets/scripts/production/ProductionConfig.ts');
const { MotionSystem } = await import('../assets/scripts/d1/MotionSystem.ts');
const { classifyTarget, FIXED_OBSTACLE_WHITELIST } =
  await import('../assets/scripts/d1/TopHitPolicy.ts');
let pass=0,fail=0; const ok=(n,c)=>{c?pass++:fail++;console.log((c?'PASS':'FAIL'),n)};
const th=requireTopHitConfig(createOpen14ProductionConfig());
const params={qiMax:th.qiCap,qiInitial:th.qiInitial,topHitGains:th.gains,gainFloor:th.gainFloor,
  burstCost:th.burstCost,braceDrainPerSec:th.braceDrainPerSec,cooldownMs:th.cooldownMs,
  lightDirDotExclusive:th.lightDirDotExclusive,mediumDirDotMin:th.mediumDirDotMin,
  mediumSpeedMin:th.mediumSpeedMin,burstMs:320,recoverMs:400,moveSpeed:3.2,jumpVel:6.5,burstSpeed:8};
const mk=()=>{const s=new MotionSystem({viewport:{w:1280,h:720},actionParams:params});
  s.am.setMoveVector(1,0);return s};
const ctx=(targetClass,targetId,extra={})=>({source:'move',moving:true,validDirection:true,
  moveVector:{x:1,y:0},targetClass,dirDot:1,speed:3.2,targetId,...extra});

// classification whitelist
ok('W1 whitelist fixed only',FIXED_OBSTACLE_WHITELIST.every(n=>classifyTarget(n)==='fixed'));
ok('W2 DynamicCube unclassified',classifyTarget('DynamicCube')==='unclassified');
ok('W3 unknown/empty unclassified',classifyTarget('Whatever')==='unclassified'
  &&classifyTarget(undefined)==='unclassified'&&classifyTarget('')==='unclassified');

// transaction: pass executes impulse+gain+crate via Motion
let s=mk(); const writes0=s.physics.writeLog.length;
const r1=s.topHitContact('uuid-a',0,ctx('light','uuid-a',{crateId:'c1'}));
ok('T1 pass: impulse executed by Motion',r1.ok&&r1.impulseExecuted===true
  &&s.physics.writeLog.length===writes0+1
  &&s.physics.writeLog[s.physics.writeLog.length-1].source==='Motion');
ok('T2 pass: gain+crate consistent',r1.gain===8&&s.am.qi===38&&Math.abs((r1.velocity?.x??999)-3.2)<1e-9&&Math.abs(r1.velocity?.z??999)<1e-9
  &&r1.crateSettled===true&&s.world.crates.c1==='settled');
// rejection within 650ms: all side effects zero
s.am.topHitExit('uuid-a'); const w1=s.physics.writeLog.length; const qi1=s.am.qi;
s.world.crates.c1='initial';
const r2=s.topHitContact('uuid-a',100,ctx('light','uuid-a',{crateId:'c1'}));
ok('T3 650ms reject: zero impulse/gain/crate',r2.ok===false&&r2.impulseExecuted===false
  &&r2.crateSettled===false&&s.physics.writeLog.length===w1&&s.am.qi===qi1
  &&s.world.crates.c1==='initial');
// after cooldown recovers, diminishing by stable identity
const r3=s.topHitContact('uuid-a',650,ctx('light','uuid-a',{crateId:'c1'}));
ok('T4 after 650ms settles, gain diminished by identity',r3.ok&&r3.gain===7.5);
// different identity independent
s.am.topHitExit('uuid-a');
const r4=s.topHitContact('uuid-b',1300,ctx('light','uuid-b'));
ok('T5 different target independent count',r4.ok&&r4.gain===8);
// unclassified rejection zero side effects
s=mk(); const w2=s.physics.writeLog.length;
const r5=s.topHitContact('uuid-cube',0,ctx('unclassified','uuid-cube',{crateId:'c1'}));
ok('T6 unclassified rejected zero side effects',r5.ok===false
  &&r5.reason==='unclassified-target'&&s.physics.writeLog.length===w2
  &&s.am.qi===30&&s.world.crates.c1==='initial');

// fault injection in real MotionSystem transaction chain
const faultCase=(name,mutate,opt={})=>{
  const fs=mk();
  fs.physics.position={x:1,y:0,z:2};fs.physics.velocity={x:0.5,y:0,z:-0.5};
  fs.physics.angularVelocity={x:0.1,y:0.2,z:0.3};
  const pre=JSON.stringify({position:fs.physics.position,velocity:fs.physics.velocity,angularVelocity:fs.physics.angularVelocity});
  mutate(fs.physics);
  let fr; try{fr=fs.topHitContact('uuid-f',0,ctx('light','uuid-f',{crateId:'c1'}));}catch(e){fr={ok:false,impulseExecuted:undefined,crateSettled:undefined};}
  let after; try{after=fs.topHitContact('uuid-f2',5000,ctx('light','uuid-f2',{crateId:'c1'}));}catch(e){after={ok:true,impulseExecuted:true};}
  ok(name,fr.ok===false&&fr.impulseExecuted===false&&fr.crateSettled===false
    &&fs.am.qi===30&&fs.world.crates.c1==='initial'&&fs.am.mode==='safeStop'
    &&after.ok===false&&after.impulseExecuted===false&&fs.am.qi===30
    &&(opt.rollbackFails||JSON.stringify({position:fs.physics.position,velocity:fs.physics.velocity,angularVelocity:fs.physics.angularVelocity})===pre)&&fs.physicsFault===true
    &&(opt.rollbackFails?fr.rollbackOk===false:fr.rollbackOk===true)&&fs.am.q12===0&&fs.am.txSnapshot().gainCounts.size===0
    &&fs.am.txSnapshot().activeContacts.size===0&&!fs.am.txSnapshot().lastTopHit);
};
faultCase('F1 snapshot returns null: no write no settle',ph=>{ph.snapshotState=()=>null;},{noWrite:true});
faultCase('F2 snapshot throws: no write no settle',ph=>{ph.snapshotState=()=>{throw new Error('snap');};},{noWrite:true});
faultCase('F3 partial side-effect then throw: rollback',ph=>{ph.applyCommand=()=>{ph.position.x+=9;ph.velocity.x=99;ph.angularVelocity.y=99;throw new Error('boom');};});
faultCase('F4 partial side-effect then failure event: rollback',ph=>{ph.applyCommand=()=>{ph.position.z-=9;ph.velocity.z=99;ph.angularVelocity.z=99;return [{type:'physicsFailure'}];};});
faultCase('F5 post-write velocity read failure: rollback',ph=>{ph.readVelocity=()=>null;});
faultCase('F6 velocity mismatch: rollback',ph=>{ph.applyCommand=()=>{ph.velocity={x:-7,y:0,z:7};ph.position.x+=3;return [];};});
faultCase('F7 restore itself throws: rollbackOk=false latched',ph=>{const o=ph.applyCommand.bind(ph);ph.applyCommand=(...a)=>{o(...a);return [{type:'physicsFailure'}];};ph.restoreState=()=>{throw new Error('restore');};},{rollbackFails:true});
faultCase('F8 restore surface-ok but state mismatch: rollbackOk=false',ph=>{const o=ph.applyCommand.bind(ph);ph.applyCommand=(...a)=>{o(...a);return [{type:'physicsFailure'}];};ph.restoreState=()=>true;},{rollbackFails:true});
// F9 bullet sync double: Node pos and Bullet pos independent; no sync != recovered
{
  const fs=mk();
  const bullet={pos:{x:1,y:0,z:2},vel:{x:0.5,y:0,z:-0.5},ang:{x:0.1,y:0.2,z:0.3}};
  const node={pos:{...bullet.pos}};
  fs.physics.position={...bullet.pos};fs.physics.velocity={...bullet.vel};fs.physics.angularVelocity={...bullet.ang};
  fs.physics.applyCommand=()=>{bullet.pos.x+=9;bullet.vel.x=99;return [{type:'physicsFailure'}];};
  fs.physics.restoreState=(s,src)=>{ if(src!=='Motion')return false;
    node.pos={...s.position}; // Node restored only; sync intentionally fails
    return false; }; // sync failure reported, not faked
  const fr=fs.topHitContact('uuid-f9',0,ctx('light','uuid-f9',{crateId:'c1'}));
  ok('F9 bullet sync failure: not faked as recovered',fr.ok===false&&fr.rollbackOk===false
    &&fs.physicsFault===true&&fs.am.mode==='safeStop'&&fs.am.qi===30
    &&node.pos.x===1&&bullet.pos.x===10);
}

// S1 static: Bullet restore must sync scene->physics, fail-closed (E2, not E3)
{
  const fs2=await import('node:fs');
  const src=fs2.readFileSync(new URL('../assets/scripts/d1/BulletPhysicsPort.ts',import.meta.url),'utf8');
  const seg=src.slice(src.indexOf('restoreState'),src.indexOf('readVelocity'));
  ok('S1 bullet sync present and fail-closed',seg.includes('ps.syncSceneToPhysics();')
    &&src.includes('bullet-sync-unavailable'));
}
// brace effective condition
s=mk(); s.am.setBrace(true,0); s.am.tick(1000,1000);
ok('B1 brace+joystick without effective state: no drain',s.am.qi===30);
s.am.setBraceEffective(true); s.am.tick(2000,1000);
ok('B2 effective resistance drains 10/s',s.am.qi===20);
s.am.setBrace(false,2000); s.am.tick(3000,1000);
ok('B3 release stops drain',s.am.qi===20);

// Reset state model: rescue vs carrying separate
s=mk(); s.world.rescue='done'; s.world.carrying=true; s.world.progress=3; s.am.qi=55;
const rl=s.reset('local');
ok('R1 local keeps stage/carrying/rescue/qi',rl.ok&&s.world.progress===3
  &&s.world.carrying===true&&s.world.rescue==='done'&&s.am.qi===55);
const rf=s.reset('full');
ok('R2 full resets rescue/carrying/qi30',rf.ok&&s.world.rescue==='pending'
  &&s.world.carrying===false&&s.world.progress===1&&s.am.qi===30);
s.saveCheckpoint(); const rc=s.reset('checkpoint');
ok('R3 checkpoint still blocked OPEN',rc.ok===false
  &&rc.reason==='checkpoint-snapshot-fields-open-unadjudicated'&&s.am.mode==='safeStop');

// mutation sensitivity in-test
const mut=new MotionSystem({viewport:{w:1280,h:720},
  actionParams:{...params,cooldownMs:0}}); mut.am.setMoveVector(1,0);
mut.topHitContact('u',0,ctx('light','u')); mut.am.topHitExit('u');
ok('M1 zero-cooldown mutation allows repeat (gate detects)',
  mut.topHitContact('u',100,ctx('light','u')).ok===true);

console.log(`OPEN14-RECT-E2 TOTAL ${pass}/${pass+fail}`);
process.exit(fail?1:0);
