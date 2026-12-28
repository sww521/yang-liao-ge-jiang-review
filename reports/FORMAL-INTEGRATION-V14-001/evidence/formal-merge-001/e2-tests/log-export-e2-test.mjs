// R1: path adapted only (../project/ -> ../../../formal-merge-candidate-001/) so the test runs against the final candidate; assertions unchanged.
import { readFileSync } from 'node:fs';
const { LogBuffer } = await import('../../../formal-merge-candidate-001/assets/scripts/d1/LogExport.ts');
const { resolveBuildGate } = await import('../../../formal-merge-candidate-001/assets/scripts/d1/BuildGate.ts');
let pass=0,fail=0;const ok=(n,c)=>{c?pass++:fail++;console.log((c?'PASS':'FAIL'),n);};
// normal export fields consistent
const b=new LogBuffer(20000);for(let i=0;i<5;i++)b.push('line'+i);
const t=b.serialize('D1-test');
ok('begin fields',t.startsWith('[EXPORT-BEGIN] runId=D1-test total=5 exported=5 dropped=0 complete=true'));
ok('end fields',t.endsWith('[EXPORT-END] total=5 exported=5 dropped=0 complete=true'));
ok('order preserved',t.indexOf('line0')<t.indexOf('line4'));
// overflow
const b2=new LogBuffer(20000);for(let i=0;i<20003;i++)b2.push('x'+i);
ok('overflow complete=false dropped=3',b2.complete===false&&b2.dropped===3&&b2.lines.length===20000&&b2.total===20003);
ok('overflow serialize marks incomplete',b2.serialize('r').includes('dropped=3 complete=false'));
// clipboard success/fail
let r1,r2;const wxOk={setClipboardData:o=>o.success()};const wxFail={setClipboardData:o=>o.fail()};
b.exportToClipboard('r',wxOk,null,(okv,s)=>r1={okv,s});
b.exportToClipboard('r',wxFail,null,(okv,s)=>r2={okv,s});
ok('clipboard success ok',r1.okv===true&&r1.s.includes('clipboard=ok'));
ok('clipboard fail marked FAIL not success',r2.okv===false&&r2.s.includes('clipboard=FAIL')&&!r2.s.includes('clipboard=ok'));
let r3;b.exportToClipboard('r',null,null,(okv,s)=>r3={okv,s});
ok('no clipboard channel FAIL',r3.okv===false&&r3.s.includes('clipboard=FAIL'));
// diagnostic gate
ok('formal diagnostic closed',resolveBuildGate('formal',{target:'formal',diagnostic:false},'wechatgame').diagnostic===false);
ok('E4 identity+switch diagnostic open',resolveBuildGate('E4-ReleaseDiagnostic',{target:'E4-ReleaseDiagnostic',diagnostic:true},'wechatgame').diagnostic===true);
const src=readFileSync(new URL('../../../formal-merge-candidate-001/assets/scripts/d1/ProductionAssembly.ts',import.meta.url),'utf8');
ok('LOG button via entry gate',src.includes('tryCreateLogButton(this.gate()'));
ok('exportLog via entry gate',src.includes('tryExportLog(this.gate()'));
console.log(`LOG-EXPORT pass=${pass} fail=${fail}`);process.exit(fail?1:0);
