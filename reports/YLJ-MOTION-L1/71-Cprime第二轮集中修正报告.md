# 报告71：C′第二轮集中修正（YLJ-CPRIME-REPAIR-002）

基线：报告70最终 `69c5068fbd1deb72fe7c66c67a7977cd4d6f8bdf`。架构依据：`reports/YLJ-MOTION-ARCH-REVIEW-002/01-Cprime运动架构审查报告.md` §24.3/§27.1-27.4/§28.1。Gemini带完整背景实际调用（gemini-3.8-flash未降级）：采纳plannedEndStep不可变、注销前采样、孤儿双向对账；未采纳硬崩溃/私有盐/授权令牌重放（超纯逻辑范围，封存如实标内存序列化读回）。

## 五项修正
- A 分账：`setGuard/clearGuard`不再走`registerSource/cancelSource`，Guard淡出由`ageGuards`独立推进，Guard不在`sources`中；贡献以`kind:'guard'`保留身份合成。
- B 四事件链：`replaceGuard`=新register→新clear→新fade-create→旧fade-end(superseded)，后三同coverStep，clear/fade-create声明supersedesGuardId/supersedesFadeItemId，旧end回引两eventSeq，registerStep≤coverStep且seq严格递增；validateLedger逐项核验（含唯一性、跨run/epoch、重复fade-end）。
- C 来源证据：`fadeConfigRegistry`（run隔离、version0初始）、注销前`sourceWeightSamples`、独立`fadeItems`逐项对账，expected由独立配置+采样推导；TTL注销同口径expected=0。
- D validateLedger：bundle缺任一账本即拒；配置/采样/淡出项/Guard链/孤儿/summary重算（新增8字段）全核验。
- E 封存：六项证据（log/ledgerSnapshot/parameterSnapshot/failRecord/runEpochEventRef/integrityRefs）逐项checksum、序列化独立读回；ledgerComplete=false或缺target/writer→fail-seal-incomplete；fail-sealed后仍须`authorizeNewRun`外部授权才可新run。纯逻辑内存读回不冒充文件持久化。

## 测试
原65项保留（2项断言随分账/授权语义更新并注明）+新增38项r71-*（G/S/L/F负例经真实validateLedger/封存入口）：**103/103 PASS**，原始输出`reports/YLJ-CPRIME-IMPLEMENT-001/raw/71-test-raw.txt`。回归test-l1 510/510、test-fixture 78/78、static 58/58、guard-isolation 14/14，exit均0。性能100源×1000步约313ms（Node纯逻辑，非Creator/真机）。

未完成/未验证：BEN-1~4收益待办保留；封存真实持久化/授权载体待实施设计；C′未接入夹具、未启动Creator、未实施单独E2、未正式比较，玩家可玩内容无新增。测试包17957字节SHA256 `e390b9324670c1d1ff1be69a89114641dc9584aca53c5170920a9f2be6a4241b`（本地hidden_files/cprime71-2026-12-20/，ZIP待父代理上传入仓核对后才是最终HEAD）。停等ChatGPT复审。
