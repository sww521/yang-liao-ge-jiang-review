# CLOSE-006 最终 GLB 资源来源闭环

脚本 `src/audit_sheep_provenance.py`（变换容忍版）；机器结果 `CLOSE006-SOURCE-PROVENANCE.json`；正负样本与注入日志 `provenance-transform-tests.log`。

## 输入与哈希

- `creator-test/project/assets/sheep/sheep-candidate4-final.glb` 5419324 字节 SHA256 `e5e0dff156cddac11aac29ebb656ee8bfb7ff0d1dc38c2011d346fa2c1fea38a`
- `assets/before/scene-a8-opt.glb` 5606760 字节 SHA256 `fc25d5f06eadf8f886e651246ba2236f92536f0ee837c1a3e19f7d0f8a19198c`
- `assets/final/scene-promo-opt.glb` 6231684 字节 SHA256 `7067bb3cbda3b2826da40382bc887688ac5b602d98a1020801bd7a17fe043608`
- `assets/source/props/bell.glb` 1039272 字节 SHA256 `4cd3a383edf233c52c3f6a1e5a9ea09f07b573251aa7ad3d6327ed6cecf39653`
- `assets/source/props/cart.glb` 1955808 字节 SHA256 `f89eeb20037396108b61d7baf23871a905c35e81b6ae0808cb6214873710a0da`
- `assets/source/props/goose.glb` 551140 字节 SHA256 `a32b0099dd6d6404e43a12ab13d7eb90e29a14b112929df6c32d177f8541bb43`
- `assets/source/props/lantern.glb` 381160 字节 SHA256 `17dae2cdc2603246b910827fcd1f0971fa2cafcb73ca923619e26cc09cbbc34a`
- `assets/source/props/mushroom.glb` 420660 字节 SHA256 `46cae6e4730a3074ae6aa5ae274ec0f06e002e362cccb1b38a7688188832a28f`
- `assets/source/props/sluice.glb` 1196524 字节 SHA256 `13ec3e640a53c940008154a71f85cbec4bf38ddae4d4c31e5ac25c63846f8933`
- `assets/source/props/stall.glb` 1453820 字节 SHA256 `1026c45b78a7d5bf3ae86a6f0c57a272fe7a5ef5ae4fb8f1b6ca612cbe3a2042`
- `assets/source/props/windmill.glb` 459296 字节 SHA256 `8278411fa8d2145e68b2e5ff57c5ff5551f5f8d12e9def82373437c2422c9416`
- `assets/source/textures/crate.png` 6456 字节 SHA256 `dd9dfcaefa3d35da77893fd527199f19ec39c2018ee1423c9a5391ec4908724d`
- `assets/source/textures/waterfall.png` 9474 字节 SHA256 `a63238eb89c36f729dd354de5cd32f36e2fadf7148620edb98b85cb2f84c502c`
- `assets/source/textures/wood.png` 2950 字节 SHA256 `379653ad93ee7a8d601790641613f45a3d12f689756b46e9ebb1597d687b6461`

纹理原件另有 `src/textures/` 同哈希副本；build_scene.py 第153/154/165行 wood/crate/waterfall 材质引用 src/textures，props 由 import_hy3d 导入 assets/source/props 八件。

## 变换容忍方法与阈值验证

保留原始/像素哈希与 mad128（仅报告）；判定分数 score=min(全图归一化MAD, 源图中心/四角裁剪区归一化MAD)，归一化消除亮度/对比度/伽马影响，裁剪区匹配抓区域提取。阈值 score≤0.35 独立验证：羊源正样本 21 个（JPEG重编码、缩放、亮度1.25、对比度0.75、伽马1.4、中心裁剪60%、象限裁剪 ×3图）最大 0.1543，漏报 0/21；场景负样本 11 个（8 props+3纹理 vs 羊）最小 0.8873，误报 0/11。mad128 单独不够：亮度/伽马正样本 mad128 达 22.73/27.07 超过旧阈值12，故降为报告项。注入测试：羊图重编码/裁剪/颜色变换注入隔离最终GLB副本均检出 exit1，props鹅图注入 exit0 不误判，未知噪声图 unknown exit1 失败关闭；原最终GLB哈希未变。

## 最终 11 图逐张分类

| 图 | 名称 | 分类 | 来源依据 | 来源score | 羊score |
|---|---|---|---|---|---|
| 0 | waterfall | scene-source | `assets/source/textures/waterfall.png` | 0.0 | 0.9976 |
| 1 | wood | scene-source | `assets/source/textures/wood.png` | 0.0 | 0.9851 |
| 2 | crate | scene-source | `assets/source/textures/crate.png` | 0.0 | 0.9874 |
| 3 | Image_0 | scene-source | `assets/source/props/bell.glb` | 0.0399 | 1.0799 |
| 4 | Image_0 | scene-source | `assets/source/props/sluice.glb` | 0.0474 | 1.0674 |
| 5 | Image_0 | scene-source | `assets/source/props/goose.glb` | 0.0246 | 0.8885 |
| 6 | Image_0 | scene-source | `assets/source/props/stall.glb` | 0.0654 | 1.0141 |
| 7 | Image_0 | scene-source | `assets/source/props/cart.glb` | 0.0711 | 0.9892 |
| 8 | Image_0 | scene-source | `assets/source/props/windmill.glb` | 0.0281 | 1.056 |
| 9 | Image_0 | scene-source | `assets/source/props/lantern.glb` | 0.033 | 0.9739 |
| 10 | Image_0 | scene-source | `assets/source/props/mushroom.glb` | 0.0268 | 1.046 |

特别复核 image1 wood：与 `assets/source/textures/wood.png` score=0.0 内容全等（缩放副本），与羊 plaque 的 mad128=18.089 只是同为木纹的表面接近，变换容忍 score 对羊为 0.9891，确认为 scene-source 非羊源。八组 Image_0 分别 positively 匹配 bell/sluice/goose/stall/cart/windmill/lantern/mushroom 八件 props（score 0.025–0.071），不是「未匹配羊」推定。无 sheep-source、无 shared-source、无 unknown。

## 材质来源链（参数→纹理槽→Texture→Image→节点→源）

- 0 `terrain_vcol` [scene-source (no texture; parameter-only, see params)]：无纹理；节点 ['terrain_island']；UV范围 None
- 1 `sea` [scene-source (no texture; parameter-only, see params)]：无纹理；节点 ['sea']；UV范围 None
- 2 `water_vcol` [scene-source (no texture; parameter-only, see params)]：无纹理；节点 ['pond', 'upstream_lake', 'wetland_water']；UV范围 None
- 3 `veg_vcol` [scene-source (no texture; parameter-only, see params)]：无纹理；节点 ['banner_0', 'banner_1', 'banner_2', 'banner_3', 'bushes_merged', 'cloud_sea_sky_merged']；UV范围 None
- 4 `water` [scene-source (no texture; parameter-only, see params)]：无纹理；节点 ['gorge_stream', 'stream_outlet', 'stream_pond_wetland']；UV范围 None
- 5 `falls` [scene-source]：baseColorTexture→texture0→image0(scene-source, 源 assets/source/textures/waterfall.png score 0.0)；节点 ['waterfall_0', 'waterfall_1']；UV范围 [[0.0, -1.0], [1.0, 1.0]]
- 6 `foam` [scene-source (no texture; parameter-only, see params)]：无纹理；节点 ['falls_foam', 'foam_0', 'foam_1', 'foam_10', 'foam_11', 'foam_12']；UV范围 None
- 7 `lily` [scene-source (no texture; parameter-only, see params)]：无纹理；节点 ['lily_0', 'lily_1', 'lily_10', 'lily_11', 'lily_12', 'lily_13']；UV范围 None
- 8 `wood_dark` [scene-source (no texture; parameter-only, see params)]：无纹理；节点 ['banner_pole_0', 'banner_pole_1', 'banner_pole_2', 'banner_pole_3', 'bridge_post_-1_0.0', 'bridge_post_-1_0.5']；UV范围 None
- 9 `wood` [scene-source]：baseColorTexture→texture1→image1(scene-source, 源 assets/source/textures/wood.png score 0.0)；节点 ['barrel_0', 'barrel_1', 'bridge_plank_0', 'bridge_plank_1', 'bridge_plank_10', 'bridge_plank_11']；UV范围 [[0.0, 0.0], [1.0, 1.0]]
- 10 `crate` [scene-source]：baseColorTexture→texture2→image2(scene-source, 源 assets/source/textures/crate.png score 0.0)；节点 ['crate_-31_-7_3.6', 'crate_-32_-7_3.6', 'crate_-33_-3_3.6', 'crate_-34_-4_3.6', 'crate_-35_-4_4.8', 'crate_-36_-4_3.6']；UV范围 [[0.125, 0.0], [0.875, 1.0]]
- 11 `metal` [scene-source (no texture; parameter-only, see params)]：无纹理；节点 ['barrel_hoop_0_0.25', 'barrel_hoop_0_0.85', 'barrel_hoop_1_0.25', 'barrel_hoop_1_0.85', 'spring_base']；UV范围 None
- 12 `red` [scene-source (no texture; parameter-only, see params)]：无纹理；节点 ['spring_coil', 'spring_pad']；UV范围 None
- 13 `rope` [scene-source (no texture; parameter-only, see params)]：无纹理；节点 ['bridge_rope_-1_0.55', 'bridge_rope_-1_1.05', 'bridge_rope_1_0.55', 'bridge_rope_1_1.05', 'lantern_string_-46_-17', 'lantern_string_30_12']；UV范围 None
- 14 `nest` [scene-source (no texture; parameter-only, see params)]：无纹理；节点 ['goose_nest']；UV范围 None
- 15 `egg` [scene-source (no texture; parameter-only, see params)]：无纹理；节点 ['egg_0', 'egg_1', 'egg_2']；UV范围 None
- 16 `stone` [scene-source (no texture; parameter-only, see params)]：无纹理；节点 ['plaza_step_0', 'plaza_step_1', 'plaza_step_2', 'plaza_step_3']；UV范围 None
- 17 `lantern` [scene-source (no texture; parameter-only, see params)]：无纹理；节点 ['plaza_lantern_0', 'plaza_lantern_1', 'plaza_lantern_2', 'plaza_lantern_3', 'return_lantern_0', 'return_lantern_1']；UV范围 None
- 18 `marker` [scene-source (no texture; parameter-only, see params)]：无纹理；节点 ['rescue_marker_ring_LAMB_ASSET_MISSING']；UV范围 None
- 19 `bronze` [scene-source (no texture; parameter-only, see params)]：无纹理；节点 ['banner_ball_0', 'banner_ball_1', 'banner_ball_2', 'banner_ball_3']；UV范围 None
- 20 `Material_0` [scene-source]：baseColorTexture→texture3→image3(scene-source, 源 assets/source/props/bell.glb score 0.0399)；节点 ['Mesh_0']；UV范围 [[0.001, 0.0012], [0.999, 0.999]]
- 21 `Material_0.001` [scene-source]：baseColorTexture→texture4→image4(scene-source, 源 assets/source/props/sluice.glb score 0.0474)；节点 ['Mesh_0.001']；UV范围 [[0.001, 0.001], [0.999, 0.999]]
- 22 `Material_0.002` [scene-source]：baseColorTexture→texture5→image5(scene-source, 源 assets/source/props/goose.glb score 0.0246)；节点 ['Mesh_0.002', 'Mesh_0.003', 'Mesh_0.004']；UV范围 [[0.001, 0.001], [0.9883, 0.999]]
- 23 `Material_0.005` [scene-source]：baseColorTexture→texture6→image6(scene-source, 源 assets/source/props/stall.glb score 0.0654)；节点 ['Mesh_0.005']；UV范围 [[0.001, 0.0012], [0.999, 0.999]]
- 24 `Material_0.006` [scene-source]：baseColorTexture→texture7→image7(scene-source, 源 assets/source/props/cart.glb score 0.0711)；节点 ['Mesh_0.006']；UV范围 [[0.001, 0.0012], [0.999, 0.999]]
- 25 `Material_0.007` [scene-source]：baseColorTexture→texture8→image8(scene-source, 源 assets/source/props/windmill.glb score 0.0281)；节点 ['Mesh_0.007']；UV范围 [[0.001, 0.0021], [0.999, 0.999]]
- 26 `Material_0.008` [scene-source]：baseColorTexture→texture9→image9(scene-source, 源 assets/source/props/lantern.glb score 0.033)；节点 ['Mesh_0.008', 'Mesh_0.009']；UV范围 [[0.0012, 0.0108], [0.999, 0.999]]
- 27 `Material_0.010` [scene-source]：baseColorTexture→texture10→image10(scene-source, 源 assets/source/props/mushroom.glb score 0.0268)；节点 ['Mesh_0.010', 'Mesh_0.011']；UV范围 [[0.001, 0.001], [0.9989, 0.999]]

无纹理材质为参数型场景材质（地形/水/植被/金属等 build_scene.py 程序材质），参数与羊源 redcord/HunyuanTrioBaked 指纹均不相同，分类 scene-source 并注明依据为参数与构建脚本，非图片证据。UV 核对：带纹理材质 UV 覆盖全图（0–1，crate 0.125–0.875 为图集子区，falls V -1–1 平铺），与源纹理全图对应，无羊纹理区域提取迹象。

结论：最终 GLB 全部图片/材质来源闭环，无羊源残留、无 unknown；保留最终 GLB 与 Creator ZIP 原始字节哈希不变。
