// 006: diagnostic authorization requires THREE independent factors:
// (1) build-entry identity intrinsic to the entry component class the
//     scene instantiates (ProductionAssembly='formal'; the separate
//     E4Assembly entry, which never ships in the formal project,
//     ='E4-ReleaseDiagnostic');
// (2) a matching diagnostic switch declared by that same entry;
// (3) the actual build target, bound by Creator at build time via the
//     cc/env WECHAT constant (ProductionAssembly passes
//     'wechatgame' only when WECHAT is true).
// DEBUG never participates. Any missing/conflicting/mistyped factor
// fails closed. Replacing identity/switch files cannot authorize a
// formal build: the formal entry imports neither file (both deleted).
export interface DiagnosticConfig{target:string;diagnostic:boolean;}
export function resolveDiagnosticAuthorization(identity:unknown,cfg:unknown,actualTarget:unknown){
  const c=cfg as DiagnosticConfig|undefined;
  if(typeof identity!=='string'||!c||typeof c.target!=='string'||typeof c.diagnostic!=='boolean'||typeof actualTarget!=='string')
    return {authorized:false,error:'DIAGNOSTIC_CONFIG_INVALID'};
  if(identity==='formal') return {authorized:false,error:c.diagnostic?'DIAGNOSTIC_REJECTED_FORMAL_IDENTITY':''};
  if(identity!=='E4-ReleaseDiagnostic') return {authorized:false,error:'DIAGNOSTIC_IDENTITY_UNKNOWN'};
  if(c.target!==identity) return {authorized:false,error:'DIAGNOSTIC_IDENTITY_CONFLICT'};
  if(actualTarget!=='wechatgame') return {authorized:false,error:'DIAGNOSTIC_TARGET_NOT_WECHATGAME'};
  if(c.diagnostic!==true) return {authorized:false,error:''};
  return {authorized:true,error:''};
}
export function shouldHandleKeyboard(gate:{testKeys:boolean}){return gate.testKeys===true;}
export function resolveBuildGate(identity:unknown,cfg:unknown,actualTarget:unknown){
  const a=resolveDiagnosticAuthorization(identity,cfg,actualTarget);
  const on=a.authorized===true;
  return Object.freeze({diagnostic:on,highFreqLog:on,robot:on,testKeys:on,
    diagnosticTarget:typeof identity==='string'?identity:'',diagnosticError:a.error});
}
