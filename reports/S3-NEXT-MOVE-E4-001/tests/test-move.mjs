// E2 S3-NEXT-MOVE: pure logic + static guards. NOT Bullet/E3 evidence.
import { FOUNDATION_CONFIG, mapInputToWorld, facingYawDeg, WriteOwnership,
  requestD1Action, ContactTracker, checkResetState } from '../project/assets/scripts/FoundationCore.ts';
import { JoystickState, vectorFromOffset, octantName, MOVE_CONFIG } from '../project/assets/scripts/MoveCore.ts';
import { AppliedInputTracker, stepRangeLabel } from '../project/assets/scripts/FoundationInput.ts';
import { evaluateGroupMask } from '../project/assets/scripts/FoundationGroup.ts';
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
const F={x:0,z:-1}, R={x:1,z:0};
t('E2-01 identity', pkg.creator.version==='3.8.6' && pkg.name==='yang-liao-ge-jiang-s3-next-move-e4'
  && existsSync(join(root,'project/assets/scenes/MoveIsolation.scene')));
t('E2-02 four directions', (()=>{const u=mapInputToWorld({x:0,y:1},F,R),d=mapInputToWorld({x:0,y:-1},F,R),
  l=mapInputToWorld({x:-1,y:0},F,R),r=mapInputToWorld({x:1,y:0},F,R);
  return near(u.z,-1)&&near(d.z,1)&&near(l.x,-1)&&near(r.x,1);})());
t('E2-03 four diagonals normalized', [[1,1],[1,-1],[-1,1],[-1,-1]].every(([x,y])=>{
  const d=mapInputToWorld({x,y},F,R); return near(Math.hypot(d.x,d.z),1)&&Math.sign(d.x)===x&&Math.sign(d.z)===-y;})
  && near(mapInputToWorld({x:0.5,y:0},F,R).x,0.5));
t('E2-04 rotated camera mapping', (()=>{const d=mapInputToWorld({x:0,y:1},{x:1,z:0},{x:0,z:1});
  const r=mapInputToWorld({x:1,y:0},{x:1,z:0},{x:0,z:1}); return near(d.x,1)&&near(r.z,1);})());
t('E2-05 joystick deadzone rescale clamp analog', (()=>{const z=vectorFromOffset(5,0,90,0.12),
  half=vectorFromOffset(45,0,90,0.12), full=vectorFromOffset(180,0,90,0.12),
  diag=vectorFromOffset(90,90,90,0.12), nan=vectorFromOffset(NaN,0,90,0.12);
  return z.x===0&&half.x>0.4&&half.x<0.5&&near(full.x,1)&&near(Math.hypot(diag.x,diag.y),1)&&nan.x===0;})());
t('E2-06 joystick lifecycle id-lock second-touch ignored', (()=>{const j=new JoystickState();
  const a=j.begin('t1',0,90), b=j.begin('t2',90,0), mBad=j.move('t2',-90,0), m=j.move('t1',90,0);
  return a&&!b&&!mBad&&m&&near(j.vector.x,1)&&j.activeId==='t1';})());
t('E2-07 end/cancel/blur/reset clear no residue', (()=>{const j=new JoystickState();
  j.begin('t1',0,90); const wrongEnd=j.end('t2'); const still=j.vector.y>0;
  j.end('t1'); const ended=j.vector.x===0&&j.vector.y===0&&j.activeId===null;
  j.begin('t3',90,0); j.cancel('t3'); const cancelled=j.vector.x===0;
  j.begin('t4',90,0); j.clear('blur'); const blurred=j.vector.x===0&&j.activeId===null;
  j.begin('t5',0,-90); j.clear('reset'); const reset=j.vector.y===0;
  return !wrongEnd&&still&&ended&&cancelled&&blurred&&reset;})());
t('E2-08 rapid direction change + octants', (()=>{const j=new JoystickState(); j.begin('t',0,90);
  const seq=[octantName(j.vector)]; j.move('t',90,90); seq.push(octantName(j.vector));
  j.move('t',90,0); seq.push(octantName(j.vector)); j.move('t',-90,-90); seq.push(octantName(j.vector));
  return seq.join(',')==='N,NE,E,SW'&&octantName({x:0,y:0})==='NONE';})());
t('E2-09 facing unique + stop no NaN', near(facingYawDeg({x:0,z:-1}),0)&&near(facingYawDeg({x:1,z:0}),270)
  && Number.isFinite(facingYawDeg({x:0,z:0})));
t('E2-10 ownership + D1 interface only', (()=>{const w=new WriteOwnership();
  return w.claim('PhysicsRoot','Bullet').ok&&!w.claim('PhysicsRoot','Animation').ok
    && ['jump','burst','brace','topHit','charge','sprint'].every(k=>!requestD1Action(k).accepted);})());
t('E2-11 contact tracker + group mutual', (()=>{const c=new ContactTracker();
  c.enter('PhysicsRoot','ObstacleWall'); const a=c.has('PhysicsRoot','ObstacleWall');
  c.exit('PhysicsRoot','ObstacleWall'); return a&&!c.has('PhysicsRoot','ObstacleWall')
    && evaluateGroupMask({group:2,mask:5},{group:4,mask:7}).ok
    && !evaluateGroupMask({group:2,mask:1},{group:4,mask:7}).ok;})());
t('E2-12 reset verification', (()=>{const base={sheepPos:{x:0,y:0.66,z:3},cubePos:{x:2.6,y:0.51,z:0.4},
  sheepHome:{x:0,y:0.66,z:3},cubeHome:{x:2.6,y:0.51,z:0.4},sheepLin:{x:0,y:0,z:0},sheepAng:{x:0,y:0,z:0},
  cubeLin:{x:0,y:0,z:0},cubeAng:{x:0,y:0,z:0},cubeRotDeg:0,syncOk:true,waitedSteps:2};
  return checkResetState(base).ok&&!checkResetState({...base,sheepLin:{x:1,y:0,z:0}}).ok;})());
t('E2-13 applied/next distinction + step range', (()=>{const tr=new AppliedInputTracker();
  tr.beginPhase('player',{x:0,y:0}); const r=tr.apply('player','joystick',{x:0,y:1},10,16);
  tr.setNext({x:1,y:0}); return r.appliedInput.y===1&&tr.nextInput.x===1
    && stepRangeLabel(10,3,true)==='11..13'&&stepRangeLabel(10,0,true).startsWith('NONE');})());
t('E2-14 runtime joystick wiring guards', ['TOUCH_START','TOUCH_MOVE','TOUCH_END','TOUCH_CANCEL',
  'MOUSE_DOWN','MOUSE_MOVE','MOUSE_UP','EVENT_HIDE','JoystickState','JOY-BEGIN','JOY-END',
  'INPUT-CLEAR','MOVE-INPUT','SUMMARY','Graphics','convertToNodeSpaceAR'].every(s=>rt.includes(s)));
t('E2-15 no auto route masquerade / no actions', !rt.includes('startAuto')&&!rt.includes('tickAuto')
  && !rt.includes('SCRIPTED-INPUT')&&!rt.includes('applyImpulse')
  && rt.includes("requestD1Action('jump')"));
t('E2-16 build order + velocity getter + group readback', (()=>{const iCap=rt.indexOf('addComponent(CapsuleCollider)');
  const iRb=rt.indexOf('this.sheepRb = this.physicsRoot.addComponent(RigidBody)');
  const iSet=rt.indexOf('cap.setGroup(SHEEP)');
  return iCap>0&&iRb>iCap&&iSet>iRb&&rt.includes('getLinearVelocity(')&&!rt.includes('.linearVelocity')
    && rt.includes('getGroup()')&&rt.includes('GROUP-MASK');})());
t('E2-17 GLB identity + TEST-ONLY params', (()=>{const p=join(root,'project/assets/resources/sheep/fluffy-sheep-v2.glb');
  const h=createHash('sha256').update(readFileSync(p)).digest('hex');
  return h==='96e75c594c38ae778f6a0aae687806dcdea12fda029620681d0ae64e868a316d'
    && FOUNDATION_CONFIG.testOnly&&MOVE_CONFIG.testOnly&&MOVE_CONFIG.radiusPx>0;})());
t('E2-18 reset/blur clear joystick in runtime', rt.includes("clearInput('reset')")
  && rt.includes("clearInput('blur')")&&rt.includes('resetPending'));
t('E2-19 touch entries use UI coordinates', /TOUCH_START[^\n]*getUILocation\(\)/.test(rt)
  && /TOUCH_MOVE[^\n]*getUILocation\(\)/.test(rt));
t('E2-20 mouse entries use UI coordinates', /MOUSE_DOWN[^\n]*getUILocation\(\)/.test(rt)
  && /MOUSE_MOVE[^\n]*getUILocation\(\)/.test(rt));
t('E2-21 no screen-coordinate interface in joystick chain', !rt.includes('.getLocation(')
  && rt.includes('convertToNodeSpaceAR'));
t('E2-22 UITransform missing rejects with diagnostic', rt.includes('getComponent(UITransform)')
  && /if \(!ui\)[^\n]*ui-transform-missing/.test(rt)
  && rt.includes('addComponent(UITransform)'));
t('E2-23 non-finite coordinate rejects', rt.includes('non-finite-coordinate')
  && rt.includes('Number.isFinite(p.x)') && rt.includes('Number.isFinite(x)'));
t('E2-24 canvas centered sized UI_2D layer', rt.includes('Layers.Enum.UI_2D')
  && /this\.canvas\.setPosition\(visible\.width \/ 2, visible\.height \/ 2, 0\)/.test(rt)
  && rt.includes('canvasUi.setContentSize(visible.width, visible.height)')
  && rt.includes('setLayer(this.canvas)'));
t('E2-25 dedicated ortho UI camera renders UI layer', rt.includes("new Node('UICamera')")
  && rt.includes('uiCam.projection = Camera.ProjectionType.ORTHO')
  && rt.includes('uiCam.visibility = Layers.Enum.UI_2D')
  && rt.includes('uiCam.clearFlags = Camera.ClearFlag.DEPTH_ONLY')
  && rt.includes('canvasComp.cameraComponent = uiCam'));
t('E2-26 joystick graphics have UITransform bounds', rt.includes('baseUi.setContentSize(MOVE_CONFIG.radiusPx * 2, MOVE_CONFIG.radiusPx * 2)')
  && rt.includes('knobUi.setContentSize(76, 76)')
  && rt.includes('UI-BUILD'));
t('E2-27 auto-simulation stepping + wake + probe (R4 pinned-sheep fix)',
  rt.includes('ps.autoSimulation = true') && !rt.includes('ps.step(1 / 60')
  && rt.includes('wakeUp') && rt.includes('PHYSICS-PROBE')
  && rt.includes('linearFactor = new Vec3(1, 1, 1)'));
t('E2-28 four-check evidence: facing/stop/wall/reset fields',
  rt.includes('visualYaw=') && rt.includes('STOP-CHECK') && rt.includes('driftM=')
  && rt.includes('this.wallHits++') && rt.includes('RESET-SUCCESS') && rt.includes('octantsVisited='));
t('E2-29 wechat env identity without appid leak', rt.includes('E4-ENV') && rt.includes('getSystemInfoSync')
  && rt.includes('SDKVersion') && !rt.includes('getAccountInfoSync') && !rt.includes('appId'));
t('E2-30 touch LOG and RESET buttons for phone', rt.includes("'LogButton'") && rt.includes("'ResetButton'")
  && rt.includes('tapButton') && rt.includes('LOG') && rt.includes('RESET'));
// R6: generic Copy-failed modal replaced by part-copy panel (LogExportCore).
t('E2-31 wechat log export part panel storage clipboard', rt.includes('wx.setClipboardData({')
  && rt.includes('LogExportSession') && rt.includes('COPY NEXT')
  && rt.includes('saveToStorage') && !rt.includes("title: 'Copy failed'"));
t('E2-32 hide/show lifecycle snapshot and clear', rt.includes("clearInput('blur')")
  && rt.includes('EVENT_HIDE') && rt.includes('EVENT_SHOW') && rt.includes('hideSeen') && rt.includes('showSeen'));
t('E2-33 summary carries e4 evidence fields', rt.includes('octantsVisited=') && rt.includes('wallHits=')
  && rt.includes('hideSeen=') && rt.includes('showSeen=') && rt.includes('exportCount='));
t('E2-34 no fake pass or platform bypass', !rt.includes('E4 PASS') && !rt.includes('verdict=PASS')
  && !rt.includes('wx.login') && rt.includes('UNVERIFIED'));
t('E2-35 static MeshUtils reference, no dynamic lookup (wechat white-screen fix)',
  rt.includes('utils.MeshUtils.createMesh({') && !rt.includes('(utils as any)')
  && rt.includes('MESH-FAIL'));
t('E2-36 material failure falls back, never white-screens',
  rt.includes('MATERIAL-FAIL') && rt.includes("'builtin-unlit'")
  && rt.includes('MATERIAL-SET-FAIL') && rt.includes('queueMaterial'));
t('E2-37 onLoad/update guarded with stage+stack diagnostics',
  rt.includes('ONLOAD-FAIL') && rt.includes('UPDATE-FAIL')
  && rt.includes("this.fatalStage = 'boxes'") && rt.includes("this.fatalStage = 'ui'")
  && rt.includes('if (!this.physicsRoot || !this.sheepRb || !this.visualRoot) return;'));

t('E2-38 engine settings ship 3d+physics-ammo+skeletal (wechat 3d invisible fix)', (()=>{try{
  const e=JSON.parse(readFileSync(join(root,'project/settings/v2/packages/engine.json'),'utf8'));
  const cfg=e.modules.configs[e.modules.globalConfigKey];
  const inc=cfg.includeModules;
  return ['3d','physics-ammo','skeletal-animation','animation','2d','ui','graphics','base','gfx-webgl'].every(m=>inc.includes(m))
    && cfg.cache.physics._option==='physics-ammo' && cfg.cache['3d']._value===true
    && cfg.cache['physics-ammo']._value===true && cfg.cache['skeletal-animation']._value===true;
}catch(err){return false;}})());
t('E2-39 design resolution 1280x720 shipped', (()=>{try{
  const j=JSON.parse(readFileSync(join(root,'project/settings/v2/packages/project.json'),'utf8'));
  return j.general.designResolution.width===1280 && j.general.designResolution.height===720;
}catch(err){return false;}})());
t('E2-40 explicit DEFAULT layer + main camera solid color visibility', rt.includes('Layers.Enum.DEFAULT')
  && rt.includes('visibility |= Layers.Enum.DEFAULT') && rt.includes('Camera.ClearFlag.SOLID_COLOR')
  && rt.includes('RENDER-PROBE'));
t('E2-41 material standard->unlit fallback with ok log', rt.includes("'builtin-unlit'")
  && rt.includes('MATERIAL-OK') && rt.includes('MATERIAL-FAIL'));
t('E2-42 canvas overlay explicit + dark status label in view', rt.includes('renderMode = 0')
  && rt.includes('this.label.color = new Color(20, 20, 20, 255)'));
t('E2-43 input registration survives onload failure', rt.includes('registerInput()')
  && rt.includes('inputRegistered'));
t('E2-44 material creation deferred to start, not onLoad boxes stage (wechat localSetLayout crash)',
  rt.includes('pendingMaterials') && rt.includes('applyPendingMaterials')
  && /start\(\)\s*\{[^}]*applyPendingMaterials/.test(rt)
  && rt.includes('this.queueMaterial(mr, rgb, name)') && !rt.includes('const material = this.mat(rgb'));
t('E2-45 material validated localSetLayout before setMaterial, unlit first',
  rt.includes('localSetLayout') && rt.includes('MATERIAL-INVALID')
  && rt.includes("['builtin-unlit', 'builtin-standard']")
  && rt.includes('MATERIAL-SET-FAIL'));
t('E2-46 setMaterial failure never aborts scene build (collider before mesh, guarded apply)',
  rt.indexOf('addComponent(BoxCollider)') < rt.indexOf('this.queueMaterial(mr, rgb, name)')
  && rt.includes('MATERIAL-APPLY'));
t('E2-47 material apply retries bounded frames then gives up logged',
  rt.includes('materialRetry') && rt.includes('MATERIAL-GIVEUP'));
t('E2-48 scene skybox envmap removed for wechat main package size (R5)', (()=>{try{
  const scene=JSON.parse(readFileSync(join(root,'project/assets/scenes/MoveIsolation.scene'),'utf8'));
  const sky=scene.find(o=>o.__type__==='cc.SkyboxInfo');
  const raw=readFileSync(join(root,'project/assets/scenes/MoveIsolation.scene'),'utf8');
  return sky && sky._envmapHDR===null && sky._envmap===null && sky._envmapLDR===null
    && sky._enabled===false && sky._useIBL===false
    && !raw.includes('d032ac98-05e1-4090-88bb-eb640dcb5fc1')
    && !raw.includes('6f01cf7f-81bf-4a7e-bd5d-0afc19696480');
}catch(err){return false;}})());
t('E2-49 ambient retained + build guide brotli/no-split/no-start-scene-bundle', (()=>{try{
  const scene=JSON.parse(readFileSync(join(root,'project/assets/scenes/MoveIsolation.scene'),'utf8'));
  const amb=scene.find(o=>o.__type__==='cc.AmbientInfo');
  const guide=readFileSync(join(root,'亲测指南.md'),'utf8');
  return amb && amb._skyColorHDR && guide.includes('Wasm Brotli')
    && guide.includes('不勾「初始场景分包」') && guide.includes('不勾「启用微信引擎插件（分离引擎）」');
}catch(err){return false;}})());
console.log(`RESULT pass=${pass} fail=${fail}`);
process.exit(fail?1:0);
