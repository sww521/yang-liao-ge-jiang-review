# 森林 LOD 实现说明
基线 HEAD：8b43141b2144c685e4fdc0a36d66010039d9121c（任务书基线；施工时远程 HEAD 已前进至 05b8c5b059ba3dc3d177448118858194f0210207，本轮只新增独立目录，不覆盖并发提交）。
工具：Blender 4.2.0（Linux 无头，Cycles CPU，Eevee 因缺 libEGL 不可用）、Node v24.22.1、Python3+PIL/numpy。证据等级 E0 文档/E1 离线生成/E2 自动化解析与 Blender 渲染。Creator 3.8.6 实机 E3、微信 E4、玩家 E5 均为 UNVERIFIED（本机 Linux 无 Creator，隔离工程已备好待用户 Windows 实测）。
边界：未改正式工程/正式场景/正式资源/冻结主角羊/玩法/路线/河道水位/机关/相机/D1；样板未集成正式工程；LOD 阈值、条带数、材质参数均为候选，未冻结。
## 资产来源
复用 YLJ-TREEJS-GRASS-VISUAL-PROTOTYPE-002 的 oak-final/spruce-final（painterly 精修版），未重做七画风。橡树高约 7.31m、冠宽约 10.57m；冷杉高约 7.6m。
## LOD 制作（scripts/build_lod.py，Blender 4.2）
LOD0 原模型。LOD1/2：叶卡按高度五分位 x 方位八分层抽稀（保留 55%/22%，种子固定），保留卡片绕自身中心放大 1.16/1.42 倍填缝；树干 Decimate Collapse 0.65/0.32。分层抽稀避免局部空洞，放大避免冠体塌陷，代价是 LOD2 包围盒略涨（橡树宽 8.25→8.76m，GLB 口径）。
LOD3：LOD0 正面+顶面正交烘焙精灵（256px），2 张十字竖卡+1 张水平冠顶卡，共 6 面。首版精灵因冠宽>树高被裁切、顶卡过宽横线穿帮，已修正（scripts/fix_impostor.py）。
## 切换逻辑（Creator 脚本 pickLod）
阈值 18/34/52m，滞回 ±3m：远离越过阈值+3 才降级，靠近低于阈值-3 才升级。Node 镜像测试 6 项全过：接近/远离单调、临界抖动零切换、跨带只切一次、传送多级跳变（logs/lod-logic-test.log）。Creator 中 T 键自动推镜演示，日志输出各 LOD 数量变化。
## 已知缺陷
树冠团块分离、暗面偏黑为源资产继承问题（上一轮结论：只能作候选/远景，正式主角区树走专业/AI 资产）；LOD3 接缝与亮度差；未实例化 DrawCall 高；切换跳变程度须 E3 实机看，离线连续截图（sheet-lod-switch.png）只证明轮廓连续，不证明运动中无跳变。
