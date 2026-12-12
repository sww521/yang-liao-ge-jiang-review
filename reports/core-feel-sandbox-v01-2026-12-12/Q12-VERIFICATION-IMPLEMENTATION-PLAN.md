# Q12独立验证实施方案（待授权，未实施）
C1：正式箱x=5 hx=0.7界1.45/1.4。真实普通顶建立active/qi8/targetGain1→collideStep积分移出→clearSeparatedContacts释放→移入再顶qi15.5 targetGain2，逐步assert坐标/距离/active/qi。
A2：Sandbox.onUp入口（伪造EventTouch最小替身）→ctrl.up→Sheep.burst→spendFull→burstUntil变化→tryTopHit(true)，assert qi0/位移4/无收益；Creator专属触摸/view列待验证。
十项注入逐项表：注入点/断言/预期失败归因/恢复SHA/复测，独立运行非零退出，基准SHA固定防同步篡改。
隔离路径q12-callchain-evidence/，业务源码零修改。风险Node≠Creator。顺序方案审→授权→实施→注入→复现。
状态：方案已提交，等待独立复审和实施授权。

## 可执行设计补充
对象关系：Sandbox.ctrl=InputController，ctrl.sheep=Sheep，sheep.qi=Qi，ctrl.settler=ContactSettler；正式箱Sandbox:100 crate x=5 sx1.4 hx0.7。
C1逐步：tryTopHit(false)建qi8/active/targetGain1→collideStep(vel=-6,dt=0.05) x3.6→3.3越1.45→clearSeparatedContacts释放→collideStep回3.6→tryTopHit(false) qi15.5 targetGain2；持续接触再顶qi不变。每步assert字段预期值。
A2：onUp读event.getID()，替身仅提供getID/getUILocation（源码实际调用），真实对象Sandbox/ctrl/sheep；onUp→ctrl.up→burst→spendFull→burstUntil变化→tryTopHit(true)逐节点assert。Creator专属真实触摸/view列待验证。
十项FI表：FI01 Sandbox235改调topContact assert qi0；FI02 Qi.topHit assert targetGain空；FI03 topHit改0 assert qi8；FI04 trySettle删active检查持续两顶assert不重复；FI05 clear不释放assert重结算；FI06 import路径+SHA assert；FI07 cc stub删导出加载失败归因；FI08 tryTopHit函数SHA assert；FI09 assert计数清单；FI10 独立基准文件SHA固定防同步改。每项恢复SHA校验复测exit0。
隔离：q12-callchain-evidence/白名单，业务源码运行前后SHA比对，注入仅隔离副本，恢复不一致停报。
验收分层Node/Creator/微信/真机分别报告。

## 可执行设计修正（源码核查）
tryTopHit为private(Sandbox:229)，直接调用不是合法普通入口；合法入口onUp:217-222 lastTop变化后tryTopHit(false)，lastTop由Sheep.top(core:72,650ms冷却)更新。C1设计修正为经onUp/ctrl.up触发，禁止直调冒充。
EventTouch依赖：onUp仅event.getID()(219)；onDown/onMove另用getUILocation。替身只供getID，业务对象全真实。
基准SHA Sandbox 257ee920ae45cd95f33ff465353d00a5713ed5d0677256bfd041522e10298aa5 core 5d6836a3c0daca8542155f8cdeaf44a496abe52b03aa45e07e643c9691cbfd0e。
FI逐项注入位置/断言/归因/恢复同前表细化，基准文件SHA固定。反例：直调private、替身绕过手势判定、冷却未过lastTop不变，检测法入口调用计数与lastTop前后断言。

## 诚实修正：Node可验边界
onUp/tryTopHit均private，Node直调任一都绕过Creator输入注册。Node真实可验层=InputController.down/move/up手势判定(core:230-310)：单手小位移快速up→gesture top→sheep.top；拉距>pullMax260且qi满→armed→up时burst。Sandbox层tryTopHit触发靠onUp比较lastTop/burstUntil变化，Node只能以同等比较逻辑观测，不得冒充Creator触摸链；该层列Creator待验证。
解决方案：测试分两层报告，Node层断言手势→burst/top→qi/vel/burstUntil，Sandbox撞箱收益以tryTopHit分支断言并明确标注非完整输入链。

## 设计修订（废止旧表述）
废止：tryTopHit(false)作Node合法入口的一切旧表述。Node可验：InputController手势、Sheep.top/burst、qi/vel/burstUntil/lastTop。Node不可冒充：Sandbox触摸分发、私有tryTopHit、Creator输入。Creator待验：真实触摸、收益结算、爆发撞箱、位移、释放再结算。lastTop变化≠收益结算，结算在onUp后续tryTopHit。
C1拆分：Node验ContactSettler.trySettle/topContact公共方法层（持续不重复、false释放、再true结算递减）与collideStep移动；Sandbox层完整链Creator待验。不直调private、不改Map/Set。
FI逐项：01 Sandbox:235 burst?0改burst?topContact assert qi0失败归因A2；02 Qi.topHit:45 gain+8 assert targetGain空；03 topHit改0 assert qi8；04 trySettle:168删active.has检查持续两顶assert qi不变；05 clearSeparated删topContact(false) assert重结算；06 import改原始路径 assert加载SHA=隔离副本SHA；07 cc stub删Component导出 assert加载错误含Component；08 tryTopHit改位移 assert函数SHA；09 删assert assert计数=清单；10 改预期 assert基准文件SHA固定。每项恢复隔离副本原文件、SHA校验、复测exit0，失败信息含FI编号归因。
隔离目录q12-callchain-evidence/白名单测试文件，禁改Sandbox/core/场景，基准SHA存integrity json，运行前后sha256sum比对，不一致停报。
未验证：Creator触摸链、微信、真机。
