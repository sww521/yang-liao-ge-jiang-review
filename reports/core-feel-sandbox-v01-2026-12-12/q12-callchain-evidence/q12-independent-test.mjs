import fs from 'fs';import crypto from 'crypto';import {execSync} from 'child_process';
const here=new URL('.',import.meta.url).pathname;
const srcDir=here+'../';
let s=fs.readFileSync(srcDir+'Sandbox.ts','utf8');
const orig=s;
s=s.replace(/@ccclass.*\n/,'').replace('Vec, ','').replace("from './core'","from './core.ts'");
const fn=(t)=>t.slice(t.indexOf('private tryTopHit'),t.indexOf('private clearSeparated'));
if(fn(orig)!==fn(s)){console.error('tryTopHit mismatch');process.exit(1)}
console.log('tryTopHit identical, sha',crypto.createHash('sha256').update(orig).digest('hex'));
fs.writeFileSync(here+'q12-source-transform.diff','-@ccclass装饰器行\n-Vec类型导入\n-core路径改core.ts\ntryTopHit函数体逐字一致\n');
const work='/tmp/q12ind-'+Date.now();fs.mkdirSync(work+'/node_modules/cc',{recursive:true});
fs.writeFileSync(work+'/Sandbox.ts',s);fs.copyFileSync(srcDir+'core.ts',work+'/core.ts');
fs.copyFileSync(here+'q12-cc-stub.mjs',work+'/node_modules/cc/index.js');
fs.writeFileSync(work+'/node_modules/cc/package.json','{"name":"cc","type":"module","exports":{".":"./index.js"}}');
fs.copyFileSync(here+'q12-callchain-test.mjs',work+'/run.mjs');
console.log(execSync('node run.mjs',{cwd:work}).toString());
