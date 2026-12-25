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
    // 事务结果明确:读取失败/写入异常/失败事件/速度不符均返回 ok:false,不得假成功。
    const m=Math.hypot(dir.x,dir.y)||1;
    const evx=dir.x/m*speed, evz=dir.y/m*speed;
    let snap:any=null;
    try{snap=typeof physics.snapshotState==='function'?physics.snapshotState():null;}catch(e){snap=null;}
    if(!snap)return {ok:false,reason:'physics-snapshot-failed',rollbackOk:true}; // 无写入无副作用
    const fail=(reason:string)=>{let rb=false;
      try{rb=physics.restoreState(snap,'Motion')===true;
        if(rb){const now=physics.snapshotState();
          const eq=(u:any,w:any)=>!!u&&Math.abs(u.x-w.x)<1e-4&&Math.abs(u.y-w.y)<1e-4&&Math.abs(u.z-w.z)<1e-4;
          rb=!!now&&eq(now.position,snap.position)&&eq(now.velocity,snap.velocity)&&eq(now.angularVelocity,snap.angularVelocity);}
      }catch(e){rb=false;}
      return {ok:false,reason,rollbackOk:rb};};
    let events:any;
    try{events=physics.applyCommand({vx:evx,vz:evz,
      impulse:{kind:'topHit',vx:evx,vz:evz},
      brace:false,mode:'move',hold:false},1000/60,'Motion');}
    catch(e){return fail('physics-write-failed');}
    if(Array.isArray(events)&&events.some((e:any)=>e&&(e.type==='physics-read-failed'||e.type==='physicsFailure'||e.type==='physics-failed')))
      return fail('physics-failure-event');
    let after:any=null;
    try{after=typeof physics.readVelocity==='function'?physics.readVelocity():{...physics.velocity};}catch(e){return fail('physics-read-failed');}
    if(!after||![after.x,after.y,after.z].every(Number.isFinite))return fail('physics-read-failed');
    if(Math.abs(after.x-evx)>1e-6||Math.abs(after.z-evz)>1e-6)return {...fail('physics-velocity-mismatch'),velocity:after};
    return {ok:true,velocity:after,expected:{vx:evx,vz:evz}};
  }
  executeReset(physics:any,intent:{position:any}){ return physics.hardReset(intent.position,'Motion'); }
}
