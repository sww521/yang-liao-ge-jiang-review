# YLJ006-DIAG06-IMPLEMENT-01 实施报告

方案 Commit bd42d14e。未推送、未实测，RUN-END 继续 UNVERIFIED。
基线 GreyboxMain.ts SHA256 50282f4100611e1fdeca2ed76a4181a4c7e06980b84375004f6acd41ea94a675
新 GreyboxMain.ts SHA256 f30a84735bda972e274fc4e0ce896645e0ee3a22529b8e866f10dc02e804b893
ZIP 36690 字节 SHA256 4ea4f0ed3d3e169bb0e2a69f00777b865f064c229d5ae86635cb20558f9cb6c6（23 条目，顶层文件夹）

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
