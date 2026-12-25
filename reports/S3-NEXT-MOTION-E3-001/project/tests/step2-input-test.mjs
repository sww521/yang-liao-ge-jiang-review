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
// ---- gate GN01-GN08 (each non-READY state once, no duplicates) ----
{
  for(const [id,state] of [['GN01','INITIALIZING'],['GN02','LOADING_CONFIG'],
      ['GN03','VALIDATING'],['GN04','INJECTING'],['GN05','RESETTING'],['GN06','FAILED']]){
    const w=makeWorld(core);
    if(state!=='INITIALIZING')w.gate.transition(state,'test');
    const r=w.adapter.directBegin(90,J.x,J.y,w.now);
    check(id+'-'+state,r.ok===false&&w.system.input.activeCount===0
      &&w.logs.some(l=>l.includes('INPUT-REJECT')&&l.includes(state)),JSON.stringify(r));
  }
  const w=makeWorld(core); w.gate.transition('DESTROYED','test');
  const r=w.adapter.directBegin(91,J.x,J.y,w.now);
  check('GN07-DESTROYED',r.ok===false&&w.system.input.activeCount===0);
  const w2=makeWorld(core); w2.gate.transition('LOADING_CONFIG','test');
  w2.adapter.directBegin(92,JB.x,JB.y,w2.now);
  w2.ready(); w2.advance(500);
  check('GN08-no-delayed-exec',w2.system.am.mode!=='air'&&w2.system.am.jumpCount===0);
}
// ---- RESET guard: only READY, rejection zero side effects ----
{
  for(const state of ['INITIALIZING','LOADING_CONFIG','VALIDATING','INJECTING','RESETTING','FAILED','DESTROYED']){
    const w=makeWorld(core); w.ready(40);
    if(state!=='INITIALIZING')w.gate.transition(state,'test');
    else w.gate.state='INITIALIZING';
    let resetCalled=false; const qi0=w.system.am.qi;
    const snap0=JSON.stringify(w.system.am.ledgerSnapshot());
    const ok=core.requestReset(w.gate,w.log,'test',()=>{resetCalled=true;});
    check('RESET-REJECT-'+state,ok===false&&resetCalled===false
      &&w.gate.state===state&&w.system.am.qi===qi0
      &&JSON.stringify(w.system.am.ledgerSnapshot())===snap0
      &&w.logs.some(l=>l.includes('RESET-REJECT')));
  }
  const w=makeWorld(core); w.ready(40); let called=false;
  const ok=core.requestReset(w.gate,w.log,'test',()=>{called=true;});
  check('RESET-READY-allowed',ok===true&&called===true);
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
  // C-N05: real ReadyGate flow with ledger read fault injected into the
  // real ActionManager instance -> FAILED, no READY, input rejected, no writes
  const w5=makeWorld(core); w5.system.am.qi=40;
  const qi5=w5.system.am.qi;
  w5.system.am.ledgerSnapshot=()=>{throw new Error('ledger-unreadable');};
  const rg=new core.ReadyGate(w5.gate,w5.log);
  const decision=rg.decide(w5.system,w5.now,'c-n05');
  const rej=w5.adapter.directBegin(102,J.x,J.y,w5.now);
  check('C-N05-fail-closed',decision==='FAILED'&&w5.gate.state==='FAILED'
    &&!w5.logs.some(l=>l.includes('->READY'))
    &&rej.ok===false&&w5.system.input.activeCount===0
    &&w5.system.am.qi===qi5,
    `decision=${decision} gate=${w5.gate.state} qi=${w5.system.am.qi}`);
}
// ---- identity ----
{
  const w=makeWorld(core); w.ready(100);
  const systemRef=w.system, amRef=w.system.am;
  w.adapter.directBegin(120,J.x,J.y,w.now); w.adapter.directMove(120,J.x+90,J.y);
  w.adapter.onHide(); w.adapter.onShow();
  w.gate.transition('RESETTING','test'); w.adapter.clearTouches(); w.system.reset('full');
  w.gate.transition('READY','test');
  check('IDENTITY-stable',w.adapter.boundSystem===systemRef&&w.system===systemRef
    &&w.system.am===amRef);
}
// ---- robot player through real gate path ----
{
  const w=makeWorld(core); w.ready(40);
  const robot=new core.Step2RobotPlayer({adapter:w.adapter,system:w.system,
    log:w.log,nowMs:()=>w.now,advance:async(ms)=>{w.advance(ms);}});
  const res=await robot.run();
  check('ROBOT',res.every(r=>r.ok),res.map(r=>r.id+':'+r.ok).join(' '));
}
// ---- mutations: mutated implementations run through the ORIGINAL assertions ----
{
  const gnAssertion=(w)=>{ const r=w.adapter.directBegin(110,J.x,J.y,w.now);
    return r.ok===false&&w.system.input.activeCount===0; };
  const wOk=makeWorld(core); wOk.gate.transition('LOADING_CONFIG','mut-base');
  const wMut=makeWorld(core); wMut.gate.transition('LOADING_CONFIG','mut');
  wMut.adapter.gateCheck=()=>true; // mutation: gate removed
  check('MUT-gate-removed',gnAssertion(wOk)===true&&gnAssertion(wMut)===false,
    'original GN assertion passes on real impl, fails on mutated impl');
  const clearAssertion=(w)=>{ w.adapter.clearTouches();
    return w.system.input.activeCount===0&&w.system.input.vector.x===0; };
  const cOk=makeWorld(core); cOk.ready();
  cOk.adapter.directBegin(111,J.x,J.y,cOk.now); cOk.adapter.directMove(111,J.x+90,J.y);
  const cMut=makeWorld(core); cMut.ready();
  cMut.adapter.directBegin(111,J.x,J.y,cMut.now); cMut.adapter.directMove(111,J.x+90,J.y);
  cMut.system.input.clearAll=()=>{cMut.system.input.owners.clear();
    cMut.system.input.touchControl.clear();}; // mutation: vector not cleared
  check('MUT-clearAll-vector',clearAssertion(cOk)===true&&clearAssertion(cMut)===false,
    'original J06 assertion passes on real impl, fails on mutated impl');
  const hideAssertion=(w)=>{ w.adapter.onHide();
    return w.system.am.mode==='safeStop'&&w.system.input.activeCount===0
      &&w.system.am.pendingImpulse===null; };
  const hOk=makeWorld(core); hOk.ready(100);
  hOk.adapter.directBegin(112,BB.x,BB.y,hOk.now); hOk.adapter.directEnd(112,false,hOk.now);
  const hMut=makeWorld(core); hMut.ready(100);
  hMut.adapter.directBegin(112,BB.x,BB.y,hMut.now); hMut.adapter.directEnd(112,false,hMut.now);
  hMut.system.onFocusLost=()=>{hMut.system.input.clearAll();
    hMut.system.am.clearTransient();}; // mutation: old onFocusLost
  check('MUT-old-focuslost',hideAssertion(hOk)===true&&hideAssertion(hMut)===false,
    'original L08 assertion passes on real impl, fails on mutated impl');
}
// ---- keyboard mapping ----
{
  check('KB-vector',JSON.stringify(core.keyVector(new Set(['W'])))==='{"x":0,"y":-1}'
    &&Math.abs(core.keyVector(new Set(['W','D'])).x-0.707)<0.01
    &&core.keyVector(new Set()).x===0);
  const w=makeWorld(core); w.ready(100);
  const v=core.keyVector(new Set(['D']));
  w.adapter.directBegin(9001,J.x,J.y,w.now);
  w.adapter.directMove(9001,J.x+v.x*90,J.y+v.y*90);
  const jr=w.adapter.directBegin(9002,JB.x,JB.y,w.now);
  check('KB-multipoint',w.system.input.ownerOf('joystick')===9001&&jr.action.ok===true);
}
// ---- burst direction = last facing ----
{
  const w=makeWorld(core); w.ready(100);
  w.adapter.directBegin(9001,J.x,J.y,w.now);
  w.adapter.directMove(9001,J.x,J.y-90); // forward (north)
  w.adapter.directEnd(9001,false,w.now);
  const br=w.adapter.directBegin(9003,BB.x,BB.y,w.now);
  check('BURST-FACING',br.action.ok===true&&Math.abs(w.system.am.burstDir.y+1)<0.01
    &&Math.abs(w.system.am.burstDir.x)<0.01,
    `burstDir=(${w.system.am.burstDir.x.toFixed(2)},${w.system.am.burstDir.y.toFixed(2)})`);
}
// ---- fed burst dir cleared after burst (no endless walk) ----
{
  const w=makeWorld(core); w.ready(100);
  w.adapter.directBegin(9001,J.x,J.y,w.now);
  w.adapter.directMove(9001,J.x,J.y-90);
  w.adapter.directEnd(9001,false,w.now);
  w.adapter.directBegin(9003,BB.x,BB.y,w.now);
  for(let i=0;i<60;i++){w.adapter.pollFedDir();w.step();}
  check('BURST-NO-ENDLESS-WALK',w.system.am.move.x===0&&w.system.am.move.y===0
    &&w.system.am.mode==='idle',`mode=${w.system.am.mode} move=(${w.system.am.move.x},${w.system.am.move.y})`);
}
process.exit(summary()===0?0:1);
