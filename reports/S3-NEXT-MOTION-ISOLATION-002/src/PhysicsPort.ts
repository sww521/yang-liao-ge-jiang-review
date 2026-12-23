
// Bullet stand-in for E2 logic only: sync -> step -> emitEvents, impulse once.
export class PhysicsPort{
  position={x:0,y:0,z:3}; velocity={x:0,y:0,z:0}; order:string[]=[]; events:any[]=[];
  private pending:any=null;
  sync(cmd:any){this.order=['sync'];this.pending=cmd;}
  step(dtMs:number){
    this.order.push('step'); const dt=dtMs/1000; const cmd=this.pending;
    if(cmd){ this.velocity.x=cmd.vx; this.velocity.z=cmd.vz;
      if(cmd.impulse?.kind==='jump')this.velocity.y=cmd.impulse.vy;
      if(cmd.impulse?.kind==='burst'){this.velocity.x=cmd.impulse.vx;this.velocity.z=cmd.impulse.vz;}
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
  applyCommand(cmd:any,dtMs:number){this.sync(cmd);this.step(dtMs);return this.emitEvents();}
  hardReset(pos:any){this.position={...pos};this.velocity={x:0,y:0,z:0};this.events=[];}
}
