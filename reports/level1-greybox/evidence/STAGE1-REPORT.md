# YLJ-006 第一阶段报告（待 Creator 实测）

## 已完成（静态审查级 E1）
- 独立工程 yang-liao-ge-jiang-level1-greybox/，package.json 标 Creator 3.8.6。
- GreyboxMain.ts 运行时建世界：地面/两级台阶/平台/木箱/石柱（Static BoxCollider，
  size 走 setter）、羊胶囊（r=0.35 cylH=0.6 mass=5 allowSleep=false）、
  分组 ground=1/sheep=2/prop=4、掩码互通。
- 主角：WASD/方向键水平移动（4.0 m/s 候选值）、空格跳跃（vy=5.6 候选值）、
  接触计数判 grounded、状态 idle/move/jump-up/fall 切换日志、
  落地挤压、移动起伏、待机呼吸（程序化占位反馈）。
- 相机：斜俯视偏移 (0,13,11) 平滑跟随 + lookAt 主角。
- 日志：唯一 runId、RUN-BEGIN、STATE/JUMP/LAND/TICK。

## 动画诊断
工程内无羊骨骼模型、AnimationClip、SkeletalAnimation 资源，
无法核对 State/Clip 引用，不得伪造播放成功。当前为盒体占位+
程序化反馈；正式毛绒模型与待机/移动/跳跃/落地动画待资源到位后
在隔离工程导入诊断，与移动系统分离，不阻塞本阶段。

## 未完成 / 风险
- Creator 3.8.6 打开/预览、移动跳跃落地、相机跟随：均未实测（E3 待用户 Windows）。
- 触屏仅粗糙左右半屏+点按跳，正式虚拟摇杆/按钮未做。
- 环岛七区地形、水闸、大鹅、晨钟救援、回程：本阶段按授权不做。
- 移动速度/跳跃高度为候选值，未冻结。
