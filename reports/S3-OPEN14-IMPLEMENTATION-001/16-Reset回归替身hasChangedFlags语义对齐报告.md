# OPEN-14 既有Reset回归测试Bullet同步替身语义对齐整改报告

基线 HEAD：be77a4054bf0e693bf741248a8a186a8e8f1c0d1
范围：仅 tests/step5-fix008-e2-test.mjs、tests/step5-fix010-e2-test.mjs（隔离工程内）；生产代码零修改（BulletPhysicsPort.ts SHA256 施工前后均为 fdb7297b8ee5150623dcd3bd99ccac853f908140dad9751e64d14ea857de673d），正式工程/冻结规则/参数/Q12/FL-02/topHit:null 未触碰。E3 未启动。不自宣通过，待 ChatGPT 独立复审。

## 语义依据（3.8.6 源码）
- bullet/bullet-shared-body.ts syncSceneToPhysics：仅 node.hasChangedFlags 非零时把 Node 世界位置/旋转写入 Bullet transform，标记不成立不复制。
- scene-graph/node.ts:1999-2005 hasChangedFlags 为变换改变标记（版本化，帧间由 globalFlagChangeVersion 失效）；变换 setter 置位。
- 替身建模：root.hasChangedFlags 状态；setWorldPosition 置位（__suppressFlag 模拟标记未成立/已被消费）；sync 仅标记成立时复制 Node->Bullet 堆并清除标记（引擎靠版本滚动失效，替身在同步消费后清零建模同一可观测语义，特此明示差异）。

## 修改（两文件同构，diff 见17号证据）
1. cc 替身 syncSceneToPhysics 改条件同步：hasChangedFlags 成立才复制并清零，否则不复制（fix010 保留 __syncCalls/__syncFail 故障注入）。
2. root 增加 hasChangedFlags 与 setWorldPosition 置位语义。
3. 新增断言（单独计数 NEW-TOTAL，每文件2项）：标记抑制+Bullet 位置偏离时 Reset 不误报成功、physicsFault 保持、输入门禁 ready=false、Bullet 堆不变；标记恢复后 Reset 成功、门禁打开、标记被消费清零。
4. 原有断言全部保留（fix008 原4项、fix010 原12项，文字与条件未改）。

## 红绿与回归（原始输出见17号）
- 红：新断言对基线无条件同步替身两文件均 NEW-TOTAL 0/2、exit=1（无条件同步把无效同步假阳性为恢复成功）。
- 绿：两文件原断言+新断言全过；全量15文件 199项原基线全过 + 新增4项单独统计（NEW-TOTAL 2/2 x2），合计203 PASS/0 FAIL。
- 变异：既有六类（N1 Node冒充/N2跳过同步核验/N3 hardReset信任同步/N4账本丢lastTopHitAt/O1删650门控/O2快照失败仍写入）复测全 exit=1 检出、恢复全绿；另加标记条件移除变异两文件均检出。
- proof_of_work：PARTIALLY VERIFIED（测试 exit=0，密钥扫描非 git 未跑）。

## 构建包
open14-implementation-project.zip（reports/S3-STAGE2-STEP5-INTEGRATION-001/）79488 字节，SHA256 491d08b935d9cb99fa3d00c66df1b7b3b5381862c4f8071a13dd747a4835f717，仓库仅 .b64 入仓。
