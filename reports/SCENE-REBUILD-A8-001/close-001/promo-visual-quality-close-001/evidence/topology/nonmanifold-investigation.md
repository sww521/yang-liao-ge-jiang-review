# 非流形边调查与修复（CLOSE-004）
生成 2027-01-01T09:30:48+08:00。同脚本同口径：src/audit_topology.py（边=单 primitive 内排序顶点对，非流形=相邻面>2），逐边坐标/面索引见 nonmanifold-edge-diff.csv，原始日志 nonmanifold-before-after.log。

## 数据（同脚本复算）
|对象|before GLB|CLOSE-003 最终|CLOSE-004 最终|
|---|---|---|---|
|trees|1|10|0|
|bushes|0|0|0|
|rocks|0|1|0|
|far|0|1|0|
|全场景合计|23|80|0|
注：任务书表 before 列为 trees2/rocks3，与同脚本复算（trees1/rocks0）不一致；after 列（10/0/1/1）与复算一致。差异如实记录，不改数凑表。before GLB 是 A8 旧场景（不同几何），与 CLOSE-003 最终不是同一几何的前后对比，仅作历史参照。

## 产生阶段（Build A 逐阶段同口径）
Blender 导出：焦点对象非流形 0（全场景 7，非焦点）；weld：同；simplify：trees10/rocks1/far1（全场景 84）——在此步产生；dedup：焦点不变（全场景 78）；repair+prune：全场景 0。
根因：gltf-transform simplify（meshopt 塌陷）把相邻团块（树冠 blob/岩石/远景岛）顶点塌到同一条边上，形成 4 个面共边的非流形边。每条相邻面数均为 4，坐标与面索引逐条在 CSV 中；far 一条涉及重复面（duplicate_face_involved=yes），其余为塌陷共边。不是开放边界（边界边单独统计），不是源几何缺陷（导出阶段为 0）。

## 修复（真实缺陷，最小局部修复）
src/repair_nonmanifold.py 在 dedup 后、prune 前执行顶点分裂：非流形边的前 2 个相邻面保留原顶点，其余面改用复制顶点（位置/法线/UV/顶点色逐字复制）。不移动、不增删任何面：三角形数不变，三角面位置集合哈希修复前后一致（脚本逐 primitive 证明 geometry_unchanged，构建日志 REPAIR_TOTAL nonmanifold_before=78 after=0 geometry_unchanged_all=True）。全场景一并修复（不只焦点），最终非流形合计 0。顶点数因此增加（153419→153715 按 Mesh 计），包体影响约 +10KB 级，已含在最终字节数内。未大范围重建树木/岩石/远景，未增加面数掩盖问题。
边界边仍存在（开放结构：草片/水面/团块底面等），属合理开放结构，统计保留不改零。顶点 NORMAL 反向率（口径B）trees 1.44%/far 2.46% 非零，保留如实申报，视觉判定归 Creator E3。
