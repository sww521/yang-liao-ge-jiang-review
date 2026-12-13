# Windows 端最小操作清单（D1-PROTOTYPE-03，零编程基础版）

本机 Linux 无 Cocos Creator 3.8.6（官方无 Linux 版），以下须在用户 Windows 上做。
每步做完截图或复制控制台日志回传；不要手写 .scene/.meta，场景在编辑器里建。

1. 打开 Cocos Creator 3.8.6 → 新建空项目，命名 `yang-liao-ge-jiang-d1-prototype`，不要打开旧沙盒/正式工程/v1.1.4。
2. 项目设置里确认物理后端选 Bullet（Physics 模块），截图设置页回传。
3. 把 `d1-core.ts` 和 `creator-adapter/D1CreatorAdapter.ts` 拖进编辑器 Assets 面板（保持相对位置：适配层在 creator-adapter 文件夹内）。等编辑器编译完，控制台有红色报错就整段复制回传，不要自己改代码。
4. 新建场景：Hierarchy 里建地面（Plane）、羊占位（Cube 改名 Sheep）、木箱（Cube 改名 box8，加 RigidBody 组件 Type 选 DYNAMIC、加 BoxCollider）、Canvas 下建左摇杆底图（改名 JoyBase）和右三按钮（BtnJump/BtnBurst/BtnBrace）、一个 Label 调试文字。
5. 选中挂适配层脚本的节点，在 Inspector 里把 Sheep/JoyBase/三按钮/Label/木箱逐个拖到对应属性框。截图 Inspector 回传。
6. UI 命中探针：点顶部 ▶ 预览，分别点屏幕空白处（应无反应）、摇杆区域拖动（羊应移动）、三按钮。录屏或截图回传；若点空白羊也动，说明 UI 坐标口径不对，停下回传日志。
7. 多点探针：左手按住摇杆移动的同时右手点跳跃/犟住，确认互不干扰；松开一只手另一只仍有效。录屏回传。
8. 物理探针：羊顶木箱看木箱是否被推动、调试 Label 的 qi/cooldown 是否变化；控制台 `[D1]` 开头日志整段复制回传。
9. 爆发扫掠探针：犟气满后点爆发（测试注入不在正式包内，如需满气先回传说明，不要改代码），复制控制台 `sweep raw` 的 distance 与 computedTravel 两列数值回传，用于核对排序口径。
10. 失焦探针：预览中切走窗口再切回，确认羊不自动移动/犟住。录屏或文字说明回传。
11. 回传材料清单：Creator 版本截图、Bullet 设置截图、Inspector 截图、控制台完整日志、预览录屏。缺哪项标哪项，不要补造。
