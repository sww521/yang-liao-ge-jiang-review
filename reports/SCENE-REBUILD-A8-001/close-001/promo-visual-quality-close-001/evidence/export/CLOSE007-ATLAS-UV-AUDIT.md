# CLOSE-007 最终 GLB 图集区域与 UV 覆盖审计

整图分类、局部区域扫描、UV 三角实际覆盖三合一；机器数据 CLOSE007-ATLAS-UV-AUDIT.json，原始日志 close007-final-audit.log。

| 图 | 名称 | 分类 | 来源 | 整图羊score | 区域score | 区域模板 |
|---|---|---|---|---|---|---|
| 0 | waterfall | scene-source | assets/source/textures/waterfall.png | 0.9976 | 0.606 | sheep2-quad-flip |
| 1 | wood | scene-source | assets/source/textures/wood.png | 0.9851 | 0.7076 | sheep2-quad-r0 |
| 2 | crate | scene-source | assets/source/textures/crate.png | 0.9874 | 0.6195 | sheep2-quad-r180 |
| 3 | Image_0 | scene-source | assets/source/props/bell.glb | 1.0799 | 0.6317 | sheep2-quad-r0 |
| 4 | Image_0 | scene-source | assets/source/props/sluice.glb | 1.0674 | 0.7212 | sheep2-quad-r270 |
| 5 | Image_0 | scene-source | assets/source/props/goose.glb | 0.8885 | 0.6183 | sheep2-quad-r90 |
| 6 | Image_0 | scene-source | assets/source/props/stall.glb | 1.0141 | 0.7372 | sheep2-quad-r0 |
| 7 | Image_0 | scene-source | assets/source/props/cart.glb | 0.9892 | 0.8381 | sheep2-quad-flip |
| 8 | Image_0 | scene-source | assets/source/props/windmill.glb | 1.056 | 0.6169 | sheep2-quad-r270 |
| 9 | Image_0 | scene-source | assets/source/props/lantern.glb | 0.9739 | 0.6422 | sheep2-quad-r180 |
| 10 | Image_0 | scene-source | assets/source/props/mushroom.glb | 1.046 | 0.6047 | sheep2-quad-r180 |

区域阈值 0.50，11 图区域分数 0.6047–0.8381 全部未检出羊局部内容；无 sheep-source/shared/unknown。

## UV 三角实际覆盖（128 网格光栅化，非包围盒）

| 材质 | 名称 | 覆盖率 | 覆盖bbox(UV) | UV范围 | 平铺 | 三角数 |
|---|---|---|---|---|---|---|
| 5 | falls | 0.0995 | [0.0, 0.0, 1.0, 1.0] | [0.0, -1.0]–[1.0, 1.0] | True | 40 |
| 9 | wood | 0.3708 | [0.0, 0.0, 1.0, 1.0] | [0.0, 0.0]–[1.0, 1.0] | False | 612 |
| 10 | crate | 0.0989 | [0.125, 0.0, 0.883, 1.0] | [0.125, 0.0]–[0.875, 1.0] | False | 648 |
| 20 | Material_0 | 0.9397 | [0.0, 0.0, 1.0, 1.0] | [0.001, 0.0012]–[0.999, 0.999] | False | 6688 |
| 21 | Material_0.001 | 0.9697 | [0.0, 0.0, 1.0, 1.0] | [0.001, 0.001]–[0.999, 0.999] | False | 8835 |
| 22 | Material_0.002 | 0.8465 | [0.0, 0.0, 0.992, 1.0] | [0.001, 0.001]–[0.9883, 0.999] | False | 2500 |
| 23 | Material_0.005 | 0.9541 | [0.0, 0.0, 1.0, 1.0] | [0.001, 0.0012]–[0.999, 0.999] | False | 26572 |
| 24 | Material_0.006 | 0.9689 | [0.0, 0.0, 1.0, 1.0] | [0.001, 0.0012]–[0.999, 0.999] | False | 37175 |
| 25 | Material_0.007 | 0.7385 | [0.0, 0.0, 1.0, 1.0] | [0.001, 0.0021]–[0.999, 0.999] | False | 2544 |
| 26 | Material_0.008 | 0.7183 | [0.0, 0.008, 1.0, 1.0] | [0.0012, 0.0108]–[0.999, 0.999] | False | 1676 |
| 27 | Material_0.010 | 0.8644 | [0.0, 0.0, 1.0, 1.0] | [0.001, 0.001]–[0.9989, 0.999] | False | 2072 |

UV unknown 数量：0。falls V -1–1 平铺按 wrap 处理、实际覆盖率仅 0.0995（薄带）；crate 只引用图集子区 x 0.125–0.883；八组 Image_0 材质覆盖率 0.72–0.97 近整图。28 材质链见 JSON material_chains。
