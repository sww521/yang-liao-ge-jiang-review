// YLJ-S3-NEXT-MOTION-ISOLATION-002 E2 tests. Pure logic only, NOT Creator/device evidence.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { STANDARD_LAYOUT, validateLayout, serializeLayout, parseLayout, LayoutEditor } from '../src/LayoutCore.ts';
import { InputCore } from '../src/InputCore.ts';
import { MotionSystem } from '../src/MotionSystem.ts';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = f => readFileSync(join(root, 'src', f), 'utf8');
let pass = 0, fail = 0; const results = [];
const t = (n, c, x = '') => { c ? pass++ : fail++; results.push({ name: n, pass: !!c, detail: String(x) }); console.log(`${c ? 'PASS' : 'FAIL'} ${n} ${x}`); };
const VP = { w: 1280, h: 720 };
const px = (c, dx = 0, dy = 0) => ({ x: c.x * VP.w + dx, y: c.y * VP.h + dy });
const fresh = () => new MotionSystem({ viewport: VP });

// A architecture
t('A1 Input does not write physics', !/velocity|position\s*=|impulse/.test(src('InputCore.ts')));
t('A2 ActionManager sole state authority', /class ActionManager/.test(src('ActionManager.ts')) && !/(?<![=!<>])mode\s*=(?!=)/.test(src('InputCore.ts') + src('MotionCore.ts')));
t('A3 Motion sole physics writer', /SOLE_PHYSICS_WRITER/.test(src('MotionCore.ts')) && !/applyCommand/.test(src('ActionManager.ts') + src('InputCore.ts')));
t('A4 Bullet order sync-step-emit', (() => { const s = fresh(); s.step(16, 0); return s.physics.order.join(',') === 'sync,step,emitEvents'; })());
t('A5 Visual read-only no root write', (() => { const s = fresh(); const v = s.visualSignal(); return v.semantic && !('setPosition' in v) && !/position\s*=/.test(src('VisualSignal.ts')); })());

// B layout
t('B1 standard layout valid', validateLayout(STANDARD_LAYOUT).ok);
t('B2 custom drag moves control', (() => { const e = new LayoutEditor(STANDARD_LAYOUT); e.begin(); const r = e.drag('jump', 0.7, 0.3); return r.ok && Math.abs(e.draft.jump.x - 0.7) < 1e-9; })());
t('B3 save cancel reread', (() => { const e = new LayoutEditor(STANDARD_LAYOUT); e.begin(); e.drag('jump', 0.7, 0.3); e.cancel(); const cancelled = e.current.jump.x === STANDARD_LAYOUT.jump.x; e.begin(); e.drag('jump', 0.7, 0.3); const saved = e.save(); const back = parseLayout(serializeLayout(saved)); return cancelled && back.ok && Math.abs(back.layout.jump.x - 0.7) < 1e-9; })());
t('B4 restore standard', (() => { const e = new LayoutEditor(STANDARD_LAYOUT); e.begin(); e.drag('burst', 0.6, 0.2); e.save(); e.restoreStandard(); return e.current.burst.x === STANDARD_LAYOUT.burst.x; })());
t('B5 safe area rejects out of bounds', (() => { const e = new LayoutEditor(STANDARD_LAYOUT); e.begin(); return !e.drag('jump', 0.99, 0.5).ok; })());
t('B6 overlap rejected', (() => { const e = new LayoutEditor(STANDARD_LAYOUT); e.begin(); return !e.drag('jump', STANDARD_LAYOUT.burst.x, STANDARD_LAYOUT.burst.y).ok; })());
t('B7 corrupt config falls back standard', (() => { const r = parseLayout('{bad json'); const r2 = parseLayout(JSON.stringify({ version: 99 })); return !r.ok && r.layout === STANDARD_LAYOUT && !r2.ok; })());
t('B8 editing does not trigger actions', (() => { const s = fresh(); s.layoutEditor.begin(); const p = px(STANDARD_LAYOUT.jump); const r = s.touchStart(1, p.x, p.y, 0); return r.ignored === 'editing' && s.am.mode === 'idle'; })());

// C multitouch
t('C1 touchId bind and release own only', (() => { const s = fresh(); const j = px(STANDARD_LAYOUT.joystick); const b = px(STANDARD_LAYOUT.brace); s.touchStart(1, j.x, j.y, 0); s.touchStart(2, b.x, b.y, 0); s.touchEnd(2, 10); return s.input.ownerOf('joystick') === 1 && s.input.ownerOf('brace') === null; })());
t('C2 second finger cannot steal joystick', (() => { const s = fresh(); const j = px(STANDARD_LAYOUT.joystick); s.touchStart(1, j.x, j.y, 0); const r = s.touchStart(2, j.x + 5, j.y, 0); return !r.ok && s.input.ownerOf('joystick') === 1; })());
t('C3 joystick plus brace combo', (() => { const s = fresh(); const j = px(STANDARD_LAYOUT.joystick); const b = px(STANDARD_LAYOUT.brace); s.touchStart(1, j.x, j.y, 0); s.touchMove(1, j.x + 60, j.y); s.touchStart(2, b.x, b.y, 0); return s.am.brace === true && s.input.vector.x > 0.5; })());
t('C4 joystick plus jump and burst legal', (() => { const s = fresh(); s.am.qi = 100; const j = px(STANDARD_LAYOUT.joystick); s.touchStart(1, j.x, j.y, 0); const jp = px(STANDARD_LAYOUT.jump); const r1 = s.touchStart(2, jp.x, jp.y, 0); s.step(16, 0); for (let i = 0; i < 140 && s.am.mode === 'air'; i++) s.step(16, 16 * (i + 1)); const bp = px(STANDARD_LAYOUT.burst); const r2 = s.touchStart(3, bp.x, bp.y, 2000); return r1.ok && r2.ok && s.am.mode === 'burst'; })());
t('C5 slide out keeps joystick binding', (() => { const s = fresh(); const j = px(STANDARD_LAYOUT.joystick); s.touchStart(1, j.x, j.y, 0); s.touchMove(1, j.x + 500, j.y); return s.input.ownerOf('joystick') === 1 && s.input.vector.x === 1; })());
t('C6 edge trigger no repeat on slide', (() => { const s = fresh(); const jp = px(STANDARD_LAYOUT.jump); s.touchStart(1, jp.x, jp.y, 0); const before = s.am.jumpCount; s.touchMove(1, jp.x + 200, jp.y); s.touchMove(1, jp.x, jp.y); return s.am.jumpCount === before && before === 1; })());
t('C7 focus loss clears all touches and brace', (() => { const s = fresh(); const j = px(STANDARD_LAYOUT.joystick); const b = px(STANDARD_LAYOUT.brace); s.touchStart(1, j.x, j.y, 0); s.touchMove(1, j.x + 60, j.y); s.touchStart(2, b.x, b.y, 0); s.onFocusLost('background'); return s.input.activeCount === 0 && s.input.vector.x === 0 && s.am.brace === false; })());
t('C8 other finger cannot release brace', (() => { const s = fresh(); const b = px(STANDARD_LAYOUT.brace); s.touchStart(1, b.x, b.y, 0); s.touchEnd(99, 10); return s.am.brace === true; })());

// D arbitration
t('D1 airborne burst rejected with reason', (() => { const s = fresh(); s.am.qi = 100; s.am.requestJump(0, 0); const r = s.am.requestBurst(1, 16); return !r.ok && /air/.test(r.reason); })());
t('D2 burst jump rejected no delayed jump', (() => { const s = fresh(); s.am.qi = 100; s.am.requestBurst(0, 0); const r = s.am.requestJump(1, 16); for (let i = 0; i < 80; i++) s.step(16, 16 * i); return !r.ok && s.am.jumpCount === 0; })());
t('D3 recover burst rejected', (() => { const s = fresh(); s.am.qi = 100; s.am.requestBurst(0, 0); for (let i = 0; i < 30 && s.am.mode === 'burst'; i++) s.step(16, 16 * i); const r = s.am.requestBurst(99, 5000); return s.am.mode === 'recover' && !r.ok && /recover/.test(r.reason); })());
t('D4 brace jump rejected until release', (() => { const s = fresh(); s.am.setBrace(true, 0); const r = s.am.requestJump(1, 16); s.am.setBrace(false, 32); const r2 = s.am.requestJump(2, 48); return !r.ok && /brace/.test(r.reason) && r2.ok; })());
t('D5 brace joystick move accepted', (() => { const s = fresh(); s.am.setBrace(true, 0); s.am.setMoveVector(1, 0); s.step(16, 0); return s.physics.velocity.x !== 0; })());
t('D6 reset rejects normal actions', (() => { const s = fresh(); s.am.beginReset(); const r = s.am.requestJump(1, 0); return !r.ok && /reset/.test(r.reason); })());
t('D7 same step no duplicate burst settle', (() => { const s = fresh(); s.am.qi = 100; s.am.requestBurst(5, 0); const q = s.am.qi; const r = s.am.requestBurst(5, 0); return !r.ok && s.am.qi === q; })());

// E reset
const dirty = () => { const s = fresh(); s.world.roads.add('road1'); s.world.crates.c1 = 'moved'; s.world.mechanisms.gate = 'open'; s.world.rescue = 'done'; s.world.progress = 3; s.am.qi = 55; s.am.q12 = 7; s.physics.position.x = 9; return s; };
t('E1 local reset keeps qi roads rescue progress', (() => { const s = dirty(); const r = s.reset('local'); return r.ok && s.am.qi === 55 && s.world.roads.has('road1') && s.world.rescue === 'done' && s.world.progress === 3 && s.physics.position.x === s.world.safePoint.x; })());
t('E2 checkpoint reset restores snapshot', (() => { const s = dirty(); s.saveCheckpoint(); s.am.qi = 5; s.world.progress = 9; s.world.rescue = 'lost'; const r = s.reset('checkpoint'); return r.ok && s.am.qi === 55 && s.world.progress === 3 && s.world.rescue === 'done'; })());
t('E3 full reset initializes keeps history', (() => { const s = dirty(); s.world.history.runs = 4; const r = s.reset('full'); return r.ok && s.am.qi === s.am.params.qiInitial && s.world.progress === 1 && s.world.rescue === 'pending' && s.world.history.runs === 4 && !s.world.roads.has('road1'); })());
t('E4 reset clears touches input velocity', (() => { const s = dirty(); const j = px(STANDARD_LAYOUT.joystick); s.touchStart(1, j.x, j.y, 0); s.touchMove(1, j.x + 60, j.y); s.step(16, 0); s.reset('local'); return s.input.activeCount === 0 && s.input.vector.x === 0 && s.physics.velocity.x === 0; })());
t('E5 reset failure enters safe stop', (() => { const s = dirty(); const r = s.reset('checkpoint', { corruptSnapshot: true }); return !r.ok && s.am.mode === 'safeStop' && !!r.reason; })());
t('E6 reset sequence order', (() => { const s = dirty(); s.reset('local'); return s.lastResetSequence.join(',') === 'lockInput,clearTouches,clearBuffer,clearVelocityContacts,readType,restore,syncPhysics,validate,openInput'; })());
t('E7 burst spent not refunded on local reset', (() => { const s = fresh(); s.am.qi = 100; s.am.requestBurst(0, 0); const q = s.am.qi; s.reset('local'); return s.am.qi === q; })());

// F qi
t('F1 top hit accumulates no cost', (() => { const s = fresh(); s.am.setMoveVector(1,0); const q0 = s.am.qi; const r = s.am.topHit('crate1', 0, {moving:true,validDirection:true,source:'move',moveVector:{x:1,y:0}}); return r.ok && s.am.qi > q0; })());
t('F2 burst cost settled once', (() => { const s = fresh(); s.am.qi = 100; s.am.requestBurst(0, 0); return s.am.qi === 100 - s.am.params.burstCost; })());
t('F3 brace drains over time', (() => { const s = fresh(); s.am.qi = 50; s.am.setBrace(true, 0); for (let i = 0; i < 60; i++) s.step(16, 16 * i); return s.am.qi < 50; })());
t('F4 qi cap', (() => { const s = fresh(); s.am.setMoveVector(1,0); s.am.qi = 99; s.am.topHit('c1', 0, {moving:true,validDirection:true,source:'move',moveVector:{x:1,y:0}}); return s.am.qi === s.am.params.qiMax; })());
t('F5 650ms cooldown blocks repeat gain and burst', (() => { const s = fresh(); s.am.setMoveVector(1,0); s.am.qi = 100; s.am.topHit('c1', 0, {moving:true,validDirection:true,source:'move',moveVector:{x:1,y:0}}); const q = s.am.qi; const r = s.am.topHit('c2', 100, {moving:true,validDirection:true,source:'move',moveVector:{x:1,y:0}}); s.am.requestBurst(1, 1000); for (let i = 0; i < 80; i++) s.step(16, 1000 + 16 * i); s.am.qi = 100; const r2 = s.am.requestBurst(99, 1600); return !r.ok && s.am.qi === 100 && !r2.ok && /cooldown/.test(r2.reason); })());
t('F6 same contact no repeat settle until exit', (() => { const s = fresh(); s.am.setMoveVector(1,0); s.am.topHit('c1', 0, {moving:true,validDirection:true,source:'move',moveVector:{x:1,y:0}}); const q = s.am.qi; s.am.topHit('c1', 5000, {moving:true,validDirection:true,source:'move',moveVector:{x:1,y:0}}); const same = s.am.qi === q; s.am.topHitExit('c1'); s.am.topHit('c1', 6000, {moving:true,validDirection:true,source:'move',moveVector:{x:1,y:0}}); return same && s.am.qi > q; })());
t('F7 insufficient qi burst rejected', (() => { const s = fresh(); s.am.qi = 1; const r = s.am.requestBurst(0, 0); return !r.ok && /qi/.test(r.reason) && s.am.qi === 1; })());
t('F8 params TEST-ONLY flag', fresh().am.params.testOnly === true);

console.log(`TOTAL pass=${pass} fail=${fail}`);
if (process.env.RESULT_JSON) { const { writeFileSync } = await import('node:fs'); writeFileSync(process.env.RESULT_JSON, JSON.stringify({ pass, fail, results }, null, 2)); }
process.exit(fail ? 1 : 0);
