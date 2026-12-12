import { _decorator, Component, Node, MeshRenderer, primitives, Material, Color, Vec3, input, Input, EventTouch, Camera, Label, UITransform, Canvas } from 'cc';
import { Sheep, GestureJudge, CFG, resistEffective, TouchTracker, collideStep, contactTop, InputController } from './core';
const { ccclass } = _decorator;
interface Box { node:Node; x:number; z:number; hx:number; hz:number; movable:boolean; name:string }
@ccclass('Sandbox')
export class Sandbox extends Component {
  ctrl=new InputController(); sheep=this.ctrl.sheep; judge=new GestureJudge(); sheepNode:Node|null=null; headNode:Node|null=null;
  boxes:Box[]=[]; mode:'single'|'dual'='single'; burstMode:'A'|'B'='A';
  tracker=new TouchTracker(); touchStart={x:0,y:0}; touchCur={x:0,y:0}; touching=false; holding=false; armed=false;
  debug:Label|null=null; burstBtn:Node|null=null; log:string[]=[];
  start(){ this.setupCamera(); this.buildScene(); this.buildUI();
    input.on(Input.EventType.TOUCH_START,this.onDown,this); input.on(Input.EventType.TOUCH_MOVE,this.onMove,this);
    input.on(Input.EventType.TOUCH_END,this.onUp,this); input.on(Input.EventType.TOUCH_CANCEL,this.onCancel,this); }
  setupCamera(){ const cam=new Node('Camera'); cam.setPosition(0,28,26); cam.lookAt(new Vec3(0,0,0));
    const c=cam.addComponent(Camera); c.fov=50; this.node.addChild(cam); }
  mat(c:Color){ const m=new Material(); m.initialize({effectName:'builtin-standard'}); m.setProperty('mainColor',c); return m }
  box(n:string,x:number,y:number,z:number,sx:number,sy:number,sz:number,c:Color,movable=false,sphere=false){
    const nd=new Node(n); nd.setPosition(x,y,z); nd.setScale(sx,sy,sz); const mr=nd.addComponent(MeshRenderer);
    mr.mesh=sphere?primitives.sphere():primitives.box(); mr.material=this.mat(c); this.node.addChild(nd);
    if(n!=='ground'&&n!=='water') this.boxes.push({node:nd,x,z,hx:sx/2,hz:sz/2,movable,name:n}); return nd }
  buildScene(){ this.box('ground',0,-0.5,0,60,1,40,new Color(120,200,120));
    // slope: stepped geometry matching heightAt (x 10..20 rising)
    for(let i=0;i<5;i++) this.box('slope'+i,11+i*2,(i+1)*0.3-0.5,0,2,(i+1)*0.6,20,new Color(150,215,135));
    this.box('water',-15,0.1,10,16,0.2,10,new Color(80,160,255));
    this.box('crate',5,0.5,-5,1.4,1.4,1.4,new Color(180,130,70),true);
    this.box('crate2',-2,0.5,-8,1.4,1.4,1.4,new Color(180,130,70),true);
    this.box('fence',-5,0.7,0,0.4,1.4,8,new Color(200,170,100));
    this.box('reinforced',22,1,-10,2.4,2.4,2.4,new Color(110,110,125));
    this.sheepNode=this.box('sheep-body',0,0.7,0,1.6,1.3,1.2,new Color(255,250,240),false,true);
    this.boxes.pop(); // sheep not obstacle
    this.headNode=this.box('sheep-head',0.9,1.1,0,0.8,0.8,0.8,new Color(90,70,60),false,true); this.boxes.pop(); }
  buildUI(){ const canvas=new Node('Canvas'); canvas.addComponent(Canvas); this.node.addChild(canvas);
    const dn=new Node('debug'); dn.setPosition(-420,300,0); this.debug=dn.addComponent(Label); this.debug.fontSize=20; canvas.addChild(dn);
    this.burstBtn=new Node('burst-button'); this.burstBtn.setPosition(480,-260,0);
    const bl=this.burstBtn.addComponent(Label); bl.string='[爆发]'; bl.fontSize=36; canvas.addChild(this.burstBtn); }
  dirFromTouch(){ const dx=this.touchCur.x-this.touchStart.x, dy=this.touchCur.y-this.touchStart.y;
    const len=Math.hypot(dx,dy)||1; return {dir:{x:dx/len,z:-dy/len},dist:len} }
  onDown(e:EventTouch){ const p=e.getLocation(); this.tracker.down(e.getID(),p.x,p.y,640); if(this.mode==='dual'){ if(p.x<640){this.touchStart={x:p.x,y:p.y};this.touchCur={x:p.x,y:p.y};this.touching=true} else this.judge.down(Date.now()); return } if(this.touching){ this.onCancel(); return }
    this.touching=true; this.touchStart={x:p.x,y:p.y}; this.touchCur={x:p.x,y:p.y}; this.judge.down(Date.now());
    if(this.burstMode==='B'&&this.burstBtn&&Math.abs(p.x-(640+this.burstBtn.position.x))<90&&Math.abs(p.y-(360+this.burstBtn.position.y))<60){ this.touching=false; const sp=Math.hypot(this.sheep.vel.x,this.sheep.vel.z); const dir=sp>0.1?{x:this.sheep.vel.x/sp,z:this.sheep.vel.z/sp}:{x:1,z:0}; this.tryBurst(dir); return } }
  onMove(e:EventTouch){ const p=e.getLocation(); this.touchCur={x:p.x,y:p.y};
    const {dist}=this.dirFromTouch(); this.judge.move(dist);
    this.armed = this.burstMode==='A' && this.sheep.qi.value>=CFG.qiMax && dist>CFG.pullMax; // outer ring
    if(dist<=CFG.pullMax) this.armed=false; } // retract cancels arming
  onCancel(){ this.touching=false; this.holding=false; this.armed=false; this.judge.cancel(); this.log.push('cancel') }
  onUp(e:EventTouch){ this.tracker.up(e.getID()); if(!this.touching)return; this.touching=false; const g=this.judge.up(Date.now());
    const {dir,dist}=this.dirFromTouch();
    if(g==='pull'){ if(this.armed) this.tryBurst(dir); else this.sheep.pull(dir,Math.min(1,dist/CFG.pullMax)) }
    else if(g==='top'){ if(this.sheep.top(dir,Date.now())) this.topHit(dir) }
    this.holding=false; this.armed=false; }
  tryBurst(dir:{x:number,z:number}){ if(this.sheep.burst(dir,Date.now())){ this.log.push('burst '+this.burstMode); this.topHit(dir,true) } }
  topHit(dir:{x:number,z:number},burst=false){ const hit=contactTop(this.sheep,dir,this.boxes.filter(b=>b.node.active)); if(!hit)return; const b=this.boxes.find(x=>x.name===hit.name)!; { if(b.movable){ b.x+=dir.x*(burst?4:1.5); b.z+=dir.z*(burst?4:1.5); b.node.setPosition(b.x,0.5,b.z);
        const g=this.sheep.qi.topHit(b.name); this.log.push('topHit '+b.name+' qi+'+g.toFixed(1)) }
        else if(burst&&b.name==='reinforced'){ b.node.active=false; this.boxes.splice(this.boxes.indexOf(b),1); this.log.push('reinforced broken') } } } }
  collide(){ for(const b of this.boxes){ if(!b.node.active)continue; const dx=this.sheep.pos.x-b.x,dz=this.sheep.pos.z-b.z;
      const px=b.hx+0.7-Math.abs(dx), pz=b.hz+0.7-Math.abs(dz);
      if(px>0&&pz>0){ if(px<pz)this.sheep.pos.x=b.x+Math.sign(dx||1)*(b.hx+0.7); else this.sheep.pos.z=b.z+Math.sign(dz||1)*(b.hz+0.7) } } }
  update(dt:number){ const now=Date.now();
    if(this.touching && this.judge.tick(now)==='hold') this.holding=true;
    const inWater=this.sheep.pos.x<-7&&this.sheep.pos.x>-23&&this.sheep.pos.z>5&&this.sheep.pos.z<15;
    const onSlope=this.sheep.pos.x>10&&this.sheep.pos.x<20;
    const force=inWater?{x:-7,z:0}:onSlope?{x:-4,z:0}:{x:0,z:0};
    
    const active=this.holding&&resistEffective(this.dirFromTouch().dir,force); if(active&&(inWater||onSlope)){const g=this.sheep.qi.resist(inWater?'water':'slope',true,dt); if(g>0)this.log.push('resist+'+g.toFixed(2))} this.sheep.step(dt,force,active); collideStep(this.sheep,dt,this.boxes.filter(b=>!b.name.startsWith('slope')));
    this.sheep.y=this.sheep.heightAt(this.sheep.pos.x,this.sheep.pos.z);
    this.sheepNode?.setPosition(this.sheep.pos.x,0.7+this.sheep.y,this.sheep.pos.z);
    const sp=Math.hypot(this.sheep.vel.x,this.sheep.vel.z);
    if(sp>0.1) this.headNode?.setPosition(this.sheep.pos.x+this.sheep.vel.x/sp*0.9,1.1+this.sheep.y,this.sheep.pos.z+this.sheep.vel.z/sp*0.9);
    if(this.debug) this.debug.string=`mode=${this.mode} burst=${this.burstMode} qi=${this.sheep.qi.value.toFixed(0)} pos=(${this.sheep.pos.x.toFixed(1)},${this.sheep.pos.z.toFixed(1)}) vel=${sp.toFixed(1)} hold=${this.holding} armed=${this.armed} water=${inWater}`; }
}
