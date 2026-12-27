你是独立复审员。先是老登任务书原文一字不落，再是施工证据。逐项对照给PASS/FAIL/UNVERIFIED和理由，最后综合判定。
=====任务书原文=====
YLJ-FORMAL-INTEGRATION-V14-E4-WECHAT-005

诊断门禁与证据链一次性整体补正任务书 V1.1

任务状态：用户已正式批准

执行者：阿九

独立复审：ChatGPT

最终决策人：用户

任务性质：一次性整体补正，不拆FIX、不分批追加

---

一、任务背景与复审依据

审查仓库：

"https://github.com/sww521/yang-liao-ge-jiang-review"

本轮施工基线：

"95c2a84bf844f7a4617ff55ce3617250bfcbd4bc"

上一轮基线：

"405eb2831641fb963e5988aaeca24934725482dc"

V14 E4-004 已完成独立复审，但结论为：

需修改，暂不放行E4真机实测。

004已经取得的成果予以保留：

- DEBUG与DIAGNOSTIC已经初步拆分。
- 新增 "DiagnosticSwitch.ts"。
- E4测试包v7已经生成。
- E2回归57/57。
- LOG导出自动化12/12。
- 诊断门禁自动化12/12。
- v4/v5/v6/v7历史追溯已经建立。
- topHit:null保持关闭。
- OPEN-14未启用。
- 正式工程未修改、未合并。

004复审发现四项必须修改问题：

1. DEBUG仍可直接开启诊断能力。
2. E4诊断开关和构建身份缺乏独立校验，存在配置误带入正式构建的风险。
3. 门禁主要依赖字符串匹配，没有证明生产实际调用路径。
4. SHA256清单没有覆盖全部变更文件。

本任务只处理以上四项，不重新审查已经通过的无关内容，不借机扩大项目范围。

二、施工前置要求

阿九开始施工前，必须重新读取：

1. 根目录 "CURRENT-STATUS.md"
2. 根目录 "AGENTS.md"
3. "reports/review-discipline/审查整改纪律V1.0.md"
4. 设计纲领相关文件
5. 第一关产品总方案
6. 冻结决策及待决策清单
7. 第一关详细设计01—10及变更记录
8. V14正式集成任务书
9. V14 E4原任务书及10号报告
10. 004最终报告、门禁脚本、测试日志、SHA清单、Gemini送审包和原始回复

必须核实实际仓库HEAD。

若HEAD不是：

"95c2a84bf844f7a4617ff55ce3617250bfcbd4bc"

必须先检查新提交和文件差异，判断是否有其他执行者已经修改相关文件。不得覆盖其他人的有效变更。

必须核实004复审指出的源码位置和实际代码内容。不得仅依据本任务书摘要直接修改。

如果文件无法读取、原始证据缺失或代码路径与004复审记录不一致，先查明原因并如实记录，不得假设。

三、任务目标

建立真正独立、可审计、不可由测试配置误带入正式构建的诊断授权机制。

必须达到以下结构：

DEBUG只控制Creator调试模式。

DIAGNOSTIC只控制诊断功能是否允许启用。

构建身份决定当前产物是否有资格获得诊断授权。

三者职责不能混淆。

E4测试构建必须能够在：

"DEBUG=false + E4-ReleaseDiagnostic + DIAGNOSTIC=true"

的条件下使用诊断功能。

正式构建必须满足：

"DEBUG=false + formal + DIAGNOSTIC=false"

即使误将E4测试版诊断配置带入正式构建，也必须拒绝开启诊断功能。

所有拒绝路径必须fail-closed。

四、必须完成的整改

A项：DEBUG与DIAGNOSTIC彻底解耦

重点检查：

- "BuildGate.ts"
- "DiagnosticSwitch.ts"
- "ProductionAssembly.ts"
- 所有读取DEBUG、DIAGNOSTIC、target、build identity的模块
- LOG按钮创建及点击回调
- exportLog及剪贴板导出路径
- 机器人、测试键盘和诊断日志入口

不得只修改一个布尔表达式就宣布完成。

必须检查诊断能力的所有实际入口，确保DEBUG没有直接授权作用。

具体要求：

1. 删除DEBUG直接开启诊断能力的逻辑。
2. DEBUG只用于引擎调试模式。
3. DIAGNOSTIC必须经过独立授权判断。
4. DIAGNOSTIC=false时，所有诊断入口均关闭。
5. DEBUG=true不能自动开启LOG按钮、测试键盘、机器人或其他诊断入口。
6. DEBUG=false不妨碍合法E4诊断构建正常工作。
7. 缺失配置、配置类型错误、目标不匹配时必须拒绝。
8. 不允许使用默认值或异常回退方式意外开启诊断能力。

特别禁止：

"DEBUG=true => diagnostic=true"

不得保留该逻辑的等价实现。

必须完成以下测试矩阵：

DEBUG| 构建身份| DIAGNOSTIC| 预期结果
false| formal| false| 诊断关闭
true| formal| false| 诊断关闭
false| E4| true| 诊断开启
true| E4| false| 诊断关闭
true| E4| true| 仅在构建身份合法时开启
false| 错误目标| true| 拒绝
任意| 缺失身份| true| 拒绝
任意| 字段类型错误| true| 拒绝

测试必须验证最终授权结果，而不只是配置对象里的布尔值。

B项：建立独立构建身份校验

这是本轮最重要的安全整改。

004存在的问题是："DiagnosticSwitch.ts"既声明自己是E4目标，又声明诊断开启；BuildGate再依据这些字段判断是否允许诊断。

这不能充分证明当前产物确实由E4测试构建入口生成。

必须把构建身份与诊断开关分开。

具体要求：

1. 正式构建入口明确声明formal构建身份。
2. E4测试构建入口明确声明E4-ReleaseDiagnostic构建身份。
3. 构建身份不能仅由DiagnosticSwitch自行声明。
4. 构建身份必须由独立、可信的构建入口或构建时注入机制产生。
5. BuildGate必须同时验证构建身份和诊断开关。
6. 构建身份缺失、错误、冲突或无法验证时，诊断必须关闭。
7. 生产正式构建入口不得读取或继承E4测试构建身份。
8. 正式构建配置不得因为E4测试包替换过文件而被污染。
9. 必须证明正式构建身份和E4测试身份之间不存在可由单一配置文件误替换造成的权限升级。

不得只把一个"target"字段从DiagnosticSwitch移动到另一个普通配置文件，然后宣称身份独立。

必须提供构建身份的来源、生成位置、传递路径、验证位置及正式构建隔离证据。

必须新增以下关键负向测试：

场景一：正式构建误注入E4诊断配置。

- 构建入口声明formal。
- 故意把DiagnosticSwitch替换为E4-ReleaseDiagnostic/true。
- 运行实际生产门禁。
- 诊断授权必须拒绝。
- LOG按钮不得创建。
- exportLog不得被调用。
- 剪贴板导出不得被触发。
- 验证结果必须真实返回失败状态。

场景二：正式构建身份缺失。

- 删除或破坏构建身份。
- 保留E4诊断开关。
- 诊断必须拒绝。
- 门禁必须返回非零退出码。

场景三：身份冲突。

- 构建入口身份与配置身份不一致。
- 诊断必须拒绝。
- 不允许选择其中一个字段继续运行。

场景四：错误构建目标。

- E4诊断开关存在。
- 实际构建目标不是微信小游戏E4目标。
- 诊断必须拒绝。

场景五：测试构建配置误进入正式构建。

- 模拟正式构建流程。
- 注入完整E4测试配置。
- 验证正式构建仍然保持诊断关闭。
- 验证所有诊断调用路径均被阻断。

以上场景必须使用实际生产授权逻辑进行测试，不得只检查配置文本。

C项：真实行为级门禁测试

004的"verify-diagnostic-gate.mjs"主要通过字符串包含、正则匹配和源码出现次数判断功能是否受保护。

本轮必须改变验证方式。

可以重构为可测试的独立授权模块，也可以通过依赖注入、真实模块加载或其他适当方式验证生产实际调用路径。

但必须遵守：

测试执行的必须是生产实际使用的授权逻辑，不得复制一份与生产代码无关的测试假实现。

必须验证以下完整路径：

"构建身份验证 → DIAGNOSTIC授权 → LOG按钮创建 → LOG点击回调 → exportLog → 剪贴板导出"

至少提供以下行为测试：

1. formal身份、DIAGNOSTIC=false：LOG按钮创建被拒绝。
2. formal身份、误注入E4/true：LOG按钮创建被拒绝。
3. formal身份、直接调用LOG回调：拒绝。
4. formal身份、直接调用exportLog：拒绝。
5. formal身份、直接触发剪贴板导出：拒绝。
6. E4合法身份、DIAGNOSTIC=true：LOG按钮正常创建。
7. E4合法身份、点击LOG：真实进入exportLog。
8. E4合法身份、exportLog：正常进入剪贴板导出路径。
9. E4身份缺失：所有诊断入口拒绝。
10. E4身份冲突：所有诊断入口拒绝。
11. DEBUG=true、DIAGNOSTIC=false：诊断仍然关闭。
12. DEBUG=false、E4合法身份、DIAGNOSTIC=true：诊断正常开启。

如果实际项目中某些入口无法直接执行，必须提供真实模块的可注入依赖测试，并解释测试替身与生产实现的对应关系。

不能把“源码里存在一个if判断”当成行为验证。

不能把“exportToClipboard只出现一次”当成调用路径安全证明。

不能把LOG缓冲区测试12/12当成LOG按钮和生产调用链通过的证明。

统一退出门禁要求：

所有行为测试、负向测试、回归测试必须进入统一结果汇总。

任何一项失败：

- 总体结果必须FAIL；
- 进程必须exit 1；
- 不得打印整体PASS；
- 不得吞掉异常；
- 不得因为某项测试被跳过而计为PASS。

必须保存原始命令、执行目录、执行环境、完整输出和真实退出码。

D项：E2与LOG回归保护

既有回归结果不得因为重构门禁而丢失。

必须重新执行：

- E2回归：57/57。
- LOG导出回归：12/12。
- 新增诊断授权行为测试。
- 新增构建身份负向测试。
- 正式构建误注入E4开关测试。

若测试总数变化，必须提供旧测试到新测试的映射关系，解释哪些测试保留、哪些测试替换及其原因。

不得删除旧检查项后只报告新测试通过。

必须保留：

- 原始执行命令；
- 原始完整日志；
- 退出码；
- 测试数量；
- PASS数量；
- FAIL数量；
- 跳过数量；
- 测试环境和源码版本。

E2 57/57和LOG 12/12必须仍然明确标记为自动化证据，不能冒充Creator、微信开发者工具或真机证据。

E项：完整变更文件SHA256清单

004复审确认，Git差异涉及18个新增或修改文件，而原SHA清单只记录6项。

本轮必须解决这个问题。

以基线HEAD和最终HEAD的Git差异为准，枚举全部：

- 新增文件；
- 修改文件；
- 删除文件；
- 重命名文件。

逐个记录：

1. 完整仓库相对路径；
2. 变更类型；
3. 文件大小；
4. SHA256；
5. 是否在本任务授权范围内；
6. 对应的修改目的。

删除文件应记录原路径、原提交对象及删除状态，不能虚构删除文件的当前SHA256。

SHA清单必须覆盖全部Git差异，不能只列代码文件、测试脚本或ZIP包。

必须提供自动核验脚本或命令，验证：

- Git差异文件总数；
- SHA清单文件总数；
- 是否存在漏项；
- 是否存在重复项；
- 文件实际SHA与清单SHA是否一致；
- 授权范围外变更数量是否为0。

任一文件漏记或SHA不一致，证据链验收失败。

F项：v7包身份和历史证据保护

既有v7包记录：

文件名：

"V14-E4-WX-v7-E4-ReleaseDiagnostic.zip"

大小：

"270319 bytes"

SHA256：

"d5fc84af1b6e17feea0d002b0233623300dbd785af70125ca9d622fedaeed02f"

必须核对仓库原件与报告记录是否一致。

如果本轮没有重新构建，必须保留原v7身份，不得改写其历史。

如果本轮重新生成了包：

- 使用新文件名；
- 记录新大小；
- 重新计算SHA256；
- 记录对应源码HEAD；
- 记录构建配置；
- 明确说明新包与原v7的差异；
- 不得冒充原v7。

v4、v5、v6、v7历史记录必须保留，不能把旧失败记录改成通过。

G项：报告和CURRENT同步

更新：

"reports/FORMAL-INTEGRATION-V14-001/10-E4微信验证准备与操作说明.md"

以及根目录：

"CURRENT-STATUS.md"

必须准确写明：

- 004复审结论为需修改；
- 005补正内容；
- DEBUG与DIAGNOSTIC最终职责；
- 独立构建身份验证方式；
- 正向、负向行为测试结果；
- E2回归结果；
- LOG回归结果；
- 完整SHA清单结果；
- v7包身份及是否重新构建；
- Creator实际构建状态；
- 分离引擎实际状态；
- 微信主包大小状态；
- 微信开发者工具状态；
- 真机E4状态；
- topHit:null状态；
- OPEN-14状态；
- 正式工程是否修改或合并。

所有未实际验证的内容必须标记UNVERIFIED。

Gemini复审、阿九自测、ChatGPT独立复审必须分开记录。

不得把Gemini的PASS写成ChatGPT独立复审通过。

不得将自动化门禁通过升级为Creator构建或真机E4通过。

五、交付物

必须一次性提交完整交付包：

1. 修正后的BuildGate实现。
2. 修正后的DiagnosticSwitch实现。
3. 独立构建身份生成和验证实现。
4. 正式构建入口与E4测试构建入口隔离证据。
5. 真实行为级门禁测试。
6. DEBUG/DIAGNOSTIC测试矩阵完整结果。
7. 正式构建误注入E4配置的负向测试。
8. 身份缺失、身份冲突、错误目标的负向测试。
9. LOG按钮、回调、exportLog、剪贴板完整调用链行为测试。
10. E2 57/57原始日志。
11. LOG 12/12原始日志。
12. 所有新增负向测试原始日志。
13. 统一门禁汇总日志和真实退出码。
14. 完整变更文件SHA256清单。
15. SHA清单自动核验脚本和执行日志。
16. v4/v5/v6/v7包身份追溯报告。
17. 更新后的10号报告。
18. 更新后的CURRENT-STATUS.md。
19. 完整施工总结。
20. 最终HEAD及基线至最终HEAD的Git差异报告。

交付物不得只有截图、摘要或人工PASS表。

六、硬性验收标准

以下条件必须全部满足：

编号| 验收项目| 通过条件
A1| DEBUG解耦| DEBUG变化不能直接改变诊断授权
A2| DIAGNOSTIC| 独立控制诊断能力
B1| 构建身份| 与诊断开关独立、可信
B2| 误注入保护| E4配置误入正式构建仍然关闭诊断
B3| fail-closed| 缺失、错误、冲突身份均拒绝
C1| LOG按钮| 创建行为受真实门禁保护
C2| LOG回调| 直接调用路径受保护
C3| exportLog| 直接调用路径受保护
C4| 剪贴板| 正式构建不能绕过门禁
D1| E2回归| 57/57通过
D2| LOG回归| 12/12通过
D3| 新增测试| 所有正向和负向行为测试通过
D4| 统一门禁| 任一失败均exit 1
E1| SHA清单| 覆盖全部Git差异文件
E2| SHA核验| 实际文件哈希与清单完全一致
F1| 历史证据| v4/v5/v6/v7身份不混淆、不覆盖
G1| CURRENT| 与10号报告状态一致
G2| 权限边界| 正式工程零修改、零合并

任何一项不满足，整体不得判通过。

七、明确不在本任务范围内的内容

本轮不处理：

- OPEN-14玩法参数；
- 普通顶撞、爆发、犟住规则；
- Reset和检查点设计；
- topHit:null门禁；
- 第一关玩法体验；
- 正式工程合并；
- 正式构建发布；
- 微信审核和上线；
- 正式美术资源修改；
- 其他未授权模块。

冻结规则保持原样。

八、停止条件

遇到以下任一情况，立即停止并一次性报告：

1. 无法建立独立可信的构建身份。
2. 正式构建仍可能因E4配置误注入而打开诊断。
3. 无法测试生产实际调用路径。
4. E2 57/57回归失败。
5. LOG 12/12回归失败。
6. 统一门禁不能保证失败时exit 1。
7. SHA清单无法覆盖全部Git差异。
8. 必须修改正式工程或冻结玩法逻辑才能完成。
9. 发现授权范围外的变更。
10. 关键证据缺失，无法证明本轮结果。

停止时必须提交已经发现的全部问题和证据，不得先报通过再补证。

九、预计轮次与完成标准

预计轮次：

- 阿九：一次性整体施工和完整交付，1轮。
- ChatGPT：独立复审，1轮。

不允许将本任务拆成多个FIX或边做边追加整改项。

只有当全部硬性验收项目通过、原始证据齐全、最终HEAD和CURRENT状态一致，才允许结束施工并提交独立复审。

十、最终阶段边界

005通过只代表：

诊断授权逻辑、构建身份保护、行为级门禁及证据链补正通过独立复审。

不代表Creator实际构建通过。

不代表微信分离引擎已实测通过。

不代表微信小游戏主包已满足4096KB。

不代表微信开发者工具导入通过。

不代表真机E4通过。

不代表第一关玩法完整。

不代表正式工程集成完成。

"topHit:null"继续关闭。

OPEN-14继续未启用。

正式工程继续未修改、未合并。

阿九完成后必须停止，提交最终HEAD和全部交付物，等待ChatGPT独立复审。独立复审通过后，再由用户决定下一阶段操作
=====证据=====
---BuildGate.ts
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
---BuildIdentity.ts
// Independent build identity, declared by the build entry, NOT by the
// diagnostic switch. Repository/formal default: 'formal'. The E4 test
// package replaces this file AND DiagnosticSwitch.ts; replacing only
// the switch cannot upgrade a formal build (gate rejects formal).
export const BUILD_IDENTITY:string='formal';
---DiagnosticEntry.ts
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
17:import { tryCreateLogButton, handleLogTap, tryExportLog } from './DiagnosticEntry';
27:const BUILD=resolveBuildGate(BUILD_IDENTITY,DIAGNOSTIC_CONFIG); // 005: DEBUG never authorizes diagnostics
35:  private exportLog(){tryExportLog(BUILD,()=>this.logBuf.exportToClipboard(this.runId,(globalThis as any).wx,(globalThis as any).navigator,(ok,summary)=>this.log('EXPORT',summary)));}
529:    tryCreateLogButton(BUILD,()=>mk('LOG','LOG',vh/2-60));
556:        this.log('BUTTON',`${b.name} tapped ready=${this.adapter.ready}`);if(b.name==='LOG')handleLogTap(BUILD,()=>this.exportLog());
---统一门禁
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
exit=0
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
exit=0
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
exit=0
v8包 271671 c4e1cf67fcb898fd9729662a5d9f8759c12f9aa705e39d1a7d2c7266b1be3f0f，v7身份保留。UNVERIFIED: Creator/分离引擎/主包/开发者工具/真机。
