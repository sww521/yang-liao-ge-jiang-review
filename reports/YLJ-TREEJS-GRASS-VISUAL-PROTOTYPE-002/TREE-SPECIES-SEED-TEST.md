# 树种与 Seed 测试（painterly，seed 3/7/11；另 stylized seed7 对照）
基线 HEAD：28d8d094a96bbb85926938d2ebbddb2c8c49972a（任务书基线；施工时远程 HEAD 已前进至 f6ba65e8565c67debb0837cdf7b447d8bfd40caf，本轮只新增独立目录，不覆盖并发提交）。
工具版本：@casmo/tree.js 1.1.0（npm）、three 0.187、Node v24.22.1、Blender 4.2.0（Linux 无头，Cycles CPU）。
证据等级：E0 文档 / E1 离线生成 / E2 自动化解析与 Blender 渲染。Creator 3.8.6 实机 E3、微信 E4、玩家 E5 均为 UNVERIFIED（本机 Linux 无 Creator）。
边界：未改正式工程/正式场景/主角羊/路线机关相机玩法；未购买、未付费。
图：images/sheet-species-seeds.png。定义：definitions/*-painterly-original.plant.json、*-stylized-original.plant.json（完整参数可复现）。
| 文件 | 字节 | 三角面 | 顶点 | 材质 | 贴图 | 包围盒尺寸(m,未缩放) |
|---|---|---|---|---|---|---|
| oak-painterly-seed3.glb | 2341764 | 29356 | 28470 | 3 | 0 | 10.06×7.9×8.99 |
| oak-painterly-seed7.glb | 2333316 | 29116 | 28344 | 3 | 0 | 7.62×8.45×10.23 |
| oak-painterly-seed11.glb | 2350188 | 29596 | 28596 | 3 | 0 | 10.99×8.86×11.2 |
| birch-painterly-seed3.glb | 1237440 | 15386 | 15064 | 2 | 0 | 6.3×8.79×5.85 |
| birch-painterly-seed7.glb | 1237436 | 15386 | 15064 | 2 | 0 | 5.62×9.07×6.72 |
| birch-painterly-seed11.glb | 1237456 | 15386 | 15064 | 2 | 0 | 7.17×9.4×7.27 |
| spruce-painterly-seed3.glb | 1010304 | 13378 | 12559 | 3 | 0 | 7.39×10.62×7.2 |
| spruce-painterly-seed7.glb | 1002700 | 13162 | 12445 | 3 | 0 | 6.58×10.33×7.1 |
| spruce-painterly-seed11.glb | 1030600 | 13954 | 12863 | 3 | 0 | 7.5×10.94×8.2 |
## 判断
- 橡树：宽冠、粗干、根盘，辨识度最高；seed11 主枝外露最明显，seed7 冠形最完整，选 seed7 精修。
- 桦树：白细干+疏冠，轻盈但冠小、游戏距离存在感弱，作远景/点缀候选，未进精修。
- 冷杉：竖向锥形剪影明确，与橡树形成家族对比，选 seed7 精修；冠色偏暗需提亮。
- 同树种不同 Seed 形态差异真实存在（冠形/枝向），种子可复现（同定义同种子同结果，oak-painterly 与 oak-painterly-seed7 字节一致）。
