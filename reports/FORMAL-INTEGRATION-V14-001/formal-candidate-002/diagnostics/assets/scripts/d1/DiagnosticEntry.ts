// Production diagnostic entry points. Every path re-checks authorization
// at call time; behavior tests execute these exact functions.
export function tryCreateLogButton(auth:{diagnostic:boolean},mk:()=>void):boolean{
  if(auth.diagnostic!==true)return false; mk(); return true;
}
export function handleLogTap(auth:{diagnostic:boolean},exportFn:()=>void):boolean{
  if(auth.diagnostic!==true)return false; exportFn(); return true;
}
export function tryExportLog(auth:{diagnostic:boolean},doExport:()=>void):boolean{
  if(auth.diagnostic!==true)return false; doExport(); return true;
}
