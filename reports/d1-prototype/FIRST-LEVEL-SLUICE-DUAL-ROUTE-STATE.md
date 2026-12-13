# 水闸双路线状态图（补充审查修订，基准 4e0d0c82）

状态：代码审查通过但未运行；Creator待验证/Bullet待验证。初始犟气/Q12
数列/补给/犟住产气属产品规则待裁决，本文不编造。

## 共享状态变量（单一事实源，防冲突核心）
- lockBroken: bool（永久进展，检查点复位保留，完整重开才清）
- drainOpen: bool（永久进展，同上）
- waterLevel: enum{low, rising, high, draining, drainedLow}
  由派生规则计算，禁止两条路线各写一份。
- platformUp: bool（派生：lockBroken 时升起；泄洪不升浮台）
- lowPathOpen: bool（派生：drainOpen 时低位石阶开放）
派生量只读计算，路线只写自己的永久标志，天然无写冲突。

## 路线一 爆发破锁
前置：犟气=100（来源BLOCKED待裁决）、地面、非Burst中起跳限制满足。
状态：lockIntact →(Burst sweep命中锁扣Trigger)→ lockBroken=true
→ waterLevel low→rising（脚本动画，时长待标定）→ high
→ platformUp=true（Kinematic升起，承载Bullet待验证，备选转Static）
→ 高位路线开放（浮台→浮台高地）。
失败：未命中/犟气不足不改变状态；破锁后掉落检查点复位保留
lockBroken/waterLevel/platformUp，不重复消耗100点。

## 路线二 浮木泄洪
前置：不要求100点爆发资源，但仍使用普通顶撞机制，受Q12账本与650ms全局冷却规则约束。产品资源闭环完成前，不得宣称低犟气状态下已经保证通关。
状态：logFree →(普通顶撞推动浮木入水槽Trigger并停稳判定)→
drainOpen=true → waterLevel→draining→drainedLow（脚本动画）
→ lowPathOpen=true（低位石阶/水道几何开放）→ 低位路线开放。
浮木停稳判定：位置在槽内+速度阈值持续N步（候选，待标定），
防擦边误触发；触发后浮木锁定（转Static/Kinematic固定）防复位撤销。
失败：浮木推错/卡死Watchdog复位浮木（Q12账本不重置），
drainOpen未触发前可重试；触发后永久。

## 四种最终组合（派生终态唯一口径）
| lockBroken | drainOpen | 水位 | 浮台 | 低位通道 |
|---|---|---|---|---|
| false | false | 低水位 | 未升 | 关闭 |
| true | false | 高水位 | 升起 | 关闭 |
| false | true | 低水位 | 未升 | 开放 |
| true | true | 低水位 | 保持升起 | 开放 |
派生规则：waterLevel 终态 = drainOpen ? 低水位 : (lockBroken ? 高水位 : 低水位)；
platformUp = lockBroken（只升不降）；lowPathOpen = drainOpen。
## 浮台机械锁止
浮台升起到位即机械锁止（棘轮/锁销表现，升到位后转 Static 锁定承载为候选实现，
Bullet待验证）；泄洪只降至低水位并开放低位通道，绝不让已升起浮台突然下降，
不抽走站在浮台上玩家的承载。检查点复位保留锁止；仅完整重开解除锁止回初始。
## 独立性与先后顺序
两路线独立、可先后都完成，互不撤销对方永久标志，终态按上表：
- 先泄洪后破锁：低水位不变、浮台升起锁止、低位通道保持开放（组合四）。
- 先破锁后泄洪：高水位降至低水位、低位通道开放、浮台锁止保持升起（组合四）。
- 同一固定步同时触发：两标志同一步写入，直接计算最终组合状态，
  只播一次与终态一致的转换表现，不重复播放互相冲突的中间动画
  （不先涨后泄、不先升后降）。
## 依赖关系
lockBroken→platformUp→高位路线；drainOpen→lowPathOpen→低位路线；
waterLevel 仅视觉/水流力场强度输入，不反向门控永久标志；
水流力场强度随 waterLevel 派生（high更强候选，待标定）。
汇合点：两路线在浮台高地入口安全平台汇合（见路线连接图）。
## 状态机实现
SluiceController 单组件持有两永久标志+派生计算+动画队列；
Reset三层：角色/检查点复位保留两标志与派生状态、清动画临时量；
完整重开才清标志、水位、浮木、锁扣。动画中断（复位发生在
rising中）：直接跳到派生终态，不重播、不卡中间态。
