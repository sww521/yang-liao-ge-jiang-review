// Robot self-check bookkeeping + animation pick. Pure logic so E2 can
// prove a failed robot step can never be reported as done/pass
// (segment-B v2 log: jump/brace/burst all failed, robot printed done).
export class RobotChecks{
  private passN=0; private failN=0; lines:string[]=[];
  check(name:string,cond:boolean,detail=''):boolean{
    if(cond)this.passN++;else this.failN++;
    this.lines.push(`${cond?'PASS':'FAIL'} ${name}${detail?' '+detail:''}`);
    return cond;}
  summary(){return{pass:this.passN,fail:this.failN,ok:this.failN===0&&this.passN>0};}
}
// Walking must not play idle (user: sheep standing still while moving
// reads as a dead object). Sprint clip is the current move placeholder;
// final gait remains a separate art/animation decision.
export function pickAnim(am:{mode:string;brace:boolean;move:{x:number;y:number}}):string{
  if(am.brace)return 'charge';
  if(am.mode==='burst')return 'sprint';
  if(am.move.x||am.move.y)return 'sprint';
  if(am.mode==='move'||am.mode==='air')return 'sprint';
  return 'idle';}
