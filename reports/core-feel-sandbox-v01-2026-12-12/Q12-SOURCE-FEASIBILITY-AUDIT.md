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
