# MATERIAL-RECONCILE — P0-04
## GLB 源参数（实测解析）
- gold（铃铛，已摘除节点）：baseColorFactor [0.9216,0.4851,0.0343,1]，
  metallicFactor 0.85，roughnessFactor 0.30。上一轮报告写 Metallic 0.3 为运行时覆盖值，
  与源参数不一致，本表更正。
- Material_0（羊身）：baseColorTexture Image_0 (1024x1024 PNG)，
  metallicFactor 0，roughnessFactor 未写（glTF 默认 1.0）。
- wood-plaque（新增）：贴图 256x320 PNG，metallic 0，roughness 0.8。
- red-rope（新增）：baseColor [0.72,0.08,0.08,1]，metallic 0，roughness 0.7。
## Creator 运行时参数（测试脚本 SheepV4Bootstrap.tuneMaterials 覆盖）
- 羊身：roughness 0.9，metallic 0（覆盖源默认 roughness 1.0）。
- bell/Sphere（基线版）：metallic 0.3，roughness 0.35，albedo 金黄 (255,196,64)
  ——覆盖源 metallic 0.85/roughness 0.30，这就是报告与 GLB 数字不一致的来源。
- 本轮木牌版无 bell 节点，运行时不覆盖木牌/红绳材质，所见即源参数。
## 结论
导入本身未发现覆盖；差异全部来自测试脚本运行时 setProperty，已分别记录，
未为统一数字改变用户认可的视觉效果。Creator 导入后实际材质待 E3 截图对账。
