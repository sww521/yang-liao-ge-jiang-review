
// Bullet stand-in for E2 logic only: sync -> step -> emitEvents, impulse once.
export class PhysicsPort{
  position={x:0,y:0,z:3}; velocity={x:0,y:0,z:0}; angularVelocity={x:0,y:0,z:0}; order:string[]=[]; events:any[]=[]; writeLog:any[]=[];
  private pending:any=null;
  sync(cmd:any){this.order=['sync'];this.pending=cmd;}
  step(dtMs:number){
    this.order.push('step'); const dt=dtMs/1000; const cmd=this.pending;
    if(cmd?.hold){ this.velocity={x:0,y:0,z:0}; this.pending=null; return; }
    if(cmd){ this.velocity.x=cmd.vx; this.velocity.z=cmd.vz;
      if(cmd.impulse?.kind==='jump')this.velocity.y=cmd.impulse.vy;
      if(cmd.impulse?.kind==='burst'||cmd.impulse?.kind==='topHit'){this.velocity.x=cmd.impulse.vx;this.velocity.z=cmd.impulse.vz;}
    }
    this.velocity.y-=10*dt;
    this.position.x+=this.velocity.x*dt; this.position.z+=this.velocity.z*dt;
    this.position.y+=this.velocity.y*dt;
    if(this.position.y<=0){this.position.y=0;
      if(this.velocity.y<0)this.events.push({type:'land'});
      this.velocity.y=0;}
    this.pending=null;
  }
  emitEvents(){this.order.push('emitEvents');const e=this.events;this.events=[];return e;}
  snapshotState(){const s={position:{...this.position},velocity:{...this.velocity},angularVelocity:{...this.angularVelocity}};
    return [...Object.values(s.position),...Object.values(s.velocity),...Object.values(s.angularVelocity)].every(Number.isFinite)?s:null;}
  restoreState(s:any,source='unknown'){this.writeLog.push({op:'restoreState',source});
    if(source!=='Motion')return false;
    this.position={...s.position};this.velocity={...s.velocity};this.angularVelocity={...s.angularVelocity};
    this.pending=null;this.events=[];
    const now=this.snapshotState();
    return !!now&&JSON.stringify(now)===JSON.stringify(s);}
  readVelocity(){const v=this.velocity; if(!v||![v.x,v.y,v.z].every(Number.isFinite))return null; return {...v};}
  applyCommand(cmd:any,dtMs:number,source='unknown'){this.writeLog.push({op:'applyCommand',source});this.sync(cmd);this.step(dtMs);return this.emitEvents();}
  stop(source='unknown'){this.writeLog.push({op:'stop',source});this.velocity={x:0,y:0,z:0};}
  hardReset(pos:any,source='unknown'){this.writeLog.push({op:'hardReset',source});this.position={...pos};this.velocity={x:0,y:0,z:0};this.events=[];return {syncOk:true,after:{...this.position}};}
}
