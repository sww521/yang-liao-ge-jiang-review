# YLJ-006 羊了个犟第一关隔离灰盒 v0.1（第一阶段补交修订）

独立工程，Creator 3.8.6。第一阶段：可操作主角羊（WASD/方向键移动、空格跳跃、
地面碰撞、落地反馈、斜俯视相机跟随）+ 灰盒地面/台阶/平台/木箱/石柱。

正式主场景 `assets/scenes/Level1RingIsland.scene` 已实际创建，含
Main Light、Main Camera、GreyboxRoot（挂 GreyboxMain）及
Ground/Step1/Step2/Platform/CrateA/CrateB/Pillar/Sheep 节点
（节点位置与缩放=尺寸写在场景文件里，脚本运行时接管这些节点并
挂 Mesh/Collider/RigidBody 组件）。临时测试场景须命名 `Test-*`
并与主场景分开，不得冒充主场景。

诚实标注：场景文件以用户 Creator 导出的空场景为结构模板生成；
2026-12-16 已在用户 Windows Creator 3.8.6 经 Dashboard 打开
Level1RingIsland 并完成编辑器预览 E3 实测（移动/跳跃/落地/
相机跟随正常）。RUN-END 继续 UNVERIFIED，不得宣称通过。
阶段A：已验收毛绒羊模型静态接入 sheep-visual（资源在
assets/resources/sheep/，运行时加载，盒体占位保留回退）；
无动画控制代码，SkeletalAnimation 保持 playOnLoad=false。
2026-12-16 Creator 3.8.6 编辑器预览 E3 实测结果：
A3 静态显示通过（毛绒羊正常显示、蹄贴地、MODEL-MOUNTED）；
A4 盒体回退未演练，不宣称通过；
A5 物理回归部分通过（移动/跳跃/落地/相机正常，
台阶/平台站立、贴墙一圈未测）；
A6 Console 通过（Error 0、无 MODEL-LOAD-FAILED）。
详见 evidence/STAGE-A-SHEEP-STATIC.md 与审查仓库阶段A报告。
浏览器预览灰屏问题未深究，判定以编辑器预览为准。

边界：不修改 YLJ-001/002/003、C11/C12；不合入正式工程；
本阶段不做水闸/浮台/浮木/大鹅/晨钟/救援/回程，
不冻结移动速度/跳跃高度/犟气/Q12/Reset 数值。
操作见 WINDOWS-OPEN-GUIDE.md。
