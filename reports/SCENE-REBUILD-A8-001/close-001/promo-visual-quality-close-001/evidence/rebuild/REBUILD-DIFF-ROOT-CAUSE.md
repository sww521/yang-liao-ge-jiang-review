# 干净重建差异根因（CLOSE-004）
生成 2027-01-01T09:30:48+08:00。逐阶段原始数据 STAGE-BY-STAGE-STATISTICS.csv / STAGE-BY-STAGE-HASHES.txt。

## 历史差异（任务书问题3）：12396 字节 / 456 三角形
CLOSE-003 最终 GLB 7514468 字节/136987 面；干净重建 7526864 字节/137443 面。
逐阶段复算（同一 inventory 脚本、双口径）结论：
- Blender 导出、weld、simplify、resize、prune 五阶段：两条流水线字节数与三角形数逐阶段完全相同（导出阶段字节差 3108、顶点差 1，为 Blender glTF 导出 accessor 顺序非确定；weld 后字节数相同）。
- 差异只出现在 dedup 阶段：最终版 meshes 197→129，重建版 197→132。dedup 把内容相同的共享 Mesh 合并，合并分组数不同。
- 按节点实例计三角形：两份最终 GLB 同为 154315 面，几何总量一致；按 Mesh 计（共享只计一次）才差 456 面。456 不是几何增减，是共享 Mesh 合并分组不同造成的计数差。字节差 12396 同理：少合并 3 组重复球体网格（灯笼 Sphere 120 面级），重复几何多存了几份。
- 为何分组不同：上游导出 accessor/顶点顺序非确定，经 simplify 后近同球体网格的浮点顶点不完全逐位相同，dedup 哈希相等分组随之不同。被合并对象实查为 string_lantern/return_lantern/banner_ball 等 Sphere 网格，分组名单两版不同（见施工记录）。
- 结论：合法优化（dedup）造成的计数/字节差异，非源资产/参数/版本不一致。Blender 4.2.0、gltf-transform 4.5.1、simplify --ratio 0.14 --error 0.01、resize 512、prune/dedup 参数两边一致（optimize.sh 入仓）。不能字节级复现，如实申报，不宣称字节级复现通过。

## CLOSE-004 两遍干净构建复现同一机制
Build A（最终版）与 Build B（重建版）同脚本同输入各跑一遍：
- 导出/weld/simplify/resize/prune 阶段字节数与双口径面数逐阶段相同（导出字节差 3380、顶点差 1）。
- dedup 后 A meshes=128、按 Mesh 计 133619 面；B meshes=126、133379 面；按节点计同为 150659 面。
- repair_nonmanifold 与 prune_final 不改变面数（只分裂顶点）。
- 最终 A 6231684 字节 SHA256 7067bb3cbda3b2826da40382bc887688ac5b602d98a1020801bd7a17fe043608；B 6224108 字节。差异来源与历史 456 完全同类，已定位到 dedup 阶段并有逐阶段数据。
验收口径：最终交付资产以 A 版哈希/统计为准；重建几何总量（按节点）一致；字节级复现不成立且不宣称。
