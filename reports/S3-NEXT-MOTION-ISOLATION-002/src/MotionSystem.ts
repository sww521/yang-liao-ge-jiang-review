
// Facade wiring Input -> ActionManager -> Motion -> PhysicsPort(Bullet E2 stand-in).
import { STANDARD_LAYOUT, LayoutEditor } from './LayoutCore.ts';
import type { Layout } from './LayoutCore.ts';
import { InputCore } from './InputCore.ts';
import { ActionManager } from './ActionManager.ts';
import { MotionCore } from './MotionCore.ts';
import { PhysicsPort } from './PhysicsPort.ts';
import { visualSignal } from './VisualSignal.ts';
const clone=(o:any)=>JSON.parse(JSON.stringify(o));
export class MotionSystem{
  layoutEditor:LayoutEditor; input:InputCore; am=new ActionManager();
  motion=new MotionCore(); physics=new PhysicsPort();
  stepCount=0; lastResetSequence:string[]=[]; checkpoint:any=null;
  world:any={roads:new Set<string>(),crates:{c1:'initial'},mechanisms:{gate:'closed'},
    rescue:'pending',progress:1,history:{runs:0},safePoint:{x:0,y:0,z:3},start:{x:0,y:0,z:3}};
  constructor(opts:{viewport:{w:number;h:number};layout?:Layout}){
    const layout=opts.layout??STANDARD_LAYOUT;
    this.layoutEditor=new LayoutEditor(layout);
    this.input=new InputCore(layout,opts.viewport);
  }
  touchStart(id:number,x:number,y:number,now:number){
    if(this.layoutEditor.editing)return{ok:false,ignored:'editing'};
    const r:any=this.input.touchStart(id,x,y); if(!r.ok)return r;
    if(r.control==='jump')return{...r,action:this.am.requestJump(this.stepCount,now)};
    if(r.control==='burst')return{...r,action:this.am.requestBurst(this.stepCount,now)};
    if(r.control==='brace')return{...r,action:this.am.setBrace(true,now)};
    return r;
  }
  touchMove(id:number,x:number,y:number){const r:any=this.input.touchMove(id,x,y);
    if(r.ok&&r.control==='joystick')if(this.input.ownerOf('joystick')!==null)this.am.setMoveVector(this.input.vector.x,this.input.vector.y);return r;}
  touchEnd(id:number,_now:number){const r:any=this.input.touchEnd(id);
    if(r.ok&&r.control==='brace')this.am.setBrace(false,_now);
    if(r.ok&&r.control==='joystick')this.am.setMoveVector(0,0);return r;}
  onFocusLost(_reason:string){this.input.clearAll();this.am.clearTransient();}
  step(dtMs:number,now:number){
    this.stepCount++; this.am.tick(now,dtMs);
    if(this.input.ownerOf('joystick')!==null)this.am.setMoveVector(this.input.vector.x,this.input.vector.y);
    const cmd=this.motion.command(this.am);
    const events=this.physics.applyCommand(cmd,dtMs);
    for(const e of events)if(e.type==='land')this.am.onLand();
    return events;
  }
  visualSignal(){return visualSignal(this.am);}
  saveCheckpoint(){
    this.checkpoint=clone({qi:this.am.qi,q12:this.am.q12,roads:[...this.world.roads],
      crates:this.world.crates,mechanisms:this.world.mechanisms,rescue:this.world.rescue,
      progress:this.world.progress,position:this.physics.position});
  }
  reset(type:'local'|'checkpoint'|'full',opts:any={}){
    const seq:string[]=[]; this.lastResetSequence=seq;
    seq.push('lockInput'); this.am.beginReset();
    seq.push('clearTouches'); this.input.clearAll();
    seq.push('clearBuffer'); this.am.clearTransient();
    seq.push('clearVelocityContacts'); this.physics.velocity={x:0,y:0,z:0};
    seq.push('readType');
    try{
      seq.push('restore');
      if(type==='local'){
        this.physics.position=clone(this.world.safePoint);
        for(const k of Object.keys(this.world.crates))
          if(this.world.crates[k]==='softlock')this.world.crates[k]='safe';
      }else if(type==='checkpoint'){
        if(opts.corruptSnapshot||!this.checkpoint)throw new Error('checkpoint-snapshot-missing-or-corrupt');
        const c=clone(this.checkpoint);
        this.am.qi=c.qi;this.am.q12=c.q12;this.world.roads=new Set(c.roads);
        this.world.crates=c.crates;this.world.mechanisms=c.mechanisms;
        this.world.rescue=c.rescue;this.world.progress=c.progress;
        this.physics.position=c.position;
      }else{
        this.am.qi=this.am.params.qiInitial;this.am.q12=0;
        this.world.roads=new Set();this.world.crates={c1:'initial'};
        this.world.mechanisms={gate:'closed'};this.world.rescue='pending';
        this.world.progress=1;this.physics.position=clone(this.world.start);
      }
      seq.push('syncPhysics'); this.physics.hardReset(this.physics.position);
      seq.push('validate');
      if(![this.physics.position.x,this.physics.position.y,this.physics.position.z].every(Number.isFinite))
        throw new Error('invalid-position');
      seq.push('openInput'); this.am.endReset(true);
      return {ok:true,sequence:seq};
    }catch(e:any){
      this.am.endReset(false);
      return {ok:false,reason:String(e?.message??e),sequence:seq};
    }
  }
}
