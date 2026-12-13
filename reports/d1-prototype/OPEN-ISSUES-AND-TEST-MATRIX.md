# 未决问题与测试矩阵

状态口径：VERIFIED / CODE-REVIEWED / NODE-TESTED / UNVERIFIED / BLOCKED。
基准：Review Commit `20b7eb74`（ZIP 交付）；ZIP SHA256 `829334fe…c1f5`。
本轮 Node 真实重跑：d1-test pass=90 fail=0 EXIT=0；stats-check pass=7 fail=0
EXIT=0（NODE-TESTED，仅 Node 逻辑；未附完整原始终端输出，不写成独立核验完成）。Creator/Bullet/Motor/真实羊物理运动仍为 UNVERIFIED，微信/真机零实测。

## 测试矩阵
| 项 | 内容 | 状态 | 证据/下一步 |
|---|---|---|---|
| 逻辑核心 | 状态机/Q12/冷却/账本/Reset/输入/扫掠队列 | NODE-TESTED | 90 项 EXIT=0 |
| 统计边界 | abandoned/浮点/WARNING 六情形 | NODE-TESTED | 7 项 EXIT=0 |
| A 运动坡面 | 平地驱动+20°坡通过 | UNVERIFIED | Windows 跑 A 回传日志 |
| B 犟住 | 五情形实测 Δv | UNVERIFIED | 同上 B 段日志 |
| C 木箱 | 纯碰撞回合+脚本冲量分离 | UNVERIFIED | 同上 C 段日志 |
| D 平台 | Kinematic 承载（坑防假PASS） | UNVERIFIED | 同上 D 段日志 |
| E Sweep | 真实 sweepCapsule+deferred | UNVERIFIED | 同上 E 段日志 |
| 固定步时序 | sync/step/emit 与事件顺序 | UNVERIFIED | 日志 seq+simStep 核对 |
| 适配层 | D1CreatorAdapter 编译运行 | UNVERIFIED | sweep 签名先修正再测 |
| 触控 | 真实多点/摇杆/三键 | UNVERIFIED | 灰盒阶段真机/预览 |
| 灰盒三区 | 草原/木箱/水闸可玩 | BLOCKED | 待 A–E 结果+授权 |
| 微信构建 | 包体/Bundle/ASTC | BLOCKED | 待灰盒+构建授权 |
| 真机帧率 | 高中低矩阵 | BLOCKED | 待构建产物 |

## 未决问题（待裁决，不得擅自决定）
1. 敌人受力方案 A 触发器脚本冲量 / B 事后补偿 / C 质量调制，未定；
   木箱与 Kinematic 平台处理与之联合裁决（UNVERIFIED）。
2. Brace 数值：scale 0.2、方向阈值 cos<=-0.5、是否积气与速率、重武装条件，
   均为候选待标定；水流强度须联合调参。
3. 多点触控冲突优先级（同时按跳跃/爆发/犟住）未裁决。
4. Gemini 稿数值（爆发耗50、顶撞+25、冷却1.5s、犟住20%移速）与冻结规则
   冲突，统一标记为不采纳；冻结规则为已裁决口径，不再列为等待裁决。
5. 旧适配层 sweepCapsule 错误签名（三参/sweepTestResults）待同步修正，
   修正时机与范围待下一轮任务书。
6. Kinematic 浮台/木桥承载失败时的备选（升起转 Static）待 D 结果。
7. 第一关犟气资源闭环未批准（初始值、有效目标清单、胡萝卜、犟住积气、耗尽恢复）BLOCKED/待产品裁决，见灰盒方案资源表；区域封顶后期气源、冷却手感待盲测。
8. 正式羊模型/动画接入、生命感动作（用户原话：“羊蹦跳不自然，太呆板，
   不蹦跳的时候就站着不动，不跳不跑像个死物”）实施待授权。
9. 仓库公开与泄露清理、改私密前置（ChatGPT 连接器授权）未决。
10. 调参版沙盒试玩、TOUCH_MOVE 直接证据、ZIP 存 Windows 路径确认未完成。

## 风险清单
- 浮台承载穿透（水闸区最大风险）；Burst 薄目标 sweep 漏检；
  Dynamic 箱堆叠抖动；低端机物理步超时；主包 3.2MB 目标与 Bullet 体积冲突；
  毛绒质感与性能取舍。均 UNVERIFIED，灰盒与构建阶段逐项实测，不预先宣称解决。

## 下一步顺序
Windows 跑 A–E 回传 → ChatGPT 逐项认定 → 修正适配层签名与敌人方案裁决 →
授权后灰盒三区 → 微信构建量包体 → 真机矩阵。任一步未过不跨级推进。
