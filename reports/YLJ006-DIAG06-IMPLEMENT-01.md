# YLJ006-DIAG06-IMPLEMENT-01 实施报告

方案 Commit bd42d14e。当前交付基线 Commit d3fb891a（第二轮静态审查
修复轮，未实测，RUN-END 继续 UNVERIFIED，暂停等重新审查）。
原始基线 GreyboxMain.ts SHA256 50282f4100611e1fdeca2ed76a4181a4c7e06980b84375004f6acd41ea94a675
当前 GreyboxMain.ts SHA256 43a75f21084c0c46c7c382d857bdeaab54ec95d4251d7b9cfb3c27d8eaca9494
当前 ZIP 38933 字节 SHA256 40ec9e20ad3be843c7faa835dcb87287b98b4d89fbc5d1f8bc2a97712c4c5908（23 条目，顶层文件夹）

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
