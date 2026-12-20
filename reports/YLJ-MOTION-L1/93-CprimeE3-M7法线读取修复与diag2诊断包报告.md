# 报告93 C′ E3 M7法线读取修复与diag2诊断包

- 日期：2026-12-20
- 基线：报告92最终 HEAD `d0929d082713d660b02053667314195ce903d90a`
- 任务：YLJ-CPRIME-E3-FIX-006
- 性质：隔离夹具定点修复+E2+diag2单轮诊断包制作；停等ChatGPT复审后用户亲测B r1一次（不计有效）；正式6轮未授权
- 有效仍114/120，M10未闭合；不宣称C′胜B/E3通过；玩家可玩内容无新增

## 根因（真实API证据）

本地无Creator安装目录（Linux无官方编辑器），改查官方 cocos/cocos-engine v3.8.6 分支源码（GitHub连接器get_file_contents，blob SHA记录）：

- `cocos/physics/framework/physics-interface.ts`（blob `452ee6e63d0b05f8723cbdebf7d55cfde4864111`）：`ICollisionEvent{type,selfCollider,otherCollider,contacts:IContactEquation[],impl}`；`IContactEquation{impl,isBodyA,getLocal/WorldPointOnA/B(out),getLocal/WorldNormalOnA/B(out)}`。**contact对象没有`.normal`/`.worldPoint`属性**——报告92旧读法`e?.contacts?.[0]?.normal`必然null，根因确认。
- `cocos/physics/bullet/bullet-contact-data.ts`（blob `a8ed8db8c5a371ebb7609c31aef6be7aae74f230`）：`isBodyA = selfCollider.shape.sharedBody.body === bt.PersistentManifold_getBody0(event.impl)`；`getWorldNormalOnB(out)=bt.ManifoldPoint_get_m_normalWorldOnB(impl)`；`getWorldNormalOnA(out)=同值，!isBodyA时Vec3.negate`。

方向约定：self=FixtureChar、other=Platform时取`getWorldNormalOnA`为平台->角色方向（站平台顶面期望y>0）。不盲目取反：diag2同时记录rawNormalOnA/rawNormalOnB/isBodyA/contactsLen/normalReason/point及一次性CONTACT-STRUCT-DIAG（事件键名、contacts长度、contact键名与原型方法、self/other身份），若y符号与期望相反，保留日志停止、不得改数据凑过。

## 修复（仅隔离夹具，算法/参数/判据零改）

- `PlatformGate.ts`新增纯逻辑`extractContactNormal(event,selfName,otherName)`：身份不符/无contacts/空数组/无读取方法/法线非有限或零向量一律normal=null不注入；多contact取首个可读有限法线并记contactsLen（同事件contacts属同一碰撞对，不借其他对法线）。
- `CPrimeE3Main.ts`改用提取函数；CONTACT-EVENT加raw双法线/isBodyA/原因；首次接触打CONTACT-STRUCT-DIAG一次；自动下载改`E3-m7-diag2.txt`；E3-BEGIN baseline/fix更新；队列仍只M7-platform B r1 360步，D/F禁用，G单次锁。
- 未改MotionB/MotionCPrime/Burst/Brace/Guard/Recover、报告79参数、normal.y>0判据、validPlatform判据、正式工程。Diff见`93-修复Diff.txt`（150行）。

## E2

- `raw/report93-e2/`：test93.mjs、stdout、stderr、environment。Node v24.22.1，`node e2-93/test93.mjs` PASS 14/14 exit0，覆盖任务九例（正常读/无contacts/空/无读取能力/无效值/零向量/方向身份/非Platform/注入/解除清零）+静态断言（旧.normal已除、diag2、队列B r1）。
- 回归：test90用例以新类型剥离重跑15/15 exit0（旧test90.mjs剥离不认新接口会SyntaxError，属测试脚手架问题非业务回归，已如实记录）。
- E2只证明读取逻辑与异常处理，不证明Creator运行时法线方向/承载。

## diag2包

- `yang-liao-ge-jiang-CPRIME-E3-TEST-PACK.zip` 141230字节，SHA256 `a7b13124ac82c629f8932385ebef3465ad1ae12df67a9a61bdea6d6ad5ccf233`，65条目顶层YLJ-CPRIME-E3，包内已核diag2/extractContactNormal，指南已更新diag2文件名。
- 亲测：停旧预览→新文件夹解压→Creator 3.8.6打开MotionFixture编辑器预览→STANDBY只按一次G→等E3-DONE→回传自动下载E3-m7-diag2.txt（RUN-END应1）。
- ZIP段待父代理浏览器上传覆盖`reports/yang-liao-ge-jiang-CPRIME-E3-TEST-PACK.zip`并取回核对后才是最终HEAD，不要提前转交审查。

## Gemini参谋

带完整背景实际调用：auto链3.8不可用、下一模型连接中断（RemoteDisconnected），改钉gemini-3.5-flash-lite成功。采纳：方向约定风险须以raw双法线+isBodyA实证、多contact取舍须明示。未采纳：其称getWorldNormalOnA必为角色->平台（与bullet-contact-data.ts实现推导不符，以diag2实测y符号裁决，不预先取反）；纯逻辑耦合担忧不成立（提取函数只调接口方法，E2以替身覆盖）。

## 未验证

Creator运行时法线实际值与方向、supportedReal注入、持续随行、validPlatform、真实持久化独立读回均UNVERIFIED，待diag2亲测+复审。单轮全过也只能申请正式6轮。
