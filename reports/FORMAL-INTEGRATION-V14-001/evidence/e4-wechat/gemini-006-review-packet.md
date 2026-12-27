YLJ-FORMAL-INTEGRATION-V14-E4-WECHAT-006

构建身份可信性、生产调用链与证据完整性一次性补正任务书 V1.0

任务状态：待用户批准

执行者：阿九

独立复审：ChatGPT

最终决策人：用户

性质：一次性整体补正，禁止拆FIX、禁止分轮追加。

一、基线与复审结论

仓库：

"https://github.com/sww521/yang-liao-ge-jiang-review"

整改基线：

"32508191f856e538504a5d42ee8e3d02a2f13d43"

前序基线：

"95c2a84bf844f7a4617ff55ce3617250bfcbd4bc"

本轮005独立复审结论：需修改，暂不放行E4实测。

必须解决四项问题：

A. 构建身份缺少独立可信来源，尚未证明正式构建同时误带E4身份和开关时仍能拒绝授权。

B. 13/13行为测试没有执行ProductionAssembly真实装配及调用链，也没有加载真实构建身份和诊断开关。

C. SHA清单16项没有覆盖Git实际18项差异，核验脚本不能发现漏项。

D. 原始执行记录缺少命令、目录、环境和SHA核验日志；Gemini原始审查结果缺少可追溯记录。

二、施工前要求

先读取：

1. CURRENT-STATUS.md
2. AGENTS.md
3. reports/review-discipline/审查整改纪律V1.0.md
4. 11号纲领、12号决策记录
5. 第一关产品总方案、决策约束、待裁决清单
6. 第一关详细设计00—10及README
7. V14正式集成报告及005报告
8. 005全部源文件、测试脚本、日志、SHA清单、v8包及Gemini送审材料

核实当前HEAD必须为：

"32508191f856e538504a5d42ee8e3d02a2f13d43"

如HEAD发生变化，先查明变化来源和差异，不得覆盖有效提交。

三、A项：建立真正独立的构建身份

检查并整改：

- BuildIdentity.ts
- DiagnosticSwitch.ts
- BuildGate.ts
- ProductionAssembly.ts
- Creator构建入口及相关构建配置

必须达到：

1. formal身份来自正式构建入口或可信构建时注入机制。
2. E4身份来自独立的E4测试构建入口或可信构建时注入机制。
3. 身份不能只靠普通源码常量和DiagnosticSwitch共同声明。
4. 构建身份必须与实际构建目标绑定。
5. BuildGate必须同时验证可信构建身份、实际目标、诊断开关。
6. 任何身份缺失、身份冲突、目标不符、配置类型错误均fail-closed。
7. DEBUG不得参与诊断授权。
8. E4测试构建仍须支持DEBUG=false下正常使用诊断能力。
9. 正式构建即使误带E4身份文件和E4诊断开关，也必须拒绝诊断授权。
10. 单独替换BuildIdentity、单独替换DiagnosticSwitch，以及两者同时误带入正式构建，均须进行负向验证。

不得仅把普通配置字段移动到另一个普通源码文件，就宣称建立可信身份。

必须交付身份来源、生成机制、传递路径、验证位置和正式构建隔离证据。

如果现有Creator构建流程无法提供可独立验证的身份来源，停止并报告，不得用人工填写字符串冒充可信身份。

四、B项：真实生产调用链行为测试

重构测试，使其执行生产实际使用的模块和调用路径。

必须使用生产实际的：

- 构建身份；
- 诊断开关；
- BuildGate授权逻辑；
- DiagnosticEntry；
- ProductionAssembly中的实际装配和调用关系；
- exportLog及LogBuffer导出路径。

不得继续仅在测试脚本中自行创建一个chain函数模拟完整生产调用链，然后将其判为生产行为测试通过。

可以把ProductionAssembly中的诊断UI装配和回调路径抽成独立、可注入依赖的生产模块，但ProductionAssembly和测试必须共同使用同一份实现。

至少覆盖：

1. formal正常构建：LOG按钮不创建。
2. formal误带E4开关：LOG按钮不创建。
3. formal误带E4身份和开关：仍拒绝。
4. formal直接触发LOG回调：拒绝。
5. formal直接触发exportLog：拒绝。
6. formal直接触发剪贴板导出：拒绝。
7. E4合法构建：LOG按钮真实创建。
8. E4合法构建：点击按钮进入生产回调。
9. E4合法构建：回调进入exportLog。
10. E4合法构建：exportLog真实进入剪贴板导出。
11. 身份缺失、冲突、类型错误：全部拒绝。
12. E4身份配非微信小游戏目标：拒绝。
13. DEBUG=true/false变化不能改变诊断授权结果。

每项测试必须验证真实行为和调用计数，不能只验证返回布尔值或源码字符串。

所有失败必须进入统一退出门禁，任何一项失败均exit 1。

五、C项：SHA256清单完整性修复

以Git基线与最终HEAD的实际差异为唯一依据。

本轮必须：

1. 自动取得全部新增、修改、删除、重命名文件。
2. 对所有可计算当前文件SHA256的变更文件记录路径、大小、SHA256和变更类型。
3. 对SHA清单文件自身作明确的自引用排除说明。
4. 不得遗漏005-changed-list.txt。
5. 对删除文件记录原路径、原Git对象和删除状态。
6. 核验脚本必须比较Git差异集合与变更清单集合。
7. 核验脚本必须比较变更清单集合与SHA清单集合。
8. 任意漏项、重复项、路径不一致、大小错误、哈希错误均exit 1。
9. 不能只验证已有清单中的文件，然后把fail=0解释为完整覆盖。

本轮必须保存完整核验输出，证明Git差异中除明确排除的自引用SHA清单外，其余文件全部被覆盖。

六、D项：原始证据与审查对应关系补齐

统一证据必须记录：

- 执行命令；
- 工作目录；
- Node版本及必要运行环境；
- 基线HEAD；
- 执行源码HEAD；
- 每项测试完整输出；
- PASS/FAIL/SKIPPED数量；
- 真实退出码；
- SHA清单核验结果及退出码。

分别保存：

1. 诊断行为测试日志。
2. LOG 12/12日志。
3. E2 57/57日志。
4. SHA核验日志。
5. 统一门禁总日志。
6. 正向和负向测试结果。

Gemini复审必须与阿九自测、ChatGPT独立复审分开。

如能取得Gemini本轮原始回复，必须原样归档并说明送审文件及HEAD。

如无法取得原始回复，明确标记UNVERIFIED，不得伪造或补写Gemini结论。

七、回归和历史证据保护

必须重新执行并保留：

- E2 57/57；
- LOG 12/12；
- 新的生产行为测试；
- 构建身份负向测试；
- SHA清单完整性测试；
- 统一门禁。

不得删除旧测试或把旧结果冒充本轮结果。

v7历史包保持不变。

v8包如未重新构建，保留原文件名、大小及SHA记录；如重新构建，必须使用新文件名，重新计算哈希并建立源码和构建来源链。

八、交付物

一次性提交：

1. 独立可信构建身份实现。
2. 实际构建目标验证实现。
3. 修正后的BuildGate及ProductionAssembly接入。
4. 生产实际调用链行为测试。
5. 身份误注入及错误目标负向测试。
6. E2 57/57原始日志。
7. LOG 12/12原始日志。
8. 新行为测试原始日志。
9. SHA256全量清单。
10. SHA完整性核验脚本。
11. SHA核验原始日志。
12. 统一门禁完整日志。
13. Gemini原始审查结果或UNVERIFIED说明。
14. 更新后的10号报告。
15. 更新后的CURRENT-STATUS.md。
16. 完整Git差异报告。
17. 最终HEAD和施工总结。

九、硬性验收标准

编号| 验收条件
A1| 构建身份有独立可信来源
A2| 身份绑定实际构建目标
A3| formal同时误带E4身份和开关仍拒绝
A4| 错误平台目标拒绝
A5| DEBUG不影响授权
B1| 测试执行生产实际装配逻辑
B2| LOG按钮、点击、exportLog、剪贴板完整调用链通过
B3| 身份缺失、冲突、错误均拒绝
C1| Git差异文件全量覆盖
C2| SHA核验能捕获漏项
D1| 原始命令、环境、目录、HEAD完整
D2| E2 57/57
D3| LOG 12/12
D4| 统一门禁失败时exit 1
D5| Gemini与其他审查结果分开记录
E1| topHit:null继续关闭
E2| OPEN-14继续未启用
E3| 正式工程零修改、零合并

全部硬性条件必须满足，不能以部分通过替代整体通过。

十、施工边界

只允许修改：

- V14隔离工程中本任务必要的诊断身份、授权及测试代码；
- E4证据目录；
- 10号报告；
- CURRENT-STATUS.md。

不得：

- 修改用户正式工程；
- 合并正式工程；
- 发布或提交微信审核；
- 打开topHit:null；
- 启用OPEN-14；
- 修改冻结玩法规则和参数；
- 把未验证的Creator、分离引擎、包体或真机结果写成通过。

十一、停止条件与轮次

预计：

- 阿九整体整改：1轮；
- ChatGPT独立复审：1轮。

遇到无法建立可信身份、无法执行生产调用链、回归失败、SHA无法完整覆盖或必须越权修改正式工程时，立即停止并提交全部证据。

完成后不得自行宣布通过，提交最终HEAD和完整交付物，等待ChatGPT独立复审及用户下一步授权。

005已通过的内容必须保留，不得无理由回退。006通过只代表诊断身份、生产调用链及证据链补正通过，不代表微信开发者工具或真机E4通过。

---
以上为老登任务书原文（一字不落）。以下是阿九006施工证据，请逐项对照硬性验收A1-E3审查，给PASS/FAIL与必须修正项，不要泛泛肯定。

## git diff --stat 基线..暂存
 CURRENT-STATUS.md                                  |   1 +
 ...223\215\344\275\234\350\257\264\346\230\216.md" |  10 +
 .../V14-E4-WX-v9-E4-ReleaseDiagnostic.zip          | Bin 0 -> 273715 bytes
 .../e4-wechat/006-changed-files-sha256.txt         |  40 +++
 .../evidence/e4-wechat/006-changed-list.txt        |  39 +++
 .../evidence/e4-wechat/006-e2.log                  |  61 +++++
 .../evidence/e4-wechat/006-isolation.log           |   8 +
 .../evidence/e4-wechat/006-log-export.log          |  16 ++
 .../evidence/e4-wechat/006-negative-injection.log  |   4 +
 .../evidence/e4-wechat/006-old-behavior.log        |  17 ++
 .../e4-wechat/006-production-diagnostic.log        |  19 ++
 .../evidence/e4-wechat/006-red-baseline.log        |   5 +
 .../evidence/e4-wechat/006-red-probe.mjs           |   6 +
 .../evidence/e4-wechat/006-sha-verify.log          |   5 +
 .../evidence/e4-wechat/006-taskbook-verbatim.md    | 266 +++++++++++++++++++
 .../evidence/e4-wechat/006-unified-gate.log        | 130 ++++++++++
 .../evidence/e4-wechat/build-e4-package.mjs        |  73 ++++++
 .../evidence/e4-wechat/cc-env-stub.mjs             |   6 +
 .../evidence/e4-wechat/cc-hooks.mjs                |  19 ++
 .../evidence/e4-wechat/cc-stub.mjs                 |  63 +++++
 .../evidence/e4-wechat/e4-entry/E4Assembly.ts      |  20 ++
 .../evidence/e4-wechat/e4-entry/E4Assembly.ts.meta |   1 +
 .../gemini-006-prereview-attempt1-stderr.txt       |  34 +++
 .../e4-wechat/gemini-006-prereview-packet.md       | 285 +++++++++++++++++++++
 .../e4-wechat/gemini-006-prereview-raw.txt         |   0
 .../e4-wechat/gemini-006-prereview-stderr.txt      |   9 +
 .../evidence/e4-wechat/make-sha-manifest.mjs       |  40 +++
 .../evidence/e4-wechat/run-006-gate.mjs            | 129 ++++++++++
 .../e4-wechat/verify-diagnostic-behavior.mjs       |   3 +-
 .../e4-wechat/verify-production-diagnostic.mjs     | 124 +++++++++
 .../evidence/e4-wechat/verify-sha-manifest-006.mjs |  81 ++++++
 .../project/assets/scripts/d1/BuildGate.ts         |  25 +-
 .../project/assets/scripts/d1/BuildIdentity.ts     |   5 -
 .../assets/scripts/d1/BuildIdentity.ts.meta        |   9 -
 .../project/assets/scripts/d1/DiagnosticSwitch.ts  |   6 -
 .../assets/scripts/d1/DiagnosticSwitch.ts.meta     |   9 -
 .../assets/scripts/d1/ProductionAssembly.ts        |  33 ++-
 .../tests-v14/closure003-v3-e2-test.mjs            |   2 +-
 .../tests-v14/log-export-e2-test.mjs               |   8 +-
 39 files changed, 1557 insertions(+), 54 deletions(-)

## BuildGate.ts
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
## E4Assembly.ts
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
## ProductionAssembly 入口段
// Production assembly (R2): unique MotionSystem/ActionManager/InputAdapter.
// No test controller/robot/log-export/test-config in production entry.
import { _decorator, Component, Node, Vec3, RigidBody, BoxCollider,
  CapsuleCollider, PhysicsSystem, ERigidBodyType, Label, Canvas,
  DirectionalLight, MeshRenderer, utils, Material, Color, input, Input,
  KeyCode, VERSION, PhysicsMaterial, Graphics, UITransform, game, Game, Camera, Layers, view,
  Prefab, resources, instantiate, SkeletalAnimation, AnimationClip, EventKeyboard, Animation } from 'cc';
import { MotionSystem } from './MotionSystem';
import { STANDARD_LAYOUT } from './LayoutCore';
import { BulletPhysicsPort } from './BulletPhysicsPort';
import { ProductionInputAdapter, ResetGate, bindPhysicsFault,dispatchKeyboardEvent} from './ProductionInputAdapter';
import { createBaseProductionConfig, baseActionParams } from '../production/ProductionConfig';
import { classifyTarget } from './TopHitPolicy';
import { resolveBuildGate, shouldHandleKeyboard } from './BuildGate';
import type { DiagnosticConfig } from './BuildGate';
import { WECHAT } from 'cc/env';
import { tryCreateLogButton, handleLogTap, tryExportLog } from './DiagnosticEntry';
import { NativeKeyTracker, registerNativeKeyboard, BlurGuard, SuspectKeys, directionVector, isSyntheticKeyUp, SYNTHETIC_HOLD_MS, LATCH_TTL_MS } from './KeyboardGate';
import { RobotChecks, pickAnim } from './RobotCheck';
import { ContactLifecycleTracker, contactIdsFromEvent, formatContactEvent, processContactExit } from './ContactLifecycle';
import { judgeLanding } from './LandingJudge';
import { LogBuffer } from './LogExport';
import { EXPECTED_CLIPS, verifyClipSet, loadExpectedClips, attachClipsOnce } from './AnimationClipGate';
const { ccclass } = _decorator;
const GROUND=1, SHEEP=2, PROP=4;
const HOME={x:0,y:0.66,z:3};
const HIGH_FREQ=new Set(['VECTOR','KEYDOWN','KEYUP','ANIM','CONTACT-EXIT']);
@ccclass('ProductionAssembly')
export class ProductionAssembly extends Component {
  private runId='D1-'+new Date().toISOString().replace(/[-:T]/g,'').slice(0,14);
  // 006 build-entry identity: intrinsic to this entry component class.
  // The formal scene (Integration) instantiates ProductionAssembly, so
  // a formal build is 'formal' no matter which identity/switch files
  // are mis-carried into the project (this entry imports neither).
  // Only the separate E4Assembly entry (E4 package only, never in the
  // formal project) overrides these two methods.
  protected entryIdentity():unknown{return 'formal';}
  protected entryDiagnosticConfig():unknown{return {target:'formal',diagnostic:false} as DiagnosticConfig;}
  private gateCache:ReturnType<typeof resolveBuildGate>|null=null;
  protected gate(){if(!this.gateCache)this.gateCache=resolveBuildGate(
    this.entryIdentity(),this.entryDiagnosticConfig(),WECHAT?'wechatgame':'non-wechat');
    return this.gateCache;}
  private nowMs=0; private frame=0;
  private logBuf=new LogBuffer(20000);
  private log=(tag:string,msg:string)=>{if(!this.gate().highFreqLog&&HIGH_FREQ.has(tag))return;const line=`[${this.runId}] [${tag}] t=${Math.round(this.nowMs)}ms ${msg}`;if(this.gate().diagnostic)this.logBuf.push(line);console.log(line);};
  private exportLog(){tryExportLog(this.gate(),()=>this.logBuf.exportToClipboard(this.runId,(globalThis as any).wx,(globalThis as any).navigator,(ok,summary)=>this.log('EXPORT',summary)));}
  private system!:MotionSystem; private port!:BulletPhysicsPort;
  private adapter!:ProductionInputAdapter;
  private physicsRoot!:Node; private visualRoot!:Node; private sheepRb!:RigidBody;
  private animationRoot!:Node; private backMount!:Node; private sheepModel:Node|null=null;
  private sheepAnim:SkeletalAnimation|null=null; private animState=''; private animHoldUntil=0;
  private animReady=false; private animInitStarted=false;
  private keys=new Set<number>(); private nativeKeys=new Set<number>(); private keyTracker!:NativeKeyTracker; private nativeDown:any=null; private nativeUp:any=null; private nativeBlur:any=null; private contacts!:ContactLifecycleTracker; private nativeFocus:any=null; private nativeVis:any=null; private keySeen=new Map<number,number>(); private destroyed=false; private sheepLoadStarted=false;
  private label!:Label; private canvas!:Node; private knob!:Node;
  private buttons:{name:string;x:number;y:number;w:number;h:number}[]=[];
  private pendingMaterials:{mr:MeshRenderer;rgb:number[];name:string}[]=[];
  private materialApplied=false;
  private visualYaw=180; private lastUiTap={name:'',at:-1e9}; private amRef:any=null;
  // Other-collider UUIDs currently giving foot support (landing judge
  // verdict on ENTER, removed on EXIT, cleared on abort/safeStop).
## 统一门禁日志
006 UNIFIED GATE
command=node reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/run-006-gate.mjs
cwd=/home/hatch/workspace/yang-closure003-stageA/repo-006/
node=v24.22.1 platform=linux arch=x64
baselineHEAD=32508191f856e538504a5d42ee8e3d02a2f13d43
execHEAD=32508191f856e538504a5d42ee8e3d02a2f13d43
--- RED-BASELINE: $ /usr/bin/node /tmp/gate006-rnOFL1/red.mjs
005 baseline formal+E4 identity+switch diagnostic=true
RED A9 violated on baseline
--- RED-BASELINE exit=1 expected=1
--- PRODUCTION-DIAGNOSTIC: $ /usr/bin/node reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/verify-production-diagnostic.mjs
PASS B1 formal: LOG button not created, tap/export/clipboard all zero {"kind":"formal","wechat":"1","debug":"0","diagnostic":false,"error":"","logNodes":0,"buttons":[],"tapHit":false,"clipAfterTap":0,"clipAfterDirectExport":0,"tapAllowed":false,"exportAllowed":false,"cb":0,"clipHasExportBegin":false}
PASS B13a formal DEBUG=true still closed 
PASS B2/B3 formal mis-carried identity-only: still rejected {"kind":"formal","wechat":"1","debug":"0","diagnostic":false,"error":"","logNodes":0,"buttons":[],"tapHit":false,"clipAfterTap":0,"clipAfterDirectExport":0,"tapAllowed":false,"exportAllowed":false,"cb":0,"clipHasExportBegin":false}
PASS B2/B3 formal mis-carried switch-only: still rejected {"kind":"formal","wechat":"1","debug":"0","diagnostic":false,"error":"","logNodes":0,"buttons":[],"tapHit":false,"clipAfterTap":0,"clipAfterDirectExport":0,"tapAllowed":false,"exportAllowed":false,"cb":0,"clipHasExportBegin":false}
PASS B2/B3 formal mis-carried identity+switch: still rejected {"kind":"formal","wechat":"1","debug":"0","diagnostic":false,"error":"","logNodes":0,"buttons":[],"tapHit":false,"clipAfterTap":0,"clipAfterDirectExport":0,"tapAllowed":false,"exportAllowed":false,"cb":0,"clipHasExportBegin":false}
PASS B7-B10 E4 legal DEBUG=false: button created, tap->exportLog->clipboard x1, direct export x2 {"kind":"e4","wechat":"1","debug":"0","diagnostic":true,"error":"","logNodes":1,"buttons":["LOG"],"tapHit":true,"clipAfterTap":1,"clipAfterDirectExport":2,"tapAllowed":true,"exportAllowed":true,"cb":2,"clipHasExportBegin":true}
PASS B13b E4 DEBUG=true same authorization 
PASS B12 E4 entry + non-wechat target rejected {"kind":"e4","wechat":"0","debug":"0","diagnostic":false,"error":"DIAGNOSTIC_TARGET_NOT_WECHATGAME","logNodes":0,"buttons":[],"tapHit":false,"clipAfterTap":0,"clipAfterDirectExport":0,"tapAllowed":false,"exportAllowed":false,"cb":0,"clipHasExportBegin":false}
PASS B11a identity/switch conflict rejected 
PASS B11b missing identity rejected 
PASS B11c config type error rejected 
PASS G1 E4+switch+wechatgame open 
PASS G2 E4+switch+web closed 
PASS G3 E4+switch+missing target closed 
PASS G4 formal+E4 switch+wechatgame closed 
PRODUCTION-DIAGNOSTIC pass=15 fail=0 skipped=0
--- PRODUCTION-DIAGNOSTIC exit=0 expected=0
--- OLD-BEHAVIOR-13: $ /usr/bin/node reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/verify-diagnostic-behavior.mjs
PASS M1 formal/false closed
PASS M2 formal identity + E4 switch injected rejected
PASS M3 E4/true open
PASS M4 E4/false closed
PASS M5 wrong target rejected
PASS M6 missing identity rejected
PASS M7 type errors rejected
PASS M8 identity/switch conflict rejected
PASS B1 formal: no button/export/clipboard
PASS B2 formal+injected E4 switch: all rejected
PASS B3 E4 legal: button+tap+export+clipboard
PASS B4 missing identity: all rejected
PASS B5 conflict: all rejected
DIAGNOSTIC-BEHAVIOR pass=13 fail=0 skipped=0
--- OLD-BEHAVIOR-13 exit=0 expected=0
--- LOG-EXPORT: $ /usr/bin/node reports/FORMAL-INTEGRATION-V14-001/tests-v14/log-export-e2-test.mjs
PASS begin fields
PASS end fields
PASS order preserved
PASS overflow complete=false dropped=3
PASS overflow serialize marks incomplete
PASS clipboard success ok
PASS clipboard fail marked FAIL not success
PASS no clipboard channel FAIL
PASS formal diagnostic closed
PASS E4 identity+switch diagnostic open
PASS LOG button via entry gate
PASS exportLog via entry gate
LOG-EXPORT pass=12 fail=0
--- LOG-EXPORT exit=0 expected=0
--- E2-57: $ /usr/bin/node reports/FORMAL-INTEGRATION-V14-001/tests-v14/closure003-v3-e2-test.mjs
PASS V3 ground A support
PASS V3 ground B support lc2
PASS V3 ground B support lc5
PASS V3 ground B support lc8
PASS V3 ground B support lc10
PASS V3 ground B support lc11
PASS V3 wall-top A support
PASS V3 wall side A no support
PASS V3 wall side B no support
PASS V3 ceiling B no support
PASS V3 rising B no support
PASS V3 legacy no-isBodyA support
PASS V3 blur no-pointer waits grace
PASS V3 blur no-pointer safeStop after grace
PASS V3 blur brace-hold survives 300ms
PASS V3 blur brace-hold survives 3s
PASS V3 focus cancels held blur
PASS V3 pointer release then grace
PASS V3 stuck-pointer cap safeStops
PASS V3 short click focus cancels
PASS V3 blur keeps held direction until safeStop
PASS V3 robot check pass recorded
PASS V3 robot check fail recorded
PASS V3 robot summary fail wins
PASS V3 anim move sprint
PASS V3 anim brace charge
PASS V3 anim burst sprint
PASS V3 anim idle still
PASS V3 anim air not idle
PASS V3 blur safeStop clears keyTracker
PASS V3 visibility hidden immediate safeStop
PASS V3 onSafeStop hook clears keys+latch+support
PASS V4 jump clears stale support
PASS V4 reconcile land guarded 300ms after jump
PASS V4 synthetic keyup ignored+expiry
PASS V5 brace-end anchor covers keyup-before-focus order
PASS V6 blur-held suspect key expiry
PASS V4 robot jump asserts air+rise
PASS V4 no-control begin rejected
PASS V4 same pointer reusable after no-control
PASS S1 A drives before blur
PASS S2 suspect marked on focus
PASS S2 suspect does not drive
PASS S2 mutation old-behavior differs
PASS S3 S suspect stopped
PASS S3 fresh S drives
PASS S3 keyup stops
PASS S4 five blur cycles no stick
PASS S4 expiry cleans keys/native/suspect
PASS S5 brace-end exempt, direction continues
PASS S6 native-held suspect stopped
PASS S6 fresh native down re-arms
PASS S6 native up stops, no resurrection
PASS S7 focus-only keyup not synthetic
PASS S7 brace-end keyup synthetic
PASS S7 synthetic hold bounded
PASS S7 assembly no focus anchor, latch ttl wired
CLOSURE003-V3 pass=57 fail=0
--- E2-57 exit=0 expected=0
--- MUTATION-TARGET-CHECK-REMOVED: $ /usr/bin/node /tmp/gate006-rnOFL1/mutant.mjs
mutant(no target check) E4+web diagnostic=true
--- MUTATION-TARGET-CHECK-REMOVED exit=0 expected=0
--- ISOLATION
ISOLATION-OK
d5fc84af1b6e17feea0d002b0233623300dbd785af70125ca9d622fedaeed02f  V14-E4-WX-v7-E4-ReleaseDiagnostic.zip
c4e1cf67fcb898fd9729662a5d9f8759c12f9aa705e39d1a7d2c7266b1be3f0f  V14-E4-WX-v8-E4-ReleaseDiagnostic.zip
3761a22491f78d36bb4d6a3af0a4b6bc9c4f1cc043df15b241d213df5c1171a8  V14-E4-WX-v9-E4-ReleaseDiagnostic.zip
-rw-rw---- 1 root root 273715 Dec 27 17:23 V14-E4-WX-v9-E4-ReleaseDiagnostic.zip
--- ISOLATION exit=0 expected=0
--- SHA verify iteration1 in 006-sha-verify.log; final verify after manifest regeneration printed to gate stdout
## SHA核验日志
$ node reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/verify-sha-manifest-006.mjs --staged
cwd=/home/hatch/workspace/yang-closure003-stageA/repo-006/
iteration=1 (before this log itself is covered; final verify in gate stdout)
SHA-VERIFY mode=staged gitDiff=39 changedList=39 manifest=38 selfExcluded=1 fail=0
exit=0
## 10号报告006段
## 006 构建身份可信性、生产调用链与证据完整性补正（2026-12-27，005复审需修改，基线32508191f856e538504a5d42ee8e3d02a2f13d43）
- A 身份来源：双构建入口。正式入口 ProductionAssembly 身份内生于入口类（entryIdentity='formal'、开关 formal/false），不再 import BuildIdentity/DiagnosticSwitch，两文件已删除；正式场景 Integration 只实例化正式入口，误带 E4 身份文件、开关文件或两者同时误带均不被读取、诊断拒绝（行为测试三场景实证）。E4 入口 E4Assembly 只存 evidence/e4-wechat/e4-entry/，不进 project/assets，正式构建不编译它；E4 包由 build-e4-package.mjs 装入包副本并生成 E4Integration.scene（由 Integration.scene 确定性变换：场景名2处+组件类型uuid1处，脚本断言其余字段零差异，uuid压缩算法以 ProductionAssembly 已知对自检）。
- A 实际目标绑定：ProductionAssembly import {WECHAT} from 'cc/env'（Creator 构建时常量），BuildGate 三因素授权=入口身份+匹配开关+actualTarget='wechatgame'；非微信目标、缺失、冲突、类型错误全部 fail-closed；DEBUG 不进授权，DEBUG=true/false 两进程实证授权不变，E4 在 DEBUG=false 下诊断可用。
- B 真实生产调用链：verify-production-diagnostic.mjs 只桩 cc 引擎表面（cc-stub/cc-env-stub/cc-hooks，钩子仅剥 @ccclass 装饰器行与补 .ts 扩展名），真实执行 ProductionAssembly/E4Assembly 的 onLoad 装配、buildUI、uiTap 回调、exportLog、LogBuffer 剪贴板导出，以 LOG 节点数/按钮表/剪贴板调用计数断言，覆盖任务书13项，15/15。005 的 chain() 模拟测试保留为历史，不再作生产行为证据。
- C SHA完整性：make-sha-manifest.mjs 以 Git 基线..暂存区实际差异自动生成 006-changed-list.txt 与 006-changed-files-sha256.txt（删除文件记原 Git blob；清单仅自引用排除自身并写明）；verify-sha-manifest-006.mjs 比较 Git 集合=变更清单集合、变更清单减自身=SHA集合并重算大小/哈希，漏项/重复/坏哈希注入均 exit=1。005 清单漏 005-changed-list.txt 一项属实，本轮清单全覆盖更正。
- D 原始证据：run-006-gate.mjs 一条命令记录命令/目录/Node版本/基线HEAD/执行HEAD，分别落 006-production-diagnostic.log、006-log-export.log（12/12）、006-e2.log（57/57）、006-red-baseline.log（005基线A9红）、006-negative-injection.log（变异）、006-isolation.log、006-sha-verify.log、006-unified-gate.log，含 PASS/FAIL/SKIPPED 与真实退出码；SHA 核验两轮迭代：iteration1 日志落盘后清单再生覆盖该日志，final verify 输出在门禁 stdout 与交付消息，提交后可用 verify-sha-manifest-006.mjs --head 复跑。
- 新包 V14-E4-WX-v9-E4-ReleaseDiagnostic.zip（273715字节，SHA256 3761a22491f78d36bb4d6a3af0a4b6bc9c4f1cc043df15b241d213df5c1171a8）：Creator 打开 project，构建微信小游戏只勾 E4Integration 场景、调试模式不勾、启用微信引擎插件（分离引擎）；注意 LOG/机器人/测试键盘只在微信构建（WECHAT=true）出现，Creator 编辑器预览里不出现是预期行为、不是包坏了；v7（270319字节 d5fc84af…）与 v8（271671字节 c4e1cf67…）历史包不变。
- Gemini：任务书原文已发预审（gemini-006-prereview-packet.md），三次调用失败（RemoteDisconnected/503/503，stderr 原样归档），预审结论 UNVERIFIED 不补写；最终复审与 ChatGPT 独立复审分开记录。
- UNVERIFIED：Creator 实际构建、E4Integration 场景导入、分离引擎、主包大小、开发者工具、真机。topHit:null关闭，OPEN-14未启用，正式工程未改未合并。006通过只代表诊断身份/生产调用链/证据链补正，不代表微信E4通过。

## 005 诊断门禁与证据链整体补正（2026-12-27，004复审需修改）
- DEBUG彻底解耦：BuildGate不再接收DEBUG，DEBUG变化不能改变诊断授权；ProductionAssembly已删DEBUG导入。
