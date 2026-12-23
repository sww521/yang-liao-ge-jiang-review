// YLJ-S3-NEXT-MOTION-E3-001: D1 action architecture (E2 copies in ./e2)
//接入 Creator 3.8.6 + Bullet (physics-ammo) isolation. Robot controller
// sends deterministic touches into InputCore/ActionManager; Motion is the
// sole physics writer via BulletPhysicsPort. No direct physics-root moves
// except recorded Reset. All numbers TEST-ONLY / NOT-FROZEN.
// STANDBY: nothing auto-runs. Tap AUTO (or key T) to run robot E3-01..15.
import { _decorator, Component, Node, Vec3, RigidBody, BoxCollider,
  CapsuleCollider, PhysicsSystem, ERigidBodyType, Label, Canvas,
  DirectionalLight, MeshRenderer, utils, Material, Color, input, Input,
  EventKeyboard, EventTouch, EventMouse, KeyCode, VERSION, PhysicsMaterial,
  resources, Prefab, instantiate, SkeletalAnimation, Graphics, UITransform,
  game, Game, Camera, Layers, view } from 'cc';
import { MotionSystem } from './e2/MotionSystem';
import { STANDARD_LAYOUT } from './e2/LayoutCore';
import { BulletPhysicsPort } from './BulletPhysicsPort';
import { E3_CASES, evaluateAutoDone, deriveTopHitCtx, median, runE301GateSequence, summarizeCase, CaseResult } from './RobotCore';
const { ccclass } = _decorator;
const GROUND=1, SHEEP=2, PROP=4;
const HOME={x:0,y:0.66,z:3};
@ccclass('MotionE3Isolation')
export class MotionE3Isolation extends Component {
  private runId='E3-'+new Date().toISOString().replace(/[-:T]/g,'').slice(0,14)
    +'-'+Math.floor(Math.random()*0xffff).toString(16).padStart(4,'0');
  private logs:string[]=[]; private seq=0; private nowMs=0; private frame=0;
  private system!:MotionSystem; private port!:BulletPhysicsPort;
  private physicsRoot!:Node; private visualRoot!:Node; private sheepRb!:RigidBody;
  private sheepCol!:CapsuleCollider; private cubeCol!:BoxCollider;
  private label!:Label; private canvas!:Node; private knob!:Node;
  private robotRunning=false; private robotDone=false;
  private waiters:{pred:()=>boolean;resolve:()=>void;deadline:number}[]=[];
  private contactSeq=0; private contactLog:any[]=[];
  private prevPos={x:HOME.x,y:HOME.y,z:HOME.z}; private dispSpeed=0;
  private results:CaseResult[]=[]; private caseAsserts:{ok:boolean;detail:string}[]=[];
  private pendingMaterials:{mr:MeshRenderer;rgb:number[];name:string}[]=[];
  private materialApplied=false; private modelLoaded=false;
  private buttons:{name:string;x:number;y:number;w:number;h:number}[]=[];
  private exportCount=0; private visualYaw=180;
  private log(tag:string,msg:string){
    const line=`[${this.runId}] [${++this.seq}] [${tag}] t=${this.nowMs.toFixed(0)}ms frame=${this.frame} ${msg}`;
    this.logs.push(line); console.log(line);
  }
  private fmt(p:{x:number;y:number;z:number}){return `(${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)})`;}
  // ---- materials (proven deferred builtin-unlit + localSetLayout guard) ----
  private mat(r:number,g:number,b:number):Material|null{
    for(const effectName of ['builtin-unlit','builtin-standard']){
      try{ const m=new Material(); m.initialize({effectName});
        const passes=(m as any).passes;
        if(!passes?.length||!passes[0]?.localSetLayout) continue;
        m.setProperty('mainColor',new Color(r,g,b,255)); return m;
      }catch(e){ this.log('MATERIAL-FAIL',`effect=${effectName} err=${e}`); }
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
    catch(e){this.log('MESH-FAIL',`err=${e}`);return null;}
  }
  private box(name:string,p:Vec3,s:Vec3,rgb:number[],group:number,
      type:ERigidBodyType=ERigidBodyType.STATIC){
    const n=new Node(name); n.layer=Layers.Enum.DEFAULT; n.setPosition(p); this.node.addChild(n);
    const col=n.addComponent(BoxCollider); col.size=s.clone();
    const pm=new PhysicsMaterial(); pm.friction=0.8; pm.restitution=0; col.material=pm;
    const rb=n.addComponent(RigidBody); rb.type=type;
    if(type===ERigidBodyType.DYNAMIC)rb.mass=1;
    rb.useGravity=type===ERigidBodyType.DYNAMIC; (rb as any).allowSleep=false;
    try{col.setGroup(group);col.setMask(GROUND|SHEEP|PROP);}catch(e){this.log('GM',`${e}`);}
    const mesh=this.boxMesh(s.x,s.y,s.z);
    if(mesh){const mr=n.addComponent(MeshRenderer);mr.mesh=mesh;
      this.pendingMaterials.push({mr,rgb,name});}
    this.log('BUILD',`${name} type=${type} pos=${this.fmt(p)} size=${this.fmt(s)} group=${group} TEST-ONLY`);
    return n;
  }
  onLoad(){ try{this.onLoadInner();}
    catch(e){ this.log('ONLOAD-FAIL',`err=${e} stack=${(e as any)?.stack??'n/a'}`);
      if(this.label)this.label.string='ONLOAD-FAIL tap LOG'; } }
  private onLoadInner(){
    const ps:any=PhysicsSystem.instance;
    if(ps){ ps.enable=true; ps.gravity=new Vec3(0,-10,0); ps.fixedTimeStep=1/60;
      ps.autoSimulation=true; }
    this.log('ENV',`runId=${this.runId} engineVersion=${VERSION} creatorExpected=3.8.6 scene=MotionE3Isolation physicsWorld=${ps?.physicsWorld?.constructor?.name} fixedTimeStep=${ps?.fixedTimeStep} autoSimulation=${ps?.autoSimulation} gravity=${ps?.gravity?.y} engineConfig=physics-ammo:true,physics-builtin:false,physics-cannon:false packageSha256=UNAVAILABLE-RUNTIME-see-manifest TEST-ONLY`);
    try{ const wx:any=(globalThis as any).wx; if(wx?.getSystemInfoSync){ const si=wx.getSystemInfoSync();
      this.log('WX-ENV',`platform=${si.platform} model=${si.model} system=${si.system} SDKVersion=${si.SDKVersion} version=${si.version} window=${si.windowWidth}x${si.windowHeight} benchmarkLevel=${si.benchmarkLevel}`);} 
      else this.log('WX-ENV','not-wechat-runtime'); }catch(e){ this.log('WX-ENV',`error ${e}`); }
    this.box('Ground',new Vec3(0,-0.5,0),new Vec3(24,1,18),[110,190,95],GROUND);
    this.box('ObstacleWall',new Vec3(0,1,-2.2),new Vec3(5,2,0.6),[170,120,80],GROUND);
    this.box('EastBlock',new Vec3(4.5,1,3),new Vec3(1,2,5),[150,140,190],GROUND);
    this.box('WestBlock',new Vec3(-4.5,1,3),new Vec3(1,2,5),[150,190,170],GROUND);
    this.box('SouthWall',new Vec3(0,1,8),new Vec3(8,2,0.6),[190,170,120],GROUND);
    const cube=this.box('DynamicCube',new Vec3(-3.5,0.51,-1),new Vec3(1,1,1),
      [230,160,60],PROP,ERigidBodyType.DYNAMIC);
    this.cubeCol=cube.getComponent(BoxCollider)!;
    // sheep physics root (Bullet) + visual root (GLB) separated
    this.physicsRoot=new Node('PhysicsRoot'); this.physicsRoot.layer=Layers.Enum.DEFAULT;
    this.physicsRoot.setPosition(HOME.x,HOME.y,HOME.z); this.node.addChild(this.physicsRoot);
    const cap=this.physicsRoot.addComponent(CapsuleCollider); this.sheepCol=cap;
    cap.radius=0.35; (cap as any).cylinderHeight=0.6;
    const pm=new PhysicsMaterial(); pm.friction=0.8; pm.restitution=0; cap.material=pm;
    this.sheepRb=this.physicsRoot.addComponent(RigidBody);
    this.sheepRb.type=ERigidBodyType.DYNAMIC; this.sheepRb.mass=5;
    this.sheepRb.angularFactor=new Vec3(0,0,0);
    (this.sheepRb as any).linearFactor=new Vec3(1,1,1);
    (this.sheepRb as any).linearDamping=0;
    (this.sheepRb as any).allowSleep=false; (this.sheepRb as any).useCCD=true;
    try{cap.setGroup(SHEEP);cap.setMask(GROUND|PROP);}catch(e){this.log('GM',`${e}`);}
    this.log('GROUP-MASK',`sheep group=${(cap as any).getGroup?.()} mask=${(cap as any).getMask?.()} cube group=${(this.cubeCol as any).getGroup?.()} mask=${(this.cubeCol as any).getMask?.()}`);
    cap.on('onCollisionEnter',(ev:any)=>this.onContactEnter(ev),this);
    cap.on('onCollisionExit',(ev:any)=>this.onContactExit(ev),this);
    this.visualRoot=new Node('VisualRoot'); this.visualRoot.layer=Layers.Enum.DEFAULT;
    this.physicsRoot.addChild(this.visualRoot);
    const ph=new Node('BoxPlaceholder'); ph.layer=Layers.Enum.DEFAULT; this.visualRoot.addChild(ph);
    const phMesh=this.boxMesh(0.7,0.7,0.9);
    if(phMesh){const mr=ph.addComponent(MeshRenderer);mr.mesh=phMesh;
      this.pendingMaterials.push({mr,rgb:[250,246,230],name:'BoxPlaceholder'});}
    ph.setPosition(0,-0.3,0);
    try{ resources.load('sheep/fluffy-sheep-runtime',Prefab,(err,prefab)=>{
      if(err||!prefab){this.log('MODEL',`MODEL-LOAD-FAILED err=${err} placeholder-visible`);return;}
      const inst=instantiate(prefab); inst.name='Skeleton';
      inst.setPosition(0,-0.65,0); inst.setRotationFromEuler(0,180,0); inst.setScale(1,1,1);
      const setL=(n:Node)=>{n.layer=Layers.Enum.DEFAULT;n.children.forEach(setL);}; setL(inst);
      this.visualRoot.addChild(inst); ph.active=false; this.modelLoaded=true;
      const anim=inst.getComponent(SkeletalAnimation)??inst.getComponentInChildren(SkeletalAnimation);
      let idleOk=false; try{idleOk=!!anim?.getState('idle');}catch(e){}
      this.log('MODEL',`MODEL-MOUNTED scale=1 y=-0.65 yaw=180 idleState=${idleOk} visualChildOfPhysicsRoot=true`);
      if(anim&&idleOk){try{anim.play('idle');}catch(e){}}
    });}catch(e){this.log('MODEL',`MODEL-LOAD-THREW ${e}`);}
    // E2 architecture with injected Bullet port
    this.port=new BulletPhysicsPort(this.physicsRoot,this.sheepRb,(t,m)=>this.log(t,m));
    this.system=new MotionSystem({viewport:{w:1280,h:720},physics:this.port});
    this.log('OWNERSHIP','PhysicsRoot writer=Motion/BulletPhysicsPort VisualRoot writer=VisualMount+Facing ActionManager=sole-action-authority Motion=sole-physics-writer');
    const cam=this.node.parent?.getChildByName('Main Camera');
    if(cam){cam.name='CameraRig';cam.layer=Layers.Enum.DEFAULT;
      cam.setPosition(HOME.x,HOME.y+9,HOME.z+11);cam.setRotationFromEuler(-42,0,0);
      const cc=cam.getComponent(Camera);
      if(cc){cc.visibility|=Layers.Enum.DEFAULT;cc.clearFlags=Camera.ClearFlag.SOLID_COLOR;
        cc.color=new Color(135,206,235,255);cc.priority=0;}}
    const ln=new Node('Light');ln.layer=Layers.Enum.DEFAULT;this.node.addChild(ln);
    ln.setRotationFromEuler(-50,-30,0);ln.addComponent(DirectionalLight);
    this.buildUI(); this.registerInput();
    this.log('STANDBY','tap AUTO button (top right) or press T for robot E3-01..15; drag left joystick; JUMP/BURST hold BRACE buttons right; R=full reset B=log; nothing auto-runs');
    if(this.label)this.label.string='STANDBY tap AUTO (top right) for robot test';
  }
  // ---- contact: real Bullet callback -> derived evidence -> ActionManager ----
  private onContactEnter(ev:any){
    const other=ev?.otherCollider?.node?.name??'?';
    const otherPos=ev?.otherCollider?.node?.worldPosition??{x:0,y:0,z:0};
    const am=this.system.am; const qiBefore=am.qi,q12Before=am.q12;
    const {ctx,evidence}=deriveTopHitCtx({mode:am.mode,move:{...am.move},
      displacementSpeed:this.dispSpeed,otherName:other,
      sheepPos:this.port.position,otherPos});
    const r:any=this.system.topHitContact(other,this.nowMs,ctx);
    const rec={seq:++this.contactSeq,type:'enter',other,atMs:this.nowMs,frame:this.frame,
      mode:am.mode,ctx,evidence,result:r,qiBefore,qiAfter:am.qi,q12Before,q12After:am.q12};
    this.contactLog.push(rec);
    this.log('CONTACT-ENTER',`seq=${rec.seq} PhysicsRoot vs ${other} mode=${am.mode} dispSpeed=${this.dispSpeed.toFixed(2)} dot=${evidence.dot.toFixed(2)} ctx={source:${ctx.source},moving:${ctx.moving},validDirection:${ctx.validDirection}} topHit=${JSON.stringify(r)} qi=${qiBefore}->${am.qi} q12=${q12Before}->${am.q12} pos=${this.fmt(this.port.position)}`);
    if(other==='Ground'&&am.mode==='air'){ am.onLand();
      this.log('LAND',`modeAfter=${am.mode} pos=${this.fmt(this.port.position)}`); }
  }
  private onContactExit(ev:any){
    const other=ev?.otherCollider?.node?.name??'?';
    this.system.am.topHitExit(other);
    const rec={seq:++this.contactSeq,type:'exit',other,atMs:this.nowMs,frame:this.frame};
    this.contactLog.push(rec);
    this.log('CONTACT-EXIT',`seq=${rec.seq} PhysicsRoot vs ${other} pos=${this.fmt(this.port.position)}`);
  }
  // ---- UI ----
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
    this.label.color=new Color(20,20,20,255); this.label.string='STANDBY';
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
    mk('AUTO','AUTO',vh/2-60); mk('LOG','LOG',vh/2-150); mk('RESET','RESET',vh/2-240);
    const setL=(n:Node)=>{n.layer=Layers.Enum.UI_2D;n.children.forEach(setL);}; setL(this.canvas);
    const uiCamNode=new Node('UICamera'); uiCamNode.layer=Layers.Enum.UI_2D;
    uiCamNode.setPosition(0,0,100); this.canvas.addChild(uiCamNode);
    const uiCam=uiCamNode.addComponent(Camera);
    uiCam.projection=Camera.ProjectionType.ORTHO; uiCam.visibility=Layers.Enum.UI_2D;
    uiCam.priority=10; uiCam.clearFlags=Camera.ClearFlag.DEPTH_ONLY;
    uiCam.orthoHeight=vh/2; uiCam.near=1; uiCam.far=2000;
    canvasComp.cameraComponent=uiCam;
    this.log('UI-BUILD',`visible=${vw}x${vh} joystickCanvas=(${jp.x.toFixed(0)},${jp.y.toFixed(0)}) buttons=AUTO/LOG/RESET/JUMP/BURST/BRACE`);
  }
  private toCanvas(x:number,y:number){
    const ui=this.canvas?.getComponent(UITransform); if(!ui)return null;
    const p=ui.convertToNodeSpaceAR(new Vec3(x,y,0));
    return Number.isFinite(p.x)&&Number.isFinite(p.y)?{x:p.x,y:p.y}:null;
  }
  // canvas local -> InputCore 1280x720 space (y down from top in layout space)
  private toInput(p:{x:number;y:number}){
    const v=view.getVisibleSize();
    return {x:(p.x+v.width/2)/v.width*1280,y:(v.height/2-p.y)/v.height*720};
  }
  private pointerIds=new Map<string,number>(); private nextPointer=1;
  private pointerBegin(id:string,sx:number,sy:number){
    const p=this.toCanvas(sx,sy); if(!p)return;
    for(const b of this.buttons){
      if(Math.abs(p.x-b.x)<=b.w/2&&Math.abs(p.y-b.y)<=b.h/2){
        this.log('BUTTON',`${b.name} tapped robotRunning=${this.robotRunning}`);
        if(b.name==='AUTO')this.startRobot();
        else if(b.name==='LOG')this.exportLog();
        else if(b.name==='RESET'&&!this.robotRunning)this.doReset('full','button');
        return;
      }
    }
    if(this.robotRunning)return;
    const inp=this.toInput(p); const nid=this.nextPointer++;
    this.pointerIds.set(id,nid);
    const r:any=this.system.touchStart(nid,inp.x,inp.y,this.nowMs);
    this.log('PLAYER-TOUCH',`begin id=${id} input=(${inp.x.toFixed(0)},${inp.y.toFixed(0)}) result=${JSON.stringify(r)}`);
  }
  private pointerMove(id:string,sx:number,sy:number){
    if(this.robotRunning)return; const nid=this.pointerIds.get(id); if(nid===undefined)return;
    const p=this.toCanvas(sx,sy); if(!p)return; const inp=this.toInput(p);
    this.system.touchMove(nid,inp.x,inp.y);
  }
  private pointerEnd(id:string,cancelled:boolean){
    const nid=this.pointerIds.get(id); if(nid===undefined)return;
    this.pointerIds.delete(id);
    if(cancelled)this.system.touchCancel(nid,this.nowMs);
    else this.system.touchEnd(nid,this.nowMs);
  }
  private registerInput(){
    input.on(Input.EventType.KEY_DOWN,(e:EventKeyboard)=>{
      if(e.keyCode===KeyCode.KEY_T)this.startRobot();
      else if(e.keyCode===KeyCode.KEY_B)this.exportLog();
      else if(e.keyCode===KeyCode.KEY_R&&!this.robotRunning)this.doReset('full','key');
    });
    input.on(Input.EventType.TOUCH_START,(e:EventTouch)=>this.pointerBegin('touch'+e.getID(),e.getUILocation().x,e.getUILocation().y));
    input.on(Input.EventType.TOUCH_MOVE,(e:EventTouch)=>this.pointerMove('touch'+e.getID(),e.getUILocation().x,e.getUILocation().y));
    input.on(Input.EventType.TOUCH_END,(e:EventTouch)=>this.pointerEnd('touch'+e.getID(),false));
    input.on(Input.EventType.TOUCH_CANCEL,(e:EventTouch)=>this.pointerEnd('touch'+e.getID(),true));
    input.on(Input.EventType.MOUSE_DOWN,(e:EventMouse)=>{if(e.getButton()===0)this.pointerBegin('mouse',e.getUILocation().x,e.getUILocation().y);});
    input.on(Input.EventType.MOUSE_MOVE,(e:EventMouse)=>this.pointerMove('mouse',e.getUILocation().x,e.getUILocation().y));
    input.on(Input.EventType.MOUSE_UP,(e:EventMouse)=>{if(e.getButton()===0)this.pointerEnd('mouse',false);});
    game.on(Game.EVENT_HIDE,()=>{this.log('LIFECYCLE','EVENT_HIDE input cleared');
      this.system.onFocusLost('hide');});
    game.on(Game.EVENT_SHOW,()=>{this.log('LIFECYCLE',`EVENT_SHOW inputActive=${this.system.input.activeCount} mode=${this.system.am.mode}`);});
  }
  private doReset(type:'local'|'checkpoint'|'full',why:string){
    const am=this.system.am;
    this.log('RESET-BEGIN',`type=${type} why=${why} qi=${am.qi.toFixed(1)} q12=${am.q12} mode=${am.mode} pos=${this.fmt(this.port.position)} world=${JSON.stringify({roads:[...this.system.world.roads],crates:this.system.world.crates,mechanisms:this.system.world.mechanisms,rescue:this.system.world.rescue,progress:this.system.world.progress})}`);
    const r:any=this.system.reset(type);
    this.log('RESET-END',`type=${type} result=${JSON.stringify(r)} qi=${am.qi.toFixed(1)} q12=${am.q12} mode=${am.mode} pos=${this.fmt(this.port.position)} vel=${this.fmt(this.port.velocity)} inputActive=${this.system.input.activeCount}`);
    return r;
  }
  private async exportLog(){
    this.exportCount++;
    let sha='UNAVAILABLE';
    try{ const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(this.logs.join('\n')));
      sha=[...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join(''); }catch(e){}
    this.log('EXPORT',`count=${this.exportCount} lines=${this.logs.length} logSha256=${sha} screenshotFile=motion-e3-${this.runId}.png screenshotSha256=see-download`);
    const text=this.logs.join('\n');
    try{ const wx:any=(globalThis as any).wx;
      if(wx?.setClipboardData){ const key=this.logs.filter(l=>/ENV|WX-ENV|CASE-|AUTO-DONE|ASSERT|CONTACT|RESET|LIFECYCLE|ACTION|EXPORT/.test(l));
        const summary=[`E4-LOG-SUMMARY runId=${this.runId} rawLines=${this.logs.length} rawChars=${text.length} keyLines=${key.length}`,...key].join('\n');
        try{ wx.setStorageSync('e4-log-'+this.runId,summary); }catch(e){}
        wx.setClipboardData({data:summary,success:()=>this.log('EXPORT','wx clipboard summary ok chars='+summary.length),fail:(e:any)=>this.log('EXPORT','wx clipboard failed '+JSON.stringify(e))});
        return; } }catch(e){ this.log('EXPORT',`wx export failed ${e}`); }
    try{ const blob=new Blob([text],{type:'text/plain;charset=utf-8'});
      const a=document.createElement('a');a.href=URL.createObjectURL(blob);
      a.download=`motion-e3-log-${this.runId}.txt`;a.click();URL.revokeObjectURL(a.href);
    }catch(e){this.log('EXPORT',`download failed ${e}`);}
    try{ const cv=document.querySelector('canvas') as any;
      if(cv?.toDataURL){const a=document.createElement('a');
        a.href=cv.toDataURL('image/png');a.download=`motion-e3-${this.runId}.png`;a.click();}
    }catch(e){this.log('EXPORT',`screenshot failed ${e}`);}
  }
  // ---- robot ----
  private waitFrames(n:number){return new Promise<void>(res=>{
    const target=this.frame+n;
    this.waiters.push({pred:()=>this.frame>=target,resolve:res,deadline:target+600});});}
  private waitUntil(pred:()=>boolean,timeoutFrames:number){
    return new Promise<boolean>(res=>{
      const deadline=this.frame+timeoutFrames;
      const check=()=>{ if(pred())res(true); else if(this.frame>=deadline)res(false);
        else this.waiters.push({pred:()=>pred()||this.frame>=deadline,resolve:check,deadline:deadline+60}); };
      check();
    });
  }
  private beginCase(id:string){this.caseAsserts=[];
    this.log('CASE-BEGIN',`${id} qi=${this.system.am.qi.toFixed(1)} q12=${this.system.am.q12} mode=${this.system.am.mode} pos=${this.fmt(this.port.position)}`);}
  private assert(ok:boolean,detail:string){this.caseAsserts.push({ok,detail});
    this.log('ASSERT',`${ok?'PASS':'FAIL'} ${detail}`);}
  private endCase(id:string){
    const summary=summarizeCase(id,this.caseAsserts);
    const ok=summary.status==='PASS';
    this.results.push(summary);
    this.log('CASE-END',`${id} ${ok?'PASS':'FAIL'} asserts=${this.caseAsserts.length} qi=${this.system.am.qi.toFixed(1)} q12=${this.system.am.q12} mode=${this.system.am.mode} pos=${this.fmt(this.port.position)}`);
    if(this.label)this.label.string=`ROBOT ${id} ${ok?'PASS':'FAIL'} (${this.results.length}/15)`;
  }
  private joyCenter(){const c=STANDARD_LAYOUT.joystick;return{x:c.x*1280,y:c.y*720};}
  private btnCenter(id:'jump'|'burst'|'brace'){const c=STANDARD_LAYOUT[id];return{x:c.x*1280,y:c.y*720};}
  private robotJoy(dx:number,dy:number){
    const c=this.joyCenter();
    if(dx===0&&dy===0){const r=this.system.touchEnd(101,this.nowMs);
      this.log('ROBOT-INPUT',`joystick release result=${JSON.stringify(r)}`);return;}
    if(this.system.input.ownerOf('joystick')===null){
      const r=this.system.touchStart(101,c.x,c.y,this.nowMs);
      this.log('ROBOT-INPUT',`joystick begin result=${JSON.stringify(r)}`);}
    const r=this.system.touchMove(101,c.x+dx*90,c.y+dy*90);
    this.log('ROBOT-INPUT',`joystick vector=(${dx.toFixed(2)},${dy.toFixed(2)}) result=${JSON.stringify(r)} amMove=(${this.system.am.move.x.toFixed(2)},${this.system.am.move.y.toFixed(2)}) mode=${this.system.am.mode}`);
  }
  private robotTap(id:'jump'|'burst'|'brace',touchId:number){
    const c=this.btnCenter(id);
    const r:any=this.system.touchStart(touchId,c.x,c.y,this.nowMs);
    this.log('ROBOT-INPUT',`tap ${id} result=${JSON.stringify(r)} mode=${this.system.am.mode} qi=${this.system.am.qi.toFixed(1)}`);
    if(id!=='brace')this.system.touchEnd(touchId,this.nowMs);
    return r;
  }
  private robotReleaseBrace(){const r=this.system.touchEnd(102,this.nowMs);
    this.log('ROBOT-INPUT',`brace release result=${JSON.stringify(r)}`);}
  private pos(){return{...this.port.syncPosition()};}
  private vel(){this.port.syncPosition();return{...this.port.velocity};}
  private async settle(n=25){await this.waitFrames(n);}
  private async resetSettle(type:'local'|'checkpoint'|'full',why:string){
    const r=this.doReset(type,why); await this.settle(25); return r; }
  private contactSince(seq:number,name:string,type='enter'){
    return this.contactLog.find(c=>c.seq>seq&&c.other===name&&c.type===type); }
  private startRobot(){
    if(this.robotRunning){this.log('ROBOT','already running');return;}
    this.robotRunning=true; this.robotDone=false; this.results=[];
    this.log('ROBOT-BEGIN',`cases=${E3_CASES.join(',')} inputPath=InputCore->ActionManager->Motion->BulletPhysicsPort directPhysicsRootMove=false`);
    if(this.label)this.label.string='ROBOT RUNNING...';
    this.runRobot().catch(e=>{this.log('ROBOT-FAIL',`err=${e} stack=${(e as any)?.stack??'n/a'}`);})
      .finally(async()=>{ this.robotRunning=false; this.robotDone=true;
        for(const id of E3_CASES)if(!this.results.find(r=>r.id===id))
          this.results.push({id,status:'BLOCKED',detail:'not executed'});
        const s=evaluateAutoDone(this.results);
        this.log('AUTO-DONE',`${s.verdict} total=${s.total} pass=${s.pass} fail=${s.fail} blocked=${s.blocked} missing=${s.missing.join(',')||'none'} results=${this.results.map(r=>r.id+':'+r.status).join(' ')}`);
        if(this.label)this.label.string=`AUTO-DONE ${s.verdict} ${s.pass}/15 tap LOG`;
        await this.exportLog();
      });
  }
  private async runRobot(){
    const am=this.system.am; const ps:any=PhysicsSystem.instance;
    // E3-01 identity / Bullet + fixed step + group/mask (FIX-002:
    // whole-case summary gate; any E3-01 assert FAIL blocks 02-15)
    const gate=runE301GateSequence({creatorVersion:VERSION,
      physicsWorldName:ps?.physicsWorld?.constructor?.name,
      bulletConstantPresent:(PhysicsSystem as any).PHYSICS_BULLET!==undefined,
      fixedTimeStep:ps?.fixedTimeStep,autoSimulation:ps?.autoSimulation,
      gravityY:ps?.gravity?.y,
      sheepGroup:(this.sheepCol as any).getGroup?.(),
      sheepMask:(this.sheepCol as any).getMask?.(),
      expectedSheepGroup:SHEEP,expectedSheepMask:GROUND|PROP},{
      begin:id=>this.beginCase(id),
      assert:(ok,detail)=>this.assert(ok,detail),
      end:id=>this.endCase(id),
      results:()=>this.results,
      recordBlocked:(id,detail)=>this.results.push({id,status:'BLOCKED',detail}),
      log:(tag,msg)=>this.log(tag,msg)});
    if(!gate.proceed)return;
    // E3-02/03 settle + ground
    await this.settle(40);
    this.beginCase('E3-02');
    const f0=this.frame,p0=this.pos();
    await this.settle(30);
    this.assert(this.frame-f0>=30&&this.system.stepCount>0,`framesAdvanced=${this.frame-f0} motionSteps=${this.system.stepCount}`);
    this.assert(Number.isFinite(p0.y)&&Math.abs(this.pos().y-p0.y)<0.05,`settledY=${p0.y.toFixed(2)}->${this.pos().y.toFixed(2)}`);
    this.endCase('E3-02');
    this.beginCase('E3-03');
    const groundEnter=this.contactLog.find(c=>c.other==='Ground'&&c.type==='enter');
    this.assert(!!groundEnter,`groundContactEnterSeq=${groundEnter?.seq??'none'}`);
    this.assert(this.pos().y>0.45&&this.pos().y<0.85,`restY=${this.pos().y.toFixed(2)} expected~0.65`);
    this.assert(Math.abs(this.vel().y)<0.3,`restVy=${this.vel().y.toFixed(2)}`);
    this.endCase('E3-03');
    // E3-04 four dirs + diagonal
    this.beginCase('E3-04');
    const dirs:[string,number,number][]=[['east',1,0],['west',-1,0],['north',0,-1],['south',0,1],['diagNE',0.707,-0.707]];
    for(const [name,dx,dy] of dirs){
      await this.resetSettle('local','E3-04-'+name);
      const start=this.pos(); let maxSpeed=0;
      this.robotJoy(dx,dy);
      const moved=await this.waitUntil(()=>{
        const v=this.vel(); maxSpeed=Math.max(maxSpeed,Math.hypot(v.x,v.z));
        const p=this.pos(); return (p.x-start.x)*dx+(p.z-start.z)*dy>0.8;},90);
      const atRelease=this.pos(); this.robotJoy(0,0); await this.settle(30);
      const drift=Math.hypot(this.pos().x-atRelease.x,this.pos().z-atRelease.z);
      this.assert(moved&&maxSpeed>2.0&&maxSpeed<3.8&&drift<0.1,
        `${name} moved=${moved} maxSpeed=${maxSpeed.toFixed(2)} driftAfterRelease=${drift.toFixed(3)} from=${this.fmt(start)} to=${this.fmt(this.pos())}`);
    }
    this.endCase('E3-04');
    // E3-05 wall
    this.beginCase('E3-05');
    await this.resetSettle('local','E3-05');
    const seqBeforeWall=this.contactSeq; const qiBeforeWall=am.qi;
    this.robotJoy(0,-1);
    const hitWall=await this.waitUntil(()=>!!this.contactSince(seqBeforeWall,'ObstacleWall'),180);
    await this.settle(30); const zPush=this.pos().z; this.robotJoy(0,0); await this.settle(20);
    this.assert(hitWall,`obstacleWallContact=${hitWall} qi ${qiBeforeWall.toFixed(1)}->${am.qi.toFixed(1)}`);
    this.assert(zPush>-1.8&&zPush<-1.2,`wallStopZ=${zPush.toFixed(2)} face=-1.9 radius=0.35 noPenetration=${zPush>-1.8}`);
    this.endCase('E3-05');
    // E3-06 jump
    this.beginCase('E3-06');
    await this.resetSettle('local','E3-06');
    const qiBeforeJump=am.qi; const jumpImp0=this.port.impulseCounts.jump;
    let maxY=this.pos().y;
    const jr=this.robotTap('jump',103);
    const landed=await this.waitUntil(()=>{maxY=Math.max(maxY,this.pos().y);
      return am.mode!=='air'&&this.frame>0&&maxY>1.2;},240);
    await this.settle(20);
    this.assert(jr?.action?.ok===true&&maxY>1.4,`jumpAccepted=${jr?.action?.ok} maxY=${maxY.toFixed(2)}`);
    this.assert(landed&&(am.mode==='idle'||am.mode==='move'),`landed=${landed} modeAfter=${am.mode} restY=${this.pos().y.toFixed(2)}`);
    this.assert(this.port.impulseCounts.jump===jumpImp0+1&&am.qi===qiBeforeJump,
      `jumpImpulses=${jumpImp0}->${this.port.impulseCounts.jump} qiUnchanged=${am.qi===qiBeforeJump}`);
    this.endCase('E3-06');
    // E3-09 topHit east wall: valid +8, persist no double, cooldown reject, after 650 valid
    this.beginCase('E3-09');
    await this.resetSettle('local','E3-09');
    const qi0=am.qi,q120=am.q12; let seqMark=this.contactSeq;
    this.robotJoy(1,0);
    const hit1=await this.waitUntil(()=>!!this.contactSince(seqMark,'EastBlock'),240);
    const c1=this.contactSince(seqMark,'EastBlock');
    this.assert(hit1&&c1?.result?.ok===true&&am.qi===qi0+8&&am.q12===q120+1,
      `firstHit=${hit1} result=${JSON.stringify(c1?.result)} qi ${qi0}->${am.qi} q12 ${q120}->${am.q12}`);
    await this.settle(12);
    this.assert(am.qi===qi0+8&&am.q12===q120+1,`persistPushNoDouble qi=${am.qi} q12=${am.q12}`);
    // quick exit + re-enter inside 650ms cooldown
    seqMark=this.contactSeq; this.robotJoy(-1,0); await this.waitFrames(6);
    this.robotJoy(1,0);
    const hit2=await this.waitUntil(()=>!!this.contactSince(seqMark,'EastBlock'),90);
    const c2=this.contactSince(seqMark,'EastBlock');
    const elapsed2=c2?c2.atMs-(c1?.atMs??0):-1;
    this.assert(hit2&&elapsed2<650&&c2?.result?.ok===false&&am.qi===qi0+8&&am.q12===q120+1,
      `cooldownReenter hit=${hit2} elapsedMs=${elapsed2.toFixed(0)} result=${JSON.stringify(c2?.result)} qi=${am.qi}`);
    // exit, wait past cooldown, re-enter valid
    seqMark=this.contactSeq; this.robotJoy(-1,0); await this.waitFrames(12); this.robotJoy(0,0);
    await this.waitUntil(()=>this.nowMs-(c1?.atMs??0)>850,120);
    this.robotJoy(1,0);
    const hit3=await this.waitUntil(()=>!!this.contactSince(seqMark,'EastBlock'),180);
    const c3=this.contactSince(seqMark,'EastBlock');
    this.assert(hit3&&c3?.result?.ok===true&&am.qi===qi0+16&&am.q12===q120+2,
      `afterCooldownHit=${hit3} result=${JSON.stringify(c3?.result)} qi ${qi0}->${am.qi} q12 ${q120}->${am.q12}`);
    const groundInvalid=this.contactLog.find(c=>c.other==='Ground'&&c.result?.ok===false);
    this.assert(!!groundInvalid,`invalidGroundContactRejected seq=${groundInvalid?.seq} result=${JSON.stringify(groundInvalid?.result)}`);
    this.robotJoy(0,0); await this.settle(20);
    this.endCase('E3-09');
    // move west to burst lane, save checkpoint (qi>=40 after two topHits+wall)
    this.robotJoy(-1,0);
    await this.waitUntil(()=>this.pos().x<=0.5,240);
    this.robotJoy(0,0); await this.settle(20);
    const cp=this.system.saveCheckpoint();
    this.log('CHECKPOINT-SAVE',`qi=${cp.qi} q12=${cp.q12} pos=${this.fmt(cp.position)}`);
    // E3-07 burst open lane
    this.beginCase('E3-07');
    const qiB=am.qi; const burstImp0=this.port.impulseCounts.burst;
    const startB=this.pos(); let maxSpeedB=0; const modesSeen=new Set<string>();
    this.robotJoy(1,0); await this.waitFrames(3);
    const br=this.robotTap('burst',104); this.robotJoy(0,0);
    const burstDone=await this.waitUntil(()=>{modesSeen.add(am.mode);
      const v=this.vel(); maxSpeedB=Math.max(maxSpeedB,Math.hypot(v.x,v.z));
      return modesSeen.has('burst')&&modesSeen.has('recover')&&am.mode!=='burst'&&am.mode!=='recover';},240);
    await this.settle(20);
    const dxB=this.pos().x-startB.x;
    this.assert(br?.action?.ok===true&&am.qi===qiB-40,`burstAccepted=${br?.action?.ok} qi ${qiB}->${am.qi}`);
    this.assert(burstDone&&dxB>1.6&&maxSpeedB>6,`burstDone=${burstDone} dx=${dxB.toFixed(2)} maxSpeed=${maxSpeedB.toFixed(2)} modes=${[...modesSeen].join(',')}`);
    this.assert(this.port.impulseCounts.burst===burstImp0+1,
      `burstImpulseOnce ${burstImp0}->${this.port.impulseCounts.burst}`);
    this.endCase('E3-07');
    // checkpoint restore qi, then E3-10+11 burst into wall + jump arbitration
    await this.resetSettle('checkpoint','E3-10-restore-qi');
    this.beginCase('E3-10');
    this.robotJoy(1,0);
    await this.waitUntil(()=>this.pos().x>=2.6,240);
    this.robotJoy(0,0); await this.settle(15);
    const qi10=am.qi,q1210=am.q12; seqMark=this.contactSeq;
    this.robotJoy(1,0); await this.waitFrames(3);
    const br2=this.robotTap('burst',104);
    const jumpCountBefore=am.jumpCount;
    await this.waitFrames(4);
    const jrBurst=this.robotTap('jump',103); // E3-11 evidence
    const hitBurst=await this.waitUntil(()=>!!this.contactSince(seqMark,'EastBlock'),180);
    const cB=this.contactSince(seqMark,'EastBlock');
    await this.waitUntil(()=>am.mode!=='burst'&&am.mode!=='recover',240);
    this.robotJoy(0,0); await this.settle(20);
    this.assert(br2?.action?.ok===true&&hitBurst&&cB?.ctx?.source==='burst'&&cB?.result?.ok===false,
      `burstWallContact=${hitBurst} ctxSource=${cB?.ctx?.source} result=${JSON.stringify(cB?.result)}`);
    this.assert(am.qi===qi10-40&&am.q12===q1210,
      `noRefund qi ${qi10}->${am.qi} (cost40 only) q12 ${q1210}->${am.q12}`);
    this.endCase('E3-10');
    this.beginCase('E3-11');
    this.assert(jrBurst?.action?.ok===false&&jrBurst?.action?.reason==='burst-active',
      `jumpDuringBurst result=${JSON.stringify(jrBurst?.action)}`);
    this.assert(am.jumpCount===jumpCountBefore&&am.mode!=='air',
      `noQueuedJump jumpCount=${jumpCountBefore}->${am.jumpCount} modeAfter=${am.mode}`);
    this.endCase('E3-11');
    // E3-08 brace (checkpoint restore qi first)
    await this.resetSettle('checkpoint','E3-08-restore');
    this.beginCase('E3-08');
    const qi8=am.qi; const speedsBrace:number[]=[];
    this.robotTap('brace',102); this.robotJoy(1,0);
    for(let i=0;i<36;i++){await this.waitFrames(1);
      const v=this.vel(); speedsBrace.push(Math.hypot(v.x,v.z));}
    const braceSpeed=median(speedsBrace.slice(10));
    const qiAfterBrace=am.qi;
    this.robotReleaseBrace();
    let speedAfter=0;
    await this.waitUntil(()=>{const v=this.vel();
      speedAfter=Math.max(speedAfter,Math.hypot(v.x,v.z));return speedAfter>2.5;},60);
    this.robotJoy(0,0); await this.settle(20);
    this.assert(braceSpeed>0.7&&braceSpeed<1.6,`braceSpeedMedian=${braceSpeed.toFixed(2)} expected~1.12`);
    this.assert(qi8-qiAfterBrace>3&&qi8-qiAfterBrace<9,
      `braceDrain qi ${qi8.toFixed(1)}->${qiAfterBrace.toFixed(1)} over~0.6s expected~6`);
    this.assert(speedAfter>2.5,`speedAfterRelease=${speedAfter.toFixed(2)}`);
    this.endCase('E3-08');
    // E3-12 three resets
    this.beginCase('E3-12');
    // local: qi/q12 kept, pos safePoint, softlock crate -> safe
    this.system.world.crates={c1:'softlock'};
    const qiL=am.qi,q12L=am.q12;
    await this.resetSettle('local','E3-12-local');
    this.assert(am.qi===qiL&&am.q12===q12L&&Math.abs(this.pos().x)<0.15&&Math.abs(this.pos().z-3)<0.15
      &&this.system.world.crates.c1==='safe',
      `local qi=${am.qi.toFixed(1)} q12=${am.q12} pos=${this.fmt(this.pos())} crate=${this.system.world.crates.c1}`);
    // checkpoint fixture save -> mutate -> restore
    this.system.world.roads=new Set(['road-a']);
    this.system.world.crates={c1:'moved'}; this.system.world.mechanisms={gate:'open'};
    this.system.world.rescue='done'; this.system.world.progress=3;
    const cp2=this.system.saveCheckpoint();
    this.log('CHECKPOINT-SAVE',`fixture qi=${cp2.qi} q12=${cp2.q12} pos=${this.fmt(cp2.position)} roads=${cp2.roads} rescue=${cp2.rescue} progress=${cp2.progress}`);
    this.system.world.roads=new Set(); this.system.world.crates={c1:'initial'};
    this.system.world.mechanisms={gate:'closed'}; this.system.world.rescue='pending';
    this.system.world.progress=1;
    this.robotJoy(1,0); await this.waitFrames(30); this.robotJoy(0,0);
    await this.resetSettle('checkpoint','E3-12-checkpoint');
    const w=this.system.world;
    this.assert(am.qi===cp2.qi&&am.q12===cp2.q12&&w.roads.has('road-a')&&w.crates.c1==='moved'
      &&w.mechanisms.gate==='open'&&w.rescue==='done'&&w.progress===3
      &&Math.abs(this.pos().x-cp2.position.x)<0.2&&Math.abs(this.pos().z-cp2.position.z)<0.2,
      `checkpointRestore qi=${am.qi} q12=${am.q12} roads=${[...w.roads]} crate=${w.crates.c1} gate=${w.mechanisms.gate} rescue=${w.rescue} progress=${w.progress} pos=${this.fmt(this.pos())}`);
    // full
    await this.resetSettle('full','E3-12-full');
    this.assert(am.qi===30&&am.q12===0&&w.roads.size===0&&w.crates.c1==='initial'
      &&w.mechanisms.gate==='closed'&&w.rescue==='pending'&&w.progress===1
      &&Math.abs(this.pos().x)<0.15&&Math.abs(this.pos().z-3)<0.15,
      `full qi=${am.qi} q12=${am.q12} roads=${w.roads.size} crate=${w.crates.c1} gate=${w.mechanisms.gate} rescue=${w.rescue} progress=${w.progress} pos=${this.fmt(this.pos())}`);
    this.endCase('E3-12');
    // E3-13 reset physical state + move again
    this.beginCase('E3-13');
    const v13=this.vel();
    this.assert(Math.hypot(v13.x,v13.z)<0.2&&this.system.input.activeCount===0
      &&am.move.x===0&&am.move.y===0&&am.mode==='idle',
      `afterFullReset vel=${this.fmt(v13)} inputActive=${this.system.input.activeCount} amMove=(${am.move.x},${am.move.y}) mode=${am.mode}`);
    const start13=this.pos(); this.robotJoy(1,0);
    const moved13=await this.waitUntil(()=>this.pos().x-start13.x>0.6,90);
    this.robotJoy(0,0); await this.settle(20);
    this.assert(moved13,`moveAfterReset dx=${(this.pos().x-start13.x).toFixed(2)}`);
    this.endCase('E3-13');
    // E3-14 safeStop invalid snapshot
    this.beginCase('E3-14');
    const qi14=am.qi,q1214=am.q12,pos14=this.pos();
    this.system.checkpoint={version:2,qi:'bad'}; // fixture: invalid snapshot
    const r14=this.doReset('checkpoint','E3-14-corrupt-fixture');
    await this.settle(15);
    const jr14=this.robotTap('jump',103);
    this.robotJoy(1,0); await this.waitFrames(30); this.robotJoy(0,0);
    const drift14=Math.hypot(this.pos().x-pos14.x,this.pos().z-pos14.z);
    this.assert(r14?.ok===false&&am.mode==='safeStop',`resetResult=${JSON.stringify(r14)} mode=${am.mode}`);
    this.assert(jr14?.action?.ok===false&&drift14<0.08&&am.qi===qi14&&am.q12===q1214,
      `safeStopRejects jump=${JSON.stringify(jr14?.action)} drift=${drift14.toFixed(3)} qi=${am.qi} q12=${am.q12}`);
    await this.resetSettle('full','E3-14-recover');
    this.assert(am.mode==='idle',`recoveredByFullReset mode=${am.mode} qi=${am.qi}`);
    this.endCase('E3-14');
    // E3-15 single writer
    this.beginCase('E3-15');
    const sources=new Set(this.port.writeLog.map((w:any)=>w.source));
    const sig=this.system.visualSignal();
    this.assert(this.port.writeLog.length>100&&sources.size===1&&sources.has('Motion')
      &&this.port.violations===0,
      `writeLog=${this.port.writeLog.length} sources=${[...sources].join(',')} violations=${this.port.violations}`);
    this.assert(!!sig&&typeof sig.qi==='number',`visualSignalReadOnly=${JSON.stringify(sig)}`);
    this.endCase('E3-15');
  }
  update(dt:number){
    try{this.updateInner(dt);}
    catch(e){this.log('UPDATE-FAIL',`err=${e} stack=${(e as any)?.stack??'n/a'}`);}
  }
  private updateInner(dt:number){
    if(!this.system||!this.port)return;
    const dtMs=Math.min(Math.max(dt*1000,1),50);
    this.nowMs+=dtMs; this.frame++;
    this.port.syncPosition();
    const p=this.port.position;
    this.dispSpeed=Math.hypot(p.x-this.prevPos.x,p.z-this.prevPos.z)/(dtMs/1000);
    this.prevPos={...p};
    this.system.step(dtMs,this.nowMs);
    if(this.robotRunning){
      const v=this.port.velocity;
      this.log('STEP',`step=${this.system.stepCount} pos=${this.fmt(p)} vel=${this.fmt(v)} mode=${this.system.am.mode} qi=${this.system.am.qi.toFixed(1)} q12=${this.system.am.q12} move=(${this.system.am.move.x.toFixed(2)},${this.system.am.move.y.toFixed(2)})`);
    }
    // visual facing + camera follow (visual only, never physics root)
    const mv=this.system.am.move;
    if(mv.x!==0||mv.y!==0){
      const target=(Math.atan2(mv.x,mv.y)*180/Math.PI+180+360)%360;
      const diff=((target-this.visualYaw+540)%360)-180;
      this.visualYaw+=diff*Math.min(1,dt*10);
      this.visualRoot.setRotationFromEuler(0,this.visualYaw,0);
    }
    const cam=this.node.parent?.getChildByName('CameraRig');
    if(cam){const cur=cam.worldPosition;const f=Math.min(1,dt*8);
      cam.setWorldPosition(cur.x+(p.x-cur.x)*f,cur.y+(p.y+9-cur.y)*f,cur.z+(p.z+11-cur.z)*f);}
    if(this.knob){const v=view.getVisibleSize();const c=STANDARD_LAYOUT.joystick;
      this.knob.setPosition((c.x-0.5)*v.width+this.system.input.vector.x*70,
        (0.5-c.y)*v.height-this.system.input.vector.y*70,0);}
    if(this.pendingMaterials.length&&this.frame%30===0)this.applyPendingMaterials();
    if(this.label&&!this.robotRunning&&!this.robotDone)
      this.label.string=`STANDBY tap AUTO | mode=${this.system.am.mode} qi=${this.system.am.qi.toFixed(0)} pos=${this.fmt(p)}`;
    const ready=this.waiters.filter(w=>w.pred()||this.frame>w.deadline);
    this.waiters=this.waiters.filter(w=>!ready.includes(w));
    ready.forEach(w=>w.resolve());
  }
}
