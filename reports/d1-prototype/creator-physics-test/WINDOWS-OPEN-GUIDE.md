# Windows 打开说明（零基础，逐步点）
基准 3e50fb37（Review审查提交，非游戏源码Commit）。解压 zip 后得到 creator-physics-test 文件夹，不要改名内文件，不要改代码。
1. 双击桌面 Cocos Creator 3.8.6 图标。点“打开项目/导入”，选中 creator-physics-test 文件夹（里面有 package.json），点打开。等右下角导入进度走完。
2. 左下 Assets 面板应能看到 assets/scripts 下 PhysicsTestScene、DiagLog、StatsCheck 三个脚本。看不到就截图回传，不要新建同名文件。
3. 顶部菜单“项目→项目设置→功能裁剪”，找到“物理系统”，确认选 Bullet。不是 Bullet 就截图停下，不要跑。
4. 建场景（顺序不要乱：先文件夹→再场景→再节点→再挂脚本）：
   4a. 看左下 Assets 面板：点开 assets，应有 scripts 和 scenes 两个文件夹。
   4b. 如果看不到 scenes：在 Assets 面板右键点 assets 文件夹→新建→文件夹（Folder），把新建文件夹改名为 scenes（全小写，不要空格）。改完点空白处确认。
   4c. 右键 scenes 文件夹→新建→Scene（场景），名字默认即可；双击新场景打开。不要手写 .scene/.meta 文件，不要改代码。
5. 左侧 Hierarchy 面板右键→创建空节点，选中它，在右侧 Inspector 顶部改名为 PhysicsTest。
6. 把 Assets 里 PhysicsTestScene 脚本用鼠标拖到 Hierarchy 的 PhysicsTest 节点上松开。DiagLog/StatsCheck 不用拖，代码自动引用。
7. 看底部 Console：有红色报错就全选复制回传，不要改代码；无红字继续。
8. 点顶部中间 ▶ 预览按钮。不要点画面、不要按键，等约40秒，左上角文字显示 done。
9. 回传四样：Creator版本截图、Bullet设置截图、预览画面截图、Console完整日志（点日志区 Ctrl+A Ctrl+C 粘贴）。
已知限制：无现成.scene（不伪造Creator场景文件，必须手动建空场景这一步）；本包未在Windows实测，A-E结果以你回传日志为准，全部UNVERIFIED直到实测。
