# Blender 资产审计
源文件 blender/source/final-close-family.blend；施工脚本随包保存于 evidence/（build_v3.py、render_final.py、audit.py）。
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
合计 6236104 字节、85923 面。审计脚本 evidence/glb-audit.json，门禁 evidence/gate.log（GATE_FAILS []，exit 0），故障注入 evidence/fault-injection.log（删一棵树 exit 1 检出）。
贴图审计：混元原贴图 17-18MB/张（PNG），压至 1024 JPEG 后单件 GLB 0.47-1.04MB。
