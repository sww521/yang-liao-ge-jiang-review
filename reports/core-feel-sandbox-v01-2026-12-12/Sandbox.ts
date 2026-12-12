import { _decorator, Component, Node, MeshRenderer, primitives, Material, Color, Vec3, input, Input, EventTouch, Camera, Label } from 'cc';
import { Sheep, GestureJudge, CFG } from './core';
const { ccclass } = _decorator;
// Runtime-built sandbox: placeholder sheep (sphere+head), ground, slope, water, crates, fence, reinforced block.
// Burst mode toggle: press B key / on-screen label; A' = pull beyond outer ring at full qi, B = button area top-right.
@ccclass('Sandbox')
export class Sandbox extends Component {
  sheep = new Sheep(); judge = new GestureJudge(); node3d: Node|null=null; burstMode:'A'|'B'='A';
  start(){ this.buildScene(); input.on(Input.EventType.TOUCH_START,this.onDown,this); input.on(Input.EventType.TOUCH_MOVE,this.onMove,this); input.on(Input.EventType.TOUCH_END,this.onUp,this); }
  buildScene(){ const mk=(n:string,x:number,y:number,z:number,sx:number,sy:number,sz:number,c:Color)=>{const nd=new Node(n);nd.setPosition(x,y,z);nd.setScale(sx,sy,sz);const mr=nd.addComponent(MeshRenderer);mr.mesh=primitives.box();const m=new Material();m.initialize({effectName:'builtin-standard'});m.setProperty('mainColor',c);mr.material=m;this.node.addChild(nd);return nd};
    mk('ground',0,-0.5,0,60,1,40,new Color(120,200,120)); mk('slope',15,1,0,10,2,20,new Color(160,220,140));
    mk('water',-15,0.1,10,16,0.2,10,new Color(80,160,255)); mk('crate',5,0.5,-5,1,1,1,new Color(180,130,70));
    mk('fence',-5,0.5,0,0.3,1,6,new Color(200,170,100)); mk('reinforced',20,1,-10,2,2,2,new Color(120,120,130));
    this.node3d=mk('sheep-placeholder',0,0.6,0,1.2,1.2,1.2,new Color(255,250,240)); }
  onDown(e:EventTouch){ this.judge.down(Date.now()) }
  onMove(e:EventTouch){ const d=Math.hypot(e.getDeltaX(),e.getDeltaY()); this.judge.move(d) }
  onUp(e:EventTouch){ const g=this.judge.up(Date.now()); const dir={x:1,z:0};
    if(g==='pull'){ const full=this.sheep.qi.value>=CFG.qiMax; if(full&&this.burstMode==='A') this.sheep.burst(dir,Date.now()); else this.sheep.pull(dir,0.8) }
    else if(g==='top') this.sheep.top(dir,Date.now()); }
  update(dt:number){ const inWater=this.sheep.pos.x<-7&&this.sheep.pos.z>5; const force=inWater?{x:-6,z:0}:{x:0,z:0};
    this.sheep.step(dt,force); this.sheep.y=this.sheep.heightAt(this.sheep.pos.x,this.sheep.pos.z);
    this.node3d?.setPosition(this.sheep.pos.x,0.6+this.sheep.y,this.sheep.pos.z); }
}
