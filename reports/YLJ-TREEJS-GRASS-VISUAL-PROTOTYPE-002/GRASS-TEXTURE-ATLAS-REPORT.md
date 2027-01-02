# 手绘草地图集样板
基线 HEAD：28d8d094a96bbb85926938d2ebbddb2c8c49972a（任务书基线；施工时远程 HEAD 已前进至 f6ba65e8565c67debb0837cdf7b447d8bfd40caf，本轮只新增独立目录，不覆盖并发提交）。
工具版本：@casmo/tree.js 1.1.0（npm）、three 0.187、Node v24.22.1、Blender 4.2.0（Linux 无头，Cycles CPU）。
证据等级：E0 文档 / E1 离线生成 / E2 自动化解析与 Blender 渲染。Creator 3.8.6 实机 E3、微信 E4、玩家 E5 均为 UNVERIFIED（本机 Linux 无 Creator）。
边界：未改正式工程/正式场景/主角羊/路线机关相机玩法；未购买、未付费。
图：images/grass-atlas.png（图集）、grass-atlas-uv-zones.png（UV 分区标注）、grass-single-clumps.png（单簇）、grass-meadow-game.png（斜俯视游戏镜头）、grass-meadow-close.png（近景）。
## 图集（grass/grass-atlas.png，1024×1024，104KB）
12 区：grass_short/medium/long、grass_short2/medium2、flowers（白/黄/浅粉，无信号红）、leaves、combo_a、combo_b、clover、fern、ground_patch。手绘渐变：叶基深绿→叶尖黄绿，统一色板；UV 区表 grass/grass-atlas-zones.json，区与区留白防串色。底行 1/4 为预留区（浪费，如实记录，正式版应重排为 1024×768 或补变体）。
## 场景
- 草簇十字双卡（2 面/簇），260 次候选尝试随机散布（种子 42），2 次避让参照物跳过，实际 258 簇，合并单网格单材质：grass/grass-meadow.glb。
- 地面圆盘 UV 映射 ground_patch 区，与草簇同图集同贴图（材质不同：地面不透明、草 alpha clip）。
| 文件 | 字节 | 三角面 | 顶点 | 材质 | 贴图 | 包围盒尺寸(m,未缩放) |
|---|---|---|---|---|---|---|
| grass-meadow.glb | 185284 | 1032 | 2064 | 1 | 1 | 18.34×1.06×18.7 |
| meadow-combined.glb | 2400684 | 17776 | 33769 | 7 | 5 | 20×7.75×20 |
## 性能口径（不夸大）
共用图集只证明贴图一张、材质两种；DrawCall 取决于 Cocos 合批/实例化与材质数，overdraw 取决于透明卡覆盖面积，均须 Creator Profiler + 真机实测（E3/E4 UNVERIFIED）。十字卡在斜俯视下纸片感可控，正侧面近景仍见卡边；重复感靠 11 种区+随机旋转缩放缓解，仍有可辨重复。
## 判断
手绘渐变+共用图集方法在 Cocos 路线成立，画面柔软鲜活、与地面融合好于纯色地面；建议进入 Creator 实测阶段，未实测前不进正式场景。
