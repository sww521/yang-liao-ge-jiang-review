import {D1Core,CFG,InputTracker} from './d1-core.ts';
let pass=0,fail=0;const ok=(n,c)=>{c?pass++:fail++;console.log((c?'PASS':'FAIL'),n)};
const idle={joyX:0,joyY:0,jumpEdge:false,burstEdge:false,braceLevel:false};
// Q12 + cooldown
let c=new D1Core(true);c.testInjectQi(92);
ok('top gain 8 -> qi100',c.contactTop('box8')===8&&c.qi===100);
ok('same episode 0',c.contactTop('box8')===0);
for(let i=0;i<11;i++)c.step(idle);
ok('recover ends',c.state==='Idle');
// J1: burst same episode rejected by ledger, consumes 100, no refund
c.step({...idle,burstEdge:true});ok('burst consumes 100',c.qi===0&&c.state==='Burst');
ok('J1 ledger reject',c.contactTop('box8',{burst:true})===-1);
c.separate('box8');ok('after separate burst hit 0 gain',c.contactTop('box8',{burst:true})===0&&c.qi===0);
// cooldown 650 boundary + Q12 decay 7.5
let c2=new D1Core(true);ok('first 8',c2.contactTop('a')===8);c2.separate('a');
for(let i=0;i<38;i++)c2.step(idle); // 633ms
ok('cooldown blocks <650',c2.contactTop('a')===0);
c2.step(idle);c2.step(idle); // >=650
ok('second 7.5',c2.contactTop('a')===7.5);
// burst forbidden in Recover/Airborne, brace jump forbidden
let c3=new D1Core(true);c3.testInjectQi(100);c3.contactTop('x');
c3.step({...idle,burstEdge:true});ok('no burst in Recover',c3.state==='Recover'&&c3.qi===100);
let c4=new D1Core();c4.step({...idle,braceLevel:true});ok('brace enter',c4.state==='Brace');
c4.step({...idle,braceLevel:true,jumpEdge:true});ok('no jump in Brace',c4.state==='Brace');
// jump + landing
let c5=new D1Core();c5.step({...idle,jumpEdge:true});ok('airborne',c5.state==='Airborne');
for(let i=0;i<120&&c5.state!=='Idle';i++)c5.step(idle);ok('lands to Idle',c5.state==='Idle'&&c5.pos.y===0);
// sweep max3 truncate defer
let c6=new D1Core(true);c6.testInjectQi(100);c6.step({...idle,burstEdge:true});
let r=c6.sweepStep([5,4,3,2,1].map(i=>({id:'t'+i,travel:i*0.1})));
ok('sweep hit3 sorted',r.hit.join()=='t1,t2,t3'&&r.deferred.length===2&&r.truncated);
let r2=c6.sweepStep([{id:'t4',travel:0.4},{id:'t5',travel:0.5},{id:'t1',travel:0.1}]);
ok('next step deferred, dedup t1',r2.hit.join()=='t4,t5');
// brace direction
ok('brace opposite effective',c6.braceEffective(1,0,-1,0)===true);
ok('brace wrong dir false',c6.braceEffective(1,0,1,0)===false);
// fixed step cap
let c7=new D1Core();let a=c7.advance(0.5,idle);
ok('fixed cap 4 + dropped',a.steps===4&&a.droppedMs>0);
// reset retains qi/Q12/cooldown; restart clears
let c8=new D1Core(true);c8.testInjectQi(50);c8.contactTop('a');const cd=c8.cooldownRemainMs;c8.reset();
ok('reset retains qi+cooldown',c8.qi===58&&c8.cooldownRemainMs===cd);
c8.restartLevel();ok('restart clears',c8.qi===0&&c8.cooldownRemainMs===0);
// inject forbidden outside fixture
let threw=false;try{new D1Core().testInjectQi(100)}catch{threw=true}
ok('inject fixture-only',threw);

// --- D1-PROTOTYPE-02 additions ---
// Reset cannot farm: cooldown retained, Q12 decay retained
let c9=new D1Core(true);ok('farm first 8',c9.contactTop('a')===8);
c9.reset();c9.separate('a');ok('reset+immediate top blocked by retained cooldown',c9.contactTop('a')===0);
for(let i=0;i<40;i++)c9.step(idle);
ok('after cooldown gain 7.5 not 8 (Q12 retained)',c9.contactTop('a')===7.5);
// Reset clears velocity/state/pos, retains qi
let c10=new D1Core(true);c10.testInjectQi(30);c10.step({joyX:1,joyY:0,jumpEdge:false,burstEdge:false,braceLevel:false});
c10.reset();ok('reset clears vel/state/pos retains qi',c10.vel.x===0&&c10.state==='Idle'&&c10.pos.x===0&&c10.qi===30);
// Global cooldown across targets
let c11=new D1Core();ok('target A 8',c11.contactTop('A')===8);
ok('target B blocked same cooldown',c11.contactTop('B')===0);
// Air burst + double jump forbidden, qi retained
let c12=new D1Core(true);c12.testInjectQi(100);c12.step({...idle,jumpEdge:true});
c12.step({...idle,burstEdge:true,jumpEdge:true});
ok('no air burst, qi kept',c12.qi===100&&c12.state==='Airborne');
// Burst-state jump forbidden
let c13=new D1Core(true);c13.testInjectQi(100);c13.step({...idle,burstEdge:true});
c13.step({...idle,jumpEdge:true});ok('no jump during Burst',c13.state==='Burst'&&c13.vel.y===0);
// Burst insufficient qi: no consume
let c14=new D1Core(true);c14.testInjectQi(99);c14.step({...idle,burstEdge:true});
ok('burst 99 rejected no consume',c14.qi===99&&c14.state!=='Burst');
// Brace interrupted by top -> Recover + rearm: held brace does not auto re-enter
let c15=new D1Core();c15.step({...idle,braceLevel:true});ok('brace before top',c15.state==='Brace');
c15.contactTop('box');ok('top in Brace -> Recover+rearm',c15.state==='Recover'&&c15.braceRearm===true);
for(let i=0;i<11;i++)c15.step({...idle,braceLevel:true});
ok('held brace no auto re-enter after Recover',c15.state==='Idle');
c15.step(idle);c15.step({...idle,braceLevel:true});
ok('release+repress re-enters Brace',c15.state==='Brace');
// Recover held brace (not from brace-top) auto-enters at end
let c16=new D1Core();c16.contactTop('box');
for(let i=0;i<11;i++)c16.step({...idle,braceLevel:true});
ok('recover end held brace enters Brace',c16.state==='Brace');
// InputTracker: multi-touch, cancel isolation, blur clearing, edge once
let tr=new InputTracker();tr.touchStart(1,'joy');tr.touchMove(1,0.5,0);
tr.touchStart(2,'brace');tr.touchStart(3,'jump');
let snap=tr.snapshot();
ok('multitouch snapshot',snap.joyX===0.5&&snap.braceLevel&&snap.jumpEdge);
ok('edge consumed once',tr.snapshot().jumpEdge===false);
tr.touchCancel(2);ok('cancel only brace',tr.snapshot().braceLevel===false&&tr.snapshot().joyX===0.5);
tr.touchStart(4,'burst');tr.blur();let s2=tr.snapshot();
ok('blur clears all, no residual',!s2.braceLevel&&!s2.burstEdge&&s2.joyX===0&&tr.activeTouches===0);
// Sweep ledger-rejected does not consume settle slot
let c17=new D1Core(true);c17.testInjectQi(92);c17.contactTop('t1');
for(let i=0;i<11;i++)c17.step(idle);
c17.step({...idle,burstEdge:true});
let r3=c17.sweepStep([{id:'t1',travel:0.1},{id:'t2',travel:0.2},{id:'t3',travel:0.3},{id:'t4',travel:0.4}]);
ok('ledger reject reported, 3 others settle',r3.rejected.join()=='t1'&&r3.hit.join()=='t2,t3,t4');
// Q12 third decay 7.0
let c18=new D1Core();const gains=[];
for(let k=0;k<3;k++){gains.push(c18.contactTop('a'));c18.separate('a');
 for(let i=0;i<40;i++)c18.step(idle);}
ok('Q12 8/7.5/7',gains.join()=='8,7.5,7');

console.log(`pass=${pass} fail=${fail}`);process.exit(fail?1:0);
