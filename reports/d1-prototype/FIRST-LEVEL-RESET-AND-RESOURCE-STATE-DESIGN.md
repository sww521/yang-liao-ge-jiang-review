# 第一关Reset与资源状态设计（蓝图 V1.0）

状态：规则层 Node逻辑测试（Q12/冷却/账本/Reset/restart 90项内）；
刚体清零时序 Creator待验证；数值 产品规则待裁决，不编造。

## 犟气数据结构（可配置）
```
QiTarget { id, type(stake/crate/lock/other), settleCount,
  lastSettleStep, enabled }
QiLedger { qi, cooldownRemainMs, targets:Map<id,QiTarget>,
  pickups:Map<id,{claimed}>, permanent:{lockBroken,gateOpen,
  floatUnlocked,bridgeUp} }
Config（待裁决填充）{ initialQi, gainCurve[8,7.5,...递减],
  cooldownMs=650, burstCost=100, braceGain?, pickupDefs[] }
```
防刷：同目标持续接触不重复结算（接触边沿+settleCount递减）；
木箱复位只动Transform不重置settleCount；Reset不刷新pickup.claimed；
多目标同接触由全局cooldownRemain统一门控（冲量/收益/结算同门）；
Burst命中不返气。gainCurve完整数列、initialQi、补给、braceGain
全部 产品规则待裁决，配置留空不得默认填数开工。

## 三层Reset状态图
1. 角色复位：清速度/角速度/临时动作/输入电平/触点归属；
   保留qi、Q12次数、冷却剩余。位置回最近安全点。
2. 检查点复位：在1基础上，保留pickup已领、永久进展（破锁/开闸/
   浮台/木桥）、已消耗爆发不返还；木箱回安全位置（账本保留）；
   大鹅清Chase回Patrol/Return；水位/浮台保持已解锁状态。
3. 完整重开（仅玩家明确选择）：initialQi（待裁决值）、新账本、
   冷却初始化、补给重置、木箱/水闸/锁扣/浮台/大鹅/主角全回初始。
   不得自动触发。

## 逐机关核对
锁扣已破→检查点复位保持破；水闸已开→保持开；浮台已升→保持升；
木箱回安全位→Q12保留；补给已领→保持已领；大鹅追逐→清理回巡逻。
失败矩阵（跳落/弹偏/箱卡/冲退/浮台失败/鹅追）均走检查点复位，
资源账本保留，与蓝图第七节一致。
