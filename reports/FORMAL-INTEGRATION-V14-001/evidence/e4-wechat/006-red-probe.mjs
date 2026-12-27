// 006 red probe on 005 baseline: formal build mis-carrying E4 identity+switch
const { resolveBuildGate } = await import('../../project/assets/scripts/d1/BuildGate.ts');
const r = resolveBuildGate('E4-ReleaseDiagnostic', {target:'E4-ReleaseDiagnostic', diagnostic:true});
console.log('formal scene + mis-carried E4 identity file + E4 switch file => diagnostic =', r.diagnostic);
console.log(r.diagnostic ? 'RED: A9 violated, replaceable constants authorize diagnostics' : 'GREEN');
process.exit(r.diagnostic ? 1 : 0);
