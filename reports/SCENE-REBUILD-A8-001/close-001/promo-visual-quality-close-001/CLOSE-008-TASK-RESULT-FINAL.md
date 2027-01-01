# YLJ-A8-PROMO-VISUAL-QUALITY-UV-RASTER-CLOSE-008 任务结果

基线 `badd09f8236822d4dc1f74878f11372b521d89cc`。只改 UV 覆盖算法与证据，未改最终 GLB（7067bb3c…）、Creator ZIP（1f92221e…）、羊区域扫描/阈值 0.50/0.35、11 图分类、28 材质链、正式工程与任何资产。

## 改了什么、为什么
旧 `uv_coverage_audit()` 用 steps=12 有限重心采样估算占据率，却表述为光栅化覆盖率，算法与报告不一致。新算法：三角形先按整数 UV 单元 Sutherland-Hodgman 裁剪（平铺不做逐顶点取模、不断拓扑），片段映射回 [0,1]，128×128 像素中心点边函数判定，共享边/重叠按单元去重。覆盖率是离散网格比例，不是连续面积解析精确值。输出字段含 material_index/name、primitive/triangle count、uv min/max、wrap mode、tiled、raster_resolution、covered_cells、coverage_fraction、coverage_bbox、unknown、error_details。

## 测试与注入
专项 `src/test_uv_rasterization.py` 独立参考（重心坐标逐中心暴力判定+整数偏移平铺，与生产裁剪法不同）交叉验证 12/12：完整正方形 16384、半三角 8256、跨 U=1 左右分片中间不覆盖、跨 V 边界、falls 实际、窄长三角、重叠并集、共享边矩形 4096、字段齐全。故障注入 `src/test_uv_fault_injection.py` 7/7：删三角/改 UV 顶点覆盖单元变化检出，索引越界/删 TEXCOORD_0/坏纹理引用 unknown 失败关闭，逐顶点取模坏平铺与裁剪法差 4851 单元，恢复后原资产干净；每项独立日志 uv-fault-*.log。

## 最终重审计新旧对照
falls 旧 0.0995→新 1.0（V -1..1 全宽条带缠绕覆盖整图，旧为漏采）；wood 0.3708→0.9146；crate 0.0989→0.375（子区 0.125–0.875）；props 八材质旧 0.72–0.97→新 0.50–0.76。11 图全 scene-source、区域无检出、28 材质链、unknown 0 不变。详见 CLOSE008-UV-AUDIT.md/json 与 close008-uv-final-audit.log。

## before 裁决记录
before trees=1、rocks=0 为有效口径；原任务书 trees=2、rocks=3 无法复现，保留为历史记录，不作为有效基线，未追查未改数。

## 状态
门禁外层真跑区域/图集/变换/UV 专项/UV 注入/负测套件，结果见 gate-check-close008.log。E2 待 ChatGPT 独立复审不自宣通过；E3/E4/E5 UNVERIFIED，未授权正式集成。
