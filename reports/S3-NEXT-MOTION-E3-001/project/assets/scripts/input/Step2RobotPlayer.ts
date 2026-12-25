// YLJ-S3-STAGE2-STEP2-INPUT-001: TEST-ONLY robot player.
// Drives the REAL InputAdapter gate path (directBegin/Move/End); checks
// "did it break", never replaces the user's play-feel judgement.
import { STANDARD_LAYOUT } from '../e2/LayoutCore';
export interface RobotEnv{
  adapter:any; system:any; log:(t:string,m:string)=>void;
  nowMs:()=>number; advance:(ms:number)=>Promise<void>;
}
const joy=()=>({x:STANDARD_LAYOUT.joystick.x*1280,y:STANDARD_LAYOUT.joystick.y*720});
const btn=(id:'jump'|'burst'|'brace')=>({x:STANDARD_LAYOUT[id].x*1280,y:STANDARD_LAYOUT[id].y*720});
export class Step2RobotPlayer{
  results:{id:string;ok:boolean;detail:string}[]=[];
  private env:RobotEnv;
  constructor(env:RobotEnv){this.env=env;}
  private check(id:string,ok:boolean,detail:string){
    this.results.push({id,ok,detail});
    this.env.log('ROBOT-ASSERT',`${id} ${ok?'PASS':'FAIL'} ${detail}`);
  }
  async run(){
    const {adapter,system,log,advance}=this.env; const am=system.am;
    log('ROBOT-BEGIN',`gatePath=InputAdapter->MotionSystem qi=${am.qi} mode=${am.mode}`);
    // joystick east then release
    const c=joy(); adapter.directBegin(201,c.x,c.y,this.env.nowMs());
    adapter.directMove(201,c.x+90,c.y); await advance(300);
    this.check('ROBOT-JOY',am.move.x>0.9,`move=(${am.move.x.toFixed(2)},${am.move.y.toFixed(2)})`);
    adapter.directEnd(201,false,this.env.nowMs()); await advance(100);
    this.check('ROBOT-RELEASE',am.move.x===0&&am.move.y===0,`move=(${am.move.x},${am.move.y})`);
    // jump
    const j=btn('jump'); const jr=adapter.directBegin(202,j.x,j.y,this.env.nowMs());
    adapter.directEnd(202,false,this.env.nowMs());
    this.check('ROBOT-JUMP',jr?.action?.ok===true&&am.mode==='air',`result=${JSON.stringify(jr)} mode=${am.mode}`);
    await advance(1600);
    // burst (qi preset by TEST-ONLY config; if qi<40 this records the reject)
    const b=btn('burst'); const qi0=am.qi;
    const br=adapter.directBegin(203,b.x,b.y,this.env.nowMs());
    adapter.directEnd(203,false,this.env.nowMs());
    this.check('ROBOT-BURST',qi0>=40?br?.action?.ok===true:br?.action?.ok===false,
      `qiBefore=${qi0} result=${JSON.stringify(br)}`);
    await advance(900);
    // brace hold/release
    const bc=btn('brace'); adapter.directBegin(204,bc.x,bc.y,this.env.nowMs());
    await advance(200);
    const braceOn=am.brace===true;
    adapter.directEnd(204,false,this.env.nowMs());
    this.check('ROBOT-BRACE',braceOn&&am.brace===false,`braceOn=${braceOn} after=${am.brace}`);
    const pass=this.results.filter(r=>r.ok).length;
    log('ROBOT-DONE',`pass=${pass}/${this.results.length}`);
    return this.results;
  }
}
