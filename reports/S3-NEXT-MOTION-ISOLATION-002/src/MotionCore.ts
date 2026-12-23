
// SOLE_PHYSICS_WRITER: only Motion emits physics commands, fixed step.
import type { ActionManager } from './ActionManager.ts';
export class MotionCore{
  command(am:ActionManager){
    const impulse=am.takeImpulse();
    const speed=am.params.moveSpeed*(am.brace?0.35:1);
    return {vx:am.move.x*speed,vz:am.move.y*speed,impulse,brace:am.brace,mode:am.mode};
  }
}
