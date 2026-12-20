# 报告87 C′ E3 rb.isSleeping API修复（停等用户亲测6轮）

基线报告86最终 HEAD `b82ec4f695887856a283d3a98fabcb4835f1d745`。用户亲测6轮包报红：RUN-BEGIN（M7-platform B r1）后控制台1148条 `[PreviewInEditor] rb.isSleeping is not a function`，队列卡死，该批作废不计轮次。只修隔离E3夹具日志读取，不改 MotionCPrime/B 算法、报告79预登记参数、测试矩阵（仍只跑M7-platform B/C′各3共6轮）、A/B/B1/B2a/L1Core/正式工程；原114有效轮保留；不宣称C′胜B、M10通过或E3整体通过。玩家可玩内容无新增。

## 根因

报告86新增STEP字段写法 `(rb as any).isSleeping?.() ?? null`。Cocos Creator 3.8.6 RigidBody 的 `isSleeping` 是布尔属性不是函数；可选链 `?.()` 只对 null/undefined 短路，对布尔值调用抛 TypeError。抛错发生在STEP记录构造期，step不递增，每帧重复抛错（1148条）。同包旧 FixtureMain 用 `typeof === 'function'` 守卫未报红，反证此因。属记录器缺陷，与物理/承载/算法无关；报告86承载修复本身尚未得到实测验证（UNVERIFIED，不因本修复宣称成立）。

Gemini带完整背景实际调用（3.8-flash不可用降级3.6-flash）：确认根因；要求按函数>布尔属性>isAwake取反优先级真实读取、不得只记null掩盖睡眠证据；同类 `?.()` 一并硬化；同意只重打包6轮。采纳全部。其称 getGroup/getMask 为属性一说与RUN-BEGIN已成功打印 physConfig 的事实不完全吻合（若为数值必先抛错），记为未证实，但仍按 typeof 守卫硬化，无副作用。

## 修复Diff（仅 CPrimeE3Main.ts + 指南）

- 新增 `sleepingOf(rb)`：typeof函数→调用、布尔属性→直读、isAwake函数/布尔→取反、皆无→null，try/catch兜底；STEP新增 `charSleepingSource`/`platSleepingSource` 标明来源（method/property/inverse_isAwake/none/error），不伪造。
- 新增 `callIfFn(obj,name)` typeof守卫，替换 clearForces/wakeUp/getGroup/getMask 的可选链调用。
- E3-BEGIN fix字段加 `+report87-sleeping-api-fix`；指南加停旧预览、旧报红批作废。
- 全包扫描：CPrimeE3Main 内 `.isSleeping?.()` 零处；FixtureMain/TestBox/KinematicPlatform 的 wakeUp 可选链均已有 try/catch 且此前多轮实测未报红，未动。

## 自动化验证（E2，本机Node）

`test87 PASS 11/11`（exit 0）：复现原bug（布尔可选链调用必抛）、sleepingOf四形态（布尔false/true、函数、isAwake、缺失、null、getter抛错）与 callIfFn（数值属性拒绝、函数正常、null安全）全过。未启动Creator，未伪造6轮结果；真实 isSleeping 形态以亲测日志 charSleepingSource 为准。

## 测试包与亲测

新包 `yang-liao-ge-jiang-CPRIME-E3-TEST-PACK.zip` 138534字节，SHA256 `0c7bd299c52e5475a214202c1a326834832912bc2b1e39e1a1a65e285478c11e`，65条目，包内已核 sleepingOf 存在、旧写法零处。ZIP段待浏览器上传覆盖 `reports/yang-liao-ge-jiang-CPRIME-E3-TEST-PACK.zip` 并取回核对后才是最终HEAD，不要提前转交审查。

亲测：停旧预览关旧包→解压新包新文件夹→MotionFixture编辑器预览STANDBY→只按一次G跑6轮→等E3-DONE勿X→回传自动下载 E3-m7-final6.txt（RUN-END应6）。报红或E3-BLOCKED停下拍照发回不重跑。

有效114/120、M10未闭合，M5逆向爆发/M6犟住不利/真实持久化独立读回UNVERIFIED继续独立保留。
