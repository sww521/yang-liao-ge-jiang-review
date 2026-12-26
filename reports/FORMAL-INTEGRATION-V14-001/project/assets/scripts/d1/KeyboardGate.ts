// Native/Cocos test-keyboard state, gated by build. ProductionAssembly
// native handlers delegate here so E2 tests the real entry logic.
import { shouldHandleKeyboard } from './BuildGate';
export const DIR_KEYS=[87,65,83,68,37,38,39,40];
export class NativeKeyTracker{
  keys=new Set<number>(); nativeKeys=new Set<number>();
  private gate:{testKeys:boolean};
  constructor(gate:{testKeys:boolean}){this.gate=gate;}
  down(code:number){if(!shouldHandleKeyboard(this.gate))return false;
    if(DIR_KEYS.includes(code)){this.nativeKeys.add(code);this.keys.add(code);return true;}return false;}
  up(code:number){if(!shouldHandleKeyboard(this.gate))return false;
    this.nativeKeys.delete(code);this.keys.delete(code);return DIR_KEYS.includes(code);}
  clear(){this.keys.clear();this.nativeKeys.clear();}
  get moving(){return this.keys.size>0;}
}
