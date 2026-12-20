# 报告73 C′第四轮Guard集中修正（YLJ-CPRIME-REPAIR-004）

基线HEAD `df01c210785d64b2d7af64cc7ed5f4569b6495df`（报告72最终）。只改C′独立模块、测试、报告、进度。Gemini带完整背景两次实际调用：方案挑错3.8未降级，diff复核3.8不可用降级3.6-flash并明确无逻辑漏洞支持提交。采纳：superseded实际步可早于planned（只核planned公式）、end前采样seq严格小于end seq；未采纳零淡出无终态（已有guard-terminal闭合）。

## 四项修正
1. fading覆盖：replaceGuard识别active或唯一未结束fading Guard（多fading/ item身份/run/epoch不符拒绝不静默）；fading时新register→新clear→新fade-create→旧fade-end同coverStep，旧clear/fade-create为历史真实事件，双向回引（新clear/fade-create supersedes旧/item，旧end supersededBy+两seq，旧item supersedes新/item）；setGuard遇fading拒绝须走replace，覆盖后旧不再贡献、仅一个fading。
2. 零淡出：fadeR=0或权重0（零mag Guard weight=0）expected=0不建item、不发fade-create/end，旧/新以guard-terminal闭合，clear supersedes字段保留因果；validate对expected=0出现ghost create/end/item拒绝，expected=1必须唯一item。
3. 结束步：plannedEndStep=clearStep+fadeR+1（clear50/fadeR3→54，fadeR1→clear+2）；ageGuards仅step>createStep递减，到planned才weight-zero end，结束后无贡献/采样。
4. validateLedger逐guard-fade-end核：guard/item唯一真实、run/epoch/config、physicsStep、data.endStep=actual、data.finalWeight=item.finalWeight=结束步最后采样（sampleSeq<endSeq）、fadeEndEventSeq、planned由clear步+fadeR+1独立重算、seq晚于clear/create、weight-zero须final0且actual=planned、superseded actual≤planned、终态后无采样、双向关联（既有链核验保留）。

## 测试
原65+报告71新增38+报告72新增71全保留，本轮新增33（r73-*：fading覆盖/零淡出/公式54/fadeR1/结束字段14类篡改等），合计207/207 PASS。回归test-l1 510/510、test-fixture 78/78、static-check 58/58、test-guard-isolation 14/14 exit均0。原始输出`reports/YLJ-CPRIME-IMPLEMENT-001/raw/73-test-raw.txt`，Diff`raw/73-diff.txt`。性能perf 100src x1000step ms=221（Node v24.22.1纯逻辑，不外推Creator/真机）。封存恒incomplete、采样严格早于注销、94映射未改。

## 声明
只改C′独立模块及测试/报告/进度；原65+38+71保留；新增33全过；四回归全过；fading覆盖/零淡出/公式/字段核验全过；真实持久化仍未验证；未接入夹具、未改A/B、未改正式工程、未启动Creator/微信、未实施C′单独E2、未正式比较、未宣称胜过B。停等ChatGPT复审，复审后申请C′单独E2授权。玩家可玩内容无新增。
