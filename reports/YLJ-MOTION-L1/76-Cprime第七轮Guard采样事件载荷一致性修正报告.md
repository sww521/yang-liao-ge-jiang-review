# 报告76 C′第七轮Guard采样事件载荷一致性修正（YLJ-CPRIME-REPAIR-007）

基线HEAD `a2da4da425df21df8d251b3bcdb60f622067c854`（报告75最终）。只改C′独立模块、测试、报告、进度。Gemini带完整背景实际调用，gemini-3.8-flash未降级。采纳：contribution事件`data.vec`与账本贡献向量核验、weight容差1e-12；序号单调连续已有checkStream覆盖、contribution预占seq与emit顺序已核无碰撞，未采纳为新增改动。

## 修正
`validateLedger()`新增Guard采样记录↔事件载荷双向唯一对应核验：每条`guardWeightSamples`按`eventSeq`找唯一事件——`contribution`采样对应`guard-sample`事件（data{weight,vec}，sampleReason由type隐含），其余（activate/before-clear/fade/fade-end）对应`guard-weight-sample`事件（data{weight,sampleReason}）；逐项核kind/guardId/runId/configVersion/epochId/physicsStep/data.weight（容差1e-12）/data.sampleReason，contribution另核data.vec与该步账本贡献向量一致。反向每个采样类事件须恰一条采样对应。只篡改事件载荷、删/复制事件、身份/step/seq错配均拒绝；报告75曲线独立重算保留，采样与事件双篡改等值但权重错仍被曲线核验拒绝。

## 测试
原254全保留，本轮新增18（r76-*：基线有效、fade-end/fade/contribution事件weight与reason单独篡改、vec篡改、删/复制事件、guardId/runId/configVersion/epochId/physicsStep/eventSeq篡改、双篡改等值错误、kind篡改、孤儿采样事件，均经validateLedger拒绝），合计272/272 PASS。回归test-l1 510/510、test-fixture 78/78、static-check 58/58、test-guard-isolation 14/14 exit均0。原始输出`reports/YLJ-CPRIME-IMPLEMENT-001/raw/76-test-raw.txt`，Diff`raw/76-diff.txt`。性能perf 100src x1000step ms=199（Node v24.22.1纯逻辑，不外推Creator/真机）。测试包待入仓核对（父代理浏览器上传后更新最终HEAD）。

## 声明
只修复Guard采样事件载荷一致性及必要校验/测试；报告74/75曲线、覆盖权重、planned公式、零淡出、替换关联、采样早于注销、封存恒incomplete、94映射未改；未改A/B、夹具、正式工程、冻结架构；未启动Creator/微信；未实施C′单独E2；未正式比较；未宣称胜过B；真实持久化仍未验证。停等ChatGPT复审裁决C′单独E2准入。玩家可玩内容无新增。
