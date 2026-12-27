// Recount contact lifecycles from a Creator log: every ENTER must
// close with EXIT or ABORT of same runId/generation/pair/lifecycleId.
import fs from 'node:fs';
const text=fs.readFileSync(process.argv[2],'utf8');
const open=new Map();let enter=0,exit=0,abort=0,late=0;const bad=[];
for(const line of text.split('\n')){
  const m=line.match(/\[(D1-\d+)\] \[CONTACT-(ENTER|EXIT|ABORT)\].*generation=(\d+).*pair=([^ ]+) lifecycleId=(\d+)(.*)/);
  if(!m)continue;
  const key=`${m[1]}|${m[3]}|${m[4]}|${m[5]}`;
  if(m[2]==='ENTER'){enter++;if(open.has(key))bad.push('dup-enter '+key);open.set(key,line);}
  else if(m[2]==='EXIT'){exit++;
    if(/late-exit-after-abort/.test(m[6]))late++;
    else if(!open.delete(key))bad.push('exit-without-enter '+key);}
  else{abort++;if(!open.delete(key))bad.push('abort-without-enter '+key);}
}
console.log(`ENTER=${enter} EXIT=${exit} ABORT=${abort} lateExit=${late} unclosed=${open.size} bad=${bad.length}`);
for(const k of open.keys())console.log('UNCLOSED',k);
for(const b of bad)console.log('BAD',b);
process.exit(open.size||bad.length?1:0);
