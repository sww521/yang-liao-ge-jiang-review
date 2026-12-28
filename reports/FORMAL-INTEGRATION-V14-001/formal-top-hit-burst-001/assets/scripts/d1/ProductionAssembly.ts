// Production assembly (R2): unique MotionSystem/ActionManager/InputAdapter.
// No test controller/robot/log-export/test-config in production entry.
import { _decorator, Component, Node, Vec3, RigidBody, BoxCollider,
  CapsuleCollider, PhysicsSystem, ERigidBodyType, Label, Canvas,
  DirectionalLight, MeshRenderer, utils, Material, Color, input, Input,
  KeyCode, VERSION, PhysicsMaterial, Graphics, UITransform, game, Game, Camera, Layers, view,
  Prefab, resources, instantiate, SkeletalAnimation, AnimationClip, EventKeyboard, Animation } from 'cc';
import { MotionSystem } from './MotionSystem';
import { STANDARD_LAYOUT } from './LayoutCore';
import { BulletPhysicsPort, readBulletTransform, resetFixturesProduction, verifyFixturesProduction, BulletSubstepCounter } from './BulletPhysicsPort';
import { ProductionInputAdapter, PauseRestartUiCore, bindPhysicsFault,dispatchKeyboardEvent,ensureRestartFailureUi,renderRestartFailureFallback,dispatchOverlayButtonTap,beginRestartSafely} from './ProductionInputAdapter';
import { topHitBurstActionParams } from '../production/ProductionConfig';
import { classifyTarget, TargetRegistry } from './TopHitPolicy';
import { resolveBuildGate, shouldHandleKeyboard } from './BuildGate';
import type { DiagnosticConfig } from './BuildGate';
import { WECHAT } from 'cc/env';
import { NativeKeyTracker, registerNativeKeyboard, BlurGuard, SuspectKeys, directionVector, isSyntheticKeyUp, SYNTHETIC_HOLD_MS, LATCH_TTL_MS } from './KeyboardGate';
import { ContactLifecycleTracker, contactIdsFromEvent, formatContactEvent, processContactExit } from './ContactLifecycle';
import { judgeLanding } from './LandingJudge';
import { EXPECTED_CLIPS, verifyClipSet, loadExpectedClips, attachClipsOnce } from './AnimationClipGate';
const { ccclass } = _decorator;
const GROUND=1, SHEEP=2, PROP=4;
const HOME={x:0,y:0.66,z:3};
const HIGH_FREQ=new Set(['VECTOR','KEYDOWN','KEYUP','ANIM','CONTACT-EXIT']);
@ccclass('ProductionAssembly')
export class ProductionAssembly extends Component {
  private runId='D1-'+new Date().toISOString().replace(/[-:T]/g,'').slice(0,14);
  // 006 build-entry identity: intrinsic to this entry component class.
  // The formal scene (Integration) instantiates ProductionAssembly, so
  // a formal build is 'formal' no matter which identity/switch files
  // are mis-carried into the project (this entry imports neither).
  // Only the separate E4Assembly entry (E4 package only, never in the
  // formal project) overrides these two methods.
  protected entryIdentity():unknown{return 'formal';}
  protected entryDiagnosticConfig():unknown{return {target:'formal',diagnostic:false} as DiagnosticConfig;}
  private gateCache:ReturnType<typeof resolveBuildGate>|null=null;
  protected gate(){if(!this.gateCache)this.gateCache=resolveBuildGate(
    this.entryIdentity(),this.entryDiagnosticConfig(),WECHAT?'wechatgame':'non-wechat');
    return this.gateCache;}
  private nowMs=0; private frame=0;
  private log=(tag:string,msg:string)=>{if(!this.gate().highFreqLog&&HIGH_FREQ.has(tag))return;const line=`[${this.runId}] [${tag}] t=${Math.round(this.nowMs)}ms ${msg}`;console.log(line);};
  private system!:MotionSystem; private port!:BulletPhysicsPort;
  private adapter!:ProductionInputAdapter;
  private physicsRoot!:Node; private visualRoot!:Node; private sheepRb!:RigidBody;
  private animationRoot!:Node; private backMount!:Node; private sheepModel:Node|null=null;
  private sheepAnim:SkeletalAnimation|null=null; private animState=''; private animHoldUntil=0;
  private animReady=false; private animInitStarted=false;
  private keys=new Set<number>(); private nativeKeys=new Set<number>(); private keyTracker!:NativeKeyTracker; private nativeDown:any=null; private nativeUp:any=null; private nativeBlur:any=null; private contacts!:ContactLifecycleTracker; private nativeFocus:any=null; private nativeVis:any=null; private keySeen=new Map<number,number>(); private destroyed=false; private sheepLoadStarted=false;
  private label!:Label; private canvas!:Node; private knob!:Node;
  private buttons:{name:string;x:number;y:number;w:number;h:number}[]=[];
  private pendingMaterials:{mr:MeshRenderer;rgb:number[];name:string}[]=[];
  private materialApplied=false;
  private visualYaw=180; private lastUiTap={name:'',at:-1e9}; private amRef:any=null;
  // Other-collider UUIDs currently giving foot support (landing judge
  // verdict on ENTER, removed on EXIT, cleared on abort/safeStop).
  private supportContacts=new Set<string>();
  private blurGuard=new BlurGuard();
  private lastJumpCount=0; private lastJumpAt=-1e9;
  private lastFocusCancelAt=-1e9; private lastBraceEndAt=-1e9; private syntheticKeys=new Set<number>();
  private suspect=new SuspectKeys();
  private syntheticExpireAt=0;
  // YLJ-V14-TOPHIT-BURST-001: actual RigidBody horizontal velocity read
  // back after MotionSystem.step writes it (BulletPhysicsPort.syncPosition
  // getLinearVelocity readback), i.e. the velocity entering the next
  // Bullet solve. Joystick vector/command speed is never substituted;
  // a failed physics read clears the sample so settlement rejects.
  private preSolveVel:{x:number;z:number;at:number}|null=null;
  private flashText=''; private flashUntil=-1e9; private lastRejectionCount=0;
  private fixtures:{name:string;node:Node;rb:RigidBody;home:{x:number;y:number;z:number};homeRot:{x:number;y:number;z:number;w:number}}[]=[];
  // RESTART-001 pause/restart UI + cross-frame reset wiring.
  private pauseUi=new PauseRestartUiCore();
  private overlay:Node|null=null;
  private overlayButtons:{name:string;x:number;y:number;w:number;h:number}[]=[];
  private substepCounter:BulletSubstepCounter|null=null;
  private targetRegistry=new TargetRegistry();

  private mat(r:number,g:number,b:number):Material|null{
    for(const effectName of ['builtin-unlit','builtin-standard']){
      try{ const m=new Material(); m.initialize({effectName});
        const passes=(m as any).passes;
        if(!passes?.length||!passes[0]?.localSetLayout) continue;
        m.setProperty('mainColor',new Color(r,g,b,255)); return m;
      }catch(e){ this.log('MATERIAL-FAIL',`effect=${effectName} err=exception`); }
    } return null;
  }
  private applyPendingMaterials(){
    if(this.materialApplied||!this.pendingMaterials.length)return;
    let ok=0; const rest:typeof this.pendingMaterials=[];
    for(const it of this.pendingMaterials){ const m=this.mat(it.rgb[0],it.rgb[1],it.rgb[2]);
      if(!m){rest.push(it);continue;}
      try{it.mr.setMaterial(m,0);ok++;}catch(e){rest.push(it);} }
    this.pendingMaterials=rest;
    this.log('MATERIAL-APPLY',`ok=${ok} pending=${rest.length}`);
    if(!rest.length)this.materialApplied=true;
  }
  start(){ this.applyPendingMaterials(); }
  private boxMesh(sx:number,sy:number,sz:number):any{
    const x=sx/2,y=sy/2,z=sz/2;
    const pos:number[]=[],nor:number[]=[],uv:number[]=[],idx:number[]=[];
    const faces:[number[][],number[]][]=[
      [[[-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z]],[0,0,1]],[[[x,-y,-z],[-x,-y,-z],[-x,y,-z],[x,y,-z]],[0,0,-1]],
      [[[x,-y,z],[x,-y,-z],[x,y,-z],[x,y,z]],[1,0,0]],[ [[-x,-y,-z],[-x,-y,z],[-x,y,z],[-x,y,-z]],[-1,0,0]],
      [[[-x,y,z],[x,y,z],[x,y,-z],[-x,y,-z]],[0,1,0]],[[[-x,-y,-z],[x,-y,-z],[x,-y,z],[-x,-y,z]],[0,-1,0]]];
    faces.forEach(([verts,n],f)=>{verts.forEach(v=>{pos.push(v[0],v[1],v[2]);nor.push(n[0],n[1],n[2]);});
      uv.push(0,0,1,0,1,1,0,1);const b=f*4;idx.push(b,b+1,b+2,b,b+2,b+3);});
    try{return utils.MeshUtils.createMesh({positions:pos,normals:nor,uvs:uv,indices:idx,
      minPos:new Vec3(-x,-y,-z),maxPos:new Vec3(x,y,z)});}
    catch(e){this.log('MESH-FAIL',`err=exception`);return null;}
  }
  private box(name:string,p:Vec3,s:Vec3,rgb:number[],group:number,
      type:ERigidBodyType=ERigidBodyType.STATIC,mass=1){
    const n=new Node(name); n.layer=Layers.Enum.DEFAULT; n.setPosition(p); this.node.addChild(n);
    const col=n.addComponent(BoxCollider); col.size=s.clone();
    const pm=new PhysicsMaterial(); pm.friction=0.8; pm.restitution=0; col.material=pm;
    const rb=n.addComponent(RigidBody); rb.type=type;
    if(type===ERigidBodyType.DYNAMIC)rb.mass=mass;
    rb.useGravity=type===ERigidBodyType.DYNAMIC; (rb as any).allowSleep=false;
    try{col.setGroup(group);col.setMask(GROUND|SHEEP|PROP);}catch(e){this.log('GM','group-mask-exception');}
    const mesh=this.boxMesh(s.x,s.y,s.z);
    if(mesh){const mr=n.addComponent(MeshRenderer);mr.mesh=mesh;
      this.pendingMaterials.push({mr,rgb,name});}
    return n;
  }
  onLoad(){ try{this.onLoadInner();}
    catch(e){ this.log('ONLOAD-FAIL',`err=exception stack=${(e as any)?.stack??'n/a'}`); this.setLabel('FAILED '+(e as any)?.message); } }
  private onLoadInner(){
    const ps:any=PhysicsSystem.instance;
    if(ps){ ps.enable=true; ps.gravity=new Vec3(0,-10,0); ps.fixedTimeStep=1/60;
      ps.autoSimulation=true; }
    this.log('ENV',`runId=${this.runId} engineVersion=${VERSION} scene=Integration physicsWorld=${ps?.physicsWorld?.constructor?.name} fixedTimeStep=${ps?.fixedTimeStep}`);
    this.box('Ground',new Vec3(0,-0.5,0),new Vec3(24,1,18),[110,190,95],GROUND);
    const wallNodes=[
      this.box('ObstacleWall',new Vec3(0,1,-2.2),new Vec3(5,2,0.6),[170,120,80],GROUND),
      this.box('EastBlock',new Vec3(4.5,1,3),new Vec3(1,2,5),[150,140,190],GROUND),
      this.box('WestBlock',new Vec3(-4.5,1,3),new Vec3(1,2,5),[150,190,170],GROUND),
      this.box('SouthWall',new Vec3(0,1,8),new Vec3(8,2,0.6),[190,170,120],GROUND)];
    // R1 unique stable target identity per root node instance; class and
    // crate mapping come from this registry, never from node name.
    const wallIds=['fixed:obstacle-wall:1','fixed:east-block:1','fixed:west-block:1','fixed:south-wall:1'];
    wallNodes.forEach((n,i)=>this.targetRegistry.register((n as any).uuid,
      {targetId:wallIds[i],targetClass:'fixed'}));
    const dynCube=this.box('DynamicCube',new Vec3(-3.5,0.51,-1),new Vec3(1,1,1),
      [230,160,60],PROP,ERigidBodyType.DYNAMIC,1);
    // V1.1 verification fixtures only (not frozen level-1 crate specs):
    // LightCrate 2kg=light, MediumBlock 8kg=medium, explicit classification.
    const lightCrate=this.box('LightCrate',new Vec3(2,0.51,-1),new Vec3(1,1,1),
      [185,125,65],PROP,ERigidBodyType.DYNAMIC,2);
    const mediumBlock=this.box('MediumBlock',new Vec3(-2,0.61,6),new Vec3(1.2,1.2,1.2),
      [90,100,130],PROP,ERigidBodyType.DYNAMIC,8);
    this.targetRegistry.register((dynCube as any).uuid,
      {targetId:'fixture:dynamic-cube:1',targetClass:'unclassified'});
    this.targetRegistry.register((lightCrate as any).uuid,
      {targetId:'fixture:light-crate:1',targetClass:'light',crateId:'crate:light-crate:1'});
    this.targetRegistry.register((mediumBlock as any).uuid,
      {targetId:'fixture:medium-block:1',targetClass:'medium',crateId:'crate:medium-block:1'});
    for(const n of [dynCube,lightCrate,mediumBlock]){
      const wp=n.worldPosition; const wr:any=n.worldRotation;
      this.fixtures.push({name:n.name,node:n,rb:n.getComponent(RigidBody) as RigidBody,
        home:{x:wp.x,y:wp.y,z:wp.z},
        homeRot:{x:wr.x,y:wr.y,z:wr.z,w:wr.w}});
    }
    this.log('FIXTURES','DynamicCube=unclassified mass=1 LightCrate=light mass=2 MediumBlock=medium mass=8');
    this.physicsRoot=new Node('PhysicsRoot'); this.physicsRoot.layer=Layers.Enum.DEFAULT;
    this.physicsRoot.setPosition(HOME.x,HOME.y,HOME.z); this.node.addChild(this.physicsRoot);
    const cap=this.physicsRoot.addComponent(CapsuleCollider);
    cap.radius=0.35; (cap as any).cylinderHeight=0.6;
    const pm=new PhysicsMaterial(); pm.friction=0.8; pm.restitution=0; cap.material=pm;
    this.sheepRb=this.physicsRoot.addComponent(RigidBody);
    this.sheepRb.type=ERigidBodyType.DYNAMIC; this.sheepRb.mass=5;
    this.sheepRb.angularFactor=new Vec3(0,0,0);
    (this.sheepRb as any).linearFactor=new Vec3(1,1,1);
    (this.sheepRb as any).linearDamping=0;
    (this.sheepRb as any).allowSleep=false; (this.sheepRb as any).useCCD=true;
    try{cap.setGroup(SHEEP);cap.setMask(GROUND|PROP);}catch(e){this.log('GM','group-mask-exception');}
    cap.on('onCollisionEnter',(ev:any)=>this.onContactEnter(ev),this);
    cap.on('onCollisionStay',(ev:any)=>this.onContactStay(ev),this);
    cap.on('onCollisionExit',(ev:any)=>this.onContactExit(ev),this);
    // V1.1 formal sheep assembly: physics and visual duties separated.
    // PhysicsRoot (scale locked 1,1,1) owns RigidBody+CapsuleCollider and
    // is the only Bullet-synced node. VisualRoot only yaws. AnimationRoot
    // holds the formal fluffy-sheep-v2 model (GLB origin at feet, height
    // ~1.2m, offset -0.66 so feet meet ground under the capsule centre).
    // BackMount hangs off PhysicsRoot (stable, no collider) for the lamb.
    this.physicsRoot.setScale(1,1,1);
    this.visualRoot=new Node('VisualRoot'); this.visualRoot.layer=Layers.Enum.DEFAULT;
    this.physicsRoot.addChild(this.visualRoot);
    this.animationRoot=new Node('AnimationRoot'); this.animationRoot.layer=Layers.Enum.DEFAULT;
    this.visualRoot.addChild(this.animationRoot);
    this.backMount=new Node('BackMount'); this.backMount.layer=Layers.Enum.DEFAULT;
    this.backMount.setPosition(0,0.42,-0.05); this.physicsRoot.addChild(this.backMount);
    this.log('MODEL','formal-sheep loading resources/sheep/fluffy-sheep-v2/fluffy-sheep-v2');
    // unique instance chain: controller -> MotionSystem -> MotionSystem.am
    this.port=new BulletPhysicsPort(this.physicsRoot,this.sheepRb,this.log);
    // YLJ-V14-TOPHIT-BURST-001: adjudicated top-hit/burst production
    // config enabled (qiInitial=30, burstCost=60, gains decrement,
    // 650ms gate). Brace effective resistance has no production caller
    // this round; no external force is invented (真机UNVERIFIED/OPEN).
    const actionParams=topHitBurstActionParams();
    this.log('TOPHIT-ENABLED',`qiInitial=${actionParams.qiInitial} qiMax=${actionParams.qiMax} burstCost=${actionParams.burstCost} gains=${actionParams.topHitGains.join('/')} floor=${actionParams.gainFloor} cooldownMs=${actionParams.cooldownMs} braceDrainPerSec=${actionParams.braceDrainPerSec}`);
    this.system=new MotionSystem({viewport:{w:1280,h:720},physics:this.port,
      actionParams:actionParams as any});
    this.system.registerCrateTarget('crate:light-crate:1');
    this.system.registerCrateTarget('crate:medium-block:1');
    this.contacts=new ContactLifecycleTracker(this.runId);
    this.adapter=new ProductionInputAdapter(this.log,{
      onSafeStop:(reason)=>{this.keys.clear();this.nativeKeys.clear();this.latchedDir=null;this.preSolveVel=null;
        this.supportContacts.clear();
        for(const e of this.contacts.abortAll(reason))
          this.log('CONTACT-ABORT',formatContactEvent(e)+` reason=${reason}`);},
      onBraceEnd:(t)=>{this.lastBraceEndAt=t;},
      onUiTap:(x,y)=>this.uiTap(x,y),
      toInput:(x,y)=>this.toInput(x,y),
      nowMs:()=>this.nowMs,
    });
    this.adapter.bind(this.system); bindPhysicsFault(this.system,this.adapter,this.log); this.amRef=this.system.am;
    const cam=this.node.parent?.getChildByName('Main Camera');
    if(cam){cam.name='CameraRig';cam.layer=Layers.Enum.DEFAULT;
      cam.setPosition(HOME.x,HOME.y+9,HOME.z+11);cam.setRotationFromEuler(-42,0,0);
      const cc=cam.getComponent(Camera);
      if(cc){cc.visibility|=Layers.Enum.DEFAULT;cc.clearFlags=Camera.ClearFlag.SOLID_COLOR;
        (cc as any).clearColor=new Color(135,206,235,255);cc.priority=0;}}
    const ln=new Node('Light');ln.layer=Layers.Enum.DEFAULT;this.node.addChild(ln);
    ln.setRotationFromEuler(-50,-30,0);ln.addComponent(DirectionalLight);
    this.buildUI();
    this.adapter.attach(input as any,game as any,{
      TOUCH_START:Input.EventType.TOUCH_START,TOUCH_MOVE:Input.EventType.TOUCH_MOVE,
      TOUCH_END:Input.EventType.TOUCH_END,TOUCH_CANCEL:Input.EventType.TOUCH_CANCEL,
      MOUSE_DOWN:Input.EventType.MOUSE_DOWN,MOUSE_MOVE:Input.EventType.MOUSE_MOVE,
      MOUSE_UP:Input.EventType.MOUSE_UP,
      EVENT_HIDE:Game.EVENT_HIDE,EVENT_SHOW:Game.EVENT_SHOW});
    input.on(Input.EventType.KEY_DOWN,this.onKeyDown,this);
    input.on(Input.EventType.KEY_UP,this.onKeyUp,this);
    // Gemini diagnosis 2026-12-26: editor preview blur synthesizes KEYUP;
    // native window key state is the truth for held direction keys.
    try{const w:any=(globalThis as any).window; if(w&&w.addEventListener){
      this.keyTracker=new NativeKeyTracker(this.gate());this.keys=this.keyTracker.keys;this.nativeKeys=this.keyTracker.nativeKeys;
      const reg=registerNativeKeyboard(w,this.keyTracker,
        ()=>{this.onNativeBlur();},()=>{this.onNativeFocus();},
        ()=>{this.latchedDir=null;},(code)=>{this.suspect.freshDown(code);});
      this.nativeDown=reg.down;this.nativeUp=reg.up;this.nativeBlur=reg.blur;this.nativeFocus=reg.focus;
      const doc:any=(globalThis as any).document;
      if(doc&&doc.addEventListener){this.nativeVis=()=>{
        if(doc.hidden){this.blurGuard.onFocus(this.nowMs);
          this.keyTracker?.clear();this.latchedDir=null;
          this.log('LIFECYCLE','VISIBILITY hidden -> immediate safeStop');
          this.adapter?.safeStop('hide');}};
        doc.addEventListener('visibilitychange',this.nativeVis);}
    }}catch(_e){}
    this.loadSheep();
  }
  private loadSheep(){
    if(this.sheepLoadStarted)return; this.sheepLoadStarted=true;
    resources.load('sheep/fluffy-sheep-v2/fluffy-sheep-v2',Prefab,(err:any,prefab:any)=>{
      if(this.destroyed)return; // late callback after destroy: attach nothing
      if(err||!prefab){this.log('MODEL-FAIL','formal sheep load failed err='+(err?String(err.message||err):'null-prefab')+' ready stays closed');
        this.setLabel('MODEL-FAIL formal sheep not loaded');return;}
      const model=instantiate(prefab) as Node;
      model.name='SheepModel'; model.layer=Layers.Enum.DEFAULT;
      const setLayer=(n:Node)=>{n.layer=Layers.Enum.DEFAULT;n.children.forEach(setLayer);};
      setLayer(model);
      model.setPosition(0,-0.66,0); model.setScale(1,1,1);
      this.animationRoot.addChild(model); this.sheepModel=model; this.visualRoot.setRotationFromEuler(0,180,0);
      this.sheepAnim=(model.getComponent(SkeletalAnimation)||model.getComponentInChildren(SkeletalAnimation)) as any;
      if(!this.sheepAnim)this.sheepAnim=model.getComponentInChildren(Animation) as any;
      // READY waits for animation init: all six expected clips verified
      // present exactly once on the animation component, idle playable.
      // Any failure keeps ready closed with the clip and stage logged.
      void this.initAnimationThenReady();
    });
  }
  private async initAnimationThenReady(){
    if(this.animInitStarted)return; this.animInitStarted=true;
    if(!this.sheepAnim){
      this.log('ANIM-LOAD-FAIL','clip=all stage=component reason=no-animation-component ready stays closed');
      this.setLabel('ANIM-FAIL no animation component'); this.animInitStarted=false; return;
    }
    const existing=()=> (this.sheepAnim?.clips??[]).map((c:any)=>c?.name as string);
    if((this.sheepAnim.clips??[]).some((c:any)=>!c||!c.name)){
      this.log('ANIM-LOAD-FAIL','clip=unknown stage=verify reason=null-or-unnamed-clip ready stays closed');
      this.setLabel('ANIM-FAIL null clip entry'); this.animInitStarted=false; return;
    }
    let verdict=verifyClipSet(existing());
    this.log('CLIPS',`prefab=${existing().join('/')||'none'} missing=${verdict.missing.join('/')||'none'} duplicates=${verdict.duplicates.join('/')||'none'}`);
    if(verdict.duplicates.length){
      this.log('ANIM-LOAD-FAIL',`clip=${verdict.duplicates.join('/')} stage=verify reason=duplicate-existing ready stays closed`);
      this.setLabel('ANIM-FAIL duplicate clips'); this.animInitStarted=false; return;
    }
    if(verdict.missing.length){
      const missing=verdict.missing;
      const results=await loadExpectedClips(missing,(name)=>new Promise((resolve,reject)=>{
        resources.load('sheep/fluffy-sheep-v2/'+name,AnimationClip,(err:any,clip:any)=>{
          if(err||!clip)reject(new Error('load-failed')); else resolve(clip);
        });
      }),(r)=>this.log('CLIP-LOAD',r.ok?`clip=${r.name} ok`:`clip=${r.name} fail stage=${r.stage} reason=${r.reason}`));
      if(this.destroyed){this.log('ANIM-LOAD-FAIL','clip=all stage=destroyed reason=late-callback ready stays closed');return;}
      const failed=results.filter(r=>!r.ok);
      if(failed.length){
        this.log('ANIM-LOAD-FAIL',`clip=${failed.map(f=>f.name).join('/')} stage=${failed.map(f=>f.stage).join('/')} loaded=${results.filter(r=>r.ok).length}/${missing.length} ready stays closed`);
        this.setLabel('ANIM-FAIL clip load incomplete'); this.animInitStarted=false; return;
      }
      const attached=attachClipsOnce(existing(),results,(clip)=>this.sheepAnim?.addClip(clip,clip.name));
      if(!attached.ok){
        this.log('ANIM-LOAD-FAIL',`clip=${attached.failures.map(f=>f.name).join('/')} stage=attach ready stays closed`);
        this.setLabel('ANIM-FAIL clip attach failed'); this.animInitStarted=false; return;
      }
      this.log('CLIPS',`attached=${attached.added.join('/')}`);
      verdict=verifyClipSet(existing());
    }
    if(!verdict.ok){
      this.log('ANIM-LOAD-FAIL',`clip=${verdict.missing.join('/')||verdict.duplicates.join('/')} stage=verify ready stays closed`);
      this.setLabel('ANIM-FAIL clip set incomplete'); this.animInitStarted=false; return;
    }
    this.animReady=true; this.animState='';
    if(!this.playAnim('idle')){
      this.animReady=false;
      this.log('ANIM-LOAD-FAIL','clip=idle stage=play ready stays closed');
      this.setLabel('ANIM-FAIL idle not playable'); this.animInitStarted=false; return;
    }
    this.log('CLIPS',`verified=${EXPECTED_CLIPS.join('/')} count=${EXPECTED_CLIPS.length}`);
    if(this.destroyed){this.animReady=false;this.log('ANIM-LOAD-FAIL','clip=all stage=destroyed reason=before-ready ready stays closed');return;}
    this.log('MODEL',`formal-sheep loaded clips=${existing().join('/')} physicsScale=1 visualOffsetY=-0.66 backMount=physicsRoot`);
    this.finishReady();
  }
  private playAnim(name:string):boolean{
    if(!this.sheepAnim||!this.animReady)return false;
    if(this.animState===name)return true;
    try{this.sheepAnim.crossFade(name,0.15);this.animState=name;
      this.log('ANIM',`state=${name}`);return true;}
    catch(e){this.log('ANIM-FAIL',`state=${name}`);return false;}
  }
  private onKeyDown(e:EventKeyboard){if(!shouldHandleKeyboard(this.gate()))return; // formal build: test keyboard stripped at entry
    if(this.adapter?.paused)return; // paused: no key state accumulates
    this.suspect.freshDown(e.keyCode);
    this.log('KEYDOWN','code='+e.keyCode);
    if([KeyCode.KEY_W,KeyCode.KEY_A,KeyCode.KEY_S,KeyCode.KEY_D,KeyCode.ARROW_LEFT,KeyCode.ARROW_RIGHT,KeyCode.ARROW_UP,KeyCode.ARROW_DOWN].includes(e.keyCode)){this.keys.add(e.keyCode);this.keySeen.set(e.keyCode,this.nowMs);this.pendingKeyUp.delete(e.keyCode);}
    if(!this.adapter)return;
    if((e.keyCode===KeyCode.SHIFT_LEFT||e.keyCode===KeyCode.SHIFT_RIGHT)&&this.system&&this.adapter.ready&&this.adapter.burstPrecheck()){
    const kv=this.keyboardVector();
      if(kv.x||kv.y){this.system.am.setMoveVector(kv.x,kv.y);
        (this.adapter as any).lastMoveDir={x:kv.x,y:kv.y};
        this.log('BURST-DIR',`keyboard dir=(${kv.x.toFixed(2)},${kv.y.toFixed(2)})`);}
      else if(!this.system.am.move.x&&!this.system.am.move.y){
        const r=this.visualYaw*Math.PI/180;
        this.system.am.setMoveVector(Math.sin(r),Math.cos(r));
        this.log('BURST-DIR',`facing yaw=${Math.round(this.visualYaw)} dir=(${Math.sin(r).toFixed(2)},${Math.cos(r).toFixed(2)})`);}
    }
    dispatchKeyboardEvent({
      adapter:this.adapter,system:this.system,log:this.log,nowMs:this.nowMs,
      codes:{reset:KeyCode.KEY_R,jump:KeyCode.SPACE,
        burst:[KeyCode.SHIFT_LEFT,KeyCode.SHIFT_RIGHT],brace:KeyCode.KEY_F},
      pressed:this.keys,
      onResetRequest:()=>this.beginRestartDirect(),
    },e.keyCode);
  }

  private onNativeBlur(){
    this.suspect.onBlur(this.nowMs,this.keys);
    const held=(this.system?.input.activeCount??0)>0;
    this.blurGuard.onBlur(this.nowMs,held);
    this.log('LIFECYCLE',`BLUR guard pointerHeld=${held} (hold survives, release+grace safeStops)`);}
  private onNativeFocus(){
    if(this.blurGuard.onFocus(this.nowMs)==='cancelled'){
      this.lastFocusCancelAt=this.nowMs;
      // Key released while blurred may never deliver KEYUP (v6 log:
      // A held across jump-click blur, released, sheep walked off
      // edge). Keys held across blur with no brace-end in between
      // become suspect and expire unless freshly re-pressed.
      const added=this.suspect.onFocus(this.nowMs,this.keys,
        this.syntheticKeys,this.lastBraceEndAt);
      if(added.length)this.log('KEY-SUSPECT','codes='+added.join(','));
      this.log('LIFECYCLE','BLUR cancelled by focus (preview click)');return;}
    this.adapter?.recoverFocus('focus');}
  private tickBlurGuard(){
    if(!this.blurGuard.pending||!this.adapter)return;
    const held=(this.system?.input.activeCount??0)>0;
    if(this.blurGuard.tick(this.nowMs,held)==='safeStop'){
      this.log('LIFECYCLE','BLUR guard expired -> safeStop');
      this.keyTracker?.clear();this.latchedDir=null;
      this.adapter.safeStop('blur');}}
  // R1: restore position+rotation+velocities and verify against the
  // independent Bullet transform read; Node coordinates alone are not
  // proof. Any failure returns false so ResetGate keeps READY closed.
  private resetSet(){
    // Hero is verified to the same Bullet standard as fixtures:
    // PhysicsRoot identity rotation (VisualRoot yaw is visual only).
    return [{name:'Sheep',node:this.physicsRoot,rb:this.sheepRb,
      home:{...HOME},homeRot:{x:0,y:0,z:0,w:1}},...this.fixtures];
  }
  private resetFixtures():boolean{
    return resetFixturesProduction(this.resetSet(),{
      makeVec:(x:number,y:number,z:number)=>new Vec3(x,y,z),
      physicsSystem:()=>PhysicsSystem.instance,log:this.log});
  }
  private verifyResetStability():boolean{
    return verifyFixturesProduction(this.resetSet(),{
      makeVec:(x:number,y:number,z:number)=>new Vec3(x,y,z),
      physicsSystem:()=>PhysicsSystem.instance,log:this.log});
  }
  private installSubstepCounter():any{
    if(this.substepCounter&&this.substepCounter.available)return this.substepCounter;
    try{
      const ps:any=PhysicsSystem.instance;
      const world=ps?.physicsWorld?.impl;
      const bt=(globalThis as any).Bullet;
      this.log('SUBSTEP-COUNTER',`bt=${!!bt} worldImpl=${typeof world} physicsWorld=${ps?.physicsWorld?.constructor?.name}`);
      if(typeof world!=='number'||!Number.isFinite(world)||world===0)
        return {available:false,snapshot:()=>({count:0,untrustedSeq:0})};
      const counter=new BulletSubstepCounter(bt,world);
      const ok=counter.install();
      this.log('SUBSTEP-COUNTER',`installed=${ok}`);
      if(ok)this.substepCounter=counter;
      return counter;
    }catch(_e){return {available:false,snapshot:()=>({count:0,untrustedSeq:0})};}
  }
  private contactFrozen():boolean{
    return !!this.adapter&&(this.adapter.paused||this.adapter.resetInProgress
      ||this.pauseUi.state==='executing'||this.pauseUi.state==='failed'
      ||this.pauseUi.state==='confirm');
  }
  private enterPause(){
    if(!this.adapter.ready||this.adapter.resetInProgress)return;
    if(!this.pauseUi.openPause())return;
    this.adapter.paused=true;
    const ps:any=PhysicsSystem.instance; if(ps)ps.autoSimulation=false;
    this.adapter.clearTouches(); this.keys.clear(); this.latchedDir=null;
    this.system.am.clearTransient(); // joystick/brace/pending impulse all cleared
    this.preSolveVel=null; this.supportContacts.clear();
    try{for(const e of this.contacts.abortAll('pause'))
      this.log('CONTACT-ABORT',formatContactEvent(e)+' reason=pause');}catch(_e){}
    this.log('PAUSE',`enter nowMs=${Math.round(this.nowMs)} stepCount=${this.system.stepCount} qi=${this.system.am.qi} autoSimulation=false`);
    this.refreshPauseUi();
  }
  private exitPauseContinue(){
    if(!this.pauseUi.continueGame())return;
    this.adapter.paused=false;
    const ps:any=PhysicsSystem.instance; if(ps)ps.autoSimulation=true;
    this.adapter.clearTouches(); this.keys.clear(); this.latchedDir=null;
    this.system.am.setMoveVector(0,0); this.preSolveVel=null;
    this.supportContacts.clear();
    try{for(const e of this.contacts.abortAll('pause-continue'))
      this.log('CONTACT-ABORT',formatContactEvent(e)+' reason=pause-continue');}catch(_e){}
    this.log('PAUSE',`continue nowMs=${Math.round(this.nowMs)} stepCount=${this.system.stepCount} qi=${this.system.am.qi} autoSimulation=true joystick=zero`);
    this.refreshPauseUi();
  }
  private beginRestart(){
    // UI core is already in executing (confirm/retry/direct diagnostic).
    this.adapter.paused=false;
    const ps:any=PhysicsSystem.instance;
    try{ps?.resetAccumulator?.(0);}catch(_e){}
    return beginRestartSafely({
      refreshExecuting:()=>this.refreshPauseUi(),
      installCounter:()=>this.installSubstepCounter(),
      gateBegin:(counter:any)=>{
        const ps3:any=PhysicsSystem.instance; if(ps3)ps3.autoSimulation=true;
        const accepted=this.adapter.gate().begin(this.system,this.log,{
          counter,requiredSubsteps:2,timeoutMs:5000,
          staticReset:()=>this.resetFixtures(),
          verifyAfterStep:()=>this.verifyResetStability(),
          onSuccess:()=>{this.resetVisual(true);this.pauseUi.markReady();this.refreshPauseUi();
            this.setLabel('READY');},
          onFailure:(reason:string)=>{const ps4:any=PhysicsSystem.instance; if(ps4)ps4.autoSimulation=false;
            const path=ensureRestartFailureUi(this.pauseUi,
              ()=>this.refreshPauseUi(),()=>this.showRestartFailureFallback());
            try{this.setLabel('重开失败');}catch(_e){}
            this.log('RESTART-FAILED-UI',`reason=${reason} path=${path} counterReject=${(this.substepCounter as any)?.lastReject??''} counterCount=${this.substepCounter?.count??-1}`);},
        });
        if(!accepted&&this.pauseUi.state==='executing'){
          ensureRestartFailureUi(this.pauseUi,()=>this.refreshPauseUi(),
            ()=>this.showRestartFailureFallback());
          try{this.setLabel('重开失败');}catch(_e){}}
        return accepted;
      },
      onPreGateFailure:(reason:string)=>{
        // R3: pre-gate UI/counter exception -> unified safe failure.
        const ps2:any=PhysicsSystem.instance; if(ps2)ps2.autoSimulation=false;
        this.adapter.ready=false; this.adapter.resetFailed=true;
        this.adapter.resetFailures.push({reason,epoch:this.adapter.epoch});
        try{this.system.am.enterSafeStop();}catch(_e){}
        const path=ensureRestartFailureUi(this.pauseUi,
          ()=>this.refreshPauseUi(),()=>this.showRestartFailureFallback());
        try{this.setLabel('重开失败');}catch(_e){}
        this.log('RESTART-PRE-GATE-FAILED',`reason=${reason} path=${path}`);
      },
    });
  }
  private beginRestartDirect():boolean{
    if(this.adapter.paused||this.adapter.resetInProgress)return false;
    if(this.pauseUi.state==='failed'){if(!this.pauseUi.retry())return false;}
    else if(this.pauseUi.state==='playing'){
      // Diagnostic keyboard/button shortcut: same gate, no second path.
      this.pauseUi.openPause();this.pauseUi.requestRestart(0);
      if(!this.pauseUi.confirmRestart(10000))return false;
    } else return false;
    this.adapter.clearTouches(); this.keys.clear(); this.latchedDir=null;
    this.system.am.clearTransient(); this.preSolveVel=null;
    return this.beginRestart();
  }
  // R3: independent minimal failure render via the shared production
  // renderRestartFailureFallback with Cocos primitives. Does not call
  // refreshPauseUi. RETRY hit registers only if visible entry created.
  private showRestartFailureFallback(){
    if(!this.overlay)return;
    const overlay=this.overlay;
    const r=renderRestartFailureFallback({
      activateOverlay:()=>{overlay.active=true;},
      clearOverlay:()=>{this.overlayButtons=[];
        for(const ch of [...overlay.children])ch.destroy();},
      addDim:()=>{const dim=new Node('FailDim'); overlay.addChild(dim);
        const dui=dim.addComponent(UITransform);
        const visible=view.getVisibleSize();
        dui.setContentSize(visible.width,visible.height); dui.setAnchorPoint(0.5,0.5);
        const dg=dim.addComponent(Graphics); dg.fillColor=new Color(10,10,20,200);
        dg.rect(-visible.width/2,-visible.height/2,visible.width,visible.height); dg.fill();},
      addLabel:(text:string)=>{const n=new Node('FailLabel'); overlay.addChild(n);
        n.setPosition(0,80,0);
        const ui=n.addComponent(UITransform); ui.setContentSize(700,90); ui.setAnchorPoint(0.5,0.5);
        const lab=n.addComponent(Label); lab.fontSize=40; lab.string=text;},
      addRetryButton:()=>{const b=new Node('RETRY'); overlay.addChild(b);
        b.setPosition(0,-80,0);
        const ui=b.addComponent(UITransform); ui.setContentSize(260,84); ui.setAnchorPoint(0.5,0.5);
        const g=b.addComponent(Graphics); g.fillColor=new Color(30,30,30,230);
        g.roundRect(-130,-42,260,84,16); g.fill();
        const tn=new Node('RETRYText'); b.addChild(tn);
        const tui=tn.addComponent(UITransform); tui.setContentSize(260,84); tui.setAnchorPoint(0.5,0.5);
        const lab=tn.addComponent(Label); lab.fontSize=32; lab.string='重试重开';},
      addRetryPlainLabel:()=>{const n=new Node('RETRYPlain'); overlay.addChild(n);
        n.setPosition(0,-80,0);
        const ui=n.addComponent(UITransform); ui.setContentSize(260,84); ui.setAnchorPoint(0.5,0.5);
        const lab=n.addComponent(Label); lab.fontSize=36; lab.string='重试重开';},
      registerRetryHit:()=>{this.overlayButtons=[{name:'RETRY',x:0,y:-80,w:260,h:84}];},
      applyLayer:()=>{const setL=(n:Node)=>{n.layer=Layers.Enum.UI_2D;n.children.forEach(setL);};
        setL(overlay);},
    });
    this.log('RESTART-FALLBACK',`visible=${r.visible} path=${r.path}`);
  }
  private refreshPauseUi(){
    if(!this.overlay)return;
    const st=this.pauseUi.state;
    this.overlay.active=st!=='playing';
    this.overlayButtons=[];
    for(const c of [...this.overlay.children])c.destroy();
    if(st==='playing')return;
    const visible=view.getVisibleSize(); const vw=visible.width,vh=visible.height;
    const dim=new Node('PauseDim'); this.overlay.addChild(dim);
    const dui=dim.addComponent(UITransform); dui.setContentSize(vw,vh); dui.setAnchorPoint(0.5,0.5);
    const dg=dim.addComponent(Graphics); dg.fillColor=new Color(10,10,20,170);
    dg.rect(-vw/2,-vh/2,vw,vh); dg.fill();
    const label=(text:string,y:number,size:number)=>{
      const n=new Node('PauseLabel'); this.overlay!.addChild(n); n.setPosition(0,y,0);
      const ui=n.addComponent(UITransform); ui.setContentSize(900,90); ui.setAnchorPoint(0.5,0.5);
      const lab=n.addComponent(Label); lab.fontSize=size; lab.string=text;
      lab.color=new Color(255,255,255,255); return n; };
    const btn=(name:string,text:string,x:number,y:number,w=260)=>{
      const b=new Node(name); this.overlay!.addChild(b); b.setPosition(x,y,0);
      const ui=b.addComponent(UITransform); ui.setContentSize(w,84); ui.setAnchorPoint(0.5,0.5);
      const g=b.addComponent(Graphics); g.fillColor=new Color(30,30,30,220);
      g.roundRect(-w/2,-42,w,84,16); g.fill();
      g.strokeColor=new Color(255,220,120,255); g.lineWidth=3;
      g.roundRect(-w/2,-42,w,84,16); g.stroke();
      const tn=new Node(name+'Text'); b.addChild(tn);
      const tui=tn.addComponent(UITransform); tui.setContentSize(w,84); tui.setAnchorPoint(0.5,0.5);
      const lab=tn.addComponent(Label); lab.fontSize=32; lab.string=text;
      this.overlayButtons.push({name,x,y,w,h:84}); };
    if(st==='paused'){label('已暂停',150,44);
      btn('CONTINUE','继续游戏',0,40); btn('RESTART','重开本关',0,-80);}
    else if(st==='confirm'){label('重开本关？',170,44);
      label('犟气回到 30，本关进度和已撞动的物体都会恢复到开局。',80,28);
      btn('CANCEL','取消',-180,-70,240); btn('CONFIRM','确认重开',180,-70,240);}
    else if(st==='executing'){label('正在重开…',60,40);}
    else if(st==='failed'){label('重开失败',120,44);
      label('进度已锁定，只能重试重开。',40,28);
      btn('RETRY','重试重开',0,-80);}
    const setL=(n:Node)=>{n.layer=Layers.Enum.UI_2D;n.children.forEach(setL);};
    setL(this.overlay);
  }
  private setFlash(text:string,ms=1600){this.flashText=text;this.flashUntil=this.nowMs+ms;this.setLabel(text);}
  private resetVisual(_full:boolean){this.latchedDir=null;this.keys.clear();
    // Fixture physical reset already ran inside ResetGate before READY.
    this.visualYaw=180; this.visualRoot?.setRotationFromEuler(0,180,0);
    this.sheepModel?.setPosition(0,-0.66,0); this.sheepModel?.setScale(1,1,1);
    this.animState=''; this.playAnim('idle');
    this.log('RESET-VISUAL','yaw=180 modelOffsetY=-0.66 anim=idle');
  }
  private pendingKeyUp=new Map<number,number>(); private braceReleasedAt=-1e9; private wasBrace=false; private lastBraceTrueAt=-1e9; private latchedDir:{x:number;y:number}|null=null; private latchedAt=-1e9;
  private onKeyUp(e:EventKeyboard){
    const isDir=[87,65,83,68,37,38,39,40].includes(e.keyCode);
    // Preview focus-return synthesizes KEYUP for keys pressed while
    // blurred (v4 log: D held, brace release+focus, KEYUP same ms,
    // real release KEYUP 1.3s later). Ignoring it keeps mixed-channel
    // direction alive; the real later KEYUP clears it, expiry bounds
    // the case where the release really was at focus return.
    if(isDir&&this.keys.has(e.keyCode)&&isSyntheticKeyUp(this.nowMs,this.lastBraceEndAt)){
      this.syntheticKeys.add(e.keyCode);this.syntheticExpireAt=this.nowMs+SYNTHETIC_HOLD_MS;
      this.log('KEYUP-SYNTHETIC-IGNORED','code='+e.keyCode);return;}
    if(isDir&&this.nativeKeys.has(e.keyCode)){this.log('KEYUP-IGNORED','spurious cocos keyup, native still held code='+e.keyCode);return;}
    if(isDir){this.latchedDir=null;this.syntheticKeys.delete(e.keyCode);this.suspect.keyUp(e.keyCode);}
    this.keys.delete(e.keyCode);
    this.log('KEYUP','code='+e.keyCode+' keys='+[...this.keys].join(','));
    if(e.keyCode===KeyCode.KEY_F&&this.system){this.system.am.setBrace(false,this.nowMs);const kv=this.keyboardVector();if(kv.x||kv.y)this.system.am.setMoveVector(kv.x,kv.y);}
  }
  private keyboardVector(){return directionVector(this.keys,this.suspect.suspect);}
  private identityOk():boolean{
    const ok=this.adapter.boundSystem===this.system
      &&this.amRef!==null&&this.system.am===this.amRef;
    this.log('IDENTITY',`adapterSystem===controllerSystem=${this.adapter.boundSystem===this.system} amStableSinceCreate=${this.system.am===this.amRef}`);
    return ok;
  }
  private finishReady(){
    if(!this.identityOk())throw new Error('identity check failed');
    this.adapter.ready=true;
    this.setLabel('READY');
    this.log('READY',`qi=${this.system.am.qi} mode=${this.system.am.mode}`);
  }
  doReset(_why:string){ return this.beginRestartDirect(); }
  private contactSamples(ev:any){
    return (ev?.contacts??[]).map((c:any)=>{
      const n={x:0,y:0,z:0},pt={x:0,y:0,z:0};let okN=false,okP=false;
      try{if(c?.isBodyA){c.getWorldNormalOnA(n);c.getWorldPointOnA(pt);}
        else{c.getWorldNormalOnB(n);c.getWorldPointOnB(pt);}okN=okP=true;}catch(_e){}
      return{normal:okN?n:null,point:okP?pt:null,isBodyA:!!c?.isBodyA};});}
  // Stay re-judges support without logging spam: covers contacts that
  // persist through reset/abort (no fresh ENTER) and missed ENTERs.
  private onContactStay(ev:any){
    if(!this.system||this.adapter?.suspended||this.contactFrozen())return;
    const ids=contactIdsFromEvent(ev);
    if(this.supportContacts.has(ids.otherId)&&this.system.am.mode!=='air')return;
    const sp=this.port.syncPosition();
    const verdict=judgeLanding(this.contactSamples(ev),sp,this.port.velocity.y);
    if(!verdict.support)return;
    const isNew=!this.supportContacts.has(ids.otherId);
    this.supportContacts.add(ids.otherId);
    if(this.system.am.mode==='air'&&this.nowMs-this.lastJumpAt>300){this.system.am.onLand();
      this.animHoldUntil=this.nowMs+750;this.playAnim('landing');
      this.log('LAND',`via=stay pair=${ids.otherId} modeAfter=${this.system.am.mode}`);}
    else if(isNew)this.log('SUPPORT','via=stay pair='+ids.otherId);
  }
  private onContactEnter(ev:any){
    if(this.contactFrozen()){this.log('CONTACT-FROZEN','enter ignored while paused/resetting');return;}
    const other=ev?.otherCollider?.node?.name??'?';
    const ids=contactIdsFromEvent(ev);const uuid=ids.otherId;
    const am=this.system.am;
    const sp=this.port.syncPosition();
    const samples=this.contactSamples(ev);
    const evRec=this.contacts.enter(ids.selfId,uuid,samples.length);
    this.log('CONTACT-ENTER',formatContactEvent(evRec)+` vs ${other} class=${classifyTarget(other)} topHit=enabled qi=${am.qi} sheepPos=(${sp.x.toFixed(2)},${sp.y.toFixed(2)},${sp.z.toFixed(2)}) raw=${JSON.stringify(samples)} velY=${this.port.velocity.y.toFixed(2)}`);
    const verdict=judgeLanding(samples,sp,this.port.velocity.y);
    this.log('LAND-JUDGE',`lifecycle=${evRec.lifecycleId} support=${verdict.support} reason=${verdict.reason} mode=${am.mode} dup=${!evRec.isNew}`);
    if(verdict.support)this.supportContacts.add(uuid);
    if(am.mode==='air'&&verdict.support){am.onLand();this.animHoldUntil=this.nowMs+750;this.playAnim('landing');
      this.log('LAND',`vs ${other} pair=${uuid} lifecycleId=${evRec.lifecycleId} modeAfter=${am.mode}`);}
    this.settleTopHit(ev,other,uuid,sp,verdict.support);
  }
  // Ordinary top-hit settlement: movement contact auto-triggers, no
  // top-hit button. Speed/dot use the pre-solve actual velocity sample;
  // untrusted/stale velocity is passed as NaN so ActionManager safely
  // rejects before any ledger write. Ground/support contacts are
  // landing surfaces, not top-hit targets.
  private settleTopHit(ev:any,other:string,uuid:string,sp:{x:number;y:number;z:number},support:boolean){
    if(other==='Ground'){this.log('TOPHIT-SKIP','target=Ground reason=support-surface');return;}
    if(support){this.log('TOPHIT-SKIP',`target=${other} reason=support-contact`);return;}
    const tp=ev?.otherCollider?.node?.worldPosition;
    const dx=tp?tp.x-sp.x:NaN, dz=tp?tp.z-sp.z:NaN;
    const dist=Math.hypot(dx,dz);
    const sample=this.preSolveVel;
    const age=sample?this.nowMs-sample.at:Infinity;
    const trusted=!!sample&&sample.at<=this.nowMs&&age<=120&&Number.isFinite(sample.x)&&Number.isFinite(sample.z);
    const preSpeed=trusted?Math.hypot(sample!.x,sample!.z):NaN;
    const dot=(trusted&&preSpeed>0.1&&dist>1e-6)
      ?(sample!.x*dx+sample!.z*dz)/(preSpeed*dist):NaN;
    // R1 identity/class/crate mapping from registry root entry only.
    const chain:any[]=[]; let cur:any=ev?.otherCollider?.node;
    while(cur){chain.push(cur.uuid);cur=cur.parent;}
    const entry=this.targetRegistry.resolve(chain);
    const cls=entry?entry.targetClass:'unclassified';
    const r:any=this.system.topHitContact(uuid,this.nowMs,{
      source:'move',moving:trusted&&preSpeed>0.1,
      validDirection:Number.isFinite(dot)&&dot>0,
      targetClass:cls,targetId:entry?.targetId,crateId:entry?.crateId,dirDot:dot,speed:preSpeed,
      moveVector:trusted?{x:sample!.x,y:sample!.z}:{x:0,y:0}});
    this.log('TOPHIT-RESULT',`target=${other} class=${cls} ok=${r.ok} gain=${r.ok?r.gain:0} qi=${this.system.am.qi.toFixed(1)} reason=${r.ok?'settled':r.reason} dot=${Number.isFinite(dot)?dot.toFixed(3):'nan'} preSpeed=${Number.isFinite(preSpeed)?preSpeed.toFixed(2):'nan'} sampleAgeMs=${Number.isFinite(age)?Math.round(age):'none'} impulseExecuted=${r.impulseExecuted===true} crateSettled=${r.crateSettled===true} crateId=${r.crateId??'none'} targetId=${entry?.targetId??'none'}`);
    if(r.ok&&r.gain>0)this.setFlash(`顶撞 +${r.gain.toFixed(1)} 气 ${r.qiAfter.toFixed(1)}`);
    else if(r.ok)this.setFlash(`固定障碍 +0.0 气 ${this.system.am.qi.toFixed(1)}`);
    else if(r.reason==='unclassified-target')this.setFlash(`未分类目标 +0.0 气 ${this.system.am.qi.toFixed(1)}`);
    else if(r.reason==='medium-direction-threshold')this.setFlash('中型物:速度/方向不足 +0.0');
  }
  private onContactExit(ev:any){
    if(this.contactFrozen())return;
    const other=ev?.otherCollider?.node?.name??'?';
    const ids=contactIdsFromEvent(ev);
    const evRec=processContactExit(this.contacts,ev,this.log);
    if(evRec.type==='UNCERTAIN')this.supportContacts.clear();
    else this.supportContacts.delete(ids.otherId);
    this.system.am.topHitExit(ids.otherId);
    const sp=this.port.syncPosition();
    this.log('CONTACT-EXIT-POS',`lifecycle=${evRec.lifecycleId} type=${evRec.type} vs ${other} sheepPos=(${sp.x.toFixed(2)},${sp.y.toFixed(2)},${sp.z.toFixed(2)})`);
  }
  private setLabel(s:string){if(this.label)this.label.string=s;}
  private buildUI(){
    const visible=view.getVisibleSize(); const vw=visible.width,vh=visible.height;
    this.canvas=new Node('Canvas'); this.node.addChild(this.canvas);
    this.canvas.setPosition(vw/2,vh/2,0);
    const canvasComp=this.canvas.addComponent(Canvas); (canvasComp as any).renderMode=0;
    const cui=this.canvas.getComponent(UITransform)??this.canvas.addComponent(UITransform);
    cui.setContentSize(vw,vh); cui.setAnchorPoint(0.5,0.5);
    const lnode=new Node('Status'); this.canvas.addChild(lnode);
    lnode.setPosition(-vw/2+430,vh/2-36,0);
    const lui=lnode.addComponent(UITransform); lui.setContentSize(820,40); lui.setAnchorPoint(0.5,0.5);
    this.label=lnode.addComponent(Label); this.label.fontSize=24;
    this.label.color=new Color(20,20,20,255); this.label.string='INITIALIZING';
    const at=(c:{x:number;y:number})=>({x:(c.x-0.5)*vw,y:(0.5-c.y)*vh});
    const circle=(name:string,c:{x:number;y:number},r:number,fill:number[],text?:string)=>{
      const p=at(c); const n=new Node(name); this.canvas.addChild(n); n.setPosition(p.x,p.y,0);
      const ui=n.addComponent(UITransform); ui.setContentSize(r*2,r*2); ui.setAnchorPoint(0.5,0.5);
      const g=n.addComponent(Graphics); g.fillColor=new Color(fill[0],fill[1],fill[2],fill[3]);
      g.circle(0,0,r); g.fill(); g.strokeColor=new Color(255,255,255,200); g.lineWidth=3;
      g.circle(0,0,r); g.stroke();
      if(text){const tn=new Node(name+'Text');n.addChild(tn);
        const tui=tn.addComponent(UITransform);tui.setContentSize(r*2,40);tui.setAnchorPoint(0.5,0.5);
        const lab=tn.addComponent(Label);lab.fontSize=22;lab.string=text;}
      return p;
    };
    circle('JoystickBase',STANDARD_LAYOUT.joystick,80,[255,255,255,70]);
    const jp=at(STANDARD_LAYOUT.joystick);
    this.knob=new Node('JoystickKnob'); this.canvas.addChild(this.knob);
    this.knob.setPosition(jp.x,jp.y,0);
    const kui=this.knob.addComponent(UITransform); kui.setContentSize(76,76); kui.setAnchorPoint(0.5,0.5);
    const kg=this.knob.addComponent(Graphics); kg.fillColor=new Color(255,220,120,220);
    kg.circle(0,0,38); kg.fill();
    circle('JumpBtn',STANDARD_LAYOUT.jump,52,[120,220,140,180],'JUMP');
    circle('BurstBtn',STANDARD_LAYOUT.burst,52,[240,150,90,180],'BURST');
    circle('BraceBtn',STANDARD_LAYOUT.brace,52,[150,170,240,180],'BRACE');
    const mk=(name:string,text:string,cy:number)=>{
      const cx=vw/2-95; const b=new Node(name); this.canvas.addChild(b); b.setPosition(cx,cy,0);
      const ui=b.addComponent(UITransform); ui.setContentSize(150,72); ui.setAnchorPoint(0.5,0.5);
      const g=b.addComponent(Graphics); g.fillColor=new Color(30,30,30,190);
      g.roundRect(-75,-36,150,72,14); g.fill();
      g.strokeColor=new Color(255,220,120,255); g.lineWidth=3; g.roundRect(-75,-36,150,72,14); g.stroke();
      const tn=new Node(name+'Text'); b.addChild(tn);
      const tui=tn.addComponent(UITransform); tui.setContentSize(150,72); tui.setAnchorPoint(0.5,0.5);
      const lab=tn.addComponent(Label); lab.fontSize=28; lab.string=text;
      this.buttons.push({name,x:cx,y:cy,w:150,h:72});
    };
    // RESTART-001 system pause entry: top-left, away from joystick
    // (bottom-left), right action buttons and the WeChat capsule
    // (top-right). Exact size/position are implementation parameters
    // pending E4 device measurement, not frozen values.
    const pauseBtn=new Node('PauseBtn'); this.canvas.addChild(pauseBtn);
    pauseBtn.setPosition(-vw/2+76,vh/2-52,0);
    const pui=pauseBtn.addComponent(UITransform); pui.setContentSize(116,68); pui.setAnchorPoint(0.5,0.5);
    const pg=pauseBtn.addComponent(Graphics); pg.fillColor=new Color(30,30,30,190);
    pg.roundRect(-58,-34,116,68,14); pg.fill();
    pg.strokeColor=new Color(255,255,255,220); pg.lineWidth=3; pg.roundRect(-58,-34,116,68,14); pg.stroke();
    const ptn=new Node('PauseBtnText'); pauseBtn.addChild(ptn);
    const ptui=ptn.addComponent(UITransform); ptui.setContentSize(116,68); ptui.setAnchorPoint(0.5,0.5);
    const plab=ptn.addComponent(Label); plab.fontSize=28; plab.string='暂停';
    this.buttons.push({name:'PAUSE',x:-vw/2+76,y:vh/2-52,w:116,h:68});
    this.overlay=new Node('PauseOverlay'); this.canvas.addChild(this.overlay);
    this.overlay.active=false;
    const setL=(n:Node)=>{n.layer=Layers.Enum.UI_2D;n.children.forEach(setL);}; setL(this.canvas);
    const uiCamNode=new Node('UICamera'); uiCamNode.layer=Layers.Enum.UI_2D;
    uiCamNode.setPosition(0,0,100); this.canvas.addChild(uiCamNode);
    const uiCam=uiCamNode.addComponent(Camera);
    uiCam.projection=Camera.ProjectionType.ORTHO; uiCam.visibility=Layers.Enum.UI_2D;
    uiCam.priority=10; uiCam.clearFlags=Camera.ClearFlag.DEPTH_ONLY;
    uiCam.orthoHeight=vh/2; uiCam.near=1; uiCam.far=2000;
    canvasComp.cameraComponent=uiCam;
    this.log('UI-BUILD',`visible=${vw}x${vh} buttons=JUMP/BURST/BRACE/PAUSE`);
  }
  private toCanvas(x:number,y:number){
    const ui=this.canvas?.getComponent(UITransform); if(!ui)return null;
    const p=ui.convertToNodeSpaceAR(new Vec3(x,y,0));
    return Number.isFinite(p.x)&&Number.isFinite(p.y)?{x:p.x,y:p.y}:null;
  }
  private toInput(x:number,y:number){
    const p=this.toCanvas(x,y); if(!p)return null;
    const v=view.getVisibleSize();
    return {x:(p.x+v.width/2)/v.width*1280,y:(v.height/2-p.y)/v.height*720};
  }
  private uiTap(x:number,y:number):boolean{
    const p=this.toCanvas(x,y); if(!p)return false;
    if(this.pauseUi.state!=='playing'){
      const tapped=dispatchOverlayButtonTap(this.overlayButtons,p.x,p.y,{
        CONTINUE:()=>this.exitPauseContinue(),
        RESTART:()=>{if(this.pauseUi.requestRestart(Date.now()))this.refreshPauseUi();},
        CANCEL:()=>{if(this.pauseUi.cancelConfirm())this.refreshPauseUi();},
        CONFIRM:()=>{if(this.pauseUi.confirmRestart(Date.now()))this.beginRestart();
          else this.log('BUTTON','CONFIRM rejected anti-penetration');},
        RETRY:()=>{if(this.pauseUi.retry())this.beginRestart();},
      });
      if(tapped){this.log('BUTTON',`${tapped} tapped state=${this.pauseUi.state}`);return true;}
      const r=this.pauseUi.tapOutside();
      this.log('BUTTON',`tap-outside state=${this.pauseUi.state} result=${r}`);
      if(r==='cancelled')this.refreshPauseUi();
      return true; // overlay swallows every non-button touch
    }
    for(const b of this.buttons){
      if(Math.abs(p.x-b.x)<=b.w/2&&Math.abs(p.y-b.y)<=b.h/2){
        if(this.lastUiTap.name===b.name&&Date.now()-this.lastUiTap.at<400)return true;
        this.lastUiTap={name:b.name,at:Date.now()};
        this.log('BUTTON',`${b.name} tapped ready=${this.adapter.ready}`);
        if(b.name==='PAUSE')this.enterPause();
        return true;
      }
    }
    return false;
  }
  update(dt:number){
    this.frame++;
    // RESTART-001 gameplay freeze: paused/confirm/executing/failed and
    // the cross-frame reset wait never accumulate nowMs, never step
    // MotionSystem, never settle contacts. Physics alone advances
    // during the reset wait (autoSimulation on) and the gate polls with
    // wall-clock elapsed for its timeout.
    const gameplayFrozen=!!this.adapter&&(this.adapter.paused
      ||this.adapter.resetInProgress||this.pauseUi.state!=='playing');
    if(gameplayFrozen){
      if(this.adapter.resetInProgress)this.adapter.gate().poll(dt*1000);
      return;
    }
    this.nowMs+=dt*1000;
    if(!this.system)return;
    const rej=this.system.am.rejections;
    if(rej.length>this.lastRejectionCount){
      const last=rej[rej.length-1]; this.lastRejectionCount=rej.length;
      if(last&&last.action==='burst'&&last.reason==='insufficient-qi'){
        this.log('BURST-REJECT-FEEDBACK',`qi=${this.system.am.qi.toFixed(1)} cost=${this.system.am.params.burstCost}`);
        this.setFlash(`气不足 ${this.system.am.qi.toFixed(1)}/${this.system.am.params.burstCost}`);
      }
    }
    this.adapter.pollFedDir();this.tickBlurGuard();
    if(this.system.am.jumpCount>this.lastJumpCount){
      this.lastJumpCount=this.system.am.jumpCount;this.lastJumpAt=this.nowMs;
      this.supportContacts.clear();}
    if(this.syntheticKeys.size&&this.nowMs>this.syntheticExpireAt){
      for(const c of this.syntheticKeys)this.keys.delete(c);
      this.syntheticKeys.clear();this.latchedDir=null;
      this.log('KEYUP-SYNTHETIC-EXPIRED','held direction released by expiry');}
    if(this.suspect.expire(this.nowMs,this.keys,this.nativeKeys).length){
      this.latchedDir=null;
      this.log('KEY-SUSPECT-EXPIRED','blur-held direction released by expiry');}
    // Support reconciliation: a missed ENTER must not strand mode=air
    // on the ground; walking off an edge must not keep jump rights.
    if(this.system.am.mode==='air'&&this.supportContacts.size>0
      &&this.port.velocity.y<=0.5&&this.nowMs-this.lastJumpAt>300){this.system.am.onLand();
      this.log('LAND','reconciled support='+this.supportContacts.size+' modeAfter='+this.system.am.mode);}
    else if((this.system.am.mode==='idle'||this.system.am.mode==='move')
      &&this.supportContacts.size===0&&this.port.velocity.y<-1.5){
      this.system.am.onSupportLost();
      this.log('SUPPORT-LOST','falling velY='+this.port.velocity.y.toFixed(2));}
    if(this.system.am.brace){this.lastBraceTrueAt=this.nowMs;if(!this.wasBrace)this.latchedDir=null;}
    if(this.wasBrace&&!this.system.am.brace){this.braceReleasedAt=this.nowMs;const lk=this.keyboardVector();if(lk.x||lk.y){this.latchedDir={x:lk.x,y:lk.y};this.latchedAt=this.nowMs;}this.log('LATCH',JSON.stringify(this.latchedDir));}
    this.wasBrace=this.system.am.brace;
    if(this.latchedDir&&this.nowMs-this.latchedAt>LATCH_TTL_MS)this.latchedDir=null;
    let kv=this.keyboardVector(); if((!kv.x&&!kv.y)&&this.latchedDir)kv=this.latchedDir;
    if(kv.x||kv.y){this.system.am.setMoveVector(kv.x,kv.y);(this.adapter as any).lastMoveDir={x:kv.x,y:kv.y};}
    else if(directionVector(this.keys,this.suspect.suspect).x===0&&directionVector(this.keys,this.suspect.suspect).y===0&&this.system.input.ownerOf('joystick')===null
      &&this.system.am.mode!=='burst')this.system.am.setMoveVector(0,0);
    this.system.step(1000/60,this.nowMs);
    this.preSolveVel=this.port.readOk
      ?{x:this.port.velocity.x,z:this.port.velocity.z,at:this.nowMs}:null;
    if(this.port.position.y<-5){const qiBefore=this.system.am.qi;
      this.log('FALL-RECOVER',`y=${this.port.position.y.toFixed(2)} vel=(${this.port.velocity.x.toFixed(2)},${this.port.velocity.y.toFixed(2)},${this.port.velocity.z.toFixed(2)}) threshold=isolated-only target=safePoint(0,0.66,3) qiPreserved=${qiBefore} progress=${this.system.world.progress} rescue=${this.system.world.rescue} carrying=${this.system.world.carrying}`);
      const ok=this.adapter.recoverLocal('fall-reset');
      this.log('FALL-RECOVER-STATE',`ok=${ok} ready=${this.adapter.ready} mode=${this.system.am.mode} qi=${this.system.am.qi} pos=(${this.port.position.x.toFixed(2)},${this.port.position.y.toFixed(2)},${this.port.position.z.toFixed(2)}) vel=(${this.port.velocity.x.toFixed(2)},${this.port.velocity.y.toFixed(2)},${this.port.velocity.z.toFixed(2)})`);
      if(ok)this.resetVisual(false);}
    const mode=this.system.am.mode;
    if(this.nowMs>=this.animHoldUntil)
      this.playAnim(this.system.am.brace?'charge':(this.system.am.mode==='burst'||this.system.am.move.x||this.system.am.move.y||this.system.am.mode==='move'||this.system.am.mode==='air')?'sprint':'idle');
    const v=this.system.input.vector;
    const visible=view.getVisibleSize();
    const jp={x:(STANDARD_LAYOUT.joystick.x-0.5)*visible.width,
      y:(0.5-STANDARD_LAYOUT.joystick.y)*visible.height};
    if(this.knob)this.knob.setPosition(jp.x+v.x*60,jp.y-v.y*60,0);
    const mv=this.system.am.move;
    if((mv.x||mv.y)&&this.visualRoot){
      const target=Math.atan2(mv.x,mv.y)*180/Math.PI;
      let diff=((target-this.visualYaw+540)%360)-180;
      this.visualYaw+=diff*Math.min(1,dt*10);
      this.visualRoot.setRotationFromEuler(0,this.visualYaw,0);
    }
    if(this.frame%30===0&&this.nowMs>=this.flashUntil)this.setLabel(
      `D1 ready=${this.adapter.ready} mode=${this.system.am.mode} qi=${this.system.am.qi.toFixed(1)} pos=(${this.port.position.x.toFixed(1)},${this.port.position.z.toFixed(1)})`);
  }
  onDestroy(){ this.destroyed=true; this.substepCounter?.uninstall(); this.substepCounter=null; if(this.adapter)this.adapter.ready=false; this.adapter?.detach();
    input.off(Input.EventType.KEY_DOWN,this.onKeyDown,this);
    input.off(Input.EventType.KEY_UP,this.onKeyUp,this);
    try{const w:any=(globalThis as any).window; if(w&&w.removeEventListener){if(this.nativeDown)w.removeEventListener('keydown',this.nativeDown);if(this.nativeUp)w.removeEventListener('keyup',this.nativeUp);if(this.nativeBlur)w.removeEventListener('blur',this.nativeBlur);if(this.nativeFocus)w.removeEventListener('focus',this.nativeFocus);
      const doc:any=(globalThis as any).document;
      if(doc&&doc.removeEventListener&&this.nativeVis)doc.removeEventListener('visibilitychange',this.nativeVis);}}catch(_e){}
    this.keys.clear();this.nativeKeys.clear();this.latchedDir=null;if(this.contacts)for(const e of this.contacts.abortAll('destroy'))this.log('CONTACT-ABORT',formatContactEvent(e)+' reason=destroy');
    this.log('DESTROY','adapter detached listeners removed'); }
}
