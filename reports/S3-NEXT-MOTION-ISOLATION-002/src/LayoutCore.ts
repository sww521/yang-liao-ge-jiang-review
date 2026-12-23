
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
export function validateLayout(l:any):{ok:boolean;reason?:string}{
  if(!l) return {ok:false,reason:'missing'};
  const ids:ControlId[]=['joystick','jump','burst','brace'];
  for(const id of ids){ const c=l[id];
    if(!c||![c.x,c.y,c.r].every(Number.isFinite)) return {ok:false,reason:'bad-'+id};
    if(c.x-c.r<SAFE.minX||c.x+c.r>SAFE.maxX||c.y-c.r<SAFE.minY||c.y+c.r>SAFE.maxY)
      return {ok:false,reason:'safe-area-'+id};
  }
  for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){
    const a=l[ids[i]],b=l[ids[j]];
    if(Math.hypot(a.x-b.x,a.y-b.y)<a.r+b.r) return {ok:false,reason:'overlap-'+ids[i]+'-'+ids[j]};
  }
  return {ok:true};
}
export function serializeLayout(l:Layout):string{return JSON.stringify({version:LAYOUT_VERSION,layout:l});}
export function parseLayout(text:string):{ok:boolean;layout:Layout;reason?:string}{
  try{ const o=JSON.parse(text);
    if(o.version!==LAYOUT_VERSION) return {ok:false,layout:STANDARD_LAYOUT,reason:'version'};
    const v=validateLayout(o.layout);
    if(!v.ok) return {ok:false,layout:STANDARD_LAYOUT,reason:v.reason};
    return {ok:true,layout:clone(o.layout)};
  }catch{ return {ok:false,layout:STANDARD_LAYOUT,reason:'corrupt'}; }
}
export class LayoutEditor{
  current:Layout; draft:Layout|null=null; editing=false;
  constructor(initial:Layout){ this.current=clone(initial); }
  begin(){ this.draft=clone(this.current); this.editing=true; }
  drag(id:ControlId,x:number,y:number){
    if(!this.editing||!this.draft) return {ok:false,reason:'not-editing'};
    const next=clone(this.draft); next[id]={...next[id],x,y};
    const v=validateLayout(next); if(!v.ok) return v;
    this.draft=next; return {ok:true};
  }
  cancel(){ this.draft=null; this.editing=false; }
  save():Layout{ if(this.draft) this.current=clone(this.draft); this.cancel(); return clone(this.current); }
  restoreStandard(){ this.current=clone(STANDARD_LAYOUT); this.cancel(); }
}
