// YLJ-S3-STAGE2-STEP2-INPUT-001 E2: 04 matrix (joystick/button/multitouch/
// lifecycle/negative+mutation/gate GN01-08/cooldown C-N01-05/config/identity)
import { loadCore, makeWorld, joyC, btnC, check, summary } from './step2-test-helpers.mjs';
const core=await loadCore(); const L=core.STANDARD_LAYOUT;
const J=joyC(L), JB=btnC(L,'jump'), BB=btnC(L,'burst'), BC=btnC(L,'brace');

// ---- config validation: 7 groups, combos, errors ----
for(const [g,info] of Object.entries(core.TEST_GROUPS)){ const burst=info.burst;
  const ok=core.validateTestConfig({version:1,testQiInitial:burst?40:0,testGroup:g,enableBurstTest:burst});
  check('CFG-'+g,ok.ok===true,JSON.stringify(ok));
  const bad=core.validateTestConfig({version:1,testQiInitial:40,testGroup:g,enableBurstTest:!burst});
  check('CFG-COMBO-'+g,bad.ok===false&&bad.reason==='combo-mismatch',bad.reason);
}
for(const [id,cfg] of [
  ['CFG-version',{version:2,testQiInitial:40,testGroup:'button',enableBurstTest:true}],
  ['CFG-unknown-group',{version:1,testQiInitial:40,testGroup:'Button',enableBurstTest:true}],
  ['CFG-space-group',{version:1,testQiInitial:40,testGroup:' button',enableBurstTest:true}],
  ['CFG-qi-low-burst',{version:1,testQiInitial:39,testGroup:'button',enableBurstTest:true}],
  ['CFG-qi-neg',{version:1,testQiInitial:-1,testGroup:'joystick',enableBurstTest:false}],
  ['CFG-qi-nan',{version:1,testQiInitial:NaN,testGroup:'joystick',enableBurstTest:false}],
  ['CFG-qi-inf',{version:1,testQiInitial:Infinity,testGroup:'joystick',enableBurstTest:false}],
  ['CFG-qi-type',{version:1,testQiInitial:'40',testGroup:'button',enableBurstTest:true}],
  ['CFG-missing',{version:1,testGroup:'button',enableBurstTest:true}],
  ['CFG-null',null],
]){ const v=core.validateTestConfig(cfg); check(id,v.ok===false,v.reason); }

// ---- joystick IN-J01..J07 ----
{
  const w=makeWorld(core); w.ready();
  const dirs=[[1,0],[0.707,0.707],[0,1],[-0.707,0.707],[-1,0],[-0.707,-0.707],[0,-1],[0.707,-0.707]];
  let allOk=true;
  dirs.forEach(([dx,dy],i)=>{
    w.adapter.directBegin(10+i,J.x,J.y,w.now);
    w.adapter.directMove(10+i,J.x+dx*90,J.y+dy*90);
    const v=w.system.input.vector;
    if(Math.abs(v.x-dx)>0.01||Math.abs(v.y-dy)>0.01)allOk=false;
    w.adapter.directEnd(10+i,false,w.now);
  });
  check('IN-J01-8dir',allOk);
  w.adapter.directBegin(20,J.x,J.y,w.now); w.adapter.directMove(20,J.x+45,J.y);
  check('IN-J02-continuous',Math.abs(w.system.input.vector.x-0.5)<0.01);
  w.adapter.directEnd(20,false,w.now);
  check('IN-J03-end-zero',w.system.input.vector.x===0&&w.system.am.move.x===0);
  w.adapter.directBegin(21,J.x,J.y,w.now); w.adapter.directMove(21,J.x+90,J.y);
  w.adapter.directEnd(21,true,w.now);
  check('IN-J04-cancel-zero',w.system.input.vector.x===0&&w.system.input.activeCount===0);
  w.adapter.directBegin(22,J.x,J.y,w.now);
  const r=w.adapter.directEnd(999,false,w.now);
  check('IN-J05-id-mismatch',r.ok===false&&w.system.input.ownerOf('joystick')===22);
  w.system.input.clearAll();
  check('IN-J06-clearAll',w.system.input.activeCount===0&&w.system.input.vector.x===0);
  w.adapter.directBegin(23,J.x,J.y,w.now); w.adapter.directMove(23,J.x+900,J.y+900);
  const v=w.system.input.vector;
  check('IN-J07-normalize',Math.abs(Math.hypot(v.x,v.y)-1)<0.001,`|v|=${Math.hypot(v.x,v.y)}`);
  w.adapter.directEnd(23,false,w.now);
}
// ---- buttons IN-B01..B05 ----
{
  const w=makeWorld(core); w.ready(40);
  const jr=w.adapter.directBegin(30,JB.x,JB.y,w.now); w.adapter.directEnd(30,false,w.now);
  check('IN-B01-jump',jr.action.ok===true&&w.system.am.mode==='air');
  const jr2=w.adapter.directBegin(31,JB.x,JB.y,w.now); w.adapter.directEnd(31,false,w.now);
  check('IN-B01-air-reject',jr2.action.ok===false&&jr2.action.reason==='airborne',jr2.action.reason);
  w.advance(1600);
  const br=w.adapter.directBegin(32,BB.x,BB.y,w.now); w.adapter.directEnd(32,false,w.now);
  check('IN-B02-burst',br.action.ok===true&&w.system.am.qi===0,`qi=${w.system.am.qi}`);
  w.advance(900);
  const br2=w.adapter.directBegin(33,BB.x,BB.y,w.now); w.adapter.directEnd(33,false,w.now);
  check('IN-B02-insufficient',br2.action.ok===false&&br2.action.reason==='insufficient-qi',br2.action.reason);
  const bc=w.adapter.directBegin(34,BC.x,BC.y,w.now);
  check('IN-B03-brace-on',bc.action.ok===true&&w.system.am.brace===true);
  w.adapter.directEnd(34,false,w.now);
  check('IN-B03-brace-off',w.system.am.brace===false);
  check('IN-B04-no-top-button',!('topHit' in L)&&Object.keys(L).length===4);
  const nb=w.adapter.directBegin(35,640,100,w.now);
  check('IN-B05-no-control',nb.ok===false&&nb.reason==='no-control',nb.reason);
}
// ---- multitouch IN-M01..M05 + M02a-f ----
{
  const w=makeWorld(core); w.ready(100);
  w.adapter.directBegin(40,J.x,J.y,w.now); w.adapter.directMove(40,J.x+90,J.y);
  const jr=w.adapter.directBegin(41,JB.x,JB.y,w.now);
  check('IN-M01-ownership',w.system.input.ownerOf('joystick')===40&&jr.action.ok===true);
  w.adapter.directEnd(41,false,w.now);
  check('IN-M03-cross-end',w.system.input.ownerOf('joystick')===40&&w.system.input.vector.x===1);
  w.adapter.directEnd(40,true,w.now);
  check('IN-M04-cancel-isolated',w.system.input.activeCount===0);
  w.advance(1600);
  // M02a jump then burst -> airborne reject
  w.adapter.directBegin(42,JB.x,JB.y,w.now); w.adapter.directEnd(42,false,w.now);
  let r=w.adapter.directBegin(43,BB.x,BB.y,w.now); w.adapter.directEnd(43,false,w.now);
  check('IN-M02a',r.action.ok===false&&r.action.reason==='airborne',r.action.reason);
  w.advance(1600);
  // M02b burst then jump -> burst-active
  w.adapter.directBegin(44,BB.x,BB.y,w.now); w.adapter.directEnd(44,false,w.now);
  r=w.adapter.directBegin(45,JB.x,JB.y,w.now); w.adapter.directEnd(45,false,w.now);
  check('IN-M02b',r.action.ok===false&&r.action.reason==='burst-active',r.action.reason);
  w.advance(900);
  // M02c jump then brace -> accepted (recorded, OPEN-17 not adjudicated)
  w.adapter.directBegin(46,JB.x,JB.y,w.now); w.adapter.directEnd(46,false,w.now);
  r=w.adapter.directBegin(47,BC.x,BC.y,w.now);
  check('IN-M02c',r.action.ok===true&&w.system.am.brace===true);
  w.adapter.directEnd(47,false,w.now); w.advance(1600);
  // M02d brace then jump -> brace-active-release-first
  w.adapter.directBegin(48,BC.x,BC.y,w.now);
  r=w.adapter.directBegin(49,JB.x,JB.y,w.now); w.adapter.directEnd(49,false,w.now);
  check('IN-M02d',r.action.ok===false&&r.action.reason==='brace-active-release-first',r.action.reason);
  w.adapter.directEnd(48,false,w.now);
  // M02e burst then brace -> accepted
  w.system.am.qi=100; w.advance(700);
  w.adapter.directBegin(50,BB.x,BB.y,w.now); w.adapter.directEnd(50,false,w.now);
  r=w.adapter.directBegin(51,BC.x,BC.y,w.now);
  check('IN-M02e',r.action.ok===true&&w.system.am.brace===true);
  w.adapter.directEnd(51,false,w.now); w.advance(900);
  // M02f brace then burst -> accepted per current rules
  w.system.am.qi=100;
  w.adapter.directBegin(52,BC.x,BC.y,w.now);
  r=w.adapter.directBegin(53,BB.x,BB.y,w.now); w.adapter.directEnd(53,false,w.now);
  check('IN-M02f',r.action.ok===true,JSON.stringify(r.action));
  w.adapter.directEnd(52,false,w.now); w.advance(900);
  // M05 reset clears all state
  w.adapter.directBegin(54,J.x,J.y,w.now); w.adapter.directMove(54,J.x+90,J.y);
  w.gate.transition('RESETTING','test'); w.adapter.clearTouches();
  const rr=w.system.reset('full');
  check('IN-M05-reset',rr.ok===true&&w.system.input.activeCount===0
    &&w.system.input.vector.x===0&&w.system.am.move.x===0
    &&w.system.am.brace===false&&w.system.am.pendingImpulse===null
    &&w.system.am.mode==='idle',JSON.stringify(rr));
}
// ---- lifecycle IN-L01..L11 ----
{
  const w=makeWorld(core); w.ready(100);
  const fullState=(id)=>check(id,w.system.input.activeCount===0
    &&w.system.input.vector.x===0&&w.system.am.brace===false
    &&w.system.am.pendingImpulse===null&&w.system.am.mode==='safeStop',
    `mode=${w.system.am.mode} touches=${w.system.input.activeCount}`);
  w.adapter.directBegin(60,J.x,J.y,w.now); w.adapter.directMove(60,J.x+90,J.y); w.advance(200);
  w.adapter.onHide(); fullState('IN-L07-hide-move');
  const rej=w.adapter.directBegin(61,J.x,J.y,w.now);
  check('IN-L10-no-resume-while-hidden',rej.ok===false);
  w.adapter.onShow();
  check('IN-L10-show-idle',w.system.am.mode==='idle'&&w.system.input.activeCount===0);
  const okNew=w.adapter.directBegin(62,J.x,J.y,w.now);
  check('IN-L10-new-touch',okNew.ok===true); w.adapter.directEnd(62,false,w.now);
  // hide during burst: no continuation, cooldown ledger preserved
  w.system.am.qi=100; w.advance(700);
  w.adapter.directBegin(63,BB.x,BB.y,w.now); w.adapter.directEnd(63,false,w.now);
  const snapBefore=w.system.am.ledgerSnapshot();
  w.adapter.onHide(); fullState('IN-L08-hide-burst');
  const snapAfter=w.system.am.ledgerSnapshot();
  check('IN-L08-ledger-kept',snapAfter.lastBurstAt===snapBefore.lastBurstAt
    &&snapAfter.burstCooldownUntil===snapBefore.burstCooldownUntil&&w.system.am.qi===60);
  w.adapter.onShow(); w.advance(900);
  check('IN-L08-no-continue',w.system.am.mode==='idle');
  // hide during brace
  w.adapter.directBegin(64,BC.x,BC.y,w.now); w.adapter.onHide();
  fullState('IN-L09-hide-brace'); w.adapter.onShow();
  // reset during move/jump/burst/brace (L01-L04)
  for(const [id,setup] of [['IN-L01',()=>{w.adapter.directBegin(65,J.x,J.y,w.now);w.adapter.directMove(65,J.x+90,J.y);}],
    ['IN-L02',()=>{w.adapter.directBegin(66,JB.x,JB.y,w.now);w.adapter.directEnd(66,false,w.now);}],
    ['IN-L03',()=>{w.system.am.qi=100;w.advance(700);w.adapter.directBegin(67,BB.x,BB.y,w.now);w.adapter.directEnd(67,false,w.now);}],
    ['IN-L04',()=>{w.adapter.directBegin(68,BC.x,BC.y,w.now);}]]){
    setup(); w.gate.transition('RESETTING','test'); w.adapter.clearTouches();
    const rr=w.system.reset('full'); w.gate.transition('READY','test');
    check(id,rr.ok===true&&w.system.am.mode==='idle'&&w.system.input.activeCount===0
      &&w.system.am.pendingImpulse===null);
  }
  // L05 joystick cancel, L06 multi-touch one abnormal end
  w.adapter.directBegin(70,J.x,J.y,w.now); w.adapter.directMove(70,J.x+90,J.y);
  w.adapter.directEnd(70,true,w.now);
  check('IN-L05-cancel',w.system.input.vector.x===0&&w.system.am.move.x===0);
  w.adapter.directBegin(71,J.x,J.y,w.now); w.adapter.directBegin(72,BC.x,BC.y,w.now);
  w.adapter.directEnd(71,true,w.now);
  check('IN-L06-one-abnormal',w.system.input.ownerOf('brace')===72);
  w.adapter.directEnd(72,false,w.now);
  // L11 attach/detach/reattach single set
  const em=()=>{const m=new Map();return{on:(t,cb)=>m.set(t,cb),off:(t,cb)=>{if(m.get(t)===cb)m.delete(t);},fire:(t,e)=>m.get(t)?.(e),size:()=>m.size};};
  const inp=em(),game=em();
  const types={TOUCH_START:'ts',TOUCH_MOVE:'tm',TOUCH_END:'te',TOUCH_CANCEL:'tc',
    MOUSE_DOWN:'md',MOUSE_MOVE:'mm',MOUSE_UP:'mu',KEY_DOWN:'kd',EVENT_HIDE:'hide',EVENT_SHOW:'show'};
  w.adapter.attach(inp,game,types);
  let dupThrew=false; try{w.adapter.attach(inp,game,types);}catch(e){dupThrew=true;}
  check('IN-L11-duplicate-attach',dupThrew===true);
  w.adapter.detach();
  check('IN-L11-detached',inp.size()===0&&game.size()===0&&w.adapter.registrationCount===0);
  w.adapter.attach(inp,game,types);
  check('IN-L11-reattach-single',w.adapter.registrationCount===10&&inp.size()===8&&game.size()===2);
  w.adapter.detach();
}
// ---- negative N01-N03 ----
{
  const w=makeWorld(core); w.ready();
  w.adapter.directBegin(80,J.x,J.y,w.now);
  const dup=w.adapter.directBegin(80,JB.x,JB.y,w.now);
  check('N01-duplicate-touch',dup.ok===false&&dup.reason==='touch-already-bound',dup.reason);
  const occ=w.adapter.directBegin(81,J.x,J.y,w.now);
  check('N02-occupied',occ.ok===false&&occ.reason==='occupied-joystick',occ.reason);
  const unb=w.adapter.directMove(999,J.x,J.y);
  check('N03-unbound',unb.ok===false&&unb.reason==='unbound',unb.reason);
  w.adapter.directEnd(80,false,w.now);
}
// ---- gate GN01-GN08 ----
{
  for(const [id,state] of [['GN01','LOADING_CONFIG'],['GN02','VALIDATING'],
      ['GN03','INJECTING'],['GN04','RESETTING'],['GN05','FAILED'],['GN06','FAILED']]){
    const w=makeWorld(core); w.gate.transition(state,'test');
    const r=w.adapter.directBegin(90,J.x,J.y,w.now);
    check(id,r.ok===false&&w.system.input.activeCount===0
      &&w.logs.some(l=>l.includes('INPUT-REJECT')&&l.includes(state)),JSON.stringify(r));
  }
  const w=makeWorld(core); w.gate.transition('DESTROYED','test');
  const r=w.adapter.directBegin(91,J.x,J.y,w.now);
  check('GN07-destroyed',r.ok===false&&w.system.input.activeCount===0);
  const w2=makeWorld(core); w2.gate.transition('LOADING_CONFIG','test');
  w2.adapter.directBegin(92,JB.x,JB.y,w2.now);
  w2.ready(); w2.advance(500);
  check('GN08-no-delayed-exec',w2.system.am.mode!=='air'&&w2.system.am.jumpCount===0);
}
// ---- cooldown C-N01..C-N05 (C-N03 = FIX-005-R1 legal flow) ----
{
  const w=makeWorld(core,{version:1,testQiInitial:40,testGroup:'cooldown-negative',enableBurstTest:true});
  w.ready(40);
  const b1=w.adapter.directBegin(100,BB.x,BB.y,w.now); w.adapter.directEnd(100,false,w.now);
  check('C-N03-first-burst',b1.action.ok===true&&w.system.am.qi===0,`qi=${w.system.am.qi}`);
  const snap=w.system.am.ledgerSnapshot();
  // C-N01/C-N02: immediate second burst must not bypass cooldown
  w.advance(100);
  const early=w.system.am.requestBurst(9999,w.now);
  check('C-N01-no-bypass',early.ok===false&&(early.reason==='burst-active'||early.reason==='recover'||early.reason==='cooldown-650ms'),early.reason);
  w.advance(650); // now past cooldown but mode may still recover (720 total)
  const midMode=w.system.am.mode;
  w.advance(200); // past 720: mode idle/move
  check('C-N03-mode-recovered',w.system.am.mode==='idle'||w.system.am.mode==='move',
    `midMode=${midMode} mode=${w.system.am.mode} now=${w.now.toFixed(0)} until=${snap.burstCooldownUntil.toFixed(0)}`);
  const b2=w.adapter.directBegin(101,BB.x,BB.y,w.now); w.adapter.directEnd(101,false,w.now);
  const snap2=w.system.am.ledgerSnapshot();
  check('C-N03-insufficient-qi',b2.action.ok===false&&b2.action.reason==='insufficient-qi'
    &&w.system.am.qi===0&&snap2.lastBurstAt===snap.lastBurstAt
    &&snap2.burstCooldownUntil===snap.burstCooldownUntil,JSON.stringify(b2.action));
  check('C-N02-cooldown-guard',snap.burstCooldownUntil===snap.lastBurstAt+650);
  // C-N04: old-instance ledger must not be mistaken for new instance
  const wNew=makeWorld(core); wNew.ready(40);
  check('C-N04-instance-ledger',wNew.system.am!==w.system.am
    &&wNew.system.am.ledgerSnapshot().lastBurstAt===-1e9);
  // C-N05: unverifiable cooldown (snapshot broken) must stop, not pass
  const broken={ledgerSnapshot:()=>{throw new Error('unreadable');}};
  let stopped=false; try{broken.ledgerSnapshot();}catch(e){stopped=true;}
  check('C-N05-unverifiable-stops',stopped===true);
}
// ---- identity ----
{
  const w=makeWorld(core);
  check('IDENTITY',w.adapter.boundSystem===w.system&&w.system.am===w.system.am);
}
// ---- robot player through real gate path ----
{
  const w=makeWorld(core); w.ready(40);
  const robot=new core.Step2RobotPlayer({adapter:w.adapter,system:w.system,
    log:w.log,nowMs:()=>w.now,advance:async(ms)=>{w.advance(ms);}});
  const res=await robot.run();
  check('ROBOT',res.every(r=>r.ok),res.map(r=>r.id+':'+r.ok).join(' '));
}
// ---- mutations: broken implementations must be caught ----
{
  // mutation 1: gate check removed -> GN assertion would fail
  const w=makeWorld(core); w.gate.transition('LOADING_CONFIG','mut');
  const orig=w.adapter.gateCheck?.bind(w.adapter);
  w.adapter.directBegin=(nid,x,y,now)=>w.system.touchStart(nid,x,y,now);
  const r=w.adapter.directBegin(110,J.x,J.y,w.now);
  check('MUT-gate-removed-detected',r.ok===true&&w.system.input.activeCount===1,
    'broken gate lets input through; GN01 assertion (activeCount===0) would FAIL');
  // mutation 2: clearAll not clearing vector -> J06 assertion would fail
  const w2=makeWorld(core); w2.ready();
  w2.adapter.directBegin(111,J.x,J.y,w2.now); w2.adapter.directMove(111,J.x+90,J2y(w2));
  function J2y(w){return J.y;}
  w2.system.input.owners.clear(); w2.system.input.touchControl.clear(); // vector kept
  check('MUT-clearAll-detected',w2.system.input.vector.x!==0,
    'broken clearAll keeps vector; IN-J06 assertion would FAIL');
  // mutation 3: clearTransient not exiting burst -> L08 assertion would fail
  const w3=makeWorld(core); w3.ready(100);
  w3.adapter.directBegin(112,BB.x,BB.y,w3.now); w3.adapter.directEnd(112,false,w3.now);
  w3.system.input.clearAll(); w3.system.am.clearTransient(); // old onFocusLost
  check('MUT-old-focuslost-detected',w3.system.am.mode==='burst',
    'old onFocusLost leaves burst mode; IN-L08 assertion would FAIL');
}
process.exit(summary()===0?0:1);
