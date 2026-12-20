# 报告85 C′ E3最后7轮日志分析（M10仍未闭合，有效114/120）

基线：报告84最终HEAD `9aa52fe7de12d1c68c732d4e3b53e4953206d79c`。用户2026-12-20 G键亲测7轮，自动下载文件E3-auto-final7.txt回传。本报告只分析，不改算法/参数/矩阵/B/A/L1Core/正式工程，不宣称C′胜过B、不宣称E3整体通过，停等ChatGPT复审。

## 结论先行

- **M10仍未闭合。** 7/7 RUN-END、2400 STEP、E3-DONE auto，但物理有效仅1/7：M6b-C′r3有效，M7-platform 6轮平台真实移动却未承载角色，记承载未测到/执行失效。有效合计由113增至**114/120**，仍缺M7-platform B/C′×3共6轮。
- G键冲突已消除证据成立：单队列jobs=7、首轮起点[-6,0.7,0]正常、无旧夹具并发痕迹。
- 平台驱动修复成立、承载耦合未成立：platPos 0→5.983m、platVel恒[1,0,0]，但角色x全程≈0.00065未随平台移动。`validPlatform=true`只验travel>0.5，是脚手架有效性门误判为承载有效，须修正门定义（报告84已注明非PASS阈值，本轮实证其不足）。
- 持久化：自动下载文件已回传并独立重算校验一致（见下），但导出哈希降级fnv1a32、无控制台日志对照、无EXPORT-BLOB-READBACK行，真实持久化独立读回仍**UNVERIFIED**，不记通过。
- 用户新规矩记入：**以后所有测试包必须带自动下载日志功能**，不让用户手动另存控制台日志（2026-12-20用户明确）。

## 日志原件

- E3-auto-final7.txt：1393261字节，SHA256 `e7f28d5d3e4a636407d5abe7fb4cf9a86e3864c9a42e0947aa25c0aaf3ae1b28`，归档`raw/85-E3-auto-final7.txt`逐字节一致。
- 7 RUN-BEGIN / 7 RUN-END，2400 STEP（M6b 240 + M7 6×360）步序连续、数值有限，1 IMPULSE，`E3-DONE auto`，无E3-BLOCKED/ABORTED。C′ 4轮ledger complete=true 4/4。

## M6b-brace-imp-fwd C′ r3（有效）

起点[-6,0.7,0]、step120冲量dv=3、终点[-5.6605,0.65,0]，净位移0.3395，与报告82/83同格C′位移0.343/0.3395一致；Brace intent 180步、out峰-9、Guard终态completed、ledger complete。G污染消除，该轮计有效。M6犟住C′不利结论维持（B同格0.147）。

## M7-platform 6轮（承载未测到）

B/C′各3轮几乎逐歩一致，非架构差异：

- 平台：platPos x由0逐歩增至5.983（360步×1/60），platVel恒[1,0,0]，platTravel=5.983，validPlatform=true。驱动修复真实生效。
- 角色：step0-5由y1.197落至1.149稳定（落到支撑面），此后x全程≈0.00065、velReal≈0、y恒1.149。平台从角色脚下滑出：supportOverlap前112步true、step112后false；平台离开后角色未下落、悬停原地（疑刚体sleep或重力未作用，待查，不定性）。
- grounded全程false：该字段为y<1.0近似（报告84注明），平台上y1.149本就不触发，不作接触判定依据；但角色位移≈0本身证明摩擦/带速传导未发生。
- 定性：平台驱动成功、承载耦合未测到，6轮记执行失效/UNVERIFIED，不记承载PASS，也不据此判B/C′承载能力。validPlatform门须改为同时要求角色随平台位移（如charTravel与platTravel同量级）才算有效轮。

## M10矩阵核对

原113有效 + 本轮M6b 1轮 = 114/120。M1–M6、M7-cont、M8 auto矩阵已齐（报告81–83），仅M7-platform B/C′×3未有效。M10自动复验未闭合，不得宣称auto 120/120。

## 持久化与导出

- 自动下载生效：用户只回传下载文件，未手动另存。文件末行`EXPORT-SHA256 kind=fnv1a32-NOT-sha256 hash=3c6e4975 payloadBytes=1393183`；独立重算payload（前1393183字节）fnv1a32=3c6e4975一致，payload SHA256 `6ff5a294111efdec1a3e80001fcb5b7844bcda19738314470c2924974683be8e`，全文件SHA256见上。
- 未闭合点：SubtleCrypto不可用降级fnv（32位非密码学校验）；文件内无EXPORT-BLOB-READBACK行；本轮无控制台日志对照，无法逐字节比对下载文件与控制台全量。判定：导出渠道可用、内容自洽，真实持久化独立读回继续UNVERIFIED。
- 后续包规矩（用户2026-12-20）：自动下载日志为测试包标配；建议同时恢复真实SHA256（纯JS实现兜底）并把readback行写入文件尾。

## Gemini

带完整背景实际调用，gemini-3.8-flash未降级。采纳：M10不闭合、有效114/120、validPlatform假阳性须修门、fnv降级不作持久化凭证。未采纳：以grounded=false断言角色从未接触平台（grounded为y<1.0近似且y轨迹显示step5落稳，接触成立、传导未成立）；称角色虚空坠落（实为悬停）。

## 下一步建议（待复审裁决，不自行执行）

1. 修M7承载耦合：查kinematic平台摩擦传导/角色sleep/支撑速度注入（不改算法参数、不直接改角色位置伪造），validPlatform门加角色随行位移要求，平台不动或角色不随行立即E3-BLOCKED。
2. 只重跑M7-platform B/C′×3共6轮，有效后核对120/120与M10。
3. 导出恢复真实SHA256+readback行入文件；自动下载保留为标配。

玩家可玩内容无新增。未启动E4/E5，未正式合并。
