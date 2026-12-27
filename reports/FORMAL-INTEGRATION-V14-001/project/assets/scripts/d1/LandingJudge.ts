// CLOSURE-003 item3: foot-support landing judgement. Candidate thresholds
// for isolated verification only, NOT frozen formal parameters.
// Normal convention VERIFIED by segment-B v2 raw log (2026-12-27,
// runId D1-20261227022018): getWorldNormalOnA points toward the sheep
// (ground normal.y=+1, isBodyA=true); getWorldNormalOnB points AWAY
// from the sheep (same ground normal.y=-1, isBodyA=false, 5 of 6
// ground contacts). Normalize by flipping when isBodyA===false, so
// support always means normalized normal.y>0. Missing data rejects.
export interface ContactSample{normal?:{x:number;y:number;z:number}|null;
  point?:{x:number;y:number;z:number}|null;isBodyA?:boolean}
export function judgeLanding(contacts:ContactSample[]|null|undefined,
  sheep:{x:number;y:number;z:number},velY:number,halfHeight=0.65){
  if(!contacts||!contacts.length)return{support:false,reason:'no-contacts'};
  if(!Number.isFinite(velY))return{support:false,reason:'velocity-missing'};
  if(velY>0.5)return{support:false,reason:'rising'};
  const footY=sheep.y-halfHeight;let sawData=false;
  for(const c of contacts){
    const n=c?.normal,p=c?.point;
    if(!n||!p||![n.x,n.y,n.z,p.x,p.y,p.z].every(Number.isFinite))continue;
    sawData=true;
    const horiz=Math.hypot(p.x-sheep.x,p.z-sheep.z);
    const ny=c.isBodyA===false?-n.y:n.y;
    if(ny>0.5&&p.y<=footY+0.25&&horiz<=0.55)
      return{support:true,reason:'foot-support',footY,pointY:p.y,normalY:ny,horiz};
  }
  return{support:false,reason:sawData?'no-foot-support':'contact-data-missing',footY};
}
