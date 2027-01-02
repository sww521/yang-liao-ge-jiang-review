# YLJ-TREEJS-GRASS-VISUAL-PROTOTYPE-002 任务结果
基线 HEAD：28d8d094a96bbb85926938d2ebbddb2c8c49972a（任务书基线；施工时远程 HEAD 已前进至 f6ba65e8565c67debb0837cdf7b447d8bfd40caf，本轮只新增独立目录，不覆盖并发提交）。
工具版本：@casmo/tree.js 1.1.0（npm）、three 0.187、Node v24.22.1、Blender 4.2.0（Linux 无头，Cycles CPU）。
证据等级：E0 文档 / E1 离线生成 / E2 自动化解析与 Blender 渲染。Creator 3.8.6 实机 E3、微信 E4、玩家 E5 均为 UNVERIFIED（本机 Linux 无 Creator）。
边界：未改正式工程/正式场景/主角羊/路线机关相机玩法；未购买、未付费。
## 三个问题结论（待用户视觉裁决 + ChatGPT 独立审核，不自宣通过）
1. tree.js 能否做出明亮童话岛树：**有条件能，但不是开箱即用。** 七画风中 painterly 最接近斜俯视童话感；stylized 是光滑球簇、low-poly 是棱面球簇、realistic 碎叶暗沉、enchanted 青色发光不合白天岛、stylized-painterly 弯曲蛇干+暗冠、whimsical 在 Node 导出失败。painterly 实时预览（编辑器，带 spray 贴图+包裹光）明亮圆润；但 Node 烘焙 GLB 丢失贴图与包裹光，直接用是暗色碎三角片，必须 Blender 补贴图、提亮顶点色后才接近。精修后橡树/冷杉剪影可辨、主枝关系合理，但树冠仍有团块分离、裸枝外露、近景碎片感，离宣传片品质有明确差距。
2. 烘焙进 Cocos + 风动：**静态资产路线可行（E2），风动数据可映射但 Creator 实机未验证。** 原始 painterly GLB 带 _PAINT/_MASS_NORMAL 自定义属性，Blender 4.2 导入直接报错，必须先剥离/映射。风动 _WIND 等已映射到 TEXCOORD_1/2 并写了独立 Effect 草案（含 shadow-caster 同位移），但未在 Creator 3.8.6 编译运行，E3 UNVERIFIED，不得宣称风动成功。
3. 手绘草地图集：**样板成立（E2），值得继续。** 一张 1024 图集含短/中/长草、小花、叶片、两种组合、 clover、fern、地面块；258 簇合并为单网格单材质（260 次候选尝试，2 次避让参照物跳过；516 四边形面=1032 三角面，2064 顶点）。是否降 DrawCall 必须 Creator Profiler 实测，本报告不把共用图集等同于 DrawCall 下降。
## 关键实测
| 文件 | 字节 | 三角面 | 顶点 | 材质 | 贴图 | 包围盒尺寸(m,未缩放) |
|---|---|---|---|---|---|---|
| oak-painterly.glb | 2333316 | 29116 | 28344 | 3 | 0 | 7.62×8.45×10.23 |
| oak-refined-l32-wind.glb | 1686136 | 14092 | 13890 | 2 | 0 | 8.25×7.31×10.57 |
| oak-final.glb | 1057328 | 7948 | 15295 | 2 | 2 | 8.25×7.31×10.57 |
| spruce-final.glb | 1153512 | 8722 | 16322 | 2 | 2 | 5.79×7.6×6.21 |
| grass-meadow.glb | 185284 | 1032 | 2064 | 1 | 1 | 18.34×1.06×18.7 |
| meadow-combined.glb | 2400684 | 17776 | 33769 | 7 | 5 | 20×7.75×20 |
## 停止条件判断
- tree.js 不建议作为主要树木生产路线直接量产；保留程序化枝干+定义/种子工作流作候选生成，正式树仍需专业/AI 资产+精修。是否继续由 ChatGPT 裁决、用户批准。
- 草地图集建议进入下一阶段 Creator 实测（DrawCall/overdraw/真机帧率），未通过前不进正式场景。
