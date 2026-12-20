# 报告92 C′ E3 M7单轮诊断日志分析

- 日期：2026-12-20
- 基线：报告91最终 HEAD `844f27277d60eec8534d80aad9c6f13bda646a7e`
- 性质：用户亲测 M7-platform B r1 单轮诊断（不计有效）日志分析；停等 ChatGPT 复审
- 原始日志：`raw/92-E3-m7-diag1.txt`，461134 字节，SHA256 `6c2ea9de942ef42284f810fb8b157a1cf1f4c16c9f3f770ac06f3d42e5ab20cc`，归档逐字节一致

## 结论（先行）

**诊断未全过，触发停止条件，不得进正式6轮。** 真实接触事件管线成立、常驻台阶假支撑已消除；但接触法线全程提取失败（null），导致 `supportedReal` 全程 false、`supportVel` 从未注入。角色靠平台顶面摩擦被带动 3.207m 后滑移脱离、落回地面，`validPlatform=false`。有效仍 114/120，M10 未闭合；不宣称 C′ 胜 B / E3 通过；玩家可玩内容无新增。

## 证据

- 完整性：360 STEP（0–359连续）、300 CONTACT-EVENT（enter 1 / stay 298 / exit 1）、RUN-END 1、E3-DONE。payload 460797 字节 SHA256 `f6e2dc6d998d55b7da7bfb54f01924d51214f517f2095c733f4793dfe527a762` 独立重算与 EXPORT-SHA256 一致；EXPORT-BLOB-READBACK sameProcess ok=true。真实持久化独立读回仍 UNVERIFIED。
- 台阶：`stepBlockActive=false` 全程，RUN-BEGIN 六碰撞体清单 StepBlock active=false 读回成立。报告88/89 假支撑因果链已消除。
- 真实接触：step11 enter，角色 y≈1.047（平台顶0.4+胶囊半高0.65=1.05，吻合），`contactPlat=true` 共295步（step11–305），step306 exit。事件管线（enter/stay/exit）真实触发——报告89 的 UNVERIFIED 项已证实可用。
- 法线失败：`contactNormal` 360步全 null，事件 normal/point 全 null。源码读法 `e?.contacts?.[0]?.normal`（CPrimeE3Main.ts:173）在 Creator 3.8.6+Bullet 下未取到值；是字段路径/结构不符还是 contacts 为空，本日志无法区分，须下轮打印 contacts 结构核实。
- 注入：`supportedReal` 全程 false；`supportVel` 全程 [0,0]；reason 接触期 `contact-without-normal` 295步、其余 `no-real-contact` 65步。接触前=0 ✓、解除后清零 ✓（平凡成立），接触期间注入 ✗（判据未过）。
- 随行：平台 travel 5.983m；角色 x 0→3.207m，接触期 vel.x 约0.58–0.92（均值约0.69）低于平台1m/s，slip 2.777m；y 由1.047渐降至0.65（地面站立高度），step306后地面静止。RUN-END validPlatform=false，reasons=[char-separated-from-platform-at-end, contact-not-sustained-to-end]，contactSteps=295、lastContactStep=305 与逐步记录一致——新门与统计口径正确。
- 解读：无 supportVel 注入时 B 控制器以世界系零速刹车，平台顶面摩擦拖动与刹车对抗，角色滑移滞后直至从平台后缘脱离。这是报告86 根因（零速刹车抵消摩擦）在真实接触下的复现，证明 supportVel 注入确为承载成立的必要条件，而非可有可无。

## 判据逐项（ChatGPT 放行条件）

| 判据 | 结果 |
|---|---|
| contactPlat 真实事件 | ✓ enter/stay/exit 齐全 |
| 法线真实事件证据 | ✗ 全程 null |
| 接触前 supportVel=0 | ✓ |
| 接触期间正确注入 | ✗ 从未注入 |
| 接触解除清零 | ✓（平凡） |
| 随平台真实移动 | 部分：摩擦带动3.207m但滑移脱离，未持续承载 |

## Gemini 参谋

带完整背景实际调用，3.8/3.6/3.5 不可用降级 gemini-3.5-flash-lite。采纳：诊断不通过、严守停止6轮、下一步打印 `e.contacts` 完整结构核字段路径。未采纳：其称3.2m位移"不是摩擦承载而是碰撞挤压"——角色位于平台顶面、无侧向推挤几何，vel.x 渐进至约0.7m/s 与顶面摩擦拖动一致；但同意该位移不得记为承载判据通过。

## 下一步（待复审裁决，未实施）

最小修复法线读取：诊断日志打印 contacts 原始结构（键名/长度），按 Creator 3.8.6 ICollisionEvent 真实结构修正提取路径，E2 补法线提取正反例，再重跑单轮 B 诊断；单轮全过后才申请正式6轮。不改算法/报告79参数/矩阵；本轮诊断不计有效，114/120 不变。
