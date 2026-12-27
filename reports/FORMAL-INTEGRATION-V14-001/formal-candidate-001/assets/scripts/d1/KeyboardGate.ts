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
  onBlur:()=>void,onFocus:()=>void,onDirUp:()=>void,
  onDirDown?:(code:number)=>void){
  const down=(e:any)=>{if(tracker.down(e.keyCode))onDirDown?.(e.keyCode);};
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

// SuspectKeys (CLOSURE-003 stage B final): direction keys held across
// a window blur whose release may never be delivered. On focus return
// they are suspect and must NOT drive movement at all (no grace
// period); only a fresh keydown after focus re-arms them. Brace-end
// mixed-channel keys are exempt (synthetic-KEYUP path owns them).
export class SuspectKeys{
  suspect=new Set<number>();
  private blurHeld=new Set<number>(); private blurStartAt=-1e9;
  private expireAt=0;
  onBlur(now:number,keys:Set<number>){
    this.blurStartAt=now;
    this.blurHeld=new Set([...keys].filter(c=>DIR_KEYS.includes(c)));}
  onFocus(now:number,keys:Set<number>,synthetic:Set<number>,
    lastBraceEndAt:number):number[]{
    const added:number[]=[];
    if(lastBraceEndAt<this.blurStartAt){
      for(const c of this.blurHeld)
        if(keys.has(c)&&!synthetic.has(c)&&!this.suspect.has(c)){
          this.suspect.add(c);added.push(c);}
      if(added.length)this.expireAt=now+1500;}
    this.blurHeld.clear();
    return added;}
  freshDown(code:number){this.suspect.delete(code);}
  keyUp(code:number){this.suspect.delete(code);}
  // Timeout cleanup across all three sets; returns expired codes.
  expire(now:number,keys:Set<number>,nativeKeys:Set<number>):number[]{
    if(!this.suspect.size||now<=this.expireAt)return[];
    const out=[...this.suspect];
    for(const c of out){keys.delete(c);nativeKeys.delete(c);}
    this.suspect.clear();
    return out;}
  clear(){this.suspect.clear();this.blurHeld.clear();}
  get size(){return this.suspect.size;}
}
export function directionVector(keys:Set<number>,suspect:Set<number>){
  const has=(c:number)=>keys.has(c)&&!suspect.has(c);
  let x=0,y=0;
  if(has(65)||has(37))x-=1;
  if(has(68)||has(39))x+=1;
  if(has(87)||has(38))y-=1;
  if(has(83)||has(40))y+=1;
  if(x&&y){x*=Math.SQRT1_2;y*=Math.SQRT1_2;}
  return{x,y};}

// v8 log (2026-12-27): sheep walked off by itself 8 times. Root
// cause: a KEYUP arriving within 150ms of focus return was treated
// as synthetic and ignored, so a real release right after a mouse
// jump-click left the direction driving for up to the 5s synthetic
// expiry. Focus-return KEYUP is therefore NOT synthetic evidence;
// only a brace-end anchor (mixed channel: mouse BRACE release while
// keyboard direction held) may ignore it, and even then the hold is
// bounded: an ambiguous key must not drive indefinitely.
export const SYNTHETIC_HOLD_MS=1500;
export const LATCH_TTL_MS=1500;
export function isSyntheticKeyUp(now:number,lastBraceEndAt:number){
  return now-lastBraceEndAt<150;}
