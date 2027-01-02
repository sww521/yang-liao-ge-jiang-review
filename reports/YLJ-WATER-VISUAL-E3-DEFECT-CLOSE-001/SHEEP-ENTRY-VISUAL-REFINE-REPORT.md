# 羊入水可读性整改
基线 8895c18dbc9a795e9a8e9d82f253c9b2d236a7ad；原目录 reports/YLJ-WATER-VISUAL-PROTOTYPE-001/；本目录 reports/YLJ-WATER-VISUAL-E3-DEFECT-CLOSE-001/。正式工程/正式资源/冻结V10羊/玩法水位物理零修改。E3 已实测（上一轮），本轮修复后 Creator 复测待用户运行；E4/E5 UNVERIFIED。执行者不自宣通过，ChatGPT 独立复审，用户最终视觉裁决。

根因：C机位(10.5,7.5,11)距羊约11m，羊屏幕占比小；水花面片0.14x0.2、alpha220不明显。
修复（只动隔离样板）：C机位(13.2,5.2,8.2)拉近；水花0.27x0.4、alpha255；触发接触点、池上限12/48/8、V10羊模型与正式相机不变，羊哈希不变（门禁查ZIP内哈希）。水花不遮羊以复测图为准。
