# OPEN-14 Bullet真实物理状态读取路径技术调查报告（重做版，只读）

源码依据：cocos/cocos-engine tag v3.8.6 原始文件（raw.githubusercontent.com 拉取文本核对，未运行引擎代码）。上一版凭文档推断的结论作废，以本版为准。

结论：**存在但有条件**。线/角速度公开API直读Bullet刚体；物理位置无公开API，但底层bt接口存在且适配层内部在用，外部经impl指针理论可达、未经实测；syncSceneToPhysics在PhysicsSystem与physicsWorld两层均存在。

## 逐项（文件:行）
- 版本：隔离工程 creator 3.8.6；引擎源码 tag v3.8.6。
- 线速度：framework/components/rigid-body.ts:559 getLinearVelocity→_body.getLinearVelocity；bullet/bullet-rigid-body.ts:203-204 bt.RigidBody_getLinearVelocity(this.impl)。数据来自Bullet刚体，非Node转发。已由3.8.6源码证实。
- 角速度：rigid-body.ts:581；bullet-rigid-body.ts:212-213 bt.RigidBody_getAngularVelocity。源码证实。
- 物理位置公开API：rigid-body.ts与spec/i-rigid-body.ts无位置读回方法（全文检索无getWorldPosition）。公开层无法独立读回，证实。
- 底层位置：bullet-shared-body.ts:402 bt.CollisionObject_getWorldTransform(this.body)、:404 Transform_getOrigin；:430起 syncPhysicsToGraphics 用 bt.RigidBody_getWorldTransform 读Bullet位置写回Node。impl为number指针（bullet-rigid-body.ts:123，IRigidBody.impl:any）。外部拿到bt模块与impl指针理论可读，未实测、非公开API、版本耦合风险高。
- syncSceneToPhysics：framework/physics-system.ts:452-454 PhysicsSystem.syncSceneToPhysics()转发physicsWorld；bullet-shared-body.ts:399-418 仅node.hasChangedFlags时把Node世界位置/旋转写入Bullet transform。注意：无变化标志则不同步；调用无返回值，不能证明同步发生。当前项目调用PhysicsSystem.instance.syncSceneToPhysics()对象正确。
- 恢复核验：速度/角速度可独立读回核验；位置只能sync后经syncPhysicsToScene间接回Node（延迟、非独立），或走底层bt读回（未实测）。

## 后续建议（待老登任务书+用户批准）
E3探针：制造Node/Bullet差异→恢复→sync→步进→速度读回+位置行为联合证明；或验证impl+bt底层读回可用性。补13号缺口断言。
本轮零代码/测试/配置变更（仅报告重写）。
