# 第一关技术风险与测试矩阵（蓝图 V1.0）

证据等级：已验证 / 代码审查通过但未运行 / Node逻辑测试 /
Creator待验证 / Bullet待验证 / 产品规则待裁决 / 技术阻塞。

## 测试矩阵
| 项 | 状态 | 下一步 |
|---|---|---|
| 逻辑核心状态机/Q12/冷却/账本/Reset | Node逻辑测试 90 EXIT=0 | 灰盒接入后回归 |
| 统计一致性边界 | Node逻辑测试 7 EXIT=0 | — |
| A Motor平地+坡面 | Creator待验证/Bullet待验证 | Windows跑A回日志 |
| B Brace五情形Δv | Creator待验证/Bullet待验证 | 同上B段 |
| C Dynamic木箱纯碰撞回合 | Bullet待验证 | 同上C段 |
| D Kinematic平台承载 | Bullet待验证 | 同上D段，定备选 |
| E sweepCapsule+deferred | Creator待验证 | 同上E段 |
| 固定步事件顺序 | Creator待验证 | 日志seq核对 |
| 水闸双路线可达 | 产品规则待裁决+Creator待验证 | 犟气裁决后灰盒实测 |
| 大鹅五态/边界 | 代码审查通过但未运行 | 灰盒实测 |
| 遮挡半透明/落点阴影 | Creator待验证 | 灰盒实测 |
| 微信包体/Bundle/ASTC | 技术阻塞（待构建授权） | 灰盒后构建量测 |
| 真机帧率/触控多点 | 技术阻塞（待真机） | 构建后矩阵 |

## 风险清单
1. 犟气闭环BLOCKED（产品规则待裁决）：初始/目标/补给/犟住产气未定，
   爆发路线可能死档——开工门槛第一项。
2. 浮台/木桥Kinematic承载穿透（Bullet待验证）：备选升起转Static。
3. Dynamic箱堆叠抖动/坡面滑移失控（Bullet待验证）。
4. Burst薄目标sweep漏检、deferred丢失（Creator待验证）。
5. 斜俯视高度误判、遮挡透明排序（Creator待验证）。
6. 物理体/DrawCall/毛绒渲染超预算，低端机掉帧（待实测）。
7. 大鹅堵路/追逐拖长（灰盒核对路点与边界）。
8. 旧适配层sweep错误签名未同步修正（已知缺口，修正待任务书）。

## 开工门槛（与蓝图第十节一致）
犟气闭环裁决 + 双路线验证方案 + Reset永久进展清单确认 +
D1 Creator真实物理验证（Bullet/Motor/木箱/Sweep）全过，
才批准完整第一关灰盒。当前：未满足，暂停等待ChatGPT审查。
