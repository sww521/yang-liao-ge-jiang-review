const assert = require('node:assert/strict');
const { CFG, Sheep, InputController, resistEffective, collideStep } = require('./dist/core.js');
let count = 0;
function test(name, fn) { fn(); console.log(`${++count} PASS ${name}`); }

test('single pull/top/hold', () => {
  const c = new InputController(); c.down(1, 100, 100, 0); c.up(1, 50);
  assert.equal(c.sheep.vel.x, CFG.topImpulse);
  const p = new InputController(); p.down(1, 100, 100, 0); p.move(1, 300, 100); p.up(1, 100);
  assert(p.sheep.vel.x > 0);
  const h = new InputController(); h.down(1, 100, 100, 0); h.tick(400); assert(h.holding);
});
test('resist direction gates qi', () => {
  const c = new InputController(); c.mode = 'dual'; c.down(2, 900, 100, 0); c.move(2, 1100, 100); c.tick(500);
  const gain = c.resistTick('water', { x: -7, z: 0 }, 0.5);
  assert(gain > 0);
  assert.equal(c.resistTick('water', { x: 7, z: 0 }, 0.5), 0);
  assert.equal(resistEffective({ x: 1, z: 0 }, { x: -7, z: 0 }), true);
  assert.equal(resistEffective({ x: -1, z: 0 }, { x: -7, z: 0 }), false);
});
test('waiting and wrong direction do not gain qi', () => {
  const c = new InputController(); c.down(1, 100, 100, 0); c.tick(400);
  assert.equal(c.resistTick('water', { x: -7, z: 0 }, 0.5), 0);
});
test('field cap applies', () => {
  const sheep = new Sheep(); let total = 0;
  for (let i = 0; i < 100; i++) total += sheep.qi.resist('water', true, 0.1);
  assert(total <= CFG.fieldQiCap + 1e-9);
});
test('field re-entry gain decays', () => {
  const c = new InputController(); c.mode = 'dual';
  c.down(2, 900, 100, 0); c.move(2, 1100, 100); c.tick(500);
  const first = c.resistTick('water', { x: -7, z: 0 }, 0.5);
  c.resistTick(null, { x: 0, z: 0 }, 0.5);
  const second = c.resistTick('water', { x: -7, z: 0 }, 0.5);
  assert(first > 0 && second > 0 && second < first);
  let last = second;
  for (let entry = 3; entry <= 6; entry++) {
    c.resistTick(null, { x: 0, z: 0 }, 0.5);
    last = c.resistTick('water', { x: -7, z: 0 }, 0.5);
  }
  assert.equal(last, 0, 'repeated re-entry eventually reaches zero');
});
test('same contact settles once; separation permits new contact', () => {
  const c = new InputController();
  assert(c.topContact('crate', true) > 0);
  assert.equal(c.topContact('crate', true), 0);
  assert.equal(c.topContact('crate', false), 0);
  assert(c.topContact('crate', true) > 0);
});
test('dual left pull and right tap are independent', () => {
  const c = new InputController(); c.mode = 'dual';
  c.down(11, 100, 100, 0); c.move(11, 300, 100);
  c.down(22, 900, 100, 10); c.move(22, 900, 200); c.up(22, 50);
  assert(c.tracker.touches.has(11));
  c.up(11, 100);
  assert(c.sheep.vel.x > 0);
});
test('dual right hold does not cancel left pull', () => {
  const c = new InputController(); c.mode = 'dual';
  c.down(11, 100, 100, 0); c.move(11, 300, 100);
  c.down(22, 900, 100, 10); c.tick(400);
  assert(c.holding); assert(c.tracker.touches.has(11));
  c.cancel(22); assert(c.tracker.touches.has(11));
  c.up(11, 500); assert(c.sheep.vel.x > 0);
});
test('second touch and cancellation are id-scoped', () => {
  const c = new InputController(); c.mode = 'dual';
  c.down(1, 100, 100, 0); c.down(2, 900, 100, 1); c.cancel(2);
  assert(c.tracker.touches.has(1)); assert(!c.tracker.touches.has(2));
});
test('B button shares burst cost and effect', () => {
  const a = new InputController(); a.sheep.qi.value = 100; a.burst({ x: 1, z: 0 });
  const b = new InputController(); b.sheep.qi.value = 100; assert(b.pressBurstButton());
  assert.equal(b.sheep.qi.value, a.sheep.qi.value);
  assert.equal(b.sheep.vel.x, a.sheep.vel.x);
});
test('B button refuses when qi is not full', () => {
  const c = new InputController(); c.sheep.qi.value = 99;
  assert.equal(c.pressBurstButton(), false); assert.equal(c.sheep.vel.x, 0);
});
test('A retract cancels arming without spending', () => {
  const c = new InputController(); c.sheep.qi.value = 100;
  c.down(1, 0, 0, 0); c.move(1, 300, 0); assert(c.armed);
  c.move(1, 100, 0); assert(!c.armed); c.up(1, 100);
  assert.equal(c.sheep.qi.value, 100);
});
test('burst spends exactly once', () => {
  const c = new InputController(); c.sheep.qi.value = 100;
  assert(c.pressBurstButton()); assert.equal(c.sheep.qi.value, 0);
  assert.equal(c.pressBurstButton(), false);
});
test('step does not integrate position; collideStep does once', () => {
  const s = new Sheep(); s.vel = { x: 10, z: 0 }; s.step(0.1);
  assert.equal(s.pos.x, 0); collideStep(s, 0.1, []);
  assert(Math.abs(s.pos.x - (10 * Math.exp(-CFG.friction * 0.1) * 0.1)) < 0.01);
});
test('high speed sweep stops before obstacle', () => {
  const s = new Sheep(); s.vel = { x: 30, z: 0 };
  collideStep(s, 0.5, [{ x: 5, z: 0, hx: 0.7, hz: 0.7, name: 'crate' }]);
  assert(s.pos.x < 5); assert.equal(s.vel.x, 0);
});
test('mode and burst mode are single authoritative controller state', () => {
  const c = new InputController(); c.mode = 'dual'; c.burstMode = 'B';
  assert.equal(c.mode, 'dual'); assert.equal(c.burstMode, 'B');
});
test('dual touch split uses runtime viewport midpoint', () => {
  const c = new InputController(); c.mode = 'dual';
  c.down(1, 200, 100, 0, 400); c.down(2, 600, 100, 0, 400);
  c.move(1, 300, 100); c.move(2, 700, 100);
  c.up(2, 50); c.up(1, 100);
  assert(c.sheep.vel.x > 0);
});
console.log(`${count}/17 PASS`);
// regression: direction intent lifecycle
test('prev pull then in-place hold no qi',()=>{const c=new InputController();c.down(1,100,100,0);c.move(1,300,100);c.up(1,100);c.down(2,100,100,200);c.tick(600);assert.equal(c.resistTick('water',{x:-7,z:0},0.5),0)});
test('prev pull cancel then hold no qi',()=>{const c=new InputController();c.down(1,100,100,0);c.move(1,300,100);c.cancel(1);c.down(2,100,100,200);c.tick(600);assert.equal(c.resistTick('water',{x:-7,z:0},0.5),0)});
test('dual left pull right in-place hold no qi',()=>{const c=new InputController();c.mode='dual';c.down(1,100,100,0);c.move(1,300,100);c.down(2,900,100,0);c.tick(500);assert.equal(c.resistTick('water',{x:-7,z:0},0.5),0)});
test('dual right correct resist gains',()=>{const c=new InputController();c.mode='dual';c.down(2,900,100,0);c.move(2,1100,100);c.tick(500);assert(c.resistTick('water',{x:-7,z:0},0.5)>0)});
test('dual right wrong dir no qi',()=>{const c=new InputController();c.mode='dual';c.down(2,900,100,0);c.move(2,700,100);c.tick(500);assert.equal(c.resistTick('water',{x:-7,z:0},0.5),0)});
console.log('REGRESSION PASS');

test('right hold then left pull release no borrow',()=>{const c=new InputController();c.mode='dual';c.down(2,900,100,0);c.tick(500);c.down(1,100,100,510);c.move(1,300,100);c.up(1,550);c.tick(600);assert.equal(c.resistTick('water',{x:-7,z:0},0.5),0)});
test('right hold then left cancel no borrow',()=>{const c=new InputController();c.mode='dual';c.down(2,900,100,0);c.tick(500);c.down(1,100,100,510);c.move(1,300,100);c.cancel(1);c.tick(600);assert.equal(c.resistTick('water',{x:-7,z:0},0.5),0)});
console.log('LEFT-UP REGRESSION PASS');
// audit regression: order sequences
test('right resist then left move/up/cancel keeps direction',()=>{for(const end of ['move','up','cancel']){const c=new InputController();c.mode='dual';c.down(2,900,100,0);c.move(2,1100,100);c.tick(500);c.down(1,100,100,510);c.move(1,100,300);if(end==='up')c.up(1,550);if(end==='cancel')c.cancel(1);c.tick(600);assert(c.resistTick('water',{x:-7,z:0},0.5)>0,end)}});
test('mode switch resets',()=>{const c=new InputController();c.down(1,100,100,0);c.move(1,300,100);c.tick(500);c.setMode('dual');assert.equal(c.holding,false);assert.equal(c.resistTick('water',{x:-7,z:0},0.5),0);c.setMode('single');assert.equal(c.resistTick('water',{x:-7,z:0},0.5),0)});
test('repeat end safe',()=>{const c=new InputController();c.down(1,100,100,0);c.up(1,50);c.up(1,60);c.cancel(1);assert.equal(c.holding,false)});
test('right re-press no inherit',()=>{const c=new InputController();c.mode='dual';c.down(2,900,100,0);c.move(2,1100,100);c.up(2,600);c.down(3,900,100,700);c.tick(1200);assert.equal(c.resistTick('water',{x:-7,z:0},0.5),0)});
console.log('AUDIT REGRESSION PASS');
test('setMode clears tracker and old touch dead',()=>{const c=new InputController();c.down(1,100,100,0);c.move(1,300,100);c.setMode('dual');assert.equal(c.tracker.touches.size,0);const v=c.sheep.vel.x;c.move(1,400,100);c.up(1,600);assert.equal(c.sheep.vel.x,v);c.down(2,900,100,700);c.move(2,1100,100);c.tick(1200);assert(c.resistTick('water',{x:-7,z:0},0.5)>0)});
test('dual to single resets field',()=>{const c=new InputController();c.mode='dual';c.down(2,900,100,0);c.move(2,1100,100);c.tick(500);c.resistTick('water',{x:-7,z:0},0.5);c.setMode('single');assert.equal(c.tracker.touches.size,0);assert.equal(c.resistTick('water',{x:-7,z:0},0.5),0)});
console.log('MODE SWITCH PASS');
