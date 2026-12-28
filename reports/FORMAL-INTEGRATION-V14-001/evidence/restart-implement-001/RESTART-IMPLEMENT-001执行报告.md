# YLJ-V14-TOPHIT-BURST-001-RESTART-IMPLEMENT-001 执行报告
- 基线 HEAD：389b4770f8ece402189a9b9461efcef425fea65a（施工前 list_commits 实查一致；必读 CURRENT/AGENTS/审查整改纪律/提案原文已读，候选 4 个待改文件与远程逐字核对一致）。
- 施工目录：reports/FORMAL-INTEGRATION-V14-001/formal-top-hit-burst-001/（隔离候选，185 文件不变，无新增文件）。正式工程/D 盘零修改，不合并、不发布、检查点未实现、冻结参数未改。
- 结论：已完成、待 ChatGPT 独立复审。E2 73/73；E3/E4/真机/包体 UNVERIFIED，不自宣通过。

## 实施内容（4 文件）
1. ProductionAssembly.ts：系统层「暂停」按钮（左上，避摇杆/右三按钮/胶囊，尺寸位置为实施参数待 E4 量测）→暂停层（继续游戏/重开本关）→二次确认（取消左、确认重开右异位，文案「犟气回到 30，本关进度和已撞动的物体都会恢复到开局。」）→执行遮罩「正在重开…」→失败层只给「重试重开」。暂停真实冻结：autoSimulation=false、update 入口 gameplayFrozen 短路（nowMs/step/冷却/耗气不推进）、clearTransient 清摇杆/犟住/待发冲量、接触回调 contactFrozen 不结算；继续同帧恢复 autoSimulation、接触账作废重建、输入最后开放摇杆零。暂停中切后台保留冻结物理态（不速度清零），返回仍暂停。
2. ProductionInputAdapter.ts：PauseRestartUiCore 纯逻辑状态机（取消安全默认、350ms 防穿透为实施参数预设非冻结待 E4 量测、点外取消、无超时、失败只重试）；ResetGate 升级跨帧唯一事务 begin/poll/interrupt（SyncReset→WaitPhysicsStep→StabilityVerify→Ready/SafeStop，resetInProgress+ready=false 全程，endReset(true) 不开放，等待期连点/重入/recoverLocal 拒绝，切后台中断失败关闭，显式重试全事务，失败记录 append-only 不被成功覆盖）；adapter.gate() 单例，UI/键盘 R/诊断 RESET 同一入口；暂停期键盘全拒（含 R 不绕确认）。
3. BulletPhysicsPort.ts：BulletSubstepCounter 绑定底层 DynamicsWorld_stepSimulation。计数口径按 Bullet C++ 源码：maxSubSteps=0 变量步长（Cocos PhysicsSystem 自动步进实际参数，源码核对）模糊零计 0、否则恰 1 且返回值须相等；maxSubSteps>0 返回未裁剪 numSimulationSubSteps、实际执行 min(num,max)，只计裁剪后实际数并校验返回值合理性，绝不用未裁剪值冒充；异 world/参数异常/返回值异常/底层抛错/绑定不可用/函数不可写一律不计数且证据不可信→ResetGate 失败关闭。AFTER_PHYSICS/update/stepCount/日志/接触从未作计数。verifyFixturesProduction 只读稳定性核验；verifyFixtureReset 速度缺失判失败（取消旧放行）。
4. MotionSystem.ts：主角复位速度不可读判失败（取消 !vel 放行）。主角纳入 resetSet 与三夹具同一 Bullet 标准（位置逐轴<0.05、rotDot>0.999、线/角速度<0.05，静态核验+真实子步后稳定性核验双段，requiredSubsteps=2/timeout=5000ms 为实施参数待 E3 登记）。

## 证据（本目录原始文件）
- e2-tests/restart-implement-e2-test.mjs；e2-red.log（改前红：PauseRestartUiCore 不存在 exit=1）；e2-green.log 73/73 exit=0。覆盖 UI 取消/防穿透/点外/无超时/失败重试、计数零步/多步/裁剪/异 world/抛错/返回值造假/绑定缺失/不可写/卸载还原、跨帧门禁/重入/超时/不可信证据/计数器不可用/静态失败/稳定性失败/切后台中断重试/失败记录保留、暂停输入与键盘门禁、主角旋转角速度与速度缺失、普通失败保气、检查点阻断、装配静态接线。
- mutation.log：10 项反向故障注入全部被抓（零步计数、返回值不校验、READY 提前、不可信证据忽略、取消变执行、防穿透移除、失败记录擦除、旋转不核、Node 降级放行、暂停累计 nowMs），恢复后 73/73。
- gate.log：机器门禁 12 项 GATE-EXIT 0。
- regression.log：既有 reset-entry 17/17、reset-production-r4 13/13、top-hit-burst 58/58。另两套旧测试（reset-physics-r4、top-hit-burst-r1）在基线代码上同样失败（harness 与 R4 代码脱节，基线对照实测），非本轮引入，如实标注不冒充通过。
- Gemini 复审：gemini-review-1.txt（FAIL 6 项）→逐项处置（裁剪计数实现、计数器单例、直达路径清空、防穿透标注；counter 校验顺序与 endReset 边界按原文复核）→gemini-review-2.txt PASS。其卸载建议已采纳（onDestroy 还原底层函数，E2 C13）。Gemini 只作参谋，不作审批依据。注：gemini-3.1-pro-preview 免费额度为 0，实际用 gemini-3-flash-preview，材料含任务书原文+提案原文+完整 diff+E2/变异原始输出。
- ZIP：formal-top-hit-burst-001.zip 1328410 字节 SHA256 8323a88e963adf365f85fb58cd335cf529a6fe95a3a4239399b5fb7ea8cbbc8e（185 文件，与候选目录逐文件哈希一致）。诊断包用户明确不要，未提交入仓（本轮任务书未要求诊断包实测）。

## 检察官十条核对
1. 逐文件逐行含适配器内部：4 文件全 diff 自查，接触/键盘/后台/动画 READY 链逐项核。2. 证据来源：E2 替身只在 Bullet/Cocos 边界，真实子步运行时可达性标 E3 UNVERIFIED 不冒充。3. 每失败分支后续执行：fail() 统一关 ready、safeStop、记失败、回调 UI 失败层，无继续执行。4. 失败不被成功覆盖：resetFailures append-only，E2 G13+变异证明。5. 失败传播安全状态：physicsFault/切后台中断 gate，ready 锁死。6. 异常不二次抛错：catch 不读异常 message、不插值。7. 测试替身层级：真实 ResetGate/MotionSystem/adapter/counter/verify 组合，假 bt 只模拟 Bullet 返回语义。8. 参数裁决：冻结参数未动；350ms/2 子步/5000ms/按钮几何标注实施参数待 E3/E4。9. 状态生命周期：paused/ui state/epoch/resetInProgress/ready/resetFailed 所有者与清除条件见代码注释与 E2。10. 生产测试共用实现：E2 直接 import 生产模块，无手动重写回调。

## UNVERIFIED（不自宣）
Creator 3.8.6 E3（globalThis.Bullet 包装可达性、physicsWorld.impl 类型、返回值运行时类型、暂停 accumulator 时序、主角步后沉降速度、稳定性窗口步数）、微信开发者工具与真机 E4（暂停按钮热区/胶囊避让/双指/切后台锁屏整链）、包体、TypeScript 严格编译（本机无 Creator）。真实子步计数若 E3 证明绑定不可达，按任务书停工提交证据、不近似替代，届时整关重开保持失败关闭。

## R1 补正（YLJ-V14-TOPHIT-BURST-001-RESTART-IMPLEMENT-001-R1，基线 07f5dcb84196db1bd0488800108f3ea45e949005）
- A 阶段：MotionSystem world 新增权威字段 phase（初始 'OUTBOUND'），reset('full') 显式恢复 phase='OUTBOUND'（rescue pending、carrying false、roads/crates/mechanisms 初始值原已恢复）；reset('local') 保留 phase/rescue/carrying/progress。progress 仅数值计数，不证明阶段。
- B epoch：生产检查原已存在；新增负向 E2（begin 后改 epoch、计数达标仍失败关闭、失败记录、显式重试完整事务成功）与变异（删 epoch 检查被抓）。
- C 成功回调：根因 onSuccess 先 markReady 使 UI=playing、后续 refresh 抛错时 markFailed 只接受 executing 而失败，UI 停 playing 且 ready=false。修复 markFailed 接受 executing|playing（仅失败路径调用），失败必显重试入口。
- 新旧分开登记：R1 新增 E2 26/26（r1-e2-red.log 红 20/26 → r1-e2-green.log 绿）；R1 变异 3/3 被抓（r1-mutation.log）；受影响回归 reset-entry 17/17、reset-production 13/13（r1-regression.log）；原 73/73 基线重跑仍绿（r1-baseline73.log）、门禁 exit 0（r1-gate.log），未覆盖原证据。
- Gemini 复审（gemini-3-flash-preview）：首轮因材料只给 grep 行误判 full reset 漏 rescue 等，给完整原文后确认 full/local/rollback 无遗漏；其 checkpoint 分支 carrying 建议未采纳——检查点字段 OPEN 且本任务禁止实现检查点，该分支为阻断死代码。Gemini 只作参谋。
- 正式 ZIP 更新：185 文件，1328600 字节，SHA256 411aede8f9e7833e92c7c5e7b308d4c3a54d56c1cf84023501e05c703d5f43e9。
- E3/E4/包体仍 UNVERIFIED；正式工程未改未合并未发布；交付后停等 ChatGPT 复审。

## R2 补正（YLJ-V14-TOPHIT-BURST-001-RESTART-IMPLEMENT-001-R2，基线 381520410b777b8f765e707b908782c9abf9f497）
- 唯一问题闭合：新增生产函数 ensureRestartFailureUi（ProductionInputAdapter 导出，Assembly 实际调用）：markFailed 后试正常 refreshPauseUi，抛错则走 Assembly 独立最小渲染 showRestartFailureFallback（不复用 refreshPauseUi，逐步 guard、先注册 RETRY 到 overlayButtons 供既有 tap handler，文案/图形异常不丢重试入口）。onFailure 与 begin 拒绝路径均经此兜底；setLabel 异常单独 guard；不重开 READY。
- E2 真实生产路径（restart-r2-e2-test.mjs，红：函数不存在 exit1 → 绿 35/35）：S1 resetVisual 异常、S2 markReady 后刷新异常、S3 失败 UI 刷新异常，均验证失败关闭、ready=false、resetFailed、失败记录、失败遮罩+RETRY 可见、UI 非 playing；点击重试进 executing、完整 ResetGate 重跑（静态核验+新鲜子步等待+步后核验计数重跑）、最终 READY 与 UI playing 一致。S6-S8 静态核 Assembly 真调用与 fallback RETRY 注册。
- 变异：删 fallback 调用被抓（r2-mutation.log）。R1 E2 26/26 重跑绿（r2-r1regression.log）；门禁 exit 0（r2-gate.log）。A/B 沿用 R1 证据未重复施工；历史 73/73 等保留不冒充本轮。
- Gemini 复审（gemini-3-flash-preview）OVERALL PASS，只作参谋。
- 正式 ZIP：185 文件，1329228 字节，SHA256 738a275bb962548735aa382e5b93ad3a2ded36c09878555be45ddbfb20604c62。
- E3/E4/包体 UNVERIFIED；正式工程未改未合并未发布；停等 ChatGPT 复审。

## R3 补正（YLJ-V14-TOPHIT-BURST-001-RESTART-IMPLEMENT-001-R3，基线 f680c81d4a46017df5bd2586f409b062fe2dc544）
- A 生产 fallback 可验证：renderRestartFailureFallback(prims)/dispatchOverlayButtonTap/beginRestartSafely 三个生产函数，Assembly 传 Cocos prims 与真实 handler 实际调用，E2 传记录 prims 执行同一份逻辑（删测试自制 fallback 验收）。命中区仅在可见重试入口创建成功后注册（按钮→纯文案两级），双失败不注册假命中。
- B beginRestart 前置异常：refreshExecuting/installCounter 抛错经 beginRestartSafely 路由统一失败路径（autoSimulation 关、ready=false、resetFailed、失败记录追加、SafeStop、UI failed、独立 fallback 可见可点），gate 未启动不半启动；重试重新进唯一 ResetGate 全事务新鲜计数。
- R3 E2 66/66（红 exit1→绿）覆盖 S1-S12；变异 2/2 被抓；R1 回归 26/26；门禁 exit0。历史 73/73、58/58 复用未冒充本轮。Gemini 复审 PASS（参谋）。
- ZIP 185 文件 1330339 字节 SHA256 df44bcf09b110436ebd73762e9d48b95cddb5df0d11d3b14d931ad878ec53234，解压与候选逐文件 diff 一致。
- E3/E4/包体 UNVERIFIED；正式工程未改；停等 ChatGPT 复审。

## E3 实测与修复（2026-12-28 晚，用户 Windows Creator 3.8.6 编辑器预览）
- 首测：启动/移动/顶撞涨气/暂停冻结/继续/二次确认/取消/失败兜底成立；确认重开失败 reason=untrusted-substep-evidence（计数器 installed=true，Bullet 绑定返回值与校验假设不符）。
- 修复：①计数器在参数可确定实际步数情形接受 void 返回（maxSubSteps=0 或 timeStep=fixed），其余仍失败关闭，并记录 lastReject；②稳定性未过继续等反复验至超时（实测 LightCrate linVel 0.051→0.041 后通过）；③重开前 resetAccumulator、计数器先装再开物理；④失败关 autoSimulation。
- 复测全流程用户确认其余没问题：基础操作、跳跃、爆发、暂停/继续/取消/两次重开（犟气回30、四物体 Bullet 复位 ok=true）、掉落自动恢复保气、暂停层锁定操作。第6步犟住+摇杆鼠标单点测不了记 UNVERIFIED 待真机双指。
- 回归：基线 E2 73/73（G17 更新为沉降重试至超时失败关闭）、R3 E2 66/66、门禁 exit0。ZIP 1330763 字节 SHA256 19fa5a5b017b6f54b11626b680a17cf4808048010ccd9f97e45bf4061dc49c3a。
- E4 微信/真机 UNVERIFIED；正式工程未改；停等 ChatGPT 复审。

## E4 微信实测（2026-12-28 晚）
- B方案构建成功：主包2.28MB、resources分包1.36MB、cocos-js/assets 459KB、chunks 52KB、总量4.14MB（开发者工具详情截图）。
- 模拟器首测抓到真bug：enterPause接触abortAll在微信转译下pair undefined抛错挡暂停层；修复ContactLifecycle.abortAll改forEach+防护、暂停/继续清理异常兜底。重构建后模拟器暂停重开成功、箱羊回原位。
- 真机15项用户确认全对（含双指BRACE+摇杆、两次重开、掉落恢复、切后台、暂停切后台）；第14锁屏录屏自动切断，用户自述回游戏羊静止可移动。录屏257秒抽帧核对含多次暂停/确认画面。
- 回归E2 73/73、门禁exit0。正式工程未改；停等ChatGPT复审。
