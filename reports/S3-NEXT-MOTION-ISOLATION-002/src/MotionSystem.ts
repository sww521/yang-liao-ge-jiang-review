
// Facade wiring Input -> ActionManager -> Motion -> PhysicsPort(Bullet E2 stand-in).
import { STANDARD_LAYOUT, LayoutEditor, serializeLayout, parseLayout } from './LayoutCore.ts';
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
  constructor(opts:{viewport:{w:number;h:number};layout?:Layout;layoutText?:string}){
    const layout=opts.layoutText!==undefined
      ? parseLayout(opts.layoutText,opts.viewport).layout
      : (opts.layout??STANDARD_LAYOUT);
    this.layoutEditor=new LayoutEditor(layout,opts.viewport);
    this.input=new InputCore(layout,opts.viewport);
  }
  private syncLayout(){ this.input.setLayout(this.layoutEditor.current); }
  saveLayout(){ const saved=this.layoutEditor.save(); this.syncLayout(); return saved; }
  cancelLayoutEdit(){ this.layoutEditor.cancel(); this.syncLayout(); }
  restoreStandardLayout(){ this.layoutEditor.restoreStandard(); this.syncLayout(); }
  serializeLayout(){ return serializeLayout(this.layoutEditor.current); }
  loadLayout(text:string){ const r=parseLayout(text,this.input.viewport);
    this.layoutEditor.current=clone(r.layout); this.layoutEditor.cancel(); this.syncLayout(); return r; }
  topHitContact(contactId:string,now:number,ctx:any){ return this.am.topHit(contactId,now,ctx); }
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
  touchCancel(id:number,_now:number){const r:any=this.input.touchCancel(id);
    if(r.ok&&r.control==='brace')this.am.setBrace(false,_now);
    if(r.ok&&r.control==='joystick')this.am.setMoveVector(0,0);return r;}
  onFocusLost(_reason:string){this.input.clearAll();this.am.clearTransient();}
  step(dtMs:number,now:number){
    this.stepCount++; this.am.tick(now,dtMs);
    if(this.input.ownerOf('joystick')!==null)this.am.setMoveVector(this.input.vector.x,this.input.vector.y);
    const events=this.motion.executeStep(this.physics,this.am,dtMs);
    for(const e of events)if(e.type==='land')this.am.onLand();
    return events;
  }
  visualSignal(){return visualSignal(this.am);}
  saveCheckpoint(){
    this.checkpoint=clone({version:2,...this.am.ledgerSnapshot(),roads:[...this.world.roads],
      crates:this.world.crates,mechanisms:this.world.mechanisms,rescue:this.world.rescue,
      progress:this.world.progress,position:this.physics.position});
    return clone(this.checkpoint);
  }
  reset(type:'local'|'checkpoint'|'full',opts:any={}){
    const seq:string[]=[]; this.lastResetSequence=seq;
    seq.push('lockInput'); this.am.beginReset();
    seq.push('clearTouches'); this.input.clearAll();
    seq.push('clearBuffer'); this.am.clearTransient();
    seq.push('clearVelocityContacts'); this.motion.executeStop(this.physics);
    seq.push('readType');
    try{
      seq.push('restore');
      let targetPosition:any=null;
      if(type==='local'){
        targetPosition=clone(this.world.safePoint);
        for(const k of Object.keys(this.world.crates))
          if(this.world.crates[k]==='softlock')this.world.crates[k]='safe';
      }else if(type==='checkpoint'){
        if(opts.corruptSnapshot||!this.checkpoint)throw new Error('checkpoint-snapshot-missing-or-corrupt');
        const c=clone(this.checkpoint);
        const need=['qi','q12','burstResource','burstCooldownUntil','topHitCooldownUntil','lastBurstAt','lastTopHitAt','roads','crates','mechanisms','rescue','progress','position'];
        if(!need.every(k=>k in c))throw new Error('checkpoint-snapshot-incomplete');
        this.am.restoreLedger(c);this.world.roads=new Set(c.roads);
        this.world.crates=c.crates;this.world.mechanisms=c.mechanisms;
        this.world.rescue=c.rescue;this.world.progress=c.progress;
        targetPosition=c.position;
      }else{
        this.am.clearLedger();
        this.world.roads=new Set();this.world.crates={c1:'initial'};
        this.world.mechanisms={gate:'closed'};this.world.rescue='pending';
        this.world.progress=1;targetPosition=clone(this.world.start);
      }
      seq.push('syncPhysics'); this.motion.executeReset(this.physics,{position:targetPosition});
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
