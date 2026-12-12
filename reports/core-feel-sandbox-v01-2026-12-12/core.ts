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
  step(dt:number,force:Vec={x:0,z:0},holding=false){ if(!holding){this.vel.x+=force.x*dt;this.vel.z+=force.z*dt}
    const f=Math.exp(-CFG.friction*dt); this.vel.x*=f; this.vel.z*=f;
    const sp=Math.hypot(this.vel.x,this.vel.z); if(sp>CFG.maxSpeed){this.vel.x*=CFG.maxSpeed/sp;this.vel.z*=CFG.maxSpeed/sp}
    this.pos.x+=this.vel.x*dt; this.pos.z+=this.vel.z*dt;
    this.pos.x=Math.max(-30,Math.min(30,this.pos.x)); this.pos.z=Math.max(-20,Math.min(20,this.pos.z)); }
  heightAt(x:number,z:number){ return x>10&&x<20? (x-10)*0.3 : 0 } // slope zone
}
