# 性能对照
基线 8895c18dbc9a795e9a8e9d82f253c9b2d236a7ad；原目录 reports/YLJ-WATER-VISUAL-PROTOTYPE-001/；本目录 reports/YLJ-WATER-VISUAL-E3-DEFECT-CLOSE-001/。正式工程/正式资源/冻结V10羊/玩法水位物理零修改。E3 已实测（上一轮），本轮修复后 Creator 复测待用户运行；E4/E5 UNVERIFIED。执行者不自宣通过，ChatGPT 独立复审，用户最终视觉裁决。

旧估算（节点计数口径，保留不混用）：组合DrawCall估算55、三角增量3824。
Creator实测（上一轮）：A22DC/61544Tri/2.14ms，B20/74964/1.67ms，C15/71412/1.67ms，C基线12/69740/1.56ms，贴图内存39.95M，FPS59预览上限。
本轮变化：FX节点拆分+7节点，预计DrawCall小幅上升（每样板只显隐本样板FX，实际同屏增量约+2）；新GLB 1959080字节。复测实测值回来后追加，不预填。
