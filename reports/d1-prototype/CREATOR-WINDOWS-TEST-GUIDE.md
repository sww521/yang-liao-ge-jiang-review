# Creator Windows 真实测试指南（零基础）

对象：creator-physics-test.zip（30825 字节，SHA256
`829334fe4f57ff0b01f9ef8f875cb873b08df98b261831c55368a1b8eac1c1f5`）。
全程不改代码、不手写 .scene/.meta、不检查源代码。遇到与本指南不符的画面，
截图停下回传，不要自己试着修。状态：本包未在 Windows 实测（UNVERIFIED），
A–E 结果以回传日志为准。

## 准备
1. 把 zip 解压到桌面，得到 creator-physics-test 文件夹。不要改里面任何文件名。
2. 确认电脑装的是 Cocos Creator 3.8.6。版本不对先截图回传，不要打开工程。

## 打开工程
3. 双击桌面 Cocos Creator 图标。点“打开项目/导入”，选中 creator-physics-test
   文件夹（里面有 package.json），点打开。等右下角导入进度走完、转圈消失。
4. 看左下 Assets 面板：点开 assets，应看到 scripts 和 scenes 两个文件夹；
   scripts 里应有 PhysicsTestScene、DiagLog、StatsCheck 三个脚本。
   看不到任何一个，截图回传停下，不要新建同名文件。

## 检查 Bullet 物理后端
5. 顶部菜单“项目 → 项目设置 → 功能裁剪”，找到“物理系统”，确认选的是 Bullet。
6. 是 Bullet：截一张图留存，继续。不是 Bullet 或找不到这一项：截图回传停下，
   不要自己改设置，不要跑预览。

## 建场景、挂脚本（顺序不要乱）
7. 先文件夹：Assets 面板里如果看不到 scenes，右键点 assets 文件夹 →
   新建 → 文件夹（Folder），改名为 scenes（全小写、无空格），点空白处确认。
8. 再场景：右键 scenes 文件夹 → 新建 → Scene（场景），名字默认即可；
   双击新场景打开。
9. 再节点：左侧 Hierarchy 面板右键 → 创建空节点；选中它，在右侧 Inspector
   顶部把名字改成 PhysicsTest。
10. 再挂脚本：把 Assets 里 PhysicsTestScene 脚本用鼠标拖到 Hierarchy 的
    PhysicsTest 节点上松开。DiagLog、StatsCheck 不用拖，代码自动引用。
11. 看底部 Console 面板：有红色报错就全选复制回传停下，不要改代码；
    无红字继续下一步。

## 运行 A–E（自动跑，不用操作）
12. 点顶部中间 ▶ 预览按钮。不要点画面、不要按键、不要拖动。
13. 等约 40 秒，画面左上角文字逐项变化，最后显示 done。自动顺序：
    A 平地+坡面 → B 犟住五情形 → C 木箱 2kg/8kg → D 平台 → E Burst 扫掠。
14. 每项要观察的（只看，不用判断对错）：
    - A：胶囊羊先在平地跑一段停下，再上斜坡、过坡顶、下坡，不穿地不弹飞。
    - B：羊被推五次，正确犟住那次明显被推得近，其余被推得远。
    - C：羊撞木箱、退开、再撞；2kg 箱动得多、8kg 箱动得少。
    - D：平台横移，羊在平台上（下方是坑，掉下去就是没被承载）。
    - E：羊高速冲过一排 5 个薄目标，左上角文字显示结算进度。
15. 显示 done 后不要关预览，先截图，再复制日志（见下）。

## 回传四样（缺一不可，缺项就说缺项）
16. Creator 版本截图（能看到 3.8.6 字样）。
17. Bullet 设置截图（第 5 步那张）。
18. 预览画面截图（done 状态，左上角文字清晰）。
19. Console 完整日志：点底部 Console 日志区，Ctrl+A 全选、Ctrl+C 复制，
    粘贴回传。日志很长是正常的，不要只截最后几行。
20. 如方便再录一段预览全程录屏（手机拍屏幕也可以）。

## 常见错误与恢复
- 打开工程后 Assets 是空的：多半选错文件夹（选到了 zip 或上一层）。
  关掉 Creator，重新按第 3 步选 creator-physics-test 文件夹本身。
- 拖脚本没反应：确认拖的是 PhysicsTestScene、落点是 Hierarchy 里的
  PhysicsTest 节点；拖到画面中央无效。
- 点 ▶ 后画面全黑/无文字：等 10 秒；仍无，截图+复制 Console 回传，不要重跑多次。
- Console 红字：不要改代码、不要删文件，复制红字全文回传。
- 预览中途卡住不动超过 2 分钟：截图+复制当时 Console 回传，说明卡在哪一项。
- 不小心改了文件名或设置：关掉不保存，删掉解压文件夹，重新解压 zip 从头来。

## 判定口径
脚本左上角与日志里的 PASS 只是候选；最终由 ChatGPT 审查日志+截图后认定。
Node 测试 90 项通过只是逻辑证据（NODE-TESTED），不代替本次 Creator 实测。
