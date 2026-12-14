# YLJ-006 羊了个犟第一关隔离灰盒 v0.1（第一阶段）

独立工程，Creator 3.8.6。第一阶段：可操作主角羊（WASD/方向键移动、空格跳跃、
地面碰撞、落地反馈、斜俯视相机跟随）+ 灰盒地面/台阶/平台/木箱/石柱。
世界由 GreyboxMain 脚本运行时构建，不手写 .scene/.meta。

状态：UNVERIFIED——未经用户 Windows Creator 3.8.6 + Bullet 实测前，
不得宣称实测通过。羊为盒体占位+程序化挤压/起伏反馈，
工程内尚无骨骼模型/AnimationClip 资源，动画诊断见 evidence/。

边界：不修改 YLJ-001/002/003、C11/C12；不合入正式工程；
本阶段不做水闸/浮台/浮木/大鹅/救援，不冻结犟气/Q12/Reset 数值。
操作见 WINDOWS-OPEN-GUIDE.md。
