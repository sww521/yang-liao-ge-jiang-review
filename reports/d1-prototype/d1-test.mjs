import {D1Core,CFG} from '../assets/scripts/d1-core.ts';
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
console.log(`pass=${pass} fail=${fail}`);process.exit(fail?1:0);
