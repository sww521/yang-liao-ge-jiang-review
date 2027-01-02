# 七画风对比（同橡树 oak、同 Seed 7、同 season 0.35、同机位/光照/曝光/背景，Blender Cycles）
基线 HEAD：28d8d094a96bbb85926938d2ebbddb2c8c49972a（任务书基线；施工时远程 HEAD 已前进至 f6ba65e8565c67debb0837cdf7b447d8bfd40caf，本轮只新增独立目录，不覆盖并发提交）。
工具版本：@casmo/tree.js 1.1.0（npm）、three 0.187、Node v24.22.1、Blender 4.2.0（Linux 无头，Cycles CPU）。
证据等级：E0 文档 / E1 离线生成 / E2 自动化解析与 Blender 渲染。Creator 3.8.6 实机 E3、微信 E4、玩家 E5 均为 UNVERIFIED（本机 Linux 无 Creator）。
边界：未改正式工程/正式场景/主角羊/路线机关相机玩法；未购买、未付费。
图：images/sheet-seven-styles.png；单图 images/style-*.png。白色方块为 1.15m 羊高参照，树统一缩放到 6m 高渲染。
| 文件 | 字节 | 三角面 | 顶点 | 材质 | 贴图 | 包围盒尺寸(m,未缩放) |
|---|---|---|---|---|---|---|
| oak-low-poly.glb | 678156 | 5468 | 16404 | 3 | 0 | 9.05×8.85×10.77 |
| oak-stylized.glb | 682816 | 18488 | 10367 | 3 | 0 | 9.43×8.8×11.08 |
| oak-realistic.glb | 937280 | 12676 | 17735 | 3 | 0 | 8.21×8.39×11.37 |
| oak-painterly.glb | 2333316 | 29116 | 28344 | 3 | 0 | 7.62×8.45×10.23 |
| oak-enchanted.glb | 626204 | 11902 | 10870 | 3 | 0 | 8.37×8.63×11.08 |
| oak-stylized-painterly.glb | 2605824 | 35818 | 32709 | 3 | 0 | 7.52×7.99×10.57 |
| oak-whimsical.glb | 导出失败 | - | - | - | - | - |
## 逐画风判断
- low-poly：棱面团块，球簇感明确，塑料感；面数最低（5468）但品质不合精致童话岛。
- stylized：光滑圆球簇，最像此前被判必须先改的树冠；颜色明亮但形态不合格。
- realistic：碎叶片、暗沉、写实向，与童话卡通冲突。
- painterly：叶团分层、主干主枝可读、斜俯视最有希望；但烘焙无贴图时暗色碎三角片（见 LIVE-VS-BAKED）。
- whimsical：Node exportBakedPlant 失败 ReferenceError: document is not defined（GLTFExporter processImage 需要 canvas，logs/generate.log）；替代验证 bakePlant 几何成功 wood 4537 verts / leaves 4032 / fruit 630（logs/whimsical-alt.log），贴图导出需浏览器环境。未省略，保留日志。
- enchanted：青色发光叶+深紫干，夜景幻想风，白天岛禁用。
- stylized-painterly：蛇形弯干+暗冠，剪影怪异，不合。
结论：只 painterly 进入精修；其余停止投入。
