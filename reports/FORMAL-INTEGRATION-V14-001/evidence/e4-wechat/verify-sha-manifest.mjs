import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
const lines=readFileSync(new URL('./005-changed-files-sha256.txt',import.meta.url),'utf8').trim().split('\n').filter(l=>l&&!l.startsWith('#'));
let fail=0;const seen=new Set();
for(const l of lines){const [sha,size,...rest]=l.split(' ');const path=rest.join(' ');
 if(seen.has(path)){fail++;console.log('FAIL duplicate',path);} seen.add(path);
 const b=readFileSync(new URL('../../../../'+path,import.meta.url));
 const h=createHash('sha256').update(b).digest('hex');
 if(h!==sha||b.length!==Number(size)){fail++;console.log('FAIL',path);} }
console.log(`SHA-MANIFEST files=${lines.length} fail=${fail}`);process.exit(fail?1:0);
