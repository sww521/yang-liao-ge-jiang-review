# 焦散边界修复
基线 8895c18dbc9a795e9a8e9d82f253c9b2d236a7ad；原目录 reports/YLJ-WATER-VISUAL-PROTOTYPE-001/；本目录 reports/YLJ-WATER-VISUAL-E3-DEFECT-CLOSE-001/。正式工程/正式资源/冻结V10羊/玩法水位物理零修改。E3 已实测（上一轮），本轮修复后 Creator 复测待用户运行；E4/E5 UNVERIFIED。执行者不自宣通过，ChatGPT 独立复审，用户最终视觉裁决。

根因：导出按材质合并，A/B/C三样板焦散成同一网格，任一样板机位都能看见其他样板焦散面（B图右上、C图背景斜条纹即跨样板可见）；Effect无边缘衰减，面边缘硬切。
修复：导出join键加入样板字母，FX节点拆为FXC_A/B/C、FXC2_A/B/C、FXW_A/B/C共10节点（GLB节点表已核）；脚本applyFxVisibility按当前样板+模式显隐；Effect frag加UV边缘smoothstep(1.0,0.72)衰减；强度0.55→0.85保留可见性，不靠降到不可见。
对照：evidence/before-after/为E3原始截图；修复后离线图renders/A_front、B_combo、C_close。Creator边界近景待复测。
