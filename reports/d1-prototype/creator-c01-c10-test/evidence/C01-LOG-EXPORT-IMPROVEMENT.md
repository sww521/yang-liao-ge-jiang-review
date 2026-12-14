# C01 日志导出改进（2026-12-14，依据 Commit c3afdaf9）

只改日志导出/整理，未改游戏玩法、物理算法、限位参数
（CLAMP_GAP=0.02、CLAMP_INTERNAL_TARGET=0.015 不变）、C01 验收
条件、C07 容差；正式工程与 C11/C12 未碰。五次实测证据与
C01 UNVERIFIED / C07 DATA-ONLY 判定不变，未重跑。

## 问题根因

1. 固定 runId（C01-DIAG-2026-12-14-01 / C01-AB-2026-12-14-02），
   多次运行无法区分。
2. finish()/flush() 把全部日志行再整段打印一遍，Console 内每行
   出现两次。
3. 操作指南要求 Console 全选复制且运行前不清屏，后一份导出
   包含前面所有运行，最大 9030682 字节。

## 新机制

- 每次预览启动新建 DiagLog/AB 组件，生成唯一 runId
  `C01C10-YYYYMMDD-HHmmss-xxxx`（AB 为 `C01AB-...`，xxxx 随机十六进制），
  每行日志带 `runId=`，以 `[RUN-BEGIN]`/`[RUN-END]` 界定本次运行，
  DONE 行在界内。
- 原始日志：只复制本次 RUN-BEGIN..RUN-END，存
  `creator-run-<runId>.log`，一次运行一个文件，禁止追加/合并。
  运行前先清空 Console。
- 精简摘要：结束时只打印 summary（VERDICT/DONE/DIAG-MAX 等关键行），
  另存 `creator-run-<runId>-summary.log`；不再整段重打全部行。
- 汇总表：每行一次运行，记 runId、原始文件名、SHA-256、大小、
  关键判定（见下表格式，今后沿用）。
- 完整性校验：`sha256sum creator-run-<runId>.log` 与汇总表比对；
  文件内首行 RUN-BEGIN、末行 RUN-END 且 runId 全程一致、无其他
  runId 混入，即为单次完整原始证据。原始日志不轮转、不清理。

## 新旧对照

| 项 | 旧 | 新 |
|---|---|---|
| runId | 固定常量 | 每次启动唯一（时间+随机） |
| 行标识 | 无/固定 | 每行 runId= |
| 结束输出 | 全量重打一遍 | 仅精简 summary |
| 导出方式 | Console 全选累积 | 清屏后只取 RUN-BEGIN..RUN-END |
| 文件名 | 任意 .txt | creator-run-<runId>.log / -summary.log |

## 本次五次实测独立索引（历史证据，原样保留不覆盖）

五次运行在旧机制下累积导出，去重后 5 次 DONE，结果见
C01-REPEAT-RUNS-SUMMARY.md（5/5 scriptGeomMaxIntrusion=0.0151≤0.020，
firstExceed=-1，sustained=true，C01 UNVERIFIED，C07 DATA-ONLY）。
原始文件（Review evidence/，累积包含关系如实标注）：

| 文件 | 大小(字节) | SHA-256 | 含运行 |
|---|---|---|---|
| creator-fix-run-2026-12-14.log | 1806977 | 68e17ffea11510d029b59b3082d741e282adf22e25319f8077cb44797748d989 | 第1次 |
| creator-fix-run2-2026-12-14.log | 3612776 | 3b3999ee650d26e999f543f0c85fcfe7880e76294cfec9371b7e945edef642ef | 第1-2次累积 |
| creator-fix-run3-2026-12-14.log | 7225508 | d0ac28799eb146dacc3dc16ba0a060a906183aeaa9eca9e3110cd2e6552b3448 | 第1-4次累积 |
| creator-fix-run4-2026-12-14.log | 9030682 | ade4c830c2f4cc3e2120818863a3bbe2998a8b7b5620b9729352a6e2bb553d3b | 第1-5次累积 |

校验：对上表文件跑 sha256sum 应与表内一致；五次判定以
C01-REPEAT-RUNS-SUMMARY.md 为准，本轮未改动。

## 修改文件

- assets/scripts/DiagLog.ts：唯一 runId、RUN-BEGIN/END、summaryText。
- assets/scripts/CollisionSettlementScene.ts：diag runId 改用
  this.diag.runId；finish 只打 summary（逻辑/参数未改）。
- assets/scripts/ABContactDiagnosticScene.ts：唯一 runId、RUN-BEGIN、
  flush 只打 summary。
- WINDOWS-OPEN-GUIDE.md / DIAGNOSTIC-GUIDE.md：清屏+单次导出步骤。
- 本文件（证据说明，不在 ZIP 内）。

状态：已静态检查、Node 测试见打包自查；Creator 未运行（本轮
不要求重跑），新导出格式待下次实测自然验证。
