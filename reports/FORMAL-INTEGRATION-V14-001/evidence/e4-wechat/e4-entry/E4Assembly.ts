// E4 test build entry (006). This file lives ONLY in the E4 evidence
// directory in the repository; it is NOT part of the formal project
// (project/assets) and a formal Creator build never compiles it.
// The E4 package builder (../build-e4-package.mjs) installs it into
// the package copy at assets/scripts/d1/E4Assembly.ts (rewriting the two
// import lines below to './ProductionAssembly') together with
// E4Integration.scene, whose component type is this script's uuid.
// Identity is intrinsic to this entry class; authorization still
// requires the matching switch below AND the actual wechatgame
// build target (cc/env WECHAT) via BuildGate.
import { _decorator } from 'cc';
import { ProductionAssembly } from '../../../project/assets/scripts/d1/ProductionAssembly';
import type { DiagnosticConfig } from '../../../project/assets/scripts/d1/BuildGate';
const { ccclass } = _decorator;
@ccclass('E4Assembly')
export class E4Assembly extends ProductionAssembly {
  protected entryIdentity():unknown{return 'E4-ReleaseDiagnostic';}
  protected entryDiagnosticConfig():unknown{
    return {target:'E4-ReleaseDiagnostic',diagnostic:true} as DiagnosticConfig;}
}
