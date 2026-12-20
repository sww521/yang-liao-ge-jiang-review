# 报告70：C′独立模块集中修正（YLJ-CPRIME-REPAIR-001）

基线：报告69最终 HEAD `73248c68116fb9d4941d9b5321b452b9e4759c88`。只改隔离模块
`reports/YLJ-CPRIME-IMPLEMENT-001/src/MotionCPrime.ts` 与其测试，未接入夹具、未改 A/B、
未启动 Creator、未改冻结值。Gemini 带完整背景实际调用（gemini-3.8-flash 未降级）：
采纳幽灵 supersededBy、逐源未闭合、跨 epoch、summary 差1全拒、不完整封存禁覆盖等负例；
未采纳其「校验抛异常」形式（保持 reasons 返回口径，与既有 Judge 一致）。

## 五类修正
- A Guard 独立账本：`GuardRecord`（guardId/runId/configVersion/epochId/create/start/end/
  direction/strength/state/supersededBy/cancelReason/fadeStart/fadeEnd/weight/terminalReason）
  + 独立 `guardEvents`（register/activate/sample/clear/fade-create/fade-end/supersede/terminal，
  各带 eventSeq/runId/configVersion/epochId/physicsStep）；`replaceGuard` 真实替换双向关联。
  普通 SourceRecord 的 cancelled 不再代替 Guard 闭合。
- B 来源逐源账本：`sourceEvents`（register/activate/contribution/refresh/replace/cancel/
  fade-create/fade-sample/fade-end/terminal）；`refreshSource` 新增；零权重、TTL 过期、
  淡出完成、替换均落事件+终态。逐 sourceId 核 register/terminal 各恰1、fade 配对、
  终态后无贡献。
- C validateLedger 严格化：删除 `contributions ?? []`（缺失/null/非数组拒绝）；
  强制 `complete===true`；条目/来源/贡献/事件 runId/configVersion/epochId 逐项核验；
  贡献 sourceId 必须存在且身份一致、不得重复；supersededBy 须有真实 replace/supersede
  事件且指向存在；事件 eventSeq 连续；summary 由原始记录重算 11 字段逐字段核对，
  缺字段/类型错/差1全拒；无事件包（bundle 缺失）判不完整。
- D 失败封存状态机：`sealState` running→fail-pending-seal→fail-sealed/fail-seal-incomplete；
  证据快照深拷贝（runId/configVersion/physicsStep/intent/target/output/writerId/sources/
  guards/ledgerComplete/lastEventSeq/failReason）；字段缺失或身份错→incomplete；
  `canStartNewRun()` 在 incomplete/pending 时为 false；已封存不被新证据覆盖。
  旧 `sealed` 布尔保留兼容原41项。
- E 测试：原41项保留（账本调用适配事件包），新增24项 r70-* 正负例经真实
  validateLedger/模块入口，总计 **65/65 PASS**，原始输出 `raw/70-test-raw.txt`。

## 回归与性能
test-l1 510/510、test-fixture 78/78、static 58/58、guard-isolation 14/14（exit 均0）；
性能冒烟 100源×1000步约142ms（Node 纯逻辑，非 Creator/Bullet/真机性能）。

## 边界
未验证：Bullet 物理、C′单独E2、Creator E3、BEN-1~4 收益待办仍保留。
本次只完成C′独立模块集中修正，未接入夹具、未启动Creator、未进行正式比较，
现停工等待ChatGPT复审。玩家可玩内容无新增。
