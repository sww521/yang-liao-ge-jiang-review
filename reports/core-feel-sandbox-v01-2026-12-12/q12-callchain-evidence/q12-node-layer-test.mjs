import assert from 'assert';
import {InputController,collideStep} from '/home/hatch/workspace/yang-liao-ge-jiang-v2-next-test/assets/scripts/core.ts';
// A2手势层: qi满拉距>260 armed up burst
let c=new InputController(); c.sheep.qi.value=100;
c.down(1,0,0,1000,640); c.move(1,300,0); c.up(1,1100);
assert.strictEqual(c.sheep.qi.value,0,'A2 qi清零'); assert.ok(c.sheep.burstUntil>0,'A2 burstUntil');
console.log('A2 PASS qi=0 burstUntil',c.sheep.burstUntil);
// C1 settler层
let c2=new InputController();
assert.strictEqual(c2.topContact('crate',true),8,'C1首次8');
assert.strictEqual(c2.topContact('crate',true),0,'C1持续不重复');
assert.strictEqual(c2.topContact('crate',false),0,'C1释放');
assert.strictEqual(c2.topContact('crate',true),7.5,'C1再结算7.5');
console.log('C1 PASS qi',c2.sheep.qi.value);
// 移动层
let c3=new InputController(); c3.sheep.pos={x:3.6,z:0}; c3.sheep.vel={x:-6,z:0};
collideStep(c3.sheep,0.05,[{x:5,z:0,hx:0.7,hz:0.7,name:'crate'}]);
assert.ok(Math.abs(c3.sheep.pos.x-5)>=1.45,'C1移出接触界');
console.log('MOVE PASS x',c3.sheep.pos.x);
console.log('ALL PASS');
