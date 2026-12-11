'use strict';
// 任务B-4：候选 main.js Node 真实加载检查。
// main.js 顶层只 require('fs')/require('path')，Editor 仅在函数体内引用，
// 故无需 stub Editor 即可真实 require；本脚本不打任何桩。
const path = require('path');
const mod = require(path.join(__dirname, 'candidate', 'main.js'));
const methods = (mod && mod.methods) || {};
const expected = ['trialRun', 'disassembleRun', 'confirmTrial', 'resetAll'];
let pass = 0, fail = 0;
for (const name of expected) {
    const ok = typeof methods[name] === 'function';
    console.log((ok ? 'PASS' : 'FAIL') + ' exports.methods.' + name + ' 是函数');
    if (ok) pass++; else fail++;
}
console.log('exports 键: ' + Object.keys(mod).join(','));
console.log('methods 键: ' + Object.keys(methods).join(','));
console.log('load/unload 类型: ' + typeof mod.load + '/' + typeof mod.unload);
console.log('通过 ' + pass + ' 失败 ' + fail);
process.exit(fail === 0 ? 0 : 1);
