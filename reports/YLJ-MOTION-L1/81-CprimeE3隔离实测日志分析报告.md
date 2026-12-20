# 报告81 C′ E3隔离实测日志分析（manual完整 / auto中止）

## 结论先行
- manual（D轮）：完整。120/120 RUN-END，20格 M1–M8 × B/CPrime ×3轮，29520 STEP，`E3-DONE manual`。CPrime 60轮 ledger complete=true 60/60。
- auto（F轮）：**未跑完，如实记中止**。89/120 RUN-END，用户按X中止（`E3-ABORTED`），停在 M6b-brace-imp-fwd CPrime repeat3 step219/240。M6c/M6d/M7/M8 auto 未跑，M10自动复验未闭合，不得宣称auto通过。
- B导出 localStorage 超限失败（E3LOG-0 quota exceeded，manual两次），控制台日志完整存回；真实持久化/独立读回仍未验证，不得宣称封存通过。
- 不自宣C′胜过B、不自宣E3整体PASS，停等ChatGPT复审裁决补测范围。

## 日志原件
- E3-manual.txt：15652911字节，SHA256 `f2c85902fe1f5bcf46fbe80bf153cf531d8df3205c6ccb97a20c27d526f925d3`
- E3-auto.txt：11755478字节，SHA256 `ade861f9d2d6fa639ae0965c6d834f687efb85c96f2b0df093589e99ab0606bb`
- 环境：Creator 3.8.6，bullet wasm loaded，fixedTimeStep=1/60，baseline fbff6b0e（报告78），包为报告80修复包。

## manual逐格均值（3轮，maxV=水平最大速度，disp=净位移，boxV=箱最大速度）
|格|B maxV/disp/boxV|CPrime maxV/disp/boxV|
|---|---|---|
|M1-move|2.90/3.07/0|3.17/2.81/0|
|M1-diag|2.90/11.18/0|3.17/12.35/0|
|M1-analog|2.90/5.65/0|3.17/5.65/0|
|M2-wall|3.07/0.81/0|3.17/0.83/0|
|M3-box5|2.87/1.74/1.42|3.16/1.74/1.75|
|M3-box20|2.87/1.74/0.53|3.16/1.74/0.66|
|M3-box-burst|9.00/1.74/1.49|9.00/1.74/1.76|
|M4-imp-fwd|5.90/5.64/0|6.17/5.64/0|
|M4-imp-rev|2.90/5.64/0|3.17/5.64/0|
|M4-imp-side|4.17/5.65/0|4.37/5.67/0|
|M5-burst|9.00/5.64/0|9.00/5.64/0|
|M5-burst-rev|9.00/3.71/0|9.00/12.77/0|
|M5-burst-wall|9.00/3.64/0|9.00/3.64/0|
|M6a-brace-cont|0/0/0|0/0/0|
|M6b/c-brace-imp|3.00/0.14/0|3.00/0.34/0|
|M6d-brace-imp-side|3.00/0.14/0|3.00/0.20/0|
|M7-cont|3.56/5.64/0|3.17/5.64/0|
|M7-platform|0.04/0/0|0.04/0/0|
|M8-jump|3.93/9.16/0|3.95/10.01/0|

## 异常与未验证（如实）
1. M5-burst-rev：CPrime净位移12.77m远大于B 3.71m，manual/auto一致复现，需审查方判定是收益还是逆向爆发后控制回落过慢/能量问题，不得直接记收益。
2. M6 brace冲量位移CPrime 0.34 > B 0.14，犟住抑制弱于B，方向不利。
3. M7-platform两者净位移0、maxV0.04，平台承载是否真实发生存疑，标UNVERIFIED。
4. M1 maxV未达targetSpeed 4（B2.90/C3.17），响应口径待审查。
5. auto已跑89轮与manual同格高度一致（M1–M6a），但M6b后未跑，M10未闭合。auto中止原因：用户以为停不了按X（auto为实时模拟慢于manual手动步进），非程序死锁证据；日志步序连续至219。
6. 持久化导出失败，六项证据真实保存/独立读回未验证。

## Gemini
带完整背景实际调用，3.8/3.6/3.5不可用降级3.5-flash-lite。采纳：M5异常不能记PASS、auto未完不能宣称自动化通过、导出失败不能宣称存储正常、最小补跑M6b–M8 auto。未采纳：称auto为死锁（与用户X中止事实不符，已纠正）；称M5为刚体爆炸（无证据，降为待判定异常）。

## 下一步建议（待复审裁决，不自行执行）
最小补测：auto从M6b起补跑至M8（31轮）或整轮F重跑由审查方定；M5-burst-rev与M7-platform单点核查。玩家可玩内容无新增。
