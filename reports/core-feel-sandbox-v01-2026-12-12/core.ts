// Core feel sandbox logic: XZ movement + Y height, no cc dependency (testable in Node)
export interface Vec { x:number; z:number }
export const CFG = { pullMax:260, deadZone:24, holdMs:350, topCooldownMs:650, topImpulse:6, burstImpulse:16, burstMs:600, friction:2.2, maxSpeed:18, qiMax:100 };
export type Gesture='none'|'pull'|'top'|'hold';
export class GestureJudge{ // latch race: displacement>deadZone=>pull, duration>=hold=>hold, release before=>top
  private start=0; private locked:Gesture='none';
  down(t:number){this.start=t;this.locked='none'}
  move(dist:number){ if(this.locked==='none'&&dist>CFG.deadZone)this.locked='pull'; return this.locked }
  tick(t:number){ if(this.locked==='none'&&t-this.start>=CFG.holdMs)this.locked='hold'; return this.locked }
  up(t:number):Gesture{ if(this.locked!=='none')return this.locked; return 'top' }
  cancel(){this.locked='none'}
}
export class Qi{ value=0; private fieldGain=new Map<string,number>(); private targetGain=new Map<string,number>();
  add(n:number){this.value=Math.min(CFG.qiMax,this.value+n)}
  resist(field:string,active:boolean,dt:number){ if(!active)return 0; const used=this.fieldGain.get(field)??0; const cap=40; if(used>=cap)return 0; const g=Math.min(12*dt,cap-used); this.fieldGain.set(field,used+g); this.add(g); return g }
  topHit(target:string){ const used=this.targetGain.get(target)??0; const g=Math.max(0,8-used*0.5); this.targetGain.set(target,used+1); this.add(g); return g }
  spendFull(){ if(this.value<CFG.qiMax)return false; this.value=0; return true }
}
export class Sheep{ pos:Vec={x:0,z:0}; vel:Vec={x:0,z:0}; y=0; qi=new Qi(); burstUntil=0; lastTop=-1e9;
  pull(dir:Vec,power:number){ const p=Math.min(1,power); this.vel.x+=dir.x*p*14; this.vel.z+=dir.z*p*14 }
  top(dir:Vec,now:number){ if(now-this.lastTop<CFG.topCooldownMs)return false; this.lastTop=now; this.vel.x+=dir.x*CFG.topImpulse; this.vel.z+=dir.z*CFG.topImpulse; return true }
  burst(dir:Vec,now:number){ if(!this.qi.spendFull())return false; this.vel.x=dir.x*CFG.burstImpulse; this.vel.z=dir.z*CFG.burstImpulse; this.burstUntil=now+CFG.burstMs; return true }
  step(dt:number,force:Vec={x:0,z:0},holding=false){ const k=holding?0.2:1; this.vel.x+=force.x*k*dt;this.vel.z+=force.z*k*dt // resist reduces force 80%, not shield
    const f=Math.exp(-CFG.friction*dt); this.vel.x*=f; this.vel.z*=f;
    const sp=Math.hypot(this.vel.x,this.vel.z); if(sp>CFG.maxSpeed){this.vel.x*=CFG.maxSpeed/sp;this.vel.z*=CFG.maxSpeed/sp}
    this.pos.x=Math.max(-30,Math.min(30,this.pos.x)); this.pos.z=Math.max(-20,Math.min(20,this.pos.z)); } // position integrated only in collideStep (fix double displacement)
  heightAt(x:number,z:number){ return x>10&&x<20? (x-10)*0.3 : 0 } // slope zone
}
// --- Stage3 fixes ---
export function resistEffective(inputDir:Vec, force:Vec){ const fl=Math.hypot(force.x,force.z); if(fl===0)return false;
  const il=Math.hypot(inputDir.x,inputDir.z); if(il===0)return false;
  return (inputDir.x*force.x+inputDir.z*force.z)/(il*fl) < -0.5 } // facing against force
export class TouchTracker{ touches=new Map<number,{x:number,y:number,sx:number,sy:number,side:string}>();
  down(id:number,x:number,y:number,midX:number){ this.touches.set(id,{x,y,sx:x,sy:y,side:x<midX?'left':'right'}) }
  move(id:number,x:number,y:number){ const t=this.touches.get(id); if(t){t.x=x;t.y=y} }
  up(id:number){ const t=this.touches.get(id); this.touches.delete(id); return t }
  cancel(id:number){ this.touches.delete(id) } }
export function collideStep(s:Sheep,dt:number,boxes:{x:number,z:number,hx:number,hz:number,name:string}[]){
  const steps=Math.max(1,Math.ceil(Math.hypot(s.vel.x,s.vel.z)*dt/0.3));
  for(let i=0;i<steps;i++){ s.pos.x+=s.vel.x*dt/steps; s.pos.z+=s.vel.z*dt/steps;
    for(const b of boxes){ const dx=s.pos.x-b.x,dz=s.pos.z-b.z,px=b.hx+0.7-Math.abs(dx),pz=b.hz+0.7-Math.abs(dz);
      if(px>0&&pz>0){ if(px<pz){s.pos.x=b.x+Math.sign(dx||1)*(b.hx+0.7); if(Math.sign(s.vel.x)!==Math.sign(dx))s.vel.x=0}
        else{s.pos.z=b.z+Math.sign(dz||1)*(b.hz+0.7); if(Math.sign(s.vel.z)!==Math.sign(dz))s.vel.z=0} } } } }
export function contactTop(s:Sheep,dir:Vec,boxes:{x:number,z:number,hx:number,hz:number,name:string}[]){
  for(const b of boxes){ const dx=b.x-s.pos.x,dz=b.z-s.pos.z;
    const touching=Math.abs(dx)<b.hx+0.75&&Math.abs(dz)<b.hz+0.75;
    if(touching&&dx*dir.x+dz*dir.z>0)return b } return null }
// --- Stage4 supplement: integrated input controller (Sandbox delegates here) ---
export class ContactSettler{ private active=new Set<string>();
  trySettle(name:string,touching:boolean){ if(!touching){this.active.delete(name);return false}
    if(this.active.has(name))return false; this.active.add(name); return true }
  release(name:string){this.active.delete(name)} }
export class InputController{ sheep=new Sheep(); judge=new GestureJudge(); tracker=new TouchTracker();
  mode:'single'|'dual'='single'; burstMode:'A'|'B'='A'; holding=false; armed=false; settler=new ContactSettler();
  private start={x:0,y:0}; private cur={x:0,y:0}; private leftId=-1; private rightId=-1; log:string[]=[];
  dir(){const dx=this.cur.x-this.start.x,dy=this.cur.y-this.start.y,l=Math.hypot(dx,dy)||1;return{dir:{x:dx/l,z:-dy/l},dist:l}}
  down(id:number,x:number,y:number,now:number){ this.tracker.down(id,x,y,640);
    if(this.mode==='dual'){ if(x<640){this.leftId=id;this.start={x,y};this.cur={x,y}} else {this.rightId=id;this.judge.down(now)} return }
    this.start={x,y};this.cur={x,y};this.judge.down(now) }
  move(id:number,x:number,y:number){ this.tracker.move(id,x,y);
    if(this.mode==='dual'&&id!==this.leftId)return; this.cur={x,y}; const{dist}=this.dir(); this.judge.move(dist);
    this.armed=this.burstMode==='A'&&this.sheep.qi.value>=CFG.qiMax&&dist>CFG.pullMax; if(dist<=CFG.pullMax)this.armed=false }
  up(id:number,now:number){ this.tracker.up(id);
    if(this.mode==='dual'){ if(id===this.leftId){const{dir,dist}=this.dir(); if(this.armed)this.burst(dir); else this.sheep.pull(dir,Math.min(1,dist/CFG.pullMax)); this.leftId=-1}
      else if(id===this.rightId){const g=this.judge.up(now); if(g==='top')this.sheep.top(this.dir().dir,now); this.holding=false; this.rightId=-1} return }
    const g=this.judge.up(now); const{dir,dist}=this.dir();
    if(g==='pull'){ if(this.armed)this.burst(dir); else this.sheep.pull(dir,Math.min(1,dist/CFG.pullMax)) }
    else if(g==='top') this.sheep.top(dir,now); this.holding=false; this.armed=false }
  cancel(id:number){ this.tracker.cancel(id); if(id===this.leftId)this.leftId=-1; if(id===this.rightId){this.rightId=-1;this.holding=false} }
  tick(now:number){ if(this.judge.tick(now)==='hold')this.holding=true }
  pressBurstButton(){ const sp=Math.hypot(this.sheep.vel.x,this.sheep.vel.z);
    const dir=sp>0.1?{x:this.sheep.vel.x/sp,z:this.sheep.vel.z/sp}:{x:1,z:0}; return this.burst(dir) }
  burst(dir:Vec){ const ok=this.sheep.burst(dir,Date.now()); if(ok)this.log.push('burst'); return ok }
  resistTick(field:string,force:Vec,dt:number){ const active=this.holding&&resistEffective(this.dir().dir,force);
    const g=active?this.sheep.qi.resist(field,true,dt):0; this.sheep.step(dt,force,active); return g }
  topContact(name:string,touching:boolean){ if(!this.settler.trySettle(name,touching))return 0; return this.sheep.qi.topHit(name) }
}
