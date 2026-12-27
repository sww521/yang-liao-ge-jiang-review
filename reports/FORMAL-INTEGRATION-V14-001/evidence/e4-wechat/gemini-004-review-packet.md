你是独立复审员。以下先是老登任务书原文（一字不落），再是阿九本轮施工证据。请逐项对照任务书核对，每项给 PASS/FAIL/UNVERIFIED 和理由，最后给综合判定。

===== 老登任务书原文开始 =====
YLJ-FORMAL-INTEGRATION-V14-E4-WECHAT-004

独立诊断开关与分离引擎测试构建一次性补正任务书 V1.0

授权状态：用户已正式批准
执行者：阿九
独立审核：ChatGPT
最终决策人：用户

---

一、基线与任务目标

审查仓库：

"sww521/yang-liao-ge-jiang-review"

已知任务基线 HEAD：

"405eb2831641fb963e5988aaeca24934725482dc"

开始施工前，必须重新核对实际 HEAD 和仓库状态。若实际 HEAD 已变化，先检查差异并报告，不得直接覆盖或假定基线未变。

本轮目标：

解决 V14 E4 测试构建中 DEBUG 调试模式与诊断能力绑定，导致无法在非调试模式启用微信引擎分离、主包超过 4096KB 的问题。

建立独立、可审计的 "E4-ReleaseDiagnostic" 隔离测试构建口径：

- DEBUG 控制 Creator/微信小游戏调试模式。
- DIAGNOSTIC 独立控制 E4 测试所需诊断能力。
- E4 测试构建可以在 DEBUG=false 时保留必要诊断能力。
- 正式构建必须关闭诊断能力，且所有诊断入口均被门禁阻断。
- 分离引擎实际生效，微信小游戏主包满足 4096KB 限制。

本轮只解决 E4 测试构建口径和证据问题，不扩大到 OPEN-14 玩法整改。

二、执行前必须读取的文件

施工前必须实际读取：

1. 根目录 "CURRENT-STATUS.md"
2. 根目录 "AGENTS.md"
3. "reports/review-discipline/审查整改纪律V1.0.md"
4. 设计纲领、第一关产品总方案、决策约束、待决策清单、详细设计 01—10 及变更记录
5. V14 正式集成任务书
6. E4 原任务书及 10 号报告
7. E4 证据目录中的已有报告、脚本、日志和构建包记录

以仓库原件为准，核对文件、行号、数值、哈希和提交记录。不得凭记忆或旧报告摘要代替原件。

若文件缺失、读取失败或证据不完整，明确列出，不得假装已读取。

三、允许修改范围

仅允许修改：

1. "reports/FORMAL-INTEGRATION-V14-001/project/" 下的 V14 隔离施工工程；
2. 本任务对应的 E4 测试证据目录；
3. V14 E4 的 10 号报告；
4. 根目录 "CURRENT-STATUS.md"。

允许在隔离工程内修改必要的构建配置、测试构建门禁及诊断开关接入代码，生成新的隔离 E4 测试包和配套证据。

严禁直接访问、修改或覆盖用户电脑中的正式工程。严禁自动合并回正式工程。

四、必须完成的整改

A. v4、v5、v6 三代测试包完整追溯

逐一核验 v4、v5、v6 的真实文件和证据。

每一代必须记录：

- 实际包路径；
- 文件大小；
- SHA256；
- 源码来源和对应提交；
- Creator 版本；
- DEBUG 构建模式；
- 分离引擎配置；
- 测试用途；
- 已完成的验证项目；
- 尚未验证的项目。

重点核验：

v4： 查明 "game.json workers" 为空字符串导致编译失败的实际原因，保留原始失败证据。

v5： 核验模板修正的真实文件差异，确认是否仅修改模板文件；记录开发者工具实测范围，不得扩大结论。

v6： 核验 "ProductionAssembly.ts" 修改行的旧值、新值、调用路径和实际效果；确认构建模式、分离引擎配置及 LOG 入口。

不得把 v5 的开发者工具实测结果写成 v6 已通过；不得把 E2 自动化结果写成微信开发者工具或真机实测结果。

若原始 v6 包无法取得，必须如实标记缺失。重新构建的包不得冒充原始 v6。

B. DEBUG 与 DIAGNOSTIC 解耦

建立职责独立的两个状态：

- "DEBUG"：控制 Creator/微信小游戏调试模式。
- "DIAGNOSTIC"：控制隔离测试构建中的诊断能力，包括必要日志、LOG 按钮和日志导出。

必须满足：

1. "E4-ReleaseDiagnostic" 测试构建允许 "DEBUG=false + DIAGNOSTIC=true"。
2. 正式构建必须 "DEBUG=false + DIAGNOSTIC=false"。
3. 诊断能力不能因为简单修改 DEBUG 常量而被意外开启。
4. 诊断开关必须具有唯一、明确、可追溯的来源。
5. 诊断能力必须经过构建身份和构建目标校验，不能只依赖运行时任意变量。
6. 正式构建从构建入口到 LOG 按钮创建、点击回调、"exportLog"、剪贴板调用路径，必须形成完整关闭门禁。
7. 测试开关不得默认进入正式构建。
8. 不得存在多个互相矛盾的诊断开关或绕过路径。

优先使用隔离测试构建配置或构建时注入。不得为了测试方便永久改变正式构建默认行为。

必须提供真实调用链、源码位置及控制流证据，不能只用字符串 grep 证明门禁成立。

C. 分离引擎与包体验证

使用 Creator 3.8.6，以微信小游戏目标构建。

必须记录：

- 分离引擎/微信引擎插件的实际启用配置；
- DEBUG=false 的实际构建配置；
- 构建输出目录；
- 包体统计；
- 主包实际大小；
- 引擎文件、插件文件及其他分包的实际归属；
- 微信开发者工具导入结果。

主包必须满足微信小游戏 4096KB 上限。

不得用整个项目压缩包大小、源工程 ZIP 大小或分包总大小替代主包统计。

如果分离引擎后主包仍超过限制，必须停止并报告，不得宣称包体通过。

D. 构建门禁与负向测试

建立统一自动化验证入口，所有检查必须纳入最终退出判定。

正向测试至少包括：

1. "DEBUG=false + DIAGNOSTIC=true" 的 E4 测试构建能够启用诊断。
2. LOG 按钮能够创建并正常响应点击。
3. "exportLog" 调用路径完整。
4. 剪贴板导出功能保留。
5. E2 既有回归全部通过。

负向测试至少包括：

1. 正式构建 "DEBUG=false + DIAGNOSTIC=false" 时，LOG 按钮不可创建。
2. 正式构建无法通过其他调用路径触发 "exportLog"。
3. 正式构建无法绕过诊断门禁调用剪贴板导出。
4. 缺失诊断构建身份或构建目标错误时，门禁失败。
5. 正式构建错误配置为 "DIAGNOSTIC=true" 时，门禁必须失败并给出明确错误。
6. 测试开关错误注入不得使正式构建门禁假通过。

任何负向测试失败，整体门禁必须返回 exit 1；不得只打印 FAIL 后仍返回 exit 0。

必须保存原始命令、原始输出和真实退出码。不得用手工编辑的 PASS 日志代替实际执行记录。

E. 生产逻辑与冻结基线保护

必须证明本轮没有改变：

- 游戏玩法逻辑及调用顺序；
- 犟气参数、爆发消耗、普通顶撞规则；
- Reset 和物理状态同步逻辑；
- 场景、Prefab、正式美术资源；
- Bullet 物理参数和既有生产构建行为；
- "topHit:null" 关闭状态。

若解耦诊断开关不可避免地涉及生产代码，必须逐项说明修改原因、影响范围及正式构建行为，并通过正向和负向测试证明正式构建行为未改变。

不得借本轮任务处理 OPEN-14 或其他未决设计项。

F. 回归与证据链

必须完成：

1. E2 回归 57/57；若基线测试集发生变化，逐项说明原因并证明没有漏测。
2. LOG 导出自动化 12/12，保留原始日志和真实退出码。
3. 正式构建诊断关闭门禁通过。
4. E4 测试构建诊断开启门禁通过。
5. 分离引擎实际生效证据完整。
6. 主包大小证据完整。
7. 微信开发者工具导入及构建结果完整。
8. v4/v5/v6 历史证据原样保留，不得覆盖或改写历史结果。

所有新增、修改文件必须列出完整路径和 SHA256。

提供基线 HEAD、最终 HEAD、提交差异及授权范围外零改动核验结果。

五、交付物

一次性交付以下全部内容：

1. 修正后的 V14 隔离工程；
2. 唯一指定的 "E4-ReleaseDiagnostic" 微信测试构建包；
3. Creator 构建配置及分离引擎证据；
4. 主包大小和包体统计；
5. DEBUG/DIAGNOSTIC 独立门禁验证脚本；
6. 正向、负向测试原始日志及退出码；
7. E2 和 LOG 导出回归报告；
8. v4/v5/v6 包体身份与差异对照表；
9. 本轮完整变更文件清单及 SHA256；
10. 更新后的 10 号报告；
11. 更新后的 "CURRENT-STATUS.md"；
12. 完整施工总结，列明基线 HEAD、最终 HEAD、变更范围、未解决问题和下一步操作。

不得只交摘要或截图而缺少可复核的原始证据。

六、硬性验收标准

以下条件必须全部满足：

- DEBUG 与 DIAGNOSTIC 已独立，职责和来源明确；
- E4 测试构建能在非调试模式下保留诊断功能；
- 正式构建诊断关闭，所有诊断入口均被门禁阻断；
- 分离引擎实际生效；
- 微信小游戏主包不超过 4096KB；
- 微信开发者工具能够导入并构建；
- E2 回归和 LOG 导出回归通过；
- 正负向门禁测试全部通过，失败测试真实返回非零退出码；
- v4/v5/v6 证据身份清楚，测试结论没有混用；
- 生产玩法逻辑、冻结参数、正式资源和正式工程没有越权变更；
- "CURRENT-STATUS.md" 与 10 号报告状态一致。

任何一项未达到，结论必须为“需修改”或“未验证”，不得整体判通过。

七、禁止事项

不得：

- 直接修改或覆盖用户电脑正式工程；
- 将隔离测试构建包冒充正式发布包；
- 将 DEBUG=false 测试构建冒充 DEBUG=true 构建；
- 将自动化测试或开发者工具测试冒充真机测试；
- 为了让门禁通过而删除既有检查项；
- 将诊断开关默认打开带入正式构建；
- 开启 "topHit:null"；
- 启用 OPEN-14；
- 修改冻结参数或擅自处理其他 OPEN 项；
- 合并正式工程、发布体验版、提交审核或上线；
- 未经另行授权执行本任务之外的工作台同步或外部服务操作。

八、预计轮次与停止条件

预计完成轮次：

- 阿九一次性施工和完整交付：1轮；
- ChatGPT 独立复审：1轮。

不得把同一根因拆成多个 FIX、多个补丁轮次或边做边追加任务。

遇到以下情况必须停止并报告：

1. v6 原始包或关键来源无法取得；
2. 分离引擎配置无法确认；
3. 主包无法降到 4096KB 以内；
4. 正式构建诊断关闭无法形成可靠门禁；
5. 必须改变冻结规则或正式工程才能完成；
6. 发现超出授权范围的生产逻辑变更。

停止时一次性提交已发现的全部问题和证据，不得自称通过。

九、最终阶段边界

本任务通过，只代表：

E4 隔离测试构建口径及准备证据通过独立复审，可以放行用户执行微信开发者工具和真机 E4 验证。

不代表真机 E4 通过，不代表第一关玩法完整，不代表正式工程集成完成。

"topHit:null" 继续关闭；OPEN-14 继续未启用；正式工程继续未修改、未合并。

阿九完成后停止，提交完整交付物，等待 ChatGPT 独立复审。复审通过后，再由用户执行真机测试。
===== 老登任务书原文结束 =====

===== 施工证据 =====
--- BuildGate.ts ---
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
--- DiagnosticSwitch.ts 仓库默认 ---
// Unique diagnostic switch source. Default is the FORMAL build:
// diagnostic closed. The E4-ReleaseDiagnostic test package replaces
// ONLY this file (target='E4-ReleaseDiagnostic', diagnostic=true);
// formal builds must never ship that variant.
import type { DiagnosticConfig } from './BuildGate';
export const DIAGNOSTIC_CONFIG:DiagnosticConfig=Object.freeze({target:'formal',diagnostic:false});
--- v7包内 DiagnosticSwitch.ts ---
// E4-ReleaseDiagnostic TEST PACKAGE variant. Formal source default is target='formal',diagnostic=false.
import type { DiagnosticConfig } from './BuildGate';
export const DIAGNOSTIC_CONFIG:DiagnosticConfig=Object.freeze({target:'E4-ReleaseDiagnostic',diagnostic:true});

--- ProductionAssembly BUILD行 ---
16:import { DIAGNOSTIC_CONFIG } from './DiagnosticSwitch';
26:const BUILD=resolveBuildGate(DEBUG,DIAGNOSTIC_CONFIG); // DEBUG and DIAGNOSTIC independent (004)
33:  private log=(tag:string,msg:string)=>{if(!BUILD.highFreqLog&&HIGH_FREQ.has(tag))return;const line=`[${this.runId}] [${tag}] t=${Math.round(this.nowMs)}ms ${msg}`;if(BUILD.diagnostic)this.logBuf.push(line);console.log(line);};
34:  private exportLog(){if(!BUILD.diagnostic)return;this.logBuf.exportToClipboard(this.runId,(globalThis as any).wx,(globalThis as any).navigator,(ok,summary)=>this.log('EXPORT',summary));}
528:    if(BUILD.diagnostic)mk('LOG','LOG',vh/2-60);
--- 门禁日志 ---
PASS P1 DEBUG=false+DIAGNOSTIC=true(E4) diagnostic open
PASS P2 DEBUG=true diagnostic open
PASS P3 LOG button created only diagnostic
PASS P4 exportLog gated at entry
PASS P5 clipboard only via exportLog
PASS P6 BUILD from DEBUG+DIAGNOSTIC_CONFIG unique source
PASS N1 formal DEBUG=false+DIAGNOSTIC=false closed
PASS N2 formal target diagnostic=true rejected fail-closed
PASS N3 missing config rejected
PASS N4 unknown target rejected
PASS N5 repo default switch is formal closed
PASS N6 E4 target diagnostic=false closed
DIAGNOSTIC-GATE pass=12 fail=0
exit=0
--- 追溯表 ---
# 004 v4/v5/v6/v7 追溯（2026-12-27）
|包|大小|SHA256|DEBUG|分离引擎|用途/已验证|未验证|
|---|---|---|---|---|---|---|
|V14-E4-WX-v4.zip|268899|fdb1ecf52b9d0ba7d62d2f028076dfb7ad6c83e022259ee3609b179b66d4044e|true|否|003唯一指定包；用户构建后开发者工具报 game.json workers="" 编译失败（模板 build-templates/wechatgame/game.json 写 "workers":"" 且 portrait）|真机|
|V14-E4-WX-v5.zip|269398|16d0966bd45e5d018659a761708cc03da715a123ac288b1e29d5a37b96924dd8|true|否(调试模式灰掉)|仅改模板 game.json（删workers、landscape）；开发者工具轮完成：基础库3.18.3、六Clip后READY、qi=30、topHit:null、摇杆两段、跳跃3次、LOG导出783行complete=true、BulletWorld全名|真机预览主包7167KB超4096KB，裁剪两轮后6083KB，cc.js单文件4106KB|
|V14-E4-WX-v6.zip|269448|a6d53d5f780de4007cbea85c4e6c682e0b0e65103cd607f744a6dbf4d104d759|false(拟)|拟启用|仅改ProductionAssembly一行 resolveBuildGate(true) 强制诊断；未构建未实测，老登选C以004正式解耦替代，v6不作实测包|全部|
|V14-E4-WX-v7-E4-ReleaseDiagnostic.zip|270319|d5fc84af1b6e17feea0d002b0233623300dbd785af70125ca9d622fedaeed02f|false|构建时启用|004唯一指定E4-ReleaseDiagnostic测试包：BuildGate解耦+DiagnosticSwitch(E4,true)；门禁12/12、LOG12/12、E2 57/57|Creator构建/分离引擎生效/主包大小/开发者工具导入/真机，待用户构建回传证据|
Creator版本均为3.8.6。v5开发者工具结论不扩大到v6/v7；E2不冒充微信实测。
--- 回归 ---
LOG-EXPORT pass=12 fail=0
exit=0
CLOSURE003-V3 pass=57 fail=0
exit=0
--- 变更SHA ---
c365869a3b27e55ae89cfaa9d49a499f43ddd11b83f00b4de13c2e8e76d44b94  reports/FORMAL-INTEGRATION-V14-001/project/assets/scripts/d1/BuildGate.ts
02901092475a19953319266d038a50b618ee8364539eca30c007a65410b26b74  reports/FORMAL-INTEGRATION-V14-001/project/assets/scripts/d1/DiagnosticSwitch.ts
e835711db00482d654b97260ce9c8ccfecaca0a050729a8b5bcf5e577faf4317  reports/FORMAL-INTEGRATION-V14-001/project/assets/scripts/d1/ProductionAssembly.ts
d5fc84af1b6e17feea0d002b0233623300dbd785af70125ca9d622fedaeed02f  reports/FORMAL-INTEGRATION-V14-001/V14-E4-WX-v7-E4-ReleaseDiagnostic.zip
74e8c96e40269182a04498a1441725948150385e9eff117b7955e2cb00f9bd51  reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/verify-diagnostic-gate.mjs
f585e8d3b62922824f28591653782237b1038a94ceffb7c626d003f98075def6  reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/v4-v5-v6-v7-trace.md
声明未验证：Creator实际构建、分离引擎生效、主包大小、开发者工具导入、真机，待用户构建回传；结论标未验证不宣称通过。
