# Q12源码可行性核查（只读，基于实际源码）
## A2
core.ts:52 spendFull(qi<100 return false;否则清零true)；core.ts:78 Sheep.burst(spendFull→vel=dir*16→burstUntil=now+600)；InputController.burst:356；Sandbox.onUp以burstUntil变化触发tryTopHit(true)，B模式onDown pressBurstButton后tryTopHit(true)；tryTopHit:229 burst分支gain=0不调topContact，位移4。
结论：Node可真实执行burst+tryTopHit，但手动拼接绕过onUp检测，完整输入链有条件可实施/需Creator验证，不得冒充完整链。
## C1
contactTop:152与clearSeparatedContacts接触公式|dx|<hx+0.75；clearSeparated不touching调topContact(name,false)→ContactSettler.trySettle:168删active；羊位置collideStep按vel积分。箱x=1.2 hx=0.6界1.35，羊真实移出释放、移入普通顶+8、targetGain crate=1。有条件可实施。
## 十项注入定位
Sandbox235 burst分支、Qi.topHit:45、trySettle:168、import路径、cc stub、transform、assert清单、预期值，逐项预期非零退出、恢复复测。
## 反向五推翻点
onUp绕过、Date.now时序、cc掩盖node.active、只断言qi漏副作用、导入错文件；逐项排除法：经onUp入口/注入时钟/观测active/多副作用断言/导入路径SHA打印。
## 边界
Node隔离≠Creator≠微信≠真机，分别验收。

## 三项补充
C1数值：正式crate sx=1.4→hx=0.7(Sandbox:87,100)，夹具hx=0.6仅测试构造不同。contactTop/clear界hx+0.75=1.45，collideStep界hx+0.7=1.4且位置修正推到界外。羊在箱左侧接触后向左真实移动（vel积分）离开1.45，clear释放active；再向右移入1.45内普通顶+8。碰撞修正只推到1.4不阻挡离开方向。
A2分层：Node真实执行Sheep/Qi/InputController/Sandbox.tryTopHit；Creator依赖onUp/onDown触摸入口、view尺寸、Node组件。顺序onUp→ctrl.up→burstUntil变化→tryTopHit(true)；手动拼接不冒充。
十项注入逐项：1 Sandbox235改调topContact断言qi=0失败；2 Qi.topHit加8断言targetGain空失败；3 topHit改0断言qi=8失败；4 trySettle删active检查断言不重复失败；5 clear不释放断言重结算失败；6 import路径断言SHA失败；7 cc stub删导出加载失败；8 transform改tryTopHit函数SHA比对失败；9 删assert计数清单失败；10 改预期值与基准预期表比对失败。每项恢复原文件后正常复测exit0。

## C1数值证明（正式hx=0.7箱x=5）
初始羊x=3.6 dx=-1.4 touching=true(|dx|<1.45) settler={crate} qi=8 targetGain crate=1。vel=-6 dt=0.05 collideStep积分一步x=3.3 dx=-1.7 px=1.4-1.7<0无碰撞修正，touching=false；clearSeparatedContacts调topContact(crate,false)→active={}。向右vel=6积分回x=3.6 dx=-1.4 touching=true，普通顶trySettle成功qi+7.5(递减) targetGain crate=2。真实移动越界成立。
## 十项注入具体化
每项注入隔离副本对应行、独立assert编号、预期失败信息含用例号归因、恢复原文件SHA校验后复测exit0。预期表基准哈希固定于报告，同步改表哈希不符即失败；导入以实际import路径+文件SHA打印判定非存在性。
