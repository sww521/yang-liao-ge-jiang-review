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
  executeReset(physics:any,intent:{position:any}){ return physics.hardReset(intent.position,'Motion'); }
}
