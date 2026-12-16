# YLJ-006 羊了个犟第一关隔离灰盒 v0.1（第一阶段补交修订）

独立工程，Creator 3.8.6。第一阶段：可操作主角羊（WASD/方向键移动、空格跳跃、
地面碰撞、落地反馈、斜俯视相机跟随）+ 灰盒地面/台阶/平台/木箱/石柱。

正式主场景 `assets/scenes/Level1RingIsland.scene` 已实际创建，含
Main Light、Main Camera、GreyboxRoot（挂 GreyboxMain）及
Ground/Step1/Step2/Platform/CrateA/CrateB/Pillar/Sheep 节点
（节点位置与缩放=尺寸写在场景文件里，脚本运行时接管这些节点并
挂 Mesh/Collider/RigidBody 组件）。临时测试场景须命名 `Test-*`
并与主场景分开，不得冒充主场景。

诚实标注：场景文件以用户 Creator 导出的空场景为结构模板生成，
未经 Creator 3.8.6 实际打开验证（E1 静态级）；首次打开如有导入
报错，原样截图回传，不要自己改。状态 UNVERIFIED——未经用户
Windows Creator 3.8.6 + Bullet 实测前，不得宣称实测通过。
阶段A：已验收毛绒羊模型静态接入 sheep-visual（资源在
assets/resources/sheep/，运行时加载，盒体占位保留回退）；
无动画控制代码，SkeletalAnimation 保持 playOnLoad=false，
静态显示与物理回归待 Creator 实测，见 evidence/STAGE-A-SHEEP-STATIC.md。

边界：不修改 YLJ-001/002/003、C11/C12；不合入正式工程；
本阶段不做水闸/浮台/浮木/大鹅/晨钟/救援/回程，
不冻结移动速度/跳跃高度/犟气/Q12/Reset 数值。
操作见 WINDOWS-OPEN-GUIDE.md。
