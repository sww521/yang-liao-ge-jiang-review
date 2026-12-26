# CLOSURE-003 段 A 整改报告（待 ChatGPT 独立复审）

基线 HEAD b19bff0db9a655801d3346d9caa0351562cf881c（文件内登记基线，实际提交 HEAD 以 Git 记录核验）。范围仅 V14 隔离副本；正式工程未改未合并；topHit:null 关闭、OPEN-14 未启用、检查点 OPEN、冻结参数未改。段 B 未启动，等老登放行。结论上限：段 A 整改完成待复审，Creator/Bullet 原生/正式产物证据 UNVERIFIED。

## 六项对照
1. 爆发预检无副作用：pointerBegin 先 peekControl 命中 burst 才 feedBurstDir；拒绝只记原因（insufficient-qi/airborne/burst-active/recover/reset/safeStop），不清空 pending、不改 move/qi。键盘 Shift 改用同一 burstPrecheck。fedDir 在 safeStop/recover/clearTouches 清除。
2. 掉落恢复：safePoint/start 对齐 HOME (0,0.66,3)（胶囊半高约0.65、地面顶面0）；adapter.recoverLocal 走 ready/suspended/resetInProgress 门禁，reset('local')，失败 ready 关闭+safeStop+闩锁不重复提交，显式 ResetGate 成功解闩；保留 qi/roads/crates/mechanisms/rescue/carrying/progress，瞬时状态清理；日志 target=safePoint 不再误称 HOME。真实 Bullet 读回段 B UNVERIFIED。
3. 落地支撑：LandingJudge 组合法线 y>0.5+接触点脚下几何（point.y<=footY+0.25、水平距<=0.55，候选阈值非冻结）+velY<=0.5；多点任一有效支撑即 LAND；数据缺失保守拒绝；原始接触数据与判定入日志。法线方向语义段 B 原始日志实证 UNVERIFIED。
4. blur/EVENT_HIDE 共用 adapter.safeStop（清 pointerIds/fedDir/InputCore、onSafeStop 清按键/锁存/接触 ABORT、onFocusLost 物理停止）；恢复共用 recoverFocus 幂等门禁，physicsFault 不解锁，旧输入不复活。
5. 构建隔离：cc/env DEBUG 驱动 BuildGate，正式态关高频日志、剥离 T 机器人；构建配置说明.md 已更新。正式产物核验 UNVERIFIED（段 B）。
6. 接触生命周期：ContactLifecycleTracker 五字段+七例，Assembly 回调/失焦/掉落/销毁共用；事件配对表已更新，段 B 复算 UNVERIFIED。

## 证据（evidence/closure003-stageA/）
- 复现红：closure003-repro-red.mjs 修前 FAIL 4（跳跃 pending 被清、safePoint、safeStop/recoverLocal 缺失），修后 PASS 4。
- 新 E2：closure003-stageA-e2-test.mjs 41/41 PASS（AC1/2/3/4/5/6 逐项）。
- 变异：pending 清空回退+上升判定回退，测试 FAIL 2 被抓（mutation.log）。
- 既有：animation-clip-gate 29/29、config-isolation 19/19 PASS；formal-v11 因 GLB 本体不在仓库树 ENOENT 未跑完（环境缺口，非本轮引入）；reset-entry 16/17，E13 与基线代码矛盾为既有陈旧断言，未改口径掩盖。
- 机器门禁 gate-check.sh exit=0；pendingCleared/DEBUG_LOG=true 残留 grep 干净。
- 回滚：stageA.patch（git diff，26732 字节）反向 apply 可回滚已改文件；新增文件删除即回滚。

## AC 判决（段 A）
AC-1.1/1.2/1.3 PASS(E2)；AC-2.1 PASS(E2 子条件逐项见测试)，AC-2.2 NEEDS-REVIEW(段B原生读回 UNVERIFIED)；AC-3.1/3.2 PASS(E2 判定逻辑)，Creator 部分 NEEDS-REVIEW；AC-4.1/4.2 PASS(E2)；AC-5.1 NEEDS-REVIEW(正式产物 UNVERIFIED)；AC-6.1 PASS(E2 七例)，段B复算 UNVERIFIED；AC-6.2 仓库交付随本次提交核验，工作台未同步单独报告。

## 检察官十条
①逐文件逐行：改动 4 旧文件+3 新模块，diff 全查。②证据来源：E2 替身在 PhysicsPort 层，不冒充 Bullet。③失败分支：recoverLocal 失败闩锁、safeStop 幂等、orphan/late exit 分开记。④失败不被覆盖：fallRecoverFailed 闩锁至显式 reset 成功。⑤向上传播：失败 ready 关闭+safeStop。⑥异常不二次抛错：catch 不读 message。⑦替身层级：StubPhysics 替 PhysicsPort，生产组合类直测。⑧参数身份：落地阈值候选标注，冻结参数未动。⑨状态生命周期：fedDir/pointerIds/lifecycle/generation 设置清除逐项。⑩生产测试共用：测试直调生产 Adapter/System/模块，无重写回调。

## UNVERIFIED 清单
Creator E3、真实 Bullet 原生位置/线速度读回、法线方向语义、正式构建产物、段 B 事件配对复算、微信 E4、formal-v11 全量（GLB 缺）、工作台同步。

## 段A剩余缺口整体闭环（基线 2ed2ee05）
A 接触生命周期：双方 UUID 身份、迟到 EXIT 消费最旧 ABORT 队列不关新生命周期、Reset/blur/HIDE/掉落/销毁统一 abortAll+generation，关键序列 E2 通过。
B 正式键盘隔离：onKeyDown 入口 shouldHandleKeyboard(BUILD) 门禁在 dispatch/T 之前，正式态阻断、诊断态保留；E13 改为真实入口门禁断言保留原意图，17/17。
C 安全停止幂等：suspended 时重复 safeStop 直接忽略，三连触发只执行一次停止事务（计数断言）。
D 复现证据：基线 b19bff0d 真实旧代码同测试 FAIL 4 exit=1（repro-baseline-FAIL.log），整改后 PASS（repro-after.log）。
E 恢复保留：crates=settled、mechanisms=open 非默认逐项保留，E2 48/48。
F 回归全绿：48/48、29/29、19/19、formal-v11 44/44（GLB 本体按期望哈希 96e75c59…316d/415784 字节恢复入隔离工程）、reset-entry 17/17；gate-check 原始输出+exit=0；回滚演练哈希对照一致（rollback-drill.log）。
诊断包 closure003-stageA-diagnostic.zip 1175272 字节 SHA256 2522cc49d4a9d28716a756c83d2b024f5ab82ed962e4d77cac1748ebd0b29118（顶层 project/，210 文件）。段 B 操作：解压后 Creator 3.8.6 打开 project、Integration 场景预览，WASD 移动/空格跳/Shift 爆发/F 犟住/R 重置/T 机器人，日志回传；段 B 未放行前不执行。
UNVERIFIED 不变：Creator/Bullet 原生/正式产物/段B复算。

## 段A复审未通过项闭环（基线 c486f8f0）
1. 原生键盘：NativeKeyTracker 真实入口逻辑，Assembly nativeDown/nativeUp 委托，正式态 keys/nativeKeys 不写入不移动，诊断态正常，E2 双向实测。
2. CONTACT 身份：实际 Collider UUID（selfCollider.uuid/otherCollider.uuid），ENTER/EXIT 日志含 runId/gen/self/other/pair/lifecycle/type；ABORT 日志同字段。生产回调字段由 Assembly 代码实证，Creator 原始日志段 B UNVERIFIED。
3. 迟到 EXIT：引擎事件无 lifecycle id 无法可靠区分，明确标记 ambiguous-exit-uncertain，消费最旧 ABORT、保持新生命周期打开、下一 EXIT 关闭新生命周期；负向序列（旧不来新先到、连续 Reset 多 ABORT）E2 通过，不伪造配对。
4. 门禁/回滚：gate-check 缺失文件改 NA 判定、stderr 空、exit=0；本轮全量回滚演练三方哈希一致、新文件回滚后不存在。
回归：55/55、44/44、17/17、29/29、19/19；变异 4 FAIL 被抓。诊断包 1176432 字节 SHA256 0105d4d1421cf8d49a8b6a26d5e811382bee2252cbf191fe5cb6037f0d407ec2。UNVERIFIED：Creator/Bullet 原生/正式产物/段B复算。

## 段A最终整体整改（基线 550482c2）
1. 迟到 EXIT：UNCERTAIN 类型，不确定生命周期保持打开、只由 ABORT 清理，永不伪装正常关闭；技术限制如实记录（引擎 EXIT 无 lifecycle id）。必测序列 E2 覆盖。
2. ABORT 日志：formatContactEvent 统一 runId/gen/self/other/pair/lifecycle/type/note/points；Collider UUID 来源 contactIdsFromEvent 生产路径实测。
3. 原生键盘：registerNativeKeyboard 真实注册回调，Assembly 使用同一路径；正式/诊断/blur/焦点恢复 fake window 实测。
4. 回滚：本轮修改文件三方哈希与新增文件不存在证明见 evidence/closure003-stageA/rollback-round4.log。
回归 62/62、44/44、17/17、29/29、19/19；变异 8 FAIL 被抓；门禁 exit=0 stderr 空。诊断包 1176845 字节 SHA256 f134b66195e39f37780063e8c834c261b24881e1247106c73fc5545d6ba2ab05。UNVERIFIED：Creator/Bullet 原生/法线/正式产物/段B复算。

## 段A终审缺口补正（基线 72d66879）
1. 生产接触日志：onContactExit 走 processContactExit，日志类型用实际返回（EXIT/UNCERTAIN），UNCERTAIN 触发 ABORT 清理并如实记录；ENTER 同样用 formatContactEvent，无硬编码 type。
2. Collider 身份：只认 selfCollider.uuid/otherCollider.uuid，缺失标记 identity-anomaly，不用 node/name/固定串冒充；生产路径测试覆盖正常/缺失/ABORT 字段。
3. 键盘焦点：真实 registerNativeKeyboard + 生产 recoverFocus 回调实测，blur 清理、focus 恢复、旧键不复活、新键正常。
4. 回滚：全部变更路径三方哈希见 evidence/closure003-stageA/rollback-round5.log。
回归 68/44/17/29/19 全绿，变异 10 FAIL 被抓（含既有 8 项）。诊断包 1177027 字节 SHA256 75f58d75753f110ad789278e3d6a93102cfa3f887236474cb96f479195461747。UNVERIFIED：Creator/Bullet/正式产物/段B。

## 段A终审最后两项补正（基线 5a2540ba）
C 字段统一：generation/selfId/otherId/lifecycleId，ABORT 样例 runId=.. generation=.. selfId=.. otherId=.. pair=.. lifecycleId=.. type=ABORT note=.. points=..，测试断言同步，68/68。
F CURRENT-STATUS 三方哈希补齐实际 SHA256，独立目录恢复一致（rollback-round5.log、rollback-status-round6.log）。
诊断包 1177028 字节 SHA256 39d58b0c1ae556c76049386ef4c881f86c6307a09942d6331367b66f3871d857。A/B/D/E 未改动，回归全绿。

## 段A最后一项F补正（基线 72890013，回滚目标 5a2540ba）
CURRENT-STATUS 三方 SHA256 实算：current=256eb3d99c0c6d67647dceb8abb045bad7224e4746da583d0785bedd6592b120，baseline=1fb23983cd20ae660ffdb1b5b3c00f6f5f110cea0f95e0bb72918af80c4e9331，rolled=1fb23983cd20ae660ffdb1b5b3c00f6f5f110cea0f95e0bb72918af80c4e9331，rolled==baseline，独立目录 /tmp/rollback7，日志 rollback-status-round7.log。A/B/C/D/E 未改动。

## 段A F项哈希时点补正（round8）
上轮未通过原因：round7 current 哈希对应提交前文件、currentHEAD 写成基线。本轮按三提交实算：current(38473355)=dad9128745ed4d6caf87289ca623551c0feb14f18d52078019a97670eb9bb207，baseline(72890013)=256eb3d99c0c6d67647dceb8abb045bad7224e4746da583d0785bedd6592b120，rolled/target(5a2540ba)=1fb23983cd20ae660ffdb1b5b3c00f6f5f110cea0f95e0bb72918af80c4e9331。独立目录 /tmp/rollback8 恢复成功，仓库未改，日志 rollback-status-round8.log。A/B/C/D/E 未改动。
