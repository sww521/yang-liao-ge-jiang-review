import assert from 'assert';
import {InputController} from '/home/hatch/workspace/yang-liao-ge-jiang-v2-next-test/assets/scripts/core.ts';
const executed=[];const c=new InputController();
executed.push('首次8');assert.strictEqual(c.topContact('crate',true),8,'首次8');
executed.push('持续0');assert.strictEqual(c.topContact('crate',true),0,'持续0');
c.topContact('crate',false);
executed.push('再结算7.5');assert.strictEqual(c.topContact('crate',true),7.5,'再结算7.5');
assert.deepStrictEqual(executed,['首次8','持续0','再结算7.5'],'FI09清单');
console.log('FI09 REAL PASS qi',c.sheep.qi.value);
