# YLJ-S1-WORLD-ART-QUALITY-E3-VALIDATION-001 报告
基线 HEAD 0fc6ec9746af41981fe1f74e1bfa06973b1bd379；ZIP五分片合并SHA256 6360b8e07598134d366658b9631caa315610b3931894c84212637c0d5a3475f8 核对一致。
环境：用户Windows，Cocos Creator 3.8.6，隔离空项目，测试相机(0,45,55/-38,0,0)非正式相机，1280x720。
GLB：scene.glb 21046840B SHA256 26403844ca133a3fe2962b6f3424c23157d31cce7930eefda5532030aae5688c（3821节点/3740网格/65材质/6纹理，主要验证对象）；scene_optimized.glb 20278628B SHA256 9048f7c4406ed893df54792a1ccf59bd51c78d1637882363a5069e4d53722244（3733/3660/63，子集对照）。
## A 资源导入 PARTIAL
两GLB可导入，层级/坐标识别（terrain_ring/island_cliff/lagoon_water等）。警告：不支持KHR_materials_specular、KHR_materials_sheen（影响材质表现）；错误 color doesn't allow set 1/set 2 多次（顶点色通道不兼容，影响视觉）。
## B 区域显示 FAIL
全景/主视角/木箱/水闸/广场/云海几何在位，但地面全白、草地植被缺失（GN散布实例不在GLB）、木箱蓝灰、水闸蓝色块、瀑布透明线条白浪丢失、远浮岛白色、环岛呈圆盘（用户指出：环岛是路线环绕非圆盘地形）。大鹅区/主角羊未单独取证 UNVERIFIED。
## C 材质 FAIL
程序化材质Creator不可读，颜色大面积丢失/变蓝灰；水体透明异常；植被丢失。
## D 运行 PARTIAL
预览可启动持续显示，Stats FPS 60（截图07），录像21.5秒（任务书60秒未完整取证，如实PARTIAL），无崩溃。
## E 性能 PARTIAL
FPS60为编辑器预览单点；DrawCall/内存/加载耗时 UNVERIFIED：当前测试环境无法可靠取得。
## 必须解决
1. GN散布植被实例化导出或运行时散布，否则Creator无草花树。2. 程序化材质烘焙为PBR贴图/顶点色兼容导出，修复color set错误与KHR扩展。3. 水体/瀑布Creator兼容材质。4. 岛形去圆盘化、高低浮岛层次（美术方向须用户/老登裁决）。
## 可选优化
材质合并、LOD、DrawCall控制（现3740网格风险高）。
## 结论 FAIL（几何导入与运行成立，视觉呈现不成立，不具备集成条件）
