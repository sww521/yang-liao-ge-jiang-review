# OPEN-14 Bullet物理位置独立核验与事务回滚证据整改报告

基线 HEAD：ebcff20158e505af0427e07fdebc93f879bd9a6a（任务书给定）
载体：reports/S3-STAGE2-STEP5-INTEGRATION-001/project/（隔离工程，正式工程未访问未修改）
证据等级：E1/E2。E3 未启动、未授权；不自宣通过，待 ChatGPT 独立复审。

## 通过标准（施工前冻结，源自任务书验收1-10）
1. Node 坐标不再冒充 Bullet 物理位置（snapshot/restore/hardReset/verifyPhysicsState/syncPosition 全统一）。
2. 独立位置读取路径来源与调用方式明确（3.8.6 源码文件:行）。
3. 生产 BulletPhysicsPort.restoreState() 代码路径被实际测试（仅 DI 隔离 Cocos/Bullet 边界，不覆盖生产函数）。
4. 同步缺失/抛错/hasChangedFlags 无效/同步后仍不一致/读取失败均拒绝成功。
5. F1/F2 直接断言 applyCommand=0、restoreState=0、物理写入不增加、物理状态不变、账本零副作用（noWrite 已落实为真实断言）。
6. 非默认历史账本（qi/q12/递减计数/lastTopHitAt/activeContacts/lastTopHit/已结算木箱）失败后逐项精确恢复。
7. F1-F9 与全量回归继续通过（基线182 -> 本轮199，新增17）。
8. 新增变异（Node冒充/跳过同步核验/hardReset信任同步调用/账本丢lastTopHitAt）均被检出；旧变异抽 rerun（650门控、快照失败仍写入）仍检出。
9. 报告/源码/测试/原始输出一致（15号证据文件）。
10. 正式工程、11项裁决、Q12、FL-02、Reset三分、topHit:null 门禁未修改（diff 文件清单见下）。

## 独立 Bullet 位置读取路径（3.8.6 源码，cocos/cocos-engine tag v3.8.6）
- RigidBody.body 返回 IRigidBody 封装：cocos/physics/framework/components/rigid-body.ts:369。
- impl 为 Bullet 刚体指针 number：cocos/physics/bullet/bullet-rigid-body.ts:123（get impl(){return this._sharedBody.body}）；spec/i-rigid-body.ts:32 impl:any。
- bt 模块：bullet/instantiated.ts 中 export let bt，WASM 加载成功后 bt=instance 且 globalThis.Bullet=bt（initWASM）；ASM 加载路径（initASM）不设置 globalThis.Bullet。因此项目脚本可达路径为 globalThis.Bullet，ASM/未加载时不可达 -> 必须失败关闭（已实现），不得用 Node 坐标替代。
- 读取：bt.CollisionObject_getWorldTransform(impl) -> bt.Transform_getOrigin(transform) -> HEAPF32.subarray(origin/4, origin/4+3)，与引擎内部 bullet-shared-body.ts:402-404 及 bullet-utils.ts bullet2CocosVec3 完全一致。
- 线/角速度：RigidBody.getLinearVelocity/getAngularVelocity 公开 API（rigid-body.ts:559/581），底层 bt.RigidBody_getLinearVelocity(impl)（bullet-rigid-body.ts:203/212），读自 Bullet 刚体。
- 同步：PhysicsSystem.syncSceneToPhysics()（physics-system.ts:452 转发 physicsWorld）；bullet-shared-body.ts:399 仅 node.hasChangedFlags 时写 Bullet transform，无返回值。调用完成不证明同步发生，必须独立读回核验（已实现）。

## 生产适配器整改（BulletPhysicsPort.ts，唯一生产代码文件）
- 新增 readBulletPosition()：bt/impl/函数/HEAPF32 任一不可用或读取抛错/非有限 -> readOk=false 返回 null，绝不回退 Node。
- snapshotState()：位置来自独立 Bullet 读取，失败返回 null（事务层据此零写入）。
- restoreState()：保存恢复前 Bullet 状态（读不到先失败、零写入）-> 写 Node 目标 -> syncSceneToPhysics（缺失/抛错失败）-> 独立读回验证同步确实到达目标（无效同步在此拒绝且不写速度）-> 写线/角速度 -> snapshotState 独立读回逐项比较 -> 任一不一致 false。
- hardReset()：before/after 均 Bullet 读取；syncOk 仅当同步后 Bullet 位置与线/角速度独立核验通过才 true；bt 缺失/同步无效 syncOk=false。
- verifyPhysicsState()：第二参语义改为 Bullet 位置，null 直接 false（旧版 null 会抛 TypeError，红证据在案）。
- syncPosition()：位置缓存只由 Bullet 读取刷新，失败保留上次已验证值且 readOk=false。
- 构造器新增可选 deps 注入缝（{bt,physicsSystem}）仅供 E2 隔离边界；生产调用方不传，运行时解析 globalThis.Bullet + PhysicsSystem.instance。

## 测试整改
- 新增 tests/open14-bullet-independent-e2-test.mjs（17项）：Node≠Bullet 快照读 Bullet、生产 restore 成功、同步缺失/抛错/hasChangedFlags 无效（且断言无效后零速度写入）/同步后仍不一致、bt 缺失/抛错、线/角速度读失败、恢复后速度/角速度不一致、hardReset 成功/无效/缺失、verifyPhysicsState null、非 Motion 拒绝。全程不覆盖生产 restoreState/snapshotState/hardReset。
- tests/open14-rectification-e2-test.mjs：F1-F8 改为非默认历史种子（真实首顶结算 qi38/q12=1/gainCounts{seed:1}/lastTopHitAt=0/activeContacts{seed}/lastTopHit 非空/木箱 settled），失败后逐项精确比对；F1/F2 落实 noWrite：apply/restore 调用计数、writeLog 长度、物理状态、账本全断言；F9 改为生产 BulletPhysicsPort 注入 MotionSystem 的真实 restore 路径（同步无效 -> rollbackOk=false），删除旧手工覆盖 restoreState 的替身；S1 静态断言更新为独立读取+失败关闭。
- tests/step5-fix008/010-e2-test.mjs：仅补边界替身（globalThis.Bullet 堆、rb.body.impl、getAngularVelocity、同步拷贝 Node->堆），断言一字未改。原因：旧替身无 Bullet 位置来源，新契约下 hardReset 必然失败关闭；这是契约适配不是弱化断言，特此明示供复审裁决。

## 红绿与变异（原始输出见15号）
- 基线红：新测试对旧生产代码 17 项中 B1/B2/B6/B7a/B7b/B10a FAIL 且 B11 抛 TypeError，exit=1；整改测试 F9/S1 FAIL（24/26），exit=1。历史账本断言在旧代码即通过，证明账本恢复本身无缺陷、本轮补的是证据强度。
- 整改后绿：全量 15 个测试文件 199 PASS / 0 FAIL（基线182+新增17），逐文件原始输出在15号。
- 变异：MUT-N1 Node冒充、MUT-N2 跳过同步核验（首跑未检出，因终局快照比较兜底；当场强化 B5 速度写入断言后检出，如实记录）、MUT-N3 hardReset 信任同步、MUT-N4 账本丢 lastTopHitAt、MUT-O1 删650门控、MUT-O2 快照失败仍写入，全部 exit=1 检出，恢复后全绿。
- proof_of_work verify.py：PARTIALLY VERIFIED（测试 exit=0；密钥扫描因隔离工程非 git 仓库未跑，如实标注）。

## 修改文件清单（diff 对照施工前备份）
- assets/scripts/d1/BulletPhysicsPort.ts（生产代码）
- tests/open14-bullet-independent-e2-test.mjs（新增）
- tests/open14-rectification-e2-test.mjs
- tests/step5-fix008-e2-test.mjs、tests/step5-fix010-e2-test.mjs（仅边界替身，见上）
- 本报告、15号证据、CURRENT-STATUS.md、构建包 zip/.b64
未修改：ActionManager/MotionCore/PhysicsPort（账本恢复经非默认测试证明无缺陷，无需改）、11项裁决参数、Q12、FL-02、Reset三分、topHit:null、正式工程、场景/Prefab/资源。

## 构建包
open14-implementation-project.zip 位于 reports/S3-STAGE2-STEP5-INTEGRATION-001/，79002 字节，SHA256 2a5be59fb76ac1b2a1b7f7346777f206086923b0aff1be7c74827f3a9833ea9f；仓库内仅 .b64 入仓（zip 二进制不走文本快照通道）。

## 未验证边界（不跨级）
- globalThis.Bullet 在 Creator 3.8.6 编辑器预览/微信构建（WASM 与 ASM 路径）是否实际可达，未实测；若不可达，snapshot/restore/hardReset 将按设计失败关闭（顶撞事务拒绝、Reset 不假成功），E3 探针必须先验证此路径再谈物理回滚成立。
- E2 替身证明的是生产适配器逻辑契约，不是真实 Bullet 运行时状态。E3 须用户另行批准。
- DynamicCube 未分类、有效抵抗外力上下文未接入、顶撞冲量速度未校准，维持原状。
