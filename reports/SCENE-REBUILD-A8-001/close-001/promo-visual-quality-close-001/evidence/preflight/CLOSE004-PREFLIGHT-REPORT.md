# CLOSE-004 预检报告
任务 YLJ-A8-PROMO-VISUAL-QUALITY-EVIDENCE-CLOSE-004，生成 2027-01-01T09:30:48+08:00。
基线 HEAD 4316191b013f36ee364aee2f4caa13633383958f（GitHub list_commits 实查 main 头与任务书一致）；上一包 HEAD 50b9e1fb3949c2776830b981779908da95116f94。
施工目录 reports/SCENE-REBUILD-A8-001/close-001/promo-visual-quality-close-001/（隔离，未改正式工程/D盘/正式资源）。

## 实际读取文件（基线版本）
|文件|读取方式|结论|
|---|---|---|
|CURRENT-STATUS.md|GitHub get_file_contents @4316191b，Blob SHA 58418ebb…|CLOSE-003 待独立复审；残余羊贴图/cord 混入、非字节复现、NORMAL 反向非零|
|AGENTS.md（仓库根）|同上，Blob SHA ae0e7cfe…|必读 11 号/总方案/决策/待裁决/详细设计索引；状态分级不跨级|
|reports/review-discipline/审查整改纪律V1.0.md|同上，Blob SHA 4a3b79ba…|完整取证、一次性列完、E2/E3/E4/E5 分开|
|reports/技能与学习调用清单.md|同上，Blob SHA a64f5818…|施工前列技能/工具/16 项学习，打开用上，交付摆明|
|reports/design-bible-v1.1/11_爆款机制…md|同上，Blob SHA ed93da70…|长期必读研究，非冻结非授权；本轮不改玩法/手感|
|FIRST-LEVEL-PRODUCT-V1.0 / DECISIONS / PENDING / DETAILED-DESIGN README+00索引|同上逐个取回|FL-01~04 FROZEN 不触碰；晨钟地标、水闸因果 OPEN 不关闭|
|CLOSE003-TASK-RESULT-FINAL.md|本地包内原件|最终 GLB 7514468 字节/136987 面（按 Mesh 计），羊泄漏已申报|
|技能使用账本-A8.md|本地包内原件|CLOSE-003 13 项，本轮更新|
|FINAL-ASSET-MANIFEST.json / SHA256SUMS.txt|本地包内原件|与 CLOSE-003 最终 GLB 哈希一致|
|src/build_scene.py|本地逐行（export 913-922、import_sheep 838-845）|根因：只查对象名+直接父节点，深层子树漏检|
|src/optimize.sh|本地|weld/simplify0.14,0.01/resize512/prune/dedup|
|src/audit_normals.py / verify_scene.py|本地全文|双口径法线；统计按 Mesh 计（456 差异口径源头）|
|src/negative_tests.py / gate_check.py|本地全文|第5项环境变量伪造、第9项截断 ZIP、ZIP 只查 glbs[0] 属实|
|法线/负测/干净构建/Creator 恢复日志与图片索引|本地 evidence/ 逐项|HunyuanTrioSheep/Plaque/RedCord 在最终 GLB 法线日志中属实|

## 技能选择（打开说明后选定，账本记哈希/时间/用途/输出）
核心：yang-blender-qa-render-check、yang-blender-asset-optimization、yang-blender-export-cocos、myths-systematic-debugging、defect-discovery、myths-tdd-workflow、myths-verification-before-completion、proof_of_work、code-quality-gate、code-review-and-quality。
按需：yang-blender-vegetation（树木非流形涉及植被几何时核对生成来源）、yang-blender-procedural-family（确认程序化几何来源）、yang-blender-uv-texture（顶点分裂须保 UV/顶点色）。
不调用：yang-wechat-performance（本轮不涉及微信运行性能）、game-visuals（几何修复不改变视觉设计，仅回归核对，用 qa-render-check 覆盖）。
工具：Blender 4.2.0、gltf-transform 4.5.1、Python 3.12.3/numpy、GitHub 连接器、Gemini（用户点名复审）。
16 项学习使用：第3项接触AO/第5项风场权重（顶点分裂保属性时核对不丢）、第13项设备分档（包体账：最终 GLB 变小如实记录）相关；其余为玩法/UI/变现/合规，本轮证据收口不适用，不硬凑。未因技能/学习改变冻结设计。

## 四项问题预检结论（先复现后修）
1. 羊子树：hero_sheep 空物体→SheepRig→HunyuanTrioSheep/Plaque/RedCord（+Icosphere），旧过滤必漏。TDD 红测试先行。
2. 负测5/9 与 ZIP glbs[0]：代码实查属实。
3. 456 面：两份 GLB 按节点计同为 154315 面，差异只在 dedup 后按 Mesh 计，逐阶段复现证明。
4. 非流形：Blender 导出/weld 后焦点对象 0，simplify 后 trees10/rocks1/far1，阶段归属明确。
