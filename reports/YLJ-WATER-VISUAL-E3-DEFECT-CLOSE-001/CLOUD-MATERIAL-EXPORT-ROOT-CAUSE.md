# 云材质导出根因
基线 8895c18dbc9a795e9a8e9d82f253c9b2d236a7ad；原目录 reports/YLJ-WATER-VISUAL-PROTOTYPE-001/；本目录 reports/YLJ-WATER-VISUAL-E3-DEFECT-CLOSE-001/。正式工程/正式资源/冻结V10羊/玩法水位物理零修改。E3 已实测（上一轮），本轮修复后 Creator 复测待用户运行；E4/E5 UNVERIFIED。执行者不自宣通过，ChatGPT 独立复审，用户最终视觉裁决。

根因：云材质为白色透明PBR（alpha0.92、粗糙度1、无自发光），Blender Cycles离线渲染显白，Creator实时光照+透明排序下发黑灰。Base Color本身未丢失（GLB baseColorFactor白色），问题在无自发光的透明材质在Creator的实际表现。
修复：材质层改不透明+Emission 0.9（Blender Principled Emission→glTF emissiveFactor），非运行时染色。核对：新GLB cloud emissiveFactor=[0.65,0.65,0.65]、无alphaMode（evidence/logs/glb-material-check.txt）。Creator真实云色待用户复测确认。
