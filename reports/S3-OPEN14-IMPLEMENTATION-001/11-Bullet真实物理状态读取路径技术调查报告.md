# OPEN-14 Bullet真实物理状态读取路径技术调查报告（只读）

结论：**存在但有条件**。线速度/角速度有公开API读自刚体；独立物理位置无公开API，目前无法证明；底层ammo对象路径理论存在但本机无3.8.6引擎源码、未实测，不得声称可用。

## 版本核实
- 隔离工程 package.json/project.json creator.version=3.8.6（已证实，本地文件）。
- 本机无Creator 3.8.6引擎源码与Bullet适配层源码（已查，缺失如实记录）；不得以其他版本源码代替。
- Bullet后端为ammo.js（Bullet的asm/wasm版），官方文档说明（docs.cocos.com creator 3.6 physics页，非3.8.6源码证据）。

## 读取路径
- 线速度 RigidBody.getLinearVelocity(out)：IRigidBody接口存在（官方API文档），数据来自物理刚体，非Node转发；本项目已实际调用（BulletPhysicsPort:23,32）。
- 角速度 getAngularVelocity(out)：同上接口存在；本项目以any调用（:32），类型声明未在本地核实。
- 物理位置：公开API无getWorldPosition类独立读回（3D RigidBody）；当前snapshotState位置来自Node.worldPosition（:31），是场景状态不是Bullet独立读回。
- syncSceneToPhysics()：PhysicsSystem/IPhysicsWorld接口存在（官方API文档），作用是场景→物理同步，调用成功不等于物理状态验证通过，无返回值可判成败。
- 底层对象：ammo btRigidBody.getMotionState().getWorldTransform()理论可读真实位置，但Cocos适配层是否暴露底层对象、字段名如何，无3.8.6源码证据，未验证，禁止编造。

## 恢复核验可行性
可执行：速度/角速度恢复后读回核验。只能理论推断：位置经sync后由物理步进同步回Node再读（间接、延迟一帧、非独立）。无法证明：同步当下Bullet位置已恢复。
替代方案：E3实测中制造场景/物理差异，恢复+同步+步进后以碰撞/位移行为与速度读回联合证明；或查3.8.6源码确认底层对象暴露后再定路径。

## 后续建议（待老登整理任务书、用户批准）
1. 取得3.8.6引擎源码核对Bullet适配层与底层对象暴露。
2. E3探针验证sync+步进后位置行为证明。
3. 补D节证据缺口断言（见13号清单）。
本轮零代码/测试/配置变更。
