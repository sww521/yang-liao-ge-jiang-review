import { readFileSync } from 'node:fs';
const { resolveBuildGate, validateDiagnosticConfig } = await import('../../project/assets/scripts/d1/BuildGate.ts');
const { DIAGNOSTIC_CONFIG } = await import('../../project/assets/scripts/d1/DiagnosticSwitch.ts');
let pass=0,fail=0;const ok=(n,c)=>{c?pass++:fail++;console.log((c?'PASS':'FAIL'),n);};
// positive
ok('P1 DEBUG=false+DIAGNOSTIC=true(E4) diagnostic open',resolveBuildGate(false,{target:'E4-ReleaseDiagnostic',diagnostic:true}).diagnostic===true);
ok('P2 DEBUG=true diagnostic open',resolveBuildGate(true,{target:'formal',diagnostic:false}).diagnostic===true);
const src=readFileSync(new URL('../../project/assets/scripts/d1/ProductionAssembly.ts',import.meta.url),'utf8');
ok('P3 LOG button created only diagnostic',src.includes("if(BUILD.diagnostic)mk('LOG'"));
ok('P4 exportLog gated at entry',src.includes('private exportLog(){if(!BUILD.diagnostic)return;'));
ok('P5 clipboard only via exportLog', (src.match(/exportToClipboard/g)||[]).length===1);
ok('P6 BUILD from DEBUG+DIAGNOSTIC_CONFIG unique source',src.includes('resolveBuildGate(DEBUG,DIAGNOSTIC_CONFIG)'));
// negative
ok('N1 formal DEBUG=false+DIAGNOSTIC=false closed',resolveBuildGate(false,{target:'formal',diagnostic:false}).diagnostic===false);
ok('N2 formal target diagnostic=true rejected fail-closed',resolveBuildGate(false,{target:'formal',diagnostic:true}).diagnostic===false&&resolveBuildGate(false,{target:'formal',diagnostic:true}).diagnosticError.includes('MISMATCH'));
ok('N3 missing config rejected',validateDiagnosticConfig(undefined).ok===false&&resolveBuildGate(false,undefined).diagnostic===false);
ok('N4 unknown target rejected',validateDiagnosticConfig({target:'x',diagnostic:true}).ok===false&&resolveBuildGate(false,{target:'x',diagnostic:true}).diagnostic===false);
ok('N5 repo default switch is formal closed',DIAGNOSTIC_CONFIG.target==='formal'&&DIAGNOSTIC_CONFIG.diagnostic===false);
ok('N6 E4 target diagnostic=false closed',resolveBuildGate(false,{target:'E4-ReleaseDiagnostic',diagnostic:false}).diagnostic===false);
console.log(`DIAGNOSTIC-GATE pass=${pass} fail=${fail}`);
process.exit(fail?1:0);
