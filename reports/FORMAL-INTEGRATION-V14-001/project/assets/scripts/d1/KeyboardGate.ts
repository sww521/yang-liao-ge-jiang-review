// Native/Cocos test-keyboard state, gated by build. ProductionAssembly
// native handlers delegate here so E2 tests the real entry logic.
import { shouldHandleKeyboard } from './BuildGate';
export const DIR_KEYS=[87,65,83,68,37,38,39,40];
export class NativeKeyTracker{
  keys=new Set<number>(); nativeKeys=new Set<number>();
  private gate:{testKeys:boolean};
  constructor(gate:{testKeys:boolean}){this.gate=gate;}
  down(code:number){if(!shouldHandleKeyboard(this.gate))return false;
    if(DIR_KEYS.includes(code)){this.nativeKeys.add(code);this.keys.add(code);return true;}return false;}
  up(code:number){if(!shouldHandleKeyboard(this.gate))return false;
    this.nativeKeys.delete(code);this.keys.delete(code);return DIR_KEYS.includes(code);}
  clear(){this.keys.clear();this.nativeKeys.clear();}
  get moving(){return this.keys.size>0;}
}

export function registerNativeKeyboard(w:any,tracker:NativeKeyTracker,
  onBlur:()=>void,onFocus:()=>void,onDirUp:()=>void){
  const down=(e:any)=>{tracker.down(e.keyCode);};
  const up=(e:any)=>{if(tracker.up(e.keyCode))onDirUp();};
  // Blur alone must NOT wipe held direction keys: in editor preview a
  // mouse click on a control blurs the window while the other hand
  // still holds WASD. Clearing is owned by safeStop (BlurGuard decides
  // whether this blur is a real window switch); a cancelled blur then
  // leaves the true held-key state intact.
  const blur=()=>{onBlur();};
  const focus=()=>{onFocus();};
  w.addEventListener('keydown',down);w.addEventListener('keyup',up);
  w.addEventListener('blur',blur);w.addEventListener('focus',focus);
  return{down,up,blur,focus};}

// BlurGuard: decides whether a native window blur is a real window
// switch (safeStop) or an editor-preview control click. Segment-B v2
// log: short clicks blur+focus within ~150ms (300ms grace saved
// them), but holding BRACE with the mouse blurred for the whole hold
// and the fixed 300ms timer killed brace every time. Rule: while a
// pointer is actively held on a control, blur waits; grace runs
// from pointer release; focus cancels; a stuck pointer is capped.
export class BlurGuard{
  private blurAt=-1; private releasedAt=-1;
  private graceMs:number; private maxHoldMs:number;
  constructor(graceMs=300,maxHoldMs=15000){this.graceMs=graceMs;this.maxHoldMs=maxHoldMs;}
  onBlur(now:number,pointerHeld:boolean):'wait'{
    if(this.blurAt<0){this.blurAt=now;
      // never held: grace runs from the blur itself (short click);
      // held: grace runs from release (tick sees pointer go away).
      this.releasedAt=pointerHeld?-1:now;}
    return 'wait';}
  onFocus(_now:number):'cancelled'|'none'{
    if(this.blurAt<0)return 'none';
    this.blurAt=-1;this.releasedAt=-1;return 'cancelled';}
  tick(now:number,pointerHeld:boolean):'wait'|'safeStop'|'none'{
    if(this.blurAt<0)return 'none';
    if(pointerHeld){
      this.releasedAt=-1;
      if(now-this.blurAt>this.maxHoldMs){this.blurAt=-1;return 'safeStop';}
      return 'wait';}
    if(this.releasedAt<0)this.releasedAt=now;
    if(now-this.releasedAt>this.graceMs&&now-this.blurAt>this.graceMs){
      this.blurAt=-1;this.releasedAt=-1;return 'safeStop';}
    return 'wait';}
  get pending(){return this.blurAt>=0;}
}
