// 005: DEBUG never authorizes diagnostics. Authorization requires BOTH
// an independent build identity (BuildIdentity.ts, generated per build
// entry) AND a matching diagnostic switch. Any missing/conflicting/
// mistyped input fails closed.
export interface DiagnosticConfig{target:string;diagnostic:boolean;}
export function resolveDiagnosticAuthorization(identity:unknown,cfg:unknown){
  const c=cfg as DiagnosticConfig|undefined;
  if(typeof identity!=='string'||!c||typeof c.target!=='string'||typeof c.diagnostic!=='boolean')
    return {authorized:false,error:'DIAGNOSTIC_CONFIG_INVALID'};
  if(identity==='formal') return {authorized:false,error:c.diagnostic?'DIAGNOSTIC_REJECTED_FORMAL_IDENTITY':''};
  if(identity!=='E4-ReleaseDiagnostic') return {authorized:false,error:'DIAGNOSTIC_IDENTITY_UNKNOWN'};
  if(c.target!==identity) return {authorized:false,error:'DIAGNOSTIC_IDENTITY_CONFLICT'};
  if(c.diagnostic!==true) return {authorized:false,error:''};
  return {authorized:true,error:''};
}
export function shouldHandleKeyboard(gate:{testKeys:boolean}){return gate.testKeys===true;}
export function resolveBuildGate(identity:unknown,cfg:unknown){
  const a=resolveDiagnosticAuthorization(identity,cfg);
  const on=a.authorized===true;
  return Object.freeze({diagnostic:on,highFreqLog:on,robot:on,testKeys:on,
    diagnosticTarget:typeof identity==='string'?identity:'',diagnosticError:a.error});
}
