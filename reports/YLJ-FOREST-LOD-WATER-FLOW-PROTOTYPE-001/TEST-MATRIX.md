# 测试矩阵
基线 HEAD：8b43141b2144c685e4fdc0a36d66010039d9121c（任务书基线；施工时远程 HEAD 已前进至 05b8c5b059ba3dc3d177448118858194f0210207，本轮只新增独立目录，不覆盖并发提交）。
工具：Blender 4.2.0（Linux 无头，Cycles CPU，Eevee 因缺 libEGL 不可用）、Node v24.22.1、Python3+PIL/numpy。证据等级 E0 文档/E1 离线生成/E2 自动化解析与 Blender 渲染。Creator 3.8.6 实机 E3、微信 E4、玩家 E5 均为 UNVERIFIED（本机 Linux 无 Creator，隔离工程已备好待用户 Windows 实测）。
| # | 对象 | 方法 | 结果 | 证据 |
|---|---|---|---|---|
| A1 | 橡树 LOD1/2 降面 | GLB 解析 | -42.7%/-75.7% 达标 | FOREST-LOD-ASSET-METRICS.csv |
| A2 | 冷杉 LOD1/2 降面 | GLB 解析 | -42.5%/-75.5% 达标 | 同上 |
| A3 | LOD 轮廓 | 同排并排渲染 | LOD1/2 保轮廓，LOD3 接缝 | sheet-forest-lod.png |
| A4 | LOD 切换逻辑 | Node 镜像测试 6 项 | 全过（滞回防抖） | logs/lod-logic-test.log |
| A5 | LOD 连续距离 | 34/27/20/13m 连续截图 | 轮廓连续 | sheet-lod-switch.png |
| A6 | 森林混合 | 全景/近景渲染 | 疏密成立，重复感存在 | forest-wide/near.png |
| B1 | 瀑布基线/8/12/16 | 同机位渲染 | 12 条推荐 | sheet-waterfall-stripes.png |
| B2 | 落水区 | 近景渲染 | 水雾/泡沫/涟漪/飞溅齐，池面偏平 | falls-close.png |
| B3 | 条带成本 | 网格统计 | 448/672/896 面 | PERFORMANCE-COMPARISON.md |
| C1 | FlowMap 编码 | 数值测试 | 往返误差≤1/255 | logs/flowmap-test.log |
| C2 | 弯道/绕石/流速 | 数值测试 16 项 | 全过 | 同上 |
| C3 | 三组对照 | 同机位渲染 | FlowMap 方向成立 | sheet-creek-modes.png |
| C4 | 泡沫漂移 | 视频 24 帧 | 下游漂移放大 | creek-flow-foam.mp4 |
| D1 | 组合场景 | 全景渲染 | 三样板同场无冲突（离线） | combined-wide.png |
| D2 | Creator E3 | 隔离工程备好 | UNVERIFIED 待用户 Windows 实测 | creator-project/ |
| D3 | 微信/真机 E4/E5 | - | UNVERIFIED | - |
失败记录：首版森林机位被树堵、Impostor 精灵裁切、顶卡横线、瀑布中央岩石遮挡+过曝，均已整改并保留在 VISUAL-SELF-CRITIQUE.md，未删除。
