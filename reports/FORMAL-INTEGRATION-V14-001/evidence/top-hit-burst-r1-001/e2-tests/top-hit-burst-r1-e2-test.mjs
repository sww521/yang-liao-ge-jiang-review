// YLJ-V14-TOPHIT-BURST-001-R1 E2: crate settlement, target identity, reset physics gate, README.
import { register } from 'node:module';
import fs from 'node:fs';
register('data:text/javascript,'+encodeURIComponent(`
export async function resolve(spec,ctx,next){
  if(spec==='cc')return{url:'data:text/javascript,export class Vec3{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}}export class Node{}export class RigidBody{}export const PhysicsSystem={instance:{syncSceneToPhysics(){}}};',shortCircuit:true};
  if((spec.startsWith('./')||spec.startsWith('../'))&&!spec.endsWith('.ts')){try{return await next(spec+'.ts',ctx);}catch(e){}}
  return next(spec,ctx);}`));
const CAND='../../../formal-top-hit-burst-001';
const { MotionSystem } = await import(CAND+'/assets/scripts/d1/MotionSystem.ts');
const { ProductionInputAdapter, ResetGate } = await import(CAND+'/assets/scripts/d1/ProductionInputAdapter.ts');
const cfgMod = await import(CAND+'/assets/scripts/production/ProductionConfig.ts');
const policy = await import(CAND+'/assets/scripts/d1/TopHitPolicy.ts');
const portMod = await import(CAND+'/assets/scripts/d1/BulletPhysicsPort.ts');
let pass=0,fail=0; const ok=(n,c)=>{c?pass++:fail++;console.log((c?'PASS':'FAIL'),n)};
const P=cfgMod.topHitBurstActionParams();
const asm=fs.readFileSync(new URL(CAND+'/assets/scripts/d1/ProductionAssembly.ts',import.meta.url),'utf8');
const readme=fs.readFileSync(new URL(CAND+'/README.md',import.meta.url),'utf8');
function make(){const s=new MotionSystem({viewport:{w:1280,h:720},actionParams:P});s.am.setMoveVector(1,0);
  if(typeof s.registerCrateTarget==='function'){s.registerCrateTarget('crate:light-crate:1');s.registerCrateTarget('crate:medium-block:1');s.registerCrateTarget('crate:light-crate:2');}
  return s;}
const ctx=(cls,targetId,crateId,extra={})=>({source:'move',moving:true,validDirection:true,targetClass:cls,targetId,crateId,dirDot:1,speed:3.2,moveVector:{x:1,y:0},...extra});

// P1 crate settlement
{const s=make();const r=s.topHitContact('c1',1000,ctx('light','fixture:light-crate:1','crate:light-crate:1'));
 ok('P1 light crate settled',r.ok&&r.crateSettled===true&&s.world.crates['crate:light-crate:1']==='settled');}
{const s=make();const r=s.topHitContact('c1',1000,ctx('medium','fixture:medium-block:1','crate:medium-block:1'));
 ok('P1 medium crate settled',r.ok&&r.crateSettled===true&&s.world.crates['crate:medium-block:1']==='settled');}
{const s=make();const r=s.topHitContact('c1',1000,ctx('light','fixture:light-crate:1',undefined));
 ok('P1 light missing crateId reject zero ledger',!r.ok&&s.am.qi===30&&Object.keys(s.am.ledgerSnapshot().gainCounts).length===0);}
{const s=make();const r=s.topHitContact('c1',1000,ctx('fixed','fixed:obstacle-wall:1','crate:light-crate:1'));
 ok('P1 fixed with crateId reject no settlement',!r.ok&&s.world.crates['crate:light-crate:1']==='initial'&&s.am.qi===30);}
{const s=make();const r=s.topHitContact('c1',1000,ctx('unclassified','fixture:dynamic-cube:1',undefined));
 ok('P1 unclassified no gain no settlement',!r.ok&&s.am.qi===30&&s.world.crates['crate:light-crate:1']==='initial');}
{const s=make();s.physics.applyCommand=()=>[{type:'physics-read-failed'}];
 const r=s.topHitContact('c1',1000,ctx('light','fixture:light-crate:1','crate:light-crate:1'));
 ok('P1 physics failure rollback crate/qi/count/cooldown',!r.ok&&s.world.crates['crate:light-crate:1']==='initial'&&s.am.qi===30&&Object.keys(s.am.ledgerSnapshot().gainCounts).length===0&&s.am.ledgerSnapshot().lastTopHitAt===-1e9);}
{const s=make();s.topHitContact('c1',1000,ctx('light','fixture:light-crate:1','crate:light-crate:1'));s.am.topHitExit('c1');
 const r=s.topHitContact('c2',1300,ctx('light','fixture:light-crate:1','crate:light-crate:1'));
 ok('P1 650ms no repeat settlement/gain',!r.ok&&s.am.qi===38);}
{const s=make();s.topHitContact('c1',1000,ctx('light','fixture:light-crate:1','crate:light-crate:1'));
 const r=s.reset('full');
 ok('P1 full reset crates back initial keys preserved',r.ok&&s.world.crates['crate:light-crate:1']==='initial'&&'crate:medium-block:1' in s.world.crates);}
ok('P1 assembly passes crateId from registry entry',asm.includes('crateId:entry?.crateId'));
ok('P1 assembly registers crate targets',asm.includes('registerCrateTarget'));

// P2 target identity registry
ok('P2 TargetRegistry exists',typeof policy.TargetRegistry==='function');
if(typeof policy.TargetRegistry==='function'){
 const reg=new policy.TargetRegistry();
 reg.register('uuid-a',{targetId:'fixture:light-crate:1',targetClass:'light',crateId:'crate:light-crate:1'});
 reg.register('uuid-b',{targetId:'fixture:light-crate:2',targetClass:'light',crateId:'crate:light-crate:2'});
 ok('P2 same-name roots distinct targetId',reg.resolve(['uuid-a']).targetId!==reg.resolve(['uuid-b']).targetId);
 ok('P2 multi-collider child resolves root entry',reg.resolve(['child-collider-uuid','uuid-a']).targetId==='fixture:light-crate:1');
 ok('P2 unknown chain resolves null',reg.resolve(['nope'])===null);
 let threw=false;try{reg.register('uuid-c',{targetId:'fixture:light-crate:1',targetClass:'light'});}catch(e){threw=true;}
 ok('P2 duplicate targetId registration throws',threw);
 const s=make();
 const r1=s.topHitContact('x1',1000,ctx('light',reg.resolve(['uuid-a']).targetId,reg.resolve(['uuid-a']).crateId));s.am.topHitExit('x1');
 const r2=s.topHitContact('x2',2000,ctx('light',reg.resolve(['uuid-b']).targetId,reg.resolve(['uuid-b']).crateId));
 ok('P2 same-name targets independent first gains',r1.gain===8&&r2.gain===8);
}
ok('P2 assembly no targetId from node name',!asm.includes("const targetId=(typeof other==='string'"));
ok('P2 assembly resolves registry by node chain',asm.includes('targetRegistry.resolve'));

// P3 reset physics gate
ok('P3 readBulletTransform helper exists',typeof portMod.readBulletTransform==='function');
if(typeof portMod.readBulletTransform==='function'){
 const heap=new Float32Array(64);heap.set([2,0.51,-1],8);heap.set([0,0,0,1],16);
 const bt={CollisionObject_getWorldTransform:()=>100,Transform_getOrigin:()=>32,Transform_getRotation:()=>64,HEAPF32:heap};
 const rb={body:{impl:7}};
 const st=portMod.readBulletTransform(rb,bt);
 ok('P3 bullet transform pos+rot read',!!st&&st.position.x===2&&st.rotation.w===1);
 ok('P3 bullet transform unavailable null',portMod.readBulletTransform(rb,null)===null);
 const bt2={CollisionObject_getWorldTransform:()=>100,Transform_getOrigin:()=>32,HEAPF32:heap};
 const st2=portMod.readBulletTransform(rb,bt2);
 ok('R2 no Transform_getRotation: bullet pos kept rotation null',!!st2&&st2.position.x===2&&st2.rotation===null);
}
{const s=make();const ad=new ProductionInputAdapter(()=>{},{toInput:(x,y)=>({x,y})});ad.bind(s);ad.ready=true;
 const okReset=new ResetGate(ad).run(s,()=>{},()=>false);
 ok('P3 fixture reset failure ready stays closed',okReset===false&&ad.ready===false&&s.am.mode==='safeStop');}
{const s=make();const ad=new ProductionInputAdapter(()=>{},{toInput:(x,y)=>({x,y})});ad.bind(s);ad.ready=true;
 const okReset=new ResetGate(ad).run(s,()=>{},()=>true);
 ok('P3 fixture reset success ready opens',okReset===true&&ad.ready===true);}
ok('P3 assembly saves home rotation',asm.includes('homeRot'));
ok('P3 assembly resetFixtures returns boolean verified',asm.includes('private resetFixtures():boolean'));
ok('P3 assembly fixture reset before ready via gate callback',asm.includes('onResetBeforeReady'));
ok('P3 local reset does not reset fixtures',asm.includes('resetVisual(false)')&&!asm.includes('if(full)this.resetFixtures()'));

// P4 README
ok('P4 README candidate name',readme.includes('formal-top-hit-burst-001')&&!readme.includes('# 《羊了个犟》正式工程隔离候选 formal-candidate-001'));
ok('P4 README topHit enabled',readme.includes('topHit')&&readme.includes('已启用')&&!readme.includes('普通顶撞收益/冲量/木箱结算未接入'));
ok('P4 README accumulate before burst',readme.includes('先通过顶撞积气'));
ok('P4 README fixtures identified',readme.includes('LightCrate')&&readme.includes('MediumBlock')&&readme.includes('DynamicCube'));
ok('P4 README brace/checkpoint open',readme.includes('UNVERIFIED/OPEN')&&readme.includes('检查点'));
ok('P4 README evidence path current',readme.includes('evidence/top-hit-burst-001')||readme.includes('evidence/top-hit-burst-r1-001'));

console.log(`RESULT pass=${pass} fail=${fail}`);
process.exit(fail?1:0);
