# Windows 极简操作（已授权实测；只开这个独立工程）

打开 creator-c01-c10-test 文件夹，不要打开正式工程。看到四个脚本即导入成功。点▶后约25秒自动跑完，左上角显示结果，Console出现DONE即结束；截图+本次运行日志发回（见第9步）。

1. 解压 creator-c01-c10-test.zip，得到 creator-c01-c10-test 文件夹。
2. 打开 Cocos Creator 3.8.6，点「打开项目/导入」，选这个文件夹。
3. 等导入完成。左侧 Assets 应能看到 assets/scripts 里有
   CollisionSettlementScene、ABContactDiagnosticScene、DiagLog、SettlementLedger 四个脚本。
4. 确认物理后端：菜单「项目 → 项目设置 → 功能裁剪」，物理选 Bullet。
5. 建场景：Assets 右键 scenes → 新建 → Scene，双击打开。
6. 左侧层级面板右键 → 创建空节点，改名 SettlementRoot。
7. 选中 SettlementRoot，把 CollisionSettlementScene 拖到右侧
   属性面板下方空白处松手。
8. 打开底部 Console 并点「清空」，再点顶部 ▶ 预览（当前场景），不要点场景里的
   东西；自动跑 C01 再跑 C07 六组，约 25 秒。
9. 等 Console 出现 [DONE] 和 [RUN-END] 后截预览画面图。日志每行带
   唯一 runId：只复制本次 [RUN-BEGIN] 到 [RUN-END] 之间的行，存成
   creator-run-<runId>.log 回传；不要把多次运行拼进一个文件，
   不要追加旧文件。末尾的 run summary 是精简摘要，可另存
   creator-run-<runId>-summary.log。
10. 红字报错原样截图回传，不要自己改代码。
11. 本版为内部目标修复版：日志里应能搜到 internalTargetFix=true、clampInternalTarget=0.015、DIAG-HEADER、DIAG-VEL-TIMING、
    DIAG-MAX、DONE 四类行；搜不到说明开的不是诊断版包。
    按第9步只复制本次 RUN-BEGIN..RUN-END，不要全选累积日志。
