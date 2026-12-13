# 水闸双路线状态图（补充审查，基准 cb2a45d1）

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
前置：无犟气要求（保证无爆发可通关）。
状态：logFree →(普通顶撞推动浮木入水槽Trigger并停稳判定)→
drainOpen=true → waterLevel→draining→drainedLow（脚本动画）
→ lowPathOpen=true（低位石阶/水道几何开放）→ 低位路线开放。
浮木停稳判定：位置在槽内+速度阈值持续N步（候选，待标定），
防擦边误触发；触发后浮木锁定（转Static/Kinematic固定）防复位撤销。
失败：浮木推错/卡死Watchdog复位浮木（Q12账本不重置），
drainOpen未触发前可重试；触发后永久。

## 独立性与先后顺序
两路线独立、可先后都完成，互不撤销对方永久标志。
- 先泄洪后破锁：drainOpen=true 后水位已 drainedLow；再破锁
  lockBroken=true，水位按派生规则：泄洪已开时涨潮被泄洪抵消，
  waterLevel 保持 drainedLow，但 platformUp 仍升起（高位路线
  额外开放，奖励而非惩罚）。须产品确认此表现，标待裁决。
- 先破锁后泄洪：水位 high、浮台已升；再泄洪 drainOpen=true，
  水位 high→draining→drainedLow，低位通道开放；platformUp
  保持 true 不降（防玩家在浮台上被抽走承载，永久进展不撤销）。
- 同时触发（同一步）：两标志同写，派生规则优先级：platformUp=
  lockBroken，lowPathOpen=drainOpen，waterLevel 以 drainOpen
  为准取 drainedLow；无冲突、无重复动画（动画状态机只播一次
  转换，队列化）。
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
