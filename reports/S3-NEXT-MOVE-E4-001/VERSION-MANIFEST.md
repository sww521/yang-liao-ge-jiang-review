# VERSION-MANIFEST S3-NEXT-MOVE E4
- 基线 e24e4b00107a1f2306b89558a801652891d35313；独立副本 project，移动核心/冻结/GLB 零改。
- R1 第一轮准备：E2 34/34、变异21/21，包145160字节（已作废，开发者工具首测白屏FAIL）。
- R2 白屏修复（06号报告）：静态 MeshUtils 引用、材质回退、onLoad/update 守卫+stage/stack 诊断；E2红34/37->绿37/37、变异24/24 restoreHashMatch=true；新包146561字节 SHA256 876c5a328c83ad61ec0035ff0af7358817a9046a2690ab279afdf8828f158f2b 30条目，远端blob eb9234b622f5400e148241c36780fe72549b4347与本地一致（提交19e53971e468f972a518a17fbc558b10037b088d）；GLB未改415784字节。
- R3 3D不见修复（07号报告）：随包settings功能裁剪预设(3d/physics-ammo/skeletal-animation)+1280x720设计分辨率、显式DEFAULT层/主相机SOLID_COLOR/RENDER-PROBE、材质standard->unlit降级、Canvas OVERLAY、失败也注册输入；E2红37/43->绿43/43、变异28/28；新包149896字节 SHA256 d5da32df2e0605d0bba114e52dbfa0cef76a70ad1b1d6663c938bd5bf558dd6a 35条目，远端blob 5e7ed4c9b4917bdf1ea28104e4e4728919a67424与本地一致（提交9f8a499f2477fe2b8518e604c80342914dcce135）；GLB未改415784字节。
- R4 材质localSetLayout修复（08号报告）：R3复测日志ONLOAD-FAIL stage=boxes localSetLayout undefined（setMaterial->_onRebuildPSO）；材质延后start创建挂载+unlit优先+passes[0].localSetLayout校验+setMaterial守卫+碰撞先于材质+有界重试10次；E2红43/47->绿47/47、变异32/32；新包151227字节 SHA256 79d307d6ac7a9fa79a78e319275572e8a9b1982ad91a765ea08c1cb3e523ab09 35条目，远端blob 09e763c1c3b95dee44081345fcdf12dd199d3890与本地一致（提交acbc93d5ef6ccdc3bfabbe750b6168f5d0326a9d）；GLB未改415784字节。
- T01-T15 UNVERIFIED，E4/E5未验证，玩家可玩无新增，执行者不自宣通过。
