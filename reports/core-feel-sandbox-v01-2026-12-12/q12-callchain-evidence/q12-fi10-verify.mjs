import crypto from 'crypto';import fs from 'fs';import assert from 'assert';
const expected='1223aeddfaa5e37a18b4f39d59bb411c84b8e459c3fe395366001d3efef7801d';
const actual=crypto.createHash('sha256').update(fs.readFileSync(process.argv[2])).digest('hex');
assert.strictEqual(actual,expected,'FI10门禁篡改 '+actual);
console.log('FI10 GATE SHA PASS');
