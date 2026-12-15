# YLJ006-DIAG06-IMPLEMENT-01 实施说明
方案 bd42d14e。仅改 GreyboxMain.ts 诊断段与本指南/证据。
基线 GreyboxMain.ts SHA256 50282f4100611e1fdeca2ed76a4181a4c7e06980b84375004f6acd41ea94a675
旧探针（STORAGE-PROBE/方案B单键判重清理）已移除，B-A/物理/场景未改。
键：YLJ006_DIAG06_INDEX_0/1 双槽；每轮 START/MANUAL_ATTEMPT/MANUAL_RESULT/
DISABLE_ATTEMPT/DISABLE_RESULT/DESTROY_ATTEMPT/DESTROY_RESULT/READBACK 独立键只写一次。
段顺序 ATTEMPT→立即读回→RESULT；五态见方案。M键=M0手动触发。
下一轮先原样输出 READBACK-RAW 再判定，不清理。回退：恢复基线 GreyboxMain.ts。
未实测，RUN-END 继续 UNVERIFIED。

## 静态审查修复轮（基线 Commit d617f42，已推至 d3fb891a，未实测）
1. 异常隔离：onLoad 中 diagStart 独立 try/catch，不阻断物理/建世界/输入注册；
   onDisable/onDestroy 诊断独立 try/catch，onDestroy 输入解绑在 finally 保证执行；
   M 键先记按键状态再触发诊断且独立 try/catch。B-A/物理/玩法未改。
2. 读取分类：索引槽 status=valid/empty（键真不存在）/read_error（getItem 抛错）/
   corrupt（空串/解析失败/字段或 checksum 无效）；diagReadIndex 新增 read_error
   状态，读取异常不再当 empty；conflict/read_error/unusable 时不追加、不覆盖
   旧索引（INDEX-NOT-APPENDED）。事件键读回区分 present/missing/read_error/
   corrupt，任一 read_error/corrupt 判 undetermined_read_incomplete，
   不伪装五态、不用 no_attempt_evidence 掩盖读取失败。
3. 指南清理：删除旧存储探针/旧方案 B 步骤，第8步 RUN-END 改为 0/1/2 条
   原样保留不判通过，统一 DIAG06 M0-M4 为第9步。
验证：node 故障注入断言（隔离/分类/不覆盖/读回判定）exit=0；未 Creator 实测，
RUN-END 继续 UNVERIFIED。

## 第二轮静态审查修复（基线 Commit d3fb891a，未实测）
1. 即时读回异常分类：diagSegment 中 ATTEMPT setItem 成功后 getItem
   抛异常，状态改为独立无法判定 write_ok_readback_unavailable，
   不归入 write_ok_readback_mismatch、不伪装五态任一种，error 保留
   原始读取异常（read_error:<异常>）；下一轮 diagDeriveState 原样
   识别该状态。内容真不一致仍 mismatch，读回一致仍 ok。
2. 交付元数据统一：实施报告顶部 GreyboxMain.ts SHA256、ZIP 字节/
   SHA256 与当前实际交付文件一致，删除过期“未推送”顶部描述；
   报告、本文、SHA256SUMS、ZIP 互核一致。
验证：node test-diag06-fix.js 新增 readback-unavailable 故障注入组
ALL PASS exit=0；旧 test-diag06.js exit=0；未 Creator 实测，
RUN-END 继续 UNVERIFIED。

## 第三轮静态审查修复（基线最终 Commit a34f810e，未实测）
1. 双槽索引损坏槽保护：diagReadIndex 任一槽 corrupt 即判 state=corrupt
   不可追加（valid+corrupt 不再判 ok，旧 unusable 状态并入 corrupt）；
   安全追加条件仅 state=ok（valid+valid/empty）或 empty（双槽真不存在）；
   conflict/corrupt/read_error 一律不追加、不覆盖、不清理、不重写任一槽，
   两槽 raw/status/error 原样保留并在 READBACK-INDEX 输出；corrupt 时
   有效槽 runIds 仅供读回枚举与 runId 查重，不作追加依据。
2. 交付元数据统一：实施报告顶部基线改为 a34f810e，GreyboxMain.ts
   SHA256、ZIP 字节/SHA256 按本次实际文件重算，SHA256SUMS 内外重生成；
   报告、本文、SHA256SUMS、ZIP 互核一致（数值见实施报告顶部，
   本文在 ZIP 内不自引 ZIP 哈希）。
验证：node test-diag06-fix.js 新增 valid+corrupt/corrupt+empty/
valid+read_error/corrupt+corrupt 故障注入，断言双槽逐字节不变、
INDEX-NOT-APPENDED、无 INDEX-WRITE，ALL PASS exit=0；
旧 test-diag06.js exit=0；未 Creator 实测，RUN-END 继续 UNVERIFIED。

## 第四轮静态审查修复（当前最终 Commit 22d91398，已推送，未 Creator 实测）
本轮只修交付元数据，未修改双槽索引、诊断逻辑、物理参数、玩法逻辑。
实施报告顶部已写当前最终 Commit 22d91398、已推送、未 Creator 实测、
RUN-END 继续 UNVERIFIED；GreyboxMain.ts SHA256、ZIP 字节/SHA256 按
当前实际文件重算（数值见实施报告顶部）；SHA256SUMS 内外重生成，
清单哈希对应 ZIP 内实际文件；ZIP 解压后全部文件与交付工程逐一一致。
历史轮次哈希仅为历史版本记录，不是当前哈希。
