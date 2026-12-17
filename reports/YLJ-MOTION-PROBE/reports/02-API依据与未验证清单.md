# 02 · API 依据与未验证清单

依据（方案 R1.2 01 号，Creator 3.8.6 源码事实）：postUpdate 自动管线 syncSceneToPhysics→step→emitEvents→syncAfterEvents；公开 step 只转发；`ps.step(1/60)` 底层 stepSimulation(world,1/60,0,1/60)；MANUAL-2 不含 syncAfterEvents、不称完整复刻；MANUAL-3 带参 step(1/60,1/60,1) 隔离 maxSubStep。
项目事实：夹具同类公开 API（PhysicsSystem.instance/autoSimulation/fixedTimeStep/gravity、RigidBody setLinearVelocity/getLinearVelocity、BoxCollider setGroup/setMask、onCollisionEnter）已在夹具 E3 实际运行（速度写入变化、事件/日志链完整），本探针沿用同一公开面。
未验证（E3 才定）：syncSceneToPhysics/emitEvents 公开可调用性与效果、applyImpulse 签名、BEFORE_PHYSICS/AFTER_PHYSICS 事件名、physicsEngine/allowSleep 读回、节点回写阶段、maxSubStep=0 是否致零位移、预置序列化。代码对上述均 try/catch+日志+UNVERIFIED，不假定成功。
禁用：私有字段/内部句柄、wakeUp/isAwake/clearState/syncPositionToPhysics/raycast（未核实）。
