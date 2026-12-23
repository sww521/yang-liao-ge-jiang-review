// Pure robot-test logic (no cc import): E2-testable in Node, reused verbatim
// by the Creator robot controller. Assertions/thresholds TEST-ONLY.
export const E3_CASES = ['E3-01','E3-02','E3-03','E3-04','E3-05','E3-06','E3-07',
  'E3-08','E3-09','E3-10','E3-11','E3-12','E3-13','E3-14','E3-15'];
export interface CaseResult { id:string; status:'PASS'|'FAIL'|'BLOCKED'; detail:string }
export function evaluateAutoDone(results:CaseResult[]){
  const byId=new Map(results.map(r=>[r.id,r]));
  const missing=E3_CASES.filter(id=>!byId.has(id));
  const pass=E3_CASES.filter(id=>byId.get(id)?.status==='PASS').length;
  const fail=E3_CASES.filter(id=>byId.get(id)?.status==='FAIL').length;
  const blocked=E3_CASES.filter(id=>byId.get(id)?.status==='BLOCKED').length;
  // AUTO-DONE PASS only when every required case is present and PASS.
  const verdict=(missing.length===0&&pass===E3_CASES.length)?'PASS':'FAIL';
  return {total:E3_CASES.length,pass,fail,blocked,missing,verdict};
}
// TopHit evidence derived from the REAL Bullet contact + current motion,
// never hand-filled: source from ActionManager mode, moving from measured
// displacement speed + live move vector, validDirection from horizontal
// alignment between move vector and direction to the contacted body.
// Ground contact is vertical => validDirection=false by derivation.
export function deriveTopHitCtx(input:{mode:string;move:{x:number;y:number};
    displacementSpeed:number;otherName:string;
    sheepPos:{x:number;z:number};otherPos:{x:number;z:number}}){
  const dx=input.otherPos.x-input.sheepPos.x, dz=input.otherPos.z-input.sheepPos.z;
  const dl=Math.hypot(dx,dz), ml=Math.hypot(input.move.x,input.move.y);
  const dot=(dl>0&&ml>0)?(input.move.x*dx+input.move.y*dz)/(ml*dl):0;
  const ctx={source:input.mode==='burst'?'burst':'move',
    moving:input.displacementSpeed>0.5&&ml>0,
    validDirection:input.otherName!=='Ground'&&dot>0.3,
    moveVector:{x:input.move.x,y:input.move.y}};
  return {ctx,evidence:{dot,displacementSpeed:input.displacementSpeed,mode:input.mode}};
}
export function median(xs:number[]):number{
  if(!xs.length)return NaN; const s=[...xs].sort((a,b)=>a-b);
  return s[Math.floor(s.length/2)];
}
// E3-01 environment gate (FIX-001): exact Creator 3.8.6 + positive Bullet
// backend identification. Real Creator 3.8.6 logs in this repo prove
// VERSION='3.8.6' and physicsWorld.constructor.name='BulletWorld' when the
// physics-ammo (Bullet) backend is actually enabled. A Bullet constant
// merely existing proves nothing and never participates in the verdict.
// Missing/unparseable info fails closed.
export function evaluateE3Env(input:{creatorVersion?:unknown;
    physicsWorldName?:unknown;bulletConstantPresent?:unknown}){
  const version=typeof input.creatorVersion==='string'
    ?input.creatorVersion.trim():'';
  const versionCheck=/^3\.8\.6(?:[-+].*)?$/.test(version);
  const backend=typeof input.physicsWorldName==='string'
    ?input.physicsWorldName:'';
  const backendCheck=backend==='BulletWorld';
  return {pass:versionCheck&&backendCheck,versionCheck,backendCheck,
    creatorVersion:version||'MISSING',expectedVersion:'3.8.6',
    physicsBackend:backend||'MISSING',expectedBackend:'Bullet(BulletWorld)',
    bulletConstantPresent:input.bulletConstantPresent===true};
}
