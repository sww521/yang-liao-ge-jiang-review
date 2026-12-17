# A/B/C 架构实现说明

共同纪律：同一 FixtureInput 序列、同一外力事件表、同一固定条件
（胶囊 r=0.35/cylH=0.6、mass=5、angularFactor=(0,0,0)、allowSleep=false、
目标速度 4.0、跳跃 vy=5.6、物理步长 1/60；均为夹具条件）。
ExternalForceSource 只产生/记录事件，不写刚体；当前架构为唯一运动所有者。
物理手动步进：autoSimulation=false，控制器每渲染帧调用
PhysicsSystem.step(1/60) N 次，physicsStep/renderFrame/N 精确记录；
与自动模拟等价性 UNVERIFIED，E3 须确认。

## A 直接速度控制（现状基准）
- 复刻 GreyboxMain.ts update() 第 628 行：每渲染帧
  setLinearVelocity(dir*4.0, vy, dir*4.0)，vy=max(vel.y,-18)，跳跃 vy=5.6，
  输入方向归一化（50% 摇杆仍全速，T1 记录此行为）。
- 无外力保留通道、无状态仲裁、无内部参数；禁止暗中改善。
- 登记差异：输入来自脚本而非键盘/触屏；冲量/爆发事件由 A 作为唯一
  所有者在事件步加一次 delta-v，随后渲染帧覆写——灰盒本无事件系统，
  这是夹具暴露 A 的方式；冲量存活物理步数由时序实测，不预设上限。

## B 输入加速度＋阻尼（力驱动）
- 每物理步力 F=m·clamp(damp·(targetVel−vel), accelCap)；targetVel 保留模拟量。
- 参数（开跑前登记、日志快照）：accelGround=24、accelAir=10、
  dampInput=6、dampIdle=8、dampBrace=14、impulseMask=0.85。
- 冲量 delta-v 一次施加后由阻尼衰减；爆发一次 delta-v 到档位速度；
  无硬清零速度。犟住=提高阻尼（承载形态测试，规则仍 OPEN）。

## C 状态机＋冲量仲裁（速度合成）
- 状态 GroundMove/Air/Burst/Brace/Recover/External，优先级
  Burst>Brace>External>Air>GroundMove；转换全部记录 step/原因。
- commanded=inputVel（加速度限幅趋近目标）+extVel（指数衰减）；
  Burst 通道衰减至目标速度后转 Recover（18 步，ext 衰减×1.8）。
- 参数：accelGround=24、accelAir=10、extDecay=2.2/s、burstDecay=3.0/s、
  braceClamp=0.85、externalThreshold=1.5、recoverSteps=18。
- 空中爆发信号拒绝并计数（门控观察，非正式规则）；Brace 取消与
  输入方向相反的外力分量 85%。C 不预设胜出。

## R1 补充
- B 竖直：冲量 vy 直接加、持续 vy 以 mass*accel 施 Y 力（continuousVyAccel）。
- C 竖直：pendingVy 冲量一次消费 + 持续 vy*dt（stepVy）；状态转换含
  physicsStep/renderFrame/from/to/reason 并写入 Recorder TRANSITION 行，
  transitions 数组保留。
- 启动门/暂停/中止见 README；A 行为未改。
