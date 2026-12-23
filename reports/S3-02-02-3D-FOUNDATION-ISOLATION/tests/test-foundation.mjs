// E2 S3-02-02: pure logic + static guards. NOT Bullet/E3 evidence.
import { FOUNDATION_CONFIG, mapInputToWorld, smoothFactor, WriteOwnership,
  requestD1Action, maxDrift, facingYawDeg } from '../project/assets/scripts/FoundationCore.ts';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const rt = readFileSync(join(root,'project/assets/scripts/FoundationIsolation.ts'),'utf8');
const pkg = JSON.parse(readFileSync(join(root,'project/package.json'),'utf8'));
let pass=0, fail=0;
const t=(n,c,x='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n} ${x}`);};
const near=(a,b,e=1e-6)=>Math.abs(a-b)<=e;
// camera looking -Z (forward=(0,-1) in XZ), right=(1,0)
const F={x:0,z:-1}, R={x:1,z:0};
t('E2-01 identity', pkg.creator.version==='3.8.6' && pkg.name==='yang-liao-ge-jiang-s3-02-02-isolation'
  && existsSync(join(root,'project/assets/scenes/FoundationIsolation.scene')));
t('E2-02 input up=away', (()=>{const d=mapInputToWorld({x:0,y:1},F,R);return near(d.x,0)&&near(d.z,-1);})());
t('E2-03 input right/down/left', (()=>{const a=mapInputToWorld({x:1,y:0},F,R),b=mapInputToWorld({x:0,y:-1},F,R),c=mapInputToWorld({x:-1,y:0},F,R);
  return near(a.x,1)&&near(b.z,1)&&near(c.x,-1);})());
t('E2-04 diagonal normalized+deadzone+NaN', (()=>{const d=mapInputToWorld({x:1,y:1},F,R);
  const z=mapInputToWorld({x:0.01,y:0},F,R), n=mapInputToWorld({x:NaN,y:1},F,R);
  return near(Math.hypot(d.x,d.z),1)&&z.x===0&&z.z===0&&n.x===0&&n.z===0;})());
t('E2-05 rotated camera mapping', (()=>{ // camera yaw 90: forward=(1,0) right=(0,1); up must go +X
  const d=mapInputToWorld({x:0,y:1},{x:1,z:0},{x:0,z:1}); return near(d.x,1)&&near(d.z,0);})());
t('E2-06 smooth frame-rate independent', near(1-Math.pow(1-smoothFactor(8,1/30),30),
  1-Math.pow(1-smoothFactor(8,1/120),120),1e-9) && smoothFactor(8,0)===0);
t('E2-07 write ownership single writer', (()=>{const w=new WriteOwnership();
  const a=w.claim('PhysicsRoot','Bullet'), b=w.claim('PhysicsRoot','Animation'),
  c=w.claim('VisualRoot','VisualMount'), d=w.claim('PhysicsRoot','Bullet');
  return a.ok&&!b.ok&&c.ok&&d.ok&&w.conflicts.length===1;})());
t('E2-08 D1 interfaces only, not implemented', ['jump','burst','brace','topHit']
  .every(k=>{const r=requestD1Action(k);return !r.accepted&&r.reason==='INTERFACE-ONLY-NOT-IMPLEMENTED';})
  && !requestD1Action('charge').accepted && !requestD1Action('sprint').accepted);
t('E2-09 drift measure', near(maxDrift([{x:0,y:1,z:0},{x:0.03,y:1,z:0.04}]),0.05)
  && maxDrift([])===0 && maxDrift([{x:0,y:0,z:0}])===0);
t('E2-10 facing yaw', near(facingYawDeg({x:0,z:-1}),180,1e-6)||near(facingYawDeg({x:0,z:-1}),0,1e-6));
t('E2-11 runtime structure guards', ['PhysicsRoot','VisualRoot','CameraRig','CapsuleCollider','RigidBody',
  'ERigidBodyType.DYNAMIC','ERigidBodyType.STATIC','onCollisionEnter','STANDBY','SkeletalAnimation',
  'fluffy-sheep-runtime','TEST-ONLY'].every(s=>rt.includes(s)));
t('E2-12b no fixture imports', !/from '\.\/(Water|Spring|Crate|TopHit)/.test(rt)
  && !rt.includes('applyImpulse') );
t('E2-13 GLB identity', (()=>{const p=join(root,'project/assets/resources/sheep/fluffy-sheep-v2.glb');
  const h=createHash('sha256').update(readFileSync(p)).digest('hex');
  return h==='96e75c594c38ae778f6a0aae687806dcdea12fda029620681d0ae64e868a316d';})());
t('E2-14 config TEST-ONLY bounded', FOUNDATION_CONFIG.testOnly===true
  && FOUNDATION_CONFIG.moveSpeed>0 && FOUNDATION_CONFIG.moveSpeed<=6
  && FOUNDATION_CONFIG.capsuleRadius>0);
console.log(`RESULT pass=${pass} fail=${fail}`);
process.exit(fail?1:0);
