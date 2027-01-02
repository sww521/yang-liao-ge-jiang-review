# 水线湿润材质样板报告
基线 HEAD daf638855e6f45f9fa83e4cc3e0fc2e7830de269（施工前远程核对为当前 HEAD）；隔离目录 reports/YLJ-WATER-VISUAL-PROTOTYPE-001/；正式工程/正式资源/冻结羊/玩法水位物理零修改。证据等级：Blender 离线渲染 E2、Creator 工程静态/类型检查 E2、Creator E3 待用户 Windows 实测 UNVERIFIED、微信 E4/E5 UNVERIFIED。执行者不自宣通过，用户审美裁决、ChatGPT 独立复审。
## 做法
自制湿润渐变贴图 textures/wet-gradient.png（alpha 沿 v 衰减、边缘噪声扰动宽窄）。岸线/池边/岩石底部用贴合地形的环带/长条网格（UV u 沿岸线、v 跨湿润带），颜色暖棕灰（0.56,0.51,0.39）alpha 上限 0.48，不改整片地面为湿润 PBR、不做镜面反光。Creator 中全部湿润带合并为 1 个节点 FXW_wet（672 面），开关即节点 active。
## 对照证据
renders/A_wet_off.jpg 与 A_wet_on.jpg；B_baseline/B_wet_only/B_combo。
## 判断（待裁决）
湿润带能消除水面与沙岸的硬切边，前提是环带半径与实际水面边缘对齐（初版 y_scale 不匹配出现 pale 轮廓偏移，已修正 A 0.58/C 0.62 与池面一致）。水位变化时湿润带必须随水位数据源同步移动——本样板为静态水位，正式接入时湿润带位置须由水位状态驱动，禁止写死（04 号文件水位 OPEN，本轮未决定）。
## 成本
1 节点、672 面、1 张贴图 18168 字节；透明一层窄带，Overdraw 小。
