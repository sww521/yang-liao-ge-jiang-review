# 报告75 C′第六轮Guard淡出中途覆盖采样修正（YLJ-CPRIME-REPAIR-006）

基线HEAD `64fd0ec24f9094bfbe0937daa50db2ba36038695`（报告74最终，API核对一致）。只改C′独立模块、测试、报告、进度。Gemini带完整背景实际调用，gemini-3.8-flash未降级。采纳：逾期（step>planned）/逆序（step<clear）覆盖拒绝、fade-end采样恰一条且序号有序、actualEndStep与结束事件步绑定；未采纳：同一步fade+fade-end积分双计（账本无积分，contribution采样已整曲线核验）。

## 修正
1. `replaceGuard()`终止权重按覆盖步重算：`fadeR=plannedEndStep-createStep-1`（淡出项绑定权威量），`oldWeight=step>=planned?0:weightBeforeClear*(plannedEndStep-step)/(fadeR+1)`，不再读上一步缓存`old.weight`、不用全局`cfg.fadeSteps`。clear50/fadeR3、51采样0.75、52覆盖终止采样/fade-end事件/finalWeight均为0.5（修正前为0.75）。active旧Guard同式给出weightBeforeClear，行为不变。覆盖步<clearStep或>plannedEndStep拒绝（`fading-guard-cover-step-invalid`），不伪造终止。
2. `validateLedger()`把`fade-end`终止采样纳入独立重算：superseded恰一条、physicsStep=actualEndStep、权重=覆盖步曲线重算值（容差1e-12）、runId/configVersion/epochId一致、eventSeq早于guard-fade-end且有对应guard-weight-sample事件；weight-zero不得有fade-end采样；`finalWeight`须等于重算值（采样/事件/finalWeight三字段同篡改亦拒绝）。另加Guard终态后贡献拒绝（entry physicsStep>guard endStep）。
3. 同一步重合：52步先step()产生fade采样0.5、再replaceGuard(52)产生fade-end采样0.5，fade-end唯一、序号在后，账本有效。

## 测试
原225全保留，本轮新增29（r75-*：覆盖52终止0.5/一致性/无后续贡献、同步重合、绑定配置、覆盖于planned步、逾期/逆序拒绝、fadeR1覆盖11、14类篡改负例经validateLedger），合计254/254 PASS。回归test-l1 510/510、test-fixture 78/78、static-check 58/58、test-guard-isolation 14/14 exit均0。原始输出`reports/YLJ-CPRIME-IMPLEMENT-001/raw/75-test-raw.txt`，Diff`raw/75-diff.txt`。性能perf 100src x1000step ms=164（Node v24.22.1纯逻辑，不外推Creator/真机）。测试包待入仓核对（父代理浏览器上传后更新最终HEAD）。

## 声明
只修复淡出中途覆盖终止采样及必要校验/测试；报告74自然曲线、planned公式、零淡出、替换关联、采样早于注销、封存恒incomplete、94映射未改；未改A/B、夹具、正式工程、冻结架构；未启动Creator/微信；未实施C′单独E2；未正式比较；未宣称胜过B；真实持久化仍未验证。停等ChatGPT复审裁决C′单独E2准入。玩家可玩内容无新增。
