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

以上为老登任务书原文（一字不落）。以下是阿九施工前方案，请逐项对照任务书审查，指出方案哪里不满足硬性验收、哪里会被老登打回，给出必须修正项。不要泛泛肯定。

背景事实（基线32508191）：
- 005现状：BuildIdentity.ts导出常量'formal'，DiagnosticSwitch.ts导出{target:'formal',diagnostic:false}；E4包v8靠替换这两个文件为E4值；ProductionAssembly模块级const BUILD=resolveBuildGate(BUILD_IDENTITY,DIAGNOSTIC_CONFIG)；BuildGate只验identity+switch两字符串；DiagnosticEntry三个函数收auth对象；LOG按钮在ProductionAssembly.buildUI里tryCreateLogButton，uiTap里handleLogTap->exportLog->tryExportLog->LogBuffer.exportToClipboard(wx/navigator)。
- 005行为测试在测试脚本自写chain()模拟调用链，未执行ProductionAssembly。
- Integration.scene组件类型为ProductionAssembly脚本meta uuid的压缩形式bb112Q3DUJKsqEvIp6EckbB。
- Creator 3.8 cc/env提供构建时常量WECHAT/DEBUG（官方文档确认WECHAT为平台标识构建时常量）。

阿九方案：
A身份：双构建入口。ProductionAssembly改为正式入口，身份内生于入口类（protected buildIdentity()返回'formal'、diagnosticConfig()返回formal/false），不再import BuildIdentity/DiagnosticSwitch，两文件删除。新增E4Assembly子类（override返回'E4-ReleaseDiagnostic'与{target:'E4-ReleaseDiagnostic',diagnostic:true}），源码只存E4证据目录e4-entry/，不进project/assets，正式构建不编译它；E4包v9由脚本把E4Assembly.ts+.meta装入assets并生成E4Integration.scene（由Integration.scene确定性变换：仅组件类型uuid与场景名不同，脚本断言diff字段）。实际目标绑定：ProductionAssembly import {WECHAT} from 'cc/env'，gate第三输入actualTarget=WECHAT?'wechatgame':'non-wechat'；BuildGate同时验identity、switch、actualTarget，E4授权要求三者全对；DEBUG不进gate。误带验证：把E4身份/开关文件塞回正式工程assets，ProductionAssembly不import它们，行为测试仍拒绝；单独/同时误带都测。
B测试：Node module customization hooks桩'cc'与'cc/env'，真实import ProductionAssembly与E4Assembly（证据目录版，import路径指向project源码），实例化组件，桩Node/Canvas等最小cc表面，驱动真实buildUI/uiTap/exportLog路径与计数：按钮节点创建数、回调、exportLog、wx.setClipboardData调用数。覆盖任务书13项。cc桩只提供引擎表面，不模拟生产逻辑。
C SHA：脚本以git diff --name-status -M 基线..HEAD（提交后）或基线..工作区（提交前--cached+untracked枚举）自动生成changed-list与sha清单，核验脚本比较Git集合=变更清单集合=SHA集合（除清单自身自引用排除并写明），漏/重/错exit1；负向注入删一行证明能捕获。005清单漏项（005-changed-list.txt未入SHA）一并在报告更正说明，本轮清单全覆盖。
D证据：统一门禁脚本记录命令/目录/node版本/基线HEAD/执行HEAD/每项输出/PASS-FAIL-SKIPPED/退出码，分别落日志；Gemini原文归档。
v9新包：脚本从project生成，含E4Assembly+E4Integration.scene，记录大小/SHA/来源链；v7/v8不动。

请重点挑：1)入口子类身份算不算"独立可信来源"，老登会不会仍判普通源码声明；2)E4Assembly只存证据目录、包内装入，来源链是否可审计；3)场景确定性变换风险；4)cc桩驱动ProductionAssembly是否算真实装配，buildUI依赖面多大；5)SHA自引用与提交时序（清单在提交内、HEAD在提交后）如何闭环；6)还有哪些硬性项方案没覆盖。
