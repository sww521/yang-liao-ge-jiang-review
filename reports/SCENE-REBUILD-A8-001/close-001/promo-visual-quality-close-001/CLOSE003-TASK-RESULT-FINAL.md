# CLOSE-003 任务结果最终报告
任务 YLJ-A8-PROMO-VISUAL-QUALITY-EVIDENCE-CLOSE-003，基线 HEAD 4a73f60697c56bf5940fba5468bf84c56ceda582，生成 2027-01-01T01:30:18+08:00。
本报告随本轮提交入仓；最终 HEAD 以提交回执与 CURRENT-STATUS.md 同步条目为准（报告不能包含自身提交哈希）。

## 逐项回答
- 本轮修改了什么：只补证据与可复现性。补 route_data.json+8 props+贴图+羊参照入 assets/source；修复前后 GLB 原件入 assets/before|final；重写 audit_normals.py 双口径、verify_scene.py 统一统计、negative_tests.py 十项真注入、新增 gate_check.py fail-closed 门禁；补视觉图入 evidence/renders；重建 Creator ZIP 并给哈希/恢复/引用核验；技能账本与 ART 报告对齐（删除 still-qa/generated_video_reference_fidelity 虚假已使用）；预检报告补全；状态同步。未改正式工程/拓扑/路线/机关/玩法/碰撞/相机/羊模型。
- 哪些缺口已解决：任务书十项缺口逐项对应 evidence/ 与 src/，见检察官核对表（文末）。
- 哪些仍无法验证：E3 Creator 实机、E4 微信、E5 玩家；视觉黑面最终判定；羊贴图泄漏清理与否待裁决。
- 唯一最终 GLB：assets/final/scene-promo-opt.glb
- 修复前 GLB：assets/before/scene-a8-opt.glb，5606760 字节，SHA256 fc25d5f06eadf8f886e651246ba2236f92536f0ee837c1a3e19f7d0f8a19198c
- 修复后 GLB：7514468 字节，SHA256 191d6970c6ed0334906ab29d101bece29ad52e27c4f6ea55aa4719dc7a2fc05a
- 顶点/面/三角形：最终 vertices=157409，triangles=136987（GLB 面=三角面，按 Mesh 计共享只计一次），meshes=129，primitives=129，objects=197，nodes=209，materials=31，images=14（PNG6+JPEG8，贴图字节1594664）。修复前 vertices=106817，triangles=100657，meshes=199，materials=28，images=9。
- 法线绕序审计（口径A）：before trees/bushes/rocks/far 内向率 99.55/99.09/99.67/99.83%；after 0.79/1.12/0.98/1.28%。原始日志 evidence/normals/audit-before.log、audit-after.log，汇总 normals-comparison.csv。
- 顶点 NORMAL 审计（口径B）：after 无缺失/零/NaN/异常长度；反向率 trees1.32% bushes0% rocks0.73% far1.86%。before 反向率 1.08/0/0.14/0%。两口径不混用，方法 NORMAL-AUDIT-METHOD.md。
- 十项负面测试：真实故障注入执行，见 evidence/negative-tests/NEGATIVE-TEST-REPORT.md 与 test01-10 原始日志；缺文件不 SKIP，gate fail-closed。
- 哪些故障成功阻断：以负测报告 DETECTED 项为准（提交前全检出才提交）。
- 干净环境复现：仅用包内文件组装 clean 目录，Blender 4.2.0 export exit0 + gltf-transform optimize exit0，重建 opt 7526864 字节/137443 面，焦点法线与最终版一致；非字节级复现（accessor顺序+dedup共享计数），如实标注。日志 evidence/logs/clean-build.log、clean-verify.log、clean-environment.txt。
- Creator ZIP 可恢复：evidence/creator/A8-CREATOR-E3-TEST-PACKAGE.zip，SHA256 c524f9f6fc2e04c8ada6ee03644b5387254d14cfd5302cbec59aab7fbc34c590，恢复测试 RESTORE-TEST.log。
- Creator 引用最终 GLB：是，工程内两处 scene-promo-opt.glb 哈希=最终版，无旧版/绝对路径，ASSET-REFERENCE-CHECK.log。
- 本轮实际技能：yang-blender-qa-render-check、yang-blender-asset-optimization、yang-blender-export-cocos、myths-systematic-debugging、defect-discovery、proof_of_work、myths-verification-before-completion、yang-blender-uv-texture、yang-blender-vegetation、game-visuals、ai-visual-director、yang-wechat-performance、code-quality-gate。证据位置见 技能使用账本-A8.md（路径/哈希/时间/用途/输出逐项）。
- E2：具备独立复核条件（原件+脚本+日志+哈希齐全），待 ChatGPT 独立复审，不自宣通过。
- E3 UNVERIFIED（等用户 Windows Creator 3.8.6 实测70秒）；E4 UNVERIFIED；E5 UNVERIFIED。
- 需用户决定：E3 实测；羊贴图/cord 泄漏是否清理重导；树冠/瀑布/集市/花车/小羊羔/救援环视觉残余是否继续；是否进入正式集成（须另行明确授权）。
- 正式集成条件：不具备（E2待复审、E3未验、残余待裁决）。

## 检察官十条核对
1参数来源：路线 route_data.json 单一数据源入仓；2生产/测试混入：羊参照泄漏已申报未掩盖；
3失败假成功：gate fail-closed，负测真注入；4门禁无条件放行：无，缺文件即FAIL；
5异常回滚：负测恢复哈希逐项核；6证据原始：日志为真实执行输出；7ZIP/哈希入仓：提交后取回核对；
8逐文件逐行：脚本重写后自测红转绿（audit解析bug两处已修）；9状态生命周期：E2/E3/E4/E5不跨级；
10测试替身层级：负测打在真实gate与真实文件，非字符串检查。

## CLOSE-004 后续状态（2027-01-01T09:31:04+08:00）
本报告所述羊贴图/cord 泄漏、负测5/9、ZIP只查第一份、456面差异、非流形新增四项，已在 CLOSE-004 定点整改，最终 GLB 更新为 6231684 字节 SHA256 7067bb3c…，详见 CLOSE004-TASK-RESULT-FINAL.md。本报告历史数字保留不改写。
