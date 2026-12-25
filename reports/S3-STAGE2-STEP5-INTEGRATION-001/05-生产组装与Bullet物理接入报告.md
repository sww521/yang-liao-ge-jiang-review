# 生产组装与 Bullet
唯一 MotionSystem/ActionManager/ProductionInputAdapter；BulletPhysicsPort 接入，PhysicsSystem fixedTimeStep=1/60；碰撞回调 onContactEnter->topHitContact 唯一结算链；场景 Integration.scene 由 Stage1Base 场景结构派生、组件替换为 ProductionAssembly（UUID 压缩核对一致）。E3 真实日志待用户亲测。
