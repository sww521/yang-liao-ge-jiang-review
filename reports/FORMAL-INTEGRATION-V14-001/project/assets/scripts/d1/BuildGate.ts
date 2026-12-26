// CLOSURE-003 item5: build gate driven by Creator compile condition
// (cc/env DEBUG). Diagnostic build (DEBUG=true): logs/robot/test keys on.
// Formal build (DEBUG=false): high-freq logs off, robot/test keys stripped
// at entry. No manual constant editing. Segment B verifies artifacts.
export function shouldHandleKeyboard(gate:{testKeys:boolean}){return gate.testKeys===true;}
export function resolveBuildGate(debug:boolean){
  return Object.freeze({diagnostic:debug===true,
    highFreqLog:debug===true,robot:debug===true,testKeys:debug===true});
}
