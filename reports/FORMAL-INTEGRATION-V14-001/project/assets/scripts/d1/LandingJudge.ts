// CLOSURE-003 item3: foot-support landing judgement. Candidate thresholds
// for isolated verification only, NOT frozen formal parameters.
// normal convention assumption (segment B must verify with raw logs):
// contact normal points from other collider toward sheep, so ground
// support has normal.y>0. Missing/unreliable data rejects conservatively.
export interface ContactSample{normal?:{x:number;y:number;z:number}|null;
  point?:{x:number;y:number;z:number}|null}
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
    if(n.y>0.5&&p.y<=footY+0.25&&horiz<=0.55)
      return{support:true,reason:'foot-support',footY,pointY:p.y,normalY:n.y,horiz};
  }
  return{support:false,reason:sawData?'no-foot-support':'contact-data-missing',footY};
}
