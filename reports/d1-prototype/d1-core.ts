// D1 isolated prototype core logic (Creator 3.8.6 target, Bullet backend planned)
// Pure logic, no cc import: Node-testable. Creator adapter to be added in editor.
export const CFG={fixedDt:1/60,maxSteps:4,topCooldownMs:650,qiMax:100,burstCost:100,
 jumpVel:5.5,gravity:-14,burstSpeed:16,burstSteps:36,recoverSteps:11};
export type State='Idle'|'Move'|'Brace'|'Burst'|'Airborne'|'Landing'|'Recover';
export interface Input{joyX:number;joyY:number;jumpEdge:boolean;burstEdge:boolean;braceLevel:boolean}
export class D1Core{
 state:State='Idle';qi=0;pos={x:0,y:0,z:0};vel={x:0,y:0,z:0};facing={x:1,z:0};
 private nowMs=0;private lastTopMs=-1e9;private q12=new Map<string,number>();
 private episode=new Set<string>();private burstHit=new Set<string>();
 private recoverLeft=0;private burstLeft=0;private acc=0;braceRearm=false;
 private testFixture:boolean;constructor(testFixture=false){this.testFixture=testFixture;}
 // TEST ONLY: qi injection, fixture-gated, never in formal gameplay
 testInjectQi(n:number){if(!this.testFixture)throw new Error('inject forbidden outside fixture');
  const before=this.qi;this.qi=Math.min(CFG.qiMax,this.qi+n);
  return{event:'TEST_QI_INJECT',before,after:this.qi};}
 reset(){this.pos={x:0,y:0,z:0};this.vel={x:0,y:0,z:0};this.state='Idle';this.recoverLeft=0;this.burstLeft=0;
  this.episode.clear();this.burstHit.clear();this.braceRearm=false;
  // adjudicated: qi, Q12 counts, cooldown remainder, level ledger retained
 }
 restartLevel(){this.reset();this.qi=0;this.q12.clear();this.lastTopMs=-1e9;}
 private tryBurst(inp:Input):boolean{
  if(this.state==='Recover'||this.state==='Airborne'||this.state==='Burst')return false;
  if(this.qi<CFG.burstCost)return false;
  this.qi-=CFG.burstCost;this.burstHit.clear();this.burstLeft=CFG.burstSteps;
  const m=Math.hypot(inp.joyX,inp.joyY);
  const d=m>0.1?{x:inp.joyX/m,z:inp.joyY/m}:this.facing;
  this.vel.x=d.x*CFG.burstSpeed;this.vel.z=d.z*CFG.burstSpeed;this.state='Burst';return true;}
 // movement-contact auto top: returns qi gain, 650ms global cooldown, Q12 decay, burst no refund
 contactTop(targetId:string,opts:{burst?:boolean}={}):number{
  if(this.episode.has(targetId)&&!opts.burst)return 0;
  if(opts.burst){ // ledger: same episode already settled -> reject, no impulse, no cooldown change
    if(this.episode.has(targetId))return -1; // LEDGER_EPISODE
    if(this.burstHit.has(targetId))return -1;
    this.burstHit.add(targetId);this.episode.add(targetId);return 0;} // burst: no qi refund
  if(this.nowMs-this.lastTopMs<CFG.topCooldownMs)return 0;
  const used=this.q12.get(targetId)??0;
  const gain=Math.max(0,8-used*0.5);
  this.q12.set(targetId,used+1);this.lastTopMs=this.nowMs;
  this.episode.add(targetId);this.qi=Math.min(CFG.qiMax,this.qi+gain);if(this.state==='Brace')this.braceRearm=true;
  this.state='Recover';this.recoverLeft=CFG.recoverSteps;return gain;}
 separate(targetId:string){this.episode.delete(targetId);}
 // burst sweep: sort by travel distance, dedup, max 3 per step, truncate rest to next step
 sweepStep(targets:{id:string;travel:number}[]){
  const sorted=[...targets].sort((a,b)=>a.travel-b.travel||a.id.localeCompare(b.id));
  const hit:string[]=[];const deferred:string[]=[];const rejected:string[]=[];
  for(const t of sorted){if(this.burstHit.has(t.id))continue;
   if(hit.length<3){const r=this.contactTop(t.id,{burst:true});
     if(r===-1)rejected.push(t.id);else hit.push(t.id);}
   else deferred.push(t.id);}
  return{hit,deferred,rejected,truncated:deferred.length>0};}
 braceEffective(forceX:number,forceZ:number,joyX:number,joyY:number):boolean{
  const fm=Math.hypot(forceX,forceZ),jm=Math.hypot(joyX,joyY);
  if(fm===0||jm<0.1)return false;
  const cos=(forceX*joyX+forceZ*joyY)/(fm*jm);return cos<=-0.5;} // candidate threshold, pending adjudication
 step(inp:Input){
  if(!inp.braceLevel)this.braceRearm=false;
  this.nowMs+=CFG.fixedDt*1000;
  if(this.recoverLeft>0){this.recoverLeft--;if(this.recoverLeft===0)
    this.state=inp.braceLevel&&!this.braceRearm?'Brace':'Idle';}
  else if(this.burstLeft>0){this.burstLeft--;if(this.burstLeft===0){this.state='Recover';this.recoverLeft=CFG.recoverSteps;}}
  else if(this.state==='Airborne'||this.state==='Landing'){/* no air burst/jump */}
  else{
   if(inp.burstEdge)this.tryBurst(inp);
   else if(inp.jumpEdge&&this.state!=='Brace'&&this.pos.y<=0){this.vel.y=CFG.jumpVel;this.state='Airborne';}
   else if(inp.braceLevel&&!this.braceRearm)this.state='Brace';
   else this.state=Math.hypot(inp.joyX,inp.joyY)>0.1?'Move':'Idle';
  }
  if(this.state==='Move'){this.vel.x=inp.joyX*6;this.vel.z=inp.joyY*6;
   const m=Math.hypot(inp.joyX,inp.joyY);if(m>0.1)this.facing={x:inp.joyX/m,z:inp.joyY/m};}
  if(this.state==='Airborne'||this.pos.y>0){this.vel.y+=CFG.gravity*CFG.fixedDt;}
  this.pos.x+=this.vel.x*CFG.fixedDt;this.pos.z+=this.vel.z*CFG.fixedDt;
  this.pos.y=Math.max(0,this.pos.y+this.vel.y*CFG.fixedDt);
  if(this.pos.y===0&&this.state==='Airborne'){this.state='Landing';this.vel.y=0;}
  else if(this.state==='Landing')this.state='Idle';
  return this.state;}
 // fixed-step accumulator with drop cap
 advance(frameDt:number,inp:Input){this.acc+=frameDt;let n=0;
  while(this.acc>=CFG.fixedDt&&n<CFG.maxSteps){this.step(inp);this.acc-=CFG.fixedDt;n++;}
  const droppedMs=this.acc>=CFG.fixedDt?this.acc*1000:0;
  if(droppedMs>0)this.acc=0;return{steps:n,droppedMs};}
 blur(){/* rearm retained until brace level sampled false >=1 step; levels cleared by InputTracker */}
 get cooldownRemainMs(){return Math.max(0,CFG.topCooldownMs-(this.nowMs-this.lastTopMs));}
}

// Unified input state: touch ownership, edge consumption, blur/cancel clearing.
// Adapter feeds raw touch events; core consumes snapshot() once per fixed step.
export class InputTracker{
 private owners=new Map<number,string>(); // touchId -> control
 joyX=0;joyY=0;braceLevel=false;private jumpEdge=false;private burstEdge=false;
 touchStart(id:number,control:string){this.owners.set(id,control);
  if(control==='brace')this.braceLevel=true;
  if(control==='jump')this.jumpEdge=true;
  if(control==='burst')this.burstEdge=true;}
 touchMove(id:number,x:number,y:number){if(this.owners.get(id)==='joy'){this.joyX=x;this.joyY=y;}}
 touchEnd(id:number){this.release(id);}
 touchCancel(id:number){this.release(id);} // cancel: only that touchId's control
 private release(id:number){const c=this.owners.get(id);this.owners.delete(id);
  if(c==='joy'){this.joyX=0;this.joyY=0;}
  if(c==='brace'&&![...this.owners.values()].includes('brace'))this.braceLevel=false;}
 blur(){this.owners.clear();this.joyX=0;this.joyY=0;this.braceLevel=false;
  this.jumpEdge=false;this.burstEdge=false;} // no residual input after refocus
 snapshot():Input{const s={joyX:this.joyX,joyY:this.joyY,jumpEdge:this.jumpEdge,
  burstEdge:this.burstEdge,braceLevel:this.braceLevel};
  this.jumpEdge=false;this.burstEdge=false;return s;} // edges consumed once
 get activeTouches(){return this.owners.size;}
}
