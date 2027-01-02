# 瀑布 Creator 整改
基线 8895c18dbc9a795e9a8e9d82f253c9b2d236a7ad；原目录 reports/YLJ-WATER-VISUAL-PROTOTYPE-001/；本目录 reports/YLJ-WATER-VISUAL-E3-DEFECT-CLOSE-001/。正式工程/正式资源/冻结V10羊/玩法水位物理零修改。E3 已实测（上一轮），本轮修复后 Creator 复测待用户运行；E4/E5 UNVERIFIED。执行者不自宣通过，ChatGPT 独立复审，用户最终视觉裁决。

根因：falls材质基色(0.45,0.80,0.90)、粗糙度0.5、无自发光，Creator实时光照下偏暗玻璃感；池焦散强度0.55偏弱不可见。
修复：基色(0.62,0.90,0.97)、粗糙度0.9、自发光0.12；内芯(0.78,0.95,1.0)自发光0.18 alpha0.5；焦散强度0.85。GLB emissiveFactor falls=[0.236,0.342,0.369]、fallscore=[0.351,0.428,0.45]已核。厚度与三股层次不变。Creator近景/斜侧/落水池待复测，避免过曝以复测图为准。
