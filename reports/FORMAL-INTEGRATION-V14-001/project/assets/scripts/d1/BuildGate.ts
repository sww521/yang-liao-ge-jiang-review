// 004: DEBUG (Creator debug mode) and DIAGNOSTIC (E4 test diagnostics)
// are independent. Diagnostic opens only for DEBUG build or for the
// audited E4-ReleaseDiagnostic test target with diagnostic=true.
// A diagnostic=true config on any other target is rejected fail-closed.
export interface DiagnosticConfig{target:string;diagnostic:boolean;}
export function validateDiagnosticConfig(cfg:DiagnosticConfig|undefined){
  if(!cfg) return {ok:false,error:'DIAGNOSTIC_CONFIG_MISSING'};
  if(cfg.diagnostic===true&&cfg.target!=='E4-ReleaseDiagnostic')
    return {ok:false,error:'DIAGNOSTIC_TARGET_MISMATCH target='+cfg.target};
  if(cfg.target!=='E4-ReleaseDiagnostic'&&cfg.target!=='formal')
    return {ok:false,error:'DIAGNOSTIC_TARGET_UNKNOWN target='+cfg.target};
  return {ok:true,error:''};
}
export function shouldHandleKeyboard(gate:{testKeys:boolean}){return gate.testKeys===true;}
export function resolveBuildGate(debug:boolean,cfg?:DiagnosticConfig){
  const v=validateDiagnosticConfig(cfg);
  const diagTest=v.ok&&cfg!==undefined&&cfg.target==='E4-ReleaseDiagnostic'&&cfg.diagnostic===true;
  const on=debug===true||diagTest;
  return Object.freeze({diagnostic:on,highFreqLog:on,robot:on,testKeys:on,
    diagnosticTarget:cfg?cfg.target:'',diagnosticError:v.ok?'':v.error});
}
