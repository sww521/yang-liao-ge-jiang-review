// Production assembly (R2): unique MotionSystem/ActionManager/InputAdapter.
// No test controller/robot/log-export/test-config in production entry.
import { _decorator, Component, Node, Vec3, RigidBody, BoxCollider,
  CapsuleCollider, PhysicsSystem, ERigidBodyType, Label, Canvas,
  DirectionalLight, MeshRenderer, utils, Material, Color, input, Input,
  KeyCode, VERSION, PhysicsMaterial, Graphics, UITransform, game, Game, Camera, Layers, view } from 'cc';
import { MotionSystem } from './MotionSystem';
import { STANDARD_LAYOUT } from './LayoutCore';
import { BulletPhysicsPort } from './BulletPhysicsPort';
import { ProductionInputAdapter, keyVector } from './ProductionInputAdapter';
import { createProductionConfig, requireTopHitConfig } from '../production/ProductionConfig';
const { ccclass } = _decorator;
const GROUND=1, SHEEP=2, PROP=4;
const HOME={x:0,y:0.66,z:3};
@ccclass('ProductionAssembly')
export class ProductionAssembly extends Component {
  private runId='D1-'+new Date().toISOString().replace(/[-:T]/g,'').slice(0,14);
  private nowMs=0; private frame=0;
  private log=(tag:string,msg:string)=>{console.log(`[${this.runId}] [${tag}] t=${Math.round(this.nowMs)}ms ${msg}`);};
  private system!:MotionSystem; private port!:BulletPhysicsPort;
  private adapter!:ProductionInputAdapter;
  private physicsRoot!:Node; private visualRoot!:Node; private sheepRb!:RigidBody;
  private label!:Label; private canvas!:Node; private knob!:Node;
  private buttons:{name:string;x:number;y:number;w:number;h:number}[]=[];
  private pendingMaterials:{mr:MeshRenderer;rgb:number[];name:string}[]=[];
  private materialApplied=false;
  private visualYaw=180; private lastUiTap={name:'',at:-1e9}; private amRef:any=null;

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
    return n;
  }
  onLoad(){ try{this.onLoadInner();}
    catch(e){ this.log('ONLOAD-FAIL',`err=${e} stack=${(e as any)?.stack??'n/a'}`); this.setLabel('FAILED '+(e as any)?.message); } }
  private onLoadInner(){
    const ps:any=PhysicsSystem.instance;
    if(ps){ ps.enable=true; ps.gravity=new Vec3(0,-10,0); ps.fixedTimeStep=1/60;
      ps.autoSimulation=true; }
    this.log('ENV',`runId=${this.runId} engineVersion=${VERSION} scene=Integration physicsWorld=${ps?.physicsWorld?.constructor?.name} fixedTimeStep=${ps?.fixedTimeStep}`);
    this.box('Ground',new Vec3(0,-0.5,0),new Vec3(24,1,18),[110,190,95],GROUND);
    this.box('ObstacleWall',new Vec3(0,1,-2.2),new Vec3(5,2,0.6),[170,120,80],GROUND);
    this.box('EastBlock',new Vec3(4.5,1,3),new Vec3(1,2,5),[150,140,190],GROUND);
    this.box('WestBlock',new Vec3(-4.5,1,3),new Vec3(1,2,5),[150,190,170],GROUND);
    this.box('SouthWall',new Vec3(0,1,8),new Vec3(8,2,0.6),[190,170,120],GROUND);
    this.box('DynamicCube',new Vec3(-3.5,0.51,-1),new Vec3(1,1,1),
      [230,160,60],PROP,ERigidBodyType.DYNAMIC);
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
    try{cap.setGroup(SHEEP);cap.setMask(GROUND|PROP);}catch(e){this.log('GM',`${e}`);}
    cap.on('onCollisionEnter',(ev:any)=>this.onContactEnter(ev),this);
    cap.on('onCollisionExit',(ev:any)=>this.onContactExit(ev),this);
    this.visualRoot=new Node('VisualRoot'); this.visualRoot.layer=Layers.Enum.DEFAULT;
    this.physicsRoot.addChild(this.visualRoot);
    const ph=new Node('BoxPlaceholder'); ph.layer=Layers.Enum.DEFAULT; this.visualRoot.addChild(ph);
    const phMesh=this.boxMesh(0.7,0.7,0.9);
    if(phMesh){const mr=ph.addComponent(MeshRenderer);mr.mesh=phMesh;
      this.pendingMaterials.push({mr,rgb:[250,246,230],name:'BoxPlaceholder'});}
    ph.setPosition(0,-0.3,0);
    this.log('MODEL','placeholder-visible (formal sheep asset pending)');
    // unique instance chain: controller -> MotionSystem -> MotionSystem.am
    this.port=new BulletPhysicsPort(this.physicsRoot,this.sheepRb,this.log);
    const cfg=createProductionConfig({source:'production',version:'step5-1',
      topHit:{cooldownMs:650,gains:[8],qiCap:100,minDirDot:0}});
    const th=requireTopHitConfig(cfg);
    this.system=new MotionSystem({viewport:{w:1280,h:720},physics:this.port,
      actionParams:{qiMax:th.qiCap,qiInitial:30,topHitGain:th.gains[0],burstCost:40,
        braceDrainPerSec:10,cooldownMs:th.cooldownMs,burstMs:320,recoverMs:400,
        moveSpeed:3.2,jumpVel:6.5,burstSpeed:8}});
    this.adapter=new ProductionInputAdapter(this.log,{
      onUiTap:(x,y)=>this.uiTap(x,y),
      onKey:(code,down)=>this.onKey(code,down),
      toInput:(x,y)=>this.toInput(x,y),
      nowMs:()=>this.nowMs,
    });
    this.adapter.bind(this.system); this.amRef=this.system.am;
    const cam=this.node.parent?.getChildByName('Main Camera');
    if(cam){cam.name='CameraRig';cam.layer=Layers.Enum.DEFAULT;
      cam.setPosition(HOME.x,HOME.y+9,HOME.z+11);cam.setRotationFromEuler(-42,0,0);
      const cc=cam.getComponent(Camera);
      if(cc){cc.visibility|=Layers.Enum.DEFAULT;cc.clearFlags=Camera.ClearFlag.SOLID_COLOR;
        cc.color=new Color(135,206,235,255);cc.priority=0;}}
    const ln=new Node('Light');ln.layer=Layers.Enum.DEFAULT;this.node.addChild(ln);
    ln.setRotationFromEuler(-50,-30,0);ln.addComponent(DirectionalLight);
    this.buildUI();
    this.adapter.attach(input as any,game as any,{
      TOUCH_START:Input.EventType.TOUCH_START,TOUCH_MOVE:Input.EventType.TOUCH_MOVE,
      TOUCH_END:Input.EventType.TOUCH_END,TOUCH_CANCEL:Input.EventType.TOUCH_CANCEL,
      MOUSE_DOWN:Input.EventType.MOUSE_DOWN,MOUSE_MOVE:Input.EventType.MOUSE_MOVE,
      MOUSE_UP:Input.EventType.MOUSE_UP,KEY_DOWN:Input.EventType.KEY_DOWN,KEY_UP:Input.EventType.KEY_UP,
      EVENT_HIDE:Game.EVENT_HIDE,EVENT_SHOW:Game.EVENT_SHOW});
    this.finishReady();
  }
  private identityOk():boolean{
    const ok=this.adapter.boundSystem===this.system
      &&this.amRef!==null&&this.system.am===this.amRef;
    this.log('IDENTITY',`adapterSystem===controllerSystem=${this.adapter.boundSystem===this.system} amStableSinceCreate=${this.system.am===this.amRef}`);
    return ok;
  }
  private finishReady(){
    if(!this.identityOk())throw new Error('identity check failed');
    this.adapter.ready=true;
    this.setLabel('READY D1 WASD move SPACE jump SHIFT burst F brace R reset');
    this.log('READY',`qi=${this.system.am.qi} mode=${this.system.am.mode}`);
  }
  doReset(why:string){
    if(!this.adapter.ready){this.log('RESET-REJECT','not-ready');return;}
    this.adapter.ready=false; this.adapter.epoch++;
    try{this.doResetInner(why);}finally{this.adapter.ready=true;}
  }
  private doResetInner(why:string){
    this.adapter.clearTouches();
    const am=this.system.am;
    this.log('RESET-BEGIN',`why=${why} qi=${am.qi} mode=${am.mode} touches=${this.system.input.activeCount}`);
    const r:any=this.system.reset('full');
    this.visualYaw=0; this.visualRoot?.setRotationFromEuler(0,0,0);
    this.adapter.lastMoveDir={x:0,y:-1}; this.keysDown.clear(); this.kbJoyActive=false;
    this.log('RESET-END',`result=${JSON.stringify(r)} qi=${am.qi} mode=${am.mode} vel=${JSON.stringify(this.port.velocity)} touches=${this.system.input.activeCount}`);
    if(!r.ok)throw new Error('reset failed');
    this.log('READY',`after-reset qi=${am.qi} mode=${am.mode}`);
  }
  private onContactEnter(ev:any){
    const other=ev?.otherCollider?.node?.name??'?';
    const otherPos=ev?.otherCollider?.node?.worldPosition??{x:0,y:0,z:0};
    const am=this.system.am; const qiBefore=am.qi;
    // same evidence derivation as isolation scene: moving into the prop
    const moving=am.mode==='move'&&(am.move.x!==0||am.move.y!==0);
    const ctx={source:'move',moving,validDirection:moving,
      moveVector:{x:am.move.x,y:am.move.y}};
    const r:any=other==='Ground'?{ok:false,reason:'ground'}
      :this.system.topHitContact(other,this.nowMs,ctx);
    const sp=this.port.syncPosition(); this.log('CONTACT-ENTER',`vs ${other} mode=${am.mode} topHit=${JSON.stringify(r)} qi=${qiBefore}->${am.qi} sheepPos=(${sp.x.toFixed(2)},${sp.y.toFixed(2)},${sp.z.toFixed(2)}) otherPos=(${otherPos.x.toFixed(2)},${otherPos.y.toFixed(2)},${otherPos.z.toFixed(2)})`);
    if(other==='Ground'&&am.mode==='air'){am.onLand();
      this.log('LAND',`modeAfter=${am.mode}`);}
  }
  private onContactExit(ev:any){
    const other=ev?.otherCollider?.node?.name??'?';
    this.system.am.topHitExit(other);
    const sp=this.port.syncPosition(); this.log('CONTACT-EXIT',`vs ${other} sheepPos=(${sp.x.toFixed(2)},${sp.y.toFixed(2)},${sp.z.toFixed(2)})`);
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
    mk('RESET','RESET',vh/2-60);
    const setL=(n:Node)=>{n.layer=Layers.Enum.UI_2D;n.children.forEach(setL);}; setL(this.canvas);
    const uiCamNode=new Node('UICamera'); uiCamNode.layer=Layers.Enum.UI_2D;
    uiCamNode.setPosition(0,0,100); this.canvas.addChild(uiCamNode);
    const uiCam=uiCamNode.addComponent(Camera);
    uiCam.projection=Camera.ProjectionType.ORTHO; uiCam.visibility=Layers.Enum.UI_2D;
    uiCam.priority=10; uiCam.clearFlags=Camera.ClearFlag.DEPTH_ONLY;
    uiCam.orthoHeight=vh/2; uiCam.near=1; uiCam.far=2000;
    canvasComp.cameraComponent=uiCam;
    this.log('UI-BUILD',`visible=${vw}x${vh} buttons=RESET/JUMP/BURST/BRACE`);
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
    for(const b of this.buttons){
      if(Math.abs(p.x-b.x)<=b.w/2&&Math.abs(p.y-b.y)<=b.h/2){
        if(this.lastUiTap.name===b.name&&this.nowMs-this.lastUiTap.at<400)return true;
        this.lastUiTap={name:b.name,at:this.nowMs};
        this.log('BUTTON',`${b.name} tapped ready=${this.adapter.ready}`);
        if(b.name==='RESET')this.doReset('button');
        return true;
      }
    }
    return false;
  }
  private keysDown=new Set<string>(); private kbJoyActive=false;
  private keyName(code:string):string|null{
    const m:Record<string,string>={};
    m[String(KeyCode.KEY_W)]='W';m[String(KeyCode.KEY_A)]='A';
    m[String(KeyCode.KEY_S)]='S';m[String(KeyCode.KEY_D)]='D';
    m[String(KeyCode.ARROW_UP)]='UP';m[String(KeyCode.ARROW_DOWN)]='DOWN';
    m[String(KeyCode.ARROW_LEFT)]='LEFT';m[String(KeyCode.ARROW_RIGHT)]='RIGHT';
    m[String(KeyCode.SPACE)]='SPACE';m[String(KeyCode.SHIFT_LEFT)]='SHIFT';
    m[String(KeyCode.SHIFT_RIGHT)]='SHIFT';m[String(KeyCode.KEY_F)]='F';
    m[String(KeyCode.KEY_R)]='R';m[String(KeyCode.KEY_T)]='T';m[String(KeyCode.KEY_B)]='B';
    return m[code]??null;
  }
  private onKey(code:string,down:boolean){
    const name=this.keyName(code); if(!name)return;
    const jc={x:STANDARD_LAYOUT.joystick.x*1280,y:STANDARD_LAYOUT.joystick.y*720};
    const bc=(id:'jump'|'burst'|'brace')=>({x:STANDARD_LAYOUT[id].x*1280,y:STANDARD_LAYOUT[id].y*720});
    if(down&&!this.keysDown.has(name)){
      this.keysDown.add(name);
      if(name==='R')this.doReset('key');
      else if(name==='SPACE'){const c=bc('jump');this.adapter.directBegin(9002,c.x,c.y,this.nowMs);this.adapter.directEnd(9002,false,this.nowMs);}
      else if(name==='SHIFT'){const c=bc('burst');this.adapter.directBegin(9003,c.x,c.y,this.nowMs);this.adapter.directEnd(9003,false,this.nowMs);}
      else if(name==='F'){const c=bc('brace');this.adapter.directBegin(9004,c.x,c.y,this.nowMs);}
    }else if(!down){
      this.keysDown.delete(name);
      if(name==='F')this.adapter.directEnd(9004,false,this.nowMs);
    }
    const v=keyVector(this.keysDown);
    if(v.x!==0||v.y!==0){
      if(!this.kbJoyActive){this.adapter.directBegin(9001,jc.x,jc.y,this.nowMs);this.kbJoyActive=true;}
      this.adapter.directMove(9001,jc.x+v.x*90,jc.y+v.y*90);
    }else if(this.kbJoyActive){
      this.adapter.directEnd(9001,false,this.nowMs);this.kbJoyActive=false;
    }
  }
  update(dt:number){
    this.frame++; this.nowMs+=dt*1000;
    if(!this.system)return;
    this.adapter.pollFedDir();
    this.system.step(1000/60,this.nowMs);
    const v=this.system.input.vector;
    const visible=view.getVisibleSize();
    const jp={x:(STANDARD_LAYOUT.joystick.x-0.5)*visible.width,
      y:(0.5-STANDARD_LAYOUT.joystick.y)*visible.height};
    if(this.knob)this.knob.setPosition(jp.x+v.x*60,jp.y-v.y*60,0);
    const mv=this.system.am.move;
    if((mv.x||mv.y)&&this.visualRoot){
      const target=Math.atan2(mv.x,mv.y)*180/Math.PI+180;
      let diff=((target-this.visualYaw+540)%360)-180;
      this.visualYaw+=diff*Math.min(1,dt*10);
      this.visualRoot.setRotationFromEuler(0,this.visualYaw,0);
    }
    if(this.frame%30===0)this.setLabel(
      `D1 ready=${this.adapter.ready} mode=${this.system.am.mode} qi=${this.system.am.qi.toFixed(0)} pos=(${this.port.position.x.toFixed(1)},${this.port.position.z.toFixed(1)})`);
  }
  onDestroy(){ if(this.adapter)this.adapter.ready=false; this.adapter?.detach(); this.log('DESTROY','adapter detached'); }
}
