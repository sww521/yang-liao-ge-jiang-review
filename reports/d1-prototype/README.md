# 羊了个犟 D1 隔离原型
- 路径: ~/workspace/yang-liao-ge-jiang-d1-prototype/（全新独立目录，未碰旧沙盒/正式工程/v1.1.4）
- 起始审查基准: 6b5be7c954b8c81ee0bf26d3ca8935b0bb149d8e（审查文档提交，非游戏源码commit）
- 目标引擎: Cocos Creator 3.8.6，物理后端 Bullet（首选，待Creator实测）
- 源码SHA256: d1-core.ts 8daf9d1ca44cf3fa9bbe8ee7e559f5357a3562bf4d6687857047114a9668481b
- 实现: 左摇杆+右三按钮输入模型(逻辑层)、状态机 Idle/Move/Brace/Burst/Airborne/Landing/Recover、650ms全局冷却、Q12递减8/7.5、爆发满100耗100不返气、扫掠排序去重单步最多3截断、接触回合账本LEDGER_EPISODE、犟住方向判定(阈值候选待裁决)、跳跃禁空中爆发/Brace禁跳/Recover禁爆发、固定步1/60补算上限4、Reset保留犟气/Q12/冷却、测试注入仅夹具(fixture门禁)
- 测试: node tests/d1-test.mjs => pass=22 fail=0 EXIT=0，原始输出 tests/evidence.txt
- 未验证: Creator 3.8.6运行/截图录屏/Bullet时序/Motor/Dynamic木箱/sweepCapsule/多点触控/微信包体/真机 —— 本机无Creator（无Linux版），全部UNVERIFIED，须用户Windows Creator打开适配后实测。当前无场景文件，不手写场景序列化。
- J1夹具: 实施时统一重力/摩擦口径重算，不把旧表当实测（待Creator阶段）。
