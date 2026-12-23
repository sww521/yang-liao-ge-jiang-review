# Reset三类与犟气
- 局部：安全点，清速度动作输入，犟气/Q12/道路/救援/进度保留，爆发已消耗不返，软锁箱恢复安全态。
- 检查点：DTO深拷贝快照全恢复（犟气/Q12/道路/箱机关/救援/进度/位置），不序列化节点树。
- 整关：初始化，历史统计保留。
- 顺序lockInput→clearTouches→clearBuffer→clearVelocityContacts→readType→restore→syncPhysics→validate→openInput；快照损坏进safeStop记因，不静默吞错。
- 安全点/检查点数量触发未冻结，测试数据不写正式规格。
- 犟气TEST-ONLY：顶撞+8不耗气、爆发-40、犟住10/秒、满100封顶、650ms全局冷却、同接触不重复结算离开再接触才重结算。只验账本不判好玩。
