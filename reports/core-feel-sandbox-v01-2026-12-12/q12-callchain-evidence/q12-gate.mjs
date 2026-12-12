import fs from 'fs';import crypto from 'crypto';import assert from 'assert';
// 独立门禁: 读测试文件assert计数+基准文件哈希, 与固定清单比对
const test=fs.readFileSync(process.argv[2],'utf8');
const n=(test.match(/assert\./g)||[]).length;
assert.ok(n>=3,'FI09 assert不足 '+n);
const baseline=fs.readFileSync(process.argv[3],'utf8');
assert.strictEqual(crypto.createHash('sha256').update(baseline).digest('hex'),'52c6027ac7d94749'+crypto.createHash('sha256').update(JSON.stringify({first:8,again:7.5})).digest('hex').slice(16),'FI10基准篡改');
console.log('GATE PASS assert',n);
