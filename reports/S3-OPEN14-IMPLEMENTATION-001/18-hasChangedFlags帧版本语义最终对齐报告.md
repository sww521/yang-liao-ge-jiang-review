# OPEN-14 Reset回归替身hasChangedFlags帧版本语义最终对齐报告

基线 HEAD：a7ac3a2cd932a4b3548b800b30da9d13eeed311b
范围：仅 tests/step5-fix008-e2-test.mjs、tests/step5-fix010-e2-test.mjs；生产代码零修改（BulletPhysicsPort.ts SHA256 前后均 fdb7297b8ee5150623dcd3bd99ccac853f908140dad9751e64d14ea857de673d），正式工程/冻结/参数/Q12/FL-02/topHit:null 未触碰，E3 未启动。不自宣通过，待 ChatGPT 独立复审。

## 源码依据（Creator 3.8.6，cocos/scene-graph/node.ts）
- :85 let globalFlagChangeVersion = 0（当前帧版本）。
- :1649-1650 节点 _flagChangeVersion / _hasChangedFlags。
- :1999-2001 get hasChangedFlags：_flagChangeVersion === globalFlagChangeVersion ? _hasChangedFlags : 0。
- :2003-2006 set hasChangedFlags：记录当前帧版本并存标记。
- :2947-2949 static resetHasChangedFlags()：globalFlagChangeVersion += 1（帧推进使旧标记自然失效）。
- bullet/bullet-shared-body.ts syncSceneToPhysics 只读标记条件同步，不清零。

## 替身修正（两文件相同语义，diff 见19号）
1. globalThis.__frameVersion 为当前帧版本；root._flagVersion/_flags 为节点标记版本/值，hasChangedFlags getter/setter 按上述源码关系实现。
2. setWorldPosition 经 setter 记录当前帧版本。
3. syncSceneToPhysics 只读标记条件复制，不再同步后清零。
4. 负向路径改真实失效序列：变换已设置、同步前帧版本推进（__advanceFrameOnSync 模拟 resetHasChangedFlags 在 set 与 sync 之间执行）-> 标记失效 -> 未同步 -> Reset 不误报成功、故障锁存、门禁关闭、Bullet 堆不变。
5. 正向：同帧同步后标记仍有效且堆位置正确；随后帧版本推进，旧标记自然失效（FRAME-TOTAL 每文件2项单独统计）。
6. 原有全部断言与上轮 NEW 断言保留（NEW 机制由抑制标记改为帧推进失效，覆盖不减）。

## 红绿/回归/变异（原始输出见19号）
- 红：帧版本断言对上轮清零替身两文件 FRAME-TOTAL 1/2、exit=1（同帧标记被清零）。
- 绿：全量15文件 203项基线全过 + 新增 FRAME 4项 = 207 PASS/0 FAIL。
- 变异：既有六类全检出；标记条件移除、清零重引入、版本检查移除三类替身变异两文件均检出，恢复全绿。
- proof_of_work PARTIALLY VERIFIED（密钥扫描非 git 未跑）。

## 构建包
open14-implementation-project.zip 79897 字节，SHA256 56a3002bd340c4c476ec01f2c6823100b7dd20a4d4d603d9b5caf59e431c7502，仓库仅 .b64 入仓。
