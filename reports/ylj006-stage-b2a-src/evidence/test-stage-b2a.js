// B2a E2 logic test (NOT Creator E3). Loads real SheepAnimController.ts.
'use strict';
const fs=require('fs'),path=require('path');
const {stripTypeScriptTypes}=require('node:module');
let pass=0,fail=0;
function ok(n,c){c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}`);if(!c)process.exitCode=1;}
class Vec3{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z;}clone(){return new Vec3(this.x,this.y,this.z);}}
class Quat{constructor(x=0,y=0,z=0,w=1){this.x=x;this.y=y;this.z=z;this.w=w;}clone(){return new Quat(this.x,this.y,this.z,this.w);}}
class Node{constructor(n){this.name=n;this.children=[];this.position=new Vec3();this.rotation=new Quat();this.scale=new Vec3(1,1,1);this._c=[];}
 addChild(c){this.children.push(c);return c;}getComponent(t){return this._c.find(c=>c instanceof t)||null;}
 getComponentInChildren(t){for(const c of this.children){const r=c.getComponent(t)||c.getComponentInChildren(t);if(r)return r;}return null;}
 setPosition(p){this.position=p.clone();}setRotation(r){this.rotation=r.clone();}setScale(s){this.scale=s.clone();}}
class Component{}
class SkeletalAnimation extends Component{constructor(){super();this.enabled=true;this.played=[];}
 getState(n){return{wrapMode:0,duration:n==='landing'?0.767:2,isPlaying:true,time:0};}
 play(n){this.played.push(n);}stop(){}}
const cc={_decorator:{ccclass:()=>t=>t},Component,Node,Vec3,Quat,SkeletalAnimation,
 AnimationClip:{WrapMode:{Loop:2,Normal:0}}};
let src=fs.readFileSync(path.join(__dirname,'../assets/scripts/SheepAnimController.ts'),'utf8');
src=src.replace(/import[\s\S]*?from 'cc';/,'const {_decorator,Component,Node,Vec3,Quat,SkeletalAnimation,AnimationClip}=globalThis.__cc;');
globalThis.__cc=cc;
src=src.replace(/@ccclass\('SheepAnimController'\)/,'')
 .replace('export class SheepAnimController','class SheepAnimController')
 .replace('export class B2aProcedural','class B2aProcedural')
 .replace(/export (function|interface) /g,'$1 ');
src=stripTypeScriptTypes(src)+'\nmodule.exports={SheepAnimController,B2aProcedural,captureVisualBase,composeVisualRotation,visualBaseRestore};';
const m={exports:{}};new Function('module','exports','require',src)(m,m.exports,require);
const {SheepAnimController,B2aProcedural,captureVisualBase,composeVisualRotation,visualBaseRestore}=m.exports;
const run=(b,inp,n=60)=>{let r;for(let i=0;i<n;i++)r=b.step(inp);return r;};
let b=new B2aProcedural();
ok('1 zero speed bob=0',run(b,{state:'idle',speed:0,accel:0,turnRate:0,landing:false,dt:1/60}).bob===0);
b=new B2aProcedural();let prev=0,maxJump=0;
for(let i=0;i<120;i++){const r=b.step({state:'move',speed:i/30,accel:2,turnRate:0,landing:false,dt:1/60});maxJump=Math.max(maxJump,Math.abs(r.bob-prev));prev=r.bob;}
ok('2 speed ramp bob continuous',maxJump<0.05&&prev>=0);
b=new B2aProcedural();
ok('3 start pitch enters',run(b,{state:'move',speed:2,accel:10,turnRate:0,landing:false,dt:1/60}).pitch>1);
ok('3 stop pitch exits to 0',Math.abs(run(b,{state:'idle',speed:0,accel:0,turnRate:0,landing:false,dt:1/60},300).pitch)<0.01);
b=new B2aProcedural();
const roll=run(b,{state:'move',speed:4,accel:0,turnRate:180,landing:false,dt:1/60},600).roll;
ok('4 continuous turn roll clamped no accumulation',roll<=10&&roll>5);
b=new B2aProcedural();
ok('5 jump-up pitch negative',run(b,{state:'jump-up',speed:4,accel:0,turnRate:0,landing:false,dt:1/60}).pitch<-2);
ok('5 fall pitch positive',run(b,{state:'fall',speed:4,accel:0,turnRate:0,landing:false,dt:1/60}).pitch>2);
b=new B2aProcedural();run(b,{state:'move',speed:4,accel:10,turnRate:180,landing:false,dt:1/60});
const air=b.step({state:'jump-up',speed:4,accel:0,turnRate:0,landing:false,dt:1/60});
ok('6 jump clears ground roll target',Math.abs(air.roll)<10);
b=new B2aProcedural();run(b,{state:'fall',speed:4,accel:0,turnRate:0,landing:false,dt:1/60});
const land=run(b,{state:'idle',speed:0,accel:0,turnRate:0,landing:true,dt:1/60},300);
ok('7 landing yields pitch/roll/bob~0',Math.abs(land.pitch)<0.01&&Math.abs(land.roll)<0.01&&land.bob<0.01);
ok('8 after landing B2a resumes',run(b,{state:'move',speed:4,accel:5,turnRate:0,landing:false,dt:1/60}).pitch>0.5);
b=new B2aProcedural();
for(let k=0;k<10;k++){run(b,{state:'jump-up',speed:4,accel:0,turnRate:180,landing:false,dt:1/60},30);
 run(b,{state:'idle',speed:0,accel:0,turnRate:0,landing:true,dt:1/60},60);}
const settled=run(b,{state:'idle',speed:0,accel:0,turnRate:0,landing:false,dt:1/60},300);
ok('9 repeat jump/turn no residue',Math.abs(settled.pitch)<0.01&&Math.abs(settled.roll)<0.01);
b=new B2aProcedural();run(b,{state:'move',speed:4,accel:10,turnRate:180,landing:false,dt:1/60});
b.enabled=false;const off=b.step({state:'move',speed:4,accel:10,turnRate:180,landing:false,dt:1/60});
ok('10 B2a off restores zero (B1)',off.bob===0&&off.pitch===0&&off.roll===0);
b=new B2aProcedural();b.bobOn=false;
const s1=run(b,{state:'move',speed:4,accel:10,turnRate:180,landing:false,dt:1/60});
ok('11 single switch bob off others work',s1.bob===0&&s1.pitch>1&&s1.roll>1);
b=new B2aProcedural();b.rollOn=false;b.jumpOn=false;
ok('11 roll/jump off pitch works',(()=>{const r=run(b,{state:'move',speed:4,accel:10,turnRate:180,landing:false,dt:1/60});return r.roll===0&&r.pitch>1;})());
// B1 controller untouched behaviour: init plays idle, landing armed flow
function sheep(){const inst=new Node('inst');const anim=new SkeletalAnimation();inst._c.push(anim);
 const arm=new Node('SheepArmature');inst.addChild(arm);const root=new Node('Root');arm.addChild(root);
 const body=new Node('Body');root.addChild(body);const head=new Node('Head');body.addChild(head);
 head.addChild(new Node('Ear_L'));head.addChild(new Node('Ear_R'));
 for(const n of['Leg_FL','Leg_FR','Leg_BL','Leg_BR'])root.addChild(new Node(n));
 return{inst,anim};}
const{inst,anim}=sheep();const ctrl=new SheepAnimController();ctrl.init(inst);
ok('12 B1 idle plays',anim.played.includes('idle'));
ctrl.notifyState('jump-up');ctrl.notifyLanded();
ok('12 B1 landing plays',anim.played.includes('landing'));
// 13 physics isolation: static check on real sources (not a dummy object)
const grey=fs.readFileSync(path.join(__dirname,'../assets/scripts/GreyboxMain.ts'),'utf8');
const ctrlSrc=fs.readFileSync(path.join(__dirname,'../assets/scripts/SheepAnimController.ts'),'utf8');
const applyBlock=grey.slice(grey.indexOf('// B2a apply:'),grey.indexOf('// Follow camera'));
ok('13a B2a apply writes only sheep-visual',applyBlock.includes('this.visual.setRotation')
 &&applyBlock.includes('this.visual.setPosition')&&applyBlock.includes('this.visual.setScale')
 &&!/sheepRb|RigidBody|Collider|setLinearVelocity|this\.sheep\.|this\.cam\./.test(applyBlock));
const solverSrc=ctrlSrc.slice(ctrlSrc.indexOf('export class B2aProcedural'));
ok('13b solver has no physics/node writes',!/RigidBody|Collider|setPosition|setRotation|setScale|linearVelocity/.test(solverSrc));
ok('13c visual rotation composed from baseline, no Euler overwrite',
 grey.includes('composeVisualRotation(this.visualBase.rot')
 &&!/this\.visual\.setRotationFromEuler/.test(grey)
 &&grey.includes('captureVisualBase(this.visual.position'));
const cleanupBlock=grey.slice(grey.indexOf('onLandingFailureCleanup'),
 grey.indexOf('onLandingFailedResumeSquash'));
ok('13d landing-failure cleanup restores baseline scale, no unit scale',
 cleanupBlock.includes('this.visual.setScale(this.visualBase.scale.x')
 &&cleanupBlock.includes('this.visualBase.scale.y')
 &&cleanupBlock.includes('this.visualBase.scale.z')
 &&!/setScale\(1, 1, 1\)/.test(cleanupBlock)
 &&cleanupBlock.indexOf('this.landSquash = 0')
   <cleanupBlock.indexOf('this.visual.setScale'));
b=new B2aProcedural();
const nan=b.step({state:'move',speed:NaN,accel:NaN,turnRate:NaN,landing:false,dt:NaN});
ok('14 NaN inputs safe zero-ish',Number.isFinite(nan.bob)&&Number.isFinite(nan.pitch)&&Number.isFinite(nan.roll));
b=new B2aProcedural();
ok('15 ear forced off unverified',b.setEar(true)===false&&b.earOn===false&&
 b.step({state:'move',speed:4,accel:0,turnRate:0,landing:false,dt:1/60}).ear===0);

// --- Revision keyframe tests (state-transition frames, not just finals) ---
const F=(state,o={})=>({state,speed:4,accel:0,turnRate:0,landing:false,dt:1/60,...o});
// 16 baseline pos/rot/scale capture + exact restore, non-identity rotation
const base=captureVisualBase({x:1,y:2,z:3},{x:0,y:Math.SQRT1_2,z:0,w:Math.SQRT1_2},{x:2,y:3,z:4});
const rst=visualBaseRestore(base);rst.pos.x=99;rst.rot.w=0;
ok('16 baseline capture/restore exact, copies independent',
 base.pos.x===1&&base.scale.z===4&&Math.abs(base.rot.y-Math.SQRT1_2)<1e-9
 &&visualBaseRestore(base).pos.x===1);
let threw=false;try{captureVisualBase({x:0,y:0,z:0},{x:0,y:0,z:0,w:2},{x:1,y:1,z:1});}catch(e){threw=true;}
ok('16 bad baseline quaternion rejected',threw);
// 17 composition order qBase*qYaw*qPitch*qRoll
const q0=composeVisualRotation(base.rot,0,0,0);
ok('17 zero procedural = exact baseline rotation',
 Math.abs(q0.y-base.rot.y)<1e-9&&Math.abs(q0.w-base.rot.w)<1e-9);
const qYaw=composeVisualRotation(base.rot,90,0,0); // yaw90*yaw90=yaw180
ok('17 baseline yaw90 + facing90 = yaw180',Math.abs(Math.abs(qYaw.y)-1)<1e-9&&Math.abs(qYaw.w)<1e-9);
const qPR=composeVisualRotation({x:0,y:0,z:0,w:1},0,90,90);
ok('17 pitch-then-roll order value',Math.abs(qPR.x-0.5)<1e-9&&Math.abs(qPR.y+0.5)<1e-9
 &&Math.abs(qPR.z-0.5)<1e-9&&Math.abs(qPR.w-0.5)<1e-9);
// 18 bob continuity: stop->restart, jump, land, landing-end keyframes
function bobJumps(seq){const bb=new B2aProcedural();let prev=null,mx=0;
 for(const inp of seq){const r=bb.step(inp);if(prev!==null)mx=Math.max(mx,Math.abs(r.bob-prev));prev=r.bob;}
 return mx;}
const moveN=n=>Array.from({length:n},()=>F('move'));
ok('18 stop/restart bob no height jump',bobJumps([...moveN(47),
 ...Array.from({length:30},()=>F('idle',{speed:0})),...moveN(60)])<0.02);
ok('18 jump/land/landing-end bob no jump',bobJumps([...moveN(41),
 ...Array.from({length:20},()=>F('jump-up')),...Array.from({length:20},()=>F('fall')),
 ...Array.from({length:46},()=>F('idle',{speed:0,landing:true})),...moveN(60)])<0.02);
ok('18 repeat stop/start x5 bob continuous',bobJumps(Array.from({length:5},
 ()=>[...moveN(37),...Array.from({length:25},()=>F('idle',{speed:0}))]).flat())<0.02);
// 19 keyframes: jump frame ground roll/pitch yield; landing frame yield; resume
b=new B2aProcedural();run(b,F('move',{accel:10,turnRate:180}),120);
const gBefore=b.step(F('move',{accel:10,turnRate:180}));
const jFrame=b.step(F('jump-up'));
ok('19 jump keyframe: roll decays toward 0, pitch toward air pose',
 gBefore.roll>5&&jFrame.roll<gBefore.roll&&jFrame.pitch<gBefore.pitch);
b=new B2aProcedural();run(b,F('fall'),120);
const fallPitch=b.step(F('fall')).pitch;
const landFrame=b.step(F('idle',{speed:0,landing:true}));
ok('19 landing keyframe yields to B1 (pitch/bob decaying, no snap)',
 fallPitch>5&&landFrame.pitch<fallPitch&&landFrame.pitch>0);
run(b,F('idle',{speed:0,landing:true}),120);
const resume1=b.step(F('move',{accel:5}));
ok('19 landing-end resume first frame no bob/pitch jump',
 resume1.bob<0.02&&Math.abs(resume1.pitch)<1);
// 20 startStop single switch
b=new B2aProcedural();b.startStopOn=false;
const ss=run(b,F('move',{accel:20,turnRate:180}),120);
ok('20 startStop off: no start pitch, bob/roll still work',
 Math.abs(ss.pitch)<0.01&&ss.roll>5&&ss.bob>=0);
const ssAir=run(b,F('jump-up'),120);
ok('20 startStop off: jump pitch still works',ssAir.pitch<-2);
// 21 abnormal inputs/states: no residue after recovery
b=new B2aProcedural();run(b,F('move',{accel:10,turnRate:180}),60);
b.step({state:'bogus',speed:Infinity,accel:-Infinity,turnRate:NaN,landing:false,dt:-1});
b.step({state:undefined,speed:undefined,accel:undefined,turnRate:undefined,landing:undefined,dt:undefined});
const rec=run(b,F('idle',{speed:0}),300);
ok('21 abnormal input/state leaves no residue',
 Math.abs(rec.pitch)<0.01&&Math.abs(rec.roll)<0.01&&rec.bob<0.01
 &&Number.isFinite(rec.pitch+rec.roll+rec.bob));
// 22 B2a total off keyframe = exact zero same frame (B1 restore)
b=new B2aProcedural();run(b,F('move',{accel:10,turnRate:180}),120);
b.enabled=false;const offFrame=b.step(F('move',{accel:10,turnRate:180}));
ok('22 total-off same frame exact zero',offFrame.bob===0&&offFrame.pitch===0&&offFrame.roll===0);

console.log(`RESULT ${pass}/${pass+fail} PASS`);
