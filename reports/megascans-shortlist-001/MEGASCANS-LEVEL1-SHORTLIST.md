# Megascans 第一关原材料短清单（2026-12-29）

来源：X 帖 @boooogifq 2026-12-29 介绍 Epic/Quixel Megascans 全库在 Fab 免费开放。
核实：Quixel 官方 2026-11-05 公告全库免费 + 允许 AI 训练；Fab Standard License 允许商用、任意引擎、可修改、随游戏发布；原始文件不可转售/单独分发。
定位：只作场景原材料（地面微细节、岩石造型、草木贴图参考），不用于主角羊；全部须风格化加工后使用，禁止原样入游戏、禁止原始文件进公开审查仓库。

## 短清单（12 件，按第一关区域）

### 草原起点区
1. Urban Ground Grass Lawn 01（地面材质，2x2m 扫描）
   https://www.fab.com/listings/617f36a2-8b72-415d-b4c7-9b102543dc09
   用途：草地微细节层，治大块单色绿。加工：降 512、提亮、降饱和、与程序化草色混合，只取明暗变化不取写实色。
2. Dirt Ground（泥土路材质，2x2m）
   https://www.fab.com/listings/fd74821c-4a92-44ba-962d-a48f5a6dfca1
   用途：去程土路/踩踏痕。加工：降 512、暖化、边缘用贴花式渐隐，不做硬边路带。
3. Field Grass（草叶图集，带透明通道）
   https://www.fab.com/listings/6df68e88-f4e9-4d60-ba36-4ac406d1e05b
   用途：草丛卡片贴图参考。加工：重绘成圆润卡通草叶形状，只借分布密度，不直接用写实叶形。

### 木箱桥 / 水闸区
4. Wet Grass Ground（湿草地材质，2x2m）
   https://www.fab.com/listings/138dc11e-bdbd-41cd-8c63-6e16846d0b72
   用途：水闸、水边湿润过渡。加工：降 512、压暗幅度减半，避免脏污感。
5. Wet Soil Ground（湿泥土材质，2x2m）
   https://www.fab.com/listings/bfae5e52-8e11-47b9-9863-efc977f70577
   用途：水位痕、泥泞区贴花原材料。加工：只取色块形状做 2D 贴花，不整面铺。
6. Mossy Rock 小型闭合网格（0.38x0.44x0.27m）
   https://www.fab.com/listings/e5236f09-04ca-4583-bd92-373a0a6a44fb
   用途：散布小石造型底模。加工：减面到 300 面内、圆润化、贴图降 256 并改色为童话灰绿。

### 瀑布 / 岩壁区
7. Mossy Rock 大型（1.68x1.7x1.37m）
   https://www.fab.com/listings/e702c6bb-c1dc-4b6e-a499-a557239c1fc8
   用途：岩壁/巨石轮廓参考。加工：只参考轮廓重做低模，不直接用扫描网格；减面目标 800 面内。
8. Rocky Soil Ground（碎石土材质，2x2m）
   https://www.fab.com/listings/ad3509c4-538e-4583-b2ac-add90ad0992c
   用途：岩壁脚下碎石过渡。加工：降 512、去高频噪点，保留大块明暗。
9. Mossy Forest Floor（苔藓林地材质，Fab 搜索可见，Quixel Megascans 免费）
   用途：瀑布阴影区苔藓层。加工：提亮成嫩绿，只作色层混合。

### 救援终点 / 回程区
10. Lady Fern / Common Fern（蕨类植物，Quixel Megascans 免费）
    用途：树荫下蕨丛造型参考。加工：重做卡通蕨叶卡片，不用写实网格。
11. Bolete Mushrooms / Puffball Mushrooms（蘑菇，Quixel Megascans 免费）
    用途：树桩边可爱点缀、探索奖励视觉锚点。加工：放大圆润化、改色奶油红/奶白，单只 200 面内。
12. Dry Grass（干草图集，带透明通道）
    https://www.fab.com/listings/baa815e1-1db3-48a2-8653-9fe436619f21
    用途：干草垛/枯草丛参考（猎人营地远景预告可用）。加工：同草叶，重绘卡通形。

## 明确不用
- Megaplants 全系（如 Bracken Fern）：UE Procedural Vegetation Editor 程序化资产，Cocos 不能直接用，只可看图参考，不下载。
- 整棵写实树、写实建筑、城市资产：风格冲突 + 包体浪费。
- 8K/4K 原始贴图直接入包：全部降到 512（地面）/256（小件）。

## 加工与包体预算
- 地面材质：每张 512，整关地面微细节层总预算 ≤ 6 张。
- 散布小件：单件 ≤300 面、贴图 256，实例化复用。
- 岩壁大件：单件 ≤800 面。
- 原始下载文件只存本地隔离目录，不进公开审查仓库；入仓的只能是加工后候选 + 授权说明。

## 状态
- 本清单为挑选结果，尚未下载任何资产。下载需 Epic/Fab 账号领取，属账号操作，须用户点头后再办。
- 每个 Fab 链接的价格为 0 已由搜索结果核实（2026-12-29）；正式下载前再逐个核授权页。
