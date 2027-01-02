# Tree Editor 精修报告
基线 HEAD：28d8d094a96bbb85926938d2ebbddb2c8c49972a（任务书基线；施工时远程 HEAD 已前进至 f6ba65e8565c67debb0837cdf7b447d8bfd40caf，本轮只新增独立目录，不覆盖并发提交）。
工具版本：@casmo/tree.js 1.1.0（npm）、three 0.187、Node v24.22.1、Blender 4.2.0（Linux 无头，Cycles CPU）。
证据等级：E0 文档 / E1 离线生成 / E2 自动化解析与 Blender 渲染。Creator 3.8.6 实机 E3、微信 E4、玩家 E5 均为 UNVERIFIED（本机 Linux 无 Creator）。
边界：未改正式工程/正式场景/主角羊/路线机关相机玩法；未购买、未付费。
## 在线编辑器实测（真实使用，非模拟）
- 地址 https://casmo.github.io/tree.js/editor/ 跳转 mathieuderuiter.nl/tree.js/editor/，预览可渲染，未登录未付费。
- 切换 Oak + Painterly + Seed 7。
- 实际调整：Trunk length 4.7→3.9、radius 0.56→0.72；Level1 Angle 70→58、Bend 0.22→0.32；Crown height 8.2→7.0、radius 6.38→5.6；Leaf size 0.8866→1.05。
- Sculpt：Move 拖粗枝未登记；Cut 点击冠下细枝成功，sculpts=[{action:cut,seed:7,path:0.0.2.1}]。
- Export JSON 成功下载 oak.plant.json（8238 字节），存 definitions/oak-editor-refined.plant.json。
- 预览描述：短粗深棕干、主枝外展、冠饱满圆润团块、顶部黄绿中部中绿冠下深绿，边缘手绘喷洒纹理。
## 版本偏差（重要）
在线编辑器定义含 tree.crownOutline，npm @casmo/tree.js 1.1.0 parseDefinition 拒绝（not a known field）；且编辑器默认参数与 npm 不同（trunk 4.7 vs 4.2、branch count 11 vs 5）。剥离 crownOutline 后可烘焙（definitions/oak-editor-refined-npm110.plant.json，glb/oak-editor-refined-wind.glb 36,159 面、尺寸 14.3×11.4×14.7m），但失去冠轮廓约束且过重，不作最终候选。结论：编辑器适合调形看预览，导出定义与 npm 1.1.0 不能无损互通，工作流须锁定版本。
## 本地参数精修（两候选，定义可复现）
- 橡树 definitions/oak-refined-l32.plant.json：干长 4.2→3.4、半径 0.55→0.62、bend 0.22→0.12；一级枝 angle 60→66、length 0.85→0.95；叶 count 68→32、size 0.858→0.95（减面）；果 count→0；叶色改亮春绿；sculpt leaves coverage。
- 冷杉 definitions/spruce-refined.plant.json：干缩短加粗、bend→0.05、一级枝 angle→78、叶 count×1.25 size×0.88、果→0、叶色提亮。
- 原始定义与精修定义均在 definitions/，参数差异即上表，不只改灯光曝光掩盖形态。
