// E2 S3-02-02: pure logic + static guards. NOT Bullet/E3 evidence.
import { FOUNDATION_CONFIG, mapInputToWorld, smoothFactor, WriteOwnership,
  requestD1Action, maxDrift, facingYawDeg, ContactTracker, checkResetState, RESET_TOLERANCES, autoStartDecision, evaluateDrift } from '../project/assets/scripts/FoundationCore.ts';
import { cubeRouteDecision, FORWARD_CUBE_INPUT } from '../project/assets/scripts/FoundationRoute.ts';
import { AppliedInputTracker, stepRangeLabel } from '../project/assets/scripts/FoundationInput.ts';
import { evaluateGroupMask, EXPECTED_SHEEP_GROUP_MASK, EXPECTED_CUBE_GROUP_MASK } from '../project/assets/scripts/FoundationGroup.ts';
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
// Model native faces +Z, Skeleton mount yaw=modelYawDeg=180 inside VisualRoot.
// VisualRoot yaw unique: forward-Z->0, back+Z->180, right+X->270, left-X->90, diag(1,-1)->315.
t('E2-10 facing yaw unique 4dir+diag+zero', near(facingYawDeg({x:0,z:-1}),0,1e-6)
  && near(facingYawDeg({x:0,z:1}),180,1e-6) && near(facingYawDeg({x:1,z:0}),270,1e-6)
  && near(facingYawDeg({x:-1,z:0}),90,1e-6) && near(facingYawDeg({x:1,z:-1}),315,1e-6)
  && Number.isFinite(facingYawDeg({x:0,z:0})) && Number.isFinite(facingYawDeg({x:NaN,z:1}))
  && FOUNDATION_CONFIG.modelYawDeg===180);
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
t('E2-15 contact tracker enter/exit/refcount/canonical', (()=>{const c=new ContactTracker();
  c.enter('PhysicsRoot','Ground'); const a=c.has('PhysicsRoot','Ground');
  c.enter('Ground','PhysicsRoot'); c.exit('PhysicsRoot','Ground');
  const still=c.has('Ground','PhysicsRoot'); c.exit('Ground','PhysicsRoot');
  const gone=!c.has('PhysicsRoot','Ground');
  c.enter('PhysicsRoot','ObstacleWall'); c.enter('PhysicsRoot','DynamicCube');
  const sep=c.has('PhysicsRoot','ObstacleWall')&&c.has('PhysicsRoot','DynamicCube')&&!c.has('PhysicsRoot','Ground');
  c.exit('PhysicsRoot','Ground'); // exit without enter: no negative, no crash
  return a&&still&&gone&&sep&&c.snapshot().length===2;})());
t('E2-16 reset state verification thresholds', (()=>{const base={sheepPos:{x:0,y:0.66,z:3},cubePos:{x:2.6,y:0.51,z:0.4},
  sheepHome:{x:0,y:0.66,z:3},cubeHome:{x:2.6,y:0.51,z:0.4},
  sheepLin:{x:0,y:0,z:0},sheepAng:{x:0,y:0,z:0},cubeLin:{x:0,y:0,z:0},cubeAng:{x:0,y:0,z:0},
  cubeRotDeg:0,syncOk:true,waitedSteps:2};
  const ok=checkResetState(base).ok;
  const badPos=!checkResetState({...base,sheepPos:{x:0.2,y:0.66,z:3}}).ok;
  const badVel=!checkResetState({...base,cubeAng:{x:0,y:1,z:0}}).ok;
  const badSync=!checkResetState({...base,syncOk:false}).ok;
  const badWait=!checkResetState({...base,waitedSteps:0}).ok;
  const badRot=!checkResetState({...base,cubeRotDeg:5}).ok;
  const nanBad=!checkResetState({...base,sheepLin:{x:NaN,y:0,z:0}}).ok;
  return ok&&badPos&&badVel&&badSync&&badWait&&badRot&&nanBad
    && RESET_TOLERANCES.posM===0.05&&RESET_TOLERANCES.velMs===0.05&&RESET_TOLERANCES.rotDeg===1;})());
t('E2-17 runtime R1 guards', (rt.match(/setAngularVelocity/g)||[]).length>=2
  && rt.includes('RESET-SUCCESS')&&rt.includes('RESET-FAILED')&&rt.includes('RESET-BLOCKED')
  && rt.includes('ContactTracker')&&!rt.includes('contacts.clear()')
  && (rt.match(/onCollisionExit/g)||[]).length>=2
  && rt.includes('syncSceneToPhysics')&&rt.includes('physicsStepCount')
  && rt.includes('CONTACT-STATE')&&rt.includes('RESET-BUSY')&&!rt.includes('syncSceneToPhysics?.()'));
t('E2-18 H4 auto-start reset gate', (()=>{const ok=autoStartDecision(true), bad=autoStartDecision(false,'SYNC-API-MISSING'), bad2=autoStartDecision(false);
  return ok.proceed&&ok.phase==='idle-drift'&&ok.resetStartVerified===true
    && !bad.proceed&&bad.phase==='BLOCKED'&&bad.resetStartVerified===false
    && bad.input.x===0&&bad.input.y===0&&bad.passAllowed===false&&bad.reason==='SYNC-API-MISSING'
    && bad2.reason.length>0&&!bad2.proceed;})());
t('E2-19 O1 drift insufficient samples invalid', (()=>{const a=evaluateDrift([]),b=evaluateDrift([{x:0,y:0,z:0}]),
  c=evaluateDrift([{x:0,y:1,z:0},{x:0.03,y:1,z:0.04}]);
  return !a.valid&&a.samples===0&&!b.valid&&b.samples===1&&c.valid&&near(c.drift,0.05)&&c.samples===2;})());
t('E2-20 H4 runtime guards', rt.includes('AUTO-BLOCKED')&&rt.includes('autoStartDecision')
  && rt.includes('evaluateDrift')&&rt.includes('FAIL-STOP')
  && /done: \(ok: boolean, reason\?: string\)/.test(rt));
t('E2-21 E3-red velocity API + anim root lookup + static mass', !/\.linearVelocity\b/.test(rt)
  && !/\.angularVelocity\b/.test(rt)
  && rt.includes('getLinearVelocity(')&&rt.includes('getAngularVelocity(')
  && rt.includes('inst.getComponent(SkeletalAnimation)')
  && rt.includes("getState('idle')")&&rt.includes("anim.play('idle')")
  && !rt.includes('rb.mass = type === ERigidBodyType.DYNAMIC ? 1 : 0'));

// R3 H1/H2: route geometry parsed from runtime constants (single source).
const num=(re)=>{const m=rt.match(re);return m?parseFloat(m[1]):NaN;};
const wpX=num(/CUBE_ROUTE_SOUTH_X\s*=\s*([-\d.]+)/), wpZ=num(/CUBE_ROUTE_SOUTH_Z\s*=\s*([-\d.]+)/);
const cubeX=num(/cubeHome = new Vec3\(([-\d.]+),/), cubeZ=num(/cubeHome = new Vec3\([-\d.]+,\s*[-\d.]+,\s*([-\d.]+)\)/);
t('E2-22 R3 route crosses expanded cube AABB from south', (()=> {
  const half=0.5+FOUNDATION_CONFIG.capsuleRadius; // cube half + capsule radius = 0.85
  // approach segment: (wpX,wpZ) -> (wpX, cubeZ-half-1) due north (-Z)
  const segX=wpX, z0=wpZ, z1=cubeZ-half-1;
  const crossesX=Math.abs(segX-cubeX)<half-0.3; // explicit margin, not center-point compare
  const startsSouth=z0>cubeZ+half+0.5;
  const crossesZ=z1<cubeZ-half && z0>cubeZ+half;
  // R3.1 H2: runtime dynamic direction logic itself (same module runtime imports)
  const wp={x:wpX,z:wpZ};
  const fromWall=cubeRouteDecision({x:0,z:-1.55},wp); // dx>0,dz>0 => input x>0,y<0 (south-east on screen)
  const fromEast=cubeRouteDecision({x:3.6,z:1.3},wp); // dx<0,dz>0 => x<0,y<0, no east bypass
  const fromSouth=cubeRouteDecision({x:2.6,z:3.3},wp); // due south of waypoint => y>0 north, x=0
  const arrived=cubeRouteDecision({x:wpX,z:wpZ},wp); // at waypoint => turn north to cube
  const nearArrived=cubeRouteDecision({x:wpX+0.1,z:wpZ},wp);
  const nanPos=cubeRouteDecision({x:NaN,z:0},wp);
  const infWp=cubeRouteDecision({x:0,z:0},{x:Infinity,z:2.3});
  const dyn=fromWall.valid&&!fromWall.arrived&&fromWall.input.x>0&&fromWall.input.y<0
    &&near(Math.hypot(fromWall.input.x,fromWall.input.y),1)
    &&fromEast.input.x<0&&fromEast.input.y<0
    &&near(fromSouth.input.x,0)&&near(fromSouth.input.y,1)
    &&arrived.arrived&&arrived.input.x===0&&arrived.input.y===1
    &&nearArrived.arrived&&nearArrived.input.y===1
    &&FORWARD_CUBE_INPUT.x===0&&FORWARD_CUBE_INPUT.y===1
    &&!nanPos.valid&&nanPos.input.x===0&&nanPos.input.y===0
    &&!infWp.valid&&infWp.input.x===0&&infWp.input.y===0;
  return [wpX,wpZ,cubeX,cubeZ].every(Number.isFinite)&&crossesX&&startsSouth&&crossesZ&&dyn
    && rt.includes("'to-cube-south'")&&rt.includes("'forward-cube'")
    && rt.includes('AUTO-PHASE-END')&&rt.includes('durationMs=')
    && rt.includes('cubeRouteDecision(')&&rt.includes('ROUTE-INPUT')
    && rt.includes('waypointDist=')&&rt.includes('step=${this.physicsStepCount}')
    && rt.includes('lastInput=');
})());
t('E2-23 R3 cube contact history seen survives exit', (()=> {
  // simulate history semantics: enter->true, exit keeps true, never-enter false
  let seen=false; const enter=()=>{seen=true;}; const exit=()=>{};
  const never=seen; enter(); exit(); const afterExit=seen;
  const exitBody=(rt.match(/private onContactExit[\s\S]*?\n  \}/)||[''])[0];
  return never===false&&afterExit===true
    && rt.includes('cubeContactSeen = false')&&rt.includes('cubeContactSeen = true')
    && !exitBody.includes('cubeContactSeen')
    && rt.includes("checks['cubeContact'] = this.cubeContactSeen")
    && rt.includes('cubeContactCurrent=')&&rt.includes('cubeSeparatedAfterContact=');
})());
t('E2-24 R3.2 applied/next input log consistency', (()=> {
  const tr=new AppliedInputTracker();
  tr.beginPhase('to-cube-south',{x:0,y:0});
  const r1=tr.apply('to-cube-south','auto:to-cube-south',{x:0,y:0},100,16);
  tr.setNext({x:0.6,y:-0.8}); // computed AFTER apply: must not rewrite r1
  const r2=tr.apply('to-cube-south','auto:to-cube-south',{x:0.6,y:-0.8},101,33);
  tr.setNext({x:0,y:1});
  const r3=tr.apply('to-cube-south','auto:to-cube-south',{x:0.6,y:-0.8},102,50); // next already (0,1), applied still steering
  const seq=r3.appliedInput.x===0.6&&r3.appliedInput.y===-0.8&&r1.appliedInput.x===0&&r1.appliedInput.y===0&&r1.nextInputAtApply.x===0
    &&r2.appliedInput.x===0.6&&r2.appliedInput.y===-0.8
    &&tr.nextInput.x===0&&tr.nextInput.y===1
    &&tr.phaseEndLastInput()==='(0.60,-0.80)' // last applied, not next (0,1)
    &&r2.updateCycle===r1.updateCycle+1&&r2.physicsStepStart===101;
  const tr2=new AppliedInputTracker(); tr2.beginPhase('forward-cube',{x:0,y:1});
  const noneOk=tr2.phaseEndLastInput()==='NONE'; // never applied != invented direction
  const tr3=new AppliedInputTracker(); tr3.beginPhase('stop',{x:0,y:0});
  tr3.apply('stop','reset-pending-zero',{x:0,y:0},5,0);
  const zeroGuard=tr3.phaseEndLastInput()==='NONE'
    && stepRangeLabel(100,0,true)==='NONE-no-step-this-cycle'
    && stepRangeLabel(100,1,true)==='101..101'
    && stepRangeLabel(100,3,true)==='101..103'
    && stepRangeLabel(100,3,false)==='NONE-auto-simulation';
  const iCap=rt.indexOf('appliedInput = { ...this.nextInput }');
  const iTick=rt.indexOf('this.tickAuto(appliedRecord)');
  const iMap=rt.indexOf('mapInputToWorld(appliedInput');
  const order=iCap>0&&iTick>iCap&&iMap>iTick;
  return seq&&noneOk&&zeroGuard&&order
    && rt.includes('appliedInput=')&&rt.includes('nextInput=')
    && rt.includes('updateCycle=')&&rt.includes('physicsStepRange=')
    && rt.includes('sharedInputAcrossSteps=')&&rt.includes('nextAppliesFrom=next-update-cycle')
    && rt.includes('phaseEndLastInput()')&&rt.includes("inputSource = 'blocked-zero'")
    && rt.includes("inputSource = 'reset-pending-zero'")
    && rt.includes('cubeMoved > 0.2')&&!rt.includes('this.autoInput');
})());

t('E2-25 R3.3 group/mask readback mutual + build order', (()=> {
  const ok=evaluateGroupMask({group:2,mask:5},{group:4,mask:7});
  const sheepMaskMiss=evaluateGroupMask({group:2,mask:1},{group:4,mask:7});
  const cubeMaskMiss=evaluateGroupMask({group:2,mask:5},{group:4,mask:5});
  const wrongGroup=evaluateGroupMask({group:1,mask:5},{group:4,mask:7});
  const nanRead=evaluateGroupMask({group:NaN,mask:5},{group:4,mask:7});
  const missing=evaluateGroupMask(null,{group:4,mask:7});
  // sheep build order in runtime source: CapsuleCollider -> RigidBody -> setGroup/setMask
  const iCap=rt.indexOf('addComponent(CapsuleCollider)');
  const iRb=rt.indexOf('this.sheepRb = this.physicsRoot.addComponent(RigidBody)');
  const iSet=rt.indexOf('cap.setGroup(SHEEP)');
  const order=iCap>0&&iRb>iCap&&iSet>iRb;
  return ok.ok&&ok.sheepMaskIncludesCube&&ok.cubeMaskIncludesSheep&&ok.mutual
    &&EXPECTED_SHEEP_GROUP_MASK.group===2&&EXPECTED_SHEEP_GROUP_MASK.mask===5
    &&EXPECTED_CUBE_GROUP_MASK.group===4&&EXPECTED_CUBE_GROUP_MASK.mask===7
    &&!sheepMaskMiss.ok&&!sheepMaskMiss.sheepMaskIncludesCube
    &&!cubeMaskMiss.ok&&!cubeMaskMiss.cubeMaskIncludesSheep
    &&!wrongGroup.ok&&!nanRead.ok&&!missing.ok&&order
    && rt.includes('getGroup()')&&rt.includes('getMask()')
    && rt.includes('GROUP-MASK')&&rt.includes('stage=${stage}')
    && rt.includes("'pre-set'")&&rt.includes("'post-set'")
    && rt.includes("'post-rigidbody'")&&rt.includes("'first-physics-step'")
    && rt.includes("checks['groupMaskReadback']")
    && rt.includes('private driftSamples: Vec3[] = [];')
    && !rt.includes('flushed after physics steps private driftSamples');
})());
console.log(`RESULT pass=${pass} fail=${fail}`);
process.exit(fail?1:0);
