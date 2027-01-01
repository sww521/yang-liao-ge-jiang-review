# CLOSE-004 任务结果最终报告
任务 YLJ-A8-PROMO-VISUAL-QUALITY-EVIDENCE-CLOSE-004，基线 HEAD 4316191b013f36ee364aee2f4caa13633383958f，上一包 HEAD 50b9e1fb3949c2776830b981779908da95116f94，生成 2027-01-01T09:31:04+08:00。
本报告随本轮提交入仓；最终 HEAD 以提交回执与 CURRENT-STATUS.md 同步条目为准（报告不能包含自身提交哈希）。
性质：CLOSE-003 复审四项定点整改。未改正式工程/D盘/正式资源/拓扑/路线/机关/玩法/相机/正式主角羊。before 原件未覆盖。

## 四项整改结果
1. 羊参照完整子树排除：导入整子树打标记+导出祖先链排除（src/build_scene.py tag_sheep_reference/is_sheep_reference）。构建日志 SHEEP_REF_TAGGED count=6、EXPORT_EXCLUDED_SHEEP_REF count=6（hero_sheep空物体/Icosphere/SheepRig/HunyuanTrioSheep/Plaque/RedCord）。正反测试 src/test_sheep_exclusion.py 先红后绿 ALL PASS。独立清单 glb_inventory 对节点/网格/材质/贴图名搜索羊残留为空。证据 evidence/export/。
2. 负面测试真实注入与 ZIP 全量门禁：删除环境变量伪造与截断 ZIP 做法。第5项隔离副本破坏 gate 使套件真失败、套件子进程非零、总门禁 --run-negative-suite 读实际退出码失败、恢复后通过。第9项有效可读 ZIP 内把最后一份 scene GLB 替换为修复前旧 GLB，门禁因该条目哈希不一致失败。gate_check 遍历 ZIP 全部 scene-promo-opt.glb 逐一记录路径/字节/哈希并与最终版比较，重复路径/不安全路径/缺失均 FAIL。十项原始日志与总报告 evidence/negative-tests/。
3. 重建差异定位：历史 12396 字节/456 面只出现在 dedup 阶段；按节点计两版同为 154315 面，按 Mesh 计差 456，系 dedup 合并共享球体网格分组非确定。CLOSE-004 两遍干净构建复现同机制（A meshes128/133619面，B meshes126/133379面，按节点同为150659面）。逐阶段统计/哈希 evidence/rebuild/。非字节级复现，如实申报。
4. 非流形边：同脚本复算 before trees1/bushes0/rocks0/far0，CLOSE-003 最终 trees10/bushes0/rocks1/far1（任务书 before 列 trees2/rocks3 与复算不一致，已记录）。阶段归属：Blender导出/weld 焦点0，simplify 产生。顶点分裂修复（几何位置集合哈希不变、面数不变）后全场景非流形 0。逐边 CSV/调查 evidence/topology/。

## 最终资产
- 唯一最终 GLB：assets/final/scene-promo-opt.glb，6231684 字节，SHA256 7067bb3cbda3b2826da40382bc887688ac5b602d98a1020801bd7a17fe043608
- 统计：nodes206 meshes128 primitives128 objects_with_mesh194 materials28 images11；triangles_per_mesh133619，triangles_per_node150659，vertices_per_mesh153715。
- 修复前 GLB：assets/before/scene-a8-opt.glb，5606760 字节，SHA256 fc25d5f06eadf8f886e651246ba2236f92536f0ee837c1a3e19f7d0f8a19198c（未覆盖）。
- 法线双口径：绕序内向率 after trees0.77%/bushes1.12%/rocks0.88%/far1.28%（before 99.55/99.09/99.67/99.83%）；顶点NORMAL反向率 after trees1.44%/bushes0%/rocks0.84%/far2.46%，无缺失/零/NaN。两口径不混用，evidence/normals/。
- Creator ZIP：evidence/creator/A8-CREATOR-E3-TEST-PACKAGE.zip，13335271 字节，SHA256 1f92221e8adece9575a4802b8aac14e456eefe1fd6ae3e8b9601bc9ad71c8208，干净恢复成功，ZIP 内两份 scene GLB 哈希均等于最终版（ZIP-GLB-HASH-CHECK.log）。恢复成功不等于 E3 通过。
- 视觉回归：最终 GLB 本体渲染 6 图 evidence/renders/close004/，树冠/岩石/道具/远景完整、无黑面空洞、起点无羊。
- 技能账本：技能使用账本-A8.md（13 项实际调用+未调用原因）；Gemini 复审原文 evidence/gemini-close004-review.txt。

## 施工中自查修正（如实记录）
- 首轮负测 9/10：第 5 项恢复门禁失败。根因：plain gate 把套件产物（negative-suite-final.log/recovery-hashes.txt/报告 10/10）当必需证据，测试副本基线未生成，检测被污染；且 DETECTED 子串计数把 NOT_DETECTED 误计。修正：plain gate 查资产证据，套件产物与 10/10 在 --run-negative-suite 跑完套件后核验，计数改表格单元格精确匹配。修正后基线门禁先绿，十项 10/10，恢复哈希全对。
- evidence/logs/gate-check.log 排除出 SHA256SUMS.txt：门禁输出日志不能哈希自身（自引用必然不一致）；其余 160 项入 sums 并由门禁逐项核。
- creator-test/README-E3.md 曾残留 CLOSE-003 GLB 字节/哈希，已更新为 CLOSE-004 并重打 Creator ZIP、全量回归。
- CLOSE-003 旧 test09 日志移入 evidence/negative-tests/close003-archive/ 保留备查，不计入本轮十项。

## 状态分级（不跨级、不自宣通过）
- E2：证据齐全待 ChatGPT 独立复审，不自宣通过。
- E3 UNVERIFIED（复审通过后交用户 Windows Creator 3.8.6 实测）；E4 UNVERIFIED；E5 UNVERIFIED（用户判断）。
- 正式工程集成：未授权，不具备条件（须 E3 通过+用户明确授权另行）。

## 残余与未验证
dedup 分组非确定导致干净构建字节/按Mesh面数可变（最终版以入仓哈希为准）；NORMAL 反向率非零；任务书非流形 before 列口径待确认；树冠低模密度、瀑布静态、小羊羔缺失、拓扑/水闸因果 OPEN 等历史残余不变（RESIDUAL-ISSUES.md）。

## 检察官十条核对
1参数来源：route_data 单一数据源、optimize 参数入仓；2生产/测试混入：羊参照已排除且清单证明；3失败假成功：负测真注入、门禁读实际退出码；4门禁无条件放行：无，缺文件/ZIP任一份哈希不符即FAIL；5异常回滚：负测恢复哈希逐项核；6证据原始：日志为真实执行输出；7ZIP/哈希入仓：提交后取回核对；8逐文件逐行：脚本改后红转绿+故障注入；9状态生命周期：E2/E3/E4/E5不跨级；10测试替身层级：负测打真实gate/真实文件/真实子进程，非字符串检查。
