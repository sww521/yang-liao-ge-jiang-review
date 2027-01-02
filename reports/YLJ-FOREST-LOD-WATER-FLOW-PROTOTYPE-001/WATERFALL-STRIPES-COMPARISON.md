# 瀑布条带对照（同机位同光照）
基线 HEAD：8b43141b2144c685e4fdc0a36d66010039d9121c（任务书基线；施工时远程 HEAD 已前进至 05b8c5b059ba3dc3d177448118858194f0210207，本轮只新增独立目录，不覆盖并发提交）。
工具：Blender 4.2.0（Linux 无头，Cycles CPU，Eevee 因缺 libEGL 不可用）、Node v24.22.1、Python3+PIL/numpy。证据等级 E0 文档/E1 离线生成/E2 自动化解析与 Blender 渲染。Creator 3.8.6 实机 E3、微信 E4、玩家 E5 均为 UNVERIFIED（本机 Linux 无 Creator，隔离工程已备好待用户 Windows 实测）。
对照图 images/sheet-waterfall-stripes.png。
| 方案 | 条带面数 | 网格/DrawCall 增量 | 视觉 |
|---|---|---|---|
| 基线（仅水幕） | 0 | 0 | 条纹均匀，缺局部节奏 |
| 8 条 | 448 | +8 | 分层初现，宽带感仍在 |
| 12 条 | 672 | +12 | 宽窄/速度层次最均衡，推荐 |
| 16 条 | 896 | +16 | 与 12 条静帧几乎无差，成本更高 |
无黑缝（条带软边 alpha+同色系），无白色塑料布感（颜色压深后），过曝已消除。透明过绘制与排序 UNVERIFIED 待 E3。
