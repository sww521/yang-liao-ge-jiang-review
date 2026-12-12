import assert from 'assert';
import {InputController} from './core.ts';
const c=new InputController();
assert.strictEqual(c.topContact('crate',true),8,'首次8');
assert.strictEqual(c.topContact('crate',true),0,'持续0');
c.topContact('crate',false);
assert.strictEqual(c.topContact('crate',true),7.5,'再结算7.5');
assert.strictEqual(c.sheep.qi.value,15.5,'qi合计');
console.log('FI09 REAL PASS qi',c.sheep.qi.value);
