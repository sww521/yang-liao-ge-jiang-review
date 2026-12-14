# Windows 打开指南（零编程基础）

1. 解压 yang-liao-ge-jiang-level1-greybox.zip，得到同名文件夹。
2. 打开 Cocos Creator 3.8.6，点「打开项目/导入」，选这个文件夹，等导入完成。
3. 左侧资源管理器应看到 assets/scripts/GreyboxMain。
4. 项目设置里确认物理后端是 Bullet（不是 builtin）。
5. 资源管理器右键 assets → 新建 → Scene，命名 Level1RingIsland，双击打开。
6. 左侧层级管理器右键 → 创建空节点，改名 GreyboxRoot。
7. 选中 GreyboxRoot，把 GreyboxMain 拖到右侧属性面板下方空白处松手。
8. 打开底部 Console，清空；点顶部 ▶ 预览。
9. 用 WASD/方向键移动羊，空格跳跃；羊应能在地面/台阶/平台上站立，
   相机跟随。Console 应出现 [YLJ006][RUN-BEGIN] 与 STATE/JUMP/LAND 日志。
10. 截图预览画面 + 复制 Console 全部日志存成 txt，一起回传。
有红字报错原样截图回传，不要自己改代码。
