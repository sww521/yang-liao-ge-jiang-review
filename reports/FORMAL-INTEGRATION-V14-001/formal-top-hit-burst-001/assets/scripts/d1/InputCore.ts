
// Input: touch ownership + layout hit test. Never writes character state.
import { hitRadiusPx } from './LayoutCore';
import type { Layout, ControlId } from './LayoutCore';
export class InputCore{
  layout:Layout; viewport:{w:number;h:number};
  owners=new Map<ControlId,number>(); touchControl=new Map<number,ControlId>();
  origin={x:0,y:0}; vector={x:0,y:0}; radiusPx=90;
  constructor(layout:Layout,viewport:{w:number;h:number}){this.layout=layout;this.viewport=viewport;}
  get activeCount(){return this.touchControl.size;}
  ownerOf(id:ControlId){return this.owners.has(id)?this.owners.get(id):null;}
  private hit(x:number,y:number):ControlId|null{
    const ids:ControlId[]=['joystick','jump','burst','brace'];
    for(const id of ids){const c=this.layout[id];
      if(Math.hypot(x-c.x*this.viewport.w,y-c.y*this.viewport.h)<=hitRadiusPx(c.r,this.viewport)) return id;}
    return null;
  }
  peekControl(x:number,y:number):ControlId|null{return this.hit(x,y);}
  touchStart(id:number,x:number,y:number){
    if(this.touchControl.has(id)) return {ok:false,reason:'touch-already-bound'};
    const c=this.hit(x,y); if(!c) return {ok:false,reason:'no-control'};
    if(this.owners.has(c)) return {ok:false,reason:'occupied-'+c};
    this.owners.set(c,id); this.touchControl.set(id,c);
    if(c==='joystick'){this.origin={x,y};this.vector={x:0,y:0};}
    return {ok:true,control:c,edge:c!=='joystick'};
  }
  touchMove(id:number,x:number,y:number){
    const c=this.touchControl.get(id); if(!c) return {ok:false,reason:'unbound'};
    if(c==='joystick'){
      let dx=(x-this.origin.x)/this.radiusPx, dy=(y-this.origin.y)/this.radiusPx;
      const m=Math.hypot(dx,dy); if(m>1){dx/=m;dy/=m;}
      this.vector={x:dx,y:dy};
    }
    return {ok:true,control:c};
  }
  touchEnd(id:number){
    const c=this.touchControl.get(id); if(!c) return {ok:false,reason:'unbound'};
    this.touchControl.delete(id); this.owners.delete(c);
    if(c==='joystick') this.vector={x:0,y:0};
    return {ok:true,control:c};
  }
  setLayout(layout:Layout){ this.layout=layout; }
  touchCancel(id:number){
    const c=this.touchControl.get(id); if(!c) return {ok:false,reason:'unbound'};
    this.touchControl.delete(id); this.owners.delete(c);
    if(c==='joystick') this.vector={x:0,y:0};
    return {ok:true,control:c,cancelled:true};
  }
  clearAll(){ this.owners.clear(); this.touchControl.clear(); this.vector={x:0,y:0}; }
}
