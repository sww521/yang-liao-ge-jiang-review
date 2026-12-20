# 报告90 E2证据清单（test90-manifest）

- 对应报告: 报告90《C′ E3 M7真实接触修复与验证》阶段1-2
- 任务编号: YLJ-CPRIME-E3-FIX-005（本补证 YLJ-CPRIME-E3-FIX-005-E2-EVIDENCE）
- 测试基线HEAD: `8efe74c2a33168f3da61b710bbf0c861b8759723`（GitHub API list_commits首条核对）
- 情况分类: **情况B**——原始脚本存在（hidden_files/cprime-e3-2026-12-20/e2-90/test90.mjs），原始输出缺失；本次为补证重新执行，**不是**报告90当时的历史输出，不得冒充。
- 执行命令: `node e2-90/test90.mjs`（在hidden_files/cprime-e3-2026-12-20目录）
- Node: v24.22.1；OS: Linux x86_64；执行时间: 2026-12-20T12:51:09+00:00
- 退出码: 0；stderr为空；结果: test90 PASS 15/15
- 业务代码改动: 无。未做包、未启动Creator、未重跑E3。有效仍114/120，M10未闭合。
- Gemini: 带完整背景实际调用，gemini-3.8-flash未降级；采纳N:M映射诚实标注/禁止数字对齐伪装/静态断言不冒充运行时（下表已标注部分覆盖与额外项）。

## 15项逐项（脚本实际用例 vs 任务书枚举，N:M映射）

| 脚本# | 类型 | 输入/检查对象 | 预期 | stdout | 结果 | 对应任务书项 |
|---|---|---|---|---|---|---|
| 1 | 运行逻辑 | supportDecision(false,[0,1,0],{x:1,z:0}) | supportedReal=false,supportVel.x=0 | ok 1 | PASS | 任务1 |
| 2 | 运行逻辑 | supportDecision(true,null,{x:1,z:0}) | supportedReal=false,supportVel.x=0 | ok 2 | PASS | 任务2 |
| 3 | 运行逻辑 | supportDecision(true,[0,-1,0],{x:1,z:0}) | supportedReal=false,supportVel.x=0 | ok 3 | PASS | 任务3 |
| 4 | 运行逻辑 | supportDecision(true,[0,1,0],{x:1,z:0}) | supportedReal=true,supportVel.x=1 | ok 4 | PASS | 任务4 |
| 5 | 运行逻辑 | supportDecision(false,null,{x:1,z:0}) | supportVel.x=0 | ok 5 | PASS | 任务5 |
| 6 | 运行逻辑 | evaluatePlatform(报告88模式:平台动/角色0.36/contact恒false) | validPlatform=false,contactSteps=0,lastContactStep=null | ok 6 | PASS | 任务6 |
| 7 | 运行逻辑 | evaluatePlatform(真实随行360步,contact s>=10) | validPlatform=true,contactSteps=350,lastContactStep=359 | ok 7 | PASS | 任务7 |
| 8 | 静态 | CPrimeE3Main含 stepNode.active = j.cell !== 'M7-platform' | M7停用StepBlock | ok 8 | PASS | 任务8 |
| 9 | 静态 | 含 stepBlockActive 与 colliderInventory | 读回+清单字段存在（六碰撞体清单细节未逐字段断言，任务10部分覆盖） | ok 9 | PASS | 任务9+10(部分) |
| 10 | 静态 | 不含 'contactPlat || supported' 与 'supported ?' | 无几何支撑统计/注入旧路径 | ok 10 | PASS | 任务12（任务13隐含） |
| 11 | 静态 | 含 geomSupportedCandidate/supportedReal/supportVelReason | 字段拆分（六字段未逐一断言，任务11部分覆盖） | ok 11 | PASS | 任务11(部分) |
| 12 | 静态 | 含 j.arch==='B' && j.repeat===1 | 诊断队列B r1（D/F禁用未断言，任务14部分覆盖） | ok 12 | PASS | 任务14(部分) |
| 13 | 静态 | TestDefinitions T8含stepBlock:true | T8保留 | ok 13 | PASS | 任务15(拆分) |
| 14 | 静态 | T7至T8间无stepBlock:true | T7无台阶 | ok 14 | PASS | 任务15(拆分) |
| 15 | 静态 | Sha256.ts含sha256 | Sha模块存在（报告86回归面，非任务书15项之一） | ok 15 | PASS | 脚本额外项 |

## 诚实标注（偏差）
- 任务10（六碰撞体清单逐字段）、任务11（六字段逐一）、任务13（supportVel经supportDecision）、任务14（D/F禁用）在脚本中为部分/隐含覆盖，未逐项显式断言；不得以15/15宣称任务书15项全量显式覆盖。
- 脚本13/14拆分对应任务15；脚本15为Sha回归额外项，非任务书项。
- 第8-15项为源码静态断言，只证明字面口径，不证明运行时行为；真实接触/法线/承载仍UNVERIFIED，待诊断轮。
- 归档脚本单独在仓库内不可直接运行（依赖hidden源码相对路径），SHA256只证明归档文件完整性与原脚本一致。

## 证据文件
- test90.mjs / test90-stdout.txt / test90-stderr.txt / test90-environment.txt / test90-manifest.md / SHA256SUMS.txt
