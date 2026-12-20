# 报告74 C′第五轮Guard淡出权重修正（YLJ-CPRIME-REPAIR-005）

基线HEAD `1dcd2ace5f9bfc95f09e13e8853aa86fccd3b087`（报告73最终）。只改C′独立模块、测试、报告、进度。Gemini带完整背景实际调用，3.8/3.6不可用降级3.5-flash。采纳：plannedEndStep/fadeR在clear时快照冻结、superseded截断不按原planned推演、浮点容差1e-12；其余风险（54步采样口径）按架构§27.2/案例U：54步采样0并同歩结束移出。

## 修正
1. ageGuards不再用`fadeLeft/cfg.fadeSteps`。权威fadeR由淡出项绑定（plannedEndStep=clearStep+fadeR+1），权重=`weightBeforeClear*(plannedEndStep-step)/(fadeR+1)`。clear50/fadeR3：51=0.75、52=0.5、53=0.25、54=0同歩guard-fade-end+terminal；fadeR1：clear10、11=0.5、12=0。全局cfg.fadeSteps/登记簿中途变化不影响已绑定旧Guard。
2. validateLedger独立重算整条曲线：clear事件fadeR/fadeConfigVersion与fadeConfigRegistry[runId]按clearStep查询一致、planned公式、weightBeforeClear/fadeStartWeight一致；每步fade/contribution采样（clear后至planned）须等于重算值、planned前>0；fade采样步自create+1连续无跳步/重复，weight-zero须覆盖到planned，superseded不得有actualEnd后fade采样。篡改planned+actual同移、提前零、曲线错、配置错均拒绝。

## 测试
原207全保留，本轮新增18（r74-*：曲线51-54、fadeR1、绑定配置、12类篡改负例经validateLedger），合计225/225 PASS。回归test-l1 510/510、test-fixture 78/78、static-check 58/58、test-guard-isolation 14/14 exit均0。原始输出`reports/YLJ-CPRIME-IMPLEMENT-001/raw/74-test-raw.txt`，Diff`raw/74-diff.txt`。性能perf 100src x1000step ms=164（Node v24.22.1纯逻辑，不外推Creator/真机）。测试包待入仓核对（父代理浏览器上传后更新最终HEAD）。

## 声明
只修复Guard淡出权重曲线及必要测试；原有规则/测试未删除降级；未改A/B、夹具、正式工程、冻结架构；未启动Creator/微信；未实施C′单独E2；未正式比较；未宣称胜过B；真实持久化仍未验证。停等ChatGPT复审。玩家可玩内容无新增。
