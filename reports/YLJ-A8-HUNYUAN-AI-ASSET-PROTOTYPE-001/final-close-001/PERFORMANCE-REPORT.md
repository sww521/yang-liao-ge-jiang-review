# 性能与包体报告
| 文件 | 字节 | 三角面 | 材质 | 透明材质 | DrawCall估算 | 动画通道 |
|---|---|---|---|---|---|---|
| trees/tree_large_apple_cream.glb | 930024 | 16000 | 1 | 0 | 1 | 0 |
| trees/tree_large_oak_layered.glb | 795916 | 7848 | 5 | 0 | 5 | 0 |
| trees/tree_large_round.glb | 1037496 | 16000 | 1 | 0 | 1 | 0 |
| trees/tree_medium_pine_tiers.glb | 527432 | 5148 | 4 | 0 | 4 | 0 |
| trees/tree_medium_tall.glb | 831972 | 13999 | 1 | 0 | 1 | 0 |
| trees/tree_medium_willow_droop.glb | 1059572 | 10464 | 5 | 0 | 5 | 0 |
| rocks/rock_aux_flat.glb | 58668 | 560 | 3 | 0 | 3 | 0 |
| rocks/rock_aux_pointy.glb | 60244 | 560 | 3 | 0 | 3 | 0 |
| rocks/rock_aux_round.glb | 58660 | 560 | 3 | 0 | 3 | 0 |
| rocks/rock_main_layered_slab.glb | 58672 | 560 | 3 | 0 | 3 | 0 |
| rocks/rock_main_moss_boulder.glb | 468740 | 10000 | 1 | 0 | 1 | 0 |
| rocks/rock_main_tall_pillar.glb | 58668 | 560 | 3 | 0 | 3 | 0 |
| waterfall/waterfall_cliff_combo.glb | 290040 | 3664 | 9 | 4 | 33 | 22 |
合计 6236104 字节（约 4.0MB）、85923 面。口径区分：以上为 GLB 静态审计（Blender 导出+脚本解析），非 Creator 运行、非微信真机。DrawCall 为 primitives 估算，瀑布组合 41（泡沫/水雾多对象，正式接入建议合并泡沫为单网格）；透明材质瀑布 6 个，Overdraw 待 E3。纹理：混元 4 张 1024 JPEG 内嵌，纹理内存估算约 4x4MB（RGBA 未压缩口径），Creator 实测为准。FPS 未测，不拿开发机渲染帧率冒充真机。包体：资产样板总包 4.0MB，正式接入须走分包（主包 4MB 上限），单件最大 1.04MB。
