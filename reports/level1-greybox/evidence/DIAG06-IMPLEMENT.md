# YLJ006-DIAG06-IMPLEMENT-01 实施说明
方案 bd42d14e。仅改 GreyboxMain.ts 诊断段与本指南/证据。
基线 GreyboxMain.ts SHA256 50282f4100611e1fdeca2ed76a4181a4c7e06980b84375004f6acd41ea94a675
旧探针（STORAGE-PROBE/方案B单键判重清理）已移除，B-A/物理/场景未改。
键：YLJ006_DIAG06_INDEX_0/1 双槽；每轮 START/MANUAL_ATTEMPT/MANUAL_RESULT/
DISABLE_ATTEMPT/DISABLE_RESULT/DESTROY_ATTEMPT/DESTROY_RESULT/READBACK 独立键只写一次。
段顺序 ATTEMPT→立即读回→RESULT；五态见方案。M键=M0手动触发。
下一轮先原样输出 READBACK-RAW 再判定，不清理。回退：恢复基线 GreyboxMain.ts。
未实测，RUN-END 继续 UNVERIFIED。

## 静态审查修复轮（基线 Commit d617f42，未实测）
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
