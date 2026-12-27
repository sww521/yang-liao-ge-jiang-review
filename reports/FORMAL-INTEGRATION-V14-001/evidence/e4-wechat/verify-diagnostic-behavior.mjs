const { resolveBuildGate: rbg } = await import('../../project/assets/scripts/d1/BuildGate.ts');
const resolveBuildGate=(i,c)=>rbg(i,c,'wechatgame'); // 006: actual-target factor
const { tryCreateLogButton, handleLogTap, tryExportLog } = await import('../../project/assets/scripts/d1/DiagnosticEntry.ts');
const { LogBuffer } = await import('../../project/assets/scripts/d1/LogExport.ts');
let pass=0,fail=0;const ok=(n,c)=>{c?pass++:fail++;console.log((c?'PASS':'FAIL'),n);};
const E4={target:'E4-ReleaseDiagnostic',diagnostic:true},F={target:'formal',diagnostic:false};
// matrix (DEBUG is not an input to authorization at all)
ok('M1 formal/false closed',resolveBuildGate('formal',F).diagnostic===false);
ok('M2 formal identity + E4 switch injected rejected',resolveBuildGate('formal',E4).diagnostic===false);
ok('M3 E4/true open',resolveBuildGate('E4-ReleaseDiagnostic',E4).diagnostic===true);
ok('M4 E4/false closed',resolveBuildGate('E4-ReleaseDiagnostic',{target:'E4-ReleaseDiagnostic',diagnostic:false}).diagnostic===false);
ok('M5 wrong target rejected',resolveBuildGate('wechat-release',E4).diagnostic===false);
ok('M6 missing identity rejected',resolveBuildGate(undefined,E4).diagnostic===false&&resolveBuildGate('',E4).diagnostic===false);
ok('M7 type errors rejected',resolveBuildGate('E4-ReleaseDiagnostic',{target:'E4-ReleaseDiagnostic',diagnostic:'true'}).diagnostic===false&&resolveBuildGate(123,E4).diagnostic===false&&resolveBuildGate('E4-ReleaseDiagnostic',null).diagnostic===false);
ok('M8 identity/switch conflict rejected',resolveBuildGate('E4-ReleaseDiagnostic',F).diagnostic===false);
// behavior call chain with counters
function chain(gate){let created=0,exported=0,clip=0;const buf=new LogBuffer(10);buf.push('x');
 const wx={setClipboardData:o=>{clip++;o.success();}};
 tryCreateLogButton(gate,()=>created++);
 handleLogTap(gate,()=>tryExportLog(gate,()=>{exported++;buf.exportToClipboard('r',wx,null,()=>{});}));
 tryExportLog(gate,()=>{exported++;buf.exportToClipboard('r',wx,null,()=>{});});
 return {created,exported,clip};}
let r=chain(resolveBuildGate('formal',F)); ok('B1 formal: no button/export/clipboard',r.created===0&&r.exported===0&&r.clip===0);
r=chain(resolveBuildGate('formal',E4)); ok('B2 formal+injected E4 switch: all rejected',r.created===0&&r.exported===0&&r.clip===0);
r=chain(resolveBuildGate('E4-ReleaseDiagnostic',E4)); ok('B3 E4 legal: button+tap+export+clipboard',r.created===1&&r.exported===2&&r.clip===2);
r=chain(resolveBuildGate(undefined,E4)); ok('B4 missing identity: all rejected',r.created===0&&r.clip===0);
r=chain(resolveBuildGate('E4-ReleaseDiagnostic',F)); ok('B5 conflict: all rejected',r.created===0&&r.clip===0);
console.log(`DIAGNOSTIC-BEHAVIOR pass=${pass} fail=${fail} skipped=0`);
process.exit(fail?1:0);
