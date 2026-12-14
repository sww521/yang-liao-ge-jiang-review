# Windows 零基础操作（审查批准实跑后才用；本阶段不要运行）

1. 解压 creator-c01-c10-test.zip，得到 creator-c01-c10-test 文件夹。
2. 打开 Cocos Creator 3.8.6，点「打开项目/导入」，选这个文件夹。
3. 等导入完成。左侧 Assets 应能看到 assets/scripts 里有
   CollisionSettlementScene、DiagLog、SettlementLedger 三个脚本。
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
