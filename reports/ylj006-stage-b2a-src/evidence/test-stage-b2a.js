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
 .replace('export class B2aProcedural','class B2aProcedural');
src=stripTypeScriptTypes(src)+'\nmodule.exports={SheepAnimController,B2aProcedural};';
const m={exports:{}};new Function('module','exports','require',src)(m,m.exports,require);
const {SheepAnimController,B2aProcedural}=m.exports;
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
ok('13 solver writes no physics (pure values)',!('sheep' in b)&&Number.isFinite(off.pitch));
b=new B2aProcedural();
const nan=b.step({state:'move',speed:NaN,accel:NaN,turnRate:NaN,landing:false,dt:NaN});
ok('14 NaN inputs safe zero-ish',Number.isFinite(nan.bob)&&Number.isFinite(nan.pitch)&&Number.isFinite(nan.roll));
b=new B2aProcedural();
ok('15 ear forced off unverified',b.setEar(true)===false&&b.earOn===false&&
 b.step({state:'move',speed:4,accel:0,turnRate:0,landing:false,dt:1/60}).ear===0);
console.log(`RESULT ${pass}/${pass+fail} PASS`);
