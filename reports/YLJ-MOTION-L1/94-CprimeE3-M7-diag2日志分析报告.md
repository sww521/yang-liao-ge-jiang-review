# 报告94 C′ E3 M7 diag2单轮诊断日志分析

- 日期：2026-12-20
- 基线：报告93最终 HEAD `6a21c9df4a6d8fff8c705b9e1ad33a943bc0dd31`
- 性质：用户亲测 M7-platform B r1 单轮诊断（不计有效）日志分析；停等 ChatGPT 复审
- 原始日志：`raw/94-E3-m7-diag2.txt`，598056 字节，SHA256 `b427398b79cedc0ea4910605a6e2aed163296287791fc2735c02be46873d4e78`，归档逐字节一致

## 结论（先行）

**诊断核心判据全部成立，可申请 ChatGPT 复审后正式6轮。** 法线真实读取、方向向上、接触前不注入、接触期正确注入、角色持续随平台移动、validPlatform=true。唯一未在本轮观测的是接触解除清零——本轮结束时仍在接触（无 exit），该项由 E2 正反例与代码路径覆盖，本轮记 UNVERIFIED（未观测），不冒充实测。有效仍 114/120，M10 未闭合；不宣称 C′ 胜 B / E3 通过；玩家可玩内容无新增。

## 证据

- 完整性：360 STEP（0–359连续）、356 CONTACT-EVENT（enter 1 / stay 355 / exit 0）、CONTACT-STRUCT-DIAG 1、RUN-END 1、E3-DONE。payload 597719 字节 SHA256 `196dd58b00cc688fcaadb006b8ec0f7fa30a15dfb0d122863e1de4f84aa099ae` 独立重算与 EXPORT-SHA256 一致；EXPORT-BLOB-READBACK sameProcess ok=true。真实持久化独立读回仍 UNVERIFIED。
- 台阶：`stepBlockActive=false` 全程360步，RUN-BEGIN 六碰撞体清单 StepBlock active=false。假支撑无复发。
- 结构诊断：step11 enter，eventKeys=[type,selfCollider,otherCollider,contacts,impl]，contactsLen=1，contactProtoMethods 含 getWorldNormalOnA/B，isBodyA=true，self=FixtureChar、other=Platform——与报告93官方源码结论一致，运行时实证成立。
- 法线：`contactNormal` 349步（step11–359）全非 null，约 [0,1,0]，y∈[0.99999994,1]，x∈[-6.8e-7,6.9e-7]；rawNormalOnA=rawNormalOnB（isBodyA=true 时同值），方向为平台指向角色向上，未盲目取反。
- 注入：接触前 step0–10 共11步 supportVel=[0,0]、reason=no-real-contact；接触期349步 supportVel=[1,0]（=平台速度）、reason=real-contact-normal-up、supportedReal=true。接触解除清零：本轮无 exit，未观测，UNVERIFIED。
- 随行：平台 travel 5.983m，角色 travel 5.910m，slip 0.073m（报告92为2.777m）；接触期 vel.x 均值0.995m/s（平台1m/s），y 稳定≈1.050，终点 [5.910,1.050,0] 仍在平台上。RUN-END validPlatform=true、reasons=[]、contactSteps=349、lastContactStep=359、endOverlap=true，与逐步记录一致。
- 对照 diag1：唯一变量为法线读取修复；slip 2.777→0.073m、随行 3.207→5.910m，证明 supportVel 注入是承载成立的决定因素，报告86/92因果判断闭合。

## 判据逐项

| 判据 | 结果 |
|---|---|
| contactPlat 真实事件 | ✓ enter/stay，结束仍接触 |
| 法线真实证据、方向正确 | ✓ 349步约[0,1,0] |
| 接触前 supportVel=0 | ✓ 11步 |
| 接触期间正确注入 | ✓ 349步[1,0] |
| 接触解除清零 | 未观测（无exit），UNVERIFIED；E2已覆盖 |
| 随平台真实移动 | ✓ 5.910m，slip0.073m |
| validPlatform 既有判据 | ✓ true |

## Gemini 参谋

带完整背景实际调用，3.8不可用降级 gemini-3.6-flash。采纳：核心局部全过、离台清零未闭合须标注、0.073m滑移归因待观察。未采纳：正式6轮改配跳离/exit用例——正式矩阵为报告79预登记 M7-platform B/C′×3，不得擅自改矩阵；exit清零已由E2覆盖，正式轮若自然出现exit再核。

## 下一步（待复审裁决，未实施）

申请正式6轮：M7-platform B×3 + C′×3，同场景同参数，自动下载日志；6轮有效后矩阵114+6=120，申请 M10 闭合复审。不改算法/报告79参数/矩阵；本轮诊断不计有效。
