
// Visual reads semantic state only.
export function visualSignal(am:any){
  return Object.freeze({semantic:am.brace?'brace':am.mode,qi:am.qi,brace:am.brace});
}
