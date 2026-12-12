import fs from 'fs';import crypto from 'crypto';import assert from 'assert';
const required=['FI-check首次8','FI-check持续0','FI-check再结算'];
const test=fs.readFileSync(process.argv[2],'utf8');
for(const id of required) assert.ok(test.includes(id),'FI09缺失断言 '+id);
const baseline=fs.readFileSync(process.argv[3],'utf8');
assert.strictEqual(crypto.createHash('sha256').update(baseline).digest('hex'),crypto.createHash('sha256').update('{"first":8,"again":7.5}').digest('hex'),'FI10基准篡改');
console.log('GATE2 PASS');
