# 焦散光斑样板报告
基线 HEAD daf638855e6f45f9fa83e4cc3e0fc2e7830de269（施工前远程核对为当前 HEAD）；隔离目录 reports/YLJ-WATER-VISUAL-PROTOTYPE-001/；正式工程/正式资源/冻结羊/玩法水位物理零修改。证据等级：Blender 离线渲染 E2、Creator 工程静态/类型检查 E2、Creator E3 待用户 Windows 实测 UNVERIFIED、微信 E4/E5 UNVERIFIED。执行者不自宣通过，用户审美裁决、ChatGPT 独立复审。
## 做法
自制可平铺焦散贴图 textures/caustics.png（512，程序生成 Voronoi 边缘、周期平铺、种子固定可复现）。Blender 中双层叠加（repeat 3 与 1.7、不同滚动方向、alpha 0.15/0.11）置于池底/海床上方、水面下方；Creator 中同一贴图由自研 Effect（caustics-effect.effect）双层 UV 滚动，脚本驱动 params.xy 偏移、params.z=0.55 强度。无光线追踪、无计算着色器、无全屏后处理。
## 对照证据
renders/A_caustics_none.jpg、A_caustics_single.jpg、A_caustics_double.jpg（同机位同光照同曝光）；B_baseline/B_caustics_only/B_combo 同理。
## 判断（待用户/老登裁决）
双层比单层更能打破规则感；强度必须克制，初版 alpha 0.38 出现白色条纹感已降至 0.15/0.11。焦散改善浅水层次的前提是水面半透明且池底为浅色沙底；深水区应衰减（本样板海床整片同强度，正式采用时需按深度遮罩衰减，列为整改建议）。
## 成本
6 个覆盖节点、2768 三角面、1 张贴图（GLB 内 256 版 71826 字节）；Creator 每帧更新 6 个材质参数。透明 Overdraw 为覆盖面积一层，见 PERFORMANCE-COMPARISON.md。
## 失败案例
初版贴图 RGBA 预乘导致瀑布发黑、焦散过强呈白纹；已改为颜色常量+alpha 通道、降强度，修正前后见 VISUAL-SELF-CRITIQUE.md。
