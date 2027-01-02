# Cocos 风动可行性
基线 HEAD：28d8d094a96bbb85926938d2ebbddb2c8c49972a（任务书基线；施工时远程 HEAD 已前进至 f6ba65e8565c67debb0837cdf7b447d8bfd40caf，本轮只新增独立目录，不覆盖并发提交）。
工具版本：@casmo/tree.js 1.1.0（npm）、three 0.187、Node v24.22.1、Blender 4.2.0（Linux 无头，Cycles CPU）。
证据等级：E0 文档 / E1 离线生成 / E2 自动化解析与 Blender 渲染。Creator 3.8.6 实机 E3、微信 E4、玩家 E5 均为 UNVERIFIED（本机 Linux 无 Creator）。
边界：未改正式工程/正式场景/主角羊/路线机关相机玩法；未购买、未付费。
## 数据实测
exportBakedPlant windAttributes:true 后每网格带 _WIND(vec3)/_WIND_ORIGIN(vec3)/_WIND_RANDOM(float)/_WIND_PHASE(vec3)（glb/oak-refined-l32-wind.glb 解析确认）。Cocos 不会自动读取 glTF 自定义属性（官方 Guide 对 Unity/Godot/Unreal/Blender 均要求自定义导入/通道映射，Cocos 同理）。
## 映射方案（已落地到最终 GLB）
- TEXCOORD_1 = (_WIND.y 分枝摆动, _WIND.z 叶颤动)
- TEXCOORD_2 = (_WIND.x 主干摆动, _WIND_RANDOM 相位)
- _WIND_ORIGIN/_WIND_PHASE 未保留：颤动改为绕顶点小幅位移、相位改世界坐标哈希，多棵树相位不同（creator/tree-wind.effect）。
- 最终 GLB 解析确认 TEXCOORD_1/2 存在（oak-final/spruce-final）。
## Effect 草案
creator/tree-wind.effect：legacy 自定义 Effect，顶点位移=主干/分枝正弦摆+叶高频颤，alpha clip 0.42，半兰伯特式漫反射；shadow-caster pass 复用同一顶点程序，保证主渲染与阴影位移一致（Cocos 官方 Surface Shader 指南：shadow-caster phase 决定阴影图绘制 pass，无此 pass 则不投阴影）。
## 未验证（E3 UNVERIFIED）
- Effect 未在 Creator 3.8.6 编译；legacy include 路径、a_uv1/a_uv2 属性名、cc_time/cc_matWorld 宏须实机核对。
- TEXCOORD_2 在 Cocos 网格导入后是否保留未知；若只保留 uv0/uv1，降级方案：主干摆动改用高度权重（position.y/树高），uv1 只带分枝+颤动。
- 多棵相位、阴影一致性、DrawCall 与帧率均未实测。
- 静态 GLB 独立候选保留（oak-final/spruce-final 不挂风动材质即可静态用），风动失败不影响静态路线。
结论：数据通路可行、代码草案已备，成功与否以 Creator 实机为准，本轮不宣称风动成功。
