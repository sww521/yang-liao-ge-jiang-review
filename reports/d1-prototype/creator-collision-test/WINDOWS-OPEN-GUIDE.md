# Windows 零基础操作（不用改代码）

1. 解压 creator-collision-test.zip，得到 creator-collision-test 文件夹。
2. 打开 Cocos Creator 3.8.6，点「打开项目/导入」，选这个文件夹。
3. 等导入完成。左侧 Assets 面板应能看到 assets/scripts 里有
   CollisionProbeScene 和 DiagLog 两个脚本。
4. 确认物理后端：菜单「项目 → 项目设置 → 功能裁剪」，物理选 Bullet。
5. 建场景：Assets 面板右键 assets → 新建 → 文件夹，改名 scenes
   （已有 scenes 就跳过）；右键 scenes → 新建 → Scene，双击打开。
6. 建节点：左侧层级面板右键 → 创建空节点，改名 ProbeRoot。
7. 挂脚本：选中 ProbeRoot，把 Assets 里的 CollisionProbeScene
   拖到右侧属性面板下方空白处松手。
8. 打开底部 Console 面板，点顶部 ▶ 预览。不要点场景里的东西，
   探针自动跑 C11 再跑 C12，约 10 秒，画面左上角显示结果。
9. 等 Console 出现 [C11C12] DONE 行后，截一张预览画面图，
   并把 Console 全部日志复制保存成文件，一起回传。
10. 常见问题：看不到脚本=导入没完成等一会；红字报错=原样截图回传，
    不要自己改代码；画面没羊=确认第 7 步脚本挂在 ProbeRoot 上。
