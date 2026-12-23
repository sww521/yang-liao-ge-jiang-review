// FIX-001 targeted + cross tests. Expected results defined before fix (red on baseline).
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { STANDARD_LAYOUT, validateLayout } from '../src/LayoutCore.ts';
import { MotionSystem } from '../src/MotionSystem.ts';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = f => readFileSync(join(root, 'src', f), 'utf8');
let pass=0, fail=0; const results=[];
const t=(n,fn)=>{let c=false,x='';try{c=!!(typeof fn==='function'?fn():fn);}catch(e){x=String(e?.message??e);}c?pass++:fail++;results.push({name:n,pass:c,detail:x});console.log(`${c?'PASS':'FAIL'} ${n} ${x}`);};
const VP={w:1280,h:720}; const px=(c,dx=0,dy=0)=>({x:c.x*VP.w+dx,y:c.y*VP.h+dy});
const fresh=(o={})=>new MotionSystem({viewport:VP,...o});
const clone=o=>JSON.parse(JSON.stringify(o));
const safeStopped=()=>{const s=fresh();s.reset('checkpoint',{corruptSnapshot:true});return s;};

// FIX-01 safeStop seal
t('FIX01a safeStop joystick retouch produces no motion',()=>{const s=safeStopped();const j=px(STANDARD_LAYOUT.joystick);s.touchStart(1,j.x,j.y,0);s.touchMove(1,j.x+80,j.y);const p0={...s.physics.position};for(let i=0;i<10;i++)s.step(16,16*i);return s.am.mode==='safeStop'&&s.physics.velocity.x===0&&s.physics.velocity.z===0&&s.physics.position.x===p0.x&&s.physics.position.z===p0.z;});
t('FIX01b safeStop rejects jump burst brace topHit',()=>{const s=safeStopped();s.am.qi=100;const q=s.am.qi;const r1=s.am.requestJump(1,0),r2=s.am.requestBurst(2,0),r3=s.am.setBrace(true,0),r4=s.am.topHit('c1',0,{moving:true,validDirection:true,source:'move',moveVector:{x:1,y:0}});return !r1.ok&&!r2.ok&&!r3.ok&&!r4.ok&&s.am.qi===q&&s.am.brace===false;});
t('FIX01c safeStop setMoveVector cannot revive',()=>{const s=safeStopped();s.am.setMoveVector(1,0);s.step(16,0);return s.am.move.x===0&&s.physics.velocity.x===0;});

// FIX-02 layout applied loop
t('FIX02a saved custom layout immediately changes hit position',()=>{const s=fresh();s.layoutEditor.begin();s.layoutEditor.drag('jump',0.70,0.30);s.saveLayout();const np={x:0.70*VP.w,y:0.30*VP.h};const r=s.touchStart(1,np.x,np.y,0);const op=px(STANDARD_LAYOUT.jump);const r2=s.touchStart(2,op.x,op.y,0);return r.ok&&r.control==='jump'&&!r2.ok;});
t('FIX02b restore standard restores hit position',()=>{const s=fresh();s.layoutEditor.begin();s.layoutEditor.drag('jump',0.70,0.30);s.saveLayout();s.restoreStandardLayout();const op=px(STANDARD_LAYOUT.jump);const r=s.touchStart(1,op.x,op.y,0);return r.ok&&r.control==='jump';});
t('FIX02c cancel does not pollute saved layout hit',()=>{const s=fresh();s.layoutEditor.begin();s.layoutEditor.drag('jump',0.70,0.30);s.saveLayout();s.layoutEditor.begin();s.layoutEditor.drag('jump',0.60,0.25);s.cancelLayoutEdit();const np={x:0.70*VP.w,y:0.30*VP.h};const r=s.touchStart(1,np.x,np.y,0);return r.ok&&r.control==='jump'&&Math.abs(s.layoutEditor.current.jump.x-0.70)<1e-9;});
t('FIX02d persisted layout reread on recreate, corrupt falls back',()=>{const s=fresh();s.layoutEditor.begin();s.layoutEditor.drag('jump',0.70,0.30);s.saveLayout();const text=s.serializeLayout();const s2=fresh({layoutText:text});const np={x:0.70*VP.w,y:0.30*VP.h};const okHit=s2.touchStart(1,np.x,np.y,0).control==='jump';const s3=fresh({layoutText:'{corrupt'});const op=px(STANDARD_LAYOUT.jump);return okHit&&s3.touchStart(1,op.x,op.y,0).control==='jump';});

// FIX-03 Motion sole writer
t('FIX03a static scan no physics writes outside MotionCore/PhysicsPort',()=>{const bad=[];for(const f of readdirSync(join(root,'src'))){if(f==='MotionCore.ts'||f==='PhysicsPort.ts')continue;const code=src(f);if(/\.physics\.(velocity|position)\s*=|physics\.hardReset|physics\.applyCommand|\.velocity\.[xyz]\s*=/.test(code))bad.push(f);}return bad.length===0;});
t('FIX03b runtime all physics writes sourced from Motion',()=>{const s=fresh();const j=px(STANDARD_LAYOUT.joystick);s.touchStart(1,j.x,j.y,0);s.touchMove(1,j.x+60,j.y);s.step(16,0);s.saveCheckpoint();s.reset('local');s.step(16,16);return Array.isArray(s.physics.writeLog)&&s.physics.writeLog.length>0&&s.physics.writeLog.every(w=>w.source==='Motion');});

// FIX-04 full snapshot
t('FIX04a snapshot contains full ledger pure data',()=>{const s=fresh();s.am.qi=88;s.am.setMoveVector(1,0);s.am.requestBurst(0,1000);s.am.tick(2000,0);s.am.tick(3000,0);s.am.topHit('c1',3000,{moving:true,validDirection:true,source:'move',moveVector:{x:1,y:0}});const snap=s.saveCheckpoint();const need=['qi','q12','burstResource','burstCooldownUntil','topHitCooldownUntil','roads','crates','mechanisms','rescue','progress','position'];const pure=JSON.stringify(snap)===JSON.stringify(clone(snap));return need.every(k=>k in snap)&&pure&&snap.qi===s.am.qi;});
t('FIX04b checkpoint restores cooldowns and ledger',()=>{const s=fresh();s.am.qi=100;s.am.requestBurst(0,1000);s.saveCheckpoint();for(let i=0;i<80;i++)s.step(16,1000+16*i);s.am.qi=100;const r0=s.am.requestBurst(50,3000);s.reset('checkpoint');const r=s.am.requestBurst(51,1500);return r0.ok&&!r.ok&&/cooldown/.test(r.reason)&&s.am.qi===60;});
t('FIX04c corrupt snapshot safeStop no full-init downgrade',()=>{const s=fresh();s.world.progress=3;s.am.qi=55;s.checkpoint={qi:1};const r=s.reset('checkpoint');return !r.ok&&s.am.mode==='safeStop'&&s.world.progress===3&&s.am.qi===55;});
t('FIX04d full reset clears cooldowns contacts',()=>{const s=fresh();s.am.qi=100;s.am.requestBurst(0,1000);s.reset('full');s.am.qi=100;const r=s.am.requestBurst(1,1100);return r.ok;});

// FIX-05 topHit conditions
t('FIX05a stationary contact no gain',()=>{const s=fresh();const q=s.am.qi;const r=s.am.topHit('c1',0,{moving:false,validDirection:true,source:'move',moveVector:{x:1,y:0}});return !r.ok&&s.am.qi===q&&s.am.q12===0;});
t('FIX05b invalid direction no gain',()=>{const s=fresh();const q=s.am.qi;const r=s.am.topHit('c1',0,{moving:true,validDirection:false,source:'move',moveVector:{x:1,y:0}});return !r.ok&&s.am.qi===q;});
t('FIX05c burst contact no refund',()=>{const s=fresh();s.am.qi=100;s.am.requestBurst(0,0);const q=s.am.qi;const r=s.am.topHit('c1',1000,{moving:true,validDirection:true,source:'burst',moveVector:{x:1,y:0}});const r2=s.am.topHit('c2',2000,{moving:true,validDirection:true,source:'move',moveVector:{x:1,y:0}});return !r.ok&&!r2.ok&&s.am.qi===q;});
t('FIX05d valid moving contact settles with attribution dedup',()=>{const s=fresh();s.am.setMoveVector(1,0);const r=s.am.topHit('crate9',0,{moving:true,validDirection:true,source:'move',moveVector:{x:1,y:0}});const dup=s.am.topHit('crate9',5000,{moving:true,validDirection:true,source:'move',moveVector:{x:1,y:0}});return r.ok&&!dup.ok&&s.am.lastTopHit?.contactId==='crate9'&&s.am.lastTopHit?.source==='move';});

// FIX-06 burst sustained
t('FIX06a burst sustained across steps not overwritten by move',()=>{const s=fresh();s.am.qi=100;s.am.setMoveVector(1,0);s.am.requestBurst(0,0);s.am.setMoveVector(0,1);const vels=[];for(let i=0;i<10;i++){s.step(16,16*i);vels.push({x:s.physics.velocity.x,z:s.physics.velocity.z});}return vels.every(v=>v.x>7&&Math.abs(v.z)<0.01);});
t('FIX06b burst exit no residual or repeat impulse',()=>{const s=fresh();s.am.qi=100;s.am.setMoveVector(1,0);s.am.requestBurst(0,0);for(let i=0;i<10;i++)s.step(16,16*i);const xMid=s.physics.position.x;for(let i=10;i<80;i++)s.step(16,16*i);s.am.setMoveVector(0,0);s.step(16,2000);return xMid>0.5&&s.am.mode!=='burst'&&Math.abs(s.physics.velocity.x)<0.01;});

// FIX-07 touchCancel
t('FIX07a cancel joystick zeroes vector releases owner',()=>{const s=fresh();const j=px(STANDARD_LAYOUT.joystick);s.touchStart(1,j.x,j.y,0);s.touchMove(1,j.x+60,j.y);const r=s.touchCancel(1,10);s.step(16,16);return r.ok&&r.control==='joystick'&&s.input.vector.x===0&&s.input.ownerOf('joystick')===null&&s.physics.velocity.x===0;});
t('FIX07b cancel brace releases, other touch unaffected',()=>{const s=fresh();const j=px(STANDARD_LAYOUT.joystick);const b=px(STANDARD_LAYOUT.brace);s.touchStart(1,j.x,j.y,0);s.touchStart(2,b.x,b.y,0);const r=s.touchCancel(2,10);return r.ok&&s.am.brace===false&&s.input.ownerOf('joystick')===1;});
t('FIX07c cancel jump/burst no repeat trigger',()=>{const s=fresh();s.am.qi=100;const jp=px(STANDARD_LAYOUT.jump);s.touchStart(1,jp.x,jp.y,0);s.touchCancel(1,10);for(let i=0;i<140&&s.am.mode==='air';i++)s.step(16,16*(i+1));const bp=px(STANDARD_LAYOUT.burst);s.touchStart(2,bp.x,bp.y,2000);const bc=s.am.burstCount;s.touchCancel(2,2010);s.touchMove(2,bp.x,bp.y);return s.am.jumpCount===1&&s.am.burstCount===bc&&bc===1;});

// FIX-08 geometry
t('FIX08a pixel-space overlap rejected where normalized passes',()=>{const l=clone(STANDARD_LAYOUT);l.jump={x:0.80,y:0.70,r:0.055};l.burst={x:0.80,y:0.56,r:0.055};return !validateLayout(l,VP).ok;});
t('FIX08b negative and zero radius rejected',()=>{const a=clone(STANDARD_LAYOUT);a.jump.r=0;const b=clone(STANDARD_LAYOUT);b.jump.r=-0.05;return !validateLayout(a,VP).ok&&!validateLayout(b,VP).ok;});
t('FIX08c boundary touch allowed critical overlap rejected',()=>{const l=clone(STANDARD_LAYOUT);const rPx=0.055*VP.h*1.6;l.jump={x:0.75,y:0.70,r:0.055};l.burst={x:0.75,y:0.70-(2*rPx)/VP.h,r:0.055};const touchOk=validateLayout(l,VP).ok;l.burst.y+=2/VP.h;return touchOk&&!validateLayout(l,VP).ok;});
t('FIX08d extreme aspect consistent pixel geometry',()=>{const wide={w:2560,h:720};const l=clone(STANDARD_LAYOUT);return validateLayout(l,wide).ok&&!validateLayout({...clone(STANDARD_LAYOUT),jump:{x:0.99,y:0.5,r:0.055}},wide).ok;});

// Cross tests X01-X08
t('X01 safeStop plus joystick retouch plus buttons',()=>{const s=safeStopped();const j=px(STANDARD_LAYOUT.joystick);s.touchStart(1,j.x,j.y,0);s.touchMove(1,j.x+80,j.y);const jp=px(STANDARD_LAYOUT.jump);s.touchStart(2,jp.x,jp.y,0);for(let i=0;i<5;i++)s.step(16,16*i);return s.physics.velocity.x===0&&s.am.jumpCount===0;});
t('X02 custom save recreate touch new position action works',()=>{const s=fresh();s.layoutEditor.begin();s.layoutEditor.drag('jump',0.70,0.30);s.saveLayout();const s2=fresh({layoutText:s.serializeLayout()});const r=s2.touchStart(1,0.70*VP.w,0.30*VP.h,0);return r.ok&&s2.am.jumpCount===1;});
t('X03 reset plus Motion sole writer runtime',()=>{const s=fresh();s.saveCheckpoint();s.reset('checkpoint');s.reset('full');s.reset('local');return s.physics.writeLog.every(w=>w.source==='Motion')&&s.physics.writeLog.some(w=>w.op==='hardReset');});
t('X04 checkpoint snapshot plus topHit cooldown restore',()=>{const s=fresh();s.am.setMoveVector(1,0);s.am.topHit('c1',1000,{moving:true,validDirection:true,source:'move',moveVector:{x:1,y:0}});s.saveCheckpoint();s.am.topHitExit('c1');s.reset('checkpoint');s.am.setMoveVector(1,0);const r=s.am.topHit('c2',1200,{moving:true,validDirection:true,source:'move',moveVector:{x:1,y:0}});return !r.ok&&/cooldown|same-contact/.test(r.reason);});
t('X05 burst contact plus ledger unchanged then valid after recover',()=>{const s=fresh();s.am.qi=100;s.am.setMoveVector(1,0);s.am.requestBurst(0,0);const q=s.am.qi;s.am.topHit('c1',100,{moving:true,validDirection:true,source:'burst',moveVector:{x:1,y:0}});const during=s.am.qi===q;for(let i=0;i<80;i++)s.step(16,16*i);const r=s.am.topHit('c1',5000,{moving:true,validDirection:true,source:'move',moveVector:{x:1,y:0}});return during&&r.ok&&s.am.qi>q;});
t('X06 burst continuous steps displacement and exit',()=>{const s=fresh();s.am.qi=100;s.am.setMoveVector(1,0);s.am.requestBurst(0,0);let prev=s.physics.position.x,mono=true;for(let i=0;i<15;i++){s.step(16,16*i);if(s.physics.position.x<prev)mono=false;prev=s.physics.position.x;}for(let i=15;i<90;i++)s.step(16,16*i);return mono&&prev>1&&s.am.mode!=='burst';});
t('X07 multitouch plus touchCancel keeps joystick',()=>{const s=fresh();const j=px(STANDARD_LAYOUT.joystick);const b=px(STANDARD_LAYOUT.brace);s.touchStart(1,j.x,j.y,0);s.touchMove(1,j.x+60,j.y);s.touchStart(2,b.x,b.y,0);s.touchCancel(2,10);s.step(16,16);return s.input.ownerOf('joystick')===1&&s.am.brace===false&&s.physics.velocity.x!==0;});
t('X08 custom layout hotzone conflict landscape rejected save not applied',()=>{const s=fresh();s.layoutEditor.begin();const r=s.layoutEditor.drag('jump',STANDARD_LAYOUT.burst.x,STANDARD_LAYOUT.burst.y-0.12);return !r.ok;});

console.log(`TOTAL pass=${pass} fail=${fail}`);
if(process.env.RESULT_JSON){const {writeFileSync}=await import('node:fs');writeFileSync(process.env.RESULT_JSON,JSON.stringify({pass,fail,results},null,2));}
process.exit(fail?1:0);
