import fs from 'fs';
const src='/home/hatch/workspace/yang-liao-ge-jiang-v2-next-test/assets/scripts/';
let s=fs.readFileSync(src+'Sandbox.ts','utf8');
s=s.replace(/@ccclass.*\n/,'').replace('Vec, ','').replace("from './core'","from './core.ts'");
fs.mkdirSync('/tmp/q12clean/node_modules/cc',{recursive:true});
fs.writeFileSync('/tmp/q12clean/Sandbox.ts',s);
fs.copyFileSync(src+'core.ts','/tmp/q12clean/core.ts');
console.log('fixture built, tryTopHit burst branch:', s.includes('burst ? 0'));
