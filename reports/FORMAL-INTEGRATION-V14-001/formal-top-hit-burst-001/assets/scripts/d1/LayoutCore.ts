
// Dual-mode layout pure logic. Normalized coords, TEST-ONLY defaults.
export type ControlId = 'joystick'|'jump'|'burst'|'brace';
export interface ControlPos { x:number; y:number; r:number }
export type Layout = Record<ControlId, ControlPos>;
export const LAYOUT_VERSION = 1;
export const SAFE = { minX:0.06, maxX:0.94, minY:0.10, maxY:0.90 };
export const STANDARD_LAYOUT: Layout = Object.freeze({
  joystick:{x:0.18,y:0.72,r:0.11}, jump:{x:0.88,y:0.78,r:0.055},
  burst:{x:0.78,y:0.62,r:0.055}, brace:{x:0.88,y:0.48,r:0.055},
}) as Layout;
const clone=(l:Layout):Layout=>JSON.parse(JSON.stringify(l));
export const hitRadiusPx=(r:number,viewport:{w:number;h:number})=>r*viewport.h*1.6;
export function validateLayout(l:any,viewport:{w:number;h:number}={w:1280,h:720}):{ok:boolean;reason?:string}{
  if(!l) return {ok:false,reason:'missing'};
  if(!(viewport.w>0&&viewport.h>0)) return {ok:false,reason:'bad-viewport'};
  const ids:ControlId[]=['joystick','jump','burst','brace'];
  for(const id of ids){ const c=l[id];
    if(!c||![c.x,c.y,c.r].every(Number.isFinite)) return {ok:false,reason:'bad-'+id};
    if(c.r<=0) return {ok:false,reason:'bad-radius-'+id};
    const cx=c.x*viewport.w, cy=c.y*viewport.h, rp=hitRadiusPx(c.r,viewport);
    if(cx-rp<SAFE.minX*viewport.w||cx+rp>SAFE.maxX*viewport.w||cy-rp<SAFE.minY*viewport.h||cy+rp>SAFE.maxY*viewport.h)
      return {ok:false,reason:'safe-area-'+id};
  }
  for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){
    const a=l[ids[i]],b=l[ids[j]];
    const d=Math.hypot((a.x-b.x)*viewport.w,(a.y-b.y)*viewport.h);
    if(d<hitRadiusPx(a.r,viewport)+hitRadiusPx(b.r,viewport)-1e-6) return {ok:false,reason:'overlap-'+ids[i]+'-'+ids[j]};
  }
  return {ok:true};
}
export function serializeLayout(l:Layout):string{return JSON.stringify({version:LAYOUT_VERSION,layout:l});}
export function parseLayout(text:string,viewport:{w:number;h:number}={w:1280,h:720}):{ok:boolean;layout:Layout;reason?:string}{
  try{ const o=JSON.parse(text);
    if(o.version!==LAYOUT_VERSION) return {ok:false,layout:STANDARD_LAYOUT,reason:'version'};
    const v=validateLayout(o.layout,viewport);
    if(!v.ok) return {ok:false,layout:STANDARD_LAYOUT,reason:v.reason};
    return {ok:true,layout:clone(o.layout)};
  }catch{ return {ok:false,layout:STANDARD_LAYOUT,reason:'corrupt'}; }
}
export class LayoutEditor{
  current:Layout; draft:Layout|null=null; editing=false; viewport:{w:number;h:number};
  constructor(initial:Layout,viewport:{w:number;h:number}={w:1280,h:720}){ this.current=clone(initial); this.viewport=viewport; }
  begin(){ this.draft=clone(this.current); this.editing=true; }
  drag(id:ControlId,x:number,y:number){
    if(!this.editing||!this.draft) return {ok:false,reason:'not-editing'};
    const next=clone(this.draft); next[id]={...next[id],x,y};
    const v=validateLayout(next,this.viewport); if(!v.ok) return v;
    this.draft=next; return {ok:true};
  }
  cancel(){ this.draft=null; this.editing=false; }
  save():Layout{ if(this.draft) this.current=clone(this.draft); this.cancel(); return clone(this.current); }
  restoreStandard(){ this.current=clone(STANDARD_LAYOUT); this.cancel(); }
}
