# 报告82 C′ E3补测与异常核查（YLJ-CPRIME-E3-FIX-001）

基线：报告81 `eca82571b7cc1e491c6a09439ce9b729b952bc28`。不改算法/参数/矩阵/B/A/L1Core/正式工程，不宣称胜B/E3整体通过。停等用户亲测补测后复审。

## 1. 原始日志归档（原件恢复，非重造）
- E3-manual.txt：15652911字节，SHA256 `f2c85902fe1f5bcf46fbe80bf153cf531d8df3205c6ccb97a20c27d526f925d3`，分8片 `raw/82-E3-manual.part1-8.txt`（每片≤2MB，拼接逐字节还原）。
- E3-auto.txt：11755478字节，SHA256 `ade861f9d2d6fa639ae0965c6d834f687efb85c96f2b0df093589e99ab0606bb`，分6片 `raw/82-E3-auto.part1-6.txt`。
- auto保留89/120 RUN-END、90 RUN-BEGIN，中止轮M6b-brace-imp-fwd CPrime r3 step219/240，`E3-ABORTED`。manual 120/120、29520 STEP、C′ ledger 60/60 complete。

## 2. M5-burst-rev逐步核查（manual r1，3轮一致）
step60驱动设vel=+9、输入反向[-1,0]。
|step|B vel/out/posX|C′ vel/out/target/intent/posX|
|---|---|---|
|59|2.90/6.61/-3.52|3.17/6.61/4/Move/-3.17|
|60|9/-24/-3.38|9/-20/-9/Burst/-3.03|
|90|-2.11/-11.35/-2.60|-2.19/-20/-9/Burst/-1.97|
|119|-2.87/-6.79/-3.90|-6.51/-9.98/-9/Burst/-4.43|
|180|-2.90/-6.58/-6.85|-7.23/-7.07/-9/Burst/-11.64|
|239|-2.90/-6.58/-9.70|-7.24/-7.03/-9/Burst/-18.76|
定性：C′ Burst intent持续180步至轮末、无Recover退出，target=-9全程（输入方向×爆发速），终速-7.24、净位移12.77 vs B 3.71。不是刚体爆炸（速度连续、out连续），是Burst目标/退出语义问题：逆向输入把爆发目标翻成-9且不退出。是否缺陷待审查方裁决，本轮不改算法。

## 3. M6犟住拆分（manual r1）
- M6b顺向/M6c逆向冲量3：B out∓24、位移0.147；C′ out∓9、位移0.343（2.3倍）。C′ externalNet含Guard -4（M6b冲量步-1、M6c-7），控制输出上限弱于B，犟住抑制不利，如实记。
- M6d侧向：B位移0.147纯z；C′位移0.205，x漂移-0.06，冲量步out[-12.96,-26.28]，Guard x向-4耦合进侧向响应。
- Guard生命周期本身完整：active→fading(1→0.75→completed 0)，ledger complete。

## 4. M7平台
manual两组：char y1.2→1.15后稳定、vel≈0、净位移0、grounded=false（驱动阈值y<1.0，平台顶面高于阈值）。日志无平台位置/速度，无法证明平台在动/承载传导，继续UNVERIFIED。补测包STEP新增platPos/platVel字段（只加记录，不改物理），补测后以平台位移+角色跟随判定。
M7-cont两者终点x=-0.35停住（撞墙/阻挡），C′持续源externalNet=4正常登记、衰减退出。

## 5. 持久化
原导出localStorage超限（E3LOG-0 quota，15MB日志>配额）。补测包exportLog改：先清旧E3LOG分片、100KB分片、写META(chars+FNV hash)、独立读回拼接重算hash，输出EXPORT-READBACK ok=。31轮日志约4MB量级，亲测后以ok值判定；未亲测前真实持久化仍UNVERIFIED，不宣称封存通过。控制台全量日志仍为证据主渠道。

## 6. 补测包（停等用户亲测）
- G键auto补测31轮：M6b-C′r3重跑1轮 + M6c/M6d/M7-cont/M7-platform/M8 ×B/C′×3=30轮。D/F原队列保留。
- 包：131790字节，SHA256 `8422b0d5e4025a7419bef325e464e6dacbd00c048a45f830d6cfc0ef7e676f25`，待父代理浏览器上传覆盖`reports/yang-liao-ge-jiang-CPRIME-E3-TEST-PACK.zip`并取回核对后才是最终HEAD。
- 指南：预览STANDBY→只按G→等E3-DONE auto（实时慢勿按X）→控制台另存E3-auto-supplement.txt（RUN-END应31）。
- 补测完成后核对：原auto89+补测31=120/120 RUN-END，M10闭合判定待复审。

## Gemini
带完整背景实际调用，gemini-3.8-flash未降级。采纳：M5定性加重（Burst退出失效）、M6 Guard耦合、导出治标提醒。未采纳：称M7悬浮穿模/M7-cont回归缺陷（无平台位置证据，降UNVERIFIED待补测字段）；称中止为死锁（用户X中止事实）；Blob下载改导出（超最小改动，保留读回hash+控制台日志）。

玩家可玩内容无新增。未启动E4/E5，未正式合并。
