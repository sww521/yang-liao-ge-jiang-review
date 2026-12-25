// SOLE_PHYSICS_WRITER: only Motion emits physics commands, fixed step.
import type { ActionManager } from './ActionManager';
export class MotionCore{
  command(am:ActionManager){
    const impulse=am.takeImpulse();
    if(am.mode==='safeStop'||am.mode==='reset')
      return {vx:0,vz:0,impulse:null,brace:false,mode:am.mode,hold:true};
    if(am.mode==='burst')
      return {vx:am.burstDir.x*am.params.burstSpeed,vz:am.burstDir.y*am.params.burstSpeed,
        impulse,brace:am.brace,mode:am.mode,hold:false};
    const speed=am.params.moveSpeed*(am.brace?0.35:1);
    return {vx:am.move.x*speed,vz:am.move.y*speed,impulse,brace:am.brace,mode:am.mode,hold:false};
  }
  executeStep(physics:any,am:ActionManager,dtMs:number){
    return physics.applyCommand(this.command(am),dtMs,'Motion');
  }
  executeStop(physics:any){ physics.stop('Motion'); }
  // 普通顶撞事务的物理副作用:仅门控通过后由Motion执行,Assembly不得直写刚体。
  executeTopHitImpulse(physics:any,dir:{x:number;y:number},speed:number){
    const m=Math.hypot(dir.x,dir.y)||1;
    return physics.applyCommand({vx:dir.x/m*speed,vz:dir.y/m*speed,
      impulse:{kind:'topHit',vx:dir.x/m*speed,vz:dir.y/m*speed},
      brace:false,mode:'move',hold:false},1000/60,'Motion');
  }
  executeReset(physics:any,intent:{position:any}){ return physics.hardReset(intent.position,'Motion'); }
}
