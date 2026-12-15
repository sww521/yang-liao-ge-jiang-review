# YLJ006-DIAG06-IMPLEMENT-01 实施报告

方案 Commit bd42d14e。当前最终 Commit 22d91398，状态：已推送、
未 Creator 实测、RUN-END 继续 UNVERIFIED，暂停等 ChatGPT 独立复审。
原始基线 GreyboxMain.ts SHA256 50282f4100611e1fdeca2ed76a4181a4c7e06980b84375004f6acd41ea94a675
当前最终 GreyboxMain.ts SHA256 a8e245929d492b01a4a21b7615210962a496b6fb2f6352cfab582cde39361c6b
当前最终 ZIP 39748 字节 SHA256 636d86f98f81c483c11f401a977ca59a49cea6e60f7c9959fec7d89fcdb1b18e（23 条目，顶层文件夹）

## 修改清单
- assets/scripts/GreyboxMain.ts：移除旧 STORAGE-PROBE 与方案B
  （单键 YLJ006_RUN_END_RECORD、判重、读后清理）；新增 DIAG06 诊断段；
  onKeyDown 增加 M 键手动触发。B-A angularFactor(0,0,0)、物理、场景、
  移动跳跃未改。
- WINDOWS-OPEN-GUIDE.md 第11节 M0-M4 操作；evidence/DIAG06-IMPLEMENT.md；
  PACKAGE-DELIVERY-CHECK 目录树；SHA256SUMS 重生成全 OK。

## 实现对应
- runId 秒级+4位十六进制后缀，启动时与双槽索引查重、冲突重生成并记录。
- 独立事件键 START/MANUAL_ATTEMPT/MANUAL_RESULT/DISABLE_ATTEMPT/
  DISABLE_RESULT/DESTROY_ATTEMPT/DESTROY_RESULT/READBACK，每键只写一次
  （diagDone 防重复段），诊断期不清理（无 removeItem）。
- onDisable/onDestroy 分开记录不判重不覆盖，各自 CALLBACK_ENTER+RUN-END 日志。
- 段顺序 ATTEMPT（enteredAt）→立即读回比对→RESULT；五态
  no_attempt_evidence（下一轮观测）/attempted_unknown/
  write_error_persisted/write_ok_readback_ok/write_ok_readback_mismatch。
  RESULT 写失败时下一轮观测 attempted_unknown，不伪装已保存失败。
- 双槽索引 YLJ006_DIAG06_INDEX_0/1，gen 交替槽（gen%2），上限20轮；
  checksum 规范串 DIAG06IDX1|gen=|n=|长度:runId，FNV-1a32，8位小写hex；
  同gen内容不一致判 conflict 不追加、不任意选择；损坏槽原样输出。
- START 先写、索引后追加；下一轮先 READBACK-RAW 原样输出全部事件键，
  再 READBACK-JUDGE 逐轮判定，START 缺失单列 RECORD-MISSING，
  损坏/键名不一致单列 CORRUPT。
- M0 只证明普通运行状态记录链，日志与指南明示不证明停止时回调可执行。

## 测试（E2 本地，未 Creator 实测）
node test-diag06.js exit=0：TypeScript transpile 语法无诊断；
checksum 向量 gen0空=d9a7f0fe、gen1单runId=0803b8d4；
五态/键名/旧探针移除/B-A 静态断言；状态推导三例。
sha256sum -c SHA256SUMS.txt 15 文件全 OK。Review 副本与本地 cmp 一致。

## 回退
恢复基线 GreyboxMain.ts（SHA 50282f41…）并重打包；诊断键留在
localStorage 不影响游戏，清理须另行授权。

## 边界
未改 YLJ-001/002/003、C11/C12、D1、正式工程；未生成扩展；
探针05未动。交付后暂停，等 ChatGPT 审查代码再由用户实测 M0-M4。

## 静态审查修复轮（基线 d617f42，已推至 d3fb891a，未实测）
审查结论暂不通过三项已修复，仅 YLJ-006 灰盒：
1. 异常隔离：onLoad diagStart 独立 try/catch 不阻断初始化；
   onDisable/onDestroy 诊断独立 try/catch，onDestroy 解绑 finally 保证；
   M 键先记状态、诊断独立 try/catch。B-A/物理/玩法未改。
2. 读取分类：槽 status valid/empty/read_error/corrupt（空串=corrupt，
   仅 null/undefined=empty）；索引新增 read_error 状态不冒充 empty；
   conflict/read_error/unusable 不追加不覆盖旧索引；
   事件读回 present/missing/read_error/corrupt，读取不完整判
   undetermined_read_incomplete，不伪装五态/no_attempt_evidence。
3. 指南：删旧存储探针与旧方案 B 步骤；第8步 RUN-END 0/1/2 条
   原样保留不判通过；DIAG06 M0-M4 统一为第9步。
新 GreyboxMain.ts SHA256 23b0bd066061d4cf44ae366f173029ec8ccac966785bdb5a23b2a518dd2bc563
ZIP 38359 字节 SHA256 08195c09da7417728b160948b6d460151a2b57f325b9c04addb8675b4225bc06（23 条目）
测试：node test-diag06-fix.js 故障注入断言 10 组 ALL PASS exit=0
（转译语法、槽/索引分类、不覆盖、读回判定、onLoad/生命周期/M键隔离、正常往返）；
旧 test-diag06.js exit=0；SHA256SUMS 16 文件全 OK，解压复核全 OK。
未改正式工程/探针05/场景/Prefab/模型/材质/物理；未清 localStorage；
未 Creator 实测，RUN-END 继续 UNVERIFIED。暂停等重新审查。

## 第二轮静态审查修复（基线 d3fb891a，未实测）
1. 即时读回异常分类：diagSegment 中 ATTEMPT setItem 成功后 getItem
   抛异常，状态改为独立无法判定 write_ok_readback_unavailable，
   不归入 write_ok_readback_mismatch、不伪装五态任一种，error 保留
   原始读取异常（read_error:<异常>），SEGMENT 日志同步；下一轮
   diagDeriveState 原样识别该状态。内容真不一致仍 mismatch，
   读回一致仍 ok。
2. 交付元数据统一：本报告顶部 GreyboxMain.ts SHA256、ZIP 字节/
   SHA256 已更新为当前实际交付文件（见顶部），删除过期顶部描述；
   本报告、evidence/DIAG06-IMPLEMENT.md、SHA256SUMS（16 文件全 OK）、
   实际 ZIP 互核一致。
测试：node test-diag06-fix.js 新增 readback-unavailable 故障注入组
（读回抛错=unavailable 且保留异常、下一轮识别、真不一致=mismatch、
一致=ok）ALL PASS exit=0；旧 test-diag06.js exit=0；
SHA256SUMS 16 文件全 OK，ZIP 解压复核全 OK。
未改正式工程/探针05/场景/Prefab/模型/材质/物理；未清 localStorage；
未 Creator 实测，RUN-END 继续 UNVERIFIED。暂停等重新审查。

## 第三轮静态审查修复（基线最终 Commit a34f810e，未实测）
1. 双槽索引损坏槽覆盖修复：diagReadIndex 任一槽 corrupt 即判
   state=corrupt 不可追加（valid+corrupt 不再判 ok；旧 unusable
   并入 corrupt）；安全追加条件仅 state=ok（valid+valid/empty）或
   empty（双槽真不存在），diagStart 以 appendable 显式判定；
   conflict/corrupt/read_error 一律不追加、不覆盖、不清理、不重写
   任一槽，两槽 raw/status/error 原样保留并在 READBACK-INDEX 输出；
   corrupt 时有效槽 runIds 仅供读回枚举与 runId 查重。代码注释与
   evidence 状态说明同步更新。
2. 交付元数据彻底统一：本报告顶部基线改为 a34f810e（d3fb891a 仅
   保留为历史轮次记录，不再作当前基线）；当前 GreyboxMain.ts
   SHA256、ZIP 字节/SHA256 按本次实际文件重算（见顶部，未复制
   上一版哈希）；SHA256SUMS 内外重生成（16 文件），清单哈希对应
   ZIP 内实际文件；报告、evidence/DIAG06-IMPLEMENT.md、SHA256SUMS、
   ZIP 互核一致。
测试：node test-diag06-fix.js 新增故障注入组 valid+corrupt（valid
gen2 槽0、corrupt 槽1，朴素追加 gen3%2 将覆盖槽1）、corrupt+empty、
valid+read_error、corrupt+corrupt、conflict，断言 diagStart 后双槽
逐字节不变、START 孤立记录写入、INDEX-NOT-APPENDED、无 INDEX-WRITE、
corrupt raw/status 日志保留，11 组 ALL PASS exit=0；
旧 test-diag06.js exit=0；SHA256SUMS 16 文件全 OK；
ZIP 解压复核 SHA256SUMS 16/16 OK，解压目录与工程 diff IDENTICAL。
未改 YLJ-001/002/003、C11/C12、D1、正式工程、探针05、场景/Prefab/
模型/材质/物理参数/玩法逻辑；未清 localStorage；未 Creator 实测，
RUN-END 继续 UNVERIFIED。暂停等 ChatGPT 独立复审，不自行安排实测。

## 第四轮静态审查修复（当前最终 Commit 22d91398，已推送，未 Creator 实测）
本轮只修交付元数据：报告顶部当前最终 Commit 改为 22d91398（已推送、
未 Creator 实测、RUN-END 继续 UNVERIFIED）；当前 GreyboxMain.ts
SHA256 a8e245929d492b01a4a21b7615210962a496b6fb2f6352cfab582cde39361c6b
按实际文件重算；当前 ZIP 39748 字节、SHA256
636d86f98f81c483c11f401a977ca59a49cea6e60f7c9959fec7d89fcdb1b18e 按实际
文件重算；SHA256SUMS 内外重生成 16 文件全 OK，清单哈希对应 ZIP 内
实际文件；ZIP 解压复核 SHA256SUMS 16/16 OK，解压目录与交付工程
diff IDENTICAL。历史轮次哈希（23b0bd06…、08195c09…等）仅为历史版本
记录，不是当前哈希。本轮没有修改诊断代码和游戏逻辑，未改双槽索引、
物理参数、正式工程、探针05，未启动 Creator，未清理 localStorage。
