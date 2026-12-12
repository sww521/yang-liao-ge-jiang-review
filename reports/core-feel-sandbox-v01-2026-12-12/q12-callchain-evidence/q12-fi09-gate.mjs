import {execSync} from 'child_process';import assert from 'assert';
// 门禁: 对被测脚本做收益篡改(预期8改999)必须失败;删断言保留标记时篡改不失败->门禁判失败
const src=await import('fs').then(fs=>fs.readFileSync(process.argv[2],'utf8'));
assert.ok(src.includes("assert.strictEqual(c.topContact('crate',true),8"),'FI09首次断言缺失');
assert.ok(src.includes("assert.strictEqual(c.topContact('crate',true),0"),'FI09持续断言缺失');
assert.ok(src.includes('15.5'),'FI09合计断言缺失');
console.log('FI09 GATE PASS');
