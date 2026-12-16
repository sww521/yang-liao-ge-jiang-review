// YLJ-006 Stage B1 E2 logic test (NOT Creator E3).
// Loads the REAL SheepAnimController.ts from this package, strips
// types with Node's built-in stripTypeScriptTypes, injects a 'cc'
// stub, and asserts behaviour. Run: node evidence/test-stage-b1.js
'use strict';
const fs = require('fs'), path = require('path');
const { stripTypeScriptTypes } = require('node:module');
let pass = 0, fail = 0; const logs = [];
const origLog = console.log;
console.log = (...a) => { logs.push(a.join(' ')); origLog(...a); };
function ok(name, cond) { cond ? pass++ : fail++;
  origLog(`${cond ? 'PASS' : 'FAIL'} ${name}`); if (!cond) process.exitCode = 1; }
class Vec3 { constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z;}
  clone(){return new Vec3(this.x,this.y,this.z);} }
class Quat { constructor(x=0,y=0,z=0,w=1){this.x=x;this.y=y;this.z=z;this.w=w;}
  clone(){return new Quat(this.x,this.y,this.z,this.w);} }
class Node { constructor(name){this.name=name;this.children=[];this.parent=null;
    this.position=new Vec3();this.rotation=new Quat();this.scale=new Vec3(1,1,1);
    this._comps=[];}
  addChild(c){c.parent=this;this.children.push(c);return c;}
  getComponent(t){return this._comps.find(c=>c instanceof t)||null;}
  getComponentInChildren(t){for(const c of this.children){
    const r=c.getComponent(t)||c.getComponentInChildren(t); if(r) return r;} return null;}
  setPosition(p){this.position=p.clone? p.clone():p;}
  setRotation(r){this.rotation=r.clone? r.clone():r;}
  setScale(s){this.scale=s.clone? s.clone():s;} }
class Component { constructor(){this.node=null;} }
class SkeletalAnimation extends Component {
  constructor(states){super();this.enabled=true;this.states=states||{};
    this.played=[];this.stopped=0;this.failOn=null;}
  getState(n){return this.states[n]||null;}
  play(n){ if(this.failOn===n) throw new Error('play-fail-'+n);
    this.played.push(n); const s=this.states[n]; if(s){s.isPlaying=true;s.time=0;} }
  stop(){this.stopped++; for(const s of Object.values(this.states)) s.isPlaying=false;} }
const AnimationClip = { WrapMode: { Loop: 2, Normal: 0 } };
globalThis.__cc = { _decorator:{ccclass:()=>()=>{}}, Component, Node, Vec3, Quat,
  SkeletalAnimation, AnimationClip };
let src = fs.readFileSync(path.join(__dirname,'..','assets','scripts',
  'SheepAnimController.ts'),'utf8');
src = src.replace(/import[\s\S]*?from 'cc';/,
  'const {_decorator,Component,Node,Vec3,Quat,SkeletalAnimation,AnimationClip}=globalThis.__cc;')
  .replace(/@ccclass\('SheepAnimController'\)/,'')
  .replace('export class SheepAnimController','class SheepAnimController');
src = stripTypeScriptTypes(src) + '\nmodule.exports={SheepAnimController};';
const m = { exports:{} };
new Function('module','exports','require',src)(m,m.exports,require);
const { SheepAnimController } = m.exports;
function buildTree(opts={}) {
  const inst = new Node('fluffy-sheep-runtime');
  inst.position=new Vec3(0,-0.65,0); inst.scale=new Vec3(1,1,1);
  const fluffy = inst.addChild(new Node('FluffySheep'));
  for(let i=0;i<29;i++) fluffy.addChild(new Node('Mesh'+i));
  if (!opts.noArmature) {
    const arm = fluffy.addChild(new Node('SheepArmature'));
    const root = arm.addChild(new Node('Root'));
    const body = root.addChild(new Node('Body')); body.position=new Vec3(0,0.5,0);
    const head = body.addChild(new Node('Head'));
    head.addChild(new Node('Ear_L')); head.addChild(new Node('Ear_R'));
    for(const n of ['Leg_FL','Leg_FR','Leg_BL','Leg_BR'])
      if(n!==opts.dropJoint) root.addChild(new Node(n));
    if (opts.badTRS) body.position=new Vec3(NaN,0,0);
    if (opts.zeroScale) body.scale=new Vec3(0,1,1);
    if (opts.tinyScale) body.scale=new Vec3(1e-6,1,1);
    if (opts.badQuat) body.rotation=new Quat(0,0,0,2);
    if (opts.infTRS) body.position=new Vec3(Infinity,0,0);
  }
  const states = { idle:{duration:2,isPlaying:false,time:0},
    landing:{duration:0.767,isPlaying:false,time:0} };
  if (opts.noIdle) delete states.idle;
  if (opts.noLanding) delete states.landing;
  const anim = opts.noAnim ? null : new SkeletalAnimation(states);
  if (anim) inst._comps.push(anim);
  return { inst, anim, states };
}
function fresh(opts) { logs.length=0; const t=buildTree(opts);
  const c=new SheepAnimController(); return {...t,c}; }
// 1 snapshot before first play, bones only
{ const {inst,anim,c}=fresh(); let snapAtPlay=-1;
  const orig=anim.play.bind(anim);
  anim.play=n=>{ if(snapAtPlay<0) snapAtPlay=logs.findIndex(l=>l.includes('SNAPSHOT captured')); orig(n); };
  c.init(inst);
  ok('snapshot-before-first-play', snapAtPlay>=0 && anim.played[0]==='idle');
  ok('snapshot-bones-10-joints-9-nonbone-30',
    logs.some(l=>l.includes('bones=10 joints=9 nonBoneExcluded=30')));
  ok('idle-loop-playing', anim.states.idle.isPlaying && anim.states.idle.wrapMode===2);
  // 2 master switch off restores snapshot, on resumes
  const body=inst.children[0].children.at(-1).children[0].children[0];
  body.position=new Vec3(9,9,9); c.setMasterSwitch(false);
  ok('master-off-snapshot-restore', body.position.y===0.5 && !anim.states.idle.isPlaying);
  ok('master-off-calibration-untouched', inst.position.y===-0.65);
  c.setMasterSwitch(true);
  ok('master-on-idle-resumes', anim.played.at(-1)==='idle'); }
// 3 landing armed/consumed once, done returns idle
{ const {inst,anim,c}=fresh(); c.init(inst);
  c.notifyLanded(); ok('unarmed-landing-skipped', !anim.played.includes('landing'));
  c.notifyState('jump-up'); c.notifyState('fall'); c.notifyLanded();
  ok('armed-landing-plays-once', anim.played.filter(x=>x==='landing').length===1);
  c.notifyLanded(); ok('consumed-not-replayed', anim.played.filter(x=>x==='landing').length===1);
  anim.states.landing.time=0.767; anim.states.landing.isPlaying=false; c.update(0.8);
  ok('landing-done-returns-idle', anim.played.at(-1)==='idle' &&
    logs.some(l=>l.includes('LANDING-DONE'))); }
// 4 re-jump interrupts landing
{ const {inst,anim,c}=fresh(); c.init(inst);
  c.notifyState('jump-up'); c.notifyState('fall'); c.notifyLanded();
  c.notifyState('idle'); c.notifyState('jump-up');
  ok('rejump-interrupts-to-idle', anim.played.at(-1)==='idle' &&
    logs.some(l=>l.includes('LANDING-INTERRUPTED'))); }
// 5 landing failure strict order + squash not stacked + retry disabled
{ const {inst,anim,c}=fresh(); const order=[];
  let landSquash=1, visualScale=[1.15,0.75,1];
  c.onLandingFailureCleanup=()=>{ order.push('cleanup');
    landSquash=0; visualScale=[1,1,1]; };
  c.onLandingFailedResumeSquash=()=>{ order.push('resume'); landSquash=1; };
  c.init(inst); anim.failOn='landing';
  const body=inst.children[0].children.at(-1).children[0].children[0];
  body.position=new Vec3(9,9,9);
  c.notifyState('jump-up'); c.notifyState('fall'); c.notifyLanded();
  const steps=logs.filter(l=>l.includes('LANDING-FAILURE step='))
    .map(l=>l.match(/step=(\d)/)[1]).join('');
  ok('failure-order-1234', steps==='1234' && order.join(',')==='cleanup,resume');
  ok('failure-squash-cleared-then-resumed', landSquash===1 &&
    visualScale.join(',')==='1,1,1');
  ok('failure-pose-restored-idle', body.position.y===0.5 &&
    anim.played.at(-1)==='idle');
  anim.failOn=null; c.notifyState('idle'); c.notifyState('jump-up');
  c.notifyState('fall'); c.notifyLanded();
  ok('failure-landing-retry-disabled', !anim.played.includes('landing') &&
    c.suppressSquash()===false); }
// 6 snapshot failures: no armature / missing joint / bad TRS / zero scale
for (const [name,opts] of [['no-armature',{noArmature:true}],
    ['missing-joint',{dropJoint:'Leg_BR'}],['bad-trs',{badTRS:true}],
    ['zero-scale',{zeroScale:true}],['tiny-scale',{tinyScale:true}],
    ['bad-quaternion',{badQuat:true}],['inf-trs',{infTRS:true}]]) {
  const {inst,anim,c}=fresh(opts); c.init(inst);
  ok('snapshot-fail-'+name, anim.played.length===0 && anim.enabled===false &&
    logs.some(l=>l.includes('SNAPSHOT-FAIL'))); }
// 7 clip missing / no component fallbacks
{ const {inst,anim,c}=fresh({noLanding:true}); c.init(inst);
  c.notifyState('jump-up'); c.notifyState('fall'); c.notifyLanded();
  ok('landing-clip-missing-level1', !anim.played.includes('landing') &&
    c.suppressSquash()===false); }
{ const {inst,c}=fresh({noIdle:true}); c.init(inst);
  ok('idle-clip-missing-no-play', logs.some(l=>l.includes('FALLBACK level=1 clip=idle'))); }
{ const {inst,c}=fresh({noAnim:true}); c.init(inst);
  ok('no-component-level2', logs.some(l=>l.includes('FALLBACK level=2'))); }
origLog(`RESULT pass=${pass} fail=${fail}`);
process.exit(fail?1:0);
