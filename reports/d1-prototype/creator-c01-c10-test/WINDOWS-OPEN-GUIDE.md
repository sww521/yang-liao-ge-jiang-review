# Windows 极简操作（已授权实测；只开这个独立工程）

打开 creator-c01-c10-test 文件夹，不要打开正式工程。看到四个脚本即导入成功。点▶后约25秒自动跑完，左上角显示结果，Console出现DONE即结束；截图+全部日志发回。

1. 解压 creator-c01-c10-test.zip，得到 creator-c01-c10-test 文件夹。
2. 打开 Cocos Creator 3.8.6，点「打开项目/导入」，选这个文件夹。
3. 等导入完成。左侧 Assets 应能看到 assets/scripts 里有
   CollisionSettlementScene、ABContactDiagnosticScene、DiagLog、SettlementLedger 四个脚本。
4. 确认物理后端：菜单「项目 → 项目设置 → 功能裁剪」，物理选 Bullet。
5. 建场景：Assets 右键 scenes → 新建 → Scene，双击打开。
6. 左侧层级面板右键 → 创建空节点，改名 SettlementRoot。
7. 选中 SettlementRoot，把 CollisionSettlementScene 拖到右侧
   属性面板下方空白处松手。
8. 打开底部 Console，点顶部 ▶ 预览（当前场景），不要点场景里的
   东西；自动跑 C01 再跑 C07 六组，约 25 秒。
9. 等 Console 出现 [C01C10] DONE 行后，截预览画面图，
   并把 Console 全部日志复制保存成文件，一起回传。
10. 红字报错原样截图回传，不要自己改代码。
11. 本版为内部目标修复版：日志里应能搜到 internalTargetFix=true、clampInternalTarget=0.015、DIAG-HEADER、DIAG-VEL-TIMING、
    DIAG-MAX、DONE 四类行；搜不到说明开的不是诊断版包。
    Console 全选复制存 .txt 回传，不要只截一屏。
