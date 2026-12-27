# CLOSURE-003 段B Creator 实测判定报告（2026-12-27）

基线：段A终审通过 HEAD `9bb645446d2d9b2b1688594cfcc5bd062817420f`，状态同步 HEAD `f1aaf785`。
范围：仅 V14 隔离副本 `reports/FORMAL-INTEGRATION-V14-001/project/`。正式工程未改未合并，`topHit:null` 关闭，OPEN-14 未启用，检查点快照字段仍 OPEN。执行者不自宣通过，最终判定归 ChatGPT 独立复审与用户。

## 结论（执行者自评，待复审）

段B Creator 3.8.6 编辑器预览核心链成立：BulletWorld、六 Clip 核验后 READY、落地支撑判定、跳跃/落地、鼠标犟住长按、键盘方向+鼠标犟住混合通道松犟住续走、切窗口安全停止不续接旧输入、机器人 7/7。微信 E4、真机、正式构建产物剥离、玩家手感仍 UNVERIFIED。

## 实测轮次与原始日志（evidence/closure003-stageB/）

| 轮次 | 包 | 日志 | 结果 |
|---|---|---|---|
| v2 | 262416 字节 | creator-v2-fail.log 515 行 | FAIL：落地法线符号随 isBodyA 翻转未归一（15 次判定仅 2 次 support=true，空格 40 次仅 4 跳）；鼠标犟住 300ms 后 blur 安全停止；机器人假成功（无冲量仍 done）；走路播 idle |
| v4 | 265891 字节 SHA256 `4bec0c6a…fc7d2` | creator-v4.log 877 行 | 进步但 FAIL：落地 37 真、空格 33/33、鼠标犟住长按 1.5–2.9s 成立；跳跃瞬间支撑集合残留致假落地可二段跳（冲量间隔 284–389ms 实锤 5 次）；机器人 jump-land 假 PASS 后 burst airborne FAIL（5 PASS 1 FAIL）；焦点回归合成 KEYUP 清方向，混合通道松犟住不续走 |
| v5 | 266375 字节 SHA256 `ede7cd836079316ba06b9ecd7d7b0a3fa7c2e545cd2b045840dd960bd649c3c9`，入仓 `closure003-stageB-v5.zip` | creator-v5.log 1067 行 | 核心成立，见下逐项 |

v3 为中间修复版（265758 字节），未单独亲测即被 Gemini 复审后 v4 取代；v4 修复含 Gemini 复审采纳项（safeStop 显式清 tracker、visibilitychange 立即安全停止），未采纳项及理由已向用户汇报（CameraRig/velBefore 包内已修、Stay 抖动论证不成立）。

## v5 逐项证据（creator-v5.log，runId D1-20261227024241）

- ENV：engineVersion=3.8.6、physicsWorld=BulletWorld、fixedTimeStep=0.0166667；BASE-CONFIG topHit:null、qiInitial=30、burstCost=60；CLIPS verified=6 后 READY。
- 落地：LAND-JUDGE support=true 34 次；support=false 9 次均为 rising（上升中）或 no-foot-support（墙面）正确拒绝。
- 跳跃：28 次 jump 冲量，无间隔 <900ms，二段跳消除；墙面接触不判支撑。
- 混合通道：键盘 D + 鼠标 BRACE 松开后三次 LATCH {x:1,y:0} + sprint，合成 KEYUP 被 KEYUP-SYNTHETIC-IGNORED 正确忽略（全程 9 次），真松开清理。
- 切窗口：hide 立即 SAFE-STOP，恢复 oldInputResumed=false，不续接旧输入；blur 守卫过期安全停止。
- 机器人：ROBOT-RESULT pass=7 fail=0 ok=true；jump-land airSeen=true、rise=2.06；brace-move dist=0.81；burst 诊断 qi 100→40（正式 qiInitial=30 未动，手动爆发 insufficient-qi 拒绝为预期）。
- 接触账：ENTER 43 / EXIT 42 / ABORT 3（reset/hide/blur），迟到 EXIT 标记保留。
- 掉落恢复：FALL-RECOVER y=-5.04、vel=(0,-10.69,0) 真值、回 safePoint、qi 保留。
- 全程无 warn/error。

## v5 第二轮与时好时坏根因（creator-v5-round2.log 1759 行，含第二轮 runId D1-20261227025113）

用户亲测反馈混合通道时好时坏，日志实锤事件顺序竞态：t=47923ms 顺序为 INPUT brace end → KEYUP code=65 → BLUR cancelled → LATCH null，合成 KEYUP 先于焦点事件到达，v5 的焦点锚点未生效；t=51818ms 顺序为 BLUR cancelled → KEYUP-SYNTHETIC-IGNORED → LATCH {-1,0}，成立。修复 v6（266460 字节，SHA256 `550280afb357bfc71a567aade595690e166c9636dc979f1248a5f1c6cc8a00a4`，入仓 closure003-stageB-v6.zip）：适配器新增 onBraceEnd 锚点，方向 KEYUP 在 brace 触点结束 150ms 内同样按合成事件忽略，真松开清理、5s 过期兜底不变。E2 v3 测试增至 39/39。v6 待用户亲测复核混合通道多次重复，E3 结论以 v6 日志为准，v5 日志保留为竞态证据。

## v6 亲测与方向键粘连（creator-v6.log 572 行）

混合通道 11 次 LATCH 全部成立、合成 KEYUP 忽略 11 次，竞态修复成立。用户确认新 bug：A 键 t=112563ms 按下、鼠标点 JUMP 致窗口失焦、失焦期间松开 A 的 KEYUP 永不到达，羊持续往西走出边缘 x=-12.19 掉落恢复（t=94797ms 同类一次）。修复 v7（266759 字节，SHA256 `18fdb92f01c699a177da10784d611ca5c30af3dcdc7f1331fd361694332f7988`，入仓 closure003-stageB-v7.zip）：失焦时记录按住的方向键，焦点回归时若期间无 brace 触点结束，该键标记 suspect，1.5s 内无新鲜按下即过期释放（KEY-SUSPECT-EXPIRED）；brace 混合通道路径豁免，不破坏松犟住续走。E2 v3 测试 40/40。v7 亲测日志 creator-v7.log 1728 行（runId D1-20261227030312）：KEY-SUSPECT 8 次、过期释放 7 次，方向键粘连修复成立；混合通道 LATCH 续走 4 次未受误伤；跳跃 69 次无二段跳；落地 83 真/25 假（上升/墙面正确拒绝）；无 FAIL，结尾 IPC lost 为编辑器关机噪音。

## 本轮代码变更（相对段A终审版）

- LandingJudge：isBodyA 法线归一；ProductionAssembly：supportContacts 支撑集合 + Stay 复判 + update 对账（支撑丢失进 air 防空中跳）、跳跃清支撑 + 落地复判 300ms 守卫、BlurGuard（按住等待、松开起算宽限、15s 上限）、visibilitychange 立即安全停止、合成 KEYUP 忽略 + 5s 过期、机器人断言（airSeen+rise+逐项 PASS/FAIL 汇总）、pickAnim 走路 sprint、CameraRig 去 CCBoolean、hardReset 真速度日志。
- KeyboardGate：BlurGuard；RobotCheck 新模块；ProductionInputAdapter：失败 begin 解绑防 unbound。
- ActionManager/BulletPhysicsPort：段B适配（速度真值读回等），未改冻结规则，未开 topHit。

## E2 与门禁（evidence/closure003-stageB/*.log）

animation-clip-gate 29/29、closure003-repro-red fail=0、closure003-stageA 69/69、closure003-v3 38/38、config-isolation 19/19、formal-v11 44/44、reset-entry 17/17，全部 exit=0；机器门禁 gate-check exit=0。变异：落地符号翻转致 v3 测试 8 FAIL exit=1，恢复全绿。

## 检察官十条自查

1. 逐文件逐行（含适配器内部）：已查 ProductionAssembly/Adapter/KeyboardGate/LandingJudge/RobotCheck；适配器失败 begin 解绑为本轮自查补项。
2. 证据来源：落地/跳跃/混合通道结论均出自用户 Creator 原始日志，非 Node 坐标冒充 Bullet。
3. 失败分支后续执行：爆发拒绝无副作用（qi 不变、pendingPreserved）；机器人失败即中止并汇总 FAIL。
4. 失败不被成功覆盖：ROBOT-RESULT 独立汇总；v2/v4 失败日志原样归档未删改。
5. 失败向上传播：hide/blur 进 safeStop，READY 关闭，旧输入不续接。
6. 异常不二次抛错：未读不可信异常 message。
7. 测试替身层级：E2 替身只证逻辑，E3 结论只认 Creator 日志，不跨级。
8. 参数裁决依据：qiInitial=30/burstCost=60 为 OPEN-14 裁决值；机器人诊断补气 100 仅测试层；BlurGuard 300ms/15s、合成 KEYUP 150ms/5s 为预览适配参数，已标注非玩法参数。
9. 状态生命周期：supportContacts 设置/清除路径（ENTER/Stay 加、EXIT 删、跳跃/安全停止/重置清）；syntheticKeys 忽略/真松开清/过期清。
10. 测试不冒充组装：机器人走内部指令通道，已明示不证明触控按钮手感；按钮路径由用户亲测日志证明。

## 残余 UNVERIFIED / 待裁决

- 微信开发者工具与真机 E4 未测；正式构建产物诊断剥离未验；玩家手感 E5 以用户亲测判断为准，未作好玩宣称。
- 点空白处 no-control 日志噪音（不影响操作）；掉落恢复阈值 y=-5 偏深，正式关卡口径待设计裁决，未擅自改。
- 手动爆发成功路径在 qi=30 配置下不可达（topHit 关闭无攒气来源），仅机器人诊断验扣气链。
- Stay 事件样本质量、BlurGuard 真 alt-tab 时序以 v5 日志为限，超出部分未证。
