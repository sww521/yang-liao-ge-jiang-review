# 报告98 C′整体E3证据总审计与阶段裁决申请（YLJ-CPRIME-E3-OVERALL-001）

- 日期：2026-12-20；性质：只读证据审计，不新增实测、不改算法/参数/夹具/判据/原始日志。
- 任务基线：报告97 `2d96b32bbd4d6828c00e3ba18b94dbbf1e86f118`；审计时仓库另有状态文字同步 `9853982ac297966479fbb22a70847dcb4f6d322a`（仅改 CURRENT-STATUS 状态文字，不影响证据）。
- 依据原件：根 `AGENTS.md`、`CURRENT-STATUS.md`、11号纲领、架构审查 `reports/YLJ-MOTION-ARCH-REVIEW-002/01-Cprime运动架构审查报告.md`（M矩阵行133-138、M9三层行190-196、M10扩M1-M8行239-241）、报告79预登记表、报告81-97及 raw 原始日志分片。
- 证据等级：E2 Node≠E3 Creator 3.8.6+Bullet≠E4微信真机≠E5玩家，不跨级。

## A. M1—M10总矩阵

预登记判定（报告79）：PASS仅限轮次完整+记录齐全+无硬FAIL（穿墙/NaN/卡死/ledger incomplete/Guard续贡献/空中Burst施加）+账本完整；急停/过冲/抖动/箱动量/冲量存活/滑移/轨迹差/收益指标仅采集，无阈值不裁决胜负。20格×B/C′×3=120轮/模式，manual与auto各120。

M5、M6、M7-cont均已有Creator E3实测数据和对应记录。这里的UNVERIFIED不是指未执行测试，而是指已有实测中发现的异常、性能差异或结果可接受性尚未完成原因裁决、处置和最终阶段判定。已有实测数据及异常必须保留，不得因状态标记而被理解为没有测试。

|项|子格|有效E3轮次(B/C′)|状态|要点|
|---|---|---|---|---|
|M1基础移动|move/diag/analog|各3/3 manual+auto|PASS(硬判据)|maxV B2.90/C′3.17未达target4.0，响应口径待裁决；急停仅采集|
|M2贴墙|wall|3/3+3/3|PASS(硬判据)|disp B0.81/C′0.83，无穿墙硬FAIL记录；抖动仅采集|
|M3推箱|box5/box20/box-burst|各3/3+3/3|PASS(硬判据)|boxV C′高于B(1.75/0.66/1.76 vs 1.42/0.53/1.49)，仅观察无阈值|
|M4外部冲量|imp-fwd/rev/side|各3/3+3/3|PASS(硬判据)|disp基本一致；冲量存活/Δaccel仅采集；B impulseMask未启用差异已记录|
|M5爆发|burst/burst-rev/burst-wall|各3/3+3/3|UNVERIFIED(已实测，异常未销账)|burst-rev C′ disp12.77 vs B3.71，Burst intent持续180步无Recover、target=-9、终速-7.24（报告82逐步核查）；空中门控/冷却无独立格证据|
|M6犟住|a持续/b顺/c逆/d侧|a 3/3+3/3；b/c/d补齐后3/3|UNVERIFIED(已实测，不利未销账)|C′位移0.34>B0.14（b/c）、d 0.20且x漂移-0.06 Guard耦合；M6c B r1离群0.0415保留；a两组disp0|
|M7持续机关+平台|cont/platform|cont 3/3+3/3；platform正式6轮|platform PASS；cont UNVERIFIED(已实测，差异未裁决)|platform经报告96/97裁决6/6有效；cont manual终点x=-0.35 vs auto B6.58-6.61/C′2.37-2.40轨迹差异大，仅采集未裁决|
|M8跳跃|jump|3/3+3/3|PASS(硬判据)|disp B9.16/C′10.01；空中转向/最大下落/落地突变无独立阈值判定|
|M9a物理步进|变渲染帧率|0|UNVERIFIED|报告79明示驱动未实现改帧率，只采集标UNVERIFIED|
|M9b输入采样|墙钟注入变帧率|0|UNVERIFIED|未实施|
|M9c真实触摸|真机延迟|0|UNVERIFIED(E4)|Editor回放不能替代|
|M10自动复验|M1-M8 auto|120/120有效|CLOSED|报告97 ChatGPT裁决；不等于整体E3通过|

## B. 原始证据引用

- manual：`raw/82-E3-manual.part1-8.txt`，15652911字节 SHA256 `f2c85902fe1f5bcf46fbe80bf153cf531d8df3205c6ccb97a20c27d526f925d3`，120/120、29520 STEP、C′ ledger 60/60（报告81/82）。
- auto原批：`raw/82-E3-auto.part1-6.txt`，11755478字节 SHA256 `ade861f9d2d6fa639ae0965c6d834f687efb85c96f2b0df093589e99ab0606bb`，89/120用户X中止（报告81）。
- auto补测：`raw/83-E3-auto-supplement.part1-3.txt`，5862858字节 SHA256 `e95c12320d5b21d720a9681bbe7131628166aeb152429dbefb10ba42858a0922`，有效24/31（报告83）。
- 最后7轮/诊断/final6：报告85-96，`raw/96-E3-m7-final6.part1/2.txt`重构3640291字节 SHA256 `9ebfa22facc743fb4962e2080999910bef152871860a71d5a758dc5dc69d2307`。
- E2：报告69-78纯逻辑272/272、E2 45/45，只证明逻辑/记录完整性，不证明Creator物理。

## C. 历史FAIL/异常/UNVERIFIED追踪

|事项|来源|后续证据|现状态|
|---|---|---|---|
|M5逆向爆发无Recover退出|81/82|无复测修复|保留UNVERIFIED|
|M6犟住抑制弱于B、Guard耦合|81/82/83 auto复现|无算法修复复测|保留UNVERIFIED|
|M6c B r1离群0.0415|83|未加跑|保留，不删轮|
|M7-cont轨迹差异|82/83|无裁决|保留UNVERIFIED|
|M7-platform假支撑/法线null/平台未驱动|83/85/88/89/92|90停StepBlock、93法线修复、94 diag2、96正式6轮、97裁决|已解决，6/6有效|
|G键冲突污染M6b-C′r3|83|84解绑后85重跑有效|已解决|
|auto中止89/120|81|82/83/85/96补齐|已解决，120/120|
|导出localStorage超限|81/83|84起Blob自动下载+SHA/读回|下载链成立；真实持久化独立读回仍UNVERIFIED|
|跨轮残留exit 5轮、B r2 out峰值8.81|96/97|无修复|保留夹具缺陷/异常|
|接触解除清零|94/96/97|E2覆盖，无自然exit实测|UNVERIFIED|
|M1 maxV未达target|81|无裁决|保留待裁决|
|真实持久化独立读回|81-97|同进程Blob读回ok|UNVERIFIED，不冒充重启读回|

## D. B与C′公平对照

同夹具、同参数候选、同矩阵、同轮数；差异：B impulseMask未启用（报告79明示）、C′经applyForce进Bullet不写水平速度、B/C′ gain/cap/target档不同属架构本身。收益指标（BEN-1~4）无预登记Δmin，报告79明示仅采集。观察：M3箱速C′高、M7-platform滑移C′均值0.041<B0.080有利；M5逆向异常、M6犟住不利。无阈值不得事后造线，**不能裁决C′胜B**。缺：预登记主指标+Δmin+冲突裁决规则，及M5/M6异常处置后同口径复测。

## E. 自动vs手动迁移风险

manual完整120、auto补齐120，M1-M6a同格高度一致（报告81）；但M7-cont终点差异大、M6c B r1离群、跨轮残留exit，证明时序/相位敏感。M10判定只比判定与关键量区间不比逐帧轨迹（架构行241）。自动结论不能外推真实触摸采样（M9b/c未测）。

## F. 整体E3结论

**未验证（需修改/补证），不能进入正式合并/E4/E5。** M10 CLOSED与120/120保留；但M5/M6异常未销账、M7-cont未裁决、M9a/b未测、胜负判据缺失，现有证据不支持C′整体E3通过，也不支持C′优于B。

## G. 最小补测建议（不启动，待授权）

1. M5：先裁决Burst退出语义（缺陷或预期），修复后burst-rev B/C′各3轮+空中门控格各3轮；停止条件：intent超时不退出即停。
2. M6：裁决犟住权重/Guard耦合，b/c/d B/C′各3轮；M6c B离群同格加3轮查非确定性。
3. M7-cont：同条件manual/auto各B/C′3轮对齐终点差异根因。
4. M9a：变渲染帧率30/60/120同物理步回放M1/M8各3轮；M9b墙钟注入记录采样步号散布。
5. 接触解除清零：平台驶离自然exit B/C′各3轮；真实持久化：重启后独立读回1次。
每项须预登记判据/阈值后才跑，失败保留不替换。

## H. 未完成

E4微信真机、E5玩家、M9c触摸、真实持久化独立读回、接触解除清零实测、Charge/Sprint接入、正式工程合并、B1/B2a改动均未开展/未授权。玩家可玩内容无新增。

## 停点

报告98经ChatGPT独立复审，文档审查通过、可以归档；C′整体E3仍未验证，不具备正式合并或进入E4/E5的放行条件，C′胜B未裁决。下一步等待用户决定是否授权编制补测任务书；未经授权不自行补测。
