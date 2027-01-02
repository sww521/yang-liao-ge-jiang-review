# YLJ-WATER-VISUAL-E3-DEFECT-CLOSE-001 任务结果
基线 8895c18dbc9a795e9a8e9d82f253c9b2d236a7ad；原目录 reports/YLJ-WATER-VISUAL-PROTOTYPE-001/；本目录 reports/YLJ-WATER-VISUAL-E3-DEFECT-CLOSE-001/。正式工程/正式资源/冻结V10羊/玩法水位物理零修改。E3 已实测（上一轮），本轮修复后 Creator 复测待用户运行；E4/E5 UNVERIFIED。执行者不自宣通过，ChatGPT 独立复审，用户最终视觉裁决。

## 四项缺陷修复（根因→修复→证据）
1. 云发黑：透明PBR无自发光、Creator光照下发黑。修复：云材质改不透明+自发光0.65，GLB emissiveFactor=[0.65,0.65,0.65] 已核（evidence/logs/glb-material-check.txt）。非运行时染色。
2. 焦散溢出：三样板焦散合并为同一网格，跨样板在背景可见白色条纹；Effect无边缘衰减。修复：导出按样板拆分FX节点（FXC_A/B/C等10节点），脚本按当前样板显隐，Effect加UV边缘smoothstep衰减，强度0.55→0.85保可见性。
3. 瀑布暗玻璃：材质无自发光、粗糙度低。修复：falls基色提亮(0.62,0.90,0.97)+自发光0.12+粗糙度0.9，内芯自发光0.18；GLB emissiveFactor已核。落水池焦散强度提升。
4. 羊可读性：C机位过远、水花0.14小。修复：C机位拉近(13.2,5.2,8.2)，水花尺寸0.27x0.4、alpha255，接触点不变，不遮羊。
## 待验证
Creator复测（用户Windows）：云色、焦散边界、瀑布亮度池焦散、羊占比水花、Profiler五组、customEffect=true、池peak/now。复测前不宣称四项已在Creator通过；离线渲染与GLB核对为E2证据。
## 检察官十条
1逐文件查：脚本/Effect/导出/材质逐项改并核GLB。2证据等级：E2离线与E3待复测分开标。3失败分支：Effect回退日志保留。4失败不被覆盖：E3缺陷原文保留在before-after。5状态传播：模式/样板显隐统一applyFxVisibility。6异常：材质挂载try保留。7测试层级：门禁查真实ZIP内羊哈希与脚本。8参数依据：强度/尺寸为样板候选待裁决。9生命周期：池上限不变。10生产测试同实现：门禁跑交付包本身。
